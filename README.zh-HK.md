# UI Annotator MCP

**用 Claude Code 或者 Codex 改網頁，指畀 AI 睇你想改邊個位。**

[English](README.md) · 廣東話 · [v0.2.0](https://github.com/mcpware/ui-annotator-mcp/tree/v0.2.0) · [MIT 授權](LICENSE)

假設設定頁有三粒「編輯」掣，你淨係想郁電郵地址隔籬嗰粒。將滑鼠移過去，就睇到佢叫咩名。你可以叫 AI 先圈返出嚟畀你睇。

> 幫我標示一下 `edit-email`，我想確認係咪嗰粒掣。

見到啱嗰粒掣閃一閃，再講你想點改就得。

> 將電郵地址同粒掣之間嘅距離收窄到 8 px。另外兩粒掣唔好郁。

UI Annotator 幫你同 AI 認清楚講緊邊個元件，改檔案就由你嘅 coding assistant 負責。平時用開 terminal 寫嘢，可以繼續用自己嘅瀏覽器，唔使裝 extension、改 app 嘅程式碼或者訂閱指定 IDE。

![喺本機網頁顯示元件名稱同 Inspect 工具列](https://raw.githubusercontent.com/mcpware/ui-annotator-mcp/main/docs/demo.gif)

## 駁去 Claude Code 或 Codex CLI

下面啲指令會直接由 GitHub 安裝 v0.2.0。npm 暫時仲係 v0.1.6。

先裝好 Node.js 22.12 或以上版本，喺本機開好你個網站，再揀返你用緊嗰個工具。

**Claude Code**

```sh
claude mcp add ui-annotator -- npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz
```

**Codex CLI**

```sh
codex mcp add ui-annotator -- npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz
```

1. 開個新對話，同 AI 講「用 UI Annotator 開 http://localhost:3000/settings」。記得換成你個網站嘅本機網址。
2. 開 AI 畀你嘅預覽連結，保留呢個分頁。原本嗰頁唔會有標籤。
3. 滑鼠移到元件上面，就見到個名、CSS selector 同尺寸。撳 **Inspect** 再撳個元件就可以複製個名。同名時會自動複製獨立嘅 selector。想正常操作個網站就關返 Inspect。
4. 叫 AI 標示個元件畀你確認。如果有幾粒掣同名，就用個名下面嗰行 CSS selector。

其他 MCP client 可以用 stdio，指令填 `npx`，參數填 `["-y", "https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz"]`。

### 自己試用

```sh
npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz --url http://localhost:3000/settings
```

開 terminal 顯示嘅連結就可以睇同複製標籤。撳 Ctrl+C 結束。呢個模式唔使接 AI。

## AI 睇到啲咩

本機嘅 reverse proxy 會喺瀏覽器收到嘅 HTML 加入工具列。網頁會將元件清單傳返畀本機 MCP server，亦會定時查有冇新指令。標籤係根據畫面上嘅網頁內容產生，未必同程式碼入面嘅 component 名一樣。

| 工具 | 用途 |
| --- | --- |
| `annotate(url)` | 開新預覽，舊連結隨即失效。 |
| `get_elements()` | 列出搵到嘅元件名稱、selector、部分文字、位置同尺寸。 |
| `highlight_element(name)` | 用名稱或者 selector 搵出元件，框住佢閃一閃。 |
| `inspect_mode(enabled)` | 開關點擊複製模式。 |
| `rescan_elements()` | 版面改咗之後重新掃描。 |

## 0.2 版預覽注意事項

- 只用自己信任嘅本機 HTTP 網站，網址用 `localhost` 或者 `127.0.0.1`。請用測試資料，MCP 傳返嘅網頁文字可能會交畀模型供應商。
- 每次預覽都有獨立嘅 `*.localhost` 臨時網址。就算用 `UI_ANNOTATOR_PORT` 指定咗埠號，都要開新連結。舊版 `localhost:7077/localhost:3000` 呢類網址已經停用。
- 每個預覽只開一個分頁。連結失效就再叫 AI 用 `annotate` 開過。開到原本網站但開唔到預覽，就檢查瀏覽器係咪將 `*.localhost` 解析去本機。
- 網站嘅 Content Security Policy 可能會阻止工具列載入。用 WebSocket 自動更新畫面、跨網站 iframe 同登入功能亦可能受影響。改完版面可以手動重新整理。

[報告保安問題](SECURITY.md) · [技術說明](docs/SPEC.md) · [MCPware 其他工具](https://github.com/mcpware)
