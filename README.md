# PromptDiet v1.1 · Agent 体检仪

PromptDiet 是一个本地静态工具，用于检查 AGENTS.md、CLAUDE.md、DESIGN.md、.cursorrules、SKILL.md 和 mcp.json。配置读取、诊断、精简、复制和 PNG 渲染均在浏览器内完成。页面只从本机加载静态源码，运行时无外部请求，无上传、持久化或遥测。

## 打开原型

在本目录启动仅绑定回环地址的静态服务，然后访问 http://127.0.0.1:8080/。例如有 Python 3 时可运行：

    python -m http.server 8080 --bind 127.0.0.1

浏览器通过本机 HTTP 加载 ES Modules。当前加载方式需要本地静态服务，直接双击 index.html 会受到浏览器对 file URL 的模块加载限制。Node 22 验收脚本自带仅监听回环地址的临时服务。

粘贴、选择或拖入单个文件即可分析。可手动覆盖类型，也可用四个演示样例或三套模板试用。精简之后先检查对照，再复制或下载结果。JSON 导出需要原始配置语法合法。分享卡含文件名和统计，匿名摘要只含配置类型与统计。

## 诊断方法

- Token 估算按汉字约 1.3 Token、非汉字字母或数字词每四字符约一 Token（每词最少一 Token）、标点和符号约 0.6 Token 计数后向上取整。200K 比例以 200,000 为分母。千轮估算按原始配置每轮加载一次计算。
- 四维加权为精简度 23%、安全性 34%、一致性 25%、可执行性 18%。总分 90、75、60 分分别对应 A、B、C 的下界。
- 规则检测覆盖常见凭据、路径和互斥表达。相似规则只提示，自动去重限于文本相同的规则。长段落、长代码块和冲突请人工处理。占位符需要按实际客户端的环境变量支持情况手动配置。
- v1.1 检查未锁版本的 MCP 包、高危 Shell 和权限绕过、远程 MCP 端点，以及隐藏字符和提示词劫持线索。非文件首部的隐藏控制字符会在精简时清除。可疑指令行需人工核查并手动移除。
- 对照的原文列会遮盖命中的敏感值。编辑器仍保留用户输入，便于本机修改。体检是启发式检查，结果仅供参考，不替代正式安全审计。

## 受管验收

    powershell.exe -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File C:\SideHustle\infra\runner\run-managed.ps1 -FilePath C:\SideHustle\workspace\scripts\verify_exp_agent_config_audit.ps1 -WorkingDirectory C:\SideHustle\workspace

验收使用指定的 Node 22 和受管的独立无头 Chrome。报告、桌面与移动端截图以及双语分享卡输出到 verification/。移动截图以 2× 像素密度保存。

## 传播卡片

    powershell.exe -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File C:\SideHustle\infra\runner\run-managed.ps1 -FilePath C:\SideHustle\workspace\scripts\render_promptdiet_dist_cards.ps1 -WorkingDirectory C:\SideHustle\workspace

五张 PNG、HTML/CSS 模板和渲染清单均位于 distribution-2026-12-15/。渲染器从引擎和内置样例读取评分、Token 和诊断统计，并在清单中记录计算快照和每张图的验收结果。
