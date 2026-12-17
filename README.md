# UI Annotator MCP

[English](README.md) · [廣東話](https://github.com/mcpware/ui-annotator-mcp/blob/main/README.zh-HK.md) · [v0.2.0](https://github.com/mcpware/ui-annotator-mcp/tree/v0.2.0) · [MIT license](https://github.com/mcpware/ui-annotator-mcp/blob/main/LICENSE)

I made UI Annotator so I could point to something on a web page and show the AI which bit I wanted to change. It’s an MCP server for Claude Code and Codex. You click an element in a local preview, paste its name into the chat and the AI can highlight it back in your browser.

For example, say there are three **Edit** buttons on the settings page. I only want to move the one next to my email address, the other two are fine.

I turn on **Inspect** and click that button. If it copies `edit-email`, I’d start with this.

> can you highlight `edit-email` for me first?

Once I see the right button flash I just carry on in the same chat.

> Yeah that one, move it a bit closer to the email address. Leave 8 px between them. Leave the other two where they are

You can keep using your usual browser and terminal. You don’t need a browser extension, a library in your app or a paid IDE.

![Hover labels and the Inspect toolbar on a local web page](https://raw.githubusercontent.com/mcpware/ui-annotator-mcp/main/docs/demo.gif)

## Connect your coding assistant

These commands install v0.2.0 directly from GitHub. The npm package is still on v0.1.6.

Use Node.js 22.12 or newer. Start your web app locally and choose one command for your MCP client.

**Claude Code**

```sh
claude mcp add ui-annotator -- npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz
```

**Codex CLI**

```sh
codex mcp add ui-annotator -- npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz
```

For other MCP clients, set the stdio command to `npx` and the arguments to `["-y", "https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz"]`.

### Pick an element in the preview

1. Start a new chat and ask “Use UI Annotator to open `http://localhost:3000/settings`.” Use your own local URL here.
2. Open the preview link your assistant gives you and keep that tab open. The labels only appear in the preview.
3. Hover over the part you want to change. You’ll see its name, size and CSS selector. The selector tells the browser how to find that element on the page.
4. Turn on **Inspect** and click the element to copy its name. If several elements share a name, Inspect copies the CSS selector instead so your assistant can tell them apart.
5. Paste what you copied into the chat and ask your assistant to highlight it. Turn off **Inspect** when you want to click around the page again.

### Try the labels without an AI assistant

```sh
npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz --url http://localhost:3000/settings
```

Open the printed link. Press Ctrl+C to stop the preview. This mode lets you inspect and copy labels without an MCP client.

## What the assistant can see

UI Annotator reads the page as it appears in your browser. A label like `edit-email` might come from an HTML id, so it can be different from the component name in your code.

A local reverse proxy adds the toolbar to the HTML on its way to your browser. The preview sends the list of elements to the MCP server on your computer and checks for commands like `highlight_element`.

| MCP tool | What it does |
| --- | --- |
| `annotate(url)` | Starts a fresh preview and retires the previous one. |
| `get_elements()` | Lists detected names, selectors, short text previews, positions and sizes. |
| `highlight_element(name)` | Flashes a matching element by name or selector. |
| `inspect_mode(enabled)` | Turns click-to-copy on or off. |
| `rescan_elements()` | Requests a fresh scan after a layout change. |

## Local previews in 0.2

- Use trusted local HTTP apps on `localhost` or `127.0.0.1`. Use test data. Page text returned by MCP may be shared with your model provider.
- Each preview has its own temporary `*.localhost` address. Use the link you receive, even if you set `UI_ANNOTATOR_PORT` to a fixed port. Old links like `localhost:7077/localhost:3000` no longer work.
- Use one tab per preview. If the link expires, run `annotate` again. If the original app works but the preview doesn’t, check that your browser resolves `*.localhost` to loopback.
- Strict Content Security Policy can block the toolbar. Hot reload over WebSockets, cross-origin frames and sign-in flows may also behave differently. Reload the preview after an edit if needed.

[Report a security concern](https://github.com/mcpware/ui-annotator-mcp/blob/main/SECURITY.md) · [How it works](https://github.com/mcpware/ui-annotator-mcp/blob/main/docs/SPEC.md) · [More tools from MCPware](https://github.com/mcpware)
