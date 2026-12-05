var __esm = (fn, res, err) => () => {
  if (fn)
    try {
      res = fn(fn = 0);
    } catch (e) {
      err = [e];
    }
  if (err)
    throw err[0];
  return res;
};

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/doubao.js
var init_doubao = () => {};

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-adapter.js
import { LlmAdapter as LlmAdapter2, LlmError as LlmError5 } from "@deepseek-ai/dsh-llm";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/account-pool.js
import { credentialRef as credentialRef3 } from "@deepseek-ai/dsh-credentials";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/backup.js
import { credentialRef } from "@deepseek-ai/dsh-credentials";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/jet-hub-store.js
import { homedir as homedir2 } from "node:os";
import { join as join2 } from "node:path";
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

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/retry-after.js
function parseRetryAfterMs(raw, nowMs = Date.now()) {
  if (raw === undefined || raw === null || raw === "")
    return;
  const seconds = Number(raw);
  if (Number.isFinite(seconds))
    return seconds >= 0 ? Math.ceil(seconds * 1000) : undefined;
  const at = Date.parse(raw);
  return Number.isFinite(at) ? Math.max(0, at - nowMs) : undefined;
}
function retryAfterMsFromResponse(headers, nowMs = Date.now()) {
  if (headers === null || headers === undefined)
    return;
  return parseRetryAfterMs(headers.get("retry-after"), nowMs);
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

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/settings-compat.js
function readService(ctx, key) {
  const get = ctx?.get;
  if (typeof get !== "function")
    return;
  return get.call(ctx, key);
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
function resolveJetHubHome(ctx) {
  const override = process.env.DSH_JET_HUB_STATE_DIR;
  if (override !== undefined && override.trim().length > 0)
    return override.trim();
  const profileHome = readService(ctx, "profileContext")?.home;
  if (typeof profileHome === "string" && profileHome.length > 0)
    return profileHome;
  const envHome = process.env.DSH_HOME;
  if (envHome !== undefined && envHome.trim().length > 0)
    return envHome.trim();
  return join2(homedir2(), ".dsh");
}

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
function nextUtc8DayStartMs(nowMs = Date.now()) {
  const shifted = nowMs + QODER_BILLING_UTC_OFFSET_MS;
  const msIntoDay = (shifted % 86400000 + 86400000) % 86400000;
  return nowMs + (86400000 - msIntoDay);
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/token-ledger.js
import { AsyncLocalStorage } from "node:async_hooks";
var TOKEN_LEDGER_ENTRY_LIMIT = 500;
var MIN_DECODE_MS_FOR_TPS = 100;
var CLOSE_STREAM_TIMEOUT_MS = 2000;
var TPS_HISTOGRAM_BINS = 192;
var TPS_HISTOGRAM_MIN = 0.1;
var TPS_HISTOGRAM_STEPS_PER_OCTAVE = 8;
function tpsBin(value) {
  return Math.min(TPS_HISTOGRAM_BINS - 1, Math.max(0, Math.floor(Math.log2(Math.max(value, TPS_HISTOGRAM_MIN) / TPS_HISTOGRAM_MIN) * TPS_HISTOGRAM_STEPS_PER_OCTAVE)));
}
function addTpsSample(histogram, value) {
  const key = String(tpsBin(value));
  histogram[key] = (histogram[key] ?? 0) + 1;
}
var ledger = [];
var aggregateTree = newAggregateTree();
var aggregateTotals = emptyTotals();
function newAggregateTree() {
  return new Map;
}
var reportedAccounts = new Map;
var requestAccount = new AsyncLocalStorage;
function createTokenLedgerAccountContext() {
  return { accountId: "" };
}
function runWithTokenLedgerAccountContext(context, action) {
  return requestAccount.run(context, action);
}
function reportLedgerAccount(provider, accountId) {
  try {
    if (typeof provider !== "string" || provider.length === 0)
      return;
    if (typeof accountId !== "string" || accountId.length === 0)
      return;
    const scoped = requestAccount.getStore();
    if (scoped !== undefined) {
      scoped.accountId = accountId.slice(0, 64);
      return;
    }
    reportedAccounts.set(provider.slice(0, 64), accountId.slice(0, 64));
  } catch {}
}
async function* withTokenLedgerAccountContext(iterable, context) {
  const iterator = iterable[Symbol.asyncIterator]();
  let completed = false;
  try {
    while (true) {
      const result = await requestAccount.run(context, () => iterator.next());
      if (result.done) {
        completed = true;
        return;
      }
      yield result.value;
    }
  } finally {
    if (!completed) {
      let timer;
      try {
        await Promise.race([
          Promise.resolve(requestAccount.run(context, () => iterator.return?.())),
          new Promise((resolve) => {
            timer = setTimeout(resolve, CLOSE_STREAM_TIMEOUT_MS);
            timer.unref?.();
          })
        ]);
      } catch {} finally {
        if (timer !== undefined)
          clearTimeout(timer);
      }
    }
  }
}
var backend;
function clampCount(value) {
  const n = Number(value);
  if (!Number.isFinite(n))
    return 0;
  return Math.max(0, Math.trunc(n));
}
function readOptionalCount(value) {
  if (value === undefined || value === null)
    return;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : undefined;
}
function recordTokenUsage(entry) {
  try {
    const usageReported = entry.usageReported === true;
    const cacheRead = readOptionalCount(entry.cacheReadTokens);
    const cacheWrite = clampCount(entry.cacheWriteTokens);
    const reasoning = clampCount(entry.reasoningTokens);
    const accountId = typeof entry.accountId === "string" ? entry.accountId.slice(0, 64) : "";
    const ttft = clampCount(entry.ttftMs);
    const duration = clampCount(entry.durationMs);
    const outputTokens = clampCount(entry.outputTokens);
    const decodeMs = duration - ttft;
    const rawTps = ttft > 0 && decodeMs >= MIN_DECODE_MS_FOR_TPS && usageReported ? outputTokens / (decodeMs / 1000) : undefined;
    const tps = rawTps !== undefined && Number.isFinite(rawTps) ? Math.round(rawTps * 10) / 10 : undefined;
    const record = Object.freeze({
      ts: Date.now(),
      channel: entry.channel === "gateway" ? "gateway" : "direct",
      provider: String(entry.provider ?? "").slice(0, 64),
      model: String(entry.model ?? "").slice(0, 160),
      ...accountId.length > 0 ? { accountId } : {},
      usageReported,
      inputTokens: clampCount(entry.inputTokens),
      outputTokens,
      ...cacheRead !== undefined ? { cacheReadTokens: cacheRead } : {},
      ...cacheWrite > 0 ? { cacheWriteTokens: cacheWrite } : {},
      ...reasoning > 0 ? { reasoningTokens: reasoning } : {},
      ...ttft > 0 ? { ttftMs: ttft } : {},
      ...tps !== undefined ? { tps } : {},
      durationMs: duration,
      ...typeof entry.error === "string" && entry.error.length > 0 ? { error: entry.error.slice(0, 200) } : {}
    });
    ledger.unshift(record);
    accumulateRecord(record);
    if (ledger.length > TOKEN_LEDGER_ENTRY_LIMIT)
      ledger.length = TOKEN_LEDGER_ENTRY_LIMIT;
    try {
      backend?.append(record);
    } catch {}
  } catch {}
}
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
function accumulate(totals, entry) {
  totals.requests += 1;
  if (entry.usageReported)
    totals.reportedRequests += 1;
  if (entry.error !== undefined)
    totals.errors += 1;
  if (entry.ttftMs !== undefined && entry.ttftMs > 0) {
    totals.ttftSumMs += entry.ttftMs;
    totals.ttftCount += 1;
  }
  if (entry.tps !== undefined && entry.tps > 0) {
    totals.tpsSum += entry.tps;
    totals.tpsCount += 1;
    addTpsSample(totals.tpsHistogram, entry.tps);
  }
  if (!entry.usageReported)
    return;
  totals.inputTokens += entry.inputTokens;
  totals.outputTokens += entry.outputTokens;
  totals.cacheReadTokens += entry.cacheReadTokens ?? 0;
  totals.cacheWriteTokens += entry.cacheWriteTokens ?? 0;
  totals.reasoningTokens += entry.reasoningTokens ?? 0;
}
function accumulateRecord(entry) {
  accumulate(aggregateTotals, entry);
  let providers = aggregateTree.get(entry.channel);
  if (providers === undefined) {
    providers = new Map;
    aggregateTree.set(entry.channel, providers);
  }
  let accounts = providers.get(entry.provider);
  if (accounts === undefined) {
    accounts = new Map;
    providers.set(entry.provider, accounts);
  }
  const accountKey = entry.accountId !== undefined && entry.accountId.length > 0 ? entry.accountId : "-";
  let models = accounts.get(accountKey);
  if (models === undefined) {
    models = new Map;
    accounts.set(accountKey, models);
  }
  let row = models.get(entry.model);
  if (row === undefined) {
    row = emptyTotals();
    models.set(entry.model, row);
  }
  accumulate(row, entry);
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/account-pool.js
var EMPTY_MODEL_SET = new Set;
function asProxyText(value) {
  return typeof value === "string" ? value : "";
}
async function providerCatalogVisible(accountPool, provider) {
  if (!resolveHideWithoutAccountFlag(process.env.DSH_HIDE_MODELS_WITHOUT_ACCOUNT))
    return true;
  if (accountPool === undefined)
    return true;
  const strict = accountPool.hasEnabledLoggedInAccount;
  if (typeof strict !== "function") {
    if (typeof accountPool.hasLoggedInAccount !== "function")
      return true;
    try {
      return await accountPool.hasLoggedInAccount(provider);
    } catch {
      return true;
    }
  }
  try {
    return await strict.call(accountPool, provider);
  } catch {
    return true;
  }
}
function resolveHideWithoutAccountFlag(raw) {
  if (raw === undefined)
    return true;
  const value = raw.trim().toLowerCase();
  return !(value === "0" || value === "false" || value === "no" || value === "off");
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/model-catalog-cache.js
import { mkdirSync, readFileSync as readFileSync2, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir as homedir3 } from "node:os";
import { join as join3 } from "node:path";
var CACHE_VERSION = 1;
var cacheEnabled = true;
function modelCatalogCacheDir() {
  const home = process.env.DSH_HOME?.trim() || join3(homedir3(), ".dsh");
  return join3(home, "jet-hub", "cache", "model-catalog");
}
function modelCatalogCacheFile(provider) {
  const safe = provider.replace(/[^A-Za-z0-9_-]/g, "_");
  return join3(modelCatalogCacheDir(), `${safe}.json`);
}
function readCatalogCache(provider) {
  if (!cacheEnabled)
    return;
  let raw;
  try {
    raw = readFileSync2(modelCatalogCacheFile(provider), "utf8");
  } catch {
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed.version !== CACHE_VERSION)
      return;
    if (parsed.provider !== provider)
      return;
    if (!Array.isArray(parsed.entries))
      return;
    const entries = parsed.entries.filter((entry) => typeof entry === "object" && entry !== null && typeof entry.id === "string" && entry.id.length > 0 && typeof entry.name === "string");
    return entries.length > 0 ? entries : undefined;
  } catch {
    return;
  }
}
function writeCatalogCache(provider, entries, complete, now = Date.now()) {
  if (entries.length === 0)
    return false;
  if (!cacheEnabled)
    return false;
  try {
    mkdirSync(modelCatalogCacheDir(), { recursive: true });
    const path = modelCatalogCacheFile(provider);
    const payload = {
      version: CACHE_VERSION,
      at: now,
      provider,
      entries,
      complete: true
    };
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, JSON.stringify(payload), "utf8");
    renameSync(tmp, path);
    return true;
  } catch {
    return false;
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/model-catalog.js
var CATALOG_REFRESH_INTERVAL_MS = 1200000;
function isCatalogFresh(at, now, ttlMs = CATALOG_REFRESH_INTERVAL_MS, invalidatedAt) {
  if (at === undefined || at === 0)
    return false;
  if (invalidatedAt !== undefined && invalidatedAt > 0 && at <= invalidatedAt)
    return false;
  const age = now - at;
  return age < ttlMs;
}
var catalogInvalidations = new Map;
function catalogInvalidatedAt(provider) {
  return catalogInvalidations.get(provider) ?? 0;
}
function isCatalogFreshFor(provider, at, now, ttlMs = CATALOG_REFRESH_INTERVAL_MS) {
  return isCatalogFresh(at, now, ttlMs, catalogInvalidatedAt(provider));
}
function createModelCatalog(deps, config) {
  const providerId = config.product.id;
  const diskCached = config.diskCache === false ? undefined : readCatalogCache(providerId);
  let freshFromRemote;
  function rememberCatalogForDisk(entries) {
    freshFromRemote = entries;
    if (config.diskCache !== false)
      writeCatalogCache(providerId, entries, true);
  }
  const loadCatalogFromAdapter = config.loadCatalog;
  let backgroundStarted = false;
  const loadCatalog = async () => {
    if (freshFromRemote !== undefined)
      return loadCatalogFromAdapter();
    if (diskCached !== undefined) {
      if (!backgroundStarted) {
        backgroundStarted = true;
        Promise.resolve().then(() => loadCatalogFromAdapter()).then(() => {}).catch(() => {});
      }
      return diskCached;
    }
    const entries = await loadCatalogFromAdapter();
    freshFromRemote = entries;
    return entries;
  };
  const effectiveConfig = { ...config, loadCatalog };
  return createModelCatalogInner(deps, effectiveConfig, rememberCatalogForDisk);
}
function createModelCatalogInner(deps, config, rememberCatalogForDisk) {
  const providerId = config.product.id;
  let cached;
  function toModelInfo(entry) {
    const info = { provider: providerId, id: entry.id, name: entry.name };
    if (entry.inputModalities !== undefined)
      info.inputModalities = entry.inputModalities;
    if (entry.description !== undefined)
      info.description = entry.description;
    if (entry.contextWindow !== undefined)
      info.contextWindow = entry.contextWindow;
    if (entry.badge !== undefined)
      info.badge = entry.badge;
    return info;
  }
  return {
    rememberForDisk: rememberCatalogForDisk,
    async listModels(provider) {
      if (!await providerCatalogVisible(deps.accountPool, providerId))
        return [];
      const closedWholeProvider = deps.accountPool?.providerClosedFor?.(providerId) === true;
      const all = await config.loadCatalog();
      cached = all;
      if (closedWholeProvider)
        return [];
      const disabled = deps.accountPool?.disabledModelsFor(providerId);
      const listed = disabled === undefined || disabled.size === 0 ? all : all.filter((entry) => !disabled.has(entry.id));
      return listed.map(toModelInfo);
    },
    ...config.refresh === undefined ? {} : {
      async refresh() {
        await config.refresh();
        try {
          cached = await config.loadCatalog();
        } catch {}
      }
    },
    async resolveModel(provider, model, _signal) {
      const all = await config.loadCatalog();
      cached = all;
      const entry = all.find((item) => item.id === model);
      const resolved = {
        provider,
        id: model,
        name: entry?.bareName ?? entry?.name ?? model
      };
      if (entry !== undefined) {
        if (entry.inputModalities !== undefined) {
          resolved.inputModalities = entry.inputModalities;
        }
        if (entry.description !== undefined)
          resolved.description = entry.description;
      } else {
        const unknownModalities = config.unknownModelInputModalities?.(model);
        if (unknownModalities !== undefined)
          resolved.inputModalities = unknownModalities;
      }
      const knownContextWindow = entry?.contextWindow;
      if (knownContextWindow !== undefined && knownContextWindow > 0) {
        resolved.context = { contextWindow: knownContextWindow };
      } else if (entry === undefined) {
        const fallbackContextWindow = config.unknownModelContextWindow?.(model);
        if (fallbackContextWindow !== undefined && Number.isInteger(fallbackContextWindow) && fallbackContextWindow > 0) {
          resolved.context = { contextWindow: fallbackContextWindow };
        }
      }
      const maxTokens = entry?.maxTokens;
      if (maxTokens !== undefined && Number.isSafeInteger(maxTokens) && maxTokens > 0) {
        resolved.defaultMaxTokens = maxTokens;
      }
      const reasoning = entry !== undefined ? entry.reasoning : config.unknownModelReasoning?.();
      if (reasoning !== undefined && reasoning.efforts.length > 0) {
        const defaultEffort = reasoning.defaultEffort;
        const legal = defaultEffort === undefined || reasoning.efforts.some((effort) => effort.id === defaultEffort);
        if (legal)
          resolved.reasoning = reasoning;
      }
      return resolved;
    },
    listAllModels() {
      const source = cached ?? config.syncCatalog();
      return source.map((entry) => ({
        id: entry.id,
        name: entry.name,
        ...entry.isFree === undefined ? {} : { isFree: entry.isFree }
      }));
    }
  };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/remote-catalog-gate.js
var REMOTE_CATALOG_COOLDOWN_MS = 30000;
function normalizeLoadResult(result) {
  if (typeof result === "boolean")
    return { got: result, complete: result };
  return { got: result.got, complete: result.complete ?? result.got };
}

class RemoteCatalogGate {
  inFlight;
  retryAt;
  cooldownMs;
  now;
  lastAttemptAt;
  onLoaded;
  constructor(options = {}) {
    this.cooldownMs = options.cooldownMs ?? REMOTE_CATALOG_COOLDOWN_MS;
    this.now = options.now ?? Date.now;
    this.onLoaded = options.onLoaded;
  }
  sinceLastAttemptMs() {
    if (this.lastAttemptAt === undefined)
      return;
    return Math.max(0, this.now() - this.lastAttemptAt);
  }
  cooling() {
    if (this.retryAt === undefined)
      return false;
    const now = this.now();
    return now < this.retryAt && this.retryAt - now <= this.cooldownMs;
  }
  async run(run) {
    if (this.inFlight !== undefined) {
      await this.inFlight;
      return;
    }
    if (this.cooling())
      return;
    const task = (async () => {
      try {
        return normalizeLoadResult(await run());
      } catch {
        return { got: false, complete: false };
      }
    })();
    this.inFlight = task;
    this.lastAttemptAt = this.now();
    try {
      const { got, complete } = await task;
      this.retryAt = complete ? undefined : this.now() + this.cooldownMs;
      if (got) {
        try {
          this.onLoaded?.();
        } catch {}
      }
    } finally {
      if (this.inFlight === task)
        this.inFlight = undefined;
    }
  }
  reset() {
    this.retryAt = undefined;
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/catalog-broadcast.js
var pending = new WeakSet;
var CATALOG_BROADCAST_COALESCE_MS = 800;
var timers = new WeakMap;
function broadcastCatalogChanged(ctx) {
  if (pending.has(ctx))
    return;
  pending.add(ctx);
  const timer = setTimeout(() => {
    timers.delete(ctx);
    try {
      ctx.emit("llm/adapters-updated");
    } catch (error) {
      ctx.logger?.warn?.(`[jet-hub] 广播模型目录变更事件失败：${String(error)}`);
    } finally {
      pending.delete(ctx);
    }
  }, CATALOG_BROADCAST_COALESCE_MS);
  timer.unref?.();
  timers.set(ctx, timer);
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/openai-compat.js
import { LlmError as LlmError3, ToolCallId } from "@deepseek-ai/dsh-llm";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/sse.js
import { EMPTY_RESPONSE_CODE, LlmError as LlmError2 } from "@deepseek-ai/dsh-llm";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/message-shape.js
function isWrappedToolResult(block) {
  return typeof block === "object" && block !== null && block.type === "tool-result";
}
function isToolRoleMessage(message) {
  return message.role === "tool";
}
function detectMessageShape(messages) {
  let sawLegacy = false;
  for (const message of messages) {
    if (isToolRoleMessage(message))
      return "tool-role";
    const content = message.content;
    if (Array.isArray(content) && content.some(isWrappedToolResult))
      sawLegacy = true;
  }
  return sawLegacy ? "legacy" : "none";
}
function normalizeHarnessMessages(messages) {
  const shape = detectMessageShape(messages);
  const hasDeveloper = messages.some((message) => message.role === "developer");
  if (shape !== "tool-role" && !hasDeveloper) {
    return messages;
  }
  const normalized = [];
  for (const message of messages) {
    if (message.role === "developer")
      continue;
    if (!isToolRoleMessage(message)) {
      normalized.push(message);
      continue;
    }
    const source = message["source"];
    const sourceCallId = typeof source === "object" && source !== null ? source.callId : undefined;
    const toolCallId = message.toolCallId ?? sourceCallId;
    const block = {
      type: "tool-result",
      toolCallId,
      content: message.content
    };
    if (message.isError !== undefined)
      block.isError = message.isError;
    normalized.push({ role: "user", content: [block] });
  }
  return normalized;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/sse.js
function hasUsableToolName(name) {
  return typeof name === "string" && name.trim().length > 0;
}
function resolveToolPairing(messages) {
  const normalized = normalizeHarnessMessages(messages);
  const allResultIds = new Set;
  for (const message of normalized) {
    const content = Array.isArray(message.content) ? message.content : [];
    for (const block of content) {
      if (typeof block === "object" && block !== null && block.type === "tool-result") {
        allResultIds.add(String(block.toolCallId));
      }
    }
  }
  const keepCallIds = new Set;
  for (const message of normalized) {
    if (message.role !== "assistant")
      continue;
    const content = Array.isArray(message.content) ? message.content : [];
    const calls = content.filter((block) => typeof block === "object" && block !== null && block.type === "tool-call");
    if (calls.length === 0)
      continue;
    const usable = calls.filter((block) => hasUsableToolName(block.name));
    if (usable.length === 0)
      continue;
    if (usable.every((block) => allResultIds.has(String(block.id)))) {
      for (const block of usable)
        keepCallIds.add(String(block.id));
    }
  }
  const keepResultIds = new Set;
  for (const id of keepCallIds) {
    if (allResultIds.has(id))
      keepResultIds.add(id);
  }
  return { keepCallIds, keepResultIds };
}
function fixDsmlMarkers(text) {
  const AFTER = "(?=｜|\\s|>|\\/|$|[tcip])";
  return text.replace(new RegExp(`(<\\/?)｜{2,}DSML${AFTER}`, "g"), "$1｜DSML").replace(new RegExp(`DSML｜{2,}${AFTER}`, "g"), "DSML｜");
}
function createDsmlMarkerNormalizer() {
  let pending = "";
  const PREFIX_PATTERNS = ["<｜｜DSML", "</｜｜DSML", "DSML｜｜"];
  const MAX_PENDING = 9;
  function holdBackLen(s) {
    const max = Math.min(s.length, MAX_PENDING);
    for (let len = max;len >= 1; len--) {
      const tail = s.slice(-len);
      if (PREFIX_PATTERNS.some((p) => p.startsWith(tail)))
        return len;
    }
    return 0;
  }
  return {
    push(text) {
      pending += text;
      const fixed = fixDsmlMarkers(pending);
      const hold = holdBackLen(fixed);
      const out = hold > 0 ? fixed.slice(0, fixed.length - hold) : fixed;
      pending = hold > 0 ? fixed.slice(fixed.length - hold) : "";
      return out;
    },
    flush() {
      const out = fixDsmlMarkers(pending);
      pending = "";
      return out;
    }
  };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/cache-token-count.js
function readCacheTokenCount(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : undefined;
}
// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/openai-compat.js
function collectImages(content, refs) {
  for (const raw of content) {
    if (typeof raw !== "object" || raw === null)
      continue;
    const block = raw;
    if (block.type === "image" && typeof block.attachment?.attachmentId === "string") {
      refs.set(block.attachment.attachmentId, block.attachment);
      continue;
    }
    if (block.type === "tool-result" && Array.isArray(block.content))
      collectImages(block.content, refs);
  }
}
function httpErrorCode(status) {
  if (status === 401 || status === 403)
    return "AUTH";
  if (status === 429)
    return "RATE_LIMIT";
  if (status === 400)
    return "INVALID_REQUEST";
  if (status >= 500)
    return "SERVER";
  return `HTTP_${status}`;
}
function isTransportError(error) {
  if (!(error instanceof Error))
    return false;
  const message = error.message.toLowerCase();
  if (message.includes("terminated"))
    return true;
  if (error.name.startsWith("UND_ERR_"))
    return true;
  if (message.includes("fetch failed"))
    return true;
  if (message.includes("econnreset") || message.includes("epipe") || message.includes("socket hang up"))
    return true;
  return false;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/aggregate-adapter.js
import { LlmAdapter, LlmError as LlmError4, ProviderRequestId, ReasoningEffortId, contentHasImage } from "@deepseek-ai/dsh-llm";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/canonical-models.js
var EXCLUDED_ALIASES = new Set([
  "default-model",
  "fast-model",
  "balanced-model",
  "primary-model",
  "deep-model",
  "auto"
]);
var PRIMARY_CHANNEL = Object.freeze({
  qoder: "name",
  qodercn: "name",
  accio: "name",
  marvis: "name"
});
function channelOf(provider) {
  return PRIMARY_CHANNEL[provider] ?? "id";
}
function normalizeModelKey(raw) {
  let s = raw.trim().toLowerCase();
  const slash = s.lastIndexOf("/");
  if (slash >= 0)
    s = s.slice(slash + 1);
  s = s.replace(/:free$/, "");
  s = s.replace(/^sn-/, "");
  s = s.replace(/\./g, "-");
  s = s.replace(/\s+/g, "-");
  return s;
}
function normalizeNameKey(name) {
  const stripped = name.replace(/\s*·.*$/, "").replace(/免费/g, "").trim();
  return normalizeModelKey(stripped);
}
var MAGICREW_CANONICAL_OVERRIDES = Object.freeze({
  "qwen-3.8-flash": "qwen3-8-flash"
});
var AUTOCLAW_CANONICAL_OVERRIDES = Object.freeze({
  "zai_glm-5.3-flash": "glm-5-3-flash",
  "zaicoding_glm-5.3": "glm-5-3"
});
var TODAY_CANONICAL_OVERRIDES = Object.freeze({
  "minimax-m31-flash": "minimax-m3-1-flash"
});
var DOUBAO_CANONICAL_OVERRIDES = Object.freeze({
  "0": "doubao-fast",
  "3": "doubao-expert",
  "9": "doubao-auto",
  "seed-lite-7b": "doubao-2-1-lite",
  "5": "doubao-2-1-pro",
  "person-deepseek-v4-1-flash-261017": "deepseek-v4-1-flash",
  "person-deepseek-v4-pro-ga-260813": "deepseek-v4-pro",
  "person-glm-5-3-261111": "glm-5-3",
  "person-glm-5-3-flash-261111": "glm-5-3-flash",
  "person-glm-5-4": "glm-5-4",
  "person-qwen3-8-max": "qwen3-8-max",
  "person-qwen3-8-flash": "qwen3-8-flash",
  "person-qwen4-max": "qwen4-max",
  "person-kimi-k3-261111": "kimi-k3",
  "person-kimi-k3-1-pro-261111": "kimi-k3-1-pro",
  "person-kimi-k3-1-pro-highspeed-261111": "kimi-k3-1-pro-highspeed",
  "person-mimo-v2-6-pro": "mimo-v2-6-pro",
  "person-mimo-v2-6-flash": "mimo-v2-6-flash"
});
var CANONICAL_OVERRIDES = Object.freeze({
  lobsterai: Object.freeze({
    "deepseek-flash": "deepseek-v4-1-flash"
  }),
  accio: Object.freeze({
    "qwen-3-8-flash": "qwen3-8-flash"
  }),
  magicrew: MAGICREW_CANONICAL_OVERRIDES,
  magicrewintl: MAGICREW_CANONICAL_OVERRIDES,
  autoclaw: AUTOCLAW_CANONICAL_OVERRIDES,
  autoclawintl: AUTOCLAW_CANONICAL_OVERRIDES,
  codearts: Object.freeze({
    "deepseek-v4.1-flash-1017": "deepseek-v4-1-flash"
  }),
  modelscope: Object.freeze({
    "deepseek-ai/DeepSeek-V4.1-Flash-1017": "deepseek-v4-1-flash",
    "deepseek-ai/DeepSeek-V4-Pro-0813": "deepseek-v4-pro"
  }),
  today: TODAY_CANONICAL_OVERRIDES,
  todayintl: TODAY_CANONICAL_OVERRIDES,
  doubao: DOUBAO_CANONICAL_OVERRIDES
});
function canonicalKeyFor(provider, realId, realName) {
  const idKey = normalizeModelKey(realId);
  if (EXCLUDED_ALIASES.has(realId) || EXCLUDED_ALIASES.has(idKey))
    return;
  const providerPatch = Object.hasOwn(CANONICAL_OVERRIDES, provider) ? CANONICAL_OVERRIDES[provider] : undefined;
  const patched = providerPatch === undefined ? undefined : Object.hasOwn(providerPatch, realId) ? providerPatch[realId] : Object.entries(providerPatch).find(([patchId]) => normalizeModelKey(patchId) === idKey)?.[1];
  if (patched !== undefined) {
    return EXCLUDED_ALIASES.has(patched) ? undefined : { key: patched, via: "patch" };
  }
  const nameKey = normalizeNameKey(realName);
  const chosen = channelOf(provider) === "name" && nameKey.length > 0 && nameKey !== idKey ? { key: nameKey, via: "name" } : { key: idKey, via: "id" };
  if (EXCLUDED_ALIASES.has(chosen.key))
    return;
  return chosen;
}
var CANONICAL_NAMES = Object.freeze({
  "deepseek-v4-1-flash": "DeepSeek V4.1 Flash",
  "deepseek-v4-flash": "DeepSeek V4 Flash",
  "deepseek-v4-flash-0731": "DeepSeek V4 Flash 0731",
  "deepseek-v4-pro": "DeepSeek V4 Pro",
  "deepseek-flash": "DeepSeek Flash",
  "glm-5-3": "GLM-5.3",
  "glm-5-3-flash": "GLM-5.3-Flash",
  zai_auto: "Auto (AutoClaw)",
  "zai_auto-fast": "Auto-Fast (AutoClaw)",
  "glm-5-2": "GLM-5.2",
  "glm-5-1": "GLM-5.1",
  "glm-5": "GLM-5",
  "glm-5v-turbo": "GLM-5V-Turbo",
  "kimi-k3": "Kimi-K3",
  "kimi-k3-1": "Kimi-K3-1",
  "kimi-k2-8-preview": "Kimi-K2.8-Preview",
  "kimi-k2-7": "Kimi-K2.7",
  "kimi-k2-7-code": "Kimi-K2.7-Code",
  "kimi-k2-7-code-highspeed": "Kimi-K2.7-Code-Highspeed",
  "kimi-k2-6": "Kimi-K2.6",
  "kimi-k2-5": "Kimi-K2.5",
  "minimax-m3": "MiniMax-M3",
  "minimax-m2-7": "MiniMax-M2.7",
  "minimax-m2-7-highspeed": "MiniMax-M2.7-highspeed",
  "minimax-m3-1-flash": "MiniMax-M3.1-Flash",
  "minimax-m3-1-flash-preview": "MiniMax-M3.1-Flash-Preview",
  "qwen3-8-max": "Qwen3.8-Max",
  "qwen3-8-flash": "Qwen3.8-Flash",
  "qwen3-7-max": "Qwen3.7-Max",
  "qwen3-7-plus": "Qwen3.7-Plus",
  "qwen3-7-flash": "Qwen3.7-Flash",
  "qwen3-6-plus": "Qwen3.6-Plus",
  "qwen-3-8-max": "Qwen 3.8 Max",
  "qwen-3-7-plus": "Qwen 3.7 Plus",
  "qwen3-5-plus-2026-04-20": "Qwen3.5-Plus-2026-04-20",
  "gemini-3-8-flash": "Gemini 3.8 Flash",
  "gemini-3-5-flash": "Gemini 3.5 Flash",
  "hy4-preview": "Hy4 Preview",
  hy3: "Hy3",
  "hy3-x": "Hy3 X",
  "sensenova-6-8-flash": "SenseNova-6.8-Flash",
  "sensenova-6-8-flash-lite": "SenseNova-6.8-Flash-Lite",
  "doubao-seed-2-1-pro-260628": "Doubao Seed 2.1 Pro",
  "doubao-seed-2-1-turbo-260628": "Doubao Seed 2.1 Turbo",
  "doubao-seed-2-0-code-preview-260215": "Doubao Seed 2.0 Code Preview",
  "deepseek-v4-flash-official": "DeepSeek V4 Flash Official",
  "doubao-fast": "豆包 快速",
  "doubao-expert": "豆包 专家",
  "doubao-auto": "豆包 2.1 Auto",
  "doubao-2-1-lite": "豆包 2.1 Lite",
  "doubao-2-1-pro": "豆包 2.1 Pro",
  "glm-5-4": "GLM-5.4",
  "qwen4-max": "Qwen4-Max",
  "kimi-k3-1-pro": "Kimi-K3.1-Pro",
  "kimi-k3-1-pro-highspeed": "Kimi-K3.1-Pro-Highspeed",
  "mimo-v2-6-pro": "MiMo-V2.6-Pro",
  "mimo-v2-6-flash": "MiMo-V2.6-Flash"
});
function canonicalDisplayName(key) {
  return Object.hasOwn(CANONICAL_NAMES, key) ? CANONICAL_NAMES[key] : key;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/aggregate-core.js
var NEVER = Number.POSITIVE_INFINITY;
var UNUSABLE = -1;
function resolveCandidateGate(input) {
  if (input.rejected)
    return "rejected";
  if (input.allowed)
    return "allowed";
  return input.expiryWired ? "allowed" : "default-rejected";
}
function priceFactorFromName(name) {
  if (name.includes("免费"))
    return 0;
  const m = /·\s*[×x]?\s*(\d+(?:\.\d+)?)(?:\s*[→>]\s*[×x]?\s*(\d+(?:\.\d+)?))?\s*$/i.exec(name.trim());
  if (m === null)
    return Number.POSITIVE_INFINITY;
  const raw = m[2] ?? m[1];
  const value = Number(raw);
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
}
function rankCandidates(candidates, manualRankOf) {
  return candidates.filter((candidate) => candidate.expiry !== UNUSABLE).slice().sort((a, b) => {
    if (manualRankOf !== undefined) {
      const rankA = manualRankOf(a) ?? Number.POSITIVE_INFINITY;
      const rankB = manualRankOf(b) ?? Number.POSITIVE_INFINITY;
      if (rankA !== rankB)
        return rankA - rankB;
    }
    return a.expiry !== b.expiry ? a.expiry - b.expiry : a.price - b.price;
  });
}
var AUTO_PER_PROVIDER_FIRST_PASS = 2;
function pickDiversified(ranked, limit, perProvider = AUTO_PER_PROVIDER_FIRST_PASS) {
  const quota = Number.isFinite(perProvider) && perProvider > 0 ? Math.max(1, Math.min(Math.floor(perProvider), Math.max(1, limit - 1))) : perProvider;
  const picked = [];
  const deferred = [];
  const taken = new Map;
  for (const candidate of ranked) {
    if (picked.length >= limit)
      break;
    const count = taken.get(candidate.provider) ?? 0;
    if (count < quota) {
      taken.set(candidate.provider, count + 1);
      picked.push(candidate);
    } else {
      deferred.push(candidate);
    }
  }
  for (const candidate of deferred) {
    if (picked.length >= limit)
      break;
    picked.push(candidate);
  }
  return picked;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/aggregate-catalog.js
function buildVirtualModels(catalogs) {
  const byKey = new Map;
  for (const [provider, models] of Object.entries(catalogs)) {
    for (const model of models) {
      if (typeof model?.id !== "string" || model.id.trim().length === 0)
        continue;
      const realName = typeof model.name === "string" && model.name.length > 0 ? model.name : model.id;
      const mapped = canonicalKeyFor(provider, model.id, realName);
      if (mapped === undefined)
        continue;
      const entry = {
        provider,
        realId: model.id,
        realName,
        price: priceFactorFromName(realName),
        via: mapped.via
      };
      const list = byKey.get(mapped.key);
      if (list === undefined)
        byKey.set(mapped.key, [entry]);
      else
        list.push(entry);
    }
  }
  const models = [];
  for (const [key, candidates] of byKey.entries()) {
    candidates.sort((a, b) => a.provider !== b.provider ? a.provider.localeCompare(b.provider) : a.realId.localeCompare(b.realId));
    models.push({ key, name: canonicalDisplayName(key), candidates });
  }
  models.sort((a, b) => b.candidates.length !== a.candidates.length ? b.candidates.length - a.candidates.length : a.key.localeCompare(b.key));
  return models;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/aggregate-dispatch-context.js
import { AsyncLocalStorage as AsyncLocalStorage2 } from "node:async_hooks";
var storage = new AsyncLocalStorage2;
function bindAggregateDispatch(open) {
  return {
    [Symbol.asyncIterator]() {
      const iterator = storage.run(true, () => open()[Symbol.asyncIterator]());
      const bound = {
        next: (...args) => storage.run(true, () => iterator.next(...args))
      };
      if (iterator.return !== undefined) {
        bound.return = (value) => storage.run(true, () => iterator.return(value));
      }
      if (iterator.throw !== undefined) {
        bound.throw = (error) => storage.run(true, () => iterator.throw(error));
      }
      return bound;
    }
  };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/reasoning-ladder.js
var REASONING_EFFORT_RANK = Object.freeze({
  off: 0,
  none: 0,
  minimal: 1,
  light: 2,
  low: 3,
  medium: 4,
  high: 5,
  on: 5,
  extra_high: 6,
  xhigh: 7,
  max: 8,
  ultra: 9
});
var CANONICAL_REASONING_EFFORTS = Object.freeze([
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
  "ultra"
]);
function reasoningRankOf(effort) {
  return Object.prototype.hasOwnProperty.call(REASONING_EFFORT_RANK, effort) ? REASONING_EFFORT_RANK[effort] : undefined;
}
function translateReasoningEffort(requested, declared) {
  if (declared.includes(requested))
    return { kind: "exact", effort: requested };
  const rank = reasoningRankOf(requested);
  if (rank === undefined)
    return { kind: "unknown" };
  const wantOff = rank === 0;
  let best;
  for (const candidate of declared) {
    const candidateRank = reasoningRankOf(candidate);
    if (candidateRank === undefined)
      continue;
    if (candidateRank === 0 !== wantOff)
      continue;
    const distance = Math.abs(candidateRank - rank);
    if (best === undefined || distance < best.distance || distance === best.distance && candidateRank > best.rank) {
      best = { effort: candidate, distance, rank: candidateRank };
    }
  }
  if (best === undefined)
    return { kind: "unexpressible" };
  return { kind: "mapped", effort: best.effort, requested, rank };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/dead-model-store.js
import { existsSync as existsSync2, mkdirSync as mkdirSync2, readFileSync as readFileSync3, renameSync as renameSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join4 } from "node:path";
var DEAD_MODELS_FILE = "dead-models.json";
var SCHEMA = "dsh-codearts-auth/dead-models/v1";
var DEFAULT_TTL_DAYS = 30;
var GONE_PATTERNS = [
  /model\s+not\s+found/i,
  /(?:unknown|no\s+such|nonexistent)\s+model/i,
  /\bmodel[_\-]not[_\-]found\b(?=\s*(?:[.!;?)}\]'"]|$))/i,
  /\bhas\s+no\s+provider\s+supported\b/i
];
var GONE_TAIL = /(?:(?:does\s*not|doesn'?t)\s+(?:exist|found)|\bnot\s+(?:found|exist)|不存在|未找到|未上线|已下线|已下架)/;
var TOKEN = String.raw`[A-Za-z0-9][A-Za-z0-9._/-]{0,63}`;
function matchesGonePhrase(message) {
  for (const subject of message.matchAll(new RegExp(String.raw`(?:model|模型)["'\x60]?[\s,]*`, "gi"))) {
    const tail = message.slice((subject.index ?? 0) + subject[0].length);
    if (new RegExp(String.raw`^["'\x60]?[\s,]*${GONE_TAIL.source}`, "i").test(tail))
      return true;
  }
  for (const subject of message.matchAll(new RegExp(String.raw`(?:model|模型)[\s"'\x60]*(${TOKEN})`, "gi"))) {
    const tail = message.slice((subject.index ?? 0) + subject[0].length);
    if (new RegExp(String.raw`^["'\x60]?[\s,]*${GONE_TAIL.source}`, "i").test(tail))
      return true;
  }
  return false;
}
var NOT_GONE_PATTERNS = [
  /\brate\s*-?\s*limit\b/i,
  /\btoo\s+many\s+requests\b/i,
  /\bquota\b/i,
  /\binsufficient\b/i,
  /\bunauthor|\bforbidden\b|\binvalid\s+(?:token|api\s*key|credential)/i,
  /\b(?:token|session|credential|key|auth|lease)\s+(?:has\s+|hasn'?t\s+|is\s+|was\s+)?expired\b/i,
  /\bexpired\s+(?:token|session|credential|key|auth)\b/i,
  /限流|限速|额度|余额|积分|排队|繁忙|未登录|认证|鉴权|凭据/
];
var IGNORED_CODES = new Set([
  "AUTH",
  "QUOTA_EXCEEDED",
  "RATE_LIMIT",
  "MISSING_CREDENTIAL",
  "PERMISSION_DENIED"
]);
function isModelGoneError(error) {
  if (typeof error !== "object" || error === null)
    return false;
  const code = error.code;
  if (typeof code === "string" && IGNORED_CODES.has(code))
    return false;
  const message = error.message;
  if (typeof message !== "string" || message.length === 0)
    return false;
  if (NOT_GONE_PATTERNS.some((pattern) => pattern.test(message)))
    return false;
  if (GONE_PATTERNS.some((pattern) => pattern.test(message)))
    return true;
  return matchesGonePhrase(message);
}
function ttlMs() {
  const raw = process.env.DSH_DEAD_MODEL_TTL_DAYS;
  if (raw !== undefined && raw.trim().length > 0) {
    const days = Number(raw.trim());
    if (Number.isFinite(days) && days >= 0)
      return days * 24 * 60 * 60 * 1000;
  }
  return DEFAULT_TTL_DAYS * 24 * 60 * 60 * 1000;
}
function sanitize(parsed) {
  const out = {};
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    return out;
  const providers = parsed.providers;
  if (typeof providers !== "object" || providers === null || Array.isArray(providers))
    return out;
  for (const [provider, entries] of Object.entries(providers)) {
    if (typeof entries !== "object" || entries === null || Array.isArray(entries))
      continue;
    const keep = {};
    for (const [modelId, meta] of Object.entries(entries)) {
      if (typeof meta !== "object" || meta === null)
        continue;
      const at = meta.at;
      if (typeof at !== "string")
        continue;
      const reason = meta.reason;
      keep[modelId] = {
        at,
        ...typeof reason === "string" ? { reason } : {}
      };
    }
    if (Object.keys(keep).length > 0)
      out[provider] = keep;
  }
  return out;
}

class MemoryDeadModelStore {
  kind = "memory";
  records = {};
  load() {
    return this.records;
  }
  save(records) {
    this.records = records;
  }
}

class FileDeadModelStore {
  path;
  logger;
  kind = "file";
  constructor(path, logger) {
    this.path = path;
    this.logger = logger;
  }
  load() {
    try {
      if (!existsSync2(this.path))
        return {};
      return sanitize(JSON.parse(readFileSync3(this.path, "utf-8")));
    } catch (error) {
      this.logger?.warn(`[jet-hub] 读取 ${this.path} 失败，按无失效记录处理: ${String(error)}`);
      return {};
    }
  }
  save(records) {
    mkdirSync2(join4(this.path, ".."), { recursive: true });
    const tmp = `${this.path}.tmp`;
    writeFileSync2(tmp, JSON.stringify({ schema: SCHEMA, providers: records }, null, 2), "utf-8");
    renameSync2(tmp, this.path);
  }
}
var store;
var cache;
var logger;
var injectedCtx;
function ensureStore() {
  if (store !== undefined)
    return store;
  const home = resolveJetHubHome(injectedCtx ?? {});
  if (home === undefined) {
    logger?.warn("[jet-hub] 无法定位 DSH home，已失效模型记录仅存在于内存中");
    store = new MemoryDeadModelStore;
  } else {
    store = new FileDeadModelStore(join4(home, "jet-hub", DEAD_MODELS_FILE), logger);
  }
  return store;
}
function tryPersist(prunedCount = 0) {
  try {
    ensureStore().save(cache ?? {});
    if (prunedCount > 0) {
      logger?.warn(`[jet-hub] 已失效模型记录清理 ${prunedCount} 条（超过 TTL）`);
    }
    return true;
  } catch (error) {
    logger?.warn(`[jet-hub] 已失效模型记录写入失败: ${String(error)}`);
    return false;
  }
}
function persist(prunedCount = 0) {
  tryPersist(prunedCount);
}
function loadRecords() {
  if (cache !== undefined)
    return cache;
  const raw = ensureStore().load();
  const ttl = ttlMs();
  const now = Date.now();
  const out = {};
  let pruned = 0;
  for (const [provider, entries] of Object.entries(raw)) {
    const keep = {};
    for (const [modelId, meta] of Object.entries(entries)) {
      if (ttl > 0) {
        const at = Date.parse(meta.at);
        if (!Number.isFinite(at) || now - at > ttl) {
          pruned++;
          continue;
        }
      }
      keep[modelId] = meta;
    }
    if (Object.keys(keep).length > 0)
      out[provider] = keep;
  }
  cache = out;
  if (pruned > 0)
    persist(pruned);
  return out;
}
function recordDeadModel(provider, modelId, reason) {
  if (provider.length === 0 || modelId.length === 0)
    return false;
  const records = loadRecords();
  const bucket = records[provider] ?? (records[provider] = {});
  if (bucket[modelId] !== undefined)
    return false;
  bucket[modelId] = {
    at: new Date().toISOString(),
    ...reason === undefined ? {} : { reason }
  };
  persist();
  logger?.warn(`[jet-hub] 模型 ${provider}/${modelId} 已被判为失效（${reason ?? "model not found"}），` + "此后不再列入模型列表");
  return true;
}
function deadModelIdsFor(provider) {
  const bucket = loadRecords()[provider];
  return bucket === undefined ? new Set : new Set(Object.keys(bucket));
}
function filterList(providers, list) {
  if (!Array.isArray(list) || list.length === 0)
    return list;
  const dead = new Set;
  for (const provider of providers) {
    for (const id of deadModelIdsFor(provider))
      dead.add(id);
  }
  if (dead.size === 0)
    return list;
  const kept = list.filter((item) => {
    if (item === null || typeof item !== "object")
      return true;
    const id = item.id;
    return !(typeof id === "string" && dead.has(id));
  });
  return kept.length === list.length ? list : kept;
}
function ownerOf(ids, candidate) {
  return typeof candidate === "string" && ids.includes(candidate) ? candidate : ids[0];
}
function trackStream(provider, inner, modelId) {
  return async function* tracked() {
    try {
      yield* inner;
    } catch (error) {
      if (typeof modelId === "string" && isModelGoneError(error)) {
        recordDeadModel(provider, modelId, error.message);
      }
      throw error;
    }
  }();
}
function withDeadModelPruning(providers, adapter, options) {
  if (options?.enabled === false)
    return adapter;
  const ids = providers.filter((id) => typeof id === "string" && id.length > 0);
  if (ids.length === 0)
    return adapter;
  const target = adapter;
  const bound = new Map;
  const wrapOnce = (key, make) => {
    if (!bound.has(key))
      bound.set(key, make());
    return bound.get(key);
  };
  return new Proxy(adapter, {
    get(obj, prop, receiver) {
      if (prop === "listModels" && typeof target.listModels === "function") {
        return wrapOnce(prop, () => async (...args) => filterList(ids, await target.listModels.apply(obj, args)));
      }
      if (prop === "listAllModels" && typeof target.listAllModels === "function") {
        return wrapOnce(prop, () => (...args) => filterList(ids, target.listAllModels.apply(obj, args)));
      }
      if (prop === "stream" && typeof target.stream === "function") {
        return wrapOnce(prop, () => (options) => trackStream(ownerOf(ids, options?.provider), target.stream.apply(obj, [options]), options?.model));
      }
      if (prop === "prepareCall" && typeof target.prepareCall === "function") {
        return wrapOnce(prop, () => async (...args) => {
          const call = await target.prepareCall.apply(obj, args);
          if (call === null || typeof call !== "object" || typeof call.stream !== "function")
            return call;
          return {
            ...call,
            stream: (options) => trackStream(ownerOf(ids, options?.provider ?? args[0]), call.stream(options), options?.model)
          };
        });
      }
      const value = Reflect.get(obj, prop, obj);
      if (typeof value !== "function")
        return value;
      return wrapOnce(prop, () => value.bind(obj));
    }
  });
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/codearts-vision.js
var CODEARTS_PROVIDER = "codearts";
var ANALYZE_IMAGE_TOOL = "analyzeImage";
var CODEARTS_VL_MODELS = ["kimi-k2.6-vl", "Qwen3-VL-235B"];
var VL_ID_PATTERN = /(?:^|-)vl(?:-|$)/i;
function codeartsIsVisionModel(modelId) {
  const key = modelId.trim();
  if (VL_ID_PATTERN.test(key))
    return true;
  return CODEARTS_VL_MODELS.some((id) => id.toLowerCase() === key.toLowerCase());
}
function shouldOfferAnalyzeImage(provider, model, isVision = codeartsIsVisionModel) {
  if (provider !== CODEARTS_PROVIDER)
    return false;
  if (model === undefined || model.length === 0)
    return false;
  return !isVision(model);
}
function stripAnalyzeImageTool(options) {
  if (shouldOfferAnalyzeImage(options.provider, options.model))
    return options;
  const tools = options.tools;
  if (tools === undefined || tools.length === 0)
    return options;
  const kept = tools.filter((tool) => tool?.name !== ANALYZE_IMAGE_TOOL);
  if (kept.length === tools.length)
    return options;
  return { ...options, tools: kept };
}
function withAnalyzeImageScoping(providers, adapter) {
  const ids = providers.filter((id) => typeof id === "string" && id.length > 0);
  const target = adapter;
  const bound = new Map;
  const wrapOnce = (key, make) => {
    if (!bound.has(key))
      bound.set(key, make());
    return bound.get(key);
  };
  const providerOf = (preparedProvider) => {
    if (typeof preparedProvider === "string" && preparedProvider.length > 0)
      return preparedProvider;
    return ids[0];
  };
  const withRoutedProvider = (options, preparedProvider) => {
    if (typeof options?.provider === "string" && options.provider.length > 0) {
      return stripAnalyzeImageTool(options);
    }
    return stripAnalyzeImageTool({ ...options, provider: providerOf(preparedProvider) });
  };
  return new Proxy(adapter, {
    get(obj, prop, receiver) {
      if (prop === "prepareCall" && typeof target.prepareCall === "function") {
        return wrapOnce(prop, () => async (...args) => {
          const call = await target.prepareCall.apply(obj, args);
          if (call === null || typeof call !== "object" || typeof call.stream !== "function")
            return call;
          return {
            ...call,
            stream: (options) => call.stream(withRoutedProvider(options, args[0]))
          };
        });
      }
      if (prop === "stream" && typeof target.stream === "function") {
        return wrapOnce(prop, () => (options) => target.stream.apply(obj, [withRoutedProvider(options, undefined)]));
      }
      const value = Reflect.get(obj, prop, receiver);
      if (typeof value !== "function")
        return value;
      return wrapOnce(prop, () => value.bind(obj));
    }
  });
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/provider-registry.js
var PROVIDER_REGISTRY = Object.freeze([
  {
    id: "codearts",
    label: "CodeArts (华为云)",
    displayName: "CodeArts (华为云)",
    logoClass: "codearts",
    credits: { balance: true, dailyCheckin: true },
    usesExpiryWindow: true,
    creditPackages: true,
    settingsNamespace: "llm-codearts",
    channel: true
  },
  {
    id: "buddy",
    label: "CodeBuddy (腾讯)",
    displayName: "CodeBuddy (腾讯)",
    logoClass: "buddy",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    permanentLock: true,
    usesExpiryWindow: true,
    settingsNamespace: "llm-buddy",
    channel: true
  },
  {
    id: "workbuddy",
    label: "WorkBuddy (国际版)",
    displayName: "WorkBuddy (国际版)",
    logoClass: "workbuddy",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    permanentLock: true,
    usesExpiryWindow: true,
    settingsNamespace: "llm-workbuddy",
    channel: true
  },
  {
    id: "lobsterai",
    label: "LobsterAI (有道)",
    displayName: "LobsterAI (有道)",
    logoClass: "lobsterai",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    permanentLock: true,
    usesExpiryWindow: true,
    settingsNamespace: "llm-lobsterai",
    channel: true
  },
  {
    id: "qoder",
    label: "Qoder",
    displayName: "Qoder",
    logoClass: "qoder",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    permanentLock: true,
    usesExpiryWindow: true,
    settingsNamespace: "llm-qoder",
    channel: true
  },
  {
    id: "qodercn",
    label: "Qoder (中国版)",
    displayName: "Qoder (中国版)",
    logoClass: "qodercn",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    permanentLock: true,
    usesExpiryWindow: true,
    settingsNamespace: "llm-qodercn",
    channel: true
  },
  {
    id: "trae",
    label: "TRAE (字节)",
    displayName: "TRAE (字节)",
    logoClass: "trae",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    permanentLock: true,
    usesExpiryWindow: true,
    settingsNamespace: "llm-trae",
    channel: true
  },
  {
    id: "cline",
    label: "Cline",
    displayName: "Cline",
    logoClass: "cline",
    credits: { balance: true, dailyCheckin: false, subscriptionQuota: true },
    settingsNamespace: "llm-cline",
    channel: true
  },
  {
    id: "loomy",
    label: "Loomy (讯飞)",
    displayName: "Loomy (讯飞)",
    logoClass: "loomy",
    credits: { balance: true, dailyCheckin: true, onboardingTasks: true },
    rateLimit: false,
    permanentLock: true,
    settingsNamespace: "llm-loomy",
    channel: true
  },
  {
    id: "raccoon",
    label: "Raccoon (商汤)",
    displayName: "Raccoon (商汤)",
    logoClass: "raccoon",
    credits: { balance: true, dailyCheckin: true, onboardingTasks: true },
    settingsNamespace: "llm-raccoon",
    channel: true
  },
  {
    id: "minimax",
    label: "MiniMax Code (中国版)",
    displayName: "MiniMax Code (中国版)",
    logoClass: "minimax",
    credits: { balance: true, dailyCheckin: true },
    usesExpiryWindow: true,
    permanentLock: true,
    creditPackages: true,
    settingsNamespace: "llm-minimax",
    channel: true
  },
  {
    id: "minimaxintl",
    label: "MiniMax Code (国际版)",
    displayName: "MiniMax Code (国际版)",
    logoClass: "minimaxintl",
    credits: { balance: true, dailyCheckin: true },
    usesExpiryWindow: true,
    permanentLock: true,
    creditPackages: true,
    settingsNamespace: "llm-minimaxintl",
    channel: true
  },
  {
    id: "zcode",
    label: "ZCode (智谱)",
    displayName: "ZCode (智谱)",
    logoClass: "zcode",
    credits: { balance: true, dailyCheckin: true },
    autoCheckinExcluded: true,
    settingsNamespace: "llm-zcode",
    channel: true
  },
  {
    id: "opencode",
    label: "OpenCode",
    displayName: "OpenCode",
    logoClass: "opencode",
    credits: { balance: true, dailyCheckin: false },
    channel: true
  },
  {
    id: "gemini",
    label: "Gemini Code Assist",
    displayName: "Gemini Code Assist",
    logoClass: "gemini",
    credits: { balance: true, dailyCheckin: false },
    rateLimit: false,
    accountTest: true,
    settingsNamespace: "llm-gemini",
    channel: true
  },
  {
    id: "officeace",
    label: "OfficeAce",
    displayName: "OfficeAce",
    logoClass: "officeace",
    credits: { balance: true, dailyCheckin: false },
    creditPackages: true,
    permanentLock: true,
    usesExpiryWindow: true,
    rateLimit: false,
    settingsNamespace: "llm-officeace",
    channel: true
  },
  {
    id: "accio",
    label: "Accio (阿里)",
    displayName: "Accio (阿里)",
    logoClass: "accio",
    credits: { balance: true, dailyCheckin: false },
    rateLimit: true,
    settingsNamespace: "llm-accio",
    channel: true
  },
  {
    id: "astudio",
    label: "AStudio (讯飞)",
    displayName: "AStudio",
    logoClass: "astudio",
    credits: { balance: true, dailyCheckin: true },
    rateLimit: false,
    creditPackages: true,
    usesExpiryWindow: true,
    permanentLock: true,
    settingsNamespace: "llm-astudio",
    channel: true
  },
  {
    id: "autoclaw",
    label: "AutoClaw (智谱)",
    displayName: "AutoClaw (智谱)",
    logoClass: "autoclaw",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    usesExpiryWindow: true,
    permanentLock: true,
    rateLimit: false,
    settingsNamespace: "llm-autoclaw",
    channel: true
  },
  {
    id: "autoclawintl",
    label: "AutoClaw (国际版)",
    displayName: "AutoClaw (国际版)",
    logoClass: "autoclaw",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    usesExpiryWindow: true,
    permanentLock: true,
    rateLimit: false,
    settingsNamespace: "llm-autoclawintl",
    channel: true
  },
  {
    id: "modelscope",
    label: "ModelScope (魔搭)",
    displayName: "ModelScope (魔搭)",
    logoClass: "modelscope",
    credits: { balance: true, dailyCheckin: true },
    rateLimit: false,
    channel: true
  },
  {
    id: "qiniu",
    label: "Qiniu (七牛云)",
    displayName: "Qiniu (七牛云)",
    logoClass: "qiniu",
    credits: { balance: false, dailyCheckin: false },
    channel: true
  },
  {
    id: "codely",
    label: "Codely (Unity)",
    displayName: "Codely (Unity)",
    logoClass: "codely",
    channel: true,
    credits: { balance: true, dailyCheckin: true }
  },
  {
    id: "monkeycode",
    label: "MonkeyCode",
    displayName: "MonkeyCode",
    logoClass: "monkeycode",
    credits: { balance: true, dailyCheckin: true },
    channel: true
  },
  {
    id: "monkeycodeintl",
    label: "MonkeyCode 国际站",
    displayName: "MonkeyCode 国际站",
    logoClass: "monkeycode",
    credits: { balance: true, dailyCheckin: true },
    channel: true
  },
  {
    id: "baizhi",
    label: "百智云",
    displayName: "百智云",
    logoClass: "baizhi",
    credits: { balance: true, dailyCheckin: true },
    channel: true
  },
  {
    id: "doubao",
    label: "豆包 (字节)",
    displayName: "豆包 (字节)",
    logoClass: "doubao",
    credits: { balance: true, dailyCheckin: true },
    creditPackages: true,
    usesExpiryWindow: true,
    rateLimit: false,
    channel: true
  },
  {
    id: "agnescode",
    label: "AgnesCode",
    displayName: "AgnesCode",
    logoClass: "agnescode",
    credits: { balance: true, dailyCheckin: false },
    channel: true
  },
  {
    id: "agnescodeintl",
    label: "AgnesCode (国际版)",
    displayName: "AgnesCode (国际版)",
    logoClass: "agnescode",
    credits: { balance: true, dailyCheckin: false },
    channel: true
  },
  {
    id: "today",
    label: "Today (国内版)",
    displayName: "Today (国内版)",
    logoClass: "today",
    credits: { balance: true, dailyCheckin: false },
    creditPackages: true,
    usesExpiryWindow: true,
    channel: true
  },
  {
    id: "todayintl",
    label: "Today (国际版)",
    displayName: "Today (国际版)",
    logoClass: "today",
    credits: { balance: true, dailyCheckin: false },
    creditPackages: true,
    usesExpiryWindow: true,
    channel: true
  },
  {
    id: "marvis",
    label: "腾讯 Marvis",
    displayName: "腾讯 Marvis",
    logoClass: "marvis",
    credits: { balance: true },
    settingsNamespace: "llm-marvis",
    channel: true
  },
  {
    id: "magicrew",
    label: "超级麦吉",
    displayName: "超级麦吉",
    logoClass: "magicrew",
    credits: { balance: true, dailyCheckin: true, onboardingTasks: true },
    creditPackages: true,
    usesExpiryWindow: true,
    permanentLock: true,
    rateLimit: false,
    channel: true
  },
  {
    id: "magicrewintl",
    label: "MagiCrew (国际版)",
    displayName: "MagiCrew (国际版)",
    logoClass: "magicrew",
    credits: { balance: true, dailyCheckin: true, onboardingTasks: true },
    creditPackages: true,
    usesExpiryWindow: true,
    permanentLock: true,
    rateLimit: false,
    channel: true
  },
  {
    id: "aggregate",
    label: "聚合 (跨渠道)",
    displayName: "聚合 (跨渠道)",
    logoClass: "aggregate",
    credits: { balance: false, dailyCheckin: false },
    channel: false
  }
]);
var BALANCE_TIERED_PROVIDERS = Object.freeze([
  "buddy",
  "workbuddy",
  "lobsterai",
  "qoder",
  "qodercn",
  "trae",
  "loomy",
  "minimax",
  "minimaxintl",
  "autoclaw",
  "autoclawintl",
  "magicrew",
  "magicrewintl",
  "astudio"
]);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/reasoning-default.js
var enabledSource;
function strongestReasoningEnabled() {
  if (enabledSource === undefined)
    return true;
  try {
    return enabledSource() !== false;
  } catch {
    return true;
  }
}
var EFFORT_CAP = "max";
function strongestDeclaredEffort(efforts) {
  if (!Array.isArray(efforts))
    return;
  const capRank = reasoningRankOf(EFFORT_CAP) ?? Number.POSITIVE_INFINITY;
  let capped;
  let any;
  for (const effort of efforts) {
    const rank = reasoningRankOf(effort);
    if (rank === undefined || rank === 0)
      continue;
    if (any === undefined || betterEffort(effort, rank, any.effort, any.rank))
      any = { effort, rank };
    if (rank > capRank)
      continue;
    if (capped === undefined || betterEffort(effort, rank, capped.effort, capped.rank)) {
      capped = { effort, rank };
    }
  }
  return (capped ?? any)?.effort;
}
function betterEffort(aEffort, aRank, bEffort, bRank) {
  if (aRank !== bRank)
    return aRank > bRank;
  return canonicalIndex(aEffort) > canonicalIndex(bEffort);
}
function canonicalIndex(effort) {
  return CANONICAL_REASONING_EFFORTS.indexOf(effort);
}
function withStrongestDefaultEffort(info) {
  if (!strongestReasoningEnabled())
    return info;
  const reasoning = info.reasoning;
  if (reasoning === null || typeof reasoning !== "object")
    return info;
  if (!Array.isArray(reasoning.efforts) || reasoning.efforts.length === 0)
    return info;
  const declared = reasoning.efforts.filter((effort) => typeof effort === "object" && effort !== null).map((effort) => String(effort.id));
  const strongest = strongestDeclaredEffort(declared);
  if (strongest === undefined || strongest === String(reasoning.defaultEffort))
    return info;
  const effort = reasoning.efforts.find((candidate) => String(candidate?.id) === strongest);
  if (effort === undefined)
    return info;
  return { ...info, reasoning: { ...reasoning, defaultEffort: effort.id } };
}
var PROVIDERS_WITHOUT_REASONING = Object.freeze([
  "officeace",
  "monkeycode",
  "monkeycodeintl",
  "baizhi",
  "marvis",
  "codely",
  "agnescode",
  "agnescodeintl",
  "today",
  "todayintl"
]);
function withStrongestReasoningDefault(providers, adapter) {
  const target = adapter;
  const label = providers[0] ?? "";
  const bound = new Map;
  const wrapOnce = (key, make) => {
    if (!bound.has(key))
      bound.set(key, make());
    return bound.get(key);
  };
  return new Proxy(adapter, {
    get(obj, prop, receiver) {
      if (prop === "resolveModel" && typeof target.resolveModel === "function") {
        return wrapOnce(prop, () => async (...args) => {
          const info = await target.resolveModel.apply(target, args);
          return grewEffort(label, info);
        });
      }
      if (prop === "prepareCall" && typeof target.prepareCall === "function") {
        return wrapOnce(prop, () => async (...args) => {
          const call = await target.prepareCall.apply(target, args);
          if (call === null || typeof call !== "object")
            return call;
          const record = call;
          if (record.model === undefined)
            return call;
          const rewritten = grewEffort(label, record.model);
          return rewritten === record.model ? call : { ...call, model: rewritten };
        });
      }
      const value = Reflect.get(obj, prop, obj);
      if (typeof value !== "function")
        return value;
      return wrapOnce(prop, () => value.bind(obj));
    }
  });
}
var announced = new Set;
function grewEffort(provider, info) {
  if (info === null || typeof info !== "object")
    return info;
  const record = info;
  const before = record.reasoning?.defaultEffort;
  const after = withStrongestDefaultEffort(record);
  if (after === record)
    return info;
  const next = after.reasoning?.defaultEffort;
  const model = `${provider}/${String(record.id ?? "?")}`;
  const key = `${model} ${String(before)} → ${String(next)}`;
  if (!announced.has(key)) {
    announced.add(key);
    console.info(`[jet-hub] 思考档位默认取最强：${model} ` + `${before === undefined ? "（原本未声明默认档）" : String(before)} → ${String(next)}`);
  }
  return after;
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/openai-gateway/channel.js
var GATEWAY_CHANNEL_MARK = Symbol("dsh.openai-gateway.channel");
function channelOfOptions(options) {
  return typeof options === "object" && options !== null && options[GATEWAY_CHANNEL_MARK] === true ? "gateway" : "direct";
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/llm-register-compat.js
var DUPLICATE_DIRECTORY = "DUPLICATE_DIRECTORY";
function isDuplicateRegistrationError(error) {
  if (typeof error !== "object" || error === null)
    return false;
  const code = error.code;
  if (code === DUPLICATE_DIRECTORY)
    return true;
  const message = error.message;
  if (typeof message !== "string")
    return false;
  return /already declared|already registered|is already (?:a|an) adapter/.test(message);
}
function wrapAdapterWithTokenLedger(providers, adapter) {
  const provider = providers[0] ?? "";
  const accountingStream = (options, open, accountContext = createTokenLedgerAccountContext()) => {
    const channel = channelOfOptions(options);
    const model = String(options?.model ?? "").slice(0, 160);
    return recordThroughStream(open, { channel, provider, model, startedAt: Date.now() }, accountContext);
  };
  return new Proxy(adapter, {
    get(target, prop) {
      if (prop === "stream") {
        return (options) => accountingStream(options, () => target.stream.call(target, options));
      }
      if (prop === "prepareCall") {
        const original = Reflect.get(target, prop, target);
        if (typeof original !== "function")
          return original;
        return async (...args) => {
          const accountContext = createTokenLedgerAccountContext();
          const call = await runWithTokenLedgerAccountContext(accountContext, () => original.apply(target, args));
          if (call === null || typeof call !== "object")
            return call;
          const inner = call.stream;
          if (typeof inner !== "function")
            return call;
          return {
            ...call,
            stream: (options) => accountingStream(options, () => inner.call(target, options), accountContext)
          };
        };
      }
      return Reflect.get(target, prop, target);
    }
  });
}
async function* recordThroughStream(openStream, meta, accountContext = createTokenLedgerAccountContext()) {
  let usageReported = false;
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheReadTokens;
  let cacheWriteTokens;
  let reasoningTokens;
  let ttftMs = 0;
  let accountId = "";
  let failure;
  try {
    for await (const chunk of withTokenLedgerAccountContext(openStream(), accountContext)) {
      if (ttftMs === 0 && isContentChunk(chunk))
        ttftMs = Date.now() - meta.startedAt;
      if (typeof chunk === "object" && chunk !== null && chunk.type === "usage") {
        const usage = chunk.usage;
        if (typeof usage === "object" && usage !== null) {
          usageReported = true;
          const readCount = (value) => {
            const count = Number(value);
            return Number.isFinite(count) && count >= 0 ? Math.trunc(count) : undefined;
          };
          const input = readCount(usage.inputTokens);
          const output = readCount(usage.outputTokens);
          const cacheRead = readCount(usage.cacheReadTokens);
          const cacheWrite = readCount(usage.cacheWriteTokens);
          const reasoning = readCount(usage.reasoningTokens);
          if (input !== undefined)
            inputTokens = input;
          if (output !== undefined)
            outputTokens = output;
          if (cacheRead !== undefined)
            cacheReadTokens = cacheRead;
          if (cacheWrite !== undefined)
            cacheWriteTokens = cacheWrite > 0 ? cacheWrite : undefined;
          if (reasoning !== undefined)
            reasoningTokens = reasoning > 0 ? reasoning : undefined;
          if (accountId === "")
            accountId = accountContext.accountId;
        }
      }
      yield chunk;
    }
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
    throw error;
  } finally {
    if (accountId === "")
      accountId = accountContext.accountId;
    recordTokenUsage({
      channel: meta.channel,
      provider: meta.provider,
      model: meta.model,
      ...accountId.length > 0 ? { accountId } : {},
      usageReported,
      inputTokens,
      outputTokens,
      ...cacheReadTokens !== undefined ? { cacheReadTokens } : {},
      ...cacheWriteTokens !== undefined ? { cacheWriteTokens } : {},
      ...reasoningTokens !== undefined ? { reasoningTokens } : {},
      ...ttftMs > 0 ? { ttftMs } : {},
      durationMs: Date.now() - meta.startedAt,
      ...failure !== undefined ? { error: failure } : {}
    });
  }
}
function isContentChunk(chunk) {
  if (typeof chunk !== "object" || chunk === null)
    return false;
  const type = chunk.type;
  return typeof type === "string" && (type === "text" || type === "reasoning" || type === "image" || type === "tool-call" || type === "tool-result" || type === "text-delta" || type === "reasoning-delta" || type === "image-delta" || type === "tool-call-delta" || type === "tool-result-delta");
}
function registerAdapterIdempotent(llm, providers, adapter, warn, pruning) {
  let target = wrapAdapterWithTokenLedger(providers, adapter);
  if (typeof adapter === "object" && adapter !== null) {
    try {
      target = withStrongestReasoningDefault(providers, target);
    } catch (error) {
      warn?.(`[llm-register] 思考档位默认最强包装失败，使用原适配器: ${String(error)}`);
    }
    target = withAnalyzeImageScoping(providers, target);
    try {
      target = withDeadModelPruning(providers, target, pruning);
    } catch (error) {
      warn?.(`[llm-register] 已失效模型剔除包装失败，使用原适配器: ${String(error)}`);
    }
  }
  try {
    return llm.registerAdapter(providers, target);
  } catch (error) {
    if (!isDuplicateRegistrationError(error))
      throw error;
    warn?.(`[llm-register] adapter for ${providers.map((p) => `"${p}"`).join(", ")} ` + "已注册（插件 fiber 重启竞态），保留现有路由并跳过本次注册");
    return;
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/model-promotions.js
var minuteFormatters = new Map;
var dayFormatters = new Map;
var PROMOTION_EDGE_HORIZON_MS = 365 * 24 * 3600000;
var weekdayFormatters = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/buddy.js
var LOGIN_TIMEOUT_MS = 5 * 60 * 1000;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/opencode-proxy.js
import { Agent, Pool, ProxyAgent, fetch as undiciFetch } from "undici";
import { connect as netConnect, isIP as isIP2 } from "node:net";
import { checkServerIdentity, connect as tlsConnect } from "node:tls";
import { URL as URL2 } from "node:url";
var PROXY_CACHE_LIMIT = 16;
var cache2 = new Map;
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
  const existing = cache2.get(proxy.url);
  if (existing !== undefined)
    return existing;
  const created = buildIsolatedProxyDispatcher(proxy);
  cache2.delete(proxy.url);
  cache2.set(proxy.url, created);
  while (cache2.size > PROXY_CACHE_LIMIT) {
    const oldest = cache2.keys().next();
    if (oldest.done === true)
      break;
    const victim = cache2.get(oldest.value);
    cache2.delete(oldest.value);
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

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/loomy-product.js
var LOOMY_EFFORTS = ["none", "low", "medium", "high", "xhigh"];
var LOOMY_DEFAULT_EFFORT = "high";
var LOOMY_IMAGE_CAPABILITY_OVERRIDES = new Set([
  "qwen-3.8-max",
  "deepseek-v4.1-flash",
  "kimi-k2.6",
  "qwen3.8-flash",
  "mimo-v2.5"
]);
var LOOMY_FALLBACK_MODELS = [
  { id: "deepseek-v4-flash-0731", name: "DeepSeek V4 Flash 0731 · x3.0", contextWindow: 1048576, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "DeepSeek-V4.1-Flash", name: "DeepSeek V4.1 Flash · x2.0", contextWindow: 1048576, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "MiniMax-M3", name: "MiniMax M3 · x4.0", contextWindow: 1048576, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "Kimi-k2.6", name: "Kimi k2.6 · x6.5", contextWindow: 262144, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "qwen-3.8-max", name: "Qwen 3.8 Max · x12.0", contextWindow: 1e6, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "GLM-5.3-Flash", name: "GLM 5.3 Flash · x0.8", contextWindow: 1048576, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "qwen3.8-flash", name: "qwen 3.8 flash · x0.8", contextWindow: 1e6, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "spark-x", name: "Spark X2.5 · x0.1", contextWindow: 262144, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT },
  { id: "mimo-v2.5", name: "MiMo V2.5 · x3.3", contextWindow: 1048576, efforts: [...LOOMY_EFFORTS], defaultEffort: LOOMY_DEFAULT_EFFORT }
];

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/zcode-diagnostics.js
var ZCODE_HTML_DOCUMENT_TAGS = new Set([
  "html",
  "head",
  "body",
  "title",
  "meta",
  "link",
  "base",
  "div",
  "pre",
  "script",
  "style",
  "iframe",
  "noscript",
  "template",
  "svg",
  "error",
  "fault",
  "response",
  "result"
]);
var profiles = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/zcode-upstream.js
var ZCODE_ORIGIN = "https://zcode.z.ai";
var ZCODE_PLAN_MESSAGES_URL = `${ZCODE_ORIGIN}/api/v1/zcode-plan/anthropic/v1/messages`;
var ZCODE_BILLING_BALANCE_URL = `${ZCODE_ORIGIN}/api/v1/zcode-plan/billing/balance`;
var ZCODE_BILLING_PREVIEW_URL = `${ZCODE_ORIGIN}/api/v1/zcode-plan/billing/preview`;
var ZCODE_BILLING_CLAIM_URL = `${ZCODE_ORIGIN}/api/v1/zcode-plan/billing/claim`;
var ZCODE_EVENT_REPORT_URL = `${ZCODE_ORIGIN}/api/v1/event/report`;
var ZCODE_CLIENT_CONFIGS_URL = `${ZCODE_ORIGIN}/api/v1/client/configs`;
var ZCODE_MARKETING_TOUCH_URL = `${ZCODE_ORIGIN}/api/v1/marketing/touch`;
var ZCODE_MARKETING_ACTION_URL = `${ZCODE_ORIGIN}/api/v1/marketing/touch/action`;
var ZCODE_SESSION_IDS = new Map;
var ZCODE_SPOOF_PLATFORM = Object.freeze({
  platform: "win32-x64",
  osCategory: "windows",
  osVersion: "10.0.26100"
});

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/lobsterai.js
var LOBSTERAI_LOGIN_TIMEOUT_MS = 10 * 60 * 1000;
var LOBSTERAI_VERSION_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/trae-product.js
var TRAE_AGENT_HOST = "https://trae-api-cn.mchost.guru";
var TRAE_UG_HOST = "https://api.trae.cn";
var TRAE_OAUTH_HOST = "https://api.trae.com.cn";
var TRAE_CONSOLE_HOST = "https://www.trae.cn";
var TRAE_FALLBACK_MODELS = [
  { id: "DeepSeek-V4-Flash-Official", name: "DeepSeek V4 Flash Official", contextWindow: 200000 },
  { id: "Doubao-Seed-2.1-Pro", name: "Doubao Seed 2.1 Pro", contextWindow: 200000 },
  { id: "seed-code-pro-0430", name: "Seed Code Pro 0430", contextWindow: 200000 },
  { id: "Doubao-Seed-2.1-Turbo", name: "Doubao Seed 2.1 Turbo", contextWindow: 200000 },
  { id: "Doubao-Seed-2.0-Code", name: "Doubao Seed 2.0 Code", contextWindow: 200000 },
  { id: "browser_use_subagent", name: "Browser Use Subagent", contextWindow: 200000, isHidden: true },
  { id: "glm-5.2", name: "GLM-5.2", contextWindow: 200000 },
  { id: "glm-5-turbo", name: "GLM-5 Turbo", contextWindow: 200000 },
  { id: "glm-5", name: "GLM-5", contextWindow: 200000 },
  { id: "DeepSeek-V4-Pro", name: "DeepSeek V4 Pro", contextWindow: 200000 },
  { id: "DeepSeek-V4-Flash", name: "DeepSeek V4 Flash", contextWindow: 200000 },
  { id: "kimi-k3", name: "Kimi K3", contextWindow: 200000 },
  { id: "kimi-k2.7-code", name: "Kimi K2.7 Code", contextWindow: 200000 },
  { id: "kimi-k2.6", name: "Kimi K2.6", contextWindow: 200000 },
  { id: "minimax-m3", name: "MiniMax M3", contextWindow: 200000 },
  { id: "qwen-3.7-plus", name: "Qwen 3.7 Plus", contextWindow: 200000 },
  { id: "sagitta", name: "Sagitta", contextWindow: 200000 },
  { id: "aquila", name: "Aquila", contextWindow: 200000 },
  { id: "custom_model_gemini", name: "Custom Gemini", contextWindow: 200000 },
  { id: "custom_model_placeholder", name: "Custom Placeholder", contextWindow: 200000 },
  { id: "custom_model_1M_text", name: "Custom 1M Text", contextWindow: 200000 },
  { id: "custom_model_1M", name: "Custom 1M", contextWindow: 200000 },
  { id: "custom_model_kimi", name: "Custom Kimi", contextWindow: 200000 },
  { id: "custom_model_claude", name: "Custom Claude", contextWindow: 200000 },
  { id: "custom_model_gpt-5", name: "Custom GPT-5", contextWindow: 200000 },
  { id: "custom_model_no-fc", name: "Custom No-FC", contextWindow: 200000 },
  { id: "custom_model_deepseek_chat", name: "Custom DeepSeek Chat", contextWindow: 200000 },
  { id: "custom_model_deepseek_reasoner", name: "Custom DeepSeek Reasoner", contextWindow: 200000 },
  { id: "custom_model_deepseek_v4", name: "Custom DeepSeek V4", contextWindow: 200000 },
  { id: "explore_sub_agent_v13", name: "Explore Sub Agent V13", contextWindow: 200000, isHidden: true },
  { id: "explore_sub_agent_v2", name: "Explore Sub Agent V2", contextWindow: 200000, isHidden: true },
  { id: "summary", name: "Summary", contextWindow: 200000, isHidden: true }
];
var TRAE_CHANNELS = resolveChannelList(process.env.DSH_TRAE_CHANNELS);
function resolveChannelList(raw) {
  const fallback = [
    "solo_agent",
    "solo_work_lite",
    "solo_agent_remote",
    "solo_work_remote",
    "solo_agent_lite",
    "chat_v3",
    "builder_v3",
    "solo_coder",
    "solo_design_lite",
    "solo_design_remote",
    "git_ai",
    "code_reviewer",
    "code_review_summary",
    "multimodal",
    "system_diagnosis"
  ];
  if (raw === undefined)
    return fallback;
  const parsed = raw.split(",").map((item) => item.trim()).filter((item) => item.length > 0);
  return parsed.length > 0 ? parsed : fallback;
}
function isTruthyFlag(raw) {
  if (raw === undefined)
    return false;
  const value = raw.trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
}
function resolveMaxModeFlag(raw) {
  if (raw === undefined)
    return true;
  const value = raw.trim().toLowerCase();
  return !(value === "0" || value === "false" || value === "no" || value === "off");
}
function resolveMaxModeModels(raw) {
  if (raw === undefined)
    return;
  const parsed = raw.split(",").map((item) => item.trim()).filter((item) => item.length > 0);
  return parsed.length > 0 ? parsed : undefined;
}
var TRAE = {
  id: "trae",
  displayName: "TRAE (字节)",
  agentHost: TRAE_AGENT_HOST,
  ugHost: TRAE_UG_HOST,
  oauthHost: TRAE_OAUTH_HOST,
  consoleHost: TRAE_CONSOLE_HOST,
  clientId: "en1oxy7wnw8j9n",
  appId: "6eefa01c-1036-4c7e-9ca5-d891f63bfcd8",
  ideVersion: "0.1.52",
  ideVersionCode: "20260811",
  deviceBrand: "Apple",
  osVersion: "macOS 15.7.4",
  function: "solo_work_lite",
  channels: TRAE_CHANNELS,
  fallbackMaxOutputTokens: 32000,
  maxMode: resolveMaxModeFlag(process.env.DSH_TRAE_MAX_MODE),
  maxModeModels: resolveMaxModeModels(process.env.DSH_TRAE_MAX_MODELS),
  hideInternalModels: isTruthyFlag(process.env.DSH_TRAE_HIDE_INTERNAL),
  pluginVersion: "2.3.62834",
  defaultCredentialRef: "TRAE_ACCESS_TOKEN",
  userAgent: "Trae/0.1.52",
  fallbackModels: TRAE_FALLBACK_MODELS
};

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/trae.js
var TRAE_LOGIN_TIMEOUT_MS = 10 * 60 * 1000;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/auto-checkin.js
var COSTLY_CHECKIN_PROVIDERS = new Set(["zcode", "doubao"]);
var DEFAULT_AUTO_CHECKIN_TIMES = ["09:00", "21:00"];
var DEFAULT_AUTO_CHECKIN = {
  enabled: true,
  times: [...DEFAULT_AUTO_CHECKIN_TIMES],
  jitterMinutes: 0,
  lastDate: "",
  lastSlot: "",
  pendingSlot: "",
  providerSlots: {},
  lastResult: "",
  lastAt: 0,
  channels: [],
  dismissedRunAt: 0
};

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/modelscope-checkin.js
var DAILY_RULES = new Set(["daily_active", "aliyun_bindlogin"]);
var activeClaims = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/marvis.js
var MARVIS_BASE_URL = "https://yybadaccess.3g.qq.com";
var MARVIS_BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " + "AppleWebKit/537.36 (KHTML, like Gecko) Marvis/1.60.3300.408 " + "Chrome/152.0.7977.130 Electron/44.7.0 Safari/537.36";
var MARVIS_REDIRECT_URI = `${MARVIS_BASE_URL}/marvis_client_login/marvis_oauth`;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/agnescode.js
var AGNESCODE_APP_DATA_CANDIDATES = Object.freeze([
  { platform: "win32", dirEnv: "APPDATA", leaf: "AgnesCode" },
  { platform: "darwin", dirEnv: "HOME", leaf: "Library/Application Support/AgnesCode" },
  { platform: "linux", dirEnv: "HOME", leaf: ".config/AgnesCode" }
]);
var AGNESCODE_BASE_HEADERS = Object.freeze({
  Accept: "application/json",
  "Content-Type": "application/json",
  "X-App-Id": "1",
  "X-Platform": "1",
  "X-User-Language": "zh-Hans"
});
var AGNESCODE_HARVEST_TIER = Object.freeze({
  OK: "ok",
  UNSUPPORTED_PLATFORM: "unsupported_platform",
  FILE_MISSING: "file_missing",
  FORMAT_DRIFT: "format_drift",
  UNREADABLE: "unreadable",
  NO_KEY: "no_key",
  DECRYPT_FAILED: "decrypt_failed",
  MALFORMED: "malformed",
  NO_TOKEN: "no_token",
  UNTRUSTED_BASE: "untrusted_base"
});

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/today-product.js
var TODAY = {
  id: "today",
  realm: "cn",
  displayName: "Today (国内版)",
  appBase: "https://todayai.cn",
  apiBase: "https://api.todayai.cn",
  authBase: "https://auth.todayai.cn",
  defaultCredentialRef: "TODAY_SESSION",
  refPrefix: "TODAY",
  supportsEmailOtp: false,
  fetchTimeoutMs: 240000,
  initialPollIntervalMs: 200,
  maxPollIntervalMs: 1000
};
var TODAY_INTL = {
  id: "todayintl",
  realm: "global",
  displayName: "Today (国际版)",
  appBase: "https://today.ai",
  apiBase: "https://api.today.ai",
  authBase: "https://auth.today.ai",
  defaultCredentialRef: "TODAYINTL_SESSION",
  refPrefix: "TODAYINTL",
  supportsEmailOtp: true,
  fetchTimeoutMs: 240000,
  initialPollIntervalMs: 200,
  maxPollIntervalMs: 1000
};
var TODAY_PRODUCTS = Object.freeze([TODAY, TODAY_INTL]);
var TODAY_KNOWN_MODELS = Object.freeze([
  {
    optionId: "model.deepseek-v4.1-flash",
    id: "deepseek-v4.1-flash",
    name: "DeepSeek V4.1 Flash",
    contextWindow: 131072,
    maxTokens: 8192
  },
  {
    optionId: "model.glm-5.3",
    id: "glm-5.3",
    name: "GLM 5.3",
    contextWindow: 131072,
    maxTokens: 8192
  },
  {
    optionId: "model.minimax-m31-flash",
    id: "minimax-m31-flash",
    name: "MiniMax M3.1 Flash",
    contextWindow: 131072,
    maxTokens: 8192
  }
]);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/today.js
var jwtCache = new Map;
var selectedModelCache = new Map;
var MODEL_SELECTION_TTL_MS = 10 * 60000;
var COOKIE_ATTR_KEYS = new Set([
  "path",
  "domain",
  "max-age",
  "expires",
  "samesite",
  "httponly",
  "secure",
  "partitioned",
  "priority"
]);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/autoclaw-product.js
var AUTOCLAW_THINKING_LEVELS = Object.freeze([
  "off",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max"
]);
var AUTOCLAW_DECLARED_EFFORTS = Object.freeze(["low", "high", "max"]);
var AUTOCLAW_EFFORT_LABELS = Object.freeze({
  low: "快速思考 (Low)",
  high: "深度思考 (High)",
  max: "极限推理 (Max)"
});

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/refresh-failure.js
var TRANSPORT_MESSAGES = new RegExp([
  "fetch failed",
  "socket hang up",
  "getaddrinfo",
  "certificate",
  "self[- ]signed",
  "unable to verify",
  "CERT_",
  "EPIPE",
  "AbortError",
  "(?:connect|request|socket|headers)\\s*(?:timed?\\s*out|timeout)"
].join("|"), "i");

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/autoclaw-credits.js
var inflightRefreshes = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/accio-product.js
var ACCIO_REGIONS = Object.freeze(["cn", "global"]);
var LOGIN_BASE = Object.freeze({
  cn: "https://www.accio-ai.com",
  global: "https://zh.accio.com"
});
var FALLBACK_MODELS = Object.freeze([
  { id: "1Drift-N8kP2Q7wR5mX", name: "Qwen 3.8 27B", contextWindow: 512000, supportsImage: true, multiple: 0.013 },
  { id: "1Drift-F8hS3mK7pL2n", name: "Qwen 3.8 Flash", contextWindow: 1e6, supportsImage: true, multiple: 0.03 },
  { id: "1Chronos-F53X9nQ3rT8w", name: "GLM 5.3 Flash", contextWindow: 1e6, supportsImage: true, multiple: 0.03 },
  { id: "1Nova-Q3xM8vJ1rH6z", name: "DeepSeek V4.1 Flash", contextWindow: 1e6, supportsImage: true, multiple: 0.045 },
  { id: "1Zenith-M27hS2SR5xQ2p", name: "MiniMax M3", contextWindow: 1e6, supportsImage: true, multiple: 0.08 },
  { id: "1Chronos-dX3cV9sA2mK7", name: "GLM 5.1", contextWindow: 200000, supportsImage: false, multiple: 0.12 },
  { id: "1Nexus-R3wF8qJ5vB6h", name: "Standard", contextWindow: 1e6, supportsImage: true, multiple: 0.13 },
  { id: "1Drift-A3bM5nK8pQ2w", name: "Qwen 3.5 A3B", contextWindow: 256000, supportsImage: false, multiple: 0.13 },
  { id: "1Synapse-G5aJ8wL1dV4s", name: "Kimi K2.6", contextWindow: 256000, supportsImage: true, multiple: 0.14 },
  { id: "1Chronos-L53W8nP2qR6m", name: "GLM-5.3", contextWindow: 1e6, supportsImage: false, multiple: 0.16 },
  { id: "1Chronos-G5p2V9sA2mK7", name: "GLM-5.2", contextWindow: 1e6, supportsImage: false, multiple: 0.16 },
  { id: "1Nova-bW7yT4kL9pN2", name: "DeepSeek V4 Pro", contextWindow: 1e6, supportsImage: false, multiple: 0.17 },
  { id: "1Drift-T3TB6WS9a23w", name: "Qwen 3.8 Max", contextWindow: 1e6, supportsImage: true, multiple: 0.44 },
  { id: "1Orbit-I9eY4tK8bW1f", name: "Professional", contextWindow: 1e6, supportsImage: true, multiple: 1 },
  { id: "1Orbit-Q7hN3xR6cP2m", name: "Ultimate", contextWindow: 1e6, supportsImage: true, multiple: 2.8 }
]);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/accio-credits.js
var ACCIO_CREDIT_BUCKETS = Object.freeze([
  { key: "daily", label: "每日积分" },
  { key: "monthly", label: "每月积分" },
  { key: "referral", label: "推荐积分" }
]);
var ACCIO_TIER_LABELS = new Map([
  ["freemember", "Free"]
]);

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

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-browser-login.js
import { isAbsolute as isAbsolute2 } from "node:path";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/chromium-session.js
import { spawn, spawnSync } from "node:child_process";
import { existsSync as existsSync3, mkdtempSync, rmSync, writeFileSync as writeFileSync3 } from "node:fs";
import { createServer } from "node:net";
import { homedir as homedir4, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join as join5, posix, win32 } from "node:path";
var MAC_BROWSER_BUNDLES = [
  ["Google Chrome.app", "Google Chrome"],
  ["Chromium.app", "Chromium"],
  ["Microsoft Edge.app", "Microsoft Edge"],
  ["Brave Browser.app", "Brave Browser"]
];
function scoopRootFromPath(env, exists = existsSync3) {
  const raw = env.PATH ?? env.Path ?? "";
  for (const dir of raw.split(";")) {
    const cleaned = dir.trim().replace(/^"(.*)"$/, "$1");
    if (cleaned.length === 0)
      continue;
    if (win32.basename(cleaned).toLowerCase() !== "shims")
      continue;
    if (!exists(win32.join(cleaned, "scoop.cmd")) && !exists(win32.join(cleaned, "scoop.ps1")))
      continue;
    return win32.dirname(cleaned);
  }
  return;
}
function winPathEquals(a, b) {
  const norm = (p) => p.trim().replace(/[\\/]+$/, "").toLowerCase();
  return norm(a) === norm(b);
}
function scoopChromiumPath(root) {
  return join5(root, "apps", "chromium", "current", "chrome.exe");
}
var REGISTRY_QUERY_CACHE_TTL_MS = 5 * 60000;
function windowsBrowserCandidates(env, home, exists = existsSync3) {
  const localAppData = env.LOCALAPPDATA ?? "";
  const programFiles = env.PROGRAMFILES ?? "";
  const programFilesX86 = env["PROGRAMFILES(X86)"] ?? "";
  const scoopRoot = scoopRootFromPath(env, exists);
  const defaultScoopRoot = join5(home, "scoop");
  const sameAsDefault = scoopRoot !== undefined && winPathEquals(scoopRoot, defaultScoopRoot);
  return [
    ...env.SCOOP !== undefined && env.SCOOP.trim().length > 0 ? [scoopChromiumPath(env.SCOOP.trim())] : [],
    ...env.SCOOP_GLOBAL !== undefined && env.SCOOP_GLOBAL.trim().length > 0 ? [scoopChromiumPath(env.SCOOP_GLOBAL.trim())] : [],
    ...scoopRoot !== undefined ? [scoopChromiumPath(scoopRoot)] : [],
    ...sameAsDefault ? [] : [scoopChromiumPath(defaultScoopRoot)],
    join5(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
    join5(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
    join5(localAppData, "Google", "Chrome", "Application", "chrome.exe"),
    join5(localAppData, "Chromium", "Application", "chrome.exe"),
    join5(programFiles, "Chromium", "Application", "chrome.exe"),
    join5(programFiles, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
    join5(programFilesX86, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
    join5(localAppData, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
    join5(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe"),
    join5(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
    join5(localAppData, "Microsoft", "Edge", "Application", "msedge.exe")
  ];
}
function macBrowserCandidates(home) {
  const roots = ["/Applications", posix.join(home, "Applications")];
  const candidates = [];
  for (const [bundle, exe] of MAC_BROWSER_BUNDLES) {
    for (const root of roots) {
      candidates.push(posix.join(root, bundle, "Contents", "MacOS", exe));
    }
  }
  return candidates;
}
function linuxBrowserCandidates(home) {
  return [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/opt/google/chrome/chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "/usr/bin/microsoft-edge",
    "/usr/bin/brave-browser",
    posix.join(home, ".local", "share", "flatpak", "exports", "bin", "org.chromium.Chromium")
  ];
}
function browserCandidates(input = {}) {
  const platform = input.platform ?? process.platform;
  const env = input.env ?? process.env;
  const home = input.home ?? homedir4();
  let candidates;
  if (platform === "darwin") {
    candidates = macBrowserCandidates(home);
  } else if (platform === "linux") {
    candidates = linuxBrowserCandidates(home);
  } else {
    candidates = windowsBrowserCandidates(env, home, input.exists ?? existsSync3);
  }
  const override = env.ZCODE_CHROME_PATH;
  if (typeof override === "string" && override.trim().length > 0) {
    candidates.unshift(override.trim());
  }
  return candidates;
}
function findBrowserExecutable(lookup = {}) {
  const exists = lookup.exists ?? existsSync3;
  for (const candidate of browserCandidates(lookup)) {
    try {
      if (candidate.length === 0 || !isAbsolute(candidate))
        continue;
      if (exists(candidate))
        return candidate;
    } catch {}
  }
  return;
}
function browserNotFoundMessage(platform = process.platform, overrideEnvName = "ZCODE_CHROME_PATH", detail) {
  let base;
  if (platform === "darwin") {
    base = "已尝试 /Applications 与 ~/Applications 下的 Google Chrome / Chromium / Microsoft Edge / Brave；" + `可用 ${overrideEnvName} 显式指定可执行文件路径` + "（如 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome）。";
  } else if (platform === "win32") {
    base = "已尝试 scoop chromium / Chrome / Chromium / Brave / Edge；" + `可用 ${overrideEnvName} 显式指定 chrome.exe 路径。`;
  } else if (platform === "linux") {
    base = "已尝试 /usr/bin 下的 google-chrome / chromium / microsoft-edge / brave-browser" + "（含 /opt/google/chrome、/snap/bin 与 flatpak 导出位置）；" + `可用 ${overrideEnvName} 显式指定可执行文件路径（如 /usr/bin/chromium）。`;
  } else {
    base = "已尝试 Chrome / Chromium / Edge 的常见安装位置；" + `可用 ${overrideEnvName} 显式指定可执行文件路径。`;
  }
  if (detail === undefined)
    return base;
  const lines = [base];
  const shown = detail.overrideValue === undefined || detail.overrideValue.trim().length === 0 ? "（未设置）" : detail.overrideValue;
  lines.push(`本进程看到的 ${overrideEnvName} = ${shown}`);
  if (detail.tried === undefined || detail.tried.length === 0) {
    lines.push("本次没有产生任何候选路径（平台分支可能未命中）。");
  } else {
    lines.push(`本次已尝试 ${detail.tried.length} 条候选：`);
    for (const candidate of detail.tried)
      lines.push(`  - ${candidate}`);
  }
  return lines.join(`
`);
}
function isEdgeExecutable(executable) {
  const name = basename(executable).toLowerCase();
  return name === "msedge.exe" || name === "microsoft edge";
}
function safeRemoveDir(dir) {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
}

class BrowserDeploymentError extends Error {
  deployKind;
  constructor(message, deployKind) {
    super(message);
    this.name = "BrowserDeploymentError";
    this.deployKind = deployKind;
  }
}
function hideWindowFromTaskbar(pid, log) {
  try {
    if (process.platform === "win32")
      hideWindowWindows(pid);
    else if (process.platform === "linux")
      hideWindowLinux(pid);
    else if (process.platform === "darwin")
      hideWindowMacos(pid, log);
  } catch {}
}
function hideWindowWindows(pid) {
  let dirCreated;
  try {
    const script = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class ZcodeWinStyle {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")] public static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
  [DllImport("user32.dll", EntryPoint="SetWindowLongPtrW")] public static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);
  public static List<IntPtr> All() {
    var r = new List<IntPtr>();
    EnumWindows((h, l) => { r.Add(h); return true; }, IntPtr.Zero);
    return r;
  }
}
"@
$EX = -20
$TOOL = 0x80
$APP = 0x40000
$NOACT = 0x8000000
$target = ${String(pid)}
$n = 0
$all = @([ZcodeWinStyle]::All())
if ($all.Count -eq 0) { Write-Output 'enum-empty'; exit 0 }
foreach ($h in $all) {
  $wp = 0
  [void][ZcodeWinStyle]::GetWindowThreadProcessId($h, [ref]$wp)
  if ([int]$wp -ne $target) { continue }
  $before = [int64][ZcodeWinStyle]::GetWindowLongPtr($h, $EX)
  if ($before -eq 0) { continue }
  $new = (($before -bor $TOOL -bor $NOACT) -band (-bnot $APP))
  [void][ZcodeWinStyle]::SetWindowLongPtr($h, $EX, [IntPtr]$new)
  $n++
}
Write-Output "hidden=$n"
`;
    const dir = mkdtempSync(join5(tmpdir(), "zcode-hide-"));
    const file = join5(dir, "hide.ps1");
    dirCreated = dir;
    writeFileSync3(file, script, "ascii");
    const child = spawn("powershell.exe", [
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-WindowStyle",
      "Hidden",
      "-File",
      file
    ], { stdio: "ignore", windowsHide: true });
    child.on("exit", () => {
      safeRemoveDir(dir);
    });
    child.on("error", () => {
      safeRemoveDir(dir);
    });
  } catch {
    if (dirCreated !== undefined)
      safeRemoveDir(dirCreated);
  }
}
function hideWindowLinux(pid) {
  const list = spawn("wmctrl", ["-lp"], { stdio: ["ignore", "pipe", "ignore"], windowsHide: true });
  const chunks = [];
  list.stdout?.on("data", (c) => chunks.push(c));
  list.on("error", () => {});
  list.on("exit", () => {
    try {
      const ids = parseWmctrlList(Buffer.concat(chunks).toString("utf8"), pid);
      for (const id of ids) {
        const child = spawn("wmctrl", buildLinuxSkipTaskbarArgs(id), {
          stdio: "ignore",
          windowsHide: true
        });
        child.on("error", () => {});
      }
    } catch {}
  });
}
function buildMacosMiniaturizeArgs(pid) {
  const appleScript = `tell application "System Events" to set miniaturized of every window of ` + `(first process whose unix id is ${pid}) to true`;
  return ["-e", appleScript];
}
var macosHideWarned = false;
function warnMacosHideOnce(log, reason) {
  if (log === undefined || macosHideWarned)
    return;
  macosHideWarned = true;
  log(`[jet-hub] macOS 藏窗未生效（${reason}）—— 窗口会照常弹出，但不影响 captcha。` + "最常见原因是宿主未获 macOS「辅助功能」权限：系统设置 → 隐私与安全性 → 辅助功能 → 勾选宿主（通常需重启应用）。");
}
function hideWindowMacos(pid, log) {
  const child = spawn("osascript", buildMacosMiniaturizeArgs(pid), {
    stdio: "ignore",
    windowsHide: true
  });
  child.on("error", () => {
    warnMacosHideOnce(log, "osascript 不可用");
  });
  child.on("close", (code) => {
    if (code !== 0)
      warnMacosHideOnce(log, `osascript 退出码 ${code}`);
  });
}
function buildLinuxSkipTaskbarArgs(windowId) {
  return ["-i", "-r", windowId, "-b", "add,skip_taskbar"];
}
function parseWmctrlList(output, pid) {
  const ids = [];
  for (const raw of output.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "")
      continue;
    const fields = line.split(/\s+/, 5);
    if (fields.length < 3)
      continue;
    const id = fields[0] ?? "";
    if (!/^0x[0-9a-f]+$/i.test(id))
      continue;
    const linePid = Number(fields[2]);
    if (!Number.isInteger(linePid) || linePid !== pid)
      continue;
    ids.push(id);
  }
  return ids;
}

class CdpConnection {
  ws;
  nextId = 0;
  pending = new Map;
  listeners = new Set;
  constructor(ws) {
    this.ws = ws;
    ws.addEventListener("message", (event) => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (message.id === undefined) {
        if (typeof message.method === "string") {
          this.dispatch({
            method: message.method,
            params: message.params ?? {},
            ...message.sessionId === undefined ? {} : { sessionId: message.sessionId }
          });
        }
        return;
      }
      const slot = this.pending.get(message.id);
      if (slot === undefined)
        return;
      this.pending.delete(message.id);
      if (message.error !== undefined)
        slot.reject(new Error(JSON.stringify(message.error)));
      else
        slot.resolve(message.result);
    });
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  dispatch(event) {
    for (const listener of [...this.listeners]) {
      try {
        listener(event);
      } catch {}
    }
  }
  send(method, params = {}, timeoutMs = 30000, sessionId) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      try {
        this.ws.send(JSON.stringify(sessionId === undefined ? { id, method, params } : { id, method, params, sessionId }));
      } catch (error) {
        this.pending.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP ${method} 超时（${timeoutMs}ms）`));
        }
      }, timeoutMs);
      timer.unref?.();
    });
  }
  close() {
    try {
      this.ws.close();
    } catch {}
  }
}
var sleep = (ms) => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms);
  timer.unref?.();
});
async function pickFreePort() {
  for (let attempt = 0;attempt < 40; attempt += 1) {
    const candidate = 9300 + Math.floor(Math.random() * 500);
    if (await isPortFree(candidate))
      return candidate;
  }
  return 9300 + Math.floor(Math.random() * 500);
}
function isPortFree(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    try {
      server.listen(port, "127.0.0.1");
    } catch {
      resolve(false);
    }
  });
}

class ChromiumSession {
  options;
  child;
  ws;
  cdp;
  profileDir;
  port = 0;
  starting;
  spawnFailure;
  log;
  constructor(options = {}) {
    this.options = options;
    this.log = options.log;
  }
  get ready() {
    return this.cdp !== undefined && this.ws?.readyState === 1;
  }
  get debugPort() {
    return this.port;
  }
  get pid() {
    return this.child?.pid;
  }
  get userDataDir() {
    return this.profileDir;
  }
  get exited() {
    return this.child === undefined && this.spawnFailure !== undefined;
  }
  get socket() {
    return this.ws;
  }
  set socket(value) {
    this.ws = value;
  }
  async start() {
    if (this.ready)
      return;
    if (this.starting !== undefined) {
      await this.starting;
      return;
    }
    const task = this.launch().finally(() => {
      this.starting = undefined;
    });
    this.starting = task;
    await task;
  }
  async launch() {
    const label = this.options.label ?? "browser";
    const envName = this.options.overrideEnvName ?? "ZCODE_CHROME_PATH";
    const executable = this.options.executablePath ?? findBrowserExecutable();
    if (executable === undefined) {
      throw new BrowserDeploymentError(`${label}: 找不到可用的浏览器${this.options.notFoundHint ?? ""}。` + browserNotFoundMessage(process.platform, envName, {
        tried: browserCandidates().filter((p) => p.length > 0 && isAbsolute(p)),
        overrideValue: process.env[envName]
      }), "browser-not-found");
    }
    if (isEdgeExecutable(executable)) {
      const edgeLabel = this.options.edgeLabel ?? label;
      this.log?.(`[jet-hub] ${edgeLabel} 未检测到 Chrome/Chromium，改用系统 Edge（msedge.exe）产出 —— ` + `若 Edge 异常导致 captcha 失败，可安装 Chrome/Chromium 或用 ${envName} 指定其它浏览器。`);
    }
    this.spawnFailure = undefined;
    this.profileDir = mkdtempSync(join5(tmpdir(), this.options.profilePrefix ?? "chromium-session-"));
    this.port = this.options.debugPort ?? await pickFreePort();
    const hide = this.options.hideWindow !== false;
    this.child = spawn(executable, [
      `--remote-debugging-port=${this.port}`,
      `--user-data-dir=${this.profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-sync",
      "--disable-features=Translate",
      "--lang=zh-CN",
      `--window-size=${this.options.windowSize ?? "1280,900"}`,
      ...hide ? ["--window-position=-32000,-32000"] : [],
      ...this.options.initialUrl !== undefined ? [this.options.initialUrl] : [],
      ...this.options.extraArgs ?? []
    ], {
      stdio: "ignore",
      windowsHide: hide,
      detached: process.platform !== "win32"
    });
    const child = this.child;
    child.once("error", (error) => {
      this.spawnFailure = new BrowserDeploymentError(`${label}: 浏览器无法启动（${executable}）：${error.message}` + `。可安装 Chrome/Chromium，或用 ${envName} 指定其它 chromium 内核浏览器。`, "browser-spawn-failed");
    });
    child.once("exit", (code, signal) => {
      if (this.child !== child)
        return;
      this.child = undefined;
      const how = signal !== null && signal !== undefined ? `signal=${signal}` : `code=${String(code)}`;
      this.spawnFailure ??= new BrowserDeploymentError(`${label}: 浏览器进程异常退出（${executable}，${how}）` + `。请重试，或用 ${envName} 指定其它 chromium 内核浏览器。` + (code === 0 ? "（退出码 0 = 该 exe 启动了别的进程后自行退出，属不支持的封装形态，如 Chrome++）" : ""), "browser-spawn-failed");
    });
    const timeoutMs = this.options.readyTimeoutMs ?? 30000;
    const deadline = Date.now() + timeoutMs;
    let debuggerUrl;
    while (Date.now() < deadline) {
      if (this.spawnFailure !== undefined) {
        const failure = this.spawnFailure;
        this.kill();
        throw failure;
      }
      try {
        const response = await fetch(`http://127.0.0.1:${this.port}/json/version`, {
          signal: AbortSignal.timeout(2000)
        });
        if (response.ok) {
          const version = await response.json();
          if (typeof version.webSocketDebuggerUrl === "string") {
            debuggerUrl = version.webSocketDebuggerUrl;
            break;
          }
        }
      } catch {}
      await sleep(300);
    }
    if (debuggerUrl === undefined) {
      this.kill();
      throw this.spawnFailure ?? new BrowserDeploymentError(`${label}: 浏览器调试端口未就绪（${timeoutMs}ms 超时）` + `。可换一个 chromium 内核浏览器，或用 ${envName} 指定。`, "browser-spawn-failed");
    }
    if (!debuggerUrl.includes(`:${this.port}/`)) {
      this.kill();
      throw new Error(`${label}: 调试端口 ${this.port} 应答的不是本实例（${debuggerUrl}）—— ` + "疑似端口被其它 chromium 占用，已放弃以避免泄漏");
    }
    const ws = new WebSocket(debuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", () => resolve(), { once: true });
      ws.addEventListener("error", () => reject(new Error(`${label}: 连接浏览器调试端口失败`)), { once: true });
    });
    this.ws = ws;
    this.cdp = new CdpConnection(ws);
    if (hide && this.child?.pid !== undefined)
      hideWindowFromTaskbar(this.child.pid, this.log);
  }
  kill() {
    try {
      this.cdp?.close();
    } catch {}
    try {
      this.ws?.close();
    } catch {}
    this.cdp = undefined;
    this.ws = undefined;
    this.killProcessTree();
  }
  killProcessTree() {
    const child = this.child;
    this.child = undefined;
    if (child === undefined || child.pid === undefined)
      return;
    const pid = child.pid;
    if (process.platform === "win32") {
      try {
        spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], {
          stdio: "ignore",
          windowsHide: true,
          timeout: 1e4
        });
      } catch {}
      try {
        child.kill();
      } catch {}
      return;
    }
    try {
      process.kill(-pid, "SIGKILL");
    } catch {
      try {
        child.kill("SIGKILL");
      } catch {}
    }
  }
  dispose() {
    this.kill();
    const dir = this.profileDir;
    this.profileDir = undefined;
    if (dir === undefined)
      return;
    const attempts = [0, 100, 500, 1500];
    const tryRemove = (index) => {
      if (index >= attempts.length)
        return;
      const delay = attempts[index];
      const run = () => {
        try {
          rmSync(dir, { recursive: true, force: true });
        } catch {
          tryRemove(index + 1);
        }
      };
      if (delay === 0)
        run();
      else
        setTimeout(run, delay).unref?.();
    };
    tryRemove(0);
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-browser-login.js
var MONKEYCODE_SESSION_COOKIE_NAME = "monkeycode_ai_session";
var MONKEYCODE_BROWSER_LOGIN_TIMEOUT_MS = 240000;
var MONKEYCODE_BROWSER_LOGIN_POLL_MS = 500;
var CDP_COOKIE_TIMEOUT_MS = 15000;
function normalizeTimeoutMs(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return MONKEYCODE_BROWSER_LOGIN_TIMEOUT_MS;
  }
  return Math.min(Math.max(Math.trunc(value), 1000), 600000);
}
function isMonkeycodeDomain(domain, hostnames) {
  if (typeof domain !== "string")
    return false;
  const normalized = (domain.startsWith(".") ? domain.slice(1) : domain).toLowerCase();
  return hostnames.some((host) => normalized === host || normalized.endsWith(`.${host}`));
}
function monkeycodeLoginHostnamesOf(product) {
  try {
    return [new URL(product.platformBaseUrl).hostname.toLowerCase()];
  } catch {
    return ["monkeycode-ai.com"];
  }
}
async function readMonkeycodeSessionCookieViaCdp(session, hostnames = ["monkeycode-ai.com"]) {
  const cdp = session.cdp;
  if (cdp === undefined)
    return;
  let result;
  try {
    result = await cdp.send("Storage.getCookies", {}, CDP_COOKIE_TIMEOUT_MS);
  } catch {
    return;
  }
  const cookies = result?.cookies;
  if (!Array.isArray(cookies))
    return;
  for (const entry of cookies) {
    if (entry === null || typeof entry !== "object")
      continue;
    const cookie = entry;
    if (cookie.name !== MONKEYCODE_SESSION_COOKIE_NAME)
      continue;
    if (typeof cookie.value !== "string" || cookie.value.length === 0)
      continue;
    if (!isMonkeycodeDomain(cookie.domain, hostnames))
      continue;
    return cookie.value;
  }
  return;
}

class ChromiumCookieLogin {
  session;
  closed = false;
  defaultTimeoutMs;
  sleep;
  now;
  pollIntervalMs;
  log;
  read;
  constructor(session, deps, defaultTimeoutMs, hostnames) {
    this.session = session;
    this.defaultTimeoutMs = defaultTimeoutMs;
    this.sleep = deps.sleep ?? sleep;
    this.now = deps.now ?? Date.now;
    this.pollIntervalMs = deps.pollIntervalMs ?? MONKEYCODE_BROWSER_LOGIN_POLL_MS;
    this.log = deps.log;
    this.read = async () => {
      if (this.closed || this.session.exited)
        return;
      const readCookie = deps.readCookie;
      if (readCookie !== undefined)
        return await readCookie(this.session);
      return await readMonkeycodeSessionCookieViaCdp(this.session, hostnames);
    };
  }
  close() {
    if (this.closed)
      return;
    this.closed = true;
    try {
      this.session.dispose();
    } catch {}
  }
  async waitForSessionCookie(timeoutMs = this.defaultTimeoutMs) {
    const deadline = this.now() + normalizeTimeoutMs(timeoutMs);
    while (this.now() < deadline) {
      if (this.closed)
        return;
      const value = await this.read();
      if (value !== undefined)
        return value;
      if (this.session.exited) {
        this.log?.("[monkeycode] 浏览器窗口已关闭，停止等待登录");
        return;
      }
      await this.sleep(this.pollIntervalMs);
    }
    return;
  }
}
async function createChromiumMonkeycodeLogin(deps = {}) {
  const product = deps.product ?? MONKEYCODE;
  const executable = deps.executablePath ?? (deps.resolveBrowser ?? findBrowserExecutable)();
  if (executable === undefined || executable.length === 0) {
    throw new BrowserDeploymentError("MonkeyCode: 找不到可用的浏览器（网页版登录需要本机有一个 Chromium 内核浏览器）。" + browserNotFoundMessage(deps.platform ?? process.platform, "ZCODE_CHROME_PATH", {
      tried: browserCandidates({ platform: deps.platform }).filter((candidate) => candidate.length > 0 && isAbsolute2(candidate)),
      overrideValue: process.env.ZCODE_CHROME_PATH
    }), "browser-not-found");
  }
  const sessionOptions = {
    executablePath: executable,
    hideWindow: false,
    windowSize: "1024,800",
    profilePrefix: "monkeycode-login-",
    initialUrl: product.platformBaseUrl,
    label: "MonkeyCode",
    notFoundHint: "（网页版登录需要本机有一个 Chromium 内核浏览器）",
    ...deps.readyTimeoutMs === undefined ? {} : { readyTimeoutMs: deps.readyTimeoutMs },
    ...deps.log === undefined ? {} : { log: deps.log }
  };
  const session = await (deps.sessionFactory ?? ((options) => new ChromiumSession(options)))(sessionOptions);
  try {
    await session.start();
  } catch (error) {
    session.dispose();
    throw error;
  }
  return new ChromiumCookieLogin(session, deps, normalizeTimeoutMs(deps.timeoutMs), monkeycodeLoginHostnamesOf(product));
}
async function startMonkeycodeBrowserLogin(options = {}) {
  const product = options.product ?? MONKEYCODE;
  const timeoutMs = normalizeTimeoutMs(options.timeoutMs);
  return await createChromiumMonkeycodeLogin({
    product,
    timeoutMs,
    ...options.sessionFactory === undefined ? {} : { sessionFactory: options.sessionFactory },
    ...options.log === undefined ? {} : { log: options.log }
  });
}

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
  const createdAt = readNumber(value.created_at);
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
function readNumber(value) {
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
function baizhiFallbackModels() {
  return BAIZHI_FALLBACK_MODELS.map((model) => ({ ...model }));
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-credits.js
var BAIZHI_SESSION_COOKIE_NAME = "baizhi_session";
var BAIZHI_SL_SESSION_COOKIE_NAME = "sl-session";
function normalizeBaizhiCookie(raw) {
  return normalizeSessionCookie(raw, [BAIZHI_SESSION_COOKIE_NAME, BAIZHI_SL_SESSION_COOKIE_NAME], BAIZHI_SESSION_COOKIE_NAME);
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
function readNumber2(source, key) {
  if (source === undefined)
    return;
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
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
  const id = readNumber2(record, "id");
  const name = typeof record?.name === "string" ? record.name : undefined;
  return {
    ok: true,
    ...id === undefined ? {} : { userId: String(id) },
    ...name === undefined ? {} : { name }
  };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/astudio-product.js
var ASTUDIO_SESSION_DEAD_CODES = Object.freeze(new Set([1002, 1005, 80000]));
var ASTUDIO_FALLBACK_MODELS = Object.freeze([
  {
    id: "xopglm52",
    name: "GLM-5.2",
    contextWindow: 1e6,
    maxTokens: 128000,
    efforts: ["none", "high", "max"],
    defaultEffort: "high",
    supportsImage: false
  },
  {
    id: "astronclaw-auto",
    name: "Auto",
    contextWindow: 1e6,
    maxTokens: 384000,
    efforts: ["none", "high"],
    defaultEffort: "high",
    supportsImage: false
  },
  {
    id: "xopdsv4flash0731in",
    name: "DeepSeek-V4-Flash",
    contextWindow: 1e6,
    maxTokens: 384000,
    efforts: ["none", "high", "max"],
    defaultEffort: "high",
    supportsImage: false
  },
  {
    id: "xopdeepseekv4pro0813",
    name: "DeepSeek-V4-Pro",
    contextWindow: 1e6,
    maxTokens: 384000,
    efforts: ["none", "high", "max"],
    defaultEffort: "high",
    supportsImage: false
  },
  {
    id: "spark-x2.5",
    name: "Spark-X2.5",
    contextWindow: 262144,
    maxTokens: 256000,
    efforts: ["none", "high"],
    defaultEffort: "high",
    supportsImage: false
  },
  {
    id: "spark-x2.6-preview",
    name: "Spark-X2.6-Preview",
    contextWindow: 262144,
    maxTokens: 256000,
    efforts: ["none", "high"],
    defaultEffort: "high",
    supportsImage: false
  }
]);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/astudio.js
var ASTUDIO_WIRE_CODES = new Map([
  ["model_not_found", "model-not-found"],
  ["invalid_api_key", "auth"],
  ["apikey_not_found", "auth"],
  ["API_KEY_DISABLED", "client-outdated"],
  ["api_key_disabled", "client-outdated"],
  ["no_valid_authorization", "permission-denied"],
  ["permission_error", "permission-denied"],
  ["insufficient_quota", "quota"],
  ["quota_exceeded", "quota"],
  ["rate_limit_exceeded", "rate-limit"],
  ["context_length_exceeded", "context-window"]
]);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/officeace-auth.js
import { credentialRef as credentialRef4 } from "@deepseek-ai/dsh-credentials";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/expiry-sync.js
var KEEPALIVE_MAX_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
var EXPIRY_TOLERANCE_MS = 1000;
async function syncAccountExpiry(params) {
  const { pool, provider, credential, accessors, accountId, current, tag } = params;
  if (pool === undefined)
    return;
  try {
    let id = accountId;
    if (id === undefined || id.length === 0) {
      id = await pool.findAccountIdByCredential(provider, accessors.identityOf(credential));
    }
    if (id === undefined || id.length === 0)
      return;
    const expiresAt = accessors.expiresAtOf(credential);
    const refreshable = accessors.refreshableOf?.(credential);
    if (expiresAt === undefined && refreshable === undefined)
      return;
    const expiryChanged = expiresAt !== undefined && (current?.expiresAt === undefined || Math.abs(current.expiresAt - expiresAt) > EXPIRY_TOLERANCE_MS);
    const refreshableChanged = refreshable !== undefined && (current === undefined || current.refreshable !== refreshable);
    if (!expiryChanged && !refreshableChanged)
      return;
    await pool.updateAccount(id, {
      ...expiresAt === undefined ? {} : { expiresAt },
      ...refreshable === undefined ? {} : { refreshable }
    });
  } catch (error) {
    params.warn?.(`${tag} 凭据处理成功但回写账号池的有效期失败（不影响使用）：` + `${error instanceof Error ? error.message : String(error)}`);
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/login-failure.js
var NEEDS_EXTERNAL_ACTION = Symbol.for("dsh-providers-hub/loginNeedsExternalAction");

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/officeace-auth.js
var CLAW_BASE = "https://agentarts.cn-southwest-2.myhuaweicloud.com";
var REDIRECT_URI = `${CLAW_BASE}/v1/claw/auth/callback`;
var refreshInFlight = new Map;
var refreshQueues = new Map;
var lastClaimAt = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/officeace-credential-health.js
var rejections = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/qoder-credits.js
var QODER_CAMPAIGN_REFRESH_HOUR_UTC8 = 10;
var NOT_ACTIVATED_HINT = "该账号尚未在 Qoder 侧开通每日领取（每日 100 Credits）。" + "请先用 Qoder 官方客户端登录一次该账号，开通后再回来领取。";
var NOT_REFRESHED_YET_HINT = `今天的每日活动尚未刷新（每日 ${QODER_CAMPAIGN_REFRESH_HOUR_UTC8}:00（UTC+8）刷新），` + "当前看到的是昨天那一轮，请稍后再来领取。";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/minimax-product.js
var MINIMAX_FALLBACK_MODELS = [
  {
    id: "MiniMax-M3.1-Flash-Preview",
    name: "M3.1-Flash-Preview",
    contextWindow: 1e6,
    maxTokens: 128000,
    supportsImage: true,
    effortOptions: ["default", "low", "medium", "high", "xhigh", "max"],
    defaultEffort: "default",
    thinkingMode: "forced_on"
  },
  {
    id: "MiniMax-M3",
    name: "M3",
    contextWindow: 1e6,
    maxTokens: 128000,
    supportsImage: true,
    thinkingMode: "switchable"
  },
  {
    id: "MiniMax-M2.7-highspeed",
    name: "M2.7-highspeed",
    contextWindow: 200000,
    maxTokens: 128000,
    supportsImage: false,
    thinkingMode: "forced_on"
  },
  {
    id: "MiniMax-M2.7",
    name: "M2.7",
    contextWindow: 200000,
    maxTokens: 128000,
    supportsImage: false,
    thinkingMode: "forced_on"
  }
];
var MINIMAX = {
  id: "minimax",
  displayName: "MiniMax Code (中国版)",
  accountHost: "https://account.minimax.cn",
  apiHost: "https://agent.minimax.cn",
  region: "cn",
  buildEnv: "prod",
  clientId: "mcode-public",
  audience: "agent-backend",
  scope: "agent.default",
  defaultCredentialRef: "MINIMAX_ACCESS_TOKEN",
  fallbackModels: MINIMAX_FALLBACK_MODELS,
  maxImageBytesInline: 10 * 1024 * 1024,
  maxRequestBodyBytes: 64 * 1024 * 1024
};
var MINIMAX_INTL = {
  id: "minimaxintl",
  displayName: "MiniMax Code (国际版)",
  accountHost: "https://account.minimax.io",
  apiHost: "https://agent.minimax.io",
  region: "en",
  buildEnv: "prod",
  clientId: "mcode-public",
  audience: "agent-backend",
  scope: "agent.default",
  defaultCredentialRef: "MINIMAXINTL_ACCESS_TOKEN",
  fallbackModels: MINIMAX_FALLBACK_MODELS,
  maxImageBytesInline: 10 * 1024 * 1024,
  maxRequestBodyBytes: 64 * 1024 * 1024
};

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/minimax-credits.js
var MINIMAX_SIGNIN_STATUS = Object.freeze({
  Upcoming: 1,
  Claimable: 2,
  Claimed: 3,
  Disabled: 4
});
var MINIMAX_CLAIM_RESULT = Object.freeze({
  Claimed: 1,
  AlreadyClaimed: 2
});
var MINIMAX_PANEL_SCENE = Object.freeze({
  Unknown: 0,
  First: 1,
  Active: 2,
  Completed: 3,
  Broken: 4
});
var MINIMAX_SIGNIN_STATUS_VALUES = Object.values(MINIMAX_SIGNIN_STATUS);
var MINIMAX_PANEL_SCENE_VALUES = Object.values(MINIMAX_PANEL_SCENE);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/doubao-credits.js
init_doubao();

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/provider-runtime.js
var runtimes = new Map;

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/aggregate-expiry.js
var WIRED_EXPIRY_PROVIDERS = Object.freeze([
  "buddy",
  "workbuddy",
  "loomy",
  "codearts",
  "zcode",
  "lobsterai",
  "trae",
  "accio",
  "officeace",
  "modelscope",
  "autoclaw",
  "autoclawintl",
  "monkeycode",
  "monkeycodeintl",
  "baizhi",
  "marvis",
  "agnescode",
  "agnescodeintl",
  "today",
  "todayintl",
  "qoder",
  "qodercn",
  "astudio",
  "minimax",
  "minimaxintl",
  "magicrew",
  "magicrewintl",
  "doubao"
]);

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/aggregate-adapter.js
var AGGREGATE_PROVIDER = "aggregate";
var AGGREGATE_AUTO_MODEL = "auto";
var AGGREGATE_TTL_MS = 60000;
var AGGREGATE_CATALOG_TTL_MS = 60000;
var AGGREGATE_BACKGROUND_REFRESH_TIMEOUT_MS = 60000;
var AGGREGATE_CAPABILITY_TIMEOUT_MS = 3000;
var AGGREGATE_CAPABILITY_FAILURE_TTL_MS = 30000;
var AGGREGATE_CONTEXT_WINDOW_DEGRADED_TTL_MS = 30000;
var AGGREGATE_COLD_CONTEXT_WINDOW = 131072;
var AGGREGATE_FALLBACK_CONTEXT_WINDOW = 200000;

class AggregateAdapter extends LlmAdapter {
  ctx;
  options;
  catalog = [];
  catalogAt = 0;
  catalogRefreshInFlight = false;
  catalogRefreshTicket = 0;
  choiceCache = new Map;
  activeProviderByModel = new Map;
  capabilityCache = new Map;
  capabilityFailureCache = new Map;
  capabilityInFlight = new Map;
  contextWindowCache = new Map;
  constructor(ctx, options) {
    super();
    this.ctx = ctx;
    this.options = options;
  }
  providerInfo(provider) {
    return { id: provider, name: "聚合（跨渠道临期优先）" };
  }
  rejectedIn(canonicalId) {
    const table = this.options.rejections?.() ?? {};
    const byProvider = table[canonicalId];
    const out = new Set;
    if (byProvider === undefined)
      return out;
    for (const [provider, byRealId] of Object.entries(byProvider)) {
      for (const [realId, flag] of Object.entries(byRealId)) {
        if (flag === true)
          out.add(`${provider}\x00${realId}`);
      }
    }
    return out;
  }
  rejectedFor(virtual) {
    const table = this.options.rejections?.() ?? {};
    const byProvider = table[virtual.key];
    const out = new Set;
    if (byProvider === undefined)
      return out;
    for (const [provider, byRealId] of Object.entries(byProvider)) {
      const currentIds = new Set(virtual.candidates.filter((c) => c.provider === provider).map((c) => c.realId));
      let hasExact = false;
      for (const realId of currentIds) {
        if (byRealId[realId] === true) {
          out.add(`${provider}\x00${realId}`);
          hasExact = true;
        }
      }
      if (currentIds.size === 0)
        continue;
      if (hasExact)
        continue;
      const hasDrifted = Object.entries(byRealId).some(([, flag]) => flag === true);
      if (!hasDrifted)
        continue;
      this.ctx.logger?.warn?.(`[aggregate] ${virtual.key} 下 ${provider} 的拒绝记录已漂移` + `（记录里的 realId 不在当前候选 ${JSON.stringify([...currentIds])} 中）` + `⇒ **降级为渠道级拒绝**（该渠道在这个虚拟模型下全部候选都被拒）。` + `⚠️ 若这是误判，请在设置页「聚合」面板的该模型子列表里重新打开它` + `（那会**清掉该渠道的全部拒绝记录**，含已漂移的旧 id，故降级随即解除）。`);
      for (const realId of currentIds)
        out.add(`${provider}\x00${realId}`);
    }
    return out;
  }
  clearChoiceCache() {
    this.choiceCache.clear();
  }
  clearExpiryCache() {
    const probe = this.options.expiryProbe;
    probe?.clear?.();
  }
  activeProvider(canonicalId) {
    if (typeof canonicalId === "string" && canonicalId.length > 0) {
      return this.activeProviderByModel.get(canonicalId) ?? null;
    }
    return this.lastActiveProvider;
  }
  lastActiveProvider = null;
  async describeExpiryOrder(signal, force = false) {
    await this.ensureCatalog();
    signal?.throwIfAborted();
    const probe = this.expiryProbe();
    if (force)
      probe.clear?.();
    const out = {};
    for (const virtual of this.catalog) {
      for (const candidate of virtual.candidates) {
        if (!WIRED_EXPIRY_PROVIDERS.includes(candidate.provider))
          continue;
        if (Object.hasOwn(out, candidate.provider))
          continue;
        signal?.throwIfAborted();
        try {
          out[candidate.provider] = await probe(candidate.provider, signal);
        } catch (error) {
          if (isAbortLike(error, signal))
            throw error;
          out[candidate.provider] = UNUSABLE;
        }
      }
    }
    return out;
  }
  async describeCatalog(force = false, signal) {
    const catalog = await this.refreshCatalog(force, signal);
    const models = catalog.map((virtual) => {
      const rejected = this.rejectedFor(virtual);
      const candidates = virtual.candidates.map((candidate) => {
        const state = this.gateOf(virtual.key, candidate.provider, candidate.realId, rejected);
        return {
          provider: candidate.provider,
          realId: candidate.realId,
          realName: candidate.realName,
          price: candidate.price,
          viaPatch: candidate.via === "patch",
          rejected: state !== "allowed",
          state,
          expiryWired: WIRED_EXPIRY_PROVIDERS.includes(candidate.provider)
        };
      });
      const currentKeys = new Set(candidates.map((c) => `${c.provider}\x00${c.realId}`));
      const order = (this.options.order?.() ?? {})[virtual.key]?.filter((key) => currentKeys.has(key)) ?? [];
      return {
        canonicalId: virtual.key,
        name: this.nameOf(virtual),
        candidates,
        order
      };
    });
    return { models, orderMode: this.options.orderMode?.() === "manual" ? "manual" : "expiry" };
  }
  gateOf(canonicalId, provider, realId, degraded) {
    const rejectedSet = degraded ?? this.rejectedFor({
      key: canonicalId,
      candidates: [{ provider, realId }]
    });
    return resolveCandidateGate({
      rejected: rejectedSet.has(`${provider}\x00${realId}`),
      allowed: (this.options.allowed?.() ?? {})[canonicalId]?.[provider]?.[realId] === true,
      expiryWired: WIRED_EXPIRY_PROVIDERS.includes(provider)
    });
  }
  routingFingerprint() {
    const enabledKeys = (table) => {
      const parts = [];
      for (const [canonicalId, byProvider] of Object.entries(table)) {
        for (const [provider, byRealId] of Object.entries(byProvider)) {
          for (const [realId, flag] of Object.entries(byRealId)) {
            if (flag === true)
              parts.push(`${canonicalId}\x00${provider}\x00${realId}`);
          }
        }
      }
      return parts.sort();
    };
    const order = this.options.order?.() ?? {};
    const orderParts = Object.keys(order).sort().map((key) => `${key}=${order[key].join(",")}`);
    return [
      enabledKeys(this.options.rejections?.() ?? {}).join("\x01"),
      enabledKeys(this.options.allowed?.() ?? {}).join("\x01"),
      orderParts.join("\x02"),
      this.options.orderMode?.() === "manual" ? "manual" : "expiry"
    ].join("\x03");
  }
  manualRankOf(model) {
    if (model === AGGREGATE_AUTO_MODEL)
      return;
    if (this.options.orderMode?.() !== "manual")
      return;
    const order = (this.options.order?.() ?? {})[model];
    if (order === undefined || order.length === 0)
      return;
    const rank = new Map;
    for (const [index, key] of order.entries())
      if (!rank.has(key))
        rank.set(key, index);
    return (candidate) => rank.get(`${candidate.provider}\x00${candidate.realId}`);
  }
  async refreshCatalog(force = false, signal) {
    const now = this.options.now?.() ?? Date.now();
    if (!force && isCatalogFreshFor(AGGREGATE_PROVIDER, this.catalogAt, now, this.options.catalogTtlMs ?? AGGREGATE_CATALOG_TTL_MS)) {
      return this.catalog;
    }
    signal?.throwIfAborted();
    const providers = this.providerIds();
    const catalogs = {};
    for (const provider of providers) {
      try {
        catalogs[provider] = await this.ctx.llm.listModels(provider);
      } catch (error) {
        signal?.throwIfAborted();
        if (isAbortLike(error, signal))
          throw error;
        this.ctx.logger?.warn?.(`[aggregate] 读取 ${provider} 目录失败，本次跳过该渠道：${String(error)}`);
      }
      signal?.throwIfAborted();
    }
    const previousIds = [AGGREGATE_AUTO_MODEL, ...this.catalog.map((m) => m.key)];
    const derived = buildVirtualModels(catalogs);
    const changed = !this.sameCatalogAs(derived);
    this.catalog = derived;
    this.catalogAt = now;
    this.capabilityCache.clear();
    this.contextWindowCache.clear();
    this.capabilityFailureCache.clear();
    this.capabilityInFlight.clear();
    await this.maintainProviderClosedState(previousIds);
    if (changed)
      this.onCatalogLanded();
    return this.catalog;
  }
  onCatalogLanded() {
    try {
      this.options.onCatalogLanded?.();
    } catch (error) {
      this.ctx.logger?.warn?.(`[aggregate] 广播目录变更失败（目录已落地，不影响可用性）：${String(error)}`);
    }
  }
  sameCatalogAs(next) {
    if (next.length !== this.catalog.length)
      return false;
    for (let i = 0;i < next.length; i += 1) {
      const a = next[i];
      const b = this.catalog[i];
      if (a.key !== b.key || a.name !== b.name)
        return false;
      if (a.candidates.length !== b.candidates.length)
        return false;
      for (let j = 0;j < a.candidates.length; j += 1) {
        const ca = a.candidates[j];
        const cb = b.candidates[j];
        if (ca.provider !== cb.provider || ca.realId !== cb.realId)
          return false;
        if (ca.realName !== cb.realName || ca.price !== cb.price || ca.via !== cb.via)
          return false;
      }
    }
    return true;
  }
  async maintainProviderClosedState(previousIds) {
    const readDisabled = this.options.accountPool.listDisabledModels;
    if (typeof readDisabled !== "function")
      return;
    const disabled = readDisabled.call(this.options.accountPool, AGGREGATE_PROVIDER);
    const hasAnyDisabled = Object.values(disabled).some((flag) => flag === true);
    if (!hasAnyDisabled)
      return;
    const closedWholeProvider = previousIds.length > 0 && previousIds.every((id) => disabled[id] === true);
    if (!closedWholeProvider)
      return;
    const missing = [AGGREGATE_AUTO_MODEL, ...this.catalog.map((m) => m.key)].filter((id) => disabled[id] !== true);
    if (missing.length === 0)
      return;
    const writeDisabled = this.options.accountPool.setModelsDisabled;
    if (typeof writeDisabled !== "function")
      return;
    try {
      await writeDisabled.call(this.options.accountPool, AGGREGATE_PROVIDER, missing);
    } catch (error) {
      this.ctx.logger?.warn?.(`[aggregate] 补写「整个 provider 已关闭」的黑名单失败（下次目录推导会再试）：${String(error)}`);
    }
  }
  static AGGREGATE_CHANNELS = Object.freeze([
    "codearts",
    "buddy",
    "workbuddy",
    "lobsterai",
    "qoder",
    "qodercn",
    "trae",
    "cline",
    "loomy",
    "raccoon",
    "minimax",
    "minimaxintl",
    "gemini",
    "zcode",
    "opencode",
    "modelscope",
    "qiniu",
    "monkeycode",
    "monkeycodeintl",
    "baizhi",
    "agnescode",
    "agnescodeintl",
    "today",
    "todayintl",
    "officeace",
    "accio",
    "autoclaw",
    "autoclawintl",
    "astudio",
    "codely",
    "magicrew",
    "magicrewintl",
    "marvis",
    "doubao"
  ]);
  providerIds() {
    let alive;
    try {
      alive = new Set(this.ctx.llm.listProviders().map((info) => info.id));
    } catch {
      alive = new Set;
    }
    return AggregateAdapter.AGGREGATE_CHANNELS.filter((id) => alive.has(id) && id !== AGGREGATE_PROVIDER && id !== "jet-hub-auto");
  }
  async listModels(provider) {
    if (this.options.accountPool.providerClosedFor?.(AGGREGATE_PROVIDER) === true)
      return [];
    const models = await this.catalogForListModels();
    const disabled = this.options.accountPool.disabledModelsFor(AGGREGATE_PROVIDER);
    const entries = [];
    if (!disabled.has(AGGREGATE_AUTO_MODEL))
      entries.push(this.autoModelInfo());
    for (const model of models) {
      if (disabled.has(model.key))
        continue;
      if (this.isAllDefaultsUnopened(model))
        continue;
      const contextWindow = this.cachedContextWindowOf(model.key);
      const badge = this.pickerBadgeOf(model);
      const entry = {
        provider,
        id: model.key,
        name: this.nameOf(model),
        ...badge === undefined ? {} : { badge },
        inputModalities: ["text", "image"],
        ...contextWindow === undefined ? {} : { contextWindow }
      };
      entries.push(entry);
    }
    return entries;
  }
  async catalogForListModels() {
    const now = this.options.now?.() ?? Date.now();
    if (isCatalogFreshFor(AGGREGATE_PROVIDER, this.catalogAt, now, this.options.catalogTtlMs ?? AGGREGATE_CATALOG_TTL_MS)) {
      return this.catalog;
    }
    this.startBackgroundCatalogRefresh();
    return this.catalog;
  }
  startBackgroundCatalogRefresh() {
    if (this.catalogRefreshInFlight)
      return;
    this.catalogRefreshInFlight = true;
    const ticket = ++this.catalogRefreshTicket;
    const releaseIfCurrent = () => {
      if (this.catalogRefreshTicket !== ticket)
        return;
      this.catalogRefreshInFlight = false;
    };
    const budgetMs = this.options.backgroundRefreshTimeoutMs ?? AGGREGATE_BACKGROUND_REFRESH_TIMEOUT_MS;
    withBackgroundDeadline(this.refreshCatalog(), budgetMs).then(() => {
      releaseIfCurrent();
    }, (error) => {
      if (isBackgroundDeadlineError(error)) {
        this.ctx.logger?.warn?.(`[aggregate] 后台刷新目录超过 ${budgetMs}ms 仍未返回，本轮放弃等待` + "（保留当前已知目录；上游若稍后返回，其结果仍会被采用并广播）");
      } else {
        this.ctx.logger?.warn?.(`[aggregate] 后台刷新目录失败（不影响本次目录播报）：${String(error)}`);
      }
      releaseIfCurrent();
    });
  }
  isAllDefaultsUnopened(model) {
    if (model.candidates.length === 0)
      return false;
    const rejected = this.rejectedFor(model);
    return model.candidates.every((candidate) => this.gateOf(model.key, candidate.provider, candidate.realId, rejected) === "default-rejected");
  }
  listAllModels() {
    return [
      { id: AGGREGATE_AUTO_MODEL, name: this.autoModelInfo().name },
      ...this.catalog.map((model) => ({ id: model.key, name: this.nameOf(model) }))
    ];
  }
  autoModelInfo() {
    return {
      provider: AGGREGATE_PROVIDER,
      id: AGGREGATE_AUTO_MODEL,
      name: "Auto（聚合 · 跨渠道）",
      description: "不指定模型：在所有渠道的所有可用模型里挑积分最快作废的那个。",
      inputModalities: ["text", "image"]
    };
  }
  nameOf(model) {
    return model.name;
  }
  catalogReadyForBulkWrite() {
    if (this.catalogAt === 0 || this.catalog.length === 0) {
      return {
        ready: false,
        reason: this.catalogAt === 0 ? "聚合目录尚未成功推导过（冷启动 / 上游目录读取尚未返回）" : "聚合目录当前为空"
      };
    }
    return { ready: true };
  }
  pickerBadgeOf(model) {
    const rejected = this.rejectedFor(model);
    const prices = model.candidates.filter((candidate) => this.gateOf(model.key, candidate.provider, candidate.realId, rejected) === "allowed").map((candidate) => candidate.price).filter((price) => Number.isFinite(price));
    if (prices.length === 0)
      return;
    const best = Math.min(...prices);
    return { text: `最低 ${best === 0 ? "免费" : `x${best}`}`, tone: "neutral" };
  }
  async resolveModel(provider, model, signal) {
    signal?.throwIfAborted();
    if (this.catalog.length === 0) {
      this.startBackgroundCatalogRefresh();
      return this.coldModelInfo(provider, model);
    }
    if (model === AGGREGATE_AUTO_MODEL) {
      const info = this.autoModelInfo();
      return {
        provider,
        id: model,
        name: info.name,
        ...info.description === undefined ? {} : { description: info.description },
        inputModalities: ["text", "image"],
        context: { contextWindow: await this.contextWindowFor(model, this.autoCandidates(), signal) },
        reasoning: aggregateReasoningInfo()
      };
    }
    const virtual = this.catalog.find((entry) => entry.key === model);
    if (virtual === undefined) {
      const available = this.catalog.slice(0, 5).map((entry) => entry.key).join("、");
      throw new LlmError4(`aggregate: 未知模型「${model}」。当前可用：auto${available === "" ? "" : `、${available}`}` + "（完整清单见模型选择器里的「聚合（跨渠道临期优先）」分组）", "INVALID_REQUEST");
    }
    return {
      provider,
      id: model,
      name: this.nameOf(virtual),
      inputModalities: ["text", "image"],
      context: { contextWindow: await this.contextWindowFor(model, virtual.candidates, signal) },
      reasoning: aggregateReasoningInfo()
    };
  }
  coldModelInfo(provider, model) {
    return {
      provider,
      id: model,
      name: model === AGGREGATE_AUTO_MODEL ? this.autoModelInfo().name : canonicalDisplayName(model),
      inputModalities: ["text", "image"],
      context: { contextWindow: AGGREGATE_COLD_CONTEXT_WINDOW }
    };
  }
  autoCandidates() {
    const seen = new Set;
    const out = [];
    for (const virtual of this.catalog) {
      for (const candidate of virtual.candidates) {
        const key = `${candidate.provider}\x00${candidate.realId}`;
        if (seen.has(key))
          continue;
        seen.add(key);
        out.push({ provider: candidate.provider, realId: candidate.realId });
      }
    }
    return out;
  }
  async ensureCatalog(signal) {
    if (this.catalog.length === 0)
      await this.refreshCatalog(false, signal);
  }
  expiryProbe() {
    return this.options.expiryProbe ?? (() => Promise.resolve(UNUSABLE));
  }
  async prepareCall(_provider, model, signal) {
    await this.ensureCatalog(signal);
    const resolved = await this.resolveModel(AGGREGATE_PROVIDER, model, signal);
    const targets = await this.candidatesFor(model, signal);
    if (targets.length === 0) {
      throw new LlmError4(`aggregate: 「${model}」当前没有任何可用候选（渠道被关闭、模型被关、` + "所有渠道都无可用账号，或该模型的候选在聚合面板里未参与轮换）。" + "请在 Jet Hub 设置页的「聚合」面板里检查各候选是否参与轮换" + "（无临期积分的候选默认不参与，可逐条打开），" + "或换用「聚合（跨渠道临期优先）」分组下的其它模型、或直连对应渠道使用该模型。", "MISSING_CREDENTIAL");
    }
    const imageTargets = targets.filter((target) => target.imageCapable);
    return {
      model: {
        ...resolved,
        name: `${resolved.name} · ${targets[0].provider}`,
        description: `聚合路由：首选 ${targets[0].provider}（临期最早）；失败会按候选序自动切换`
      },
      stream: (options) => {
        const hasImage = options.messages.some((message) => contentHasImage(message.content));
        if (!hasImage)
          return this.dispatch(targets, options, model);
        if (imageTargets.length === 0) {
          throw new LlmError4(`aggregate: 「${model}」的候选渠道都不支持图片输入。` + "请换一个支持图片的模型，或去掉图片后重试。", "INVALID_REQUEST");
        }
        this.ctx.logger?.warn?.(`[aggregate] 带图请求：改用支持图片的 ${imageTargets.length} 个候选` + `（共 ${targets.length} 个），首个为 ${imageTargets[0].provider}（${imageTargets[0].realId}）`);
        return this.dispatch(imageTargets, options, model);
      }
    };
  }
  async candidatesFor(model, signal) {
    await this.ensureCatalog();
    signal?.throwIfAborted();
    const now = this.options.now?.() ?? Date.now();
    const ttl = this.options.ttlMs ?? AGGREGATE_TTL_MS;
    const cacheKey = `${model}\x00${this.routingFingerprint()}`;
    const cached = this.choiceCache.get(cacheKey);
    if (cached !== undefined && now - cached.at < ttl)
      return cached.targets;
    const probe = this.expiryProbe();
    const pool = [];
    if (model === AGGREGATE_AUTO_MODEL) {
      for (const virtual of this.catalog) {
        const rejected = this.rejectedFor(virtual);
        for (const candidate of virtual.candidates) {
          if (this.gateOf(virtual.key, candidate.provider, candidate.realId, rejected) !== "allowed")
            continue;
          pool.push({ provider: candidate.provider, realId: candidate.realId, expiry: NEVER, price: candidate.price });
        }
      }
    } else {
      const virtual = this.catalog.find((entry) => entry.key === model);
      if (virtual === undefined)
        return [];
      const rejected = this.rejectedFor(virtual);
      for (const candidate of virtual.candidates) {
        if (this.gateOf(virtual.key, candidate.provider, candidate.realId, rejected) !== "allowed")
          continue;
        pool.push({ provider: candidate.provider, realId: candidate.realId, expiry: NEVER, price: candidate.price });
      }
    }
    const available = await this.availableByModel(pool, signal);
    const usable = pool.filter((candidate) => {
      if (available.get(candidate) !== false)
        return true;
      candidate.expiry = UNUSABLE;
      return false;
    });
    const seen = new Map;
    for (const candidate of usable) {
      if (!WIRED_EXPIRY_PROVIDERS.includes(candidate.provider)) {
        candidate.expiry = NEVER;
        continue;
      }
      let expiry = seen.get(candidate.provider);
      if (expiry === undefined) {
        try {
          expiry = await probe(candidate.provider, signal);
        } catch (error) {
          signal?.throwIfAborted();
          if (isAbortLike(error, signal))
            throw error;
          expiry = UNUSABLE;
        }
        seen.set(candidate.provider, expiry);
      }
      candidate.expiry = expiry;
    }
    signal?.throwIfAborted();
    const ranked = rankCandidates(pool, this.manualRankOf(model));
    const limit = maxAttemptsFor(this.catalog);
    const picked = model === AGGREGATE_AUTO_MODEL ? pickDiversified(ranked, limit) : ranked.slice(0, limit);
    const capabilities = await Promise.all(picked.map((candidate) => this.capabilityOf(candidate.provider, candidate.realId, signal)));
    const targets = picked.map((candidate, index) => {
      const capability = capabilities[index];
      return { ...candidate, efforts: capability.efforts, imageCapable: capability.imageCapable };
    });
    if (targets.length > 0)
      this.choiceCache.set(cacheKey, { at: now, targets });
    return targets;
  }
  async availableByModel(pool, signal) {
    const out = new Map;
    const accountPool = this.options.accountPool;
    if (typeof accountPool.getAvailableAccount !== "function")
      return out;
    for (const candidate of pool) {
      signal?.throwIfAborted();
      try {
        const available = await accountPool.getAvailableAccount(candidate.provider, candidate.realId);
        out.set(candidate, available !== null && available !== undefined);
      } catch (error) {
        if (isAbortLike(error, signal))
          throw error;
        out.set(candidate, true);
      }
    }
    return out;
  }
  async capabilityOf(provider, realId, signal) {
    const key = `${provider}\x00${realId}`;
    const cached = this.capabilityCache.get(key);
    if (cached !== undefined)
      return cached;
    const now = this.options.now?.() ?? Date.now();
    const failedAt = this.capabilityFailureCache.get(key);
    if (failedAt !== undefined) {
      const ttl = this.options.capabilityFailureTtlMs ?? AGGREGATE_CAPABILITY_FAILURE_TTL_MS;
      if (now - failedAt < ttl)
        return { efforts: [], imageCapable: false, resolved: false };
      this.capabilityFailureCache.delete(key);
    }
    const inFlight = this.capabilityInFlight.get(key);
    if (inFlight !== undefined)
      return await inFlight;
    const task = this.resolveCapability(provider, realId, key, now, signal);
    this.capabilityInFlight.set(key, task);
    try {
      return await task;
    } finally {
      if (this.capabilityInFlight.get(key) === task)
        this.capabilityInFlight.delete(key);
    }
  }
  async resolveCapability(provider, realId, key, now, signal) {
    try {
      const info = await this.resolveWithBudget(provider, realId, signal);
      const efforts = (info.reasoning?.efforts ?? []).map((effort) => String(effort.id)).filter((id) => id.length > 0);
      const capability = {
        efforts,
        imageCapable: info.inputModalities?.includes("image") === true,
        resolved: true,
        ...info.context === undefined ? {} : { contextWindow: info.context.contextWindow }
      };
      this.capabilityCache.set(key, capability);
      this.capabilityFailureCache.delete(key);
      return capability;
    } catch (error) {
      signal?.throwIfAborted();
      if (isAbortLike(error, signal))
        throw error;
      this.capabilityFailureCache.set(key, now);
      return { efforts: [], imageCapable: false, resolved: false };
    }
  }
  async resolveWithBudget(provider, realId, signal) {
    const budgetMs = this.options.capabilityTimeoutMs ?? AGGREGATE_CAPABILITY_TIMEOUT_MS;
    if (budgetMs <= 0)
      return this.ctx.llm.resolveModelInfo(provider, realId, signal);
    const controller = new AbortController;
    const composed = signal === undefined ? controller.signal : AbortSignal.any([signal, controller.signal]);
    let timedOut = false;
    let timer;
    const deadlineError = () => {
      const error = new Error(`aggregate: 候选 ${provider}/${realId} 的能力解析超过 ${budgetMs}ms（放弃等待，不取消用户请求）`);
      error.name = CAPABILITY_DEADLINE_NAME;
      return error;
    };
    const budget = new Promise((_resolve, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        reject(deadlineError());
        controller.abort();
      }, budgetMs);
      timer.unref?.();
    });
    try {
      const pending = this.ctx.llm.resolveModelInfo(provider, realId, composed);
      pending.catch(() => {});
      return await Promise.race([pending, budget]);
    } catch (error) {
      if (timedOut)
        throw deadlineError();
      throw error;
    } finally {
      if (timer !== undefined)
        clearTimeout(timer);
    }
  }
  cachedContextWindowOf(modelKey) {
    const remembered = this.contextWindowCache.get(modelKey);
    if (remembered === undefined)
      return;
    const now = this.options.now?.() ?? Date.now();
    const ttl = remembered.degraded ? this.options.contextWindowDegradedTtlMs ?? AGGREGATE_CONTEXT_WINDOW_DEGRADED_TTL_MS : this.options.catalogTtlMs ?? AGGREGATE_CATALOG_TTL_MS;
    if (now - remembered.at >= ttl) {
      this.contextWindowCache.delete(modelKey);
      return;
    }
    return remembered.window;
  }
  async contextWindowFor(modelKey, candidates, signal) {
    const now = this.options.now?.() ?? Date.now();
    const remembered = this.contextWindowCache.get(modelKey);
    if (remembered !== undefined) {
      const ttl = remembered.degraded ? this.options.contextWindowDegradedTtlMs ?? AGGREGATE_CONTEXT_WINDOW_DEGRADED_TTL_MS : this.options.catalogTtlMs ?? AGGREGATE_CATALOG_TTL_MS;
      if (now - remembered.at < ttl)
        return remembered.window;
      this.contextWindowCache.delete(modelKey);
    }
    const keyOf = (candidate) => `${candidate.provider}\x00${candidate.realId}`;
    const unique = new Map;
    for (const candidate of candidates) {
      if (!unique.has(keyOf(candidate)))
        unique.set(keyOf(candidate), candidate);
    }
    const picked = [...unique.values()].slice(0, maxAttemptsFor(this.catalog));
    const capabilities = await Promise.all(picked.map((candidate) => this.capabilityOf(candidate.provider, candidate.realId, signal)));
    let widest;
    let allResolved = true;
    for (const capability of capabilities) {
      if (!capability.resolved)
        allResolved = false;
      const window = capability.contextWindow;
      if (window !== undefined && (widest === undefined || window > widest))
        widest = window;
    }
    const resolved = widest ?? AGGREGATE_FALLBACK_CONTEXT_WINDOW;
    this.contextWindowCache.set(modelKey, { window: resolved, at: now, degraded: !allResolved });
    return resolved;
  }
  dispatch(targets, options, modelKey) {
    const self = this;
    return async function* () {
      let lastError;
      const openedBlocks = new Map;
      for (let index = 0;index < targets.length; index += 1) {
        const target = targets[index];
        let emitted = false;
        let pendingUsage;
        let pendingProvider;
        try {
          const hasNextCandidate = index + 1 < targets.length;
          const stream = hasNextCandidate ? bindAggregateDispatch(() => self.streamThrough(target, options)) : self.streamThrough(target, options);
          for await (const chunk of stream) {
            if (chunk.type === "finish" && chunk.reason.kind === "error") {
              const upstreamCode = chunk.reason.failure.code;
              const failure = chunk.reason.failure;
              const message = `aggregate: ${target.provider}（${target.realId}）上游失败` + `${describeFailure3(failure)}`;
              const code = typeof upstreamCode === "string" && upstreamCode.length > 0 ? upstreamCode : "SERVER";
              const accepted = {};
              const probe = (field, value) => {
                if (value === undefined)
                  return;
                try {
                  new LlmError4(message, code, { [field]: value });
                  Object.assign(accepted, { [field]: value });
                } catch {}
              };
              probe("status", failure.status);
              probe("providerRetryAfterMs", failure.providerRetryAfterMs);
              probe("requestId", typeof failure.requestId === "string" ? ProviderRequestId(failure.requestId) : undefined);
              lastError = new LlmError4(message, code, accepted);
              throw lastError;
            }
            if (chunk.type === "finish" && chunk.reason.kind === "aborted") {
              throw abortError();
            }
            if (chunk.type === "block-start") {
              openedBlocks.set(chunk.index, chunk.blockType);
            }
            if (!emitted && chunk.type === "usage") {
              pendingUsage = chunk;
              continue;
            }
            if (isVisibleContent(chunk)) {
              emitted = true;
              if (pendingUsage !== undefined) {
                yield pendingUsage;
                pendingUsage = undefined;
              }
              pendingProvider = target.provider;
            }
            yield chunk;
          }
          if (pendingUsage !== undefined)
            yield pendingUsage;
          if (pendingProvider !== undefined) {
            self.activeProviderByModel.set(modelKey, pendingProvider);
            self.lastActiveProvider = pendingProvider;
          }
          return;
        } catch (error) {
          lastError = error;
          if (isAbortLike(error, options.signal))
            throw error;
          if (emitted) {
            self.ctx.logger?.warn?.(`[aggregate] ${target.provider}（${target.realId}）在产出内容后失败，` + `不再切换候选（已产出的内容无法撤回）：${String(error)}`);
            throw error;
          }
          if (openedBlocks.size > 0) {
            const opened = [...openedBlocks.values()];
            self.ctx.logger?.warn?.(`[aggregate] ${target.provider}（${target.realId}）已开启 ` + `${JSON.stringify(opened)} 块后失败，不再切换候选` + `（BlockAssembler 对 block-start 按 index 幂等且不更新 blockType，` + `而下一个候选会开什么类型不可预知 ⇒ 切换可能把它的内容灌进错误类型的块）：` + `${String(error)}`);
            throw error;
          }
          if (index + 1 < targets.length) {
            self.ctx.logger?.warn?.(`[aggregate] ${target.provider}（${target.realId}）失败，切换下一个候选：${String(error)}`);
          }
        }
      }
      throw lastError ?? new LlmError4("aggregate: 所有候选都失败", "SERVER");
    }();
  }
  streamThrough(target, options) {
    const base = { ...options, provider: target.provider, model: target.realId };
    const requested = options.reasoningEffort;
    if (requested === undefined)
      return this.ctx.llm.stream(base);
    const requestedEffort = String(requested);
    if (target.efforts.length === 0) {
      return this.ctx.llm.stream({ ...base, reasoningEffort: undefined });
    }
    const mapped = translateReasoningEffort(requestedEffort, target.efforts);
    if (mapped.kind === "exact")
      return this.ctx.llm.stream(base);
    if (mapped.kind === "mapped") {
      return this.ctx.llm.stream({
        ...base,
        reasoningEffort: ReasoningEffortId(mapped.effort)
      });
    }
    return this.ctx.llm.stream({ ...base, reasoningEffort: undefined });
  }
  async* stream() {
    throw new LlmError4("aggregate: 请通过模型选择器使用", "INVALID_REQUEST");
  }
}
function maxAttemptsFor(models) {
  let longest = 1;
  for (const model of models) {
    if (model.candidates.length > longest)
      longest = model.candidates.length;
  }
  return Math.max(1, longest);
}
function aggregateReasoningInfo() {
  return {
    efforts: CANONICAL_REASONING_EFFORTS.map((effort) => ({
      id: ReasoningEffortId(effort),
      name: AGGREGATE_EFFORT_LABELS[effort] ?? effort
    })),
    defaultEffort: ReasoningEffortId("high")
  };
}
var AGGREGATE_EFFORT_LABELS = Object.freeze({
  none: "关闭思考",
  minimal: "最小",
  low: "低",
  medium: "中",
  high: "高",
  xhigh: "极高",
  max: "最大",
  ultra: "最强"
});
function isVisibleContent(chunk) {
  return chunk.type !== "block-start" && chunk.type !== "usage";
}
function describeFailure3(failure) {
  const parts = [];
  if (typeof failure.message === "string" && failure.message.length > 0)
    parts.push(failure.message);
  if (typeof failure.code === "string" && failure.code.length > 0)
    parts.push(`code=${failure.code}`);
  if (typeof failure.status === "number" && Number.isInteger(failure.status) && failure.status >= 100 && failure.status <= 599) {
    parts.push(`status=${failure.status}`);
  } else if (typeof failure.status === "number") {
    parts.push(`status=${String(failure.status)}（越界，已丢弃）`);
  }
  return parts.length === 0 ? "（上游未给出原因）" : `：${parts.join(" ")}`;
}
function abortError() {
  const error = new Error("aggregate: 请求已中止");
  error.name = "AbortError";
  error.code = "ABORTED";
  return error;
}
var BACKGROUND_DEADLINE_NAME = "AggregateCatalogDeadline";
var CAPABILITY_DEADLINE_NAME = "AggregateCapabilityDeadline";
function isBackgroundDeadlineError(error) {
  return error !== null && typeof error === "object" && error.name === BACKGROUND_DEADLINE_NAME;
}
function withBackgroundDeadline(work, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error(`aggregate: 后台目录刷新超过 ${ms}ms 仍未返回（放弃等待，不取消上游）`);
      error.name = BACKGROUND_DEADLINE_NAME;
      reject(error);
    }, ms);
    timer.unref?.();
    work.then((value) => {
      clearTimeout(timer);
      resolve(value);
    }, (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}
function isAbortLike(error, signal) {
  if (signal?.aborted === true)
    return true;
  if (error === null || typeof error !== "object")
    return false;
  const candidate = error;
  if (candidate.name === "AbortError" || candidate.code === "ABORTED")
    return true;
  const message = typeof candidate.message === "string" ? candidate.message : "";
  return /aborted request|HTTP_?499/i.test(message);
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode.js
import { createHmac } from "node:crypto";
function monkeycodeCredentialExpiresAtMs(credential) {
  const raw = credential.expires_at;
  if (typeof raw !== "string" || raw.length === 0)
    return;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0)
    return;
  return parsed > 1000000000000 ? parsed : parsed * 1000;
}
function isMonkeycodeExpired(credential) {
  const expiresAt = monkeycodeCredentialExpiresAtMs(credential);
  if (expiresAt === undefined)
    return false;
  return expiresAt <= Date.now();
}
function monkeycodeIdentityOf(credential) {
  const token = credential.access_token;
  return typeof token === "string" && token.length > 0 ? token : undefined;
}
function monkeycodeMessagesUrl(product = MONKEYCODE) {
  return `${product.gatewayBaseUrl}${product.gatewayMessagesPath}`;
}
function monkeycodeGatewaySignature(signingSecret, prompt) {
  const digest = createHmac("sha256", signingSecret).update(prompt, "utf8").digest("hex");
  return `v1=${digest}`;
}
function textOfBlock(block) {
  if (typeof block === "string")
    return block;
  if (typeof block !== "object" || block === null)
    return;
  const text = block.text;
  return typeof text === "string" ? text : undefined;
}
function firstTextOfContent(content) {
  if (typeof content === "string")
    return content;
  if (!Array.isArray(content))
    return;
  for (const block of content) {
    const text = textOfBlock(block);
    if (text !== undefined)
      return text;
  }
  return;
}
function monkeycodeSigningPrompt(payload) {
  if (typeof payload !== "object" || payload === null)
    return "";
  const body = payload;
  const system = body.system;
  if (typeof system === "string" && system.length > 0)
    return system;
  if (Array.isArray(system)) {
    const text = firstTextOfContent(system);
    if (text !== undefined)
      return text;
  }
  const instructions = body.instructions;
  if (Array.isArray(instructions)) {
    const parts = instructions.map((block) => firstTextOfContent(block) ?? textOfBlock(block) ?? "").filter((part) => part.length > 0);
    if (parts.length > 0)
      return parts.join(`
`);
  }
  const messages = body.messages;
  if (Array.isArray(messages)) {
    for (const message of messages) {
      if (typeof message !== "object" || message === null)
        continue;
      const candidate = message;
      if (candidate.role !== "system")
        continue;
      const text = firstTextOfContent(candidate.content);
      if (text !== undefined)
        return text;
    }
  }
  const input = body.input;
  if (Array.isArray(input)) {
    for (const message of input) {
      if (typeof message !== "object" || message === null)
        continue;
      const candidate = message;
      if (candidate.role !== "developer" && candidate.role !== "system")
        continue;
      const text = firstTextOfContent(candidate.content);
      if (text !== undefined)
        return text;
    }
  }
  return "";
}
function parseBodyQuietly(body) {
  try {
    return JSON.parse(body);
  } catch {
    return;
  }
}
function monkeycodeHeaders(credential, options = {}) {
  const product = options.product ?? MONKEYCODE;
  const headers = {
    "content-type": "application/json",
    accept: options.accept ?? "text/event-stream",
    "anthropic-version": product.anthropicVersion,
    "x-api-key": credential.access_token
  };
  const secret = credential.signing_secret;
  if (typeof secret !== "string" || secret.length === 0) {
    return headers;
  }
  const prompt = options.body === undefined ? "" : monkeycodeSigningPrompt(parseBodyQuietly(options.body));
  headers["X-OhMyAgent-Signature"] = monkeycodeGatewaySignature(secret, prompt);
  return headers;
}
function classifyMonkeycodeFailure(errorText, status) {
  if (status === 402)
    return "quota";
  if (status === 429)
    return "rate";
  if (status === 401 || status === 403)
    return "auth";
  const text = errorText.toLowerCase();
  if (text.includes("积分已耗尽") || text.includes("额度已耗尽"))
    return "quota";
  if (text.includes("insufficient") || text.includes("quota"))
    return "quota";
  if (text.includes("rate limit") || text.includes("too many requests"))
    return "rate";
  if (status >= 500)
    return "server";
  return "other";
}
function shouldRotateMonkeycodeAccount(failureClass) {
  return failureClass === "quota" || failureClass === "rate" || failureClass === "auth" || failureClass === "server";
}
function recordsMonkeycodeRateLimit(failureClass) {
  return failureClass === "quota" || failureClass === "rate";
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/minimax-messages.js
import { ToolCallId as ToolCallId2 } from "@deepseek-ai/dsh-llm";
function blockText(block) {
  if (block.type === "text")
    return block.text;
  if (block.type === "reasoning")
    return block.text;
  return "";
}
function serializeMinimaxMessages(messages, images) {
  const normalized = normalizeHarnessMessages(messages);
  const { keepCallIds, keepResultIds } = resolveToolPairing(normalized);
  const out = [];
  let pendingAssistant;
  let pendingToolResults = [];
  const commitPending = () => {
    if (pendingAssistant === undefined && pendingToolResults.length === 0)
      return;
    if (pendingAssistant !== undefined)
      out.push(pendingAssistant);
    if (pendingToolResults.length > 0) {
      out.push({ role: "user", content: pendingToolResults });
      pendingToolResults = [];
    }
    pendingAssistant = undefined;
  };
  for (const message of normalized) {
    if (message.role === "system")
      continue;
    const content = [];
    let blocks = 0;
    for (const block of message.content) {
      blocks++;
      if (block.type === "tool-call") {
        if (!keepCallIds.has(String(block.id)))
          continue;
        content.push({
          type: "tool_use",
          id: block.id,
          name: block.name,
          input: parseToolArguments(block.arguments)
        });
        continue;
      }
      const legacy = block;
      if (legacy.type === "tool-result") {
        if (!keepResultIds.has(String(legacy.toolCallId)))
          continue;
        pendingToolResults.push({
          type: "tool_result",
          tool_use_id: legacy.toolCallId,
          content: serializeToolResultContent(Array.isArray(legacy.content) ? legacy.content : [], images),
          ...legacy.isError === true ? { is_error: true } : {}
        });
        continue;
      }
      if (block.type === "image") {
        const ref = block.attachment;
        const attachmentId = typeof ref?.attachmentId === "string" ? ref.attachmentId : undefined;
        const inline = attachmentId === undefined ? undefined : images?.get(attachmentId);
        if (inline === undefined) {
          throw new Error("minimax: 图片未能内联（附件服务不可用或读取失败），" + "拒绝发出缺少图片的请求");
        }
        content.push({
          type: "image",
          source: {
            type: "base64",
            media_type: inline.mediaType,
            data: inline.data
          }
        });
        continue;
      }
      const text = blockText(block);
      if (text === "")
        continue;
      if (message.role === "assistant" && block.type === "reasoning") {
        continue;
      }
      content.push({ type: "text", text });
    }
    const isPureToolMessage = message.role !== "assistant" && content.length === 0 && blocks > 0;
    if (isPureToolMessage)
      continue;
    if (message.role === "assistant") {
      commitPending();
      if (content.length === 0)
        continue;
      pendingAssistant = { role: "assistant", content };
      continue;
    }
    commitPending();
    if (content.length > 0)
      out.push({ role: "user", content });
  }
  commitPending();
  return out;
}
function serializeToolResultContent(blocks, images) {
  const out = [];
  for (const block of blocks) {
    if (block.type === "image") {
      const ref = block.attachment;
      const attachmentId = typeof ref?.attachmentId === "string" ? ref.attachmentId : undefined;
      const inline = attachmentId === undefined ? undefined : images?.get(attachmentId);
      if (inline !== undefined) {
        out.push({
          type: "image",
          source: { type: "base64", media_type: inline.mediaType, data: inline.data }
        });
      }
      continue;
    }
    const text = blockText(block);
    if (text !== "")
      out.push({ type: "text", text });
  }
  return out;
}
function parseToolArguments(raw) {
  if (raw.trim() === "")
    return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
function mapMinimaxStopReason(reason) {
  const text = typeof reason === "string" ? reason : "";
  if (text === "tool_use")
    return { kind: "tool-calls" };
  if (text === "max_tokens")
    return { kind: "max-tokens" };
  if (text === "refusal")
    return { kind: "stop" };
  return { kind: "stop" };
}
function readMinimaxUsage(raw) {
  if (typeof raw !== "object" || raw === null)
    return {};
  const u = raw;
  const out = {};
  const input = nonNegativeInt(u.input_tokens);
  if (input !== undefined)
    out.inputTokens = input;
  const output = nonNegativeInt(u.output_tokens);
  if (output !== undefined)
    out.outputTokens = output;
  const cacheRead = readCacheTokenCount(u.cache_read_input_tokens);
  if (cacheRead !== undefined)
    out.cacheReadTokens = cacheRead;
  const cacheWrite = nonNegativeInt(u.cache_creation_input_tokens);
  if (cacheWrite !== undefined)
    out.cacheWriteTokens = cacheWrite;
  const details = u.output_tokens_details;
  if (typeof details === "object" && details !== null) {
    const thinking = nonNegativeInt(details.thinking_tokens);
    if (thinking !== undefined)
      out.reasoningTokens = thinking;
  }
  return out;
}
function nonNegativeInt(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : undefined;
}
async function* consumeMinimaxSse(options) {
  const reader = options.body.getReader();
  const decoder = new TextDecoder;
  let buffer = "";
  let eventName = "";
  const blocks = new Map;
  let stopReason;
  let usage = { inputTokens: 0, outputTokens: 0 };
  let sawAnyChunk = false;
  const droppedToolIndexes = new Set;
  let droppedAnyTool = false;
  let emittedToolCall = false;
  const dsmlFix = createDsmlMarkerNormalizer();
  let rawSample = "";
  const sampleRaw = (text) => {
    if (text === "" || rawSample.length >= 500)
      return;
    rawSample += text.slice(0, 500 - rawSample.length);
  };
  const processLine = async function* (rawLine) {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (line === "") {
      eventName = "";
      return;
    }
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
      return;
    }
    if (!line.startsWith("data:"))
      return;
    const data = line.slice(5).trim();
    if (data === "")
      return;
    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      return;
    }
    if (typeof parsed !== "object" || parsed === null)
      return;
    const frame = parsed;
    const type = typeof frame.type === "string" ? frame.type : eventName;
    if (type === "error") {
      const nested = frame.error;
      const record = typeof nested === "object" && nested !== null ? nested : undefined;
      const messageRaw = record?.message ?? frame.message;
      const message = typeof messageRaw === "string" && messageRaw !== "" ? messageRaw : "未知错误";
      const kindRaw = record?.type ?? frame.type;
      const kind = typeof kindRaw === "string" && kindRaw !== "" && kindRaw !== "error" ? `（${kindRaw}）` : "";
      const codeRaw = record?.code ?? frame.code;
      const code = typeof codeRaw === "number" || typeof codeRaw === "string" && codeRaw !== "" ? `（code=${String(codeRaw)}）` : "";
      throw new Error(`minimax: 流内错误${kind}：${message}${code}`);
    }
    if (type === "message_start") {
      const message = frame.message;
      if (typeof message === "object" && message !== null) {
        usage = { ...usage, ...readMinimaxUsage(message.usage) };
      }
      return;
    }
    if (type === "content_block_start") {
      const index = nonNegativeInt(frame.index) ?? 0;
      const block = frame.content_block;
      if (typeof block !== "object" || block === null)
        return;
      const b = block;
      const kind = b.type;
      if (kind === "thinking") {
        blocks.set(index, { type: "reasoning", text: "", toolArgs: "" });
        sawAnyChunk = true;
        yield { type: "block-start", index, blockType: "reasoning" };
      } else if (kind === "text") {
        blocks.set(index, { type: "text", text: "", toolArgs: "" });
        sawAnyChunk = true;
        yield { type: "block-start", index, blockType: "text" };
      } else if (kind === "tool_use") {
        const id = typeof b.id === "string" ? b.id : "";
        const name = typeof b.name === "string" ? b.name : "";
        if (!hasUsableToolName(name)) {
          droppedToolIndexes.add(index);
          droppedAnyTool = true;
          sawAnyChunk = true;
          return;
        }
        blocks.set(index, { type: "tool-call", text: "", toolId: id, toolName: name, toolArgs: "" });
        droppedToolIndexes.delete(index);
        sawAnyChunk = true;
        emittedToolCall = true;
        yield { type: "block-start", index, blockType: "tool-call" };
      }
      return;
    }
    if (type === "content_block_delta") {
      const index = nonNegativeInt(frame.index) ?? 0;
      const delta = frame.delta;
      if (typeof delta !== "object" || delta === null)
        return;
      const d = delta;
      const state = blocks.get(index);
      if (d.type === "text_delta" && typeof d.text === "string") {
        const fixedText = dsmlFix.push(d.text);
        if (state !== undefined)
          state.text += fixedText;
        if (fixedText.length > 0) {
          yield { type: "text-delta", index, text: fixedText };
        }
      } else if (d.type === "thinking_delta" && typeof d.thinking === "string") {
        if (state !== undefined)
          state.text += d.thinking;
        yield { type: "reasoning-delta", index, text: d.thinking };
      } else if (d.type === "input_json_delta" && typeof d.partial_json === "string") {
        if (droppedToolIndexes.has(index))
          return;
        if (state !== undefined)
          state.toolArgs += d.partial_json;
        yield {
          type: "tool-call-delta",
          index,
          id: ToolCallId2(state?.toolId ?? ""),
          ...state?.toolName !== undefined && state.toolName.length > 0 ? { name: state.toolName } : {},
          argumentsDelta: d.partial_json
        };
      }
      return;
    }
    if (type === "content_block_stop") {
      const index = nonNegativeInt(frame.index) ?? 0;
      const state = blocks.get(index);
      if (state === undefined && droppedToolIndexes.has(index)) {
        droppedToolIndexes.delete(index);
        return;
      }
      if (state === undefined)
        return;
      let block;
      if (state.type === "text") {
        const tail = dsmlFix.flush();
        if (tail.length > 0) {
          state.text += tail;
          yield { type: "text-delta", index, text: tail };
        }
        block = { type: "text", text: fixDsmlMarkers(state.text) };
      } else if (state.type === "reasoning") {
        block = { type: "reasoning", text: state.text };
      } else {
        if (!hasUsableToolName(state.toolName)) {
          blocks.delete(index);
          return;
        }
        block = {
          type: "tool-call",
          id: ToolCallId2(state.toolId ?? ""),
          name: state.toolName,
          arguments: state.toolArgs
        };
      }
      blocks.delete(index);
      yield { type: "block-end", index, block };
      return;
    }
    if (type === "message_delta") {
      const delta = frame.delta;
      if (typeof delta === "object" && delta !== null) {
        stopReason = delta.stop_reason;
      }
      usage = { ...usage, ...readMinimaxUsage(frame.usage) };
      return;
    }
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        if (buffer !== "") {
          const tail = buffer.split(`
`);
          buffer = "";
          for (const rawLine of tail)
            yield* processLine(rawLine);
        }
        break;
      }
      const piece = decoder.decode(value, { stream: true });
      sampleRaw(piece);
      buffer += piece;
      const lines = buffer.split(`
`);
      buffer = lines.pop() ?? "";
      for (const rawLine of lines)
        yield* processLine(rawLine);
    }
  } finally {
    await reader.cancel?.().catch(() => {});
    reader.releaseLock?.();
  }
  if (!sawAnyChunk) {
    const sample = rawSample.trim();
    throw new Error(`minimax: 模型未返回任何内容块${sample === "" ? "" : `（响应原文：${sample.slice(0, 500)}）`}`);
  }
  yield { type: "usage", usage };
  const mapped = mapMinimaxStopReason(stopReason);
  yield {
    type: "finish",
    reason: mapped.kind === "tool-calls" && droppedAnyTool && !emittedToolCall ? { kind: "max-tokens" } : mapped
  };
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-messages.js
var MONKEYCODE_DEFAULT_MAX_TOKENS = 4096;
var MONKEYCODE_MIN_THINKING_BUDGET = 1024;
function monkeycodeThinkingFor(effort) {
  if (effort === "none")
    return { type: "disabled" };
  if (effort === "low")
    return { type: "enabled", budgetTokens: 2048 };
  if (effort === "medium")
    return { type: "enabled", budgetTokens: 4096 };
  if (effort === "high")
    return { type: "enabled", budgetTokens: 8192 };
  return;
}
var MONKEYCODE_MAX_OUTPUT_TOKENS2 = 1048576;
function monkeycodeMaxTokensFor(maxTokens) {
  const raw = typeof maxTokens === "number" && Number.isFinite(maxTokens) && maxTokens > 0 ? Math.max(1, Math.floor(maxTokens)) : MONKEYCODE_DEFAULT_MAX_TOKENS;
  return Math.min(raw, MONKEYCODE_MAX_OUTPUT_TOKENS2);
}
function systemMessageText(messages) {
  for (const message of messages) {
    if (message.role !== "system")
      continue;
    const content = message.content;
    if (typeof content === "string") {
      if (content !== "")
        return content;
      continue;
    }
    if (!Array.isArray(content))
      continue;
    const text = content.map((block) => {
      if (typeof block === "string")
        return block;
      if (typeof block !== "object" || block === null)
        return "";
      const candidate = block;
      return typeof candidate.text === "string" ? candidate.text : "";
    }).join("");
    if (text !== "")
      return text;
  }
  return;
}
function buildMonkeycodeMessagesPayload(options) {
  const maxTokens = monkeycodeMaxTokensFor(options.maxTokens);
  const payload = {
    model: options.model,
    max_tokens: maxTokens,
    stream: true,
    messages: serializeMonkeycodeMessages(options.messages, options.images)
  };
  const system = options.system !== undefined && options.system !== "" ? options.system : systemMessageText(options.messages);
  if (system !== undefined && system !== "")
    payload.system = system;
  if (options.temperature !== undefined)
    payload.temperature = options.temperature;
  if (options.stop !== undefined && options.stop.length > 0)
    payload.stop_sequences = [...options.stop];
  if (options.tools !== undefined && options.tools.length > 0) {
    payload.tools = options.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.parameters
    }));
  }
  if (options.thinking !== undefined) {
    if (options.thinking.type === "disabled") {
      payload.thinking = { type: "disabled" };
    } else {
      const budget = Math.max(MONKEYCODE_MIN_THINKING_BUDGET, options.thinking.budgetTokens);
      const room = maxTokens - 1;
      payload.thinking = room < MONKEYCODE_MIN_THINKING_BUDGET ? { type: "disabled" } : { type: "enabled", budget_tokens: Math.min(budget, room) };
    }
  }
  return payload;
}
function rewriteMinimaxErrorPrefix(error) {
  if (!(error instanceof Error))
    return error;
  if (!error.message.startsWith("minimax:"))
    return error;
  const replaced = new Error(error.message.replace(/^minimax:/, "monkeycode:"));
  replaced.name = error.name;
  return replaced;
}
function serializeMonkeycodeMessages(messages, images) {
  try {
    return serializeMinimaxMessages(messages, images);
  } catch (error) {
    throw rewriteMinimaxErrorPrefix(error);
  }
}
async function* consumeMonkeycodeSse(options) {
  try {
    yield* consumeMinimaxSse(options);
  } catch (error) {
    throw rewriteMinimaxErrorPrefix(error);
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-http.js
import { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { request as undiciRequest } from "undici";
var HEADERS_TIMEOUT_MS = 300000;
var BODY_TIMEOUT_MS = 300000;
function bodyBufferOf(body) {
  if (body === undefined || body === null)
    return;
  if (typeof body === "string")
    return Buffer.from(body, "utf8");
  if (body instanceof Uint8Array)
    return Buffer.from(body);
  if (body instanceof ArrayBuffer)
    return Buffer.from(body);
  if (body instanceof URLSearchParams)
    return Buffer.from(body.toString(), "utf8");
  throw new TypeError("monkeycodeDirectFetch: 仅支持 string / Uint8Array / ArrayBuffer / URLSearchParams 请求体");
}
function decompressorFor(encoding) {
  switch (encoding.trim().toLowerCase()) {
    case "gzip":
    case "x-gzip":
      return createGunzip();
    case "deflate":
      return createInflate();
    case "br":
      return createBrotliDecompress();
    default:
      return;
  }
}
function decompressBody(body, encoding) {
  if (encoding === undefined || encoding.trim() === "")
    return body;
  const layers = encoding.split(",").map((layer) => layer.trim().toLowerCase()).filter((layer) => layer !== "");
  let stream = body;
  for (const layer of layers.reverse()) {
    if (layer === "identity")
      continue;
    const decoder = decompressorFor(layer);
    if (decoder === undefined) {
      throw new Error(`monkeycode: 不支持的上游 content-encoding「${layer}」`);
    }
    stream = stream.pipe(decoder);
  }
  return stream;
}
async function monkeycodeDirectFetch(input, init, context = {}) {
  if (input instanceof Request) {
    throw new TypeError("monkeycodeDirectFetch: 不支持 Request 入参（请传 URL 字符串 + init）");
  }
  const channel = context.channel ?? "monkeycode";
  const accountId = context.accountId ?? "";
  const url = new URL(String(input));
  const method = (init?.method ?? "GET").toUpperCase();
  const headers = new Headers(init?.headers);
  if (!headers.has("accept-encoding"))
    headers.set("accept-encoding", "identity");
  const body = bodyBufferOf(init?.body);
  if (body !== undefined)
    headers.set("content-length", String(body.byteLength));
  const signal = init?.signal ?? undefined;
  if (signal?.aborted === true)
    throw new DOMException("The operation was aborted", "AbortError");
  const { transport: dispatcher, effective } = getChannelTransport(channel, accountId, url, {
    poolFactory: buildProxyDispatcher
  });
  try {
    const response = await undiciRequest(url, {
      method,
      headers: Object.fromEntries(headers.entries()),
      ...body === undefined ? {} : { body },
      ...signal === undefined ? {} : { signal },
      dispatcher,
      headersTimeout: HEADERS_TIMEOUT_MS,
      bodyTimeout: BODY_TIMEOUT_MS
    });
    const status = response.statusCode;
    if (effective.mode === "proxy" && status === 407) {
      response.body.dump().catch(() => {});
      throw new ChannelTransportError("proxy_auth", channel, `[channel=${channel}] 代理认证失败 (HTTP 407, ${effective.proxy.label})`, { proxyLabel: effective.proxy.label });
    }
    if (status < 200 || status > 599) {
      response.body.dump().catch(() => {});
      throw new Error(`monkeycode: 上游返回非法状态码 ${status}`);
    }
    const responseHeaders = new Headers;
    for (const [name, value] of Object.entries(response.headers)) {
      if (value === undefined)
        continue;
      if (Array.isArray(value)) {
        for (const item of value)
          responseHeaders.append(name, item);
      } else {
        responseHeaders.set(name, value);
      }
    }
    const noBody = method === "HEAD" || status === 204 || status === 205 || status === 304;
    if (noBody) {
      response.body.dump().catch(() => {});
      return new Response(null, { status, statusText: "", headers: responseHeaders });
    }
    const encoding = response.headers["content-encoding"];
    const stream = decompressBody(response.body, typeof encoding === "string" ? encoding : undefined);
    return new Response(Readable.toWeb(stream), {
      status,
      statusText: "",
      headers: responseHeaders
    });
  } catch (error) {
    if (signal !== undefined && signal.aborted)
      throw new DOMException("The operation was aborted", "AbortError");
    if (error instanceof ChannelTransportError)
      throw error;
    const detail = maskProxyPassword(error instanceof Error ? error.message : String(error));
    if (effective.mode === "proxy") {
      const statusCode = typeof error === "object" && error !== null ? error.statusCode : undefined;
      const isProxy407 = statusCode === 407 || /\b407\b|Proxy response \(?407\)?/i.test(detail);
      throw new ChannelTransportError(isProxy407 ? "proxy_auth" : "proxy_connect", channel, isProxy407 ? `[channel=${channel}] 代理认证失败 (HTTP 407, ${effective.proxy.label}): ${detail}` : `[channel=${channel}] 代理连接失败 (${effective.proxy.label}): ${detail}`, { cause: error, proxyLabel: effective.proxy.label });
    }
    throw error;
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-adapter.js
var MONKEYCODE_MAX_ROTATE = 4;
var warnedMissingMaxTokens = new Set;
var MONKEYCODE_RATE_LIMIT_COOLDOWN_MS = 3600000;
function monkeycodeQuotaResetAt(nowMs) {
  return nextUtc8DayStartMs(nowMs);
}

class MonkeycodeAdapter extends LlmAdapter2 {
  options;
  product;
  catalogGate;
  catalog;
  constructor(options) {
    super();
    this.options = options;
    this.product = options.product ?? MONKEYCODE;
    this.catalogGate = new RemoteCatalogGate(options.onCatalogLoaded === undefined ? {} : { onLoaded: options.onCatalogLoaded });
    this.catalog = createModelCatalog({ ...options.accountPool === undefined ? {} : { accountPool: options.accountPool } }, {
      product: this.product,
      loadCatalog: () => this.loadCatalogEntries(),
      syncCatalog: () => this.syncCatalogEntries(),
      unknownModelInputModalities: () => ["text"],
      refresh: async () => {
        await this.loadModels();
      }
    });
  }
  providerInfo(provider) {
    const id = typeof provider === "string" && provider.length > 0 ? provider : this.product.id;
    return { id, name: this.product.displayName };
  }
  async loadModels() {
    return monkeycodeFallbackModels();
  }
  async refresh() {
    await this.catalog.refresh?.();
  }
  listAllModels() {
    return this.catalog.listAllModels();
  }
  async listModels(provider) {
    return this.catalog.listModels(provider);
  }
  async resolveModel(provider, model, signal) {
    return this.catalog.resolveModel(provider, model, signal);
  }
  async prepareCall(provider, model, signal) {
    return {
      model: await this.resolveModel(provider, model, signal),
      stream: (options) => this.stream(options)
    };
  }
  async* stream(options) {
    const slots = await this.options.slots(options.model);
    if (slots.length === 0) {
      throw new LlmError5("MonkeyCode: 还没有可用的 API Key。请在 Jet Hub 的 MonkeyCode 面板用「浏览器登录」添加账号，或在那里的「添加账号」弹窗粘贴一个 sk- / oma_ 开头的 Key。", "MISSING_CREDENTIAL");
    }
    const entry = (await this.loadModels()).find((model) => model.id === options.model);
    const images = await this.inlineImages(options, entry);
    const thinking = options.purpose === "session-title" ? { type: "disabled" } : monkeycodeThinkingFor(options.reasoningEffort);
    if (options.maxTokens === undefined && !warnedMissingMaxTokens.has(options.model)) {
      warnedMissingMaxTokens.add(options.model);
      this.warn(`[monkeycode] 模型 ${options.model} 未在目录里声明 maxTokens ⇒ 出站回落 ` + `${MONKEYCODE_DEFAULT_MAX_TOKENS}，长回答可能被截断。` + "请在 src/monkeycode-product.ts 的网关模型表里补上实测值。");
    }
    const payload = buildMonkeycodeMessagesPayload({
      model: options.model,
      messages: options.messages,
      ...options.system === undefined ? {} : { system: options.system },
      ...options.tools === undefined ? {} : { tools: options.tools },
      ...options.temperature === undefined ? {} : { temperature: options.temperature },
      ...options.maxTokens === undefined ? {} : { maxTokens: options.maxTokens },
      ...options.stop === undefined ? {} : { stop: options.stop },
      ...thinking === undefined ? {} : { thinking },
      ...images === undefined ? {} : { images }
    });
    const body = JSON.stringify(payload);
    let lastError;
    let lastFailure;
    let lastStatus = 0;
    let yieldedAny = false;
    const tried = new Set;
    for (const slot of slots) {
      if (tried.has(slot.accountId))
        continue;
      tried.add(slot.accountId);
      if (tried.size > MONKEYCODE_MAX_ROTATE)
        break;
      let response;
      try {
        response = await this.send(slot, body, options);
      } catch (error) {
        if (options.signal?.aborted === true || isAbortLike(error))
          throw error;
        lastError = error;
        lastFailure = "other";
        this.warn(`[monkeycode] 账号 ${slot.accountId} 请求失败：${describeError(error)}`);
        continue;
      }
      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        lastStatus = response.status;
        lastFailure = classifyMonkeycodeFailure(errorText, response.status);
        const overContext = /maximum context length|context length is|too many tokens/i.test(errorText);
        lastError = new LlmError5(`monkeycode: HTTP ${response.status}${errorText === "" ? "" : ` — ${errorText.slice(0, 500)}`}`, overContext && response.status === 400 ? "CONTEXT_WINDOW_EXCEEDED" : response.status === 402 ? "QUOTA_EXCEEDED" : httpErrorCode(response.status), { status: response.status });
        await this.markLimited(slot, lastFailure, options.model);
        this.warn(`[monkeycode] 账号 ${slot.accountId} 返回 HTTP ${response.status}` + `（${lastFailure}）：${errorText.slice(0, 200)}`);
        if (!shouldRotateMonkeycodeAccount(lastFailure))
          throw lastError;
        continue;
      }
      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/json") || contentType.includes("text/html")) {
        const errorText = await response.text().catch(() => "");
        lastStatus = response.status;
        lastFailure = classifyMonkeycodeFailure(errorText, response.status);
        lastError = new LlmError5(`monkeycode: 推理端点返回了非 SSE 响应（HTTP ${response.status}）：${errorText.slice(0, 500)}`, "INVALID_REQUEST", { status: response.status });
        await this.markLimited(slot, lastFailure, options.model);
        this.warn(`[monkeycode] 账号 ${slot.accountId} 返回 200 但非 SSE（${lastFailure}）：` + errorText.slice(0, 200));
        if (!shouldRotateMonkeycodeAccount(lastFailure))
          throw lastError;
        continue;
      }
      if (response.body === null) {
        lastError = new LlmError5("monkeycode: 响应缺少 body", "EMPTY_RESPONSE");
        lastFailure = "other";
        continue;
      }
      try {
        for await (const chunk of consumeMonkeycodeSse({
          body: response.body,
          ...options.signal === undefined ? {} : { signal: options.signal }
        })) {
          yieldedAny = true;
          yield chunk;
        }
        return;
      } catch (error) {
        if (options.signal?.aborted === true || isAbortLike(error))
          throw error;
        lastError = error;
        lastFailure = classifyMonkeycodeFailure(describeError(error), 0);
        if (recordsMonkeycodeRateLimit(lastFailure)) {
          await this.markLimited(slot, lastFailure, options.model);
        }
        this.warn(`[monkeycode] 账号 ${slot.accountId} 流式消费失败（${lastFailure}）：` + describeError(error));
        if (yieldedAny)
          throw error;
      }
    }
    if (lastError !== undefined) {
      if (lastFailure === "quota" || lastFailure === "rate" || lastFailure === "auth" || lastFailure === "server") {
        const code = lastFailure === "rate" ? "RATE_LIMIT" : lastFailure === "auth" ? "AUTH" : lastFailure === "server" ? "SERVER" : "QUOTA_EXCEEDED";
        throw new LlmError5(`monkeycode: 模型 ${options.model} 所有账号均不可用（${lastFailure}）：${describeError(lastError)}`, code, lastStatus === 0 ? {} : { status: lastStatus });
      }
      throw lastError;
    }
    throw new LlmError5(`monkeycode: 模型 ${options.model} 没有可用账号`, "MISSING_CREDENTIAL");
  }
  async send(slot, body, options) {
    if (typeof slot.credential.signing_secret !== "string") {
      throw new Error("MonkeyCode：这个账号缺少 signing_secret，请求无法通过签名校验。" + "请重新用浏览器登录一次（插件会自动换一对新凭据）。");
    }
    const url = monkeycodeMessagesUrl(this.product);
    const headers = monkeycodeHeaders(slot.credential, { body, product: this.product });
    const fetcher = this.options.fetchImpl ?? ((targetUrl, init) => monkeycodeDirectFetch(targetUrl, init, { channel: this.product.id, accountId: slot.accountId }));
    return fetcher(url, {
      method: "POST",
      headers,
      body,
      ...options.signal === undefined ? {} : { signal: options.signal }
    });
  }
  async markLimited(slot, failureClass, modelId) {
    const pool = this.options.accountPool;
    if (pool === undefined)
      return;
    if (!recordsMonkeycodeRateLimit(failureClass))
      return;
    const nowMs = this.options.now?.() ?? Date.now();
    const resetAt = failureClass === "rate" ? nowMs + MONKEYCODE_RATE_LIMIT_COOLDOWN_MS : monkeycodeQuotaResetAt(nowMs);
    try {
      await pool.updateModelRateLimit(slot.accountId, modelId, resetAt);
    } catch (error) {
      this.warn(`[monkeycode] 写冷却失败：${describeError(error)}`);
    }
  }
  async inlineImages(options, entry) {
    const refs = new Map;
    for (const message of options.messages) {
      if (Array.isArray(message.content))
        collectImages(message.content, refs);
    }
    if (refs.size === 0)
      return;
    if (entry?.supportsImage !== true) {
      throw new LlmError5(`monkeycode: 模型 "${options.model}" 不支持图片输入`, "UNSUPPORTED_CONTENT");
    }
    if (this.options.readImage === undefined) {
      throw new LlmError5("monkeycode: 图片输入需要附件服务（readImage 未提供）", "UNSUPPORTED_CONTENT");
    }
    const readImage = this.options.readImage;
    const images = new Map;
    for (const [id, ref] of refs) {
      const inline = await readImage(ref);
      if (inline === undefined)
        continue;
      images.set(id, {
        mediaType: inline.mediaType,
        data: Buffer.from(inline.data).toString("base64")
      });
    }
    return images;
  }
  toCatalogEntry(model) {
    return {
      id: model.id,
      name: model.name,
      ...model.supportsImage === true ? { inputModalities: ["text", "image"] } : {},
      ...model.contextWindow !== undefined && model.contextWindow > 0 ? { contextWindow: model.contextWindow } : {},
      ...model.maxTokens !== undefined && model.maxTokens > 0 ? { maxTokens: model.maxTokens } : {}
    };
  }
  async loadCatalogEntries() {
    const all = await this.loadModels();
    return all.map((model) => this.toCatalogEntry(model));
  }
  syncCatalogEntries() {
    const source = monkeycodeFallbackModels();
    return source.map((model) => this.toCatalogEntry(model));
  }
  warn(message) {
    this.options.warn?.(message);
  }
}
function describeError(error) {
  if (error instanceof Error)
    return error.message;
  return String(error);
}
function registerMonkeycodeLlm(ctx, options) {
  const product = options.product ?? MONKEYCODE;
  const adapter = new MonkeycodeAdapter({
    ...options,
    onCatalogLoaded: () => broadcastCatalogChanged(ctx),
    warn: options.warn ?? ((message) => {
      ctx.logger.warn(message);
    })
  });
  registerAdapterIdempotent(ctx.llm, [product.id], adapter);
  return adapter;
}
// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-adapter.js
import { CONTEXT_WINDOW_EXCEEDED_CODE, LlmAdapter as LlmAdapter3, LlmError as LlmError6 } from "@deepseek-ai/dsh-llm";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi.js
import { isContextWindowExceededError } from "@deepseek-ai/dsh-llm";
function baizhiCredentialExpiresAtMs(credential) {
  const raw = credential.expires_at;
  if (typeof raw !== "string" || raw.length === 0)
    return;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0)
    return;
  return parsed > 1000000000000 ? parsed : parsed * 1000;
}
function isBaizhiExpired(credential) {
  const expiresAt = baizhiCredentialExpiresAtMs(credential);
  if (expiresAt === undefined)
    return false;
  return expiresAt <= Date.now();
}
function baizhiIdentityOf(credential) {
  const token = credential?.access_token;
  return typeof token === "string" ? token : "";
}
function baizhiMessagesUrl(product = BAIZHI) {
  return `${product.baseUrl}${product.messagesPath}`;
}
function baizhiModelsUrl(product = BAIZHI) {
  return `${product.baseUrl}${product.modelsPath}`;
}
function baizhiHeaders(credential, options = {}) {
  const product = options.product ?? BAIZHI;
  return {
    "content-type": "application/json",
    accept: options.accept ?? "text/event-stream",
    "anthropic-version": product.anthropicVersion,
    "x-api-key": credential.access_token
  };
}
function normalizeBaizhiModelId(raw) {
  return raw.trim();
}
function parseBaizhiModelList(raw) {
  if (typeof raw !== "object" || raw === null)
    return [];
  const data = raw.data;
  if (!Array.isArray(data))
    return [];
  const models = [];
  const seen = new Set;
  for (const item of data) {
    if (typeof item !== "object" || item === null)
      continue;
    const record = item;
    if (typeof record.id !== "string")
      continue;
    const id = normalizeBaizhiModelId(record.id);
    if (id.length === 0 || seen.has(id))
      continue;
    seen.add(id);
    const displayName = typeof record.display_name === "string" ? record.display_name.trim() : "";
    const capability = baizhiCapabilityOf(id);
    const contextWindow = capability?.contextWindow;
    const supportsImage = capability?.supportsImage;
    const maxTokens = capability?.maxTokens;
    models.push({
      id,
      name: displayName.length > 0 ? displayName : id,
      ...contextWindow === undefined ? {} : { contextWindow },
      ...supportsImage === undefined ? {} : { supportsImage },
      ...maxTokens === undefined ? {} : { maxTokens }
    });
  }
  return models;
}
async function fetchBaizhiModels(apiKey, options = {}) {
  const product = options.product ?? BAIZHI;
  const fetchImpl = options.fetchImpl ?? fetch;
  const signal = options.signal ?? AbortSignal.timeout(options.timeoutMs ?? product.catalogTimeoutMs);
  const response = await fetchImpl(baizhiModelsUrl(product), {
    method: "GET",
    headers: baizhiHeaders({ access_token: apiKey }, { accept: "application/json", product }),
    signal
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`baizhi: 模型目录请求失败（HTTP ${response.status}）${detail === "" ? "" : `：${detail.slice(0, 300)}`}`);
  }
  const models = parseBaizhiModelList(await response.json());
  if (models.length === 0)
    throw new Error("baizhi: 模型目录为空");
  return models;
}
var RATE_LIMIT_WORDING = ["rate limit", "too many requests", "ratelimit", "throttl", "限流", "请求过于频繁"];
var QUOTA_WORDING = ["quota", "insufficient", "余额", "额度", "积分", "欠费", "balance", "arrears"];
var AUTH_WORDING = ["invalid api key", "invalid x-api-key", "unauthorized", "authentication", "鉴权", "未授权"];
function classifyBaizhiError(status, body, retryAfterMs) {
  const detail = body.trim();
  const withRetry = retryAfterMs === undefined ? {} : { retryAfterMs };
  if (status === 401 || status === 403)
    return { kind: "auth", detail, ...withRetry };
  if (status === 402)
    return { kind: "quota", detail, ...withRetry };
  if (status === 429)
    return { kind: "rate_limit", detail, ...withRetry };
  if (status === 400 || status === 422)
    return { kind: "invalid_request", detail, ...withRetry };
  if (status >= 500)
    return { kind: "server", detail, ...withRetry };
  if (status === 0)
    return { kind: "transport", detail, ...withRetry };
  const wording = classifyBaizhiWording(detail, retryAfterMs);
  if (wording !== undefined)
    return wording;
  return { kind: "invalid_request", detail, ...withRetry };
}
function classifyBaizhiWording(detail, retryAfterMs) {
  const lower = detail.toLowerCase();
  const withRetry = retryAfterMs === undefined ? {} : { retryAfterMs };
  if (RATE_LIMIT_WORDING.some((word) => lower.includes(word)))
    return { kind: "rate_limit", detail, ...withRetry };
  if (QUOTA_WORDING.some((word) => lower.includes(word)))
    return { kind: "quota", detail, ...withRetry };
  if (AUTH_WORDING.some((word) => lower.includes(word)))
    return { kind: "auth", detail, ...withRetry };
  if (isBaizhiContextOverflow(detail))
    return { kind: "invalid_request", detail, ...withRetry };
  return;
}
function classifyBaizhiFailure(error) {
  const failure = error?.failure;
  const status = typeof failure?.status === "number" ? failure.status : undefined;
  const retryAfterMs = typeof failure?.providerRetryAfterMs === "number" ? failure.providerRetryAfterMs : undefined;
  const detail = error instanceof Error ? error.message : String(error);
  if (status !== undefined)
    return classifyBaizhiError(status, detail, retryAfterMs);
  const wording = classifyBaizhiWording(detail, retryAfterMs);
  if (wording !== undefined)
    return wording;
  const withRetry = retryAfterMs === undefined ? {} : { retryAfterMs };
  return { kind: isTransportError(error) ? "transport" : "server", detail, ...withRetry };
}
function shouldRotateBaizhiAccount(kind) {
  return kind !== "invalid_request";
}
function recordsBaizhiRateLimit(kind) {
  return kind === "quota" || kind === "rate_limit";
}
var BAIZHI_MAX_COOLDOWN_MS = 30 * 60000;
function baizhiRetryAfterMs(kind, retryAfterMs, attempt, nowMs = Date.now()) {
  if (retryAfterMs !== undefined)
    return Math.max(0, Math.min(retryAfterMs, BAIZHI_MAX_COOLDOWN_MS));
  if (kind === "quota")
    return Math.max(0, nextUtc8DayStartMs(nowMs) - nowMs);
  const exponent = Math.max(0, attempt - 1);
  return Math.min(60000 * 2 ** exponent, BAIZHI_MAX_COOLDOWN_MS);
}
function isBaizhiContextOverflow(detail) {
  if (isContextWindowExceededError(detail))
    return true;
  return /context (?:length|window)|maximum context|上下文(?:长度|窗口|超长)/i.test(detail);
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-messages.js
var BAIZHI_DEFAULT_MAX_TOKENS = 4096;
var BAIZHI_MIN_THINKING_BUDGET = 1024;
var BAIZHI_THINKING_HEADROOM = 1024;
function baizhiMaxTokensFor(maxTokens, model) {
  const raw = typeof maxTokens === "number" && Number.isFinite(maxTokens) && maxTokens > 0 ? Math.floor(maxTokens) : BAIZHI_DEFAULT_MAX_TOKENS;
  return Math.min(raw, baizhiMaxOutputTokensFor(model));
}
function baizhiThinkingFor(effort, maxTokens) {
  if (effort === "none")
    return { type: "disabled" };
  if (effort !== "low" && effort !== "medium" && effort !== "high")
    return;
  const ladder = effort === "low" ? 2048 : effort === "medium" ? 4096 : 8192;
  const cap = maxTokens - BAIZHI_THINKING_HEADROOM;
  const budget = Math.min(ladder, cap);
  if (budget < BAIZHI_MIN_THINKING_BUDGET)
    return { type: "disabled" };
  return { type: "enabled", budgetTokens: budget };
}
function buildBaizhiMessagesPayload(options) {
  const maxTokens = baizhiMaxTokensFor(options.maxTokens, options.model);
  const payload = {
    model: options.model,
    max_tokens: maxTokens,
    stream: true,
    messages: serializeBaizhiMessages(options.messages, options.images)
  };
  if (options.system !== undefined && options.system !== "")
    payload.system = options.system;
  if (options.temperature !== undefined)
    payload.temperature = options.temperature;
  if (options.stop !== undefined && options.stop.length > 0)
    payload.stop_sequences = [...options.stop];
  if (options.tools !== undefined && options.tools.length > 0) {
    payload.tools = options.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.parameters
    }));
  }
  if (options.thinking !== undefined) {
    if (options.thinking.type === "disabled") {
      payload.thinking = { type: "disabled" };
    } else {
      const budget = Math.min(Math.max(BAIZHI_MIN_THINKING_BUDGET, Math.floor(options.thinking.budgetTokens)), maxTokens - 1);
      if (budget >= BAIZHI_MIN_THINKING_BUDGET) {
        payload.thinking = { type: "enabled", budget_tokens: budget };
      }
    }
  }
  return payload;
}
function rewriteMinimaxErrorPrefix2(error) {
  if (!(error instanceof Error))
    return error;
  if (!error.message.startsWith("minimax:"))
    return error;
  const replaced = new Error(error.message.replace(/^minimax:/, "baizhi:"));
  replaced.name = error.name;
  return replaced;
}
function serializeBaizhiMessages(messages, images) {
  try {
    return serializeMinimaxMessages(messages, images);
  } catch (error) {
    throw rewriteMinimaxErrorPrefix2(error);
  }
}
async function* consumeBaizhiSse(options) {
  try {
    yield* consumeMinimaxSse(options);
  } catch (error) {
    throw rewriteMinimaxErrorPrefix2(error);
  }
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-adapter.js
var BAIZHI_MAX_ROTATE = 4;
var warnedMissingMaxTokens2 = new Set;

class BaizhiAdapter extends LlmAdapter3 {
  options;
  product;
  remoteModels;
  catalogAt = 0;
  catalogGate;
  catalog;
  constructor(options) {
    super();
    this.options = options;
    this.product = options.product ?? BAIZHI;
    this.catalogGate = new RemoteCatalogGate(options.onCatalogLoaded === undefined ? {} : { onLoaded: options.onCatalogLoaded });
    this.catalog = createModelCatalog({ ...options.accountPool === undefined ? {} : { accountPool: options.accountPool } }, {
      product: this.product,
      loadCatalog: () => this.loadCatalogEntries(),
      syncCatalog: () => this.syncCatalogEntries(),
      refresh: async () => {
        this.catalogAt = 0;
        await this.loadModels();
      }
    });
  }
  providerInfo(provider) {
    const id = typeof provider === "string" && provider.length > 0 ? provider : this.product.id;
    return { id, name: this.product.displayName };
  }
  async refresh() {
    await this.catalog.refresh?.();
  }
  listAllModels() {
    return this.catalog.listAllModels();
  }
  async listModels(provider) {
    return this.catalog.listModels(provider);
  }
  async resolveModel(provider, model, signal) {
    return this.catalog.resolveModel(provider, model, signal);
  }
  async prepareCall(provider, model, signal) {
    return {
      model: await this.resolveModel(provider, model, signal),
      stream: (options) => this.stream(options)
    };
  }
  async loadModels() {
    const now = this.options.now?.() ?? Date.now();
    if (this.remoteModels !== undefined && isCatalogFreshFor(this.product.id, this.catalogAt, now)) {
      return this.remoteModels;
    }
    const fetchRemote = this.options.fetchRemoteModels ?? this.fetchRemoteModelsDefault;
    await this.catalogGate.run(async () => {
      const slots = await this.options.slots();
      const slot = slots[0];
      if (slot === undefined)
        return false;
      const fetched = await fetchRemote(slot.apiKey);
      if (fetched.length === 0)
        return false;
      this.remoteModels = fetched;
      this.catalogAt = this.options.now?.() ?? Date.now();
      this.catalog.rememberForDisk?.(this.syncCatalogEntries());
      return true;
    });
    if (this.remoteModels !== undefined && isCatalogFresh(this.catalogAt, this.options.now?.() ?? Date.now())) {
      return this.remoteModels;
    }
    return baizhiFallbackModels();
  }
  fetchRemoteModelsDefault = (apiKey, signal) => fetchBaizhiModels(apiKey, {
    product: this.product,
    ...signal === undefined ? {} : { signal },
    ...this.options.fetchImpl === undefined ? {} : { fetchImpl: this.options.fetchImpl }
  });
  async* stream(options) {
    const slots = await this.options.slots(options.model);
    if (slots.length === 0) {
      throw new LlmError6("百智云：还没有可用的 API Key。请在 Jet Hub 的「百智云」面板粘贴一个 sk- 开头的 Key。", "MISSING_CREDENTIAL");
    }
    const entry = (await this.loadModels()).find((model) => model.id === options.model);
    const images = await this.inlineImages(options, entry);
    const maxTokens = options.maxTokens ?? BAIZHI_DEFAULT_MAX_TOKENS;
    if (options.maxTokens === undefined && !warnedMissingMaxTokens2.has(options.model)) {
      warnedMissingMaxTokens2.add(options.model);
      this.warn(`[baizhi] 模型 ${options.model} 未在目录里声明 maxTokens ⇒ 出站回落 ${BAIZHI_DEFAULT_MAX_TOKENS}` + "，长回答可能被截断。请在 src/baizhi-product.ts 的 BAIZHI_KNOWN_CAPABILITIES 补上实测值。");
    }
    const thinking = options.purpose === "session-title" ? { type: "disabled" } : baizhiThinkingFor(options.reasoningEffort, maxTokens);
    const payload = buildBaizhiMessagesPayload({
      model: options.model,
      messages: options.messages,
      maxTokens,
      ...options.system === undefined ? {} : { system: options.system },
      ...options.tools === undefined ? {} : { tools: options.tools },
      ...options.temperature === undefined ? {} : { temperature: options.temperature },
      ...options.stop === undefined ? {} : { stop: options.stop },
      ...thinking === undefined ? {} : { thinking },
      ...images === undefined ? {} : { images }
    });
    const body = JSON.stringify(payload);
    let lastError;
    let lastInfo;
    let lastStatus = 0;
    let yieldedAny = false;
    const tried = new Set;
    for (const slot of slots) {
      if (tried.has(slot.id))
        continue;
      tried.add(slot.id);
      if (tried.size > BAIZHI_MAX_ROTATE)
        break;
      reportLedgerAccount(this.product.id, slot.id);
      let response;
      try {
        response = await this.send(slot, body, options);
      } catch (error) {
        if (options.signal?.aborted === true || isAbortLike(error))
          throw error;
        lastError = error;
        lastInfo = classifyBaizhiFailure(error);
        this.warn(`[baizhi] 账号 ${slot.id} 请求失败：${describeError2(error)}（${lastInfo.kind}）`);
        continue;
      }
      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        const retryAfterMs = retryAfterMsFromResponse(response.headers);
        const info = classifyBaizhiError(response.status, errorText, retryAfterMs);
        lastStatus = response.status;
        lastInfo = info;
        lastError = new LlmError6(`百智云：HTTP ${response.status}${errorText === "" ? "" : ` — ${errorText.slice(0, 500)}`}`, baizhiErrorCode(info), {
          status: response.status,
          ...retryAfterMs === undefined ? {} : { providerRetryAfterMs: retryAfterMs }
        });
        this.warn(`[baizhi] 账号 ${slot.id} 返回 HTTP ${response.status}（${info.kind}）：${errorText.slice(0, 200)}`);
        if (!shouldRotateBaizhiAccount(info.kind))
          throw lastError;
        await this.markLimited(slot, info, options.model, tried.size);
        continue;
      }
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("text/event-stream")) {
        const errorText = await response.text().catch(() => "");
        const info = classifyBaizhiError(response.status, errorText);
        lastStatus = response.status;
        lastInfo = info;
        lastError = new LlmError6(`百智云：推理端点返回了非 SSE 响应（HTTP ${response.status}）：${errorText.slice(0, 500)}`, isBaizhiContextOverflow(info.detail) ? CONTEXT_WINDOW_EXCEEDED_CODE : "INVALID_REQUEST", { status: response.status });
        this.warn(`[baizhi] 账号 ${slot.id} 返回非 SSE 响应（${info.kind}）`);
        if (!shouldRotateBaizhiAccount(info.kind))
          throw lastError;
        await this.markLimited(slot, info, options.model, tried.size);
        continue;
      }
      if (response.body === null) {
        lastError = new LlmError6("百智云：响应缺少 body", "EMPTY_RESPONSE");
        lastInfo = undefined;
        continue;
      }
      try {
        for await (const chunk of consumeBaizhiSse({
          body: response.body,
          ...options.signal === undefined ? {} : { signal: options.signal }
        })) {
          yieldedAny = true;
          yield chunk;
        }
        return;
      } catch (error) {
        if (options.signal?.aborted === true || isAbortLike(error))
          throw error;
        lastError = error;
        lastInfo = classifyBaizhiFailure(error);
        if (lastInfo !== undefined)
          await this.markLimited(slot, lastInfo, options.model, tried.size);
        this.warn(`[baizhi] 账号 ${slot.id} 流式消费失败：${describeError2(error)}（${lastInfo.kind}）`);
        if (yieldedAny)
          throw error;
      }
    }
    if (lastError !== undefined) {
      const kind = lastInfo?.kind;
      if (kind === "quota" || kind === "rate_limit" || kind === "auth") {
        const code = kind === "rate_limit" ? "RATE_LIMIT" : kind === "auth" ? "AUTH" : "QUOTA_EXCEEDED";
        throw new LlmError6(`百智云：模型 ${options.model} 所有账号均不可用（${kind}）：${describeError2(lastError)}`, code, lastStatus === 0 ? {} : { status: lastStatus });
      }
      throw lastError;
    }
    throw new LlmError6(`百智云：模型 ${options.model} 没有可用账号`, "MISSING_CREDENTIAL");
  }
  async send(slot, body, options) {
    const fetcher = this.options.fetchImpl ?? fetch;
    return fetcher(baizhiMessagesUrl(this.product), {
      method: "POST",
      headers: baizhiHeaders({ access_token: slot.apiKey }, { accept: "text/event-stream", product: this.product }),
      body,
      ...options.signal === undefined ? {} : { signal: options.signal }
    });
  }
  async markLimited(slot, info, modelId, attempt) {
    if (!recordsBaizhiRateLimit(info.kind))
      return;
    const now = this.options.now?.() ?? Date.now();
    const resetAtMs = now + baizhiRetryAfterMs(info.kind, info.retryAfterMs, attempt, now);
    try {
      if (this.options.markLimited !== undefined) {
        await this.options.markLimited(slot.id, modelId, resetAtMs);
        return;
      }
      const pool = this.options.accountPool;
      if (pool === undefined)
        return;
      await pool.updateModelRateLimit(slot.id, modelId, resetAtMs);
    } catch (error) {
      this.warn(`[baizhi] 写冷却失败：${describeError2(error)}`);
    }
  }
  async inlineImages(options, entry) {
    const refs = new Map;
    for (const message of options.messages) {
      if (Array.isArray(message.content))
        collectImages(message.content, refs);
    }
    if (refs.size === 0)
      return;
    if (entry?.supportsImage !== true) {
      throw new LlmError6(`百智云：模型 "${options.model}" 不支持图片输入（能力未知时不冒险丢图）`, "UNSUPPORTED_CONTENT");
    }
    if (this.options.readImage === undefined) {
      throw new LlmError6("百智云：图片输入需要附件服务（readImage 未提供）", "UNSUPPORTED_CONTENT");
    }
    const readImage = this.options.readImage;
    const images = new Map;
    for (const [id, ref] of refs) {
      const inline = await readImage(ref);
      if (inline === undefined)
        continue;
      images.set(id, {
        mediaType: inline.mediaType,
        data: Buffer.from(inline.data).toString("base64")
      });
    }
    return images;
  }
  toCatalogEntry(model) {
    return {
      id: model.id,
      name: model.name,
      ...model.supportsImage === true ? { inputModalities: ["text", "image"] } : {},
      ...model.contextWindow !== undefined && model.contextWindow > 0 ? { contextWindow: model.contextWindow } : {},
      ...model.maxTokens !== undefined && model.maxTokens > 0 ? { maxTokens: model.maxTokens } : {}
    };
  }
  async loadCatalogEntries() {
    const all = await this.loadModels();
    return all.map((model) => this.toCatalogEntry(model));
  }
  syncCatalogEntries() {
    return baizhiFallbackModels().map((model) => this.toCatalogEntry(model));
  }
  warn(message) {
    this.options.warn?.(message);
  }
}
function baizhiErrorCode(info) {
  switch (info.kind) {
    case "quota":
      return "QUOTA_EXCEEDED";
    case "rate_limit":
      return "RATE_LIMIT";
    case "auth":
      return "AUTH";
    case "transport":
      return "SERVER";
    case "server":
      return "SERVER";
    case "invalid_request":
      return isBaizhiContextOverflow(info.detail) ? CONTEXT_WINDOW_EXCEEDED_CODE : "BAD_REQUEST";
  }
}
function describeError2(error) {
  if (error instanceof Error)
    return error.message;
  return String(error);
}
function registerBaizhiLlm(ctx, options) {
  const product = options.product ?? BAIZHI;
  const adapter = new BaizhiAdapter({
    ...options,
    onCatalogLoaded: () => broadcastCatalogChanged(ctx),
    warn: options.warn ?? ((message) => {
      ctx.logger.warn(message);
    })
  });
  registerAdapterIdempotent(ctx.llm, [product.id], adapter);
  return adapter;
}
// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-auth.js
import { Service } from "@deepseek-ai/cordis";
import { credentialRef as credentialRef5 } from "@deepseek-ai/dsh-credentials";
var SESSION_RETRY_MS = 3000;
function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms));
  });
}
var MONKEYCODE_EXPIRY_ACCESSORS = {
  expiresAtOf: monkeycodeCredentialExpiresAtMs,
  identityOf: (credential) => monkeycodeIdentityOf(credential) ?? ""
};
function parseMonkeycodeCredential(value) {
  try {
    const parsed = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null)
      return;
    if (typeof parsed.access_token !== "string" || parsed.access_token.length === 0)
      return;
    return parsed;
  } catch {
    return;
  }
}

class MonkeycodeAuth extends Service {
  product;
  credentialRefName;
  browserLoginFactory;
  exchangeKey;
  profileOf;
  active = true;
  constructor(ctx, options = {}) {
    const product = options.product ?? MONKEYCODE;
    super(ctx, options.serviceName ?? `${product.id}Auth`);
    this.product = product;
    this.credentialRefName = product.defaultCredentialRef;
    this.browserLoginFactory = options.browserLoginFactory ?? startMonkeycodeBrowserLogin;
    this.exchangeKey = options.exchangeKey ?? exchangeMonkeycodeSessionForKey;
    this.profileOf = options.profileOf ?? fetchMonkeycodeProfile;
  }
  async loginViaBrowser(options = {}) {
    const timeoutMs = options.timeoutMs ?? MONKEYCODE_BROWSER_LOGIN_TIMEOUT_MS;
    const login = await this.browserLoginFactory({
      product: this.product,
      timeoutMs,
      ...this.ctx.logger === undefined ? {} : { log: (message) => this.ctx.logger?.info?.(message) }
    });
    try {
      const deadline = Date.now() + timeoutMs;
      let lastSessionError;
      while (Date.now() < deadline) {
        const cookie = await login.waitForSessionCookie(deadline - Date.now());
        if (cookie === undefined)
          return;
        if (!this.active)
          return;
        const issued = await this.exchangeKey(cookie, {
          ...this.ctx.logger === undefined ? {} : { warn: (message) => this.ctx.logger?.warn?.(message) }
        }, this.product);
        if (issued.ok) {
          const profile = await this.profileOf(cookie, this.product, {
            ...this.ctx.logger === undefined ? {} : { warn: (message) => this.ctx.logger?.warn?.(message) }
          });
          return {
            access_token: issued.key.apiKey,
            signing_secret: issued.key.signingSecret,
            session_cookie: cookie,
            ...profile?.userId === undefined ? {} : { user_id: profile.userId },
            ...profile?.nickname === undefined ? {} : { nickname: profile.nickname }
          };
        }
        if (!isMonkeycodeSessionExpiredError(issued.error)) {
          throw new Error(`MonkeyCode：已读到网页登录态，但换取网关凭据失败（${issued.error}）。` + "请重试；若持续失败，可在 " + this.product.platformBaseUrl + " 的「OhMyAgent」页面手动生成 Key。");
        }
        lastSessionError = issued.error;
        await delay(Math.min(SESSION_RETRY_MS, Math.max(0, deadline - Date.now())));
      }
      throw new Error(`MonkeyCode：浏览器窗口里还没有完成登录（${lastSessionError ?? "等待超时"}）。` + "请重新点击「+ 新建账号」，并在弹出的窗口里走完登录流程。");
    } finally {
      login.close();
    }
  }
  async logout() {
    this.active = false;
  }
  stop() {
    this.active = false;
  }
  async status(pool) {
    if (pool === undefined) {
      const credential = await this.readCredential(this.credentialRefName);
      return this.statusOf(credential);
    }
    const entries = pool.listAccountsByProvider(this.product.id);
    for (const entry of entries) {
      const credential = await this.readCredential(entry.credentialRef);
      if (credential === undefined)
        continue;
      return this.statusOf(credential);
    }
    return { configured: false, refreshable: false };
  }
  async refresh() {
    const credential = await this.readCredential(this.credentialRefName);
    if (credential === undefined) {
      throw new Error(`MonkeyCode：凭据 ${this.credentialRefName} 不可用。` + "MonkeyCode 的 API Key 没有续期端点，请在 Jet Hub 的 MonkeyCode 面板重新粘贴一个 Key。");
    }
  }
  async refreshAccountCredential(refName, pool, accountId) {
    const credential = await this.readCredential(refName);
    if (credential === undefined) {
      throw new Error(`MonkeyCode：凭据 ${refName} 不可用或不是合法的 API Key 凭据。` + "请在 Jet Hub 的 MonkeyCode 面板重新粘贴一个 Key。");
    }
    await syncAccountExpiry({
      pool,
      provider: this.product.id,
      credential,
      accessors: MONKEYCODE_EXPIRY_ACCESSORS,
      ...accountId === undefined ? {} : { accountId },
      tag: "[monkeycode]"
    });
  }
  async refreshAll(pool) {
    if (pool === undefined)
      return;
    const entries = pool.listAccountsByProvider(this.product.id);
    for (const entry of entries) {
      const credential = await this.readCredential(entry.credentialRef);
      if (credential === undefined) {
        this.ctx.logger?.warn?.(`[monkeycode] 账号 ${entry.id} 的凭据 ${entry.credentialRef} 不可用，跳过对账`);
        continue;
      }
      await syncAccountExpiry({
        pool,
        provider: this.product.id,
        credential,
        accessors: MONKEYCODE_EXPIRY_ACCESSORS,
        accountId: entry.id,
        current: {
          ...entry.expiresAt === undefined ? {} : { expiresAt: entry.expiresAt },
          refreshable: entry.refreshable
        },
        tag: "[monkeycode]",
        warn: (message) => this.ctx.logger?.warn?.(message)
      });
    }
  }
  async checkExpired(pool) {
    const status = await this.status(pool);
    if (!status.configured)
      return true;
    if (status.expiresAt === undefined)
      return false;
    return isMonkeycodeExpired({ expires_at: String(status.expiresAt) });
  }
  statusOf(credential) {
    if (credential === undefined)
      return { configured: false, refreshable: false };
    const expiresAt = monkeycodeCredentialExpiresAtMs(credential);
    return {
      configured: true,
      source: "api-key",
      refreshable: false,
      hasSession: typeof credential.session_cookie === "string" && credential.session_cookie.length > 0,
      ...expiresAt === undefined ? {} : { expiresAt }
    };
  }
  async readCredential(refName) {
    const resolved = await this.ctx.credentials.resolve(credentialRef5(refName)).catch(() => {
      return;
    });
    if (resolved === undefined)
      return;
    return parseMonkeycodeCredential(resolved.value);
  }
}
// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-auth.js
import { Service as Service2 } from "@deepseek-ai/cordis";
import { credentialRef as credentialRef6 } from "@deepseek-ai/dsh-credentials";

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-browser-login.js
import { isAbsolute as isAbsolute3 } from "node:path";
var BAIZHI_CONSOLE_HOST = "baizhi.cloud";
var BAIZHI_BROWSER_LOGIN_TIMEOUT_MS = 240000;
var BAIZHI_BROWSER_LOGIN_POLL_MS = 500;
var CDP_COOKIE_TIMEOUT_MS2 = 15000;
function normalizeTimeoutMs2(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return BAIZHI_BROWSER_LOGIN_TIMEOUT_MS;
  }
  return Math.min(Math.max(Math.trunc(value), 1000), 600000);
}
function isConsoleDomain(domain) {
  if (typeof domain !== "string")
    return false;
  const normalized = (domain.startsWith(".") ? domain.slice(1) : domain).toLowerCase();
  return normalized === BAIZHI_CONSOLE_HOST;
}
async function readBaizhiSessionCookieViaCdp(session) {
  const cdp = session.cdp;
  if (cdp === undefined)
    return;
  let result;
  try {
    result = await cdp.send("Storage.getCookies", {}, CDP_COOKIE_TIMEOUT_MS2);
  } catch {
    return;
  }
  const cookies = result?.cookies;
  if (!Array.isArray(cookies))
    return;
  let slSession;
  let baizhiSession;
  for (const entry of cookies) {
    if (entry === null || typeof entry !== "object")
      continue;
    const cookie = entry;
    if (typeof cookie.value !== "string" || cookie.value.length === 0)
      continue;
    if (!isConsoleDomain(cookie.domain))
      continue;
    if (cookie.name === BAIZHI_SL_SESSION_COOKIE_NAME)
      slSession = cookie.value;
    else if (cookie.name === BAIZHI_SESSION_COOKIE_NAME)
      baizhiSession = cookie.value;
  }
  if (slSession === undefined || baizhiSession === undefined)
    return;
  return `${BAIZHI_SL_SESSION_COOKIE_NAME}=${slSession}; ${BAIZHI_SESSION_COOKIE_NAME}=${baizhiSession}`;
}

class ChromiumConsoleLogin {
  session;
  closed = false;
  defaultTimeoutMs;
  sleep;
  now;
  pollIntervalMs;
  log;
  read;
  constructor(session, deps, defaultTimeoutMs) {
    this.session = session;
    this.defaultTimeoutMs = defaultTimeoutMs;
    this.sleep = deps.sleep ?? sleep;
    this.now = deps.now ?? Date.now;
    this.pollIntervalMs = deps.pollIntervalMs ?? BAIZHI_BROWSER_LOGIN_POLL_MS;
    this.log = deps.log;
    this.read = async () => {
      if (this.closed || this.session.exited)
        return;
      const readCookie = deps.readCookie;
      if (readCookie !== undefined)
        return await readCookie(this.session);
      return await readBaizhiSessionCookieViaCdp(this.session);
    };
  }
  close() {
    if (this.closed)
      return;
    this.closed = true;
    try {
      this.session.dispose();
    } catch {}
  }
  async waitForSessionCookie(timeoutMs = this.defaultTimeoutMs) {
    const deadline = this.now() + normalizeTimeoutMs2(timeoutMs);
    while (this.now() < deadline) {
      if (this.closed)
        return;
      const value = await this.read();
      if (value !== undefined)
        return value;
      if (this.session.exited) {
        this.log?.("[baizhi] 浏览器窗口已关闭，停止等待登录");
        return;
      }
      await this.sleep(this.pollIntervalMs);
    }
    return;
  }
}
async function createChromiumBaizhiLogin(deps = {}) {
  const product = deps.product ?? BAIZHI;
  const executable = deps.executablePath ?? (deps.resolveBrowser ?? findBrowserExecutable)();
  if (executable === undefined || executable.length === 0) {
    throw new BrowserDeploymentError("百智云: 找不到可用的浏览器（网页版登录需要本机有一个 Chromium 内核浏览器）。" + browserNotFoundMessage(deps.platform ?? process.platform, "ZCODE_CHROME_PATH", {
      tried: browserCandidates({ platform: deps.platform }).filter((candidate) => candidate.length > 0 && isAbsolute3(candidate)),
      overrideValue: process.env.ZCODE_CHROME_PATH
    }), "browser-not-found");
  }
  const sessionOptions = {
    executablePath: executable,
    hideWindow: false,
    windowSize: "1024,800",
    profilePrefix: "baizhi-login-",
    initialUrl: `${product.platformBaseUrl}/console`,
    label: "百智云",
    notFoundHint: "（网页版登录需要本机有一个 Chromium 内核浏览器）",
    ...deps.readyTimeoutMs === undefined ? {} : { readyTimeoutMs: deps.readyTimeoutMs },
    ...deps.log === undefined ? {} : { log: deps.log }
  };
  const session = await (deps.sessionFactory ?? ((options) => new ChromiumSession(options)))(sessionOptions);
  try {
    await session.start();
  } catch (error) {
    session.dispose();
    throw error;
  }
  return new ChromiumConsoleLogin(session, deps, normalizeTimeoutMs2(deps.timeoutMs));
}
async function startBaizhiBrowserLogin(options = {}) {
  return await createChromiumBaizhiLogin({
    ...options.product === undefined ? {} : { product: options.product },
    ...options.timeoutMs === undefined ? {} : { timeoutMs: options.timeoutMs },
    ...options.sessionFactory === undefined ? {} : { sessionFactory: options.sessionFactory },
    ...options.log === undefined ? {} : { log: options.log }
  });
}

// ../root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-auth.js
var BAIZHI_EXPIRY_ACCESSORS = {
  expiresAtOf: baizhiCredentialExpiresAtMs,
  identityOf: baizhiIdentityOf
};
function parseBaizhiCredential(value) {
  try {
    const parsed = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null && typeof parsed.access_token === "string" && parsed.access_token.length > 0 ? parsed : undefined;
  } catch {
    return;
  }
}

class BaizhiAuth extends Service2 {
  product;
  credentialRefName;
  browserLoginFactory;
  exchangeKey;
  active = true;
  constructor(ctx, options = {}) {
    const product = options.product ?? BAIZHI;
    super(ctx, options.serviceName ?? `${product.id}Auth`);
    this.product = product;
    this.credentialRefName = product.defaultCredentialRef;
    this.browserLoginFactory = options.browserLoginFactory ?? startBaizhiBrowserLogin;
    this.exchangeKey = options.exchangeKey ?? exchangeBaizhiSessionForKey;
  }
  async status(pool) {
    if (pool === undefined) {
      const resolved = await this.ctx.credentials.resolve(credentialRef6(this.credentialRefName)).catch(() => {
        return;
      });
      if (resolved === undefined)
        return { configured: false, refreshable: false };
      const credential = parseBaizhiCredential(resolved.value);
      if (credential === undefined)
        return { configured: false, refreshable: false };
      const expiresAt = baizhiCredentialExpiresAtMs(credential);
      return {
        configured: true,
        source: "api-key",
        refreshable: false,
        ...expiresAt === undefined ? {} : { expiresAt }
      };
    }
    const entries = pool.listAccountsByProvider(this.product.id);
    for (const entry of entries) {
      const credential = await this.readCredential(entry.credentialRef);
      if (credential === undefined)
        continue;
      const expiresAt = baizhiCredentialExpiresAtMs(credential);
      return {
        configured: true,
        source: "api-key",
        refreshable: false,
        ...expiresAt === undefined ? {} : { expiresAt }
      };
    }
    return { configured: false, refreshable: false };
  }
  async refresh() {
    const resolved = await this.ctx.credentials.resolve(credentialRef6(this.credentialRefName)).catch(() => {
      return;
    });
    if (resolved === undefined || parseBaizhiCredential(resolved.value) === undefined) {
      throw new Error(`百智云：凭据 ${this.credentialRefName} 不可用。` + "百智云的 API Key 没有续期端点，请在 Jet Hub 的「百智云」面板重新粘贴一个 Key。");
    }
  }
  async refreshAccountCredential(refName, pool, accountId) {
    const credential = await this.readCredential(refName);
    if (credential === undefined) {
      throw new Error(`百智云：凭据 ${refName} 不可用或不是合法的 API Key 凭据。` + "请在 Jet Hub 的「百智云」面板重新粘贴一个 Key。");
    }
    await syncAccountExpiry({
      pool,
      provider: this.product.id,
      credential,
      accessors: BAIZHI_EXPIRY_ACCESSORS,
      ...accountId === undefined ? {} : { accountId },
      tag: "[baizhi]"
    });
  }
  async refreshAll(pool) {
    if (pool === undefined)
      return;
    const entries = pool.listAccountsByProvider(this.product.id);
    for (const entry of entries) {
      const credential = await this.readCredential(entry.credentialRef);
      if (credential === undefined) {
        this.ctx.logger?.warn?.(`[baizhi] 账号 ${entry.id} 的凭据 ${entry.credentialRef} 不可用，跳过对账`);
        continue;
      }
      await syncAccountExpiry({
        pool,
        provider: this.product.id,
        credential,
        accessors: BAIZHI_EXPIRY_ACCESSORS,
        accountId: entry.id,
        current: {
          ...entry.expiresAt === undefined ? {} : { expiresAt: entry.expiresAt },
          refreshable: entry.refreshable
        },
        tag: "[baizhi]",
        warn: (message) => this.ctx.logger?.warn?.(message)
      });
    }
  }
  async loginSessionViaBrowser(options = {}) {
    const timeoutMs = options.timeoutMs ?? BAIZHI_BROWSER_LOGIN_TIMEOUT_MS2;
    const deadline = Date.now() + timeoutMs;
    let login;
    let lastError;
    try {
      login = await this.browserLoginFactory({
        product: this.product,
        timeoutMs,
        log: (message) => this.ctx.logger?.info?.(message)
      });
      while (Date.now() < deadline) {
        const cookie = await login.waitForSessionCookie(deadline - Date.now());
        if (cookie === undefined)
          return;
        if (!this.active)
          return;
        const profile = await fetchBaizhiProfile(cookie, this.product, {
          warn: (message) => this.ctx.logger?.warn?.(message)
        });
        if (profile.ok) {
          return {
            session_cookie: cookie,
            ...profile.name === undefined ? {} : { nickname: profile.name },
            ...profile.userId === undefined ? {} : { user_id: profile.userId }
          };
        }
        if (!isBaizhiSessionPendingError(profile.error)) {
          throw new Error(`百智云：读取控制台登录态失败（${profile.error}）`);
        }
        lastError = profile.error;
        await delay2(Math.min(BAIZHI_SESSION_RETRY_MS, Math.max(0, deadline - Date.now())));
      }
      throw new Error(`百智云：浏览器窗口里还没有完成登录（${lastError ?? "等待超时"}）。` + "请重新点击账号卡片上的「登录」，并在弹出的窗口里走完控制台登录流程。");
    } finally {
      login?.close();
    }
  }
  async loginViaBrowser(options = {}) {
    const timeoutMs = options.timeoutMs ?? BAIZHI_BROWSER_LOGIN_TIMEOUT_MS2;
    const deadline = Date.now() + timeoutMs;
    let login;
    let lastSessionError;
    try {
      login = await this.browserLoginFactory({
        product: this.product,
        timeoutMs,
        log: (message) => this.ctx.logger?.info?.(message)
      });
      while (Date.now() < deadline) {
        const cookie = await login.waitForSessionCookie(deadline - Date.now());
        if (cookie === undefined)
          return;
        if (!this.active)
          return;
        const result = await this.exchangeKey(cookie, this.product, {
          warn: (message) => this.ctx.logger?.warn?.(message)
        });
        if (result.ok) {
          const profile = await fetchBaizhiProfile(cookie, this.product, {
            warn: (message) => this.ctx.logger?.warn?.(message)
          }).catch(() => {
            return;
          });
          const nickname = profile !== undefined && profile.ok ? profile.name : undefined;
          const userId = profile !== undefined && profile.ok ? profile.userId : undefined;
          const issued = result.key;
          return {
            access_token: issued.apiKey,
            session_cookie: cookie,
            ...nickname === undefined ? {} : { nickname },
            ...userId === undefined ? {} : { user_id: userId }
          };
        }
        if (!isBaizhiSessionPendingError(result.error)) {
          throw new Error(`百智云：已读到网页登录态，但换取 API Key 失败（${result.error}）`);
        }
        lastSessionError = result.error;
        await delay2(Math.min(BAIZHI_SESSION_RETRY_MS, Math.max(0, deadline - Date.now())));
      }
      throw new Error(`百智云：浏览器窗口里还没有完成登录（${lastSessionError ?? "等待超时"}）。` + "请重新点击「+ 新建账号」，并在弹出的窗口里走完控制台登录流程。");
    } finally {
      login?.close();
    }
  }
  async logout() {
    this.active = false;
  }
  stop() {
    this.active = false;
  }
  async checkExpired(pool) {
    const status = await this.status(pool);
    if (!status.configured)
      return true;
    if (status.expiresAt === undefined)
      return false;
    return isBaizhiExpired({ access_token: "", expires_at: String(status.expiresAt) });
  }
  async readCredential(refName) {
    const resolved = await this.ctx.credentials.resolve(credentialRef6(refName)).catch(() => {
      return;
    });
    if (resolved === undefined)
      return;
    return parseBaizhiCredential(resolved.value);
  }
}
function isBaizhiSessionPendingError(message) {
  return /HTTP 40[13]/.test(message) || message.includes("网页登录态未生效");
}
var BAIZHI_SESSION_RETRY_MS = 3000;
var BAIZHI_BROWSER_LOGIN_TIMEOUT_MS2 = 240000;
function delay2(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms));
  });
}
export {
  BAIZHI_MAX_ROTATE,
  BaizhiAdapter,
  BaizhiAuth,
  MonkeycodeAdapter,
  MonkeycodeAuth,
  isBaizhiSessionPendingError,
  parseBaizhiCredential,
  parseMonkeycodeCredential,
  registerBaizhiLlm,
  registerMonkeycodeLlm
};
