import {analyze, detectType, isJsonType} from './engine.js';
import {samples, templates} from './samples.js';

const copyText = {
  clear:['清空','Clear'],
  demo:['当前已载入演示样例 · 直接粘贴、拖入本地文件或点「清空」检查你的配置','Demo loaded · Paste, drop a local file, or click Clear to audit your own config'],
  copyMarkdown:['复制 Markdown 对比摘要','Copy Markdown summary'],
  optCta:['想要更完整的垂直规则包？查看下方免费规则包投票（A / B / C）↓','Want deeper stack-specific rule packs? Vote A / B / C below ↓'],
  voteTitle:['下一套免费深度规则包 · 投票决定先做哪套','Vote the next free rule pack'],
  voteIntro:['MIT 免费开源，按 GitHub Issue #1 票数优先整理发布。复制纯匿名投票摘要（不含任何源码、凭据或文件名）后前往留言即可。','MIT-licensed and free. Packs are prioritized by GitHub Issue #1 votes. Copy an anonymous vote note (no source, secrets or filename) and post it in the issue.'],
  voteLink:['去 Issue #1 投票 ↗','Vote on Issue #1 ↗'],
  'perm-wildcard':['检测到过宽的 Agent 权限放行。请收敛到具体子命令或目录白名单，避免通配符自动放行。','Overly broad agent permission detected. Narrow permissions to specific subcommands or paths instead of wildcard auto-allow.'],
  'mdc-always-apply':['规则设置了 alwaysApply: true 且未限定范围或篇幅较长，会在每轮对话重复注入。建议改用 globs 按需触发。','alwaysApply: true is enabled without scoped globs or on a long rule file, reloading every turn. Prefer globs for on-demand loading.'],
  brand:['Agent 体检仪','Agent config audit'],
  privacy:['100% 本地离线计算 · 0 网络请求','100% Local & Offline · Zero Network Requests'],
  title:['给 AI 编程指令做个体检','Audit your AI coding instructions'],
  intro:['查找凭据泄露、MCP/Skill 静态风险、规则冲突与上下文膨胀，再生成可审阅的精简配置。','Find leaks, MCP/Skill static risks, conflicting rules and context bloat, then generate a lean config for review.'],
  input:['配置输入','Configuration'], pick:['打开本地文件','Open local file'], type:['配置类型','Config type'],
  auto:['自动识别','Auto-detect'], drop:['直接粘贴，或拖入本地配置文件。','Paste text or drop a local config file here.'],
  placeholder:['粘贴 AGENTS.md、CLAUDE.md、mcp.json 等配置…','Paste AGENTS.md, CLAUDE.md, mcp.json or another config…'],
  samples:['演示样例','Examples'], audit:['体检结果','Audit results'], score:['综合健康分 / 100','Overall health / 100'],
  brevity:['精简度','Brevity'], security:['安全性','Security'], consistency:['一致性','Consistency'], actionability:['可执行性','Actionability'],
  tokens:['估算 Token','Estimated tokens'], ratio:['占 200K 窗口','Of 200K context'], target:['建议精简目标','Target tokens'],
  repeated:['千轮累计 Token','Tokens / 1K turns'],
  estimate:['本地启发式估算，非特定模型官方分词器精确值。千轮开销假设每轮重复加载一次。','Local heuristic, not a model tokenizer. The 1,000-turn estimate assumes one reload per turn.'],
  findings:['诊断发现','Findings'], critical:['高危','Critical'], warning:['警告','Warning'], info:['提示','Info'],
  clean:['当前规则未发现问题。','No findings from the current checks.'], empty:['输入配置或加载样例，查看体检结果。','Enter a config or load an example to see results.'],
  optimize:['精简配置','Lean configuration'], runOptimize:['一键瘦身','Optimize'], optHint:['自动移除重复规则与套话，打码敏感值。请人工解决互斥指令。','Remove duplicate rules and filler, and mask sensitive values. Resolve conflicting instructions manually.'],
  invalid:['修正 JSON 语法后再生成精简文件。','Fix the JSON syntax before generating the optimized file.'],
  before:['原文（已打码）','Before (masked)'], after:['精简后','After'],
  chars:['字符','characters'], savings:['预计节省','Estimated savings'], copy:['复制精简配置','Copy config'], saveConfig:['下载配置','Download config'],
  share:['PNG 体检分享卡','PNG audit card'], runShare:['生成分享卡','Generate card'], savePng:['下载 PNG','Download PNG'],
  shareHint:['卡片包含文件名与诊断统计。分享前请确认文件名适合公开。','The card shows the filename and audit statistics. Check the filename before sharing.'],
  noUpload:['100% 本地 · 零上传','100% local · zero uploads'], templates:['精简模板','Lean templates'],
  load:['载入体检','Load'], copyTemplate:['复制','Copy'], local:['100% 浏览器本地运行 · 零上传','100% in-browser · zero uploads'],
  rulePackFeedback:['投票规则包 / 反馈误报','Vote rule packs / Report issue'],
  disclaimer:['Token 估算与规则体检仅供参考，不替代正式安全审计。','Token estimates and rule checks are for reference and do not replace a formal security audit.'],
  feedback:['复制匿名诊断摘要','Copy anonymous summary'], copied:['已复制','Copied'], copyFailed:['复制失败，请检查浏览器剪贴板权限。','Copy failed. Check browser clipboard permissions.'],
  readFailed:['无法读取本地文件。','Unable to read the local file.'],
  secret:['检测到明文凭据。使用环境变量或密钥管理器注入，例如 ${YOUR_API_KEY}。','Plaintext credential found. Inject it with an environment variable or secret manager, for example ${YOUR_API_KEY}.'],
  path:['检测到本机绝对路径。以 <PROJECT_ROOT> 或运行时环境变量替换。','Local absolute path found. Use <PROJECT_ROOT> or a runtime environment variable.'],
  conflict:['互斥指令','Conflicting instructions'], duplicate:['规则重复或高度相似。','Duplicate or highly similar rule.'],
  filler:['可删去低信息密度套话。','Remove low-information filler.'], paragraph:['连续段落超过 350 字或词。','Continuous paragraph exceeds 350 characters or words.'],
  code:['代码块较长，可考虑移入独立文件。','Long code block. Consider referencing a separate file.'],
  json:['JSON 语法无效，请检查标记行附近的键名、引号和分隔符。','Invalid JSON syntax. Check keys, quotes and separators near the reported line.'],
  'json-redaction':['自动替换无法保持 JSON 语法，请手动处理敏感值。','Automatic replacement could not preserve valid JSON. Edit sensitive values manually.'],
  'mcp-unpinned':['包版本未精确锁定。审查来源后，固定到已验证的版本（如 npm 的 @x.y.z 或 uvx 的 ==x.y.z）。','Package version is unpinned. Review the source and pin a verified version (such as @x.y.z for npm or ==x.y.z for uvx).'],
  'mcp-shell':['发现 Shell、管道执行或权限绕过。核查启动方式，使用专用入口并保留最小权限护栏。','Shell execution or a permission bypass detected. Review the launch method, use a dedicated entry point and keep least-privilege controls.'],
  'mcp-remote-http':['远程 MCP 端点使用明文 HTTP。核查服务归属并改用受信任的 HTTPS 端点。','Remote MCP endpoint uses plaintext HTTP. Verify the operator and switch to a trusted HTTPS endpoint.'],
  'mcp-remote':['发现远程 MCP 端点。核实第三方域名归属、鉴权范围与数据出境边界。','Remote MCP endpoint detected. Verify domain ownership, authorization scope and where data may be sent.'],
  'mcp-poisoning':['发现隐藏字符或提示词劫持线索。可疑指令行需人工核查并手动移除，不替代正式安全审计。','Hidden characters or instruction hijacking detected. Review suspicious instructions and remove them manually. A formal security audit is still required.'],
  commands:['补充可运行的构建或测试命令。','Document runnable build or test commands.'],
  scope:['明确目录和修改范围。','Define directories and edit boundaries.'],
  guardrails:['明确禁止操作。','Document prohibited actions.'],
  'git-commit':['禁止提交与自动提交','no commits vs automatic commits'],
  'git-push':['禁止推送与自动推送','no pushes vs automatic pushes'],
  'package-manager':['pnpm / yarn 与 npm','pnpm / yarn vs npm'],
  'reply-language':['中文与英文回复','Chinese vs English replies'],
  comments:['禁止注释与逐行注释','no comments vs comments on every line'],
};

