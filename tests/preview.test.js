import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { createProxyServer } from '../src/proxy.js';

async function app(t, name) {
  const server = createServer((req, res) => {
    if (req.url === '/api') return res.end(name);
    if (req.url === '/redirect') {
      res.writeHead(302, {location: '/result?q=1'});
      return res.end();
    }
    if (req.url === '/strict') res.setHeader('Content-Security-Policy', "script-src 'none'");
    if (req.url === '/cookie') return res.end(req.headers.cookie || 'none');
    res.writeHead(200, { 'content-type': 'text/html', 'set-cookie': 'app=' + name + '; Path=/' });
    res.end('<!doctype html><html><body><h1 id="name">' + name + '</h1>' +
      '<button class="md:text-sm">Edit</button><button class="md:text-sm">Edit</button>' +
      '<script>fetch("/api").then(r=>r.text()).then(s=>document.title=s)</script></body></html>');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  return 'http://localhost:' + server.address().port;
}

test('loopback only, each preview has a fresh origin and separate commands', async t => {
  const proxy = createProxyServer();
  const port = await proxy.listen(0);
  t.after(() => { proxy.server.close(); proxy.server.closeAllConnections(); });
  assert.equal(proxy.server.address().address, '127.0.0.1');
  for (const url of ['https://localhost:3000', 'http://example.invalid', 'http://user@localhost', 'http://localhost:' + port]) {
    assert.throws(() => proxy.open(url));
  }
  const a = await app(t, 'a');
  const b = await app(t, 'b');
  const url = proxy.open(a + '/result?q=1#tab');
  const get = (path, headers) => fetch('http://127.0.0.1:' + port + path, {headers});
  assert.equal((await get('/')).status, 403);
  assert.ok(url.endsWith('/result?q=1#tab'));
  proxy.inspectOn();
  const next = proxy.open(b);
  assert.notEqual(new URL(url).host, new URL(next).host);
  assert.deepEqual(proxy.getElements(), []);
});

test('real browser and MCP client agree on the selected element', { timeout: 30000 }, async t => {
  const a = await app(t, 'alpha');
  const b = await app(t, 'beta');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const client = new Client({name:'test',version:'1'});
  const transport = new StdioClientTransport({
    command: process.execPath, args: [process.env.ANNOTATOR_ENTRY || 'src/index.js'],
  });
  await client.connect(transport);
  t.after(() => client.close());
  const call = (name, args = {}) => client.callTool({name, arguments:args});
  const read = async (name, args) => {
    const result = await call(name, args);
    assert.ok(!result.isError, result.content[0].text);
    return result.content[0].text;
  };
  const open = async url => (await read('annotate', {url})).split('\n').at(-1);
  assert.equal((await client.listTools()).tools.length, 5);
  const first = await open(a + '/redirect');
  await page.goto(first);
  await page.waitForFunction(() => document.title === 'alpha' && window.__uiAnnotator);
  assert.ok(page.url().endsWith('/result?q=1'));
  assert.equal(await page.evaluate(() => fetch('/cookie').then(r=>r.text())), 'app=alpha');
  assert.equal(await page.evaluate(() => fetch('/__annotator/commands').then(r=>r.status)), 403);
  await read('rescan_elements');
  const items = JSON.parse(await read('get_elements'));
  const buttons = items.filter(el => el.tag === 'button');
  assert.equal(buttons.length, 2);
  assert.notEqual(buttons[0].selector, buttons[1].selector);
  assert.equal((await call('highlight_element',{name:buttons[0].name})).isError, true);
  await read('highlight_element', {name:buttons[1].selector});
  await page.waitForFunction(() => [...document.querySelectorAll('[data-ui-annotator]')].some(el =>
    el.style.borderWidth === '3px' && Math.abs(el.getBoundingClientRect().left + 4 - document.querySelectorAll('button')[1].getBoundingClientRect().left)<1));
  await read('inspect_mode',{enabled:true});
  await page.getByText('Inspect ON',{exact:false}).first().waitFor({timeout:4000});
  await page.context().grantPermissions(['clipboard-write','clipboard-read']);
  await page.locator('button').nth(1).click();
  await page.waitForFunction(selector => navigator.clipboard.readText().then(s=>s===selector),buttons[1].selector);
  await page.evaluate(() => document.querySelector('h1').textContent = 'Changed');
  await read('rescan_elements');
  assert.ok((await read('get_elements')).includes('Changed'));
  await read('inspect_mode',{enabled:true});
  const second = await open(b);
  assert.ok(!(await read('get_elements')).includes('Changed'));
  assert.equal((await page.goto(first)).status(),403);
  await page.goto(second + 'cookie');
  assert.equal(await page.locator('body').innerText(),'none');
  await page.goto(second);
  await read('rescan_elements');
  assert.ok((await read('get_elements')).includes('beta'));
  assert.equal(await page.getByText('Inspect ON').count(),0);
  const strict = await page.goto(second + 'strict');
  assert.equal(strict.headers()['content-security-policy'],"script-src 'none'");
  assert.deepEqual(errors,[]);
});

test('package, plugin and registry agree on the executable version', async () => {
  const { readFile } = await import('node:fs/promises');
  const json = async file => JSON.parse(await readFile(file, 'utf8'));
  const pkg = await json('package.json');
  const registry = await json('server.json');
  assert.equal(registry.packages[0].identifier, pkg.name);
  assert.equal(registry.version, pkg.version);
  assert.equal(registry.packages[0].version, pkg.version);
  assert.equal((await json('.claude-plugin/plugin.json')).version, pkg.version);
  assert.equal((await json('package-lock.json')).version, pkg.version);
  assert.equal(process.env.GITHUB_REF_TYPE === 'tag' ? process.env.GITHUB_REF_NAME : 'v'+pkg.version, 'v'+pkg.version);
});

test('manual CLI opens a preview with the original path and query', {timeout: 8000}, async t => {
  const { spawn } = await import('node:child_process');
  const url = await app(t, 'manual');
  const child = spawn(process.execPath, [process.env.ANNOTATOR_ENTRY || 'src/index.js', '--url', url + '/settings?q=1']);
  t.after(() => child.kill('SIGTERM'));
  const [line] = await once(child.stdout, 'data');
  const link = new URL(line.toString().trim());
  assert.equal(link.pathname + link.search, '/settings?q=1');
  assert.match(link.hostname, /^[a-f0-9]+\.localhost$/);
  const response = await fetch('http://127.0.0.1:' + link.port);
  assert.equal(response.status, 403);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(link.href);
  await page.waitForFunction(() => document.title === 'manual' && window.__uiAnnotator);
  const button = page.locator('button').first();
  await button.hover();
  await page.getByText('html:nth-of-type(1)', {exact:false}).first().waitFor({timeout:2000});
});
