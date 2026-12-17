# Security

Please use [GitHub private vulnerability reporting](https://github.com/mcpware/ui-annotator-mcp/security/advisories/new) for security issues. Include the version, browser and a minimal example using test data. Keep credentials and private page content out of the report.

Use 0.2 or newer. Earlier releases shared a browser host and annotation state across targets. Stop old processes, close their tabs and upgrade before starting another preview.

Only preview local development apps you trust. The toolbar and the app share a document. Scripts in that app can see the toolbar and its data. MCP clients may forward visible page text and metadata to a model. Use a test profile and synthetic data.