const el = id => document.getElementById(id);
let language = 0, fileName = '', activeSample = -1, report, optimized = false, hasCard = false, statusTimer, revision = 0;
const t = key => copyText[key][language];
const number = value => value.toLocaleString(language ? 'en-US' : 'zh-CN');
const percent = value => value.toFixed(1) + '%';
const displayFile = () => fileName || report.type;
const packs = [
  ['A','Claude Code + MCP',['Claude Code + MCP 安全与精简包','Claude Code + MCP security & lean pack'],
    ['最小权限 settings.json 白名单 / 锁版本 mcp.json 模板 / 低冗余 CLAUDE.md 结构','Least-privilege settings.json allowlist / pinned mcp.json template / lean CLAUDE.md structure']],
  ['B','Cursor + Monorepo',['Cursor + Monorepo 规则拆分包','Cursor + Monorepo rules pack'],
    ['按 globs 触发的 .mdc 拆分模板 / 全局上下文护栏 / 多包测试边界','Glob-scoped .mdc templates / global context guardrails / multi-package test boundaries']],
  ['C','Codex + team review & CI',['Codex + 团队评审与 CI 规范包','Codex + team review & CI pack'],
    ['目录可写边界清单 / 可复现构建与测试命令 / 禁自动 commit 与 push 护栏','Writable directory boundaries / reproducible build and test commands / guardrails against automatic commits and pushes']],
];
function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  if (className) element.className = className;
  return element;
}
function action(label, handler) {
  const button = node('button',label);
  button.type = 'button';
  button.addEventListener('click',handler);
  return button;
}

