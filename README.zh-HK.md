# UI Annotator MCP

[English](README.md) · 廣東話 · [v0.2.0](https://github.com/mcpware/ui-annotator-mcp/tree/v0.2.0) · [MIT 授權](LICENSE)

我整 UI Annotator 係想改網頁嗰陣，可以直接指畀 AI 睇我想改邊個位。佢係一個 MCP server，駁到 Claude Code 同 Codex。你喺本機預覽頁撳一下想改嘅元件，將個名貼去對話，AI 就可以喺瀏覽器框返畀你睇。

例如設定頁有三粒掣，粒粒都寫住「編輯」，我淨係想郁電郵地址隔籬嗰粒。

我會開 **Inspect**，撳一撳嗰粒掣。譬如複製到嘅名係 `edit-email`，我就會同 AI 講

> 幫我框住 `edit-email` 畀我睇下先

見到啱嗰粒閃一閃，我就接住講

> 係呀就係呢粒，幫我移近電郵地址少少，中間留返 8 px 就得。另外嗰兩粒唔使郁

用返平時嘅瀏覽器同 terminal 就得，唔使裝 extension，亦唔使喺個 project 加 library 或者買指定嘅 IDE。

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

其他 MCP client 可以用 stdio，指令填 `npx`，參數填 `["-y", "https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz"]`。

### 喺預覽頁揀元件

1. 開個新對話，同 AI 講「用 UI Annotator 開 `http://localhost:3000/settings`」。將例子入面嘅網址換成你自己嘅本機網址。
2. 開 AI 畀你嘅預覽連結，留住呢個分頁。標籤只會喺預覽頁出現。
3. 將滑鼠移到想改嘅位置，就會見到元件嘅名、尺寸同 CSS selector。瀏覽器靠呢個 selector 喺網頁搵返個元件。
4. 開 **Inspect**，撳一下個元件就會複製個名。如果有幾個元件同名，工具會自動複製 CSS selector，咁 AI 就知你揀咗邊個。
5. 將複製到嘅內容貼去對話，叫 AI 框返個元件畀你睇。關返 **Inspect** 就可以照平時咁用個網頁。

### 自己試用

```sh
npx -y https://github.com/mcpware/ui-annotator-mcp/archive/refs/tags/v0.2.0.tar.gz --url http://localhost:3000/settings
```

開 terminal 顯示嘅連結就可以睇同複製標籤。撳 Ctrl+C 結束。呢個模式唔使接 AI。

## AI 睇到啲咩

UI Annotator 會睇瀏覽器顯示緊嘅網頁。例如 `edit-email` 可能係粒掣嘅 HTML id，未必同程式碼入面嘅 component 同名。

UI Annotator 會喺你部機開一個 reverse proxy，喺瀏覽器收到 HTML 之前加埋工具列。預覽頁會將元件清單傳畀本機嘅 MCP server，亦會定時檢查有冇新指令，例如 `highlight_element` 會框住你揀嗰粒掣。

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
