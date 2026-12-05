// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/cap-pow.js
import { createHash } from "node:crypto";
var MAX_POW_ATTEMPTS_PER_QUESTION = 20000000;
var MAX_POW_ATTEMPTS_TOTAL = 5000000;
function fnv1a32(data) {
  let hash = 2166136261;
  for (let index = 0;index < data.length; index += 1) {
    hash ^= data.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}
function prng(seed, length) {
  let state = fnv1a32(seed);
  let out = "";
  while (out.length < length) {
    state = (state ^ state << 13 >>> 0) >>> 0;
    state = (state ^ state >>> 17) >>> 0;
    state = (state ^ state << 5 >>> 0) >>> 0;
    out += state.toString(16).padStart(8, "0");
  }
  return out.slice(0, length);
}
function solveOne(salt, target, budget) {
  for (let n = 0;n < MAX_POW_ATTEMPTS_PER_QUESTION; n += 1) {
    budget.remaining -= 1;
    if (budget.remaining < 0) {
      throw new Error(`签到验证题累计求解超过 ${MAX_POW_ATTEMPTS_TOTAL} 次（target=${target}，` + "上游可能提高了难度）—— 已放弃本次签到，请稍后重试");
    }
    const digest = createHash("sha256").update(salt + String(n)).digest("hex");
    if (digest.startsWith(target))
      return n;
  }
  throw new Error(`签到验证题求解超过 ${MAX_POW_ATTEMPTS_PER_QUESTION} 次仍未命中（target=${target}，` + "上游可能提高了难度）—— 已放弃本次签到，请稍后重试");
}
function solveChallenge(token, challenge, budget = { remaining: MAX_POW_ATTEMPTS_TOTAL }) {
  const solutions = [];
  for (let index = 0;index < challenge.count; index += 1) {
    const ordinal = index + 1;
    const target = prng(`${token}${ordinal}d`, challenge.targetLength);
    const salt = prng(`${token}${ordinal}`, challenge.saltLength);
    solutions.push(solveOne(salt, target, budget));
  }
  return solutions;
}
async function solveChallengeYielding(token, challenge, budget = { remaining: MAX_POW_ATTEMPTS_TOTAL }) {
  const solutions = [];
  for (let index = 0;index < challenge.count; index += 1) {
    const ordinal = index + 1;
    const target = prng(`${token}${ordinal}d`, challenge.targetLength);
    const salt = prng(`${token}${ordinal}`, challenge.saltLength);
    solutions.push(solveOne(salt, target, budget));
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
  return solutions;
}
function readNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
function readCapChallenge(data) {
  if (data === null || typeof data !== "object") {
    return { error: "签到验证题报文不是对象（上游形态可能已变）" };
  }
  const raw = data;
  const token = typeof raw.token === "string" ? raw.token.trim() : "";
  if (token.length === 0)
    return { error: "签到验证题报文里没有 token（上游形态可能已变）" };
  const challenge = raw.challenge;
  if (challenge === null || typeof challenge !== "object") {
    return { error: "签到验证题报文里没有 challenge（上游形态可能已变）" };
  }
  const { c, s, d } = challenge;
  const count = readNumber(c);
  const saltLength = readNumber(s);
  const targetLength = readNumber(d);
  if (count === undefined || saltLength === undefined || targetLength === undefined) {
    return { error: "签到验证题的 c/s/d 字段缺失或不是数字（上游形态可能已变）" };
  }
  if (count < 1 || count > 500 || saltLength < 1 || saltLength > 256 || targetLength < 1 || targetLength > 16) {
    return { error: `签到验证题参数超出合理范围（c=${count}, s=${saltLength}, d=${targetLength}）` };
  }
  return { token, challenge: { count: Math.floor(count), saltLength: Math.floor(saltLength), targetLength: Math.floor(targetLength) } };
}
function readCapToken(data) {
  if (data === null || typeof data !== "object")
    return;
  const raw = data;
  if (raw.success === false)
    return;
  const token = typeof raw.token === "string" ? raw.token.trim() : "";
  return token.length === 0 ? undefined : token;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/account-pool.js
import { credentialRef as credentialRef3 } from "@deepseek-ai/dsh-credentials";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/backup.js
import { credentialRef } from "@deepseek-ai/dsh-credentials";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/jet-hub-store.js
import Schema from "@deepseek-ai/schemastery";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/network-config.js
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { isIP } from "node:net";
import { join } from "node:path";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/proxy-mask.js
function maskProxyPassword(url) {
  return url.replace(/(\w+:\/\/[^:@/]+):(?:(?!\w+:\/\/)[^/])*@/g, "$1:***@").replace(/(\w+:\/\/)[^:@/\s]+@/g, "$1***@").replace(/(^|[\s（(\['"])([^:@/\s（(\['"]+):(?:(?!\w+:\/\/)[^/\s])+@/g, "$1$2:***@");
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/opencode-product.js
var OPENCODE = {
  id: "opencode",
  displayName: "OpenCode",
  baseUrl: "https://opencode.ai/inference",
  chatPath: "/v1/chat/completions",
  modelsPath: "/v1/models",
  chatHeaderTimeoutMs: 60000,
  chatChunkTimeoutMs: 120000,
  anonymousKey: "public",
  defaultUserAgent: "opencode/latest/2.1.1/cli",
  modelsDevUrl: "https://models.dev/api.json",
  modelsDevTtlMs: 60 * 60 * 1000
};
var OPENCODE_MODELS_DEV_URL = OPENCODE.modelsDevUrl;
var OPENCODE_MODELS_DEV_TTL_MS = OPENCODE.modelsDevTtlMs;
var OPENCODE_FALLBACK_MODELS = [
  { id: "big-pickle", name: "Big Pickle", isFree: true, contextWindow: 262144 },
  { id: "space-bunny-free", name: "Space Bunny Free", isFree: true, contextWindow: 262144 },
  { id: "longcat-2.5-preview-free", name: "LongCat 2.5 Preview Free", isFree: true, contextWindow: 262144 },
  { id: "mimo-v2.6-flash-free", name: "MiMo-V2.6-Flash Free", isFree: true, contextWindow: 262144 },
  { id: "nemotron-3-ultra-free", name: "Nemotron 3 Ultra Free", isFree: true, contextWindow: 262144 },
  { id: "nemotron-3.5-lightning-free", name: "Nemotron 3.5 Lightning Free", isFree: true, contextWindow: 262144 },
  { id: "deepseek-v4.1-flash-free", name: "DeepSeek V4.1 Flash Free", isFree: true, contextWindow: 200000 },
  { id: "glm-5.3-flash-free", name: "GLM-5.3-Flash Free", isFree: true, contextWindow: 200000 },
  { id: "nemotron-3.5-super-vl-free", name: "Nemotron 3.5 Super VL Free", isFree: true, contextWindow: 1048576 },
  { id: "deepseek-v4-flash", name: "DeepSeek V4 Flash", isFree: false, contextWindow: 262144 },
  { id: "deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash", isFree: false, contextWindow: 262144 },
  { id: "glm-5.2", name: "GLM 5.2", isFree: false, contextWindow: 262144 },
  { id: "kimi-k2.5", name: "Kimi K2.5", isFree: false, contextWindow: 262144 },
  { id: "minimax-m2.7", name: "minimax M2.7", isFree: false, contextWindow: 262144 },
  { id: "minimax-m3", name: "minimax M3", isFree: false, contextWindow: 262144 },
  { id: "qwen3.8-max", name: "Qwen3.8 Max", isFree: false, contextWindow: 262144 }
];
var FREE_IDS = new Set(OPENCODE_FALLBACK_MODELS.filter((m) => m.isFree).map((m) => m.id));
var REACHABLE_IDS = new Set(OPENCODE_FALLBACK_MODELS.map((m) => m.id));

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/opencode.js
var SESSION_TAIL_LENGTH = 26;
var SESSION_RANDOM_LENGTH = SESSION_TAIL_LENGTH - 12;
var maskLabel = maskProxyPassword;
function authorityOf(raw) {
  const afterScheme = raw.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "");
  const cut = afterScheme.search(/[/?#]/);
  return cut === -1 ? afterScheme : afterScheme.slice(0, cut);
}
function hasExplicitPort(authority) {
  const hostPart = authority.includes("@") ? authority.slice(authority.lastIndexOf("@") + 1) : authority;
  return /:\d+$/.test(hostPart);
}
function normalizeProxy(input) {
  const raw = input.trim();
  if (raw.length === 0)
    return { ok: false, reason: "代理地址为空（如需清除，请点「清除代理」）" };
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw) ? raw : `http://${raw}`;
  const url = withScheme.replace(/^socks5h:\/\//, "socks5://");
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, reason: "无法解析为 URL（形如 http://host:port）" };
  }
  const kind = parsed.protocol === "http:" || parsed.protocol === "https:" ? "http" : parsed.protocol === "socks5:" ? "socks5" : undefined;
  if (kind === undefined) {
    return { ok: false, reason: `不支持的协议 ${parsed.protocol.replace(":", "")}（仅支持 http/https/socks5）` };
  }
  if (parsed.hostname.length === 0)
    return { ok: false, reason: "缺少主机名" };
  if (!hasExplicitPort(authorityOf(raw)))
    return { ok: false, reason: "缺少端口（如 http://127.0.0.1:7897）" };
  const scheme = kind === "socks5" ? "socks5" : parsed.protocol.replace(":", "");
  const auth = parsed.username.length > 0 ? `${parsed.username}${parsed.password.length > 0 ? `:${parsed.password}` : ""}@` : "";
  const rawHostPort = authorityOf(raw);
  const hostOnly = auth.length > 0 ? rawHostPort.slice(rawHostPort.lastIndexOf("@") + 1) : rawHostPort;
  const portMatch = /:(\d+)$/.exec(hostOnly);
  const port = portMatch?.[1] ?? parsed.port;
  const portNum = Number.parseInt(port, 10);
  if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
    return { ok: false, reason: "端口必须在 1-65535 之间（如 http://127.0.0.1:7897）" };
  }
  const normalized = `${scheme}://${auth}${parsed.hostname}:${port}`;
  return { ok: true, proxy: { kind, url: normalized, label: maskLabel(normalized) } };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/network-config.js
var PROXY_SUPPORTED_CHANNELS = [
  "gemini",
  "opencode",
  "minimaxintl",
  "qoder",
  "monkeycodeintl",
  "workbuddy",
  "agnescodeintl",
  "todayintl",
  "magicrewintl"
];
var SUPPORTED_CHANNEL_SET = new Set(PROXY_SUPPORTED_CHANNELS);
var DIRECT_PROXY_SENTINEL = "direct";
var FORBIDDEN_CONFIG_KEYS = new Set(["__proto__", "prototype", "constructor"]);
var BUILTIN_NO_PROXY = ["127.0.0.1", "localhost", "::1"];
var DEFAULT_HTTP_CONNECT_TIMEOUT_MS = 15000;
var DEFAULT_HTTP_TLS_TIMEOUT_MS = 15000;
var DEFAULT_HTTP_KEEPALIVE_TIMEOUT_MS = 30000;
var DEFAULT_HTTP_MAX_CONNECTIONS = 32;
var NETWORK_YAML_FILENAME = "network.yaml";
function isProxySupportedChannel(channel) {
  return SUPPORTED_CHANNEL_SET.has(channel);
}
function parseTriStateProxy(raw, contextLabel) {
  if (raw === undefined || raw === null)
    return { state: "inherit" };
  if (typeof raw !== "string") {
    throw new Error(`[network-config] ${contextLabel} 必须是字符串，收到 ${typeof raw}`);
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0)
    return { state: "inherit" };
  if (trimmed.toLowerCase() === DIRECT_PROXY_SENTINEL) {
    return { state: DIRECT_PROXY_SENTINEL };
  }
  const normalized = normalizeProxy(trimmed);
  if (!normalized.ok) {
    throw new Error(`[network-config] ${contextLabel} 的代理地址无效：${normalized.reason}`);
  }
  return { state: "proxy", proxy: normalized.proxy };
}
function parsePositiveIntOption(raw, contextLabel) {
  if (raw === undefined || raw === null || raw === "")
    return;
  let parsed;
  if (typeof raw === "number") {
    parsed = raw;
  } else if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.length === 0)
      return;
    if (!/^\d+$/.test(trimmed)) {
      throw new Error(`[network-config] ${contextLabel} 必须是正整数，收到：${trimmed}`);
    }
    parsed = Number.parseInt(trimmed, 10);
  } else {
    throw new Error(`[network-config] ${contextLabel} 必须是正整数`);
  }
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`[network-config] ${contextLabel} 必须是大于 0 的整数，收到：${String(raw)}`);
  }
  return parsed;
}
function ipv4ToUint32(ip) {
  if (isIP(ip) !== 4)
    return;
  const parts = ip.split(".");
  if (parts.length !== 4)
    return;
  let value = 0;
  for (const part of parts) {
    const octet = Number.parseInt(part, 10);
    if (!Number.isInteger(octet) || octet < 0 || octet > 255)
      return;
    value = (value << 8 | octet) >>> 0;
  }
  return value;
}
function ipv6ToBigInt(ip) {
  if (isIP(ip) !== 6 || ip.includes("%"))
    return;
  const canonical = new URL(`http://[${ip}]`).hostname.slice(1, -1);
  const [head = "", tail] = canonical.split("::");
  const left = head === "" ? [] : head.split(":");
  const right = tail === undefined || tail === "" ? [] : tail.split(":");
  const groups = tail === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  return groups.reduce((value, part) => value << 16n | BigInt(`0x${part}`), 0n);
}
function parseNoProxyRule(rawEntry) {
  const entry = rawEntry.trim().toLowerCase();
  if (entry === "*")
    return { raw: rawEntry, kind: "wildcard" };
  const slashIdx = entry.indexOf("/");
  if (slashIdx >= 0) {
    const ipPart = entry.slice(0, slashIdx);
    const prefixPart = entry.slice(slashIdx + 1);
    const ipInt = ipv4ToUint32(ipPart);
    const ipV6 = ipInt === undefined ? ipv6ToBigInt(ipPart.replace(/^\[|\]$/g, "")) : undefined;
    if (ipInt === undefined && ipV6 === undefined || !/^\d+$/.test(prefixPart)) {
      throw new Error(`[network-config] noProxy CIDR 规则非法：${rawEntry}`);
    }
    const prefix = Number.parseInt(prefixPart, 10);
    if (ipV6 !== undefined) {
      if (prefix > 128)
        throw new Error(`[network-config] noProxy CIDR 掩码必须在 0..128 之间：${rawEntry}`);
      return { raw: rawEntry, kind: "cidr_v6", cidrV6Network: ipV6 >> BigInt(128 - prefix), cidrMaskBits: prefix };
    }
    if (prefix < 0 || prefix > 32) {
      throw new Error(`[network-config] noProxy CIDR 掩码必须在 0..32 之间：${rawEntry}`);
    }
    const mask = prefix === 0 ? 0 : 4294967295 << 32 - prefix >>> 0;
    return {
      raw: rawEntry,
      kind: "cidr_v4",
      cidrNetwork: (ipInt & mask) >>> 0,
      cidrMaskBits: prefix
    };
  }
  let host = entry;
  let port;
  if (entry.startsWith("[")) {
    const end = entry.indexOf("]");
    if (end <= 0) {
      throw new Error(`[network-config] noProxy IPv6 规则缺少右括号：${rawEntry}`);
    }
    host = entry.slice(1, end);
    const rest = entry.slice(end + 1);
    if (rest.length > 0) {
      if (!/^:\d{1,5}$/.test(rest)) {
        throw new Error(`[network-config] noProxy 端口格式非法：${rawEntry}`);
      }
      port = rest.slice(1);
    }
  } else {
    const firstColon = entry.indexOf(":");
    if (firstColon >= 0 && firstColon === entry.lastIndexOf(":")) {
      const p = entry.slice(firstColon + 1);
      if (!/^\d{1,5}$/.test(p)) {
        throw new Error(`[network-config] noProxy 端口格式非法：${rawEntry}`);
      }
      host = entry.slice(0, firstColon);
      port = p;
    }
  }
  const suffix = host.replace(/^\./, "").replace(/^\*\.?/, "").replace(/\.$/, "");
  if (suffix.length === 0) {
    throw new Error(`[network-config] noProxy 规则缺少主机名：${rawEntry}`);
  }
  return {
    raw: rawEntry,
    kind: "host_or_suffix",
    host: isIP(suffix) === 6 && !suffix.includes("%") ? new URL(`http://[${suffix}]`).hostname.slice(1, -1) : suffix,
    ...port === undefined ? {} : { port }
  };
}
function compileNoProxyRules(extraEntries) {
  const seen = new Set;
  const list = [];
  const rules = [];
  for (const item of [...BUILTIN_NO_PROXY, ...extraEntries]) {
    const trimmed = item.trim();
    if (trimmed.length === 0)
      continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key))
      continue;
    seen.add(key);
    list.push(trimmed);
    rules.push(parseNoProxyRule(trimmed));
  }
  return { noProxy: list, rules };
}
function shouldBypassProxy(targetUrl, rules) {
  if (targetUrl === undefined || rules.length === 0)
    return false;
  let parsed;
  try {
    parsed = targetUrl instanceof URL ? targetUrl : new URL(targetUrl);
  } catch {
    return false;
  }
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const port = parsed.port !== "" ? parsed.port : parsed.protocol === "https:" || parsed.protocol === "wss:" ? "443" : "80";
  const ipv4Int = ipv4ToUint32(hostname);
  for (const rule of rules) {
    if (rule.kind === "wildcard")
      return true;
    if (rule.kind === "cidr_v6") {
      const value = ipv6ToBigInt(hostname);
      if (value !== undefined && rule.cidrMaskBits !== undefined && value >> BigInt(128 - rule.cidrMaskBits) === rule.cidrV6Network)
        return true;
      continue;
    }
    if (rule.kind === "cidr_v4") {
      if (ipv4Int === undefined || rule.cidrNetwork === undefined || rule.cidrMaskBits === undefined)
        continue;
      const mask = rule.cidrMaskBits === 0 ? 0 : 4294967295 << 32 - rule.cidrMaskBits >>> 0;
      if ((ipv4Int & mask) >>> 0 === rule.cidrNetwork)
        return true;
      continue;
    }
    if (rule.port !== undefined && rule.port !== port)
      continue;
    if (rule.host !== undefined && (hostname === rule.host || hostname.endsWith(`.${rule.host}`))) {
      return true;
    }
  }
  return false;
}
function stripYamlComment(line, lineNumber) {
  let quote;
  for (let i = 0;i < line.length; i += 1) {
    const ch = line[i];
    if (quote === '"') {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === '"')
        quote = undefined;
      continue;
    }
    if (quote === "'") {
      if (ch === "'") {
        if (line[i + 1] === "'") {
          i += 1;
          continue;
        }
        quote = undefined;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === "#") {
      if (i === 0 || /\s/.test(line[i - 1])) {
        return line.slice(0, i).trimEnd();
      }
    }
  }
  if (quote !== undefined) {
    throw new Error(`[network-config] YAML 第 ${lineNumber} 行存在未闭合的引号`);
  }
  return line.trimEnd();
}
function unquoteScalar(raw, lineNumber) {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === "null" || trimmed === "~")
    return "";
  if (trimmed === "true")
    return true;
  if (trimmed === "false")
    return false;
  if (trimmed === "[]")
    return [];
  if (trimmed === "{}")
    return {};
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    try {
      return JSON.parse(trimmed);
    } catch {
      throw new Error(`[network-config] YAML 第 ${lineNumber} 行双引号字符串转义非法`);
    }
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    if (inner === "")
      return [];
    return inner.split(",").map((item) => unquoteScalar(item, lineNumber));
  }
  if (/^-?\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10);
  }
  return trimmed;
}
function splitYamlKeyValue(content, lineNumber) {
  let quote;
  let colonIdx = -1;
  for (let i = 0;i < content.length; i += 1) {
    const ch = content[i];
    if (quote === '"') {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === '"')
        quote = undefined;
      continue;
    }
    if (quote === "'") {
      if (ch === "'") {
        if (content[i + 1] === "'") {
          i += 1;
          continue;
        }
        quote = undefined;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === ":" && (i === content.length - 1 || /\s/.test(content[i + 1]))) {
      colonIdx = i;
      break;
    }
  }
  if (colonIdx <= 0) {
    throw new Error(`[network-config] YAML 第 ${lineNumber} 行缺少合法的 key: value 分隔符`);
  }
  const rawKey = content.slice(0, colonIdx).trim();
  const key = String(unquoteScalar(rawKey, lineNumber));
  if (key.length === 0) {
    throw new Error(`[network-config] YAML 第 ${lineNumber} 行键名不能为空`);
  }
  const rest = content.slice(colonIdx + 1).trim();
  return { key, rest };
}
function parseNetworkYaml(text) {
  const trimmedAll = text.trim();
  if (trimmedAll.length === 0)
    return {};
  if (trimmedAll.startsWith("{")) {
    const parsed = JSON.parse(trimmedAll);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("[network-config] 配置文件根节点必须是对象映射");
    }
    return parsed;
  }
  const rawLines = text.split(/\r?\n/);
  const tokens = [];
  for (let i = 0;i < rawLines.length; i += 1) {
    const lineNumber = i + 1;
    const rawLine = rawLines[i];
    const leadingMatch = /^([ \t]*)/.exec(rawLine);
    const leading = leadingMatch?.[1] ?? "";
    if (leading.includes("\t")) {
      throw new Error(`[network-config] YAML 第 ${lineNumber} 行不允许使用 Tab 缩进，请改为空格`);
    }
    const stripped = stripYamlComment(rawLine, lineNumber).trimStart();
    if (stripped.length === 0)
      continue;
    if (stripped === "---" || stripped === "...")
      continue;
    tokens.push({ lineNumber, indent: leading.length, content: stripped });
  }
  if (tokens.length === 0)
    return Object.create(null);
  let pos = 0;
  function parseBlock(expectedIndent) {
    const first = tokens[pos];
    if (first === undefined)
      return {};
    if (first.content.startsWith("- ") || first.content === "-") {
      return parseSequence(expectedIndent);
    }
    return parseMapping(expectedIndent);
  }
  function parseSequence(baseIndent) {
    const arr = [];
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok.indent < baseIndent)
        break;
      if (tok.indent > baseIndent) {
        throw new Error(`[network-config] YAML 第 ${tok.lineNumber} 行列表缩进错乱`);
      }
      if (!(tok.content.startsWith("- ") || tok.content === "-"))
        break;
      const itemRest = tok.content.slice(1).trim();
      pos += 1;
      if (itemRest.length === 0) {
        const next = tokens[pos];
        if (next !== undefined && next.indent > baseIndent) {
          arr.push(parseBlock(next.indent));
        } else {
          arr.push("");
        }
      } else {
        arr.push(unquoteScalar(itemRest, tok.lineNumber));
      }
    }
    return arr;
  }
  function parseMapping(baseIndent) {
    const obj = Object.create(null);
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok.indent < baseIndent)
        break;
      if (tok.indent > baseIndent) {
        throw new Error(`[network-config] YAML 第 ${tok.lineNumber} 行缩进不对齐`);
      }
      if (tok.content.startsWith("- ") || tok.content === "-")
        break;
      const { key, rest } = splitYamlKeyValue(tok.content, tok.lineNumber);
      if (FORBIDDEN_CONFIG_KEYS.has(key)) {
        throw new Error(`[network-config] YAML 第 ${tok.lineNumber} 行不允许使用保留键名：${key}`);
      }
      if (Object.hasOwn(obj, key)) {
        throw new Error(`[network-config] YAML 第 ${tok.lineNumber} 行出现重复键：${key}`);
      }
      pos += 1;
      if (rest.length > 0) {
        obj[key] = unquoteScalar(rest, tok.lineNumber);
      } else {
        const next = tokens[pos];
        if (next !== undefined && next.indent > baseIndent) {
          obj[key] = parseBlock(next.indent);
        } else {
          obj[key] = Object.create(null);
        }
      }
    }
    return obj;
  }
  const rootIndent = tokens[0].indent;
  const root = parseBlock(rootIndent);
  if (typeof root !== "object" || root === null || Array.isArray(root)) {
    throw new Error("[network-config] YAML 根节点必须是键值对象（如 defaults / channels）");
  }
  return root;
}
function normalizeEnvAccountKey(accountId) {
  const trimmed = accountId.trim();
  if (trimmed.length === 0 || !/^[A-Za-z0-9._-]+$/.test(trimmed))
    return "";
  return trimmed.toUpperCase().replace(/[._-]+/g, "_").replace(/^_+|_+$/g, "");
}
function asPlainObject(value, label) {
  if (value === undefined || value === null)
    return Object.create(null);
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`[network-config] ${label} 必须是对象`);
  }
  const obj = value;
  for (const k of Object.getOwnPropertyNames(obj)) {
    if (FORBIDDEN_CONFIG_KEYS.has(k)) {
      throw new Error(`[network-config] ${label} 不允许包含保留键名：${k}`);
    }
  }
  return obj;
}
function parseNoProxyInput(raw, label) {
  if (raw === undefined || raw === null || raw === "")
    return [];
  if (typeof raw === "string") {
    return raw.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
  }
  if (Array.isArray(raw)) {
    return raw.map((item, idx) => {
      if (typeof item !== "string") {
        throw new Error(`[network-config] ${label}[${idx}] 必须是字符串`);
      }
      return item.trim();
    }).filter((s) => s.length > 0);
  }
  throw new Error(`[network-config] ${label} 必须是字符串列表或逗号分隔字符串`);
}
function resolveNetworkConfigPath(explicitHome, env) {
  const override = env.C2A_NETWORK_CONFIG?.trim();
  if (override !== undefined && override.length > 0) {
    return { path: override, explicit: true };
  }
  const home = explicitHome ?? env.DSH_JET_HUB_STATE_DIR?.trim() ?? env.CODEARTS2API_HOME?.trim() ?? env.DSH_HOME?.trim() ?? join(homedir(), ".dsh");
  return { path: join(home, NETWORK_YAML_FILENAME), explicit: false };
}
function loadNetworkConfig(options = {}) {
  const env = options.env ?? process.env;
  const warnings = [];
  const warn = (msg) => {
    warnings.push(msg);
    options.logger?.warn?.(msg);
  };
  const resolvedFile = resolveNetworkConfigPath(options.home, env);
  let rawDoc = {};
  let configFileLoaded = false;
  if (resolvedFile.path !== undefined) {
    if (existsSync(resolvedFile.path)) {
      const content = readFileSync(resolvedFile.path, "utf8");
      rawDoc = parseNetworkYaml(content);
      configFileLoaded = true;
    } else if (resolvedFile.explicit) {
      throw new Error(`[network-config] 显式指定的 C2A_NETWORK_CONFIG 文件不存在：${resolvedFile.path}`);
    }
  }
  const allowedRootKeys = new Set(["defaults", "channels"]);
  for (const key of Object.keys(rawDoc)) {
    if (FORBIDDEN_CONFIG_KEYS.has(key) || !allowedRootKeys.has(key)) {
      throw new Error(`[network-config] 未知的顶级配置字段 "${key}"（仅支持 defaults / channels）`);
    }
  }
  const rawDefaults = asPlainObject(rawDoc.defaults, "defaults");
  const allowedDefaultKeys = new Set([
    "proxy",
    "noProxy",
    "connectTimeoutMs",
    "tlsHandshakeTimeoutMs",
    "keepAliveTimeoutMs",
    "maxConnections"
  ]);
  for (const key of Object.keys(rawDefaults)) {
    if (FORBIDDEN_CONFIG_KEYS.has(key) || !allowedDefaultKeys.has(key)) {
      throw new Error(`[network-config] defaults.${key} 不是有效字段`);
    }
  }
  const yamlDefaultProxy = parseTriStateProxy(rawDefaults.proxy, "defaults.proxy");
  const envDefaultProxy = env.C2A_PROXY_DEFAULT !== undefined ? parseTriStateProxy(env.C2A_PROXY_DEFAULT, "C2A_PROXY_DEFAULT") : undefined;
  const defaultProxy = envDefaultProxy ?? yamlDefaultProxy;
  const defaultProxyOrigin = envDefaultProxy !== undefined ? "environment" : Object.hasOwn(rawDefaults, "proxy") ? "network.yaml" : "builtin";
  const yamlNoProxy = parseNoProxyInput(rawDefaults.noProxy, "defaults.noProxy");
  const envNoProxy = parseNoProxyInput(env.C2A_NO_PROXY, "C2A_NO_PROXY");
  const compiledNoProxy = compileNoProxyRules([...yamlNoProxy, ...envNoProxy]);
  const defaultHttp = {
    connectTimeoutMs: parsePositiveIntOption(env.C2A_HTTP_CONNECT_TIMEOUT_MS, "C2A_HTTP_CONNECT_TIMEOUT_MS") ?? parsePositiveIntOption(rawDefaults.connectTimeoutMs, "defaults.connectTimeoutMs") ?? DEFAULT_HTTP_CONNECT_TIMEOUT_MS,
    tlsHandshakeTimeoutMs: parsePositiveIntOption(env.C2A_HTTP_TLS_TIMEOUT_MS, "C2A_HTTP_TLS_TIMEOUT_MS") ?? parsePositiveIntOption(rawDefaults.tlsHandshakeTimeoutMs, "defaults.tlsHandshakeTimeoutMs") ?? DEFAULT_HTTP_TLS_TIMEOUT_MS,
    keepAliveTimeoutMs: parsePositiveIntOption(env.C2A_HTTP_KEEPALIVE_TIMEOUT_MS, "C2A_HTTP_KEEPALIVE_TIMEOUT_MS") ?? parsePositiveIntOption(rawDefaults.keepAliveTimeoutMs, "defaults.keepAliveTimeoutMs") ?? DEFAULT_HTTP_KEEPALIVE_TIMEOUT_MS,
    maxConnections: parsePositiveIntOption(env.C2A_HTTP_MAX_CONNECTIONS, "C2A_HTTP_MAX_CONNECTIONS") ?? parsePositiveIntOption(rawDefaults.maxConnections, "defaults.maxConnections") ?? DEFAULT_HTTP_MAX_CONNECTIONS
  };
  const channelBuilders = new Map;
  const ensureBuilder = (ch) => {
    let b = channelBuilders.get(ch);
    if (b === undefined) {
      b = {
        proxy: { state: "inherit" },
        accounts: new Map,
        envAccounts: new Map,
        normalizedEnvAccounts: new Map,
        normalizedEnvSources: new Map
      };
      channelBuilders.set(ch, b);
    }
    return b;
  };
  const rawChannels = asPlainObject(rawDoc.channels, "channels");
  const seenYamlChannels = new Set;
  const allowedChannelKeys = new Set([
    "proxy",
    "connectTimeoutMs",
    "tlsHandshakeTimeoutMs",
    "keepAliveTimeoutMs",
    "maxConnections",
    "accounts"
  ]);
  for (const [channelName, rawEntry] of Object.entries(rawChannels)) {
    const ch = channelName.trim().toLowerCase();
    if (seenYamlChannels.has(ch)) {
      throw new Error(`[network-config] channels 下出现大小写重复的渠道键：${channelName}`);
    }
    seenYamlChannels.add(ch);
    if (!isProxySupportedChannel(ch)) {
      warn(`[network-config] 渠道 "${channelName}" 本期不支持代理，配置已告警忽略`);
      continue;
    }
    const chObj = asPlainObject(rawEntry, `channels.${channelName}`);
    for (const k of Object.keys(chObj)) {
      if (FORBIDDEN_CONFIG_KEYS.has(k) || !allowedChannelKeys.has(k)) {
        throw new Error(`[network-config] channels.${channelName}.${k} 不是有效字段`);
      }
    }
    const builder = ensureBuilder(ch);
    builder.proxy = parseTriStateProxy(chObj.proxy, `channels.${channelName}.proxy`);
    if (Object.hasOwn(chObj, "proxy"))
      builder.proxyOrigin = "network.yaml";
    builder.connectTimeoutMs = parsePositiveIntOption(chObj.connectTimeoutMs, `channels.${channelName}.connectTimeoutMs`);
    builder.tlsHandshakeTimeoutMs = parsePositiveIntOption(chObj.tlsHandshakeTimeoutMs, `channels.${channelName}.tlsHandshakeTimeoutMs`);
    builder.keepAliveTimeoutMs = parsePositiveIntOption(chObj.keepAliveTimeoutMs, `channels.${channelName}.keepAliveTimeoutMs`);
    builder.maxConnections = parsePositiveIntOption(chObj.maxConnections, `channels.${channelName}.maxConnections`);
    const rawAccounts = asPlainObject(chObj.accounts, `channels.${channelName}.accounts`);
    for (const [accId, accVal] of Object.entries(rawAccounts)) {
      let proxyRaw = accVal;
      if (typeof accVal === "object" && accVal !== null && !Array.isArray(accVal)) {
        const accObj = asPlainObject(accVal, `channels.${channelName}.accounts.${accId}`);
        for (const k of Object.keys(accObj)) {
          if (k !== "proxy") {
            throw new Error(`[network-config] channels.${channelName}.accounts.${accId}.${k} 不是有效字段（仅支持 proxy）`);
          }
        }
        proxyRaw = accObj.proxy;
      }
      builder.accounts.set(accId, parseTriStateProxy(proxyRaw, `channels.${channelName}.accounts.${accId}.proxy`));
    }
  }
  for (const [envKey, envVal] of Object.entries(env)) {
    if (!envKey.startsWith("C2A_PROXY_") || envKey === "C2A_PROXY_DEFAULT")
      continue;
    if (envVal === undefined)
      continue;
    const accountMarker = envKey.indexOf("_ACCOUNT_", "C2A_PROXY_".length);
    if (accountMarker > 0) {
      const ch = envKey.slice("C2A_PROXY_".length, accountMarker).toLowerCase();
      const accSuffix = envKey.slice(accountMarker + "_ACCOUNT_".length);
      if (!isProxySupportedChannel(ch)) {
        warn(`[network-config] 环境变量 ${envKey} 对应的渠道 "${ch}" 本期不支持代理，配置已告警忽略`);
        continue;
      }
      if (accSuffix.length === 0) {
        throw new Error(`[network-config] 环境变量 ${envKey} 缺少账号标识`);
      }
      const parsed = parseTriStateProxy(envVal, envKey);
      const builder = ensureBuilder(ch);
      builder.envAccounts.set(accSuffix, parsed);
      const normKey = normalizeEnvAccountKey(accSuffix);
      if (normKey.length > 0) {
        const prevEnvKey = builder.normalizedEnvSources.get(normKey);
        if (prevEnvKey !== undefined && prevEnvKey !== envKey) {
          throw new Error(`[network-config] 环境变量 ${prevEnvKey} 与 ${envKey} 归一化后均映射到同一账号键 "${normKey}"，请改用 network.yaml 的精确 accounts 键区分`);
        }
        builder.normalizedEnvSources.set(normKey, envKey);
        builder.normalizedEnvAccounts.set(normKey, parsed);
      }
      continue;
    }
    const ch = envKey.slice("C2A_PROXY_".length).toLowerCase();
    if (!isProxySupportedChannel(ch)) {
      warn(`[network-config] 环境变量 ${envKey} 对应的渠道 "${ch}" 本期不支持代理，配置已告警忽略`);
      continue;
    }
    const parsed = parseTriStateProxy(envVal, envKey);
    const builder = ensureBuilder(ch);
    builder.proxy = parsed;
    builder.proxyOrigin = "environment";
  }
  const channels = new Map;
  for (const [ch, b] of channelBuilders.entries()) {
    channels.set(ch, {
      proxy: b.proxy,
      ...b.proxyOrigin === undefined ? {} : { proxyOrigin: b.proxyOrigin },
      ...b.connectTimeoutMs === undefined ? {} : { connectTimeoutMs: b.connectTimeoutMs },
      ...b.tlsHandshakeTimeoutMs === undefined ? {} : { tlsHandshakeTimeoutMs: b.tlsHandshakeTimeoutMs },
      ...b.keepAliveTimeoutMs === undefined ? {} : { keepAliveTimeoutMs: b.keepAliveTimeoutMs },
      ...b.maxConnections === undefined ? {} : { maxConnections: b.maxConnections },
      accounts: b.accounts,
      envAccounts: b.envAccounts,
      normalizedEnvAccounts: b.normalizedEnvAccounts
    });
  }
  return {
    ...resolvedFile.path === undefined ? {} : { configPath: resolvedFile.path },
    configFileLoaded,
    defaults: {
      proxy: defaultProxy,
      proxyOrigin: defaultProxyOrigin,
      noProxy: compiledNoProxy.noProxy,
      noProxyRules: compiledNoProxy.rules,
      http: defaultHttp
    },
    channels,
    warnings
  };
}
function httpSettingsForChannel(config, channel) {
  const chCfg = isProxySupportedChannel(channel) ? config.channels.get(channel) : undefined;
  return {
    connectTimeoutMs: chCfg?.connectTimeoutMs ?? config.defaults.http.connectTimeoutMs,
    tlsHandshakeTimeoutMs: chCfg?.tlsHandshakeTimeoutMs ?? config.defaults.http.tlsHandshakeTimeoutMs,
    keepAliveTimeoutMs: chCfg?.keepAliveTimeoutMs ?? config.defaults.http.keepAliveTimeoutMs,
    maxConnections: chCfg?.maxConnections ?? config.defaults.http.maxConnections
  };
}
function resolveEffectiveProxy(config, channel, accountId = "", options = {}) {
  const ch = typeof channel === "string" ? channel.trim().toLowerCase() : "";
  if (!isProxySupportedChannel(ch)) {
    return { mode: "direct", source: "none", forcedDirect: false };
  }
  const chCfg = config.channels.get(ch);
  if (accountId !== "") {
    let accountSetting = { state: "inherit" };
    if (typeof options.poolAccountProxy === "string" && options.poolAccountProxy.trim().length > 0) {
      accountSetting = parseTriStateProxy(options.poolAccountProxy, `${channel}.accounts.${accountId}(pool)`);
    } else if (chCfg !== undefined) {
      const normKey = normalizeEnvAccountKey(accountId);
      const exactEnvMatch = chCfg.envAccounts?.get(accountId);
      const normEnvMatch = normKey.length > 0 ? chCfg.normalizedEnvAccounts.get(normKey) : undefined;
      const yamlMatch = chCfg.accounts.get(accountId);
      accountSetting = exactEnvMatch ?? normEnvMatch ?? yamlMatch ?? { state: "inherit" };
    }
    if (accountSetting.state === "direct") {
      return { mode: "direct", source: "account", forcedDirect: true };
    }
    if (accountSetting.state === "proxy") {
      return applyNoProxy(accountSetting.proxy, "account", config.defaults.noProxyRules, options.targetUrl);
    }
  }
  if (chCfg !== undefined) {
    if (chCfg.proxy.state === "direct") {
      return { mode: "direct", source: "channel", forcedDirect: true };
    }
    if (chCfg.proxy.state === "proxy") {
      return applyNoProxy(chCfg.proxy.proxy, "channel", config.defaults.noProxyRules, options.targetUrl);
    }
  }
  if (config.defaults.proxy.state === "direct") {
    return { mode: "direct", source: "default", forcedDirect: true };
  }
  if (config.defaults.proxy.state === "proxy") {
    return applyNoProxy(config.defaults.proxy.proxy, "default", config.defaults.noProxyRules, options.targetUrl);
  }
  return { mode: "direct", source: "none", forcedDirect: false };
}
function applyNoProxy(proxy, source, rules, targetUrl) {
  if (shouldBypassProxy(targetUrl, rules)) {
    return {
      mode: "direct",
      source: "no_proxy",
      forcedDirect: false,
      bypassedProxyLabel: proxy.label
    };
  }
  return { mode: "proxy", source, proxy };
}
var baseConfig;
var activeConfig;
function getActiveNetworkConfig() {
  if (activeConfig === undefined) {
    activeConfig = getBaseNetworkConfig();
  }
  return activeConfig;
}
function getBaseNetworkConfig() {
  baseConfig ??= loadNetworkConfig();
  return baseConfig;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/jet-hub-store.js
var ROTATION_START_TIERS = Object.freeze([
  "imminent",
  "expiring",
  "permanent"
]);
var jetHubSchema = Schema.object({
  accounts: Schema.array(Schema.any()).default([]),
  disabledModels: Schema.dict(Schema.any()).default({}),
  loomyPermanentLocked: Schema.boolean().default(false),
  gatewayEnabled: Schema.boolean().default(true),
  qoderTrafficGuard: Schema.dict(Schema.any()).default({}),
  gatewayAllowLan: Schema.boolean().default(false),
  nativeWebSearchEnabled: Schema.boolean().default(true),
  sessionBalanceEnabled: Schema.boolean().default(true),
  strictManualOrder: Schema.dict(Schema.any()).default({}),
  creditWindows: Schema.dict(Schema.any()).default({}),
  preferredRotation: Schema.dict(Schema.any()).default({}),
  subagentAssignments: Schema.dict(Schema.any()).default({}),
  panelEntry: Schema.string(),
  providerOrder: Schema.array(Schema.string()).default([]),
  minimaxXff: Schema.string().default(""),
  providerClosed: Schema.dict(Schema.any()).default({})
});
var REF_PREFIX_TO_PROVIDER = [
  ["CODEARTS", "codearts"],
  ["BUDDY", "buddy"],
  ["WORKBUDDY", "workbuddy"],
  ["LOBSTERAI", "lobsterai"],
  ["QODER", "qoder"],
  ["QODERCN", "qodercn"],
  ["TRAE", "trae"],
  ["CLINE", "cline"],
  ["LOOMY", "loomy"],
  ["RACCOON", "raccoon"],
  ["MINIMAX", "minimax"],
  ["MINIMAXINTL", "minimaxintl"],
  ["ZCODE", "zcode"],
  ["OPENCODE", "opencode"],
  ["MODELSCOPE", "modelscope"],
  ["QINIU", "qiniu"],
  ["MONKEYCODE", "monkeycode"],
  ["MONKEYCODEINTL", "monkeycodeintl"],
  ["AGNESCODE", "agnescode"],
  ["AGNESCODEINTL", "agnescodeintl"],
  ["TODAY", "today"],
  ["TODAYINTL", "todayintl"],
  ["BAIZHI", "baizhi"],
  ["GEMINI", "gemini"],
  ["OFFICEACE", "officeace"],
  ["ACCIO", "accio"],
  ["AUTOCLAW", "autoclaw"],
  ["ASTUDIO", "astudio"],
  ["CODELY", "codely"],
  ["MARVIS", "marvis"],
  ["MAGICREW", "magicrew"],
  ["MAGICREWINTL", "magicrewintl"],
  ["AUTOCLAWINTL", "autoclawintl"],
  ["DOUBAO", "doubao"]
];
var ACCOUNT_REF_RE = new RegExp(`^(${REF_PREFIX_TO_PROVIDER.map(([prefix]) => prefix).sort((a, b) => b.length - a.length).join("|")})_ACCOUNT_([0-9A-Za-z_]{6,}|[0-9A-Za-z]*_[0-9A-Fa-f]{8})$`);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/subagent-rotation.js
var subagentParents = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/qoder-web-usage.js
import { credentialRef as credentialRef2 } from "@deepseek-ai/dsh-credentials";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/qoder-traffic-guard.js
import { LlmError } from "@deepseek-ai/dsh-llm";
var accounts = new Map;
var SLOT_BUSY = Symbol.for("dsh.qoder.traffic.slot-busy");

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/model-queue.js
var QODER_BILLING_UTC_OFFSET_MS = 8 * 3600000;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/token-ledger.js
import { AsyncLocalStorage } from "node:async_hooks";
var aggregateTree = newAggregateTree();
var aggregateTotals = emptyTotals();
function newAggregateTree() {
  return new Map;
}
var reportedAccounts = new Map;
var requestAccount = new AsyncLocalStorage;
function emptyTotals() {
  return {
    requests: 0,
    reportedRequests: 0,
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    errors: 0,
    ttftSumMs: 0,
    ttftCount: 0,
    tpsSum: 0,
    tpsCount: 0,
    tpsHistogram: {}
  };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/account-pool.js
var EMPTY_MODEL_SET = new Set;
function asProxyText(value) {
  return typeof value === "string" ? value : "";
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/opencode-proxy.js
import { Agent, Pool, ProxyAgent, fetch as undiciFetch } from "undici";
import { connect as netConnect, isIP as isIP2 } from "node:net";
import { checkServerIdentity, connect as tlsConnect } from "node:tls";
import { URL as URL2 } from "node:url";
var PROXY_CACHE_LIMIT = 16;
var cache = new Map;
function proxyFetch(input, init, proxy, isolatedPool) {
  if (init instanceof Request) {
    throw new TypeError("proxyFetch 不接受 Request 对象作 init：{ ...init } 展开会丢失 method/body/headers，" + "导致请求静默降级为 GET。请传普通对象（或先解构出字段）。");
  }
  if (isolatedPool !== undefined) {
    return undiciFetch(input, {
      ...init,
      dispatcher: isolatedPool
    });
  }
  if (proxy === undefined)
    return fetch(input, init);
  return undiciFetch(input, {
    ...init,
    dispatcher: buildProxyDispatcher(proxy)
  });
}
function undiciInstallBroken(error) {
  const text = error instanceof Error ? `${error.message}
${String(error.stack ?? "")}` : String(error);
  if (!/MODULE_NOT_FOUND|Cannot find module/i.test(text))
    return false;
  return /undici/.test(text) && /llhttp/i.test(text);
}
function undiciBrokenMessage() {
  return "代理组件损坏：插件依赖的 undici 安装不完整（缺 ./llhttp/llhttp-wasm.js）。" + "这不是代理地址或 Clash 的问题，改代理也没用。" + "请重装插件以修复依赖：在插件目录执行 `pnpm install --force`（或删掉 node_modules 后重新 `pnpm install`），" + "然后重启 DSH。";
}
function buildIsolatedDirectDispatcher(options = {}) {
  try {
    return new Agent({
      ...options.maxConnections === undefined ? {} : { connections: options.maxConnections },
      ...options.keepAliveTimeoutMs === undefined ? {} : { keepAliveTimeout: options.keepAliveTimeoutMs },
      ...options.connectTimeoutMs === undefined ? {} : {
        connectTimeout: options.connectTimeoutMs,
        connect: { timeout: options.connectTimeoutMs }
      }
    });
  } catch (error) {
    if (undiciInstallBroken(error))
      throw new Error(undiciBrokenMessage());
    throw error;
  }
}
function buildIsolatedProxyDispatcher(proxy, options = {}) {
  try {
    return proxy.kind === "http" ? buildHttpDispatcher(proxy.url, options) : buildSocksDispatcher(proxy, options);
  } catch (error) {
    if (undiciInstallBroken(error))
      throw new Error(undiciBrokenMessage());
    throw error;
  }
}
function buildProxyDispatcher(proxy, isolatedOptions) {
  if (isolatedOptions !== undefined) {
    return proxy === undefined ? buildIsolatedDirectDispatcher(isolatedOptions) : buildIsolatedProxyDispatcher(proxy, isolatedOptions);
  }
  if (proxy === undefined) {
    throw new TypeError("buildProxyDispatcher: 非隔离模式下 proxy 不能为空");
  }
  const existing = cache.get(proxy.url);
  if (existing !== undefined)
    return existing;
  const created = buildIsolatedProxyDispatcher(proxy);
  cache.delete(proxy.url);
  cache.set(proxy.url, created);
  while (cache.size > PROXY_CACHE_LIMIT) {
    const oldest = cache.keys().next();
    if (oldest.done === true)
      break;
    const victim = cache.get(oldest.value);
    cache.delete(oldest.value);
    if (victim !== undefined) {
      Promise.resolve(victim.close?.()).catch(() => {});
    }
  }
  return created;
}
function buildHttpDispatcher(url, options = {}) {
  return new ProxyAgent({
    uri: url,
    ...options.tlsHandshakeTimeoutMs === undefined ? {} : {
      requestTls: { timeout: options.tlsHandshakeTimeoutMs },
      proxyTls: { timeout: options.tlsHandshakeTimeoutMs }
    },
    ...options.connectTimeoutMs === undefined ? {} : { connectTimeout: options.connectTimeoutMs },
    clientFactory: (origin, opts) => new Pool(origin, {
      ...opts,
      pipelining: 0,
      ...options.maxConnections === undefined ? {} : { connections: options.maxConnections },
      ...options.keepAliveTimeoutMs === undefined ? {} : { keepAliveTimeout: options.keepAliveTimeoutMs },
      ...options.connectTimeoutMs === undefined ? {} : { connectTimeout: options.connectTimeoutMs }
    })
  });
}
function buildSocks5Handshake(proxy) {
  const parsed = new URL2(proxy.url);
  const wantsAuth = parsed.username.length > 0;
  return wantsAuth ? new Uint8Array([5, 2, 0, 2]) : new Uint8Array([5, 1, 0]);
}
async function openSocks5Tunnel(proxy, host, port, connectTimeoutMs) {
  const parsed = new URL2(proxy.url);
  const socket = await new Promise((resolve, reject) => {
    const s = netConnect({ host: parsed.hostname, port: Number(parsed.port) });
    let timer;
    const clear = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
    };
    if (connectTimeoutMs !== undefined && connectTimeoutMs > 0) {
      timer = setTimeout(() => {
        const timeoutErr = Object.assign(new Error(`SOCKS5 代理连接超时 (${connectTimeoutMs}ms)`), { code: "UND_ERR_CONNECT_TIMEOUT" });
        s.destroy(timeoutErr);
        reject(timeoutErr);
      }, connectTimeoutMs);
      timer.unref?.();
    }
    s.once("connect", () => {
      clear();
      resolve(s);
    });
    s.once("error", (err) => {
      clear();
      reject(err);
    });
  });
  const fail = (error) => {
    throw error;
  };
  const write = (bytes) => new Promise((resolve, reject) => {
    socket.write(Buffer.from(bytes), (err) => err ? reject(err) : resolve());
  });
  let leftover = Buffer.alloc(0);
  let pending;
  const detach = () => {
    socket.off("data", onData);
    socket.off("error", onError);
    socket.off("close", onClose);
  };
  const fulfill = () => {
    if (pending === undefined || leftover.length < pending.n)
      return;
    const n = pending.n;
    const target = pending;
    pending = undefined;
    const value = new Uint8Array(leftover.subarray(0, n));
    leftover = leftover.subarray(n);
    detach();
    target.resolve(value);
  };
  const onData = (chunk) => {
    leftover = leftover.length === 0 ? chunk : Buffer.concat([leftover, chunk]);
    fulfill();
  };
  const onError = (error) => {
    const target = pending;
    pending = undefined;
    detach();
    target?.reject(error);
  };
  const onClose = () => {
    const target = pending;
    pending = undefined;
    detach();
    target?.reject(new Error("SOCKS5 代理在握手完成前关闭了连接"));
  };
  const read = (n) => new Promise((resolve, reject) => {
    if (n <= 0) {
      resolve(new Uint8Array(0));
      return;
    }
    pending = { n, resolve, reject };
    socket.on("data", onData);
    socket.once("error", onError);
    socket.once("close", onClose);
    fulfill();
  });
  try {
    await write(buildSocks5Handshake(proxy));
    const methodReply = await read(2);
    const method = methodReply[1];
    if (method === 2) {
      const user = Buffer.from(decodeURIComponent(parsed.username), "utf8");
      const pass = Buffer.from(decodeURIComponent(parsed.password), "utf8");
      await write(new Uint8Array([1, user.length, ...user, pass.length, ...pass]));
      const authReply = await read(2);
      if (authReply[1] !== 0)
        fail(new Error("SOCKS5 用户名/密码认证失败"));
    } else if (method !== 0) {
      fail(new Error(`SOCKS5 服务端要求未知认证方式 0x${(method ?? 0).toString(16)}`));
    }
    const target = Buffer.from(host, "utf8");
    await write(new Uint8Array([
      5,
      1,
      0,
      3,
      target.length,
      ...target,
      port >>> 8 & 255,
      port & 255
    ]));
    const reply = await read(4);
    if (reply[1] !== 0) {
      fail(new Error(`SOCKS5 CONNECT 被拒绝（应答码 0x${(reply[1] ?? 0).toString(16)}）`));
    }
    const atyp = reply[3];
    if (atyp === 1)
      await read(4 + 2);
    else if (atyp === 4)
      await read(16 + 2);
    else if (atyp === 3)
      await read(1).then((lenByte) => read((lenByte[0] ?? 0) + 2));
    else
      fail(new Error(`SOCKS5 应答的地址类型 0x${(atyp ?? 0).toString(16)} 不受支持`));
    return socket;
  } catch (error) {
    socket.destroy();
    throw error;
  }
}
function needsTls(opts) {
  const protocol = String(opts.protocol ?? "").toLowerCase();
  if (protocol.length > 0)
    return protocol.startsWith("https") || protocol.startsWith("wss");
  return resolveConnectPort(opts) === 443;
}
function createSocksConnect(proxy, deps = {}) {
  const tunnel = deps.tunnel ?? openSocks5Tunnel;
  const wrapTls = deps.wrapTls ?? ((options) => tlsConnect(options));
  return (opts, callback) => {
    const host = String(opts.hostname ?? opts.host ?? "");
    const port = resolveConnectPort(opts);
    if (host.length === 0) {
      callback(new Error("SOCKS5 代理：目标 host 为空"), undefined);
      return;
    }
    tunnel(proxy, host, port, deps.connectTimeoutMs).then((socket) => {
      if (!needsTls(opts)) {
        callback(null, socket);
        return;
      }
      let settled = false;
      let tlsTimer;
      const clearTlsTimer = () => {
        if (tlsTimer !== undefined) {
          clearTimeout(tlsTimer);
          tlsTimer = undefined;
        }
      };
      const serverName = opts.servername !== undefined && opts.servername.length > 0 ? opts.servername : isIP2(host) === 0 ? host : undefined;
      let secure;
      try {
        secure = wrapTls({
          socket,
          ...serverName === undefined ? {} : { servername: serverName },
          checkServerIdentity: (_hostname, cert) => checkServerIdentity(serverName ?? host, cert)
        });
      } catch (error) {
        socket.destroy();
        callback(error, undefined);
        return;
      }
      if (deps.tlsHandshakeTimeoutMs !== undefined && deps.tlsHandshakeTimeoutMs > 0) {
        tlsTimer = setTimeout(() => {
          if (settled)
            return;
          settled = true;
          const timeoutErr = Object.assign(new Error(`SOCKS5 TLS 握手超时 (${deps.tlsHandshakeTimeoutMs}ms)`), { code: "UND_ERR_CONNECT_TIMEOUT" });
          secure.destroy();
          socket.destroy();
          callback(timeoutErr, undefined);
        }, deps.tlsHandshakeTimeoutMs);
        tlsTimer.unref?.();
      }
      secure.on("error", () => {
        secure.destroy();
      });
      secure.once("secureConnect", () => {
        clearTlsTimer();
        if (settled)
          return;
        settled = true;
        callback(null, secure);
      });
      secure.once("error", (error) => {
        clearTlsTimer();
        if (settled)
          return;
        settled = true;
        secure.destroy();
        socket.destroy();
        callback(error, undefined);
      });
    }).catch((error) => {
      callback(error, undefined);
    });
  };
}
function buildSocksDispatcher(proxy, options = {}) {
  return new Agent({
    connect: createSocksConnect(proxy, {
      ...options.connectTimeoutMs === undefined ? {} : { connectTimeoutMs: options.connectTimeoutMs },
      ...options.tlsHandshakeTimeoutMs === undefined ? {} : { tlsHandshakeTimeoutMs: options.tlsHandshakeTimeoutMs }
    }),
    ...options.maxConnections === undefined ? {} : { connections: options.maxConnections },
    ...options.keepAliveTimeoutMs === undefined ? {} : { keepAliveTimeout: options.keepAliveTimeoutMs }
  });
}
function resolveConnectPort(opts) {
  const raw = opts.port;
  const parsed = raw === undefined || raw === null || String(raw).trim().length === 0 ? Number.NaN : Number(raw);
  if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535)
    return parsed;
  const protocol = String(opts.protocol ?? "").toLowerCase();
  return protocol.startsWith("https") || protocol.startsWith("wss") ? 443 : 80;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/channel-http-client.js
var INITIAL_NATIVE_FETCH = globalThis.fetch;
var CHANNEL_POOL_LIMIT = 128;

class ChannelTransportError extends Error {
  channel;
  kind;
  proxyLabel;
  constructor(kind, channel, message, options = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "ChannelTransportError";
    this.kind = kind;
    this.channel = channel;
    if (options.proxyLabel !== undefined)
      this.proxyLabel = options.proxyLabel;
  }
}
var poolLookups = new Map;
var activePools = new Map;
var drainingTimers = new Map;
function accountKeyOf(accountId) {
  return accountId;
}
function httpSpecKeyOf(http) {
  return `c=${http.connectTimeoutMs}|t=${http.tlsHandshakeTimeoutMs}|k=${http.keepAliveTimeoutMs}|n=${http.maxConnections}`;
}
function poolSpecKeyOf(effective, http) {
  const route = effective.mode === "proxy" ? `proxy:${effective.proxy.url}` : "direct";
  return `${route}|${httpSpecKeyOf(http)}`;
}
function gracefulClosePool(transport, graceMs) {
  if (drainingTimers.has(transport))
    return Promise.resolve();
  const destroy = () => {
    try {
      Promise.resolve(transport.destroy?.()).catch(() => {});
    } catch {}
  };
  if (transport.close === undefined) {
    destroy();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let finished = false;
    const finish = (force) => {
      if (finished)
        return;
      finished = true;
      if (timer !== undefined)
        clearTimeout(timer);
      drainingTimers.delete(transport);
      if (force)
        destroy();
      resolve();
    };
    const timer = graceMs === undefined ? undefined : setTimeout(() => finish(true), graceMs);
    timer?.unref?.();
    drainingTimers.set(transport, timer);
    Promise.resolve().then(() => transport.close?.()).then(() => finish(false), () => finish(true));
  });
}
function resolveChannelRoute(channel, accountId = "", targetUrl, options = {}) {
  const config = options.config ?? getActiveNetworkConfig();
  const poolAccountProxy = accountProxyInput(channel, accountId, options);
  return resolveEffectiveProxy(config, channel, accountId, {
    ...poolAccountProxy === undefined ? {} : { poolAccountProxy },
    ...targetUrl === undefined ? {} : { targetUrl }
  });
}
function accountProxyInput(channel, accountId, options) {
  const lookup = options.lookupAccountProxy ?? poolLookups.get(channel);
  return options.poolAccountProxy ?? (accountId !== "" && lookup !== undefined ? asProxyText(lookup(accountId)) : undefined);
}
function effectiveTargetOrigin(target) {
  if (target === undefined)
    return;
  try {
    return new URL(target).origin;
  } catch {
    return;
  }
}
function buildChannelDispatcher(effective, http, builder = buildProxyDispatcher) {
  return builder(effective.mode === "proxy" ? effective.proxy : undefined, { isolated: true, ...http });
}
function evictStaleForAccount(channel, accountKey, keepCompositeKey, effective, httpKey, isNoProxyBypass) {
  for (const [k, oldEntry] of activePools.entries()) {
    if (oldEntry.channel !== channel || oldEntry.accountKey !== accountKey || k === keepCompositeKey) {
      continue;
    }
    const keepForNoProxyCoexistence = oldEntry.httpKey === httpKey && (isNoProxyBypass && oldEntry.mode === "proxy" || effective.mode === "proxy" && oldEntry.noProxyBypass);
    if (keepForNoProxyCoexistence)
      continue;
    activePools.delete(k);
    gracefulClosePool(oldEntry.transport);
  }
}
function getChannelTransport(channel, accountId = "", targetUrl, options = {}) {
  const config = options.config ?? getActiveNetworkConfig();
  const poolAccountProxy = accountProxyInput(channel, accountId, options);
  const effective = resolveEffectiveProxy(config, channel, accountId, { poolAccountProxy, targetUrl });
  const http = httpSettingsForChannel(config, channel);
  const accountKey = accountKeyOf(accountId);
  const httpKey = httpSpecKeyOf(http);
  const specKey = poolSpecKeyOf(effective, http);
  const compositeKey = `${channel}\x00${accountKey}\x00${specKey}`;
  const isNoProxyBypass = effective.mode === "direct" && effective.source === "no_proxy";
  const liveOrigin = options.config === undefined ? effectiveTargetOrigin(targetUrl) : undefined;
  const existing = activePools.get(compositeKey);
  if (existing !== undefined) {
    if (options.config === undefined)
      existing.liveRoutes.set(liveOrigin, { accountId, poolAccountProxy });
    if (!isNoProxyBypass) {
      existing.noProxyBypass = false;
      evictStaleForAccount(channel, accountKey, compositeKey, effective, httpKey, isNoProxyBypass);
    }
    activePools.delete(compositeKey);
    activePools.set(compositeKey, existing);
    return { transport: existing.transport, effective };
  }
  evictStaleForAccount(channel, accountKey, compositeKey, effective, httpKey, isNoProxyBypass);
  const transport = buildChannelDispatcher(effective, http, options.poolFactory);
  const liveRoutes = new Map;
  if (options.config === undefined)
    liveRoutes.set(liveOrigin, { accountId, poolAccountProxy });
  activePools.set(compositeKey, {
    compositeKey,
    channel,
    accountKey,
    specKey,
    httpKey,
    mode: effective.mode,
    noProxyBypass: isNoProxyBypass,
    transport,
    liveRoutes
  });
  while (activePools.size > CHANNEL_POOL_LIMIT) {
    const oldest = activePools.keys().next();
    if (oldest.done === true)
      break;
    const victim = activePools.get(oldest.value);
    activePools.delete(oldest.value);
    if (victim !== undefined) {
      gracefulClosePool(victim.transport);
    }
  }
  return { transport, effective };
}
function isTestRuntime() {
  return process.env.VITEST === "true" || process.env.VITEST === "1" || false;
}
function isGlobalFetchStubbed() {
  if (!isTestRuntime())
    return false;
  const current = globalThis.fetch;
  if (current !== INITIAL_NATIVE_FETCH)
    return true;
  const maybeMock = current.mock;
  return maybeMock !== undefined;
}
function isProxyFetchMocked() {
  const maybeMock = proxyFetch.mock;
  return maybeMock !== undefined;
}
function describeRawTransportError(error) {
  const parts = [];
  let current = error;
  for (let i = 0;i < 6 && current !== null && current !== undefined; i += 1) {
    if (current instanceof Error) {
      const code = current.code;
      const piece = typeof code === "string" && code.length > 0 && !current.message.includes(code) ? `${code}: ${current.message}` : current.message;
      if (piece.length > 0 && !parts.includes(piece))
        parts.push(piece);
      current = current.cause;
    } else {
      const s = String(current);
      if (s.length > 0 && !parts.includes(s))
        parts.push(s);
      break;
    }
  }
  return maskProxyPassword(parts.join(" <- ") || "未知网络错误");
}
function isSignalAborted(signal) {
  return signal?.aborted === true;
}
async function channelFetch(channel, accountId, input, init = {}, options = {}) {
  if (init instanceof Request) {
    throw new TypeError(`[${channel}] channelFetch 不接受 Request 对象作为 init：请传递普通对象（避免 method/body/headers 静默丢失）`);
  }
  const urlStr = input instanceof URL ? input.toString() : String(input);
  if (isSignalAborted(init.signal)) {
    throw new DOMException("The operation was aborted", "AbortError");
  }
  const effectivePreview = resolveChannelRoute(channel, accountId, urlStr, options);
  if (effectivePreview.mode === "direct" && options.forceIsolatedPool !== true && isGlobalFetchStubbed()) {
    return await globalThis.fetch(urlStr, init);
  }
  const { transport, effective } = getChannelTransport(channel, accountId, urlStr, options);
  let response;
  try {
    const proxyArg = effective.mode === "proxy" ? effective.proxy : undefined;
    response = isProxyFetchMocked() ? await proxyFetch(urlStr, init, proxyArg) : await proxyFetch(urlStr, init, proxyArg, transport);
  } catch (error) {
    if (isSignalAborted(init.signal)) {
      throw error;
    }
    const detail = describeRawTransportError(error);
    if (effective.mode === "proxy") {
      const statusCode = typeof error === "object" && error !== null ? error.statusCode : undefined;
      const isProxy407 = statusCode === 407 || /\b407\b|Proxy response \(?407\)?/i.test(detail);
      if (isProxy407) {
        throw new ChannelTransportError("proxy_auth", channel, `[channel=${channel}] 代理认证失败 (HTTP 407, ${effective.proxy.label}): ${detail}`, { cause: error, proxyLabel: effective.proxy.label });
      }
      throw new ChannelTransportError("proxy_connect", channel, `[channel=${channel}] 代理连接失败 (${effective.proxy.label}): ${detail}`, { cause: error, proxyLabel: effective.proxy.label });
    }
    const reasonTag = effective.forcedDirect ? "已强制直连" : effective.source === "no_proxy" ? "命中 noProxy 直连" : "未配置代理";
    throw new ChannelTransportError("direct_connect", channel, `[channel=${channel}] 直连连接失败（${reasonTag}）: fetch failed（${detail}）`, { cause: error });
  }
  if (effective.mode === "proxy" && response.status === 407) {
    try {
      await response.body?.cancel?.();
    } catch {}
    throw new ChannelTransportError("proxy_auth", channel, `[channel=${channel}] 代理认证失败 (HTTP 407, ${effective.proxy.label})`, { proxyLabel: effective.proxy.label });
  }
  return response;
}
function getChannelFetcher(channel, accountId = "", options = {}) {
  const bound = (input, init) => channelFetch(channel, accountId, input, init ?? {}, options);
  return bound;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-product.js
var MONKEYCODE = {
  id: "monkeycode",
  displayName: "MonkeyCode",
  gatewayBaseUrl: "https://proxy.monkeycode-ai.com/v1",
  gatewayMessagesPath: "/messages",
  platformBaseUrl: "https://monkeycode-ai.com",
  walletPath: "/api/v1/users/wallet",
  subscriptionPath: "/api/v1/users/subscription",
  profilePath: "/api/v1/users/status",
  checkinPath: "/api/v1/users/wallet/checkin",
  transactionPath: "/api/v1/users/wallet/transaction",
  captchaChallengePath: "/api/v1/public/captcha/challenge",
  captchaRedeemPath: "/api/v1/public/captcha/redeem",
  apiKeysPath: "/api/v1/users/ohmyagent/api-keys",
  anthropicVersion: "2023-06-01",
  defaultCredentialRef: "MONKEYCODE_ACCESS_TOKEN",
  catalogTimeoutMs: 1e4
};
var MONKEYCODE_INTL = {
  id: "monkeycodeintl",
  displayName: "MonkeyCode 国际版",
  gatewayBaseUrl: "https://proxy.monkeycode-ai.net/v1",
  gatewayMessagesPath: "/messages",
  platformBaseUrl: "https://monkeycode-ai.net",
  walletPath: "/api/v1/users/wallet",
  subscriptionPath: "/api/v1/users/subscription",
  profilePath: "/api/v1/users/status",
  checkinPath: "/api/v1/users/wallet/checkin",
  transactionPath: "/api/v1/users/wallet/transaction",
  captchaChallengePath: "/api/v1/public/captcha/challenge",
  captchaRedeemPath: "/api/v1/public/captcha/redeem",
  apiKeysPath: "/api/v1/users/ohmyagent/api-keys",
  anthropicVersion: "2023-06-01",
  defaultCredentialRef: "MONKEYCODEINTL_ACCESS_TOKEN",
  catalogTimeoutMs: 1e4
};
var MONKEYCODE_PRODUCTS = [MONKEYCODE, MONKEYCODE_INTL];
var MONKEYCODE_MAX_CONTEXT = 1048576;
var MONKEYCODE_MAX_OUTPUT_TOKENS = 128000;
var MONKEYCODE_GATEWAY_MODELS = [
  { id: "monkeycode-basic/deepseek-flash", name: "DeepSeek Flash（basic 额度）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "monkeycode-basic/deepseek-v4-flash", name: "DeepSeek V4 Flash（basic 额度）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "monkeycode-pro/deepseek-flash", name: "DeepSeek Flash（pro 额度）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "monkeycode-pro/deepseek-v4-pro", name: "DeepSeek V4 Pro（pro 额度）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "monkeycode-ultra/deepseek-v4-pro", name: "DeepSeek V4 Pro（ultra 额度）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "deepseek-flash", name: "DeepSeek Flash（按积分计费）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "deepseek-v4-flash", name: "DeepSeek V4 Flash（按积分计费）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro（按积分计费）", contextWindow: MONKEYCODE_MAX_CONTEXT, maxTokens: MONKEYCODE_MAX_OUTPUT_TOKENS },
  { id: "glm-5", name: "GLM-5（按积分计费）" }
];
function monkeycodeFallbackModels() {
  return MONKEYCODE_GATEWAY_MODELS;
}
var MONKEYCODE_PLAN_DAILY_LIMIT = {
  basic: 1e7,
  pro: 1e8,
  ultra: 300000000
};

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/chromium-session.js
var REGISTRY_QUERY_CACHE_TTL_MS = 5 * 60000;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-browser-login.js
var MONKEYCODE_SESSION_COOKIE_NAME = "monkeycode_ai_session";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/session-cookie.js
function looksLikeCookieHeader(value, knownNames) {
  const parts = value.split(";").map((part) => part.trim()).filter((part) => part.length > 0);
  if (parts.length === 0)
    return false;
  if (parts.length > 1)
    return true;
  const first = parts[0];
  const eq = first.indexOf("=");
  if (eq <= 0)
    return false;
  const name = first.slice(0, eq);
  if (!/^[A-Za-z0-9_.-]+$/.test(name))
    return false;
  if (knownNames.includes(name))
    return true;
  const rest = first.slice(eq + 1);
  return rest.length > 0 && !rest.startsWith("=");
}
function normalizeSessionCookie(raw, knownNames, fallbackName) {
  if (typeof raw !== "string")
    return;
  let value = raw.trim();
  if (value.length === 0)
    return;
  if (/^cookie\s*:/i.test(value))
    value = value.replace(/^cookie\s*:/i, "").trim();
  if (value.length === 0)
    return;
  return looksLikeCookieHeader(value, knownNames) ? value : `${fallbackName}=${value}`;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-credits.js
var PLAN_LABELS = Object.freeze({
  basic: "Basic",
  pro: "Pro",
  ultra: "Ultra"
});
function normalizeCookie(raw) {
  return normalizeSessionCookie(raw, [MONKEYCODE_SESSION_COOKIE_NAME], MONKEYCODE_SESSION_COOKIE_NAME);
}
function cookieOf(credential) {
  if (credential === undefined || credential === null)
    return;
  const raw = credential.session_cookie;
  if (typeof raw !== "string")
    return;
  return normalizeCookie(raw);
}
function platformHeaders(cookie, product) {
  return {
    cookie,
    accept: "application/json",
    referer: `${product.platformBaseUrl}/`,
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " + "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
  };
}
function describeFailure(status, text) {
  const excerpt = text.replace(/\s+/g, " ").trim().slice(0, 200);
  const suffix = excerpt.length === 0 ? "" : `：${excerpt}`;
  if (status === 401 || status === 403) {
    return `网页登录态未生效（HTTP ${status}）—— 平台接口只认已登录的会话，` + "请确认浏览器窗口里已经完成登录";
  }
  return `平台接口返回 HTTP ${status}${suffix}`;
}
function isMonkeycodeSessionExpiredError(message) {
  return /HTTP 40[13]/.test(message) || message.includes("网页登录态未生效");
}
async function platformRequest(cookie, url, init, product, deps) {
  const fetcher = deps.fetchImpl ?? getChannelFetcher(product.id, deps.accountId ?? "");
  const headers = platformHeaders(cookie, product);
  if (init.body !== undefined)
    headers["content-type"] = "application/json";
  let response;
  try {
    response = await fetcher(url, {
      method: init.method,
      headers,
      ...init.body === undefined ? {} : { body: JSON.stringify(init.body) },
      signal: AbortSignal.timeout(product.catalogTimeoutMs)
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { ok: false, status: 0, error: `平台接口请求失败：${reason}` };
  }
  const text = await response.text().catch(() => "");
  if (!response.ok) {
    return { ok: false, status: response.status, error: describeFailure(response.status, text) };
  }
  if (text.trim().length === 0) {
    return { ok: true, data: undefined };
  }
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      status: response.status,
      error: `平台接口返回了非 JSON 响应（HTTP 200，可能是会话失效被重定向到登录页）：` + `${text.replace(/\s+/g, " ").trim().slice(0, 120)}`
    };
  }
}
async function exchangeMonkeycodeSessionForKey(sessionCookie, deps = {}, product = MONKEYCODE) {
  const cookie = normalizeCookie(sessionCookie);
  if (cookie === undefined)
    return { ok: false, error: "未提供网页会话 cookie" };
  const response = await platformRequest(cookie, `${product.platformBaseUrl}${product.apiKeysPath}`, { method: "POST", body: {} }, product, deps);
  if (!response.ok)
    return { ok: false, error: response.error };
  const unwrapped = unwrapEnvelope(response.data);
  if (!unwrapped.ok)
    return { ok: false, error: unwrapped.error };
  const value = unwrapped.value;
  const readText = (input) => typeof input === "string" ? input.trim() : "";
  const apiKey = readText(value.api_key);
  const signingSecret = readText(value.signing_secret);
  if (apiKey.length === 0 || signingSecret.length === 0) {
    return { ok: false, error: "平台未返回 api_key / signing_secret（上游形态可能已变）" };
  }
  const keyId = readText(value.id);
  const createdAt = readNumber2(value.created_at);
  return {
    ok: true,
    key: {
      apiKey,
      signingSecret,
      ...keyId.length === 0 ? {} : { keyId },
      ...createdAt === undefined ? {} : { createdAt }
    }
  };
}
async function fetchMonkeycodeProfile(sessionCookie, product = MONKEYCODE, deps = {}) {
  const cookie = normalizeCookie(sessionCookie);
  if (cookie === undefined)
    return;
  const result = await platformRequest(cookie, `${product.platformBaseUrl}${product.profilePath}`, { method: "GET" }, product, deps);
  if (!result.ok) {
    deps.warn?.(`[monkeycode] 用户资料读取失败：${result.error}`);
    return;
  }
  const unwrapped = unwrapEnvelope(result.data);
  if (!unwrapped.ok) {
    deps.warn?.(`[monkeycode] 用户资料读取失败：${unwrapped.error}`);
    return;
  }
  const user = unwrapped.value.user;
  if (user === null || typeof user !== "object")
    return {};
  const record = user;
  const userId = typeof record.id === "string" && record.id.trim().length > 0 ? record.id.trim() : undefined;
  const nickname = typeof record.nickname === "string" && record.nickname.trim().length > 0 ? record.nickname.trim() : undefined;
  return {
    ...userId === undefined ? {} : { userId },
    ...nickname === undefined ? {} : { nickname }
  };
}
function monkeycodeInviteLink(userId, product = MONKEYCODE) {
  if (typeof userId !== "string" || userId.trim().length === 0)
    return;
  try {
    return `${new URL(product.platformBaseUrl).origin}/?ic=${encodeURIComponent(userId.trim())}`;
  } catch {
    return;
  }
}
function readNumber2(value) {
  if (typeof value === "number")
    return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return;
}
function unwrapEnvelope(data) {
  if (data === null || typeof data !== "object") {
    return { ok: false, error: "平台接口返回的报文不是对象（上游形态可能已变）" };
  }
  const envelope = data;
  if (typeof envelope.code === "number" && envelope.code !== 0) {
    const message = typeof envelope.message === "string" && envelope.message.trim().length > 0 ? envelope.message.trim() : `业务码 ${envelope.code}`;
    return { ok: false, error: `平台接口拒绝：${message}` };
  }
  const value = envelope.data !== undefined ? envelope.data : data;
  if (value === null || typeof value !== "object") {
    return { ok: false, error: "平台接口返回的 data 不是对象（上游形态可能已变）" };
  }
  return { ok: true, value };
}
async function fetchMonkeycodeWallet(credential, product = MONKEYCODE, deps = {}) {
  const cookie = cookieOf(credential);
  if (cookie === undefined) {
    return {
      ok: false,
      error: "未配置会话（session_cookie）—— 余额 / 额度 / 签到接口只认网页登录态，" + "请用「浏览器登录」添加账号；已建的账号可点卡片上的「改 Key」补填 session cookie" + "（只填 API Key 的账号能发消息但查不到余额）"
    };
  }
  const result = await platformRequest(cookie, `${product.platformBaseUrl}${product.walletPath}`, { method: "GET" }, product, deps);
  if (!result.ok)
    return { ok: false, error: result.error };
  const unwrapped = unwrapEnvelope(result.data);
  if (!unwrapped.ok)
    return { ok: false, error: unwrapped.error };
  const raw = unwrapped.value;
  const milli = readNumber2(raw.balance);
  if (milli === undefined) {
    return { ok: false, error: "钱包报文里没有 balance 字段（上游形态可能已变）" };
  }
  const dailyTokenBalance = readNumber2(raw.daily_token_balance);
  const dailyTokenLimit = readNumber2(raw.daily_token_limit);
  return {
    ok: true,
    wallet: {
      balance: Math.round(milli) / 1000,
      ...dailyTokenBalance === undefined ? {} : { dailyTokenBalance },
      ...dailyTokenLimit === undefined ? {} : { dailyTokenLimit }
    }
  };
}
async function fetchMonkeycodePlan(credential, product = MONKEYCODE, deps = {}) {
  const cookie = cookieOf(credential);
  if (cookie === undefined)
    return;
  const result = await platformRequest(cookie, `${product.platformBaseUrl}${product.subscriptionPath}`, { method: "GET" }, product, deps);
  if (!result.ok) {
    deps.warn?.(`[monkeycode] 订阅档位读取失败：${result.error}`);
    return;
  }
  const unwrapped = unwrapEnvelope(result.data);
  if (!unwrapped.ok) {
    deps.warn?.(`[monkeycode] 订阅档位读取失败：${unwrapped.error}`);
    return;
  }
  const raw = unwrapped.value;
  const plan = typeof raw.plan === "string" ? raw.plan.trim().toLowerCase() : "";
  if (plan === "basic" || plan === "pro" || plan === "ultra")
    return plan;
  deps.warn?.(`[monkeycode] 订阅档位是未知值 "${String(raw.plan)}"（只认 basic/pro/ultra）`);
  return;
}
function buildMonkeycodeBalance(wallet, plan) {
  const packages = [
    {
      name: "积分余额",
      unit: "credit",
      remaining: wallet.balance,
      total: wallet.balance,
      totalKnown: false,
      used: 0,
      active: true,
      cycleStartTime: "",
      cycleEndTime: "",
      expiredTime: "",
      expiryNote: "长期有效（平台未提供到期日）"
    }
  ];
  const limit = wallet.dailyTokenLimit;
  const remaining = wallet.dailyTokenBalance;
  if (limit !== undefined && remaining !== undefined) {
    packages.push({
      name: "每日额度",
      unit: "token",
      remaining,
      total: limit,
      used: Math.max(0, limit - remaining),
      active: true,
      cycleStartTime: "",
      cycleEndTime: "",
      expiredTime: "",
      expiryNote: "每日刷新（平台未提供具体时刻）"
    });
  }
  return {
    total: wallet.balance,
    packages,
    expiredTotal: 0
  };
}
function planTierExtra(plan, wallet) {
  if (plan === undefined)
    return;
  const limit = wallet.dailyTokenLimit ?? MONKEYCODE_PLAN_DAILY_LIMIT[plan];
  return {
    accountTier: {
      label: PLAN_LABELS[plan],
      title: `MonkeyCode ${PLAN_LABELS[plan]}（每日额度上限 ${limit.toLocaleString("en-US")} 计费 token）`
    }
  };
}
async function fetchMonkeycodeBalanceDetailed(credential, product = MONKEYCODE, deps = {}) {
  const wallet = await fetchMonkeycodeWallet(credential, product, deps);
  if (!wallet.ok)
    return { balance: null, error: wallet.error };
  const plan = await fetchMonkeycodePlan(credential, product, deps);
  const extra = planTierExtra(plan, wallet.wallet);
  return {
    balance: buildMonkeycodeBalance(wallet.wallet, plan),
    ...extra === undefined ? {} : { extra }
  };
}
async function fetchMonkeycodeCheckinStatus(credential, product = MONKEYCODE, deps = {}) {
  const cookie = cookieOf(credential);
  if (cookie === undefined)
    return null;
  const result = await platformRequest(cookie, `${product.platformBaseUrl}${product.checkinPath}`, { method: "GET" }, product, deps);
  if (!result.ok) {
    deps.warn?.(`[monkeycode] 签到状态读取失败：${result.error}`);
    return null;
  }
  const unwrapped = unwrapEnvelope(result.data);
  if (!unwrapped.ok) {
    deps.warn?.(`[monkeycode] 签到状态读取失败：${unwrapped.error}`);
    return null;
  }
  const checkedIn = unwrapped.value.checked_in === true;
  return {
    active: true,
    todayCheckedIn: checkedIn,
    streakDays: 0,
    dailyCredit: 0,
    todayCredit: 0,
    isStreakDay: false,
    totalCredits: 0,
    checkinDates: [],
    activityName: "MonkeyCode 每日签到",
    themeName: "MonkeyCode",
    endTime: ""
  };
}
function readRewardedCredit(data) {
  if (data === null || typeof data !== "object")
    return;
  const record = data;
  for (const key of ["credit", "credits", "reward", "reward_credit", "amount", "points"]) {
    const value = readNumber2(record[key]);
    if (value !== undefined && value > 0)
      return value;
  }
  return;
}
async function claimMonkeycodeDailyCheckin(credential, product = MONKEYCODE, deps = {}) {
  const cookie = cookieOf(credential);
  if (cookie === undefined) {
    return {
      kind: "failed",
      code: -1,
      message: "未配置会话（session_cookie）—— 签到接口只认网页登录态，" + "请用「浏览器登录」添加账号；已建的账号可点卡片上的「改 Key」补填 session cookie"
    };
  }
  const base = product.platformBaseUrl;
  try {
    const status = await fetchMonkeycodeCheckinStatus(credential, product, deps);
    if (status !== null && status.todayCheckedIn) {
      return { kind: "already-claimed", message: "今天已经签到过了" };
    }
    const walletBefore = await fetchMonkeycodeWallet(credential, product, deps);
    const challengeResult = await platformRequest(cookie, `${base}${product.captchaChallengePath}`, { method: "POST", body: {} }, product, deps);
    if (!challengeResult.ok) {
      return { kind: "failed", code: challengeResult.status, message: `获取签到验证题失败：${challengeResult.error}` };
    }
    const challengeEnvelope = unwrapEnvelope(challengeResult.data);
    if (!challengeEnvelope.ok) {
      return { kind: "failed", code: -1, message: `获取签到验证题失败：${challengeEnvelope.error}` };
    }
    const challenge = readCapChallenge(challengeEnvelope.value);
    if ("error" in challenge) {
      return { kind: "failed", code: -1, message: challenge.error };
    }
    const solutions = await solveChallengeYielding(challenge.token, challenge.challenge);
    const redeemResult = await platformRequest(cookie, `${base}${product.captchaRedeemPath}`, { method: "POST", body: { token: challenge.token, solutions } }, product, deps);
    if (!redeemResult.ok) {
      return { kind: "failed", code: redeemResult.status, message: `提交签到验证答案失败：${redeemResult.error}` };
    }
    const redeemEnvelope = unwrapEnvelope(redeemResult.data);
    if (!redeemEnvelope.ok) {
      return { kind: "failed", code: -1, message: `提交签到验证答案失败：${redeemEnvelope.error}` };
    }
    const captchaToken = readCapToken(redeemEnvelope.value);
    if (captchaToken === undefined) {
      return {
        kind: "failed",
        code: -1,
        message: "签到验证没有通过（redeem 响应里没有 token）—— 可能是验证题已过期，请重试一次"
      };
    }
    const checkinResult = await platformRequest(cookie, `${base}${product.checkinPath}`, { method: "POST", body: { captcha_token: captchaToken } }, product, deps);
    if (!checkinResult.ok) {
      return { kind: "failed", code: checkinResult.status, message: `签到失败：${checkinResult.error}` };
    }
    const checkinEnvelope = unwrapEnvelope(checkinResult.data);
    const responseCredit = checkinEnvelope.ok ? readRewardedCredit(checkinEnvelope.value) : undefined;
    let measuredCredit;
    if (responseCredit === undefined && walletBefore.ok) {
      const walletAfter = await fetchMonkeycodeWallet(credential, product, deps);
      if (walletAfter.ok) {
        const delta = walletAfter.wallet.balance - walletBefore.wallet.balance;
        const normalized = Math.round(delta * 1000) / 1000;
        if (normalized > 0)
          measuredCredit = normalized;
      }
    }
    const credited = responseCredit ?? measuredCredit;
    if (credited !== undefined) {
      return {
        kind: "claimed",
        credit: credited,
        unit: "credit",
        streakDays: 0,
        isStreakDay: false
      };
    }
    return {
      kind: "claimed",
      credit: 0,
      streakDays: 0,
      isStreakDay: false,
      delayedMessage: "签到成功（上游不返回积分数量，请查看刷新后的余额）"
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { kind: "failed", code: -1, message: `签到失败：${reason}` };
  }
}
// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-product.js
var BAIZHI = {
  id: "baizhi",
  displayName: "百智云",
  baseUrl: "https://ai-models.app.baizhi.cloud/api/anthropic",
  messagesPath: "/v1/messages",
  modelsPath: "/v1/models",
  anthropicVersion: "2023-06-01",
  catalogTimeoutMs: 1e4,
  defaultCredentialRef: "BAIZHI_ACCESS_TOKEN",
  platformBaseUrl: "https://baizhi.cloud",
  walletBalancePath: "/api/v1/user/wallet/balance",
  walletUsagePath: "/api/v1/user/wallet/app-credit-usage",
  profilePath: "/api/v1/user/profile",
  dailyTemporaryCreditPath: "/api/v1/user/wallet/daily-temporary-credit",
  captchaChallengePath: "/api/v1/public/captcha/challenge",
  captchaRedeemPath: "/api/v1/public/captcha/redeem",
  consoleBaseUrl: "https://ai-models.app.baizhi.cloud",
  consoleApiKeysPath: "/api/console/api-keys"
};
var BAIZHI_MAX_CONTEXT = 1048576;
var BAIZHI_MAX_OUTPUT_TOKENS = 1e5;
var BAIZHI_QWEN_MAX_OUTPUT_TOKENS = 65536;
var BAIZHI_QWEN_FLASH_MAX_OUTPUT_TOKENS = 32768;
var BAIZHI_KNOWN_CAPABILITIES = [
  { id: "deepseek-v4-pro", contextWindow: BAIZHI_MAX_CONTEXT, maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "deepseek-v4-flash", contextWindow: BAIZHI_MAX_CONTEXT, maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  {
    id: "deepseek-v4-flash-vision-exp",
    contextWindow: BAIZHI_MAX_CONTEXT,
    supportsImage: true,
    maxTokens: BAIZHI_MAX_OUTPUT_TOKENS
  },
  { id: "deepseek-flash", contextWindow: BAIZHI_MAX_CONTEXT, maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "minimax-m2.7", supportsImage: true, maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "minimax-m2.5", maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "minimax-m3.1-flash", maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "glm-5.1", supportsImage: true, maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "glm-5", maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "glm-4.7", maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "kimi-k2.6", supportsImage: true, maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "kimi-k2.5", maxTokens: BAIZHI_MAX_OUTPUT_TOKENS },
  { id: "qwen3.6-plus", maxTokens: BAIZHI_QWEN_MAX_OUTPUT_TOKENS },
  { id: "qwen3.5-plus", supportsImage: true, maxTokens: BAIZHI_QWEN_MAX_OUTPUT_TOKENS },
  { id: "qwen3.5-flash", maxTokens: BAIZHI_QWEN_MAX_OUTPUT_TOKENS },
  { id: "qwen-flash", maxTokens: BAIZHI_QWEN_FLASH_MAX_OUTPUT_TOKENS }
];
var BAIZHI_FALLBACK_MODELS = BAIZHI_KNOWN_CAPABILITIES.map((capability) => ({
  id: capability.id,
  name: capability.id,
  ...capability.contextWindow === undefined ? {} : { contextWindow: capability.contextWindow },
  ...capability.supportsImage === undefined ? {} : { supportsImage: capability.supportsImage },
  ...capability.maxTokens === undefined ? {} : { maxTokens: capability.maxTokens }
}));
function baizhiCapabilityOf(modelId) {
  const id = modelId.trim();
  if (id.length === 0)
    return;
  const key = id.toLowerCase();
  const found = BAIZHI_KNOWN_CAPABILITIES.find((capability) => capability.id.toLowerCase() === key);
  if (found === undefined)
    return;
  return {
    ...found.contextWindow === undefined ? {} : { contextWindow: found.contextWindow },
    ...found.supportsImage === undefined ? {} : { supportsImage: found.supportsImage },
    ...found.maxTokens === undefined ? {} : { maxTokens: found.maxTokens }
  };
}
function baizhiMaxOutputTokensFor(modelId) {
  if (modelId === undefined)
    return BAIZHI_MAX_OUTPUT_TOKENS;
  return baizhiCapabilityOf(modelId)?.maxTokens ?? BAIZHI_MAX_OUTPUT_TOKENS;
}
function isKnownBaizhiModel(modelId) {
  return baizhiCapabilityOf(modelId) !== undefined;
}
function findBaizhiFallback(modelId) {
  const id = modelId.trim();
  if (id.length === 0)
    return;
  return BAIZHI_FALLBACK_MODELS.find((model) => model.id === id);
}
function baizhiFallbackModels() {
  return BAIZHI_FALLBACK_MODELS.map((model) => ({ ...model }));
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-credits.js
var BAIZHI_SESSION_COOKIE_NAME = "baizhi_session";
var BAIZHI_SL_SESSION_COOKIE_NAME = "sl-session";
var BAIZHI_DAILY_CREDIT_TOTAL = 100;
function normalizeBaizhiCookie(raw) {
  return normalizeSessionCookie(raw, [BAIZHI_SESSION_COOKIE_NAME, BAIZHI_SL_SESSION_COOKIE_NAME], BAIZHI_SESSION_COOKIE_NAME);
}
function cookieOf2(credential) {
  if (credential === undefined || credential === null)
    return;
  return normalizeBaizhiCookie(credential.session_cookie);
}
function platformHeaders2(cookie, product) {
  return {
    cookie,
    accept: "application/json",
    referer: `${product.platformBaseUrl}/console/`,
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " + "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
  };
}
function describeFailure2(status, body) {
  if (status === 401 || status === 403) {
    return `网页登录态未生效（HTTP ${status}）—— 控制台接口只认已登录的会话，` + "请重新用「浏览器登录」进入百智云并完成登录";
  }
  if (status === 429)
    return "请求过于频繁（HTTP 429），请稍后再试";
  const text = redactBaizhiText(body).trim().slice(0, 160);
  return text.length > 0 ? `HTTP ${status}：${text}` : `HTTP ${status}`;
}
function unwrapEnvelope2(raw) {
  if (raw === null || typeof raw !== "object")
    return raw;
  const record = raw;
  return "data" in record ? record.data : raw;
}
function redactBaizhiText(text) {
  return text.replace(/\b(Bearer|Basic|Digest)[:\s=]+[A-Za-z0-9._~+/=-]+/gi, "$1 ***").replace(/(?:baizhi_session|sl-session)\s*[=:：＝]\s*[^;,\s]+/gi, "cookie=***").replace(/((?:x-)?api[-_]?key|secret[-_]?key|client[-_]?secret|session(?:[-_]?(?:id|cookie|key|token))?|access[-_]?token|refresh[-_]?token|authorization|password|passwd|cookie|token|secret|sid)["']?\s*[=:：＝]\s*["']?[^"'}\s]+/gi, "$1=***").replace(/\bsk-[A-Za-z0-9._-]{8,}/g, "sk-***");
}
function publicClaimReason(raw) {
  if (raw === null || typeof raw !== "object")
    return;
  const record = raw;
  const inner = record.data !== null && typeof record.data === "object" && !Array.isArray(record.data) ? record.data : record;
  const outerCode = record.code;
  const envelopeOk = outerCode === 0 || outerCode === "0";
  const parts = [];
  for (const key of ["code", "error_code", "reason", "message", "msg", "detail"]) {
    const value = inner[key] ?? (envelopeOk ? undefined : record[key]);
    if (typeof value !== "string" && typeof value !== "number")
      continue;
    if (value === 0 || value === "0")
      continue;
    const text = String(value).trim();
    if (text.length === 0)
      continue;
    parts.push(`${key}=${text}`);
  }
  if (parts.length === 0)
    return;
  return redactBaizhiText(parts.join("；")).slice(0, MAX_PUBLIC_REASON_CHARS);
}
function claimConsoleHint(product) {
  return `请到官网 ${product.platformBaseUrl}/console/ 完成验证（如需图形验证）后刷新钱包`;
}
var MAX_PUBLIC_REASON_CHARS = 200;
function readNumber3(source, key) {
  if (source === undefined)
    return;
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
function readBool(source, key) {
  if (source === undefined)
    return;
  const value = source[key];
  return typeof value === "boolean" ? value : undefined;
}
function readArray(source, key) {
  if (source === undefined)
    return [];
  const value = source[key];
  if (!Array.isArray(value))
    return [];
  return value.filter((item) => item !== null && typeof item === "object");
}
async function platformRequest2(path, cookie, product, deps, init = {}) {
  const doFetch = deps.fetchImpl ?? fetch;
  const timeoutMs = init.timeoutMs ?? 1e4;
  try {
    const response = await doFetch(`${init.baseUrl ?? product.platformBaseUrl}${path}`, {
      method: init.method ?? "GET",
      headers: {
        ...platformHeaders2(cookie, product),
        ...init.body === undefined ? {} : { "content-type": "application/json" }
      },
      ...init.body === undefined ? {} : { body: init.body },
      signal: AbortSignal.timeout(timeoutMs)
    });
    const text = await response.text();
    if (!response.ok) {
      return { ok: false, status: response.status, error: describeFailure2(response.status, text) };
    }
    try {
      return { ok: true, data: JSON.parse(text) };
    } catch {
      return { ok: false, status: response.status, error: "上游返回的不是合法 JSON" };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, status: 0, error: `请求失败：${message}` };
  }
}
async function fetchBaizhiWallet(credential, product = BAIZHI, deps = {}) {
  const cookie = cookieOf2(credential);
  if (cookie === undefined) {
    return {
      ok: false,
      error: "未配置会话（session_cookie）—— 请用「浏览器登录」添加账号，" + "只填 API Key 的账号能发消息但查不到积分"
    };
  }
  const result = await platformRequest2(product.walletBalancePath, cookie, product, deps);
  if (!result.ok)
    return { ok: false, error: result.error };
  const data = unwrapEnvelope2(result.data);
  const record = data !== null && typeof data === "object" ? data : undefined;
  const availableCents = readNumber3(record, "available_credit_cents");
  if (availableCents === undefined) {
    return { ok: false, error: "上游未下发积分余额（响应里没有 available_credit_cents）" };
  }
  const toCredit = (cents) => cents === undefined ? 0 : cents / 100;
  const billingMode = typeof record?.billing_mode === "string" ? record.billing_mode : undefined;
  const creditLimit = readNumber3(record, "credit_limit_cents");
  return {
    ok: true,
    wallet: {
      ...readNumber3(record, "user_id") === undefined ? {} : { userId: readNumber3(record, "user_id") },
      available: toCredit(availableCents),
      temporary: toCredit(readNumber3(record, "temporary_credit_cents")),
      permanent: toCredit(readNumber3(record, "permanent_credit_cents")),
      frozen: toCredit(readNumber3(record, "frozen_credit_cents")),
      dailyClaimed: readBool(record, "daily_temporary_credit_claimed") === true,
      ...billingMode === undefined ? {} : { billingMode },
      ...creditLimit === undefined ? {} : { creditLimit: toCredit(creditLimit) }
    }
  };
}
async function fetchBaizhiUsage(credential, period = "month", product = BAIZHI, deps = {}) {
  const cookie = cookieOf2(credential);
  if (cookie === undefined)
    return { ok: false, error: "未配置会话（session_cookie）" };
  const result = await platformRequest2(`${product.walletUsagePath}?period=${period}`, cookie, product, deps);
  if (!result.ok)
    return { ok: false, error: result.error };
  const data = unwrapEnvelope2(result.data);
  const record = data !== null && typeof data === "object" ? data : undefined;
  const items = readArray(record, "items").map((item) => ({
    period: typeof item.period === "string" ? item.period : "",
    appId: readNumber3(item, "app_id") ?? 0,
    callCount: readNumber3(item, "call_count") ?? 0,
    credit: readNumber3(item, "credit") ?? 0,
    creditRatio: readNumber3(item, "credit_ratio") ?? 0
  }));
  const now = new Date;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const todayItems = items.filter((item) => item.period === today);
  const sum = (list, key) => list.reduce((total, item) => total + item[key], 0);
  return {
    ok: true,
    usage: {
      items,
      todayCredit: sum(todayItems, "credit"),
      todayCalls: sum(todayItems, "callCount"),
      monthCredit: sum(items, "credit"),
      monthCalls: sum(items, "callCount")
    }
  };
}
function buildBaizhiBalance(wallet, usage) {
  const dailyTotal = Math.max(BAIZHI_DAILY_CREDIT_TOTAL, wallet.temporary);
  const dailyUsed = Math.round((dailyTotal - wallet.temporary) * 100) / 100;
  const dailyPending = wallet.dailyClaimed === false && wallet.temporary === 0;
  const dailyUnknown = wallet.dailyClaimed === undefined && wallet.temporary === 0;
  const dailyExcess = wallet.temporary > BAIZHI_DAILY_CREDIT_TOTAL;
  const creditLimit = wallet.creditLimit ?? 0;
  const postpaid = wallet.billingMode === "postpaid";
  const hasCreditLimit = creditLimit > 0;
  const overLimit = postpaid && hasCreditLimit && wallet.available > creditLimit;
  const packages = [];
  if (postpaid) {
    packages.push({
      name: "授信额度",
      unit: "credit",
      remaining: wallet.available,
      total: hasCreditLimit ? Math.max(creditLimit, wallet.available) : wallet.available,
      totalKnown: hasCreditLimit && !overLimit && wallet.available >= 0,
      used: hasCreditLimit ? Math.min(creditLimit, Math.max(0, Math.round((creditLimit - wallet.available) * 100) / 100)) : 0,
      active: true,
      cycleStartTime: "",
      cycleEndTime: "",
      expiredTime: "",
      expiryNote: "授信额度（平台未提供到期日）"
    });
  } else {
    packages.push({
      name: "每日积分",
      unit: "credit",
      remaining: wallet.temporary,
      total: dailyTotal,
      totalKnown: !dailyPending && !dailyExcess && !dailyUnknown,
      used: dailyPending || dailyExcess || dailyUnknown ? 0 : dailyUsed,
      active: true,
      cycleStartTime: "",
      cycleEndTime: "",
      expiredTime: "",
      expiryNote: dailyPending ? "今日尚未领取（每日 +100）" : dailyExcess ? "今日发放额超过固定值（上游补发/累计，总额不可知）" : dailyUnknown ? "今日领取状态未知（平台未下发标记）" : "每日 00:00（UTC+8）过期"
    });
    packages.push({
      name: "充值积分",
      unit: "credit",
      remaining: wallet.permanent,
      total: wallet.permanent,
      totalKnown: false,
      used: 0,
      active: true,
      cycleStartTime: "",
      cycleEndTime: "",
      expiredTime: "",
      expiryNote: "长期有效（平台未提供到期日）"
    });
  }
  if (wallet.frozen > 0) {
    packages.push({
      name: "冻结积分",
      unit: "credit",
      remaining: 0,
      total: wallet.frozen,
      used: wallet.frozen,
      active: false,
      cycleStartTime: "",
      cycleEndTime: "",
      expiredTime: ""
    });
  }
  return {
    total: wallet.available,
    packages,
    expiredTotal: 0,
    ...usage !== undefined && usage.monthCredit > 0 ? { usage: { label: "本月消耗", amount: usage.monthCredit, unit: "credit" } } : {}
  };
}
async function fetchBaizhiBalanceDetailed(credential, product = BAIZHI, deps = {}) {
  const wallet = await fetchBaizhiWallet(credential, product, deps);
  if (!wallet.ok)
    return { balance: null, error: wallet.error };
  const usage = await fetchBaizhiUsage(credential, "month", product, deps);
  if (!usage.ok)
    deps.warn?.(`百智云用量读取失败：${usage.error}`);
  return { balance: buildBaizhiBalance(wallet.wallet, usage.ok ? usage.usage : undefined) };
}
async function exchangeBaizhiSessionForKey(sessionCookie, product = BAIZHI, deps = {}) {
  const cookie = normalizeBaizhiCookie(sessionCookie);
  if (cookie === undefined)
    return { ok: false, error: "网页登录态为空" };
  const result = await platformRequest2(product.consoleApiKeysPath, cookie, product, deps, {
    baseUrl: product.consoleBaseUrl
  });
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  const data = unwrapEnvelope2(result.data);
  const record = data !== null && typeof data === "object" ? data : undefined;
  const items = readArray(record, "items");
  for (const item of items) {
    const key = item.api_key;
    const status = typeof item.status === "string" ? item.status : "active";
    if (status !== "active")
      continue;
    if (typeof key === "string" && /^sk-[A-Za-z0-9_-]{16,}$/.test(key.trim())) {
      const name = typeof item.name === "string" ? item.name : undefined;
      return {
        ok: true,
        key: {
          apiKey: key.trim(),
          ...name === undefined ? {} : { keyName: name }
        }
      };
    }
  }
  return {
    ok: false,
    error: "这个大模型商店账号下还没有可用的 `sk-` 密钥 —— 请打开" + " https://ai-models.app.baizhi.cloud/console/keys 新建一把，" + "或改用「手动填写 API Key」添加"
  };
}
async function fetchBaizhiProfile(sessionCookie, product = BAIZHI, deps = {}) {
  const cookie = normalizeBaizhiCookie(sessionCookie);
  if (cookie === undefined)
    return { ok: false, error: "网页登录态为空" };
  const result = await platformRequest2(product.profilePath, cookie, product, deps);
  if (!result.ok)
    return { ok: false, error: result.error };
  const data = unwrapEnvelope2(result.data);
  const record = data !== null && typeof data === "object" ? data : undefined;
  const id = readNumber3(record, "id");
  const name = typeof record?.name === "string" ? record.name : undefined;
  return {
    ok: true,
    ...id === undefined ? {} : { userId: String(id) },
    ...name === undefined ? {} : { name }
  };
}
function readClaimedCredit(data) {
  if (data === null || typeof data !== "object")
    return;
  const record = data;
  const cents = readNumber3(record, "amount_credit_cents");
  if (cents === undefined || cents <= 0)
    return;
  return cents / 100;
}
async function claimBaizhiDailyCheckin(credential, product = BAIZHI, deps = {}) {
  const cookie = cookieOf2(credential);
  if (cookie === undefined) {
    return {
      kind: "failed",
      code: -1,
      message: "未配置会话（session_cookie）—— 签到接口只认网页登录态，" + "请用「浏览器登录」添加账号；已建的账号可点卡片上的「登录」补填 session cookie"
    };
  }
  try {
    const before = await fetchBaizhiWallet(credential, product, deps);
    if (before.ok && before.wallet.dailyClaimed) {
      return { kind: "already-claimed", message: "今天已经领取过每日积分" };
    }
    if (!before.ok)
      deps.warn?.(`百智云签到预检失败（继续尝试领取）：${before.error}`);
    const challengeResult = await platformRequest2(product.captchaChallengePath, cookie, product, deps, { method: "POST", body: "{}" });
    if (!challengeResult.ok) {
      return { kind: "failed", code: challengeResult.status, message: `获取签到验证题失败：${challengeResult.error}` };
    }
    const challenge = readCapChallenge(unwrapEnvelope2(challengeResult.data));
    if ("error" in challenge) {
      return { kind: "failed", code: -1, message: challenge.error };
    }
    const solutions = await solveChallengeYielding(challenge.token, challenge.challenge);
    const redeemResult = await platformRequest2(product.captchaRedeemPath, cookie, product, deps, { method: "POST", body: JSON.stringify({ token: challenge.token, solutions }) });
    if (!redeemResult.ok) {
      return { kind: "failed", code: redeemResult.status, message: `提交签到验证答案失败：${redeemResult.error}` };
    }
    const captchaToken = readCapToken(unwrapEnvelope2(redeemResult.data));
    if (captchaToken === undefined) {
      return {
        kind: "failed",
        code: -1,
        message: "签到验证没有通过（redeem 响应里没有 token）—— 可能是验证题已过期，请重试一次"
      };
    }
    const claimResult = await platformRequest2(product.dailyTemporaryCreditPath, cookie, product, deps, { method: "POST", body: JSON.stringify({ captcha_token: captchaToken }) });
    if (!claimResult.ok) {
      return { kind: "failed", code: claimResult.status, message: `领取每日积分失败：${claimResult.error}` };
    }
    const claimData = unwrapEnvelope2(claimResult.data);
    const record = claimData !== null && typeof claimData === "object" ? claimData : undefined;
    const claimed = readBool(record, "claimed");
    if (claimed === false) {
      const after = await fetchBaizhiWallet(credential, product, deps);
      if (after.ok && after.wallet.dailyClaimed) {
        return { kind: "already-claimed", message: "今天已经领取过每日积分" };
      }
      const reason = publicClaimReason(claimResult.data);
      const reasonText = reason === undefined ? "原因未知" : reason;
      const hint = claimConsoleHint(product);
      if (!after.ok) {
        return {
          kind: "failed",
          code: -1,
          message: `领取结果无法确认（复核钱包失败：${after.error}）—— 上游回执：${reasonText}；${hint}`
        };
      }
      return {
        kind: "failed",
        code: -1,
        message: `领取接口返回 claimed=false，但钱包仍显示未领取 —— 上游未发放（${reasonText}）；${hint}`
      };
    }
    if (claimed === undefined) {
      return { kind: "failed", code: -1, message: "每日积分领取响应里没有 claimed 字段（上游形态可能已变）" };
    }
    const credit = readClaimedCredit(claimData);
    if (credit !== undefined) {
      return { kind: "claimed", credit, unit: "credit", streakDays: 0, isStreakDay: false };
    }
    return {
      kind: "claimed",
      credit: 0,
      streakDays: 0,
      isStreakDay: false,
      delayedMessage: "领取成功（上游不返回积分数量，请查看刷新后的余额）"
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { kind: "failed", code: -1, message: `签到失败：${reason}` };
  }
}
export {
  BAIZHI,
  BAIZHI_DAILY_CREDIT_TOTAL,
  BAIZHI_FALLBACK_MODELS,
  BAIZHI_MAX_CONTEXT,
  BAIZHI_MAX_OUTPUT_TOKENS,
  BAIZHI_QWEN_FLASH_MAX_OUTPUT_TOKENS,
  BAIZHI_QWEN_MAX_OUTPUT_TOKENS,
  BAIZHI_SESSION_COOKIE_NAME,
  BAIZHI_SL_SESSION_COOKIE_NAME,
  MONKEYCODE,
  MONKEYCODE_GATEWAY_MODELS,
  MONKEYCODE_INTL,
  MONKEYCODE_MAX_CONTEXT,
  MONKEYCODE_MAX_OUTPUT_TOKENS,
  MONKEYCODE_PLAN_DAILY_LIMIT,
  MONKEYCODE_PRODUCTS,
  baizhiCapabilityOf,
  baizhiFallbackModels,
  baizhiMaxOutputTokensFor,
  buildBaizhiBalance,
  buildMonkeycodeBalance,
  claimBaizhiDailyCheckin,
  claimMonkeycodeDailyCheckin,
  exchangeBaizhiSessionForKey,
  exchangeMonkeycodeSessionForKey,
  fetchBaizhiBalanceDetailed,
  fetchBaizhiProfile,
  fetchBaizhiUsage,
  fetchBaizhiWallet,
  fetchMonkeycodeBalanceDetailed,
  fetchMonkeycodeCheckinStatus,
  fetchMonkeycodePlan,
  fetchMonkeycodeProfile,
  fetchMonkeycodeWallet,
  findBaizhiFallback,
  isKnownBaizhiModel,
  isMonkeycodeSessionExpiredError,
  monkeycodeFallbackModels,
  monkeycodeInviteLink,
  normalizeBaizhiCookie,
  prng,
  publicClaimReason,
  redactBaizhiText,
  solveChallenge,
  solveChallengeYielding
};
