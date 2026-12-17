import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { getAnnotatorScript } from './annotator.js';

const limit = 2 * 1024 * 1024;
const id = () => randomBytes(18).toString('hex');

function targetFor(input, port) {
  const url = new URL(input.includes('://') ? input : 'http://' + input);
  if (url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname) ||
      url.username || url.password || Number(url.port || 80) === port || url.port === '0') {
    throw new Error('Use a local HTTP app on localhost or 127.0.0.1 with a different port.');
  }
  return url;
}

function validElement(el) {
  return el && ['name', 'selector', 'source', 'text'].every(key =>
    typeof el[key] === 'string' && el[key].length <= 4096) &&
    ['x', 'y', 'w', 'h'].every(key => Number.isFinite(el.rect?.[key]));
}

function reject(res, code, message) {
  res.writeHead(code, { 'content-type': 'text/plain' });
  res.end(message);
}

async function api(req, res, session) {
  if (!session.key || req.headers['x-ui-annotator'] !== session.key) return reject(res, 403, 'Forbidden');
  res.setHeader('Content-Type', 'application/json');
  if (req.url === '/__annotator/commands' && req.method === 'GET') {
    res.end(JSON.stringify(session.queue.splice(0)));
    return;
  }
  if (req.url !== '/__annotator/elements' || req.method !== 'POST') return reject(res, 404, 'Unknown route');
  const key = session.key;
  let body = '';
  req.setEncoding('utf8');
  try {
    for await (const chunk of req) {
      body += chunk;
      if (body.length > limit) return reject(res, 413, 'Element list too large');
    }
    const elements = JSON.parse(body);
    if (!Array.isArray(elements) || elements.length > 3000 || !elements.every(validElement)) {
      return reject(res, 400, 'Invalid elements');
    }
    if (session.key !== key) return reject(res, 403, 'Preview expired');
    session.elements = elements;
    session.revision++;
    res.end('{"ok":true}');
  } catch {
    reject(res, 400, 'Invalid request');
  }
}

function forward(req, res, session) {
  const { target, origin } = session;
  const headers = { ...req.headers, host: target.host, 'accept-encoding': 'identity' };
  for (const key of ['referer', 'if-none-match', 'if-modified-since', 'range', 'x-ui-annotator',
    'proxy-authorization', 'connection', 'upgrade']) delete headers[key];
  if (headers.origin) headers.origin = target.origin;

  // The browser supplies only the path. The destination is pinned by the MCP call.
  const upstream = http.request({
    hostname: '127.0.0.1', port: target.port || 80, path: req.url, method: req.method, headers,
  }, incoming => {
    const h = { ...incoming.headers };
    for (const key of Object.keys(h)) {
      if (key.startsWith('access-control-') || ['connection','transfer-encoding','etag','last-modified',
        'cache-control','referrer-policy','clear-site-data'].includes(key)) delete h[key];
    }
    if (h['set-cookie']) {
      h['set-cookie'] = h['set-cookie'].map(value => value.replace(/;\s*domain\s*=[^;]*/gi, ''));
    }
    if (h.location) {
      try {
        const location = new URL(h.location, target.origin + req.url);
        if (location.origin === target.origin) h.location = origin + location.pathname + location.search + location.hash;
      } catch {
        delete h.location;
      }
    }
    incoming.on('error', () => res.destroy());
    if ((req.headers['sec-fetch-dest'] && req.headers['sec-fetch-dest'] !== 'document') ||
        !/^text\/html\b/i.test(h['content-type'] || '') || req.method === 'HEAD' ||
        (h['content-encoding'] && h['content-encoding'] !== 'identity')) {
      res.writeHead(incoming.statusCode, h);
      incoming.pipe(res);
      return;
    }
    let html = '';
    incoming.setEncoding('utf8');
    incoming.on('data', chunk => {
      html += chunk;
      if (html.length > 8 * 1024 * 1024) {
        reject(res, 502, 'Preview HTML exceeds 8 MiB');
        incoming.destroy();
      }
    });
    incoming.on('end', () => {
      // A navigation or reload retires the previous document's command channel.
      session.key = id();
      session.queue.length = 0;
      session.elements = [];
      const script = getAnnotatorScript(session.key);
      const end = html.search(/<\/body\s*>/i);
      html = end < 0 ? html + script : html.slice(0, end) + script + html.slice(end);
      delete h['content-length'];
      h['content-type'] = 'text/html; charset=utf-8';
      res.writeHead(incoming.statusCode, h);
      res.end(html);
    });
  });
  upstream.setTimeout(30000, () => upstream.destroy());
  upstream.on('error', () => {
    if (!res.headersSent) reject(res, 502, 'Local app unavailable');
    else res.destroy();
  });
  res.on('close', () => upstream.destroy());
  req.on('error', () => upstream.destroy());
  req.pipe(upstream);
}

export function createProxyServer() {
  let active;
  const server = http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const session = active;
    if (!session || req.headers.host !== session.host) return reject(res, 403, 'Use the latest preview URL');
    if ((req.headers.origin && req.headers.origin !== session.origin) ||
        !['none', 'same-origin', undefined].includes(req.headers['sec-fetch-site']) ||
        req.headers['service-worker']) return reject(res, 403, 'Open the preview directly');
    if (!req.url.startsWith('/') || req.url.startsWith('//') || req.url.includes('\\')) {
      return reject(res, 400, 'Invalid path');
    }
    if (req.url.startsWith('/__annotator/')) return api(req, res, session);
    forward(req, res, session);
  });
  function enqueue(type, name) {
    if (!active) throw new Error('Call annotate first.');
    if (active.queue.length >= 64) throw new Error('Open the preview before sending more commands.');
    active.queue.push({ type, name });
  }
  return {
    server,
    open(input) {
      const port = server.address().port;
      const target = targetFor(input, port);
      const host = id() + '.localhost:' + port;
      const origin = 'http://' + host;
      active = { host, origin, target, key: null, queue: [], elements: [], revision: 0 };
      return origin + target.pathname + target.search + target.hash;
    },
    getElements: () => active?.elements ?? [],
    highlight(name) {
      const matches = active?.elements.filter(el => el.name === name || el.selector === name) ?? [];
      if (matches.length !== 1) throw new Error('Use get_elements and choose a unique selector.');
      enqueue('highlight', matches[0].selector);
    },
    async rescan() {
      const session = active;
      enqueue('scan');
      const before = session.revision;
      const key = session.key;
      for (let i = 0; i < 30; i++) {
        await new Promise(resolve => setTimeout(resolve, 100));
        if (session !== active || session.key !== key) break;
        if (session.revision > before) return session.elements.length;
      }
      throw new Error('No new scan received. Open the latest preview and retry.');
    },
    inspectOn: () => enqueue('inspect_on'),
    inspectOff: () => enqueue('inspect_off'),
    listen: port => new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', () => {
        server.off('error', reject);
        resolve(server.address().port);
      });
    }),
  };
}