for (const [value,label] of [['auto',''], ...['AGENTS.md','CLAUDE.md','DESIGN.md','.cursorrules','SKILL.md','mcp.json','settings.json'].map(type => [type,type]), ['*.mdc','.cursor/rules/*.mdc']]) {
  const option = node('option',label);
  option.value = value;
  el('type').append(option);
}
function load(text,name = '', sample = -1) {
  revision++;
  fileName = name;
  activeSample = sample;
  el('editor').value = text;
  el('type').value = 'auto';
  update();
}
function update() {
  optimized = false;
  hasCard = false;
  const text = el('editor').value;
  const type = el('type').value;
  report = analyze(text,type === 'auto' ? detectType(text,fileName) : type);
  render();
}
function renderChoices() {
  el('samples').replaceChildren(...samples.map((sample,index) => {
    const button = action('',() => load(sample.text,sample.type,index));
    button.dataset.sample = index;
    button.setAttribute('aria-pressed',String(index === activeSample));
    button.append(node('b',sample.type),node('small',sample.label[language]));
    return button;
  }));
  el('templates').replaceChildren(...templates.map(template => {
    const card = node('article',undefined,'template');
    const controls = node('div',undefined,'actions');
    controls.append(action(t('load'),() => load(template.text,'AGENTS.md')),action(t('copyTemplate'),() => clipboard(template.text)));
    card.append(node('h3',template.label[language]),controls);
    return card;
  }));
}
const scoreColors = {healthy:'#0F766E',warning:'#B45309',risk:'#B91C1C'};
const gradeTone = grade => grade === 'A' ? 'healthy' : grade === 'D' ? 'risk' : 'warning';
const dimensionTone = score => score >= 75 ? 'healthy' : score >= 60 ? 'warning' : 'risk';
const tokenCount = count => number(count)+' '+(language ? (count === 1 ? 'token' : 'tokens') : 'Token');

