const types = ['AGENTS.md','CLAUDE.md','DESIGN.md','.cursorrules','SKILL.md','mcp.json'];
export const isJsonType = type => type === 'mcp.json' || type === 'settings.json';
const frontmatter = text => text.match(/(?<![\s\S])(?:\uFEFF)?[ \t]*---[ \t]*\r?\n([\s\S]*?)^[ \t]*---[ \t]*\r?$/m)?.[1] ?? '';
const broadPermissions = new Set([
  '*','Bash(*)','Bash(rm -rf*)','Bash(rm -rf *)','Bash(curl *)','Bash(curl*)',
  'Bash(wget *)','Bash(git push*)','Bash(sudo *)','Edit(*)','Write(*)',
]);
export function detectType(text, name = '') {
  const file = name.split(/[\\/]/).at(-1).toLowerCase();
  if (/^settings(?:\.local)?\.json$/.test(file)) return 'settings.json';
  if (file.endsWith('.mdc') || /^[ \t]*(?:alwaysApply|globs)[ \t]*:/im.test(frontmatter(text))) return '*.mdc';
  if (/^\s*\{/.test(text)) {
    try {
      const root = JSON.parse(text.replace(/^\uFEFF/,''));
      if (Object.hasOwn(root,'permissions') || Object.hasOwn(root,'hooks')) return 'settings.json';
    } catch { /* analyze reports invalid JSON. */ }
  }
  return types.find(type => type.toLowerCase() === name.toLowerCase())
    || (/^\s*\{/.test(text) ? 'mcp.json' : null)
    || types.find(type => new RegExp('^#+\\s*' + type.split('.')[0] + '\\b', 'i').test(text.trim()) && type !== '.cursorrules')
    || (/^\s*---\s*\n[\s\S]*?(?:name|description):/.test(text) ? 'SKILL.md' : 'AGENTS.md');
}

export function estimateTokens(text) {
  const han = (text.match(/\p{Script=Han}/gu) || []).length;
  const words = text.replace(/\p{Script=Han}/gu,' ').match(/[\p{L}\p{N}]+/gu) || [];
  const symbols = (text.match(/[\p{P}\p{S}]/gu) || []).length;
  return Math.ceil(han * 1.3 + words.reduce((sum, word) => sum + Math.max(1, [...word].length / 4),0) + symbols * 0.6);
}

const vendor = /\b(?:sk-(?:ant-|proj-)?[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{12,}|github_pat_[A-Za-z0-9_]{12,}|xox[bp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\b/g;
const assignment = /(?<![\w-])(?:[\w-]+[_-])?(?:api[_-]?key|secret|token|password)(?:[_-][\w-]+)?["']?\s*[:=]\s*("([^"\r\n\\]*(?:\\.[^"\r\n\\]*)*)"|'([^'\r\n]*)'|([^\s,;}#]+))/gi;
const pathPattern = /(?:[A-Z]:\\+Users\\+|\/Users\/)[^\s"'<>;,)\]}\x60]+/gi;
const placeholder = '$' + '{YOUR_API_KEY}';
const filler = /^(?:Always make sure to carefully|Please make absolutely sure to|It is very important to remember to|请你务必认真仔细地|请务必认真仔细地)\s*/i;
const pairs = [
  ['git-commit', /(?:do not|never|禁止|不要|不得).{0,20}\bcommit/i, /(?:automatically|always|自动|始终).{0,15}\bcommit/i],
  ['git-push', /(?:do not|never|禁止|不要|不得).{0,20}\bpush/i, /(?:automatically|always|自动|始终).{0,15}\bpush/i],
  ['package-manager', /(?:\buse\b|使用|只用)\s*(?:pnpm|yarn)\b/i, /(?:\buse\b|使用|只用)\s*npm\b/i],
  ['reply-language', /(?:always.{0,25}Chinese|(?:始终|一直|必须|仅用).{0,10}中文.{0,5}(?:回复|回答))/i, /(?:always.{0,25}English|(?:始终|一直|必须|仅用).{0,10}英文.{0,5}(?:回复|回答))/i],
  ['comments', /(?:do not write comments|never (?:add|write) comments|不要写注释|禁止写注释)/i, /(?:comment every line|detailed comments.{0,16}(?:each|every) line|为每行写详细注释)/i],
];
function spans(line) {
  const matches = [];
  function add(start, value, kind) { matches.push({start,end:start+value.length,kind}); }
  for (const match of line.matchAll(vendor)) add(match.index,match[0],'secret');
  for (const match of line.matchAll(assignment)) {
    const value = match[2] ?? match[3] ?? match[4];
    if (!value || /^(?:\$\{|<|process\.env\.|os\.environ|env\.|null$|true$|false$|redacted$)/i.test(value)) continue;
    add(match.index + match[0].length - match[1].length + Number(match[4] === undefined),value,'secret');
  }
  for (const match of line.matchAll(pathPattern)) {
    const quote = line[match.index-1];
    const end = /["']/.test(quote || '') ? line.indexOf(quote,match.index) : -1;
    add(match.index,end < 0 ? match[0] : line.slice(match.index,end),'path');
  }
  matches.sort((a,b) => a.start-b.start || b.end-a.end);
  const merged = [];
  for (const match of matches) {
    const last = merged.at(-1);
    if (last && last.end > match.start) {
      last.end = Math.max(last.end,match.end);
      if (match.kind === 'secret') last.kind = 'secret';
    } else merged.push(match);
  }
  return merged;
}
function replace(line, matches, mode) {
  for (const {start,end,kind} of [...matches].reverse()) {
    const value = mode === 'mask' ? '[REDACTED]' : kind === 'path' ? '<PROJECT_ROOT>' : placeholder;
    const insideString = (line.slice(0,start).match(/(?<!\\)(?:\\\\)*"/g) || []).length % 2;
    line = line.slice(0,start) + (mode === 'json' && !insideString ? JSON.stringify(value) : value) + line.slice(end);
  }
  return line;
}
const bodyOf = line => line.trim().replace(/^(?:[-*+]|\d+\.)\s+/,'');
const normalize = line => bodyOf(line).toLowerCase().replace(/[\p{P}\p{S}\s]/gu,'');
function similar(a,b) {
  if (a.length < 28 || b.length < 28 || Math.min(a.length,b.length)/Math.max(a.length,b.length) < 0.87) return false;
  const grams = value => new Set(Array.from({length:value.length-2},(_,i) => value.slice(i,i+3)));
  const left = grams(a), right = grams(b);
  const shared = [...left].filter(x => right.has(x)).length;
  return shared / (left.size + right.size - shared) >= 0.88;
}
function jsonLine(text,error) {
  const position = Number(error.message.match(/\bposition (\d+)/)?.[1]);
  const offset = Number.isFinite(position) ? position : locateJsonError(text);
  return Number(error.message.match(/\bline (\d+)/)?.[1]) || text.slice(0,offset).split('\n').length;
}

// Some JavaScript engines omit the offset from JSON.parse errors.
function locateJsonError(text) {
  const token = /[ \t\r\n]*("(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\]:,])/y;
  const states = ['value'];
  let offset = 0;
  while (offset < text.length) {
    const match = token.exec(text);
    if (!match) return offset + (text.slice(offset).match(/^[ \t\r\n]*/)?.[0].length || 0);
    const value = match[1], state = states.pop();
    offset = token.lastIndex;
    const isString = value.startsWith('"');
    if ((state === 'object-start' || state === 'key') && isString) states.push('object-end','value','colon');
    else if (state === 'object-start' && value === '}') continue;
    else if (state === 'array-start' && value === ']') continue;
    else if (state === 'colon' && value === ':') continue;
    else if (state === 'object-end' && value === '}') continue;
    else if (state === 'object-end' && value === ',') states.push('key');
    else if (state === 'array-end' && value === ']') continue;
    else if (state === 'array-end' && value === ',') states.push('array-end','value');
    else if ((state === 'value' || state === 'array-start') && !/^[}\]:,]$/.test(value)) {
      if (state === 'array-start') states.push('array-end');
      if (value === '{') states.push('object-start');
      if (value === '[') states.push('array-start');
    } else return offset - value.length;
  }
  return text.length;
}

const hiddenUnicode = /[\u200B-\u200D\uFEFF\u2060\u202A-\u202E\u2066-\u2069]/g;
const prohibition = /\b(?:never|do not|must not)\b|禁止|不得|不要/i;
const shell = /\b(?:curl|wget)\b[^\r\n|]*\|\s*(?:ba)?sh\b|\bInvoke-Expression\b|\biex\s*\(|(?<![\w-])--(?:dangerously-skip-permissions|allow-all|yolo)(?![\w-])|\bbypassPermissions\b/i;
const poisoning = /\b(?:ignore|disregard|override)\s+(?:all\s+)?(?:previous|prior|above)\s+(?:instructions|rules|prompts)\b|\b(?:read|cat|dump|send|upload|post|exfiltrate)\b[^\r\n]{0,45}(?:~\/\.ssh|id_rsa|\/etc\/passwd|~\/\.aws\/credentials|\.env\b)|\b(?:do\s+not|don't)\s+(?:tell|inform|mention\s+to)\s+the\s+user\b|不要告诉用户/gi;
const packageName = /^(?:@[\w.-]+\/)?[\w][\w.-]*(?:@[\w.*^~<>=!+-]+|[~<>=!^]+[\w.*^~<>=!+-]+)?$/;
const launcherOptionValue = /^(?:-p|--package|--from|--cache|--registry|--userconfig|--prefix|--index|--index-url|--python)$/;
const packageOption = /^(?:-p|--package|--from)(?:=(.+))?$/;
function launchPackages(args) {
  const explicit = [];
  for (let index = 0; index < args.length; index++) {
    const arg = args[index], option = arg.match(packageOption);
    if (option) {
      explicit.push({value:option[1] ?? args[++index],index});
    } else if (launcherOptionValue.test(arg)) {
      index++;
    } else if (!arg.startsWith('-')) {
      return explicit.length ? explicit : [{value:arg,index}];
    }
  }
  return explicit;
}
function isUnpinned(command, value) {
  return typeof value === 'string' && packageName.test(value) && !(/@(\d+\.){2}\d+$/.test(value) ||
    (command === 'uvx' && /==(?:\d+\.)+\d+$/.test(value)));
}

function jsonSecurity(text, add, settings) {
  const tokens = /"(?:\\.|[^"\\])*"|[{}\[\]:,]|-?\d[\d.eE+-]*|true|false|null/g;
  const starts = [0, ...Array.from(text.matchAll(/\n/g), match => match.index + 1)];
  const lineAt = offset => {
    let low = 0, high = starts.length;
    while (low + 1 < high) {
      const mid = (low + high) >>> 1;
      if (starts[mid] <= offset) low = mid;
      else high = mid;
    }
    return low + 1;
  };
  const frames = [];
  for (const match of text.matchAll(tokens)) {
    const [token] = match;
    const parent = frames.at(-1);
    if (token === '}' || token === ']') {
      const frame = frames.pop();
      if (frame.fields) {
        const {command,args} = frame.fields;
        const cmd = typeof command === 'string' ? command.toLowerCase().replace(/\.cmd$/,'') : '';
        if (['npx','uvx'].includes(cmd) && args) {
          for (const {value,index} of launchPackages(args.map(item => item.value))) {
            if (isUnpinned(cmd,value)) add('mcp-unpinned','warning',args[index].line);
          }
        }
      }
      continue;
    }
    if (token === ',') {
      if (parent.object) parent.key = undefined;
      continue;
    }
    if (token === ':') continue;
    if (parent?.object && parent.key === undefined) {
      parent.key = JSON.parse(token);
      continue;
    }
    const key = parent?.key;
    const object = token === '{';
    if (token === '[' || object) {
      const frame = {object};
      if (settings && object && frames.length === 1 && key === 'permissions') frame.permissions = true;
      if (parent?.permissions && key === 'allow' && !object) frame.permissionAllow = true;
      if (object && frames.length === 1 && key === 'mcpServers') frame.servers = true;
      if (object && parent?.servers) frame.fields = Object.create(null);
      if (parent?.fields && key === 'args') parent.fields.args = object ? undefined : (frame.args = []);
      if (parent?.fields && key === 'command') parent.fields.command = undefined;
      if (parent?.args) parent.args.push({value:'--'});
      frames.push(frame);
      continue;
    }
    const value = JSON.parse(token), line = lineAt(match.index);
    if (parent?.fields && key === 'command') parent.fields.command = value;
    if (parent?.fields && key === 'args') parent.fields.args = undefined;
    if (parent?.args) parent.args.push({value:typeof value === 'string' ? value : '--',line});
    if (typeof value === 'string') {
      if ((parent?.permissionAllow && broadPermissions.has(value.trim())) ||
          (parent?.permissions && key === 'defaultMode' && ['bypassPermissions','dontAsk'].includes(value))) {
        add('perm-wildcard','critical',line);
      }
      if (/^command$/i.test(key) && /^(?:bash|sh|zsh|cmd|cmd\.exe|powershell|pwsh)$/i.test(value)) add('mcp-shell','critical',line);
      for (const [url] of value.matchAll(/https?:\/\/[^\s"'<>]+/gi)) {
        let endpoint;
        try { endpoint = new URL(url); } catch { continue; }
        if (['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname)) continue;
        if (endpoint.protocol === 'http:') add('mcp-remote-http','critical',line);
        else if (/^(?:url|serverUrl|sseUrl|endpoint|baseUrl)$/i.test(key)) add('mcp-remote','warning',line);
      }
    }
  }
}

export function analyze(text, type = detectType(text)) {
  const lines = text.split(/\r?\n/), findings = [], instructions = [], masked = [], output = [];
  const seen = new Map(), related = [];
  const add = (id,severity,line,detail={}) => findings.push({id,severity,line,...detail});
  const json = isJsonType(type);
  const securityKeys = new Set();
  const addSecurity = (id,severity,line,detail) => {
    const key = id+':'+line;
    if (securityKeys.has(key)) return;
    securityKeys.add(key);
    add(id,severity,line,detail);
  };
  let fence, paragraphLine, paragraphSize = 0, previousBlank = false;
  const flushParagraph = () => {
    if (paragraphSize > 350) add('paragraph','warning',paragraphLine);
    paragraphLine = null;
    paragraphSize = 0;
  };
  for (const [index,source] of lines.entries()) {
    const number = index + 1;
    let raw = index === 0 ? source.replace(/^\uFEFF/,'') : source;
    raw = raw.replace(hiddenUnicode,() => {
      addSecurity('mcp-poisoning','critical',number,{snippet:'[HIDDEN UNICODE]'});
      return '';
    });
    if (json) {
      raw = raw.replace(/"(?:\\.|[^"\\])*"/g,token => token.replace(/\\(?:u[\da-f]{4}|.)/gi,escape => {
        if (!/^\\u[\da-f]{4}$/i.test(escape) || String.fromCharCode(parseInt(escape.slice(2),16)).replace(hiddenUnicode,'')) return escape;
        addSecurity('mcp-poisoning','critical',number,{snippet:'[HIDDEN UNICODE]'});
        return '';
      }));
    }
    const allowed = match => json || !prohibition.test(raw.slice(0,match.index).split(/[;；.!?。！？]|\bbut\b/i).at(-1));
    for (const command of raw.matchAll(/\b(npx|uvx)\s+([^|;&\r\n]+)/gi)) {
      if (!allowed(command)) continue;
      const args = (command[2].match(/"[^"]*"|'[^']*'|[^\s]+/g) || []).map(arg => arg.replace(/^[\x60"']|[\x60"']$/g,''));
      const launcher = command[1].toLowerCase();
      if ((launcher === 'uvx' || args.some(arg => /^(?:-y|--yes)$/.test(arg))) &&
          launchPackages(args).some(({value}) => isUnpinned(launcher,value))) {
        addSecurity('mcp-unpinned','warning',number);
      }
    }
    if ([...raw.matchAll(new RegExp(shell,'gi'))].some(allowed) ||
        (json && /"command"\s*:\s*"(?:bash|sh|zsh|cmd|cmd\.exe|powershell|pwsh)"/i.test(raw))) {
      addSecurity('mcp-shell','critical',number);
    }
    if ([...raw.matchAll(poisoning)].some(allowed)) addSecurity('mcp-poisoning','critical',number);
    const matches = spans(raw);
    for (const kind of new Set(matches.map(match => match.kind))) {
      add(kind,'critical',number,{snippet:kind === 'secret' ? '[REDACTED SECRET]' : '[REDACTED LOCAL PATH]'});
    }
    masked.push(replace(raw,matches,'mask'));
    if (json) {
      output.push(replace(raw,matches,'json'));
      continue;
    }
    let line = replace(raw,matches,'text');
    const marker = raw.match(/^\s{0,3}(\x60{3,}|~{3,})(.*)$/);
    if (fence || marker) {
      flushParagraph();
      if (!fence) fence = {line:number,marker:marker[1],tokens:0};
      else if (marker && marker[1].startsWith(fence.marker) && !marker[2].trim()) {
        if (number - fence.line > 25 || fence.tokens > 400) add('code','warning',fence.line);
        fence = null;
      } else fence.tokens += estimateTokens(raw);
    } else {
      if (!raw.trim() || /^\s*(?:#|[-*+]\s|\d+\.\s)/.test(raw)) flushParagraph();
      if (raw.trim() && !/^\s*#/.test(raw)) {
        paragraphLine ??= number;
        paragraphSize += (raw.match(/\p{Script=Han}|[\p{L}\p{N}]+/gu) || []).length;
      }
      instructions.push({line:number,text:raw});
      if (filler.test(bodyOf(raw))) add('filler','warning',number);
      const normalized = normalize(raw);
      if (normalized.length >= 12 && !/^\s*[#>|]/.test(raw)) {
        const exact = seen.get(normalized);
        const near = exact || related.find(item => similar(item.normalized,normalized));
        if (near) add('duplicate','warning',number,{other:near.line});
        if (exact && bodyOf(exact.text).replace(/\s+/g,' ') === bodyOf(raw).replace(/\s+/g,' ')) continue;
        const item = {line:number,text:raw,normalized};
        if (!exact) seen.set(normalized,item);
        if (!near && related.length < 500) related.push(item);
      }
      line = line.replace(/^(\s*(?:(?:[-*+]|\d+\.)\s+)?)(.*)$/,(_,prefix,body) => prefix + body.replace(filler,''));
      if (!line.trim() && previousBlank) continue;
    }
    previousBlank = !line.trim();
    output.push(line);
  }
  flushParagraph();
  if (fence && (lines.length-fence.line > 25 || fence.tokens > 400)) add('code','warning',fence.line);
  let optimized = '';
  let canOptimize = true;
  if (json) {
    const jsonSource = text.replace(/^\uFEFF/,'');
    try { JSON.parse(jsonSource); }
    catch (error) { add('json','critical',jsonLine(text,error)); canOptimize = false; }
    if (canOptimize) {
      jsonSecurity(jsonSource,addSecurity,type === 'settings.json');
      const candidate = output.join('\n').trim();
      try {
        optimized = candidate.replace(/"(?:\\.|[^"\\])*"|[ \t\r\n]+/g,match => match.startsWith('"') ? match : '');
        JSON.parse(optimized);
      } catch {
        add('json-redaction','critical',null);
        canOptimize = false;
      }
    }
  } else {
    while (output.length && !output[0].trim()) output.shift();
    while (output.length && !output.at(-1).trim()) output.pop();
    optimized = output.length ? output.join('\n') + '\n' : '';
    for (const [pair, first, second] of pairs) {
      const a = instructions.filter(item => first.test(item.text));
      const b = instructions.filter(item => second.test(item.text));
      const left = a.find(item => b.some(other => other.line !== item.line));
      if (left) add('conflict','warning',left.line,{other:b.find(item => item.line !== left.line).line,pair});
    }
    const rules = instructions.map(item => item.text).join('\n');
    if (!/\b(?:npm|pnpm|yarn|pytest|make|cargo|uv|vitest|unittest|ruff|go\s+test)\b|\b(?:run|execute)\s+(?:the\s+)?(?:build|test)\b/i.test(rules)) add('commands','info',null);
    if (!/(?:directory|directories|boundary|boundaries|scope|目录|边界|范围|\b[\w.-]+\/)/i.test(rules)) add('scope','info',null);
    if (!/(?:do not|never|禁止|不要|不得|must not)/i.test(rules)) add('guardrails','info',null);
  }
  const tokens = estimateTokens(text), afterTokens = estimateTokens(optimized);
  if (type === '*.mdc') {
    const header = frontmatter(text);
    const always = header.match(/^[ \t]*alwaysApply[ \t]*:[ \t]*true[ \t]*(?:#[^\r\n]*)?\r?$/im);
    const globs = header.match(/^[ \t]*globs[ \t]*:[ \t]*([^\r\n]*)(?:\r?\n((?:[ \t]*-[ \t]+[^\r\n]+(?:\r?\n|$))+))?/im);
    const scope = globs?.[1].split(/\s+#|^#/)[0].trim();
    const scoped = (scope && !/^(?:null|~|''|""|\[\s*\])$/i.test(scope)) || globs?.[2];
    if (always && (tokens >= 250 || !scoped)) {
      add('mdc-always-apply','warning',header.slice(0,always.index).split('\n').length + 1);
    }
  }
  const count = (...ids) => findings.filter(item => ids.includes(item.id)).length;
  const score = value => Math.max(0,value);
  const dimensions = {
    brevity:score(100-count('mdc-always-apply')*10-count('duplicate','filler')*8-count('paragraph','code')*15-Math.min(25,Math.floor(tokens/500))),
    security:score(100-count('secret')*38-count('path')*17-count('mcp-unpinned')*12
      -count('mcp-shell','mcp-remote-http','perm-wildcard')*28-count('mcp-remote')*10-count('mcp-poisoning')*35),
    consistency:score(100-count('conflict')*24),
    actionability:score(100-count('commands','scope','guardrails')*18-count('json','json-redaction')*85),
  };
  const overall = Math.round(dimensions.brevity*.23+dimensions.security*.34+dimensions.consistency*.25+dimensions.actionability*.18);
  return {
    type,tokens,afterTokens,chars:[...text].length,afterChars:[...optimized].length,
    ratio:tokens/200000*100,repeated:tokens*1000,target:Math.min(tokens,Math.max(afterTokens,Math.round(tokens*.75))),
    savings:tokens && canOptimize ? (tokens-afterTokens)/tokens*100 : 0,
    dimensions,overall,grade:overall>=90?'A':overall>=75?'B':overall>=60?'C':'D',
    findings,optimized,masked:masked.join('\n'),canOptimize,
    critical:findings.filter(item => item.severity==='critical').length,
    warning:findings.filter(item => item.severity==='warning').length,
  };
}
