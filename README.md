# PromptDiet

[Open PromptDiet](https://yaoleicheng.github.io/promptdiet/)

PromptDiet audits and trims AI coding configuration files: `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `SKILL.md`, and `mcp.json`. Paste or drop a file to estimate its token footprint, flag common plaintext secrets and local paths, and spot duplicate or conflicting rules. Generate a lean copy and export a PNG audit card in English or Chinese.

All processing happens in your browser. The static site loads its own assets over HTTPS and uses a strict Content Security Policy with `connect-src 'none'` and `form-action 'none'`. There are no uploads or tracking scripts.

Token counts and rule findings are heuristic. Review the findings and suggested edits before using them. Vote for rule packs or report false positives in [GitHub Issues](https://github.com/YaoleiCheng/promptdiet/issues).

Released under the [MIT License](LICENSE).
