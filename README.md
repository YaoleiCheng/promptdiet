# PromptDiet · Agent 体检仪

[在线体验 / Try PromptDiet](https://yaoleicheng.github.io/promptdiet/) · [Issue #1 投票 / Vote](https://github.com/YaoleiCheng/promptdiet/issues/1) · MIT 免费开源 / MIT-licensed open source

![PromptDiet offline audit demo](./demo.gif)

## 功能 / Features

- **可验证的 100% 离线体检，零上传。** 页面加载静态资源后，所有分析和导出均在浏览器完成。严格 CSP `connect-src 'none'`。可打开 DevTools 的 Network 面板观察操作，或加载页面后断网试用。  
  **Verifiable 100% offline audit, zero uploads.** After the static page assets load, all analysis and export run in the browser. The page enforces CSP `connect-src 'none'`. Watch DevTools Network during an audit, or go offline after loading the page.
- **四类 MCP / Skill 安全规则。** 检查未锁版本的包、高危 Shell 与权限绕过、远程 MCP 端点、隐藏 Unicode 与可疑提示词。诊断和对照遮盖凭据与本机路径，互斥规则标出双方行号。  
  **Four MCP / Skill rule categories.** Detect unpinned packages, risky shell commands and permission bypasses, remote MCP endpoints, and hidden Unicode or suspicious prompts. Findings and comparisons mask credentials and local paths. Conflicts show both source line numbers.
- **可审阅的一键瘦身。** 对照原稿和精简稿再导出，合法的 `mcp.json` 精简后仍是合法 JSON。分享卡在本地生成，尺寸为 1200×630 PNG。  
  **Reviewable one-click cleanup.** Compare original and optimized text before export. Valid `mcp.json` stays valid JSON. Generate a 1200×630 PNG share card locally.
- **五个样例与三套精简模板。** 首屏加载 `CLAUDE.md` 演示，点击「清空」即可检查自己的配置。  
  **Five examples and three starter templates.** The page opens with a `CLAUDE.md` demo. Click Clear to audit your own configuration.
- **Claude 权限与 Cursor 规则。** 检查 `settings.json` 中过宽的权限和危险 Hook，并标记 `.cursor/rules/*.mdc` 中未限定范围或篇幅较长的常驻规则。  
  **Claude permissions and Cursor rules.** Check `settings.json` for broad permissions and risky hooks. Flag long or unscoped always-applied rules in `.cursor/rules/*.mdc`.
- **匿名 Markdown 对比摘要与规则包投票。** 一键复制类型、评分、Token 节省和诊断计数。在站内选择 A（Claude Code + MCP）、B（Cursor + Monorepo）或 C（Codex + 团队评审与 CI），复制匿名投票摘要后到 Issue #1 留言。摘要仅包含预设分类和统计数据。  
  **Anonymous Markdown summary and rule-pack voting.** Copy the config type, score, token savings, and finding counts. Choose A (Claude Code + MCP), B (Cursor + Monorepo), or C (Codex + team review & CI), then copy an anonymous vote note and post it to Issue #1. Summaries contain only predefined categories and statistics.

## 方法与边界 / Method and limits

Token 数量采用本地字符和词长启发式公式，各模型的实际计数可能不同。静态检查仅供参考，不能替代沙箱隔离或正式安全审计。  
Token counts use a local character and word-length heuristic and can differ from model tokenizers. Static findings are advisory. Use sandbox isolation and formal security audits where required.

## 本地运行 / Run locally

```sh
python -m http.server 8080 --bind 127.0.0.1
```

打开 / Open [http://127.0.0.1:8080/](http://127.0.0.1:8080/).

## 免费规则包投票 / Vote for a free rule pack

在 [GitHub Issue #1](https://github.com/YaoleiCheng/promptdiet/issues/1) 留言 A、B 或 C。 Comment with A, B, or C in the issue.

- **A** · Claude Code + MCP
- **B** · Cursor + Monorepo
- **C** · Codex + 团队规范 / Team conventions
