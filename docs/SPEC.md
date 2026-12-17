# UI Annotator 0.2

The CLI accepts a trusted local HTTP origin through the MCP annotate tool or the --url argument. A loopback listener routes only the current random *.localhost host to that single local port. It preserves paths and query strings. Changing previews replaces the host and clears the element list and queue. Cookies are scoped to the preview host. The preview is separate from the original app's browser session.

Each top-level HTML response installs a fresh annotation channel. The injected script reads rendered DOM labels and positions, then posts a snapshot and polls for commands. Use one tab. Reloading a document resets pending commands. The tool does not remove CSP or tunnel WebSocket connections. Page text is untrusted data.

Inspect copies the label when unique, or the CSS selector when labels repeat. The MCP client can request a highlight, toggle Inspect and request a new scan. A queued command has not yet been confirmed by the browser. Dynamic lists can change selectors. Rescan after a layout change.

For development run npm ci and npm test with Node.js 22.12 or later and Chrome installed. Set CHROME_PATH to override /usr/bin/google-chrome.
