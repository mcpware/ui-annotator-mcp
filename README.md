# UI Annotator MCP

**Point out exactly what to change on a web page with Claude Code or Codex.**

[English](README.md) · [廣東話](https://github.com/mcpware/ui-annotator-mcp/blob/main/README.zh-HK.md) · [v0.2.0](https://github.com/mcpware/ui-annotator-mcp/tree/v0.2.0) · [MIT license](https://github.com/mcpware/ui-annotator-mcp/blob/main/LICENSE)

Say your settings page has three **Edit** buttons. You want to move the one beside your email address. Hover over it to see its name, then ask your coding assistant to highlight it back to you.

> Highlight `edit-email` so I can check you’ve got the right button.

Once you see the right button flash, you can be specific about the layout.

> Reduce the gap between the email address and the button to 8 px. Keep the other two buttons where they are.

UI Annotator gives you and your assistant a shared way to identify elements. Your coding assistant edits the files. You can keep using your terminal and browser without installing a browser extension, adding a library to your app or paying for a particular IDE.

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

1. Start a new chat and ask: “Use UI Annotator to open http://localhost:3000/settings.” Replace that address with your local page.
2. Open the preview link the assistant returns. Keep that tab open. The original tab won’t have labels.
3. Hover over an element to see its name, CSS selector and size. Turn on **Inspect** and click to copy its name or, for duplicate names, its unique selector. Turn Inspect off to use the page normally.
4. Ask the assistant to highlight the element before editing. If two buttons have the same name, use the CSS selector shown under the name.

For other MCP clients, set the stdio command to `npx` and the arguments to `["-y", "https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz"]`.

### Try the labels without an AI assistant

```sh
npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz --url http://localhost:3000/settings
```

Open the printed link. Press Ctrl+C to stop the preview. This mode lets you inspect and copy labels without an MCP client.

## What the assistant can see

A local reverse proxy adds the toolbar to the HTML your browser receives. The page sends an element list to the local MCP server and polls it for commands. Labels come from the rendered page, so a label may differ from the component name in your source code.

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