function findingsCount() {
  const warnings = language && report.warning !== 1 ? 'Warnings' : t('warning');
  return number(report.critical) + ' ' + t('critical') + ' / ' + number(report.warning) + ' ' + warnings;
}
const health = () => report.overall+'/100 ('+report.grade+')';
function markdownSummary() {
  const code = value => '\x60'+value+'\x60';
  const tokens = code(number(report.tokens)+' → '+tokenCount(report.afterTokens));
  const url = 'https://yaoleicheng.github.io/promptdiet/';
  return (language ? [
    'PromptDiet local audit summary (zero upload)',
    '- Type: '+code(report.type)+' | Health: '+code(health()),
    '- Lean diff: '+tokens+' ('+code(percent(report.savings))+' saved) | Findings: '+code(findingsCount()),
    '- Offline audit: '+url,
  ] : [
    'PromptDiet 本地体检摘要（0 上传）',
    '- 类型：'+code(report.type)+'｜健康分：'+code(health()),
    '- 精简对照：'+tokens+'（节省 '+code(percent(report.savings))+'）｜诊断：'+code(findingsCount()),
    '- 在线离线体检：'+url,
  ]).join('\n');
}
function renderVotes() {
  el('vote-grid').replaceChildren(...packs.map(([id,shortName,title,details]) => {
    const card = node('article',undefined,'template vote-card');
    const copy = action(language ? 'Copy vote '+id : '复制 '+id+' 投票摘要',() => {
      const audit = el('editor').value.trim() ? 'local audit: '+report.type+', '+health() : 'rule pack poll';
      clipboard('Vote '+id+' ('+shortName+') — PromptDiet '+audit);
    });
    copy.dataset.vote = id;
    const link = node('a',t('voteLink'),'static-link vote-link');
    link.href = 'https://github.com/YaoleiCheng/promptdiet/issues/1';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.dataset.voteLink = id;
    const controls = node('div',undefined,'actions');
    controls.append(copy,link);
    card.append(node('h3',id+' · '+title[language]),node('p',details[language],'hint'),controls);
    return card;
  }));
}
function renderResults() {
  const result = el('results');
  el('active-file').textContent = displayFile();
  result.replaceChildren();
  if (!el('editor').value.trim()) {
    result.append(node('p',t('empty'),'hint'));
    return;
  }
  const band = node('div',undefined,'scoreband');
  const headline = node('div');
  const numeric = node('div',String(report.overall),'score-number');
  numeric.id = 'score';
  numeric.dataset.score = report.overall;
  const grade = node('small',report.grade);
  grade.style.setProperty('--score-color',scoreColors[gradeTone(report.grade)]);
  numeric.append(grade);
  headline.append(numeric,node('p',t('score'),'score-label'));
  const dimensions = node('div');
  for (const [key,value] of Object.entries(report.dimensions)) {
    const row = node('div',undefined,'dimension');
    const progress = document.createElement('progress');
    progress.max = 100;
    progress.value = value;
    progress.style.setProperty('--score-color',scoreColors[dimensionTone(value)]);
    progress.setAttribute('aria-label',t(key));
    row.append(node('span',t(key)),progress,node('span',String(value)));
    dimensions.append(row);
  }
  band.append(headline,dimensions);
  const metrics = node('div',undefined,'metrics');
  for (const [key,value] of [['tokens',number(report.tokens)],['ratio',report.ratio.toFixed(3)+'%'],['target',number(report.target)],['repeated',number(report.repeated)]]) {
    const metric = node('div',undefined,'metric');
    metric.append(node('b',value),node('span',t(key)));
    metrics.append(metric);
  }
  const head = node('div',undefined,'findings-head');
  head.append(node('h3',t('findings')),node('span',findingsCount(),'summary'));
  const findings = node('ul',undefined,'findings');
  const priority = ['critical','warning','info'];
  for (const issue of [...report.findings].sort((a,b) => priority.indexOf(a.severity)-priority.indexOf(b.severity))) {
    const row = node('li',undefined,'finding');
    row.dataset.finding = issue.id;
    const position = [issue.line,issue.other].filter(Boolean).map(line => 'L'+line).join(' / ');
    const message = node('div',t(issue.id)+(issue.pair ? ' · '+t(issue.pair) : ''));
    if (position || issue.snippet) message.append(node('small',[position,issue.snippet].filter(Boolean).join(' · ')));
    row.append(node('span',t(issue.severity),'severity '+issue.severity),message);
    findings.append(row);
  }
  result.append(band,metrics,node('p',t('estimate'),'hint'),head,report.findings.length ? findings : node('p',t('clean'),'hint'));
}
function renderComparison() {
  el('comparison').hidden = !optimized;
  el('opt-hint').hidden = optimized;
  el('opt-hint').textContent = report.canOptimize ? t('optHint') : t('invalid');
  if (!optimized) {
    el('before').textContent = '';
    el('after').textContent = '';
    return;
  }
  el('before').textContent = report.masked;
  el('after').textContent = report.optimized;
  el('compare-stats').textContent = number(report.chars)+' → '+number(report.afterChars)+' '+t('chars')+
    ' · '+number(report.tokens)+' → '+tokenCount(report.afterTokens)+' · '+t('savings')+' '+percent(report.savings);
}
function render() {
  document.documentElement.lang = language ? 'en' : 'zh-CN';
  for (const element of document.querySelectorAll('[data-i]')) element.textContent = t(element.dataset.i);
  el('editor').placeholder = t('placeholder');
  el('type').options[0].textContent = t('auto');
  const empty = !el('editor').value.trim();
  el('optimize').disabled = empty || !report.canOptimize;
  el('clear').disabled = !el('editor').value;
  el('demo-banner').hidden = activeSample === -1;
  el('share').disabled = empty;
  el('feedback').disabled = empty;
  el('preview').hidden = !hasCard;
  el('share-hint').hidden = hasCard;
  renderChoices();
  renderResults();
  renderComparison();
  if (hasCard) drawCard();
}
function drawCard() {
  const canvas = el('card'), context = canvas.getContext('2d');
  function rect(x,y,w,h,color) {
    context.fillStyle = color;
    context.fillRect(x,y,w,h);
  }
  function text(value,x,y,size,color = '#16161A',weight = 500,max = 1064) {
    context.fillStyle = color;
    context.font = weight+' '+size+'px "Microsoft YaHei", "Segoe UI", sans-serif';
    let shown = String(value);
    if (context.measureText(shown).width > max) {
      const units = [...shown];
      while (units.length && context.measureText(units.join('')+'…').width > max) units.pop();
      shown = units.join('')+'…';
    }
    context.fillText(shown,x,y);
  }
  rect(0,0,1200,630,'#F7F6F2');
  rect(32,32,1136,566,'#FFFFFF');
  rect(32,32,1136,6,'#0F766E');
  text('PromptDiet',68,96,35,'#0F766E',750);
  text(t('brand'),68,133,21,'#5A5A66');
  text(displayFile(),68,187,29,'#16161A',650,1040);
  rect(68,206,1064,1,'#E3E1DA');
  text(report.overall,70,341,115,'#16161A',750);
  text(report.grade,295,337,46,scoreColors[gradeTone(report.grade)],750);
  text(t('score'),72,384,22,'#5A5A66');
  Object.entries(report.dimensions).forEach(([key,value],index) => {
    const y = 253 + index * 49;
    text(t(key),474,y,20,'#16161A',600,170);
    rect(653,y-12,391,10,'#E3E1DA');
    rect(653,y-12,391*value/100,10,scoreColors[dimensionTone(value)]);
    text(value,1060,y,19,'#16161A',650);
  });
  rect(68,439,1064,95,'#F7F6F2');
  text(t('tokens')+'  '+number(report.tokens),86,476,22,'#16161A',650);
  text(t('savings')+'  '+(report.canOptimize ? tokenCount(report.tokens-report.afterTokens)+' ('+percent(report.savings)+')' : '—'),86,510,21,'#0F766E');
  text(findingsCount(),680,491,22,report.critical?'#B91C1C':report.warning?'#B45309':'#0F766E',650,425);
  text(t('noUpload'),68,572,19,'#0F766E',650);
}
function status(key) {
  clearTimeout(statusTimer);
  el('status').hidden = false;
  el('status').textContent = t(key);
  statusTimer = setTimeout(() => { el('status').hidden = true; },2000);
}
async function clipboard(text) {
  try { await navigator.clipboard.writeText(text); status('copied'); }
  catch { status('copyFailed'); }
}
function download(url,name) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
}
async function readFile(file) {
  if (!file) return;
  activeSample = -1;
  el('demo-banner').hidden = true;
  renderChoices();
  const ticket = ++revision;
  try {
    const text = await file.text();
    if (ticket === revision) load(text.replace(/^\uFEFF/,''),file.name);
  } catch { if (ticket === revision) status('readFailed'); }
}
el('language').onclick = () => { language = 1-language; render(); renderVotes(); };
el('editor').addEventListener('input',() => {
  revision++;
  if (activeSample !== -1) fileName = '';
  activeSample = -1;
  update();
});
el('type').onchange = update;
el('pick').onclick = () => el('file').click();
el('clear').onclick = () => { load(''); el('editor').focus(); };
el('file').onchange = () => { readFile(el('file').files[0]); el('file').value = ''; };
const drop = document.querySelector('.input-panel');
drop.addEventListener('dragover',event => {
  if (!event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  drop.classList.add('drag');
});
drop.addEventListener('dragleave',event => { if (!drop.contains(event.relatedTarget)) drop.classList.remove('drag'); });
drop.addEventListener('drop',event => {
  drop.classList.remove('drag');
  if (!event.dataTransfer.files.length) return;
  event.preventDefault();
  readFile(event.dataTransfer.files[0]);
});
el('optimize').onclick = () => { optimized = true; renderComparison(); };
el('copy').onclick = () => clipboard(report.optimized);
el('copy-md').onclick = () => clipboard(markdownSummary());
el('download').onclick = () => {
  const isJson = isJsonType(report.type);
  const extension = isJson ? 'json' : report.type === '*.mdc' ? 'mdc' : 'md';
  const sourceName = fileName || (report.type === '*.mdc' ? 'cursor-rule' : report.type);
  const name = sourceName.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'').trim() || 'config';
  const url = URL.createObjectURL(new Blob([report.optimized],{type:isJson?'application/json':'text/markdown'}));
  download(url,name+'.lean.'+extension);
  setTimeout(() => URL.revokeObjectURL(url),1000);
};
el('share').onclick = () => { hasCard = true; render(); };
el('save-card').onclick = () => download(el('card').toDataURL('image/png'),'promptdiet-'+(language?'en':'zh')+'.png');
el('feedback').onclick = () => clipboard([
  'PromptDiet',report.type,report.overall+'/100 ('+report.grade+')',
  ...Object.entries(report.dimensions).map(([key,value]) => t(key)+' '+value),
  t('tokens')+' '+number(report.tokens),findingsCount(),
].join('\n'));
load(samples[0].text,samples[0].type,0);
renderVotes();
