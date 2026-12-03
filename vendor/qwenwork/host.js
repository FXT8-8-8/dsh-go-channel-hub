// src/shared/sites.ts
var SITE_CN = "cn";
var SITE_INTL = "intl";
var SITE_IDS = [SITE_CN, SITE_INTL];
var MAX_INPUT_TOKENS = 1e6;
var DEFAULT_MAX_OUTPUT_TOKENS = 131072;
var MAX_OUTPUT_TOKENS = DEFAULT_MAX_OUTPUT_TOKENS;
var HARD_MAX_OUTPUT_TOKENS = 393216;
var CN_FALLBACK_MODELS = Object.freeze([
  Object.freeze({
    id: "flash",
    shortName: "\u6807\u51C6",
    billingRate: 0.1,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    isDefault: true,
    isRecommended: true
  }),
  Object.freeze({
    id: "pro",
    shortName: "\u9AD8\u7EA7",
    billingRate: 1,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS
  }),
  Object.freeze({
    id: "deepseek-flash",
    shortName: "DeepSeek-Flash",
    billingRate: 0.1,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    isNew: true
  }),
  Object.freeze({
    id: "deepseek-v4-pro",
    shortName: "Deepseek-V4-Pro",
    billingRate: 0.2,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    isNew: true
  }),
  Object.freeze({
    id: "qwen4-max",
    shortName: "Qwen4-Max",
    billingRate: 1.6,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS
  }),
  Object.freeze({
    id: "qwen3.8-max-preview",
    shortName: "Qwen3.8-Max",
    billingRate: 1.8,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    isNew: true
  })
]);
var INTL_FALLBACK_MODELS = Object.freeze([
  Object.freeze({
    id: "qwork-advanced",
    shortName: "Pro",
    billingRate: null,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    isDefault: true
  }),
  Object.freeze({
    id: "qwork-auto",
    shortName: "Standard\uFF5CQwen3.8-Flash",
    billingRate: null,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    isRecommended: true
  }),
  Object.freeze({
    id: "qwork-ultimate",
    shortName: "Flagship",
    billingRate: null,
    supportsImages: true,
    isReasoning: true,
    contextWindow: MAX_INPUT_TOKENS,
    maxTokens: DEFAULT_MAX_OUTPUT_TOKENS
  })
]);
var SITES = Object.freeze({
  [SITE_CN]: Object.freeze({
    id: SITE_CN,
    label: "QwenWork",
    provider: "qwenwork",
    gateway: "https://gateway.qwenwork.cn",
    clientId: "e883ade2-e6e3-4d6d-adf7-f92ceff5fdcb",
    redirectUri: "qwenwork-cn://",
    cosyVersion: "1.1.32",
    appVersion: "1.0.5",
    appReleaseVersion: "1.0.5-26090806",
    appBuild: "26090806",
    credentialFile: "qwenwork-desktop.json",
    envCredentialFile: "QWENWORK_CREDENTIAL_FILE",
    machineIdFile: "qwenwork-machine-id",
    wallets: true,
    fallbackModels: CN_FALLBACK_MODELS
  }),
  [SITE_INTL]: Object.freeze({
    id: SITE_INTL,
    label: "QwenWork Global",
    provider: "qwenwork-intl",
    gateway: "https://gateway.qwenwork.ai",
    clientId: "cc65e5fc-05bd-4f5d-a4e8-0df19aa3d75a",
    redirectUri: "qwenwork://",
    cosyVersion: "1.1.71",
    appVersion: "1.4.1",
    appReleaseVersion: "1.4.1-26111002",
    appBuild: "26111002",
    credentialFile: "qwenwork-global.json",
    envCredentialFile: "QWENWORK_INTL_CREDENTIAL_FILE",
    machineIdFile: "qwenwork-machine-id",
    wallets: false,
    fallbackModels: INTL_FALLBACK_MODELS
  })
});
var SITE_ALIASES = Object.freeze({
  cn: SITE_CN,
  china: SITE_CN,
  qwenwork: SITE_CN,
  "qwenwork-cn": SITE_CN,
  intl: SITE_INTL,
  global: SITE_INTL,
  ai: SITE_INTL,
  international: SITE_INTL,
  "qwenwork-intl": SITE_INTL,
  "qwenwork-global": SITE_INTL
});
function parseSiteId(value) {
  if (typeof value !== "string") return void 0;
  const raw = value.trim().toLowerCase();
  return raw === "" ? void 0 : SITE_ALIASES[raw];
}
function normalizeSiteId(value, fallback = SITE_CN) {
  return parseSiteId(value) ?? fallback;
}
function siteOf(siteId) {
  return SITES[siteId];
}
function siteIdOfProvider(provider) {
  if (typeof provider !== "string") return void 0;
  return SITE_IDS.find((id) => SITES[id].provider === provider);
}
function formatBillingRate(rate) {
  if (typeof rate !== "number" || !Number.isFinite(rate)) return "";
  if (rate === 0) return "\u514D\u8D39";
  return `x${rate.toFixed(2)}`;
}
function formatModelDisplayName(entry) {
  const parts = [entry.shortName || entry.id];
  const rate = formatBillingRate(entry.billingRate);
  if (rate !== "") parts.push(rate);
  if (entry.isDefault === true) parts.push("\u9ED8\u8BA4");
  if (entry.isRecommended === true) parts.push("\u63A8\u8350");
  if (entry.isNew === true) parts.push("\u65B0");
  return parts.join(" \xB7 ");
}
function describeModel(entry) {
  const rate = formatBillingRate(entry.billingRate);
  const ctx = entry.contextWindow >= 1e6 ? "1M" : `${Math.round(entry.contextWindow / 1e3)}K`;
  return [
    entry.supportsImages ? "\u89C6\u89C9" : "\u4EC5\u6587\u672C",
    ctx,
    rate === "" ? void 0 : rate
  ].filter((item) => typeof item === "string" && item !== "").join(" \xB7 ");
}
function normalizeModelKey(model, catalog) {
  return catalog.find((entry) => entry.id === model)?.id ?? model;
}

// src/shared/contracts.ts
var PLUGIN_CORDIS_NAME = "llm-qwenwork";
var ROUTE_PREFIX = "/plugins/dsh-qwenwork-connect";
var STATUS_PATH = `${ROUTE_PREFIX}/status`;
var LOGIN_START_PATH = `${ROUTE_PREFIX}/login/start`;
var LOGIN_STATUS_PATH = `${ROUTE_PREFIX}/login/status`;
var LOGOUT_PATH = `${ROUTE_PREFIX}/logout`;
var MODELS_TOGGLE_PATH = `${ROUTE_PREFIX}/models/toggle`;
var SETTINGS_PATH = `${ROUTE_PREFIX}/settings`;
function siteFromRequestUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl === "") return SITE_CN;
  const qIndex = rawUrl.indexOf("?");
  if (qIndex === -1) return SITE_CN;
  try {
    const params = new URLSearchParams(rawUrl.slice(qIndex + 1));
    return normalizeSiteId(params.get("site"), SITE_CN);
  } catch {
    return SITE_CN;
  }
}

// src/host/adapter.ts
import {
  EMPTY_RESPONSE_CODE,
  IMAGE_OFFLOAD_REQUIRED_CODE,
  LlmAdapter,
  LlmError,
  ProviderRequestId,
  ToolCallId,
  attributionHeaders,
  createUserMessage,
  offloadedImageText,
  projectOffloadedImages,
  requestImageHandleText,
  requiredImageOffload,
  resolveImageAttachmentAccess,
  resolveRetryPolicy,
  textOnlyImageText
} from "@deepseek-ai/dsh-llm";

// src/core/errors.ts
var QwenErrorCode = {
  CREDENTIALS_MISSING: "CREDENTIALS_MISSING",
  SCHEMA_INVALID: "SCHEMA_INVALID",
  TOKEN_EXPIRED_NO_REFRESH: "TOKEN_EXPIRED_NO_REFRESH",
  REFRESH_REJECTED: "REFRESH_REJECTED",
  REFRESH_NETWORK: "REFRESH_NETWORK",
  API_UNAUTHORIZED: "API_UNAUTHORIZED",
  API_ERROR: "API_ERROR",
  TLS_CERTIFICATE: "TLS_CERTIFICATE"
};
var RECOVERY_HINTS = Object.freeze({
  [QwenErrorCode.CREDENTIALS_MISSING]: "\u5C1A\u672A\u767B\u5F55\u5343\u95EE\u529E\u516C\u3002\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u5361\u7247\u70B9\u51FB\u300C\u767B\u5F55\u300D\uFF0C\u6216\u8FD0\u884C `npx dsh-qwenwork-connect login`\u3002",
  [QwenErrorCode.SCHEMA_INVALID]: "\u672C\u5730\u51ED\u636E\u683C\u5F0F\u65E0\u6548\u6216\u5DF2\u635F\u574F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  [QwenErrorCode.TOKEN_EXPIRED_NO_REFRESH]: "\u767B\u5F55\u5DF2\u8FC7\u671F\u4E14\u7F3A\u5C11 refresh token\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  [QwenErrorCode.REFRESH_REJECTED]: "\u7EED\u671F\u88AB\u7F51\u5173\u62D2\u7EDD\uFF08refresh token \u53EF\u80FD\u5DF2\u64A4\u9500\u6216\u8FC7\u671F\uFF09\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  [QwenErrorCode.REFRESH_NETWORK]: "\u7EED\u671F\u65F6\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002",
  [QwenErrorCode.API_UNAUTHORIZED]: "\u63A5\u53E3\u9274\u6743\u5931\u8D25\uFF0C\u767B\u5F55\u6001\u53EF\u80FD\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  [QwenErrorCode.API_ERROR]: "\u4E0A\u6E38\u7F51\u5173\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  [QwenErrorCode.TLS_CERTIFICATE]: "\u4F01\u4E1A VPC \u7F51\u5173\u8BC1\u4E66\u6821\u9A8C\u5931\u8D25\u3002\u8BF7\u5728\u63D2\u4EF6\u914D\u7F6E\u4E2D\u8BBE\u7F6E `vpc.caCertPath`\uFF08\u81EA\u7B7E\u6839\u8BC1\u4E66\u8DEF\u5F84\uFF09\u6216\u663E\u5F0F\u5F00\u542F `vpc.insecureTls: true`\u3002"
});
var QwenError = class extends Error {
  code;
  recovery;
  retryable;
  status;
  constructor(code, message, opts = {}) {
    super(message, opts.cause !== void 0 ? { cause: opts.cause } : void 0);
    this.name = "QwenError";
    this.code = code;
    this.recovery = opts.recovery ?? RECOVERY_HINTS[code];
    this.retryable = opts.retryable ?? false;
    this.status = opts.status;
  }
  toJSON() {
    return {
      code: this.code,
      message: redactSecrets(this.message),
      ...this.recovery !== "" ? { recovery: redactSecrets(this.recovery) } : {},
      retryable: this.retryable
    };
  }
};
function isQwenError(error) {
  return error instanceof QwenError;
}
var JWT_RE = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/gu;
var BEARER_RE = /\b(Bearer\s+)[A-Za-z0-9._~+/-]+=*/giu;
var SECRET_KV_RE = /(\b(?:code|token|refresh_token|access_token|id_token|secret|password)=)[^&\s]+/giu;
function redactSecrets(input, maxLength = 500) {
  const raw = input instanceof Error ? input.message : String(input ?? "");
  return raw.replace(JWT_RE, "[redacted token]").replace(BEARER_RE, "$1[redacted]").replace(SECRET_KV_RE, "$1[redacted]").slice(0, maxLength);
}
var TLS_ERROR_CODES = /* @__PURE__ */ new Set([
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UNABLE_TO_GET_ISSUER_CERT",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "CERT_HAS_EXPIRED",
  "ERR_TLS_CERT_ALTNAME_INVALID"
]);
function isTlsCertError(error) {
  let cur = error;
  for (let depth = 0; depth < 5 && cur !== null && typeof cur === "object"; depth += 1) {
    const rec = cur;
    if (typeof rec.code === "string" && TLS_ERROR_CODES.has(rec.code)) return true;
    cur = rec.cause;
  }
  return false;
}
var QUEUED_CODE = "10605";
var CONTENT_BLOCKED_CODE = "406";
var QUOTA_CODES = /* @__PURE__ */ new Set(["110", "112", "113", "114", "115", "116", "117", "118", "119", "122"]);
var REQUEST_CODES = /* @__PURE__ */ new Set(["416", "430", "80411", "80412", "100400", "100401", "100403"]);
var ALL_MODELS_FAILED_RE = /all models failed/i;
var UPSTREAM_FAILED_RE = /error in upstream response/i;
var QUOTA_TEXT_RE = /quota|credits?|usage limit|insufficient (?:balance|quota|credits?)|out of credits?|exceeded.*(?:quota|limit)|余额不足|额度/i;
var DEFAULT_BUSY_WAIT_SEC = 30;
function parseUpstreamFailureText(input) {
  if (isRecord(input)) return fromParsedRecord(input);
  const raw = typeof input === "string" ? input.trim() : "";
  if (raw === "") return {};
  const parsed = tryParseJson(raw);
  if (!isRecord(parsed)) return { message: raw.slice(0, 400) };
  return fromParsedRecord(parsed);
}
function fromParsedRecord(json) {
  const status = toPositiveInt(json.statusCodeValue ?? json.statusCode);
  let code = json.code === void 0 || json.code === null ? "" : String(json.code);
  let message = typeof json.message === "string" ? json.message : "";
  let queue = isRecord(json.queue) ? json.queue : void 0;
  if (json.details !== void 0) {
    const details = typeof json.details === "string" ? tryParseJson(json.details) : json.details;
    const detailMessage = isRecord(details) && isRecord(details.error) && typeof details.error.message === "string" ? details.error.message : void 0;
    if (detailMessage !== void 0 && detailMessage !== "") {
      message = message === "" ? detailMessage : `${message}: ${detailMessage}`;
    }
  }
  const nested = tryParseJson(message);
  if (isRecord(nested)) {
    if (["", "401", "403"].includes(code) && nested.code !== void 0 && nested.code !== null) {
      code = String(nested.code);
    }
    if (typeof nested.message === "string" && nested.message !== "") {
      message = nested.message;
    }
    if (queue === void 0 && isRecord(nested.queue)) queue = nested.queue;
    if (queue === void 0 && hasQueueFields(nested)) queue = nested;
  }
  return {
    ...status === void 0 ? {} : { status },
    ...code === "" ? {} : { code },
    ...message === "" ? {} : { message },
    ...queue === void 0 ? {} : { queue }
  };
}
function classifyUpstreamFailure(input = {}, options = {}) {
  const status = toPositiveInt(input.status);
  const code = input.code ?? "";
  const message = typeof input.message === "string" && input.message.trim() !== "" ? redactSecrets(input.message.trim(), 400) : status === void 0 ? "upstream error" : `HTTP ${status}`;
  const queue = isRecord(input.queue) ? input.queue : void 0;
  if (code === QUEUED_CODE || queue?.isQueued === true || queue?.serviceAvailable === false) {
    const waitSec = retryAfterSecondsOf(queue);
    const label = queue?.isQueued === true ? "\u5DF2\u6392\u961F" : "\u6B63\u5FD9";
    return {
      status: 503,
      kind: "QUEUED",
      llmCode: "SERVER",
      message: `\u5343\u95EE\u529E\u516C${label}\uFF08queued\uFF09\uFF0C\u7EA6 ${waitSec} \u79D2\u540E\u91CD\u8BD5\uFF1A${message}`,
      retryAfterMs: waitSec * 1e3
    };
  }
  if (QUOTA_CODES.has(code)) {
    return {
      status: 429,
      kind: "QUOTA_EXCEEDED",
      llmCode: "QUOTA",
      message: `\u7528\u91CF\u5DF2\u7528\u5B8C\uFF08insufficient quota\uFF09\uFF1A${message}`
    };
  }
  if (code === CONTENT_BLOCKED_CODE || status === 406) {
    const detail = options.afterOutput === true ? `\u8F93\u51FA\u4E2D\u9014\u89E6\u53D1\u5343\u95EE\u529E\u516C\u5185\u5BB9\u5B89\u5168\u5BA1\u6838\uFF08406\uFF09\uFF1A${message}\u3002\u5386\u53F2\u4E0A\u4E0B\u6587\u901A\u5E38\u672A\u53D7\u5F71\u54CD\uFF0C\u53EF\u76F4\u63A5\u53D1\u9001\u300C\u7EE7\u7EED\u300D\u6062\u590D\uFF0C\u65E0\u9700\u6E05\u7A7A\u4E0A\u4E0B\u6587\u3002` : `\u89E6\u53D1\u5343\u95EE\u529E\u516C\u5185\u5BB9\u5B89\u5168\u5BA1\u6838\uFF08406\uFF09\uFF1A${message}\u3002\u82E5\u662F\u8BEF\u62E6\u622A\uFF0C\u53EF\u76F4\u63A5\u53D1\u9001\u300C\u7EE7\u7EED\u300D\u6216\u8C03\u6574\u63AA\u8F9E\u540E\u91CD\u8BD5\uFF0C\u901A\u5E38\u65E0\u9700\u6E05\u7A7A\u4E0A\u4E0B\u6587\u3002`;
    return {
      status: 400,
      kind: "CONTENT_BLOCKED",
      llmCode: "INVALID_REQUEST",
      message: detail
    };
  }
  if (REQUEST_CODES.has(code)) {
    return {
      status: 400,
      kind: "INVALID_REQUEST",
      llmCode: "INVALID_REQUEST",
      message: `\u5343\u95EE\u529E\u516C\u62D2\u7EDD\u4E86\u8FD9\u6B21\u8BF7\u6C42\uFF08${code}\uFF09\uFF1A${message}`
    };
  }
  if (status === 402 || code === "402") {
    return {
      status: 402,
      kind: "QUOTA_EXCEEDED",
      llmCode: "QUOTA",
      message: `\u5F53\u524D\u8D26\u53F7\u989D\u5EA6\u6216\u5957\u9910\u4E0D\u652F\u6301\u6B64\u6B21\u8BF7\u6C42\uFF08HTTP 402\uFF09\uFF1A${message}`
    };
  }
  if (status === 400 || code === "400") {
    return {
      status: 400,
      kind: "INVALID_REQUEST",
      llmCode: "INVALID_REQUEST",
      message: `\u5343\u95EE\u529E\u516C\u62D2\u7EDD\u4E86\u8FD9\u6B21\u8BF7\u6C42\uFF08HTTP 400\uFF0C\u53C2\u6570\u53EF\u80FD\u8D85\u51FA\u6A21\u578B\u9650\u5236\uFF09\uFF1A${message}`
    };
  }
  if (UPSTREAM_FAILED_RE.test(message)) {
    return {
      status: 502,
      kind: "SERVER",
      llmCode: "SERVER",
      message: `\u4E0A\u6E38\u670D\u52A1\u9519\u8BEF\uFF08HTTP 502\uFF09\uFF1A${message}`
    };
  }
  if (ALL_MODELS_FAILED_RE.test(message)) {
    return {
      status: 503,
      kind: "MODEL_POOL_BUSY",
      llmCode: "SERVER",
      message: `\u5343\u95EE\u529E\u516C\u6A21\u578B\u6C60\u6682\u65F6\u4E0D\u53EF\u7528\uFF08model pool busy\uFF09\uFF0C\u7EA6 ${DEFAULT_BUSY_WAIT_SEC} \u79D2\u540E\u91CD\u8BD5\uFF1A${message}`,
      retryAfterMs: DEFAULT_BUSY_WAIT_SEC * 1e3
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 401,
      kind: "AUTH",
      llmCode: "AUTH",
      message: `\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\uFF08\u4E0A\u6E38 ${status}\uFF1A${message}\uFF09`
    };
  }
  if (QUOTA_TEXT_RE.test(message)) {
    return {
      status: 429,
      kind: "QUOTA_EXCEEDED",
      llmCode: "QUOTA",
      message: `\u7528\u91CF\u5DF2\u7528\u5B8C\uFF08insufficient quota\uFF09\uFF1A${message}`
    };
  }
  if (status === 429) {
    return {
      status: 429,
      kind: "MODEL_POOL_BUSY",
      llmCode: "RATE_LIMIT",
      message: `\u4E0A\u6E38\u9650\u6D41\uFF08rate limit\uFF09\uFF0C\u7EA6 ${DEFAULT_BUSY_WAIT_SEC} \u79D2\u540E\u91CD\u8BD5\uFF1A${message}`,
      retryAfterMs: DEFAULT_BUSY_WAIT_SEC * 1e3
    };
  }
  if (status !== void 0 && status >= 500) {
    return { status, kind: "SERVER", llmCode: "SERVER", message };
  }
  if (status === 400) {
    return { status: 400, kind: "INVALID_REQUEST", llmCode: "INVALID_REQUEST", message };
  }
  return {
    status: status ?? 502,
    kind: status !== void 0 && status >= 500 ? "SERVER" : "INVALID_REQUEST",
    llmCode: status !== void 0 && status >= 500 ? "SERVER" : "INVALID_REQUEST",
    message
  };
}
function retryAfterSecondsOf(queue) {
  const n = Number(queue?.retryAfterSeconds);
  return Number.isFinite(n) && n > 0 ? Math.ceil(n) : DEFAULT_BUSY_WAIT_SEC;
}
function hasQueueFields(value) {
  return "isQueued" in value || "serviceAvailable" in value || "retryAfterSeconds" in value;
}
function toPositiveInt(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : void 0;
}
function tryParseJson(value) {
  if (value.trim() === "") return void 0;
  try {
    return JSON.parse(value);
  } catch {
    return void 0;
  }
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// src/core/gateway-client.ts
import crypto2 from "node:crypto";

// src/core/cosy.ts
import {
  constants,
  createCipheriv,
  createHash,
  publicEncrypt,
  randomBytes,
  randomUUID
} from "node:crypto";
var COSY_RSA_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDA8iMH5c02LilrsERw9t6Pv5Nc
4k6Pz1EaDicBMpdpxKduSZu5OANqUq8er4GM95omAGIOPOh+Nx0spthYA2BqGz+l
6HRkPJ7S236FZz73In/KVuLnwI8JJ2CbuJap8kvheCCZpmAWpb/cPx/3Vr/J6I17
XcW+ML9FoCI6AOvOzwIDAQAB
-----END PUBLIC KEY-----`;
var ALPHABET = "_doRTgHZBKcGVjlvpC,@aFSx#DPuNJme&i*MzLOEn)sUrthbf%Y^w.(kIQyXqWA!";
var PAD = "$";
var ALPHABET_INDEX = new Map(
  [...ALPHABET].map((ch, idx) => [ch, idx])
);
var textEncoder = new TextEncoder();
var textDecoder = new TextDecoder("utf-8");
function encodeBody(text) {
  return swapThirds(segmentEncode(textEncoder.encode(text)));
}
function decodeBody(wire) {
  const s = swapThirds(wire);
  const out = [];
  for (let g = 0; g + 4 <= s.length; g += 4) {
    const vals = [];
    for (let i = g; i < g + 4; i += 1) {
      const ch = s[i];
      if (ch === PAD) continue;
      const idx = ALPHABET_INDEX.get(ch);
      if (idx === void 0) {
        throw new Error("qwenwork: body contains unknown character, not COSY encoded");
      }
      vals.push(idx);
    }
    let x = 0;
    for (const v of vals) x = x * 64 + v;
    const n = Math.floor(6 * vals.length / 8);
    for (let k = 0; k < n; k += 1) {
      out.push(Math.floor(x / 2 ** (6 * vals.length - 8 * (k + 1))) & 255);
    }
  }
  return textDecoder.decode(new Uint8Array(out));
}
function looksEncoded(text) {
  const t = String(text ?? "").trim();
  if (t === "" || t.startsWith("{") || t.startsWith("[")) return false;
  for (let i = 0; i < t.length; i += 1) {
    const ch = t[i];
    if (ch !== PAD && !ALPHABET_INDEX.has(ch)) return false;
  }
  return true;
}
function signedPath(url) {
  let pathname = new URL(url).pathname;
  if (pathname.startsWith("/algo")) pathname = pathname.slice(5);
  return pathname;
}
function buildCosyHeaders(params) {
  const user = params.credential.user;
  const uid = String(user?.id ?? "");
  const token = params.credential.token;
  if (uid === "" || token === "") {
    throw new Error("qwenwork: COSY signing requires non-empty uid and token");
  }
  if (params.machineId === "") {
    throw new Error("qwenwork: COSY signing requires non-empty machineId");
  }
  const { info, key } = buildUserBlob({
    uid,
    name: user?.name ?? "",
    email: user?.email ?? "",
    token
  });
  const payload = Buffer.from(
    JSON.stringify({
      version: "v1",
      requestId: randomUUID(),
      info,
      cosyVersion: params.cosyVersion,
      ideVersion: ""
    })
  ).toString("base64");
  const path3 = signedPath(params.url);
  const ts = Math.floor(Date.now() / 1e3);
  const body = params.body ?? "";
  const signature = createHash("md5").update(`${payload}
${key}
${ts}
${body}
${path3}`).digest("hex");
  const headers = {
    ...params.extraHeaders,
    Accept: params.mode === "chat" ? "text/event-stream" : "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer COSY.${payload}.${signature}`,
    "Cosy-Business-Product": "qoder_work",
    "Cosy-Business-Type": "agent",
    "Cosy-ClientType": "6",
    "Cosy-Data-Policy": user?.dataPolicyAgreed === false ? "disagree" : "agree",
    "Cosy-Date": String(ts),
    "Cosy-Key": key,
    "Cosy-MachineId": params.machineId,
    "Cosy-MachineToken": params.machineId,
    "Cosy-MachineType": "5",
    ...user?.organizationId ? { "Cosy-Organization-Id": user.organizationId } : {},
    "Cosy-Scene": "assistant",
    "Cosy-User": uid,
    "Cosy-Version": params.cosyVersion,
    "Login-Version": "v2"
  };
  if (params.mode === "chat") {
    headers["Cache-Control"] = "no-cache";
    headers.Connection = "keep-alive";
    if (params.modelKey !== void 0 && params.modelKey !== "") {
      headers["X-Model-Key"] = params.modelKey;
    }
  }
  return { headers, payload, signature, timestamp: ts };
}
function buildUserBlob(input) {
  const raw = JSON.stringify({
    uid: input.uid,
    aid: "",
    name: input.name,
    email: input.email,
    security_oauth_token: input.token
  });
  const key = Buffer.from(randomBytes(8).toString("hex").slice(0, 16));
  const cipher = createCipheriv("aes-128-cbc", key, key);
  const info = Buffer.concat([cipher.update(raw, "utf8"), cipher.final()]).toString("base64");
  const wrapped = publicEncrypt(
    { key: COSY_RSA_PUBLIC_KEY, padding: constants.RSA_PKCS1_PADDING },
    key
  ).toString("base64");
  return { info, key: wrapped };
}
function segmentEncode(bytes) {
  let s = "";
  let acc = 0;
  let nb = 0;
  for (const b of bytes) {
    acc = (acc << 8 | b) & 16777215;
    nb += 8;
    while (nb >= 6) {
      nb -= 6;
      s += ALPHABET[acc >> nb & 63];
    }
  }
  if (nb > 0) s += ALPHABET[acc << 6 - nb & 63];
  while (s.length % 4 !== 0) s += PAD;
  return s;
}
function swapThirds(s) {
  const t = Math.floor(s.length / 3);
  return t > 0 ? s.slice(s.length - t) + s.slice(t, s.length - t) + s.slice(0, t) : s;
}

// src/core/credentials.ts
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
function defaultMachineIdPath(homeDir = os.homedir()) {
  return path.join(homeDir, ".dsh", "qwenwork-machine-id");
}
function defaultCredentialPath(siteId, homeDir = os.homedir()) {
  return path.join(homeDir, ".dsh", siteOf(siteId).credentialFile);
}
function resolveSiteCredentialPath(siteId, explicit, env = process.env, homeDir = os.homedir()) {
  if (typeof explicit === "string" && explicit !== "") return explicit;
  const site = siteOf(siteId);
  const fromEnv = env[site.envCredentialFile];
  if (typeof fromEnv === "string" && fromEnv.trim() !== "") return fromEnv.trim();
  return defaultCredentialPath(siteId, homeDir);
}
async function getOrCreateMachineId(filePath = defaultMachineIdPath()) {
  try {
    const existing = (await fs.readFile(filePath, "utf8")).trim();
    if (existing.length > 0) return existing;
  } catch {
  }
  const id = crypto.randomUUID();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, id, { mode: 384 });
  } catch {
  }
  return id;
}
function decodeJwtPayload(token) {
  if (typeof token !== "string" || token === "") return null;
  const parts = token.split(".");
  if (parts.length < 2 || !parts[1]) return null;
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const parsed = JSON.parse(json);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
function isTokenExpired(credential, skewMs = 6e4, now = Date.now()) {
  if (!credential.expiresAt) return false;
  const ts = Date.parse(credential.expiresAt);
  if (Number.isNaN(ts)) return false;
  return ts - skewMs <= now;
}
function normalizeCredential(raw, siteId) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new QwenError(QwenErrorCode.SCHEMA_INVALID, "\u51ED\u636E\u5185\u5BB9\u4E0D\u662F\u5408\u6CD5\u5BF9\u8C61\u3002");
  }
  const rec = raw;
  const token = typeof rec.token === "string" && rec.token !== "" ? rec.token : "";
  if (token === "") {
    throw new QwenError(QwenErrorCode.SCHEMA_INVALID, "\u51ED\u636E\u7F3A\u5C11 token \u5B57\u6BB5\u3002");
  }
  const refreshToken = typeof rec.refreshToken === "string" ? rec.refreshToken : "";
  const claims = decodeJwtPayload(token) ?? {};
  const rawUser = typeof rec.user === "object" && rec.user !== null && !Array.isArray(rec.user) ? rec.user : {};
  const organizationId = asNonEmptyString(rawUser.organizationId) ?? asNonEmptyString(rawUser.organization_id) ?? asNonEmptyString(claims.biz_org_id) ?? null;
  const user = {
    id: asNonEmptyString(rawUser.id) ?? asNonEmptyString(rawUser.uid) ?? asNonEmptyString(claims.user_id) ?? asNonEmptyString(claims.sub) ?? null,
    name: asNonEmptyString(rawUser.name) ?? asNonEmptyString(claims.username) ?? null,
    username: asNonEmptyString(rawUser.username) ?? asNonEmptyString(claims.username) ?? null,
    email: asNonEmptyString(rawUser.email) ?? asNonEmptyString(claims.email) ?? null,
    organizationId,
    dataPolicyAgreed: rawUser.dataPolicyAgreed === false || rawUser.data_policy_agreed === false ? false : true
  };
  const loginDeviceId = asNonEmptyString(rec.loginDeviceId) ?? asNonEmptyString(rec.machineId) ?? "";
  return {
    schemaVersion: typeof rec.schemaVersion === "number" ? rec.schemaVersion : 2,
    siteId,
    token,
    refreshToken,
    expiresAt: toIsoString(rec.expiresAt) ?? toIsoString(claims.exp),
    refreshTokenExpiresAt: toIsoString(rec.refreshTokenExpiresAt),
    loginDeviceId,
    loginMethod: asNonEmptyString(rec.loginMethod) ?? "device-flow",
    user
  };
}
var FileCredentialStore = class {
  pathResolver;
  queues = /* @__PURE__ */ new Map();
  constructor(opts = {}) {
    this.pathResolver = opts.pathForSite ?? ((siteId) => resolveSiteCredentialPath(siteId, void 0, opts.env, opts.homeDir));
  }
  filePathFor(siteId) {
    return this.pathResolver(siteId);
  }
  async read(siteId) {
    const file = this.pathResolver(siteId);
    let text;
    try {
      text = await fs.readFile(file, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") return void 0;
      throw new QwenError(
        QwenErrorCode.CREDENTIALS_MISSING,
        `\u65E0\u6CD5\u8BFB\u53D6\u51ED\u636E\u6587\u4EF6\uFF1A${error instanceof Error ? error.message : String(error)}`,
        { cause: error }
      );
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new QwenError(QwenErrorCode.SCHEMA_INVALID, "\u51ED\u636E\u6587\u4EF6\u4E0D\u662F\u5408\u6CD5 JSON\u3002", { cause: error });
    }
    return normalizeCredential(parsed, siteId);
  }
  async write(siteId, credential) {
    await this.enqueue(siteId, async () => {
      await writeJsonAtomic(this.pathResolver(siteId), credential);
    });
  }
  async update(siteId, mutate) {
    return this.enqueue(siteId, async () => {
      const current = await this.read(siteId);
      const next = await mutate(current);
      if (next === void 0) return current;
      await writeJsonAtomic(this.pathResolver(siteId), next);
      return next;
    });
  }
  async clear(siteId) {
    return this.enqueue(siteId, async () => {
      const file = this.pathResolver(siteId);
      try {
        await fs.unlink(file);
        return true;
      } catch (error) {
        if (error?.code === "ENOENT") return false;
        throw error;
      }
    });
  }
  enqueue(siteId, task) {
    const prev = this.queues.get(siteId) ?? Promise.resolve();
    const run = prev.catch(() => void 0).then(task);
    this.queues.set(siteId, run);
    const clear = () => {
      if (this.queues.get(siteId) === run) this.queues.delete(siteId);
    };
    run.then(clear, clear);
    return run;
  }
};
async function writeJsonAtomic(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  try {
    await fs.writeFile(tmpPath, payload, { mode: 384 });
    await fs.rename(tmpPath, filePath);
  } catch (error) {
    await fs.rm(tmpPath, { force: true }).catch(() => void 0);
    throw error;
  }
}
function asNonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}
function toIsoString(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    const ms = value > 1e12 ? value : value * 1e3;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof value === "string" && value.trim() !== "") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  return null;
}

// src/core/sse.ts
var MAX_SSE_BUFFER_BYTES = 8 * 1024 * 1024;
var SseParser = class {
  buffer = "";
  decoder = new TextDecoder("utf-8");
  done = false;
  droppedFrames = 0;
  push(chunk) {
    if (this.done) return [];
    if (chunk !== void 0 && chunk !== null && chunk !== "") {
      this.buffer += typeof chunk === "string" ? chunk : this.decoder.decode(chunk, { stream: true });
    }
    return this.drain(false);
  }
  flush() {
    const out = this.drain(true);
    try {
      const tail = this.decoder.decode();
      if (tail !== "") this.buffer += tail;
    } catch {
    }
    if (this.buffer !== "") {
      const payload = extractData(this.buffer);
      this.buffer = "";
      if (payload !== null && payload !== "" && payload !== "[DONE]") out.push(payload);
    }
    return out;
  }
  drain(atEnd) {
    const out = [];
    if (this.buffer.length > MAX_SSE_BUFFER_BYTES) {
      this.droppedFrames += 1;
      this.buffer = "";
      return out;
    }
    while (true) {
      const nl = this.buffer.indexOf("\n");
      if (nl === -1) break;
      let line = this.buffer.slice(0, nl);
      this.buffer = this.buffer.slice(nl + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      const payload = extractData(line);
      if (payload !== null) {
        if (payload === "[DONE]") {
          this.done = true;
          return out;
        }
        if (payload === "") {
          this.droppedFrames += 1;
          continue;
        }
        out.push(payload);
      }
    }
    if (atEnd && this.buffer !== "") {
      const payload = extractData(this.buffer);
      this.buffer = "";
      if (payload !== null && payload !== "" && payload !== "[DONE]") out.push(payload);
    }
    return out;
  }
};
function extractData(line) {
  if (line === "" || line.startsWith(":") || !line.startsWith("data:")) return null;
  let payload = line.slice(5);
  if (payload.startsWith(" ")) payload = payload.slice(1);
  return payload.trim();
}
function parseQwenWorkFrame(payload) {
  if (typeof payload !== "string") return { kind: "skip" };
  const text = payload.startsWith("data:") ? payload.slice(5).trim() : payload.trim();
  if (text === "" || text === "[DONE]") return { kind: "skip" };
  let outer;
  try {
    outer = JSON.parse(text);
  } catch {
    return { kind: "skip" };
  }
  if (!isRecord2(outer)) return { kind: "skip" };
  const statusValue = typeof outer.statusCodeValue === "number" ? outer.statusCodeValue : null;
  if (statusValue !== null && statusValue >= 400) {
    const parsed = parseUpstreamFailureText(outer.body);
    return {
      kind: "error",
      error: { ...parsed, status: statusValue }
    };
  }
  const modelName = pickModelName(outer);
  let inner = outer.body;
  if (typeof inner === "string") {
    let innerText = inner;
    if (looksEncoded(innerText)) {
      try {
        innerText = decodeBody(innerText).trim();
      } catch {
        return { kind: "skip" };
      }
    }
    try {
      inner = JSON.parse(innerText);
    } catch {
      return { kind: "skip" };
    }
  }
  if (!isRecord2(inner)) return { kind: "skip" };
  if (inner.code !== void 0 && inner.code !== null && inner.message !== void 0) {
    return {
      kind: "error",
      error: {
        code: String(inner.code),
        message: String(inner.message),
        ...isRecord2(inner.queue) ? { queue: inner.queue } : {}
      }
    };
  }
  const usage = parseUsage(inner.usage) ?? parseUsage(inner.raw_usage) ?? void 0;
  const choices = Array.isArray(inner.choices) ? inner.choices : [];
  const choice = isRecord2(choices[0]) ? choices[0] : void 0;
  if (choice === void 0) {
    if (usage === void 0) return { kind: "skip" };
    return {
      kind: "chunk",
      delta: {},
      finishReason: null,
      modelName,
      usage
    };
  }
  const rawDelta = isRecord2(choice.delta) ? choice.delta : {};
  const content = typeof rawDelta.content === "string" && rawDelta.content !== "" ? rawDelta.content : void 0;
  const reasoning = typeof rawDelta.reasoning_content === "string" && rawDelta.reasoning_content !== "" ? rawDelta.reasoning_content : void 0;
  const toolCalls = Array.isArray(rawDelta.tool_calls) && rawDelta.tool_calls.length > 0 ? rawDelta.tool_calls.filter(isRecord2) : void 0;
  return {
    kind: "chunk",
    delta: {
      ...content === void 0 ? {} : { content },
      ...reasoning === void 0 ? {} : { reasoning },
      ...toolCalls === void 0 || toolCalls.length === 0 ? {} : { toolCalls }
    },
    finishReason: typeof choice.finish_reason === "string" ? choice.finish_reason : null,
    modelName,
    ...usage === void 0 ? {} : { usage }
  };
}
function parseUsage(rawUsage) {
  if (!isRecord2(rawUsage)) return null;
  const data = isRecord2(rawUsage.data) ? rawUsage.data : rawUsage;
  const prompt = toNonNegInt(data.prompt_tokens);
  const completion = toNonNegInt(data.completion_tokens);
  const total = toNonNegInt(data.total_tokens);
  if (prompt !== null || completion !== null || total !== null) {
    const details = isRecord2(data.prompt_tokens_details) ? data.prompt_tokens_details : void 0;
    const completionDetails = isRecord2(data.completion_tokens_details) ? data.completion_tokens_details : void 0;
    const cached = toNonNegInt(details?.cached_tokens);
    const reasoning = toNonNegInt(completionDetails?.reasoning_tokens);
    const rawPrompt = prompt ?? 0;
    const cacheRead = cached !== null && cached > 0 ? Math.min(cached, rawPrompt) : 0;
    const inputTokens = Math.max(0, rawPrompt - cacheRead);
    const outputTokens = completion ?? 0;
    const totalTokens = total ?? rawPrompt + outputTokens;
    return {
      inputTokens,
      outputTokens,
      totalTokens,
      ...cacheRead > 0 ? { cacheReadTokens: cacheRead } : {},
      ...reasoning !== null && reasoning > 0 ? { reasoningTokens: reasoning } : {}
    };
  }
  const input = toNonNegInt(data.input_tokens);
  const output = toNonNegInt(data.output_tokens);
  if (input !== null || output !== null) {
    const cacheRead = toNonNegInt(data.cache_read_input_tokens) ?? 0;
    const cacheWrite = toNonNegInt(data.cache_creation_input_tokens) ?? 0;
    const inputTokens = input ?? 0;
    const outputTokens = output ?? 0;
    return {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + cacheRead + cacheWrite + outputTokens,
      ...cacheRead > 0 ? { cacheReadTokens: cacheRead } : {},
      ...cacheWrite > 0 ? { cacheWriteTokens: cacheWrite } : {}
    };
  }
  return null;
}
var ToolCallIndexNormalizer = class {
  byId = /* @__PURE__ */ new Map();
  byUpstreamIndex = /* @__PURE__ */ new Map();
  nextIndex = 0;
  normalize(toolCalls) {
    return toolCalls.map((tc) => {
      const upstreamIndex = typeof tc.index === "number" && Number.isFinite(tc.index) ? tc.index : 0;
      const id = typeof tc.id === "string" && tc.id !== "" ? tc.id : null;
      let normalized;
      if (id !== null) {
        const existing = this.byId.get(id);
        if (existing === void 0) {
          normalized = this.nextIndex;
          this.nextIndex += 1;
          this.byId.set(id, normalized);
        } else {
          normalized = existing;
        }
        this.byUpstreamIndex.set(upstreamIndex, normalized);
      } else {
        normalized = this.byUpstreamIndex.get(upstreamIndex) ?? upstreamIndex;
      }
      return { ...tc, index: normalized };
    });
  }
};
function toNonNegInt(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
}
function pickModelName(outer) {
  const headers = isRecord2(outer.headers) ? outer.headers : void 0;
  if (headers === void 0) return null;
  const name2 = headers["X-Model-Name"];
  if (Array.isArray(name2) && typeof name2[0] === "string") return name2[0];
  if (typeof name2 === "string") return name2;
  return null;
}
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// src/core/transport.ts
import fs2 from "node:fs";
import http from "node:http";
import https from "node:https";
import { Readable } from "node:stream";
import zlib from "node:zlib";
var VPC_MARKER = ".vpc.";
function isVpcEndpoint(endpoint) {
  return endpoint.includes(VPC_MARKER);
}
function resolveGatewayEndpoint(credential, siteId) {
  const iss = credential?.token ? decodeJwtPayload(credential.token)?.iss : void 0;
  if (typeof iss === "string" && iss !== "") {
    try {
      const origin = new URL(iss).origin;
      if (origin.startsWith("https://") && isVpcEndpoint(origin)) {
        return origin;
      }
    } catch {
    }
  }
  return siteOf(credential?.siteId ?? siteId).gateway;
}
var HOP_BY_HOP = /* @__PURE__ */ new Set([
  "connection",
  "keep-alive",
  "proxy-connection",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length"
]);
function createGatewayTransport(endpoint, tls = {}, baseFetch = globalThis.fetch) {
  const needsCustomAgent = isVpcEndpoint(endpoint) && (tls.insecureTls === true || typeof tls.caCertPath === "string" && tls.caCertPath !== "");
  if (!needsCustomAgent) {
    return {
      fetch: (url, init) => baseFetch(url, init),
      dispose: () => {
      }
    };
  }
  const ca = typeof tls.caCertPath === "string" && tls.caCertPath !== "" ? fs2.readFileSync(tls.caCertPath) : void 0;
  const agent = new https.Agent({
    keepAlive: true,
    ...ca === void 0 ? {} : { ca },
    rejectUnauthorized: tls.insecureTls === true ? false : true
  });
  return {
    fetch: (url, init) => fetchWithAgent(url, init, agent, tls.insecureTls === true),
    dispose: () => {
      agent.destroy();
    }
  };
}
function fetchWithAgent(url, init = {}, agent, insecureTls) {
  const target = new URL(url);
  const secure = target.protocol === "https:";
  const transport = secure ? https : http;
  const signal = init.signal;
  if (signal?.aborted) {
    return Promise.reject(
      signal.reason instanceof Error ? signal.reason : new Error("The operation was aborted")
    );
  }
  const payload = init.body === void 0 || init.body === null ? null : Buffer.isBuffer(init.body) ? init.body : Buffer.from(String(init.body));
  return new Promise((resolve, reject) => {
    const req = transport.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || (secure ? 443 : 80),
        path: `${target.pathname}${target.search}`,
        method: init.method ?? "GET",
        headers: toHeaderRecord(init.headers),
        agent: secure ? agent : void 0,
        ...secure && insecureTls ? { rejectUnauthorized: false } : {}
      },
      (res) => {
        const stream = decodeContentEncoding(res);
        resolve(
          new Response(Readable.toWeb(stream), {
            status: res.statusCode ?? 0,
            headers: toFetchHeaders(res.headers)
          })
        );
      }
    );
    req.on("error", reject);
    if (signal) {
      const onAbort = () => {
        req.destroy(
          signal.reason instanceof Error ? signal.reason : new Error("The operation was aborted")
        );
      };
      signal.addEventListener("abort", onAbort, { once: true });
      req.on("close", () => signal.removeEventListener("abort", onAbort));
    }
    if (payload !== null) req.end(payload);
    else req.end();
  });
}
function toHeaderRecord(headers) {
  const out = {};
  if (headers === void 0) return out;
  for (const [key, value] of new Headers(headers)) {
    out[key] = value;
  }
  return out;
}
function decodeContentEncoding(res) {
  const encoding = String(res.headers["content-encoding"] ?? "").toLowerCase();
  if (encoding.includes("gzip")) return res.pipe(zlib.createGunzip());
  if (encoding.includes("deflate")) return res.pipe(zlib.createInflate());
  if (encoding.includes("br")) return res.pipe(zlib.createBrotliDecompress());
  return res;
}
function toFetchHeaders(raw) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(raw)) {
    if (HOP_BY_HOP.has(key) || value === void 0) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      try {
        headers.append(key, String(item));
      } catch {
      }
    }
  }
  return headers;
}

// src/core/gateway-client.ts
var REFRESH_PATH = "/api/v1/deviceToken/refresh";
var CATALOG_PATH = "/algo/api/v2/model/list?Encode=1";
var INFER_PATH = "/algo/api/v2/service/pro/sse/agent_chat_generation?FetchKeys=llm_model_result&AgentId=agent_common&Encode=1";
var REST_ENDPOINTS = Object.freeze({
  accountContext: "/api/v1/adapter/user/account-context?include=user,plan,quota,page,data_sharing",
  quotaUsage: "/api/v2/quota/usage",
  userPlan: "/api/v2/user/plan"
});
var DEFAULT_HEADER_TIMEOUT_MS = 18e4;
var DEFAULT_FIRST_CONTENT_TIMEOUT_MS = 9e4;
var DEFAULT_IDLE_TIMEOUT_MS = 3e5;
function buildInferBody(params) {
  const requestId = params.requestId ?? crypto2.randomUUID();
  const maxInput = params.maxInputTokens ?? MAX_INPUT_TOKENS;
  const maxOutput = params.maxOutputTokens === null ? void 0 : params.maxOutputTokens === void 0 ? MAX_OUTPUT_TOKENS : params.maxOutputTokens > 0 ? Math.floor(params.maxOutputTokens) : void 0;
  const isVl = params.isVl === true;
  const isReasoning = params.isReasoning !== false;
  const lastUserText = extractLastUserText(params.messages);
  const parameters = {
    enable_thinking: isReasoning,
    context_length: maxInput,
    ...maxOutput !== void 0 ? { max_tokens: maxOutput } : {}
  };
  const body = {
    request_id: requestId,
    request_set_id: requestId,
    chat_record_id: requestId,
    session_id: params.sessionId,
    stream: true,
    chat_task: "FREE_INPUT",
    chat_context: {
      text: lastUserText,
      features: [],
      extra: {
        context: [],
        modelConfig: {
          key: params.modelKey,
          source: "system",
          is_reasoning: isReasoning
        },
        originalContent: lastUserText
      },
      chatPrompt: "",
      imageUrls: null
    },
    is_reply: true,
    is_retry: false,
    source: 1,
    version: "3",
    agent_id: "agent_common",
    task_id: "common",
    session_type: params.sessionType ?? process.env.QODERCN_SESSION_TYPE ?? "qoder_work",
    aliyun_user_type: "",
    model_config: {
      key: params.modelKey,
      display_name: params.modelKey,
      model: "",
      format: "openai",
      is_vl: isVl,
      is_reasoning: isReasoning,
      api_key: "",
      url: "",
      source: "system",
      max_input_tokens: maxInput
    },
    system: [],
    messages: params.messages,
    tools: params.tools ? [...params.tools] : [],
    parameters,
    business: {
      product: "qoder_work",
      type: "agent",
      stage: "init"
    }
  };
  return JSON.stringify(body);
}
var GatewayClient = class {
  siteId;
  store;
  getTlsOptions;
  baseFetch;
  cosyVersionOverride;
  refreshInflight = null;
  transportCache = null;
  constructor(options) {
    this.siteId = options.siteId;
    this.store = options.store;
    this.getTlsOptions = options.getTlsOptions ?? (() => ({}));
    this.baseFetch = options.fetchImpl ?? globalThis.fetch;
    this.cosyVersionOverride = options.cosyVersionOverride;
  }
  dispose() {
    this.transportCache?.transport.dispose();
    this.transportCache = null;
  }
  async hasCredential() {
    try {
      const cred = await this.store.read(this.siteId);
      return cred !== void 0 && cred.token !== "";
    } catch {
      return false;
    }
  }
  /**
   * Return a valid (non-expired) credential, refreshing with singleflight +
   * serialized store `update()` when near expiry.
   */
  async getValidCredential(opts = {}) {
    const current = await this.store.read(this.siteId);
    if (current === void 0) {
      throw new QwenError(
        QwenErrorCode.CREDENTIALS_MISSING,
        `\u672A\u627E\u5230 ${siteOf(this.siteId).label} \u767B\u5F55\u51ED\u636E\u3002`
      );
    }
    const now = opts.now ?? Date.now();
    if (!opts.forceRefresh && !isTokenExpired(current, 6e4, now)) {
      return current;
    }
    if (this.refreshInflight !== null) {
      return this.refreshInflight;
    }
    const run = this.refreshSerialized(now, opts.forceRefresh === true);
    this.refreshInflight = run;
    const clear = () => {
      if (this.refreshInflight === run) this.refreshInflight = null;
    };
    run.then(clear, clear);
    return run;
  }
  async fetchAccountOverview(signal) {
    const cred = await this.getValidCredential();
    const endpoint = resolveGatewayEndpoint(cred, this.siteId);
    let contextError;
    try {
      const payload = await this.restGet(endpoint, REST_ENDPOINTS.accountContext, cred.token, signal);
      const parsed = extractAccountContext(payload);
      if (parsed !== null) return parsed;
    } catch (error) {
      contextError = error;
    }
    const [usage, plan] = await Promise.all([
      this.restGet(endpoint, REST_ENDPOINTS.quotaUsage, cred.token, signal).catch(() => null),
      this.restGet(endpoint, REST_ENDPOINTS.userPlan, cred.token, signal).catch(() => null)
    ]);
    if (usage === null && plan === null) {
      throw contextError instanceof Error ? contextError : new QwenError(QwenErrorCode.API_ERROR, "\u8D26\u53F7\u4FE1\u606F\u67E5\u8BE2\u5931\u8D25\u3002", { retryable: true });
    }
    const planRec = isRecord3(plan) ? plan : null;
    const usageRec = isRecord3(usage) ? usage : null;
    return {
      degraded: true,
      user: null,
      plan: planRec ? {
        pid: asString(planRec.plan_tier),
        name: asString(planRec.plan_tier_name),
        isPersonalVersion: typeof planRec.is_personal_version === "boolean" ? planRec.is_personal_version : null,
        nextDueDate: null
      } : null,
      quota: {
        remaining: null,
        total: null,
        used: null,
        usedPercentage: firstFiniteNumber(usageRec?.total_usage_percentage),
        unit: "credits"
      }
    };
  }
  async fetchModelCatalog(signal) {
    const cred = await this.getValidCredential();
    const endpoint = resolveGatewayEndpoint(cred, this.siteId);
    const url = `${endpoint}${CATALOG_PATH}`;
    const cosyVersion = this.resolveCosyVersion();
    const { headers } = buildCosyHeaders({
      url,
      credential: cred,
      machineId: cred.loginDeviceId,
      cosyVersion,
      body: "",
      mode: "json"
    });
    const response = await this.doFetch(endpoint, url, {
      method: "GET",
      headers,
      signal
    });
    if (!response.ok) {
      throw new QwenError(
        response.status === 401 || response.status === 403 ? QwenErrorCode.API_UNAUTHORIZED : QwenErrorCode.API_ERROR,
        `model list HTTP ${response.status}`,
        { status: response.status, retryable: response.status >= 500 || response.status === 429 }
      );
    }
    const payload = await response.json();
    const parsed = parseCatalogPayload(payload);
    if (parsed.length === 0) {
      throw new QwenError(QwenErrorCode.API_ERROR, "model list returned no usable models");
    }
    return parsed;
  }
  /**
   * Perform a signed streaming chat request and yield parsed QwenWork frames.
   * Handles distinct cancellable timeouts:
   * - header timeout (clears as soon as headers arrive — never kills long streams)
   * - first-content timeout (aborts silent 200 queues early)
   * - per-chunk idle timeout
   */
  async openChatStream(options) {
    const cred = await this.getValidCredential();
    if (!cred.loginDeviceId) {
      throw new QwenError(
        QwenErrorCode.CREDENTIALS_MISSING,
        "\u51ED\u636E\u7F3A\u5C11 loginDeviceId\uFF0C\u65E0\u6CD5\u5B8C\u6210 COSY \u7B7E\u540D\u3002"
      );
    }
    const endpoint = resolveGatewayEndpoint(cred, this.siteId);
    const url = `${endpoint}${INFER_PATH}`;
    const wireBody = encodeBody(options.bodyJson);
    const { headers } = buildCosyHeaders({
      url,
      credential: cred,
      machineId: cred.loginDeviceId,
      cosyVersion: this.resolveCosyVersion(),
      body: wireBody,
      mode: "chat",
      modelKey: options.modelKey,
      extraHeaders: options.attributionHeaders
    });
    const headerTimeoutMs = options.headerTimeoutMs ?? DEFAULT_HEADER_TIMEOUT_MS;
    const firstContentTimeoutMs = options.firstContentTimeoutMs ?? DEFAULT_FIRST_CONTENT_TIMEOUT_MS;
    const idleTimeoutMs = options.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
    const headerAbort = new AbortController();
    const streamAbort = new AbortController();
    const headerTimer = setTimeout(() => {
      headerAbort.abort(new DOMException("Upstream response header timeout", "TimeoutError"));
    }, headerTimeoutMs);
    const requestSignals = [headerAbort.signal, streamAbort.signal];
    if (options.signal) requestSignals.push(options.signal);
    let response;
    try {
      response = await this.doFetch(endpoint, url, {
        method: "POST",
        headers,
        body: wireBody,
        signal: AbortSignal.any(requestSignals)
      });
    } finally {
      clearTimeout(headerTimer);
    }
    const requestId = pickRequestId(response.headers);
    options.onHeaders?.({
      status: response.status,
      requestId,
      contentType: response.headers.get("content-type")
    });
    const frames = iterateFrames(response, {
      streamAbort,
      callerSignal: options.signal,
      firstContentTimeoutMs,
      idleTimeoutMs
    });
    return { response, requestId, frames };
  }
  async refreshSerialized(now, force) {
    const updated = await this.store.update(this.siteId, async (current) => {
      if (current === void 0) {
        throw new QwenError(
          QwenErrorCode.CREDENTIALS_MISSING,
          `\u672A\u627E\u5230 ${siteOf(this.siteId).label} \u767B\u5F55\u51ED\u636E\u3002`
        );
      }
      if (!force && !isTokenExpired(current, 6e4, now)) {
        return void 0;
      }
      if (!current.refreshToken) {
        throw new QwenError(
          QwenErrorCode.TOKEN_EXPIRED_NO_REFRESH,
          "\u767B\u5F55\u5DF2\u8FC7\u671F\u4E14\u51ED\u636E\u4E2D\u7F3A\u5C11 refresh token\u3002"
        );
      }
      const endpoint = resolveGatewayEndpoint(current, this.siteId);
      const refreshed = await this.requestRefresh(endpoint, current.refreshToken);
      return {
        ...current,
        token: refreshed.token,
        refreshToken: refreshed.refreshToken ?? current.refreshToken,
        expiresAt: refreshed.expiresAt ?? current.expiresAt
      };
    });
    if (updated === void 0) {
      throw new QwenError(
        QwenErrorCode.CREDENTIALS_MISSING,
        `\u672A\u627E\u5230 ${siteOf(this.siteId).label} \u767B\u5F55\u51ED\u636E\u3002`
      );
    }
    return updated;
  }
  async requestRefresh(endpoint, refreshToken) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 15e3);
    let response;
    try {
      response = await this.doFetch(endpoint, `${endpoint}${REFRESH_PATH}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
        signal: ac.signal
      });
    } catch (error) {
      if (error instanceof QwenError) throw error;
      throw new QwenError(
        QwenErrorCode.REFRESH_NETWORK,
        `Token \u7EED\u671F\u7F51\u7EDC\u5931\u8D25\uFF1A${redactSecrets(error)}`,
        { cause: error, retryable: true }
      );
    } finally {
      clearTimeout(timer);
    }
    const text = await response.text().catch(() => "");
    if (!response.ok) {
      const rejected = response.status === 400 || response.status === 401 || response.status === 403;
      throw new QwenError(
        rejected ? QwenErrorCode.REFRESH_REJECTED : QwenErrorCode.REFRESH_NETWORK,
        `Token \u7EED\u671F\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\uFF1A${redactSecrets(text, 200)}`,
        { status: response.status, retryable: !rejected }
      );
    }
    let json;
    try {
      json = JSON.parse(text);
    } catch (error) {
      throw new QwenError(QwenErrorCode.REFRESH_REJECTED, "Token \u7EED\u671F\u54CD\u5E94\u4E0D\u662F\u5408\u6CD5 JSON\u3002", { cause: error });
    }
    const rec = isRecord3(json) ? json : {};
    const token = asString(rec.device_token) ?? asString(rec.deviceToken) ?? asString(rec.token);
    if (token === null) {
      throw new QwenError(QwenErrorCode.REFRESH_REJECTED, "Token \u7EED\u671F\u54CD\u5E94\u672A\u5305\u542B device_token\u3002");
    }
    const nextRefresh = asString(rec.refresh_token) ?? asString(rec.refreshToken);
    const expiresRaw = rec.expires_at ?? rec.expiresAt;
    const expiresAt = normalizeDateIso(expiresRaw);
    return { token, refreshToken: nextRefresh, expiresAt };
  }
  async restGet(endpoint, pathname, token, signal) {
    const site = siteOf(this.siteId);
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 2e4);
    const signals = signal ? AbortSignal.any([signal, ac.signal]) : ac.signal;
    let response;
    try {
      response = await this.doFetch(endpoint, `${endpoint}${pathname}`, {
        method: "GET",
        headers: {
          authorization: `Bearer ${token}`,
          "user-agent": `qoderwork/${site.appVersion}`,
          "x-qwenwork-version": site.appVersion,
          "x-qwenwork-release-version": site.appReleaseVersion,
          "x-qwenwork-build": site.appBuild,
          "x-qwenwork-platform": process.platform,
          "x-qwenwork-arch": process.arch,
          "x-qwenwork-channel": "stable",
          accept: "application/json"
        },
        signal: signals
      });
    } catch (error) {
      if (error instanceof QwenError) throw error;
      throw new QwenError(
        QwenErrorCode.API_ERROR,
        `\u8BF7\u6C42 ${pathname} \u5931\u8D25\uFF08\u7F51\u7EDC\u9519\u8BEF\uFF09\uFF1A${redactSecrets(error)}`,
        { cause: error, retryable: true }
      );
    } finally {
      clearTimeout(timer);
    }
    const text = await response.text().catch(() => "");
    if (response.status === 401 || response.status === 403) {
      throw new QwenError(
        QwenErrorCode.API_UNAUTHORIZED,
        `\u8BF7\u6C42 ${pathname} \u9274\u6743\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\uFF1A${redactSecrets(text, 200)}`,
        { status: response.status, retryable: false }
      );
    }
    if (!response.ok) {
      throw new QwenError(
        QwenErrorCode.API_ERROR,
        `\u8BF7\u6C42 ${pathname} \u5931\u8D25\uFF08HTTP ${response.status}\uFF09\uFF1A${redactSecrets(text, 200)}`,
        { status: response.status, retryable: response.status >= 500 || response.status === 429 }
      );
    }
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new QwenError(QwenErrorCode.API_ERROR, `\u54CD\u5E94 ${pathname} \u4E0D\u662F\u5408\u6CD5 JSON\u3002`, { cause: error });
    }
  }
  async doFetch(endpoint, url, init) {
    const tls = this.getTlsOptions();
    const cacheKey = `${endpoint}|${tls.caCertPath ?? ""}|${tls.insecureTls === true ? "1" : "0"}`;
    if (this.transportCache === null || this.transportCache.key !== cacheKey) {
      this.transportCache?.transport.dispose();
      this.transportCache = {
        key: cacheKey,
        transport: createGatewayTransport(endpoint, tls, this.baseFetch)
      };
    }
    try {
      return await this.transportCache.transport.fetch(url, init);
    } catch (error) {
      if (isVpcEndpoint(endpoint) && isTlsCertError(error)) {
        throw new QwenError(
          QwenErrorCode.TLS_CERTIFICATE,
          `VPC \u7F51\u5173 ${endpoint} \u8BC1\u4E66\u6821\u9A8C\u5931\u8D25\uFF1A${redactSecrets(error)}`,
          { cause: error, retryable: false }
        );
      }
      throw error;
    }
  }
  resolveCosyVersion() {
    const override = this.cosyVersionOverride?.();
    if (typeof override === "string" && override.trim() !== "") return override.trim();
    return siteOf(this.siteId).cosyVersion;
  }
};
async function* iterateFrames(response, opts) {
  if (!response.body) return;
  const parser = new SseParser();
  const reader = response.body.getReader();
  let timer;
  let timedOutReason = null;
  const arm = (ms, reason) => {
    if (timer !== void 0) clearTimeout(timer);
    timer = setTimeout(() => {
      timedOutReason = reason;
      try {
        opts.streamAbort.abort(new DOMException(reason, "TimeoutError"));
      } catch {
      }
      void reader.cancel(reason).catch(() => void 0);
    }, ms);
  };
  arm(opts.firstContentTimeoutMs, `first content timeout after ${opts.firstContentTimeoutMs}ms`);
  try {
    while (true) {
      if (opts.callerSignal?.aborted) break;
      const { value, done } = await reader.read();
      if (timedOutReason !== null) {
        throw new DOMException(timedOutReason, "TimeoutError");
      }
      if (done) break;
      arm(opts.idleTimeoutMs, `stream idle timeout after ${opts.idleTimeoutMs}ms`);
      for (const payload of parser.push(value)) {
        yield parseQwenWorkFrame(payload);
      }
    }
    if (!opts.callerSignal?.aborted && !parser.done) {
      for (const payload of parser.flush()) {
        yield parseQwenWorkFrame(payload);
      }
    }
  } finally {
    if (timer !== void 0) clearTimeout(timer);
    reader.releaseLock();
  }
}
var CATALOG_SCENES = ["qwork", "app", "chat"];
function parseCatalogPayload(payload) {
  if (!isRecord3(payload)) return [];
  for (const scene of CATALOG_SCENES) {
    const list = payload[scene];
    if (!Array.isArray(list)) continue;
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const item of list) {
      const entry = toCatalogEntry(item);
      if (entry === null || seen.has(entry.id)) continue;
      seen.add(entry.id);
      out.push(entry);
    }
    if (out.length > 0) return out;
  }
  return [];
}
function toCatalogEntry(item) {
  if (!isRecord3(item)) return null;
  const id = typeof item.key === "string" ? item.key.trim() : "";
  if (id === "" || item.enable === false) return null;
  const fromConfig = defaultContextConfigWindow(item.context_config);
  const fromField = positiveNumber(item.max_input_tokens);
  const contextWindow = fromConfig ?? fromField ?? MAX_INPUT_TOKENS;
  const upstreamMaxOutput = positiveNumber(item.max_output_tokens) ?? positiveNumber(item.max_tokens);
  const shortName = asString(item.display_name) ?? id;
  const description = asString(item.description) ?? void 0;
  const billingRate = nonNegativeNumber(item.price_factor) ?? 1;
  return {
    id,
    shortName,
    ...description === void 0 ? {} : { description },
    billingRate,
    supportsImages: item.is_vl === true,
    isReasoning: item.is_reasoning !== false,
    contextWindow,
    ...upstreamMaxOutput !== void 0 ? { maxTokens: upstreamMaxOutput } : {},
    ...item.is_default === true ? { isDefault: true } : {},
    ...item.is_new === true ? { isNew: true } : {}
  };
}
function defaultContextConfigWindow(config) {
  if (!isRecord3(config)) return void 0;
  let defaultTokens;
  let max;
  for (const value of Object.values(config)) {
    if (!isRecord3(value)) continue;
    const tokens = positiveNumber(value.token_count);
    if (tokens === void 0) continue;
    if (value.is_default === true) {
      defaultTokens = tokens;
    }
    if (max === void 0 || tokens > max) {
      max = tokens;
    }
  }
  return defaultTokens ?? max;
}
function extractAccountContext(payload) {
  if (!isRecord3(payload)) return null;
  const root = isRecord3(payload.data) ? payload.data : payload;
  const user = isRecord3(root.user) ? root.user : {};
  const plan = isRecord3(root.plan) ? root.plan : {};
  const quota = isRecord3(root.quota) ? root.quota : {};
  const remaining = firstFiniteNumber(quota.remaining, quota.remaining_credits, quota.left);
  const total = firstFiniteNumber(quota.total, quota.total_credits, quota.limit);
  const used = firstFiniteNumber(quota.used, quota.used_credits) ?? (total !== null && remaining !== null ? Math.max(0, total - remaining) : null);
  return {
    degraded: false,
    user: {
      id: asString(user.id) ?? asString(user.uid),
      name: asString(user.name) ?? asString(user.nickname) ?? asString(user.display_name),
      username: asString(user.username) ?? asString(user.account),
      email: asString(user.email)
    },
    plan: {
      pid: asString(plan.pid) ?? asString(plan.plan_tier) ?? asString(plan.tier),
      name: asString(plan.name) ?? asString(plan.plan_tier_name) ?? asString(plan.tier_name),
      isPersonalVersion: typeof plan.is_personal_version === "boolean" ? plan.is_personal_version : typeof plan.isPersonalVersion === "boolean" ? plan.isPersonalVersion : null,
      nextDueDate: normalizeDateIso(plan.next_deduct_date ?? plan.next_due_date)
    },
    quota: {
      remaining,
      total,
      used,
      unit: asString(quota.unit) ?? "credits",
      usedPercentage: firstFiniteNumber(quota.used_percentage, quota.total_usage_percentage) ?? (total !== null && total > 0 ? Math.round((used ?? 0) / total * 100) : null)
    }
  };
}
function extractLastUserText(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (!m || m.role !== "user") continue;
    if (typeof m.content === "string") return m.content;
    if (Array.isArray(m.content)) {
      return m.content.filter((p) => p.type === "text").map((p) => p.text).join("");
    }
  }
  return "";
}
function pickRequestId(headers) {
  for (const name2 of ["x-request-id", "x-acs-request-id", "request-id", "x-trace-id"]) {
    const v = headers.get(name2);
    if (v !== null && v.trim() !== "") return v.trim();
  }
  return void 0;
}
function positiveNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : void 0;
}
function nonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : void 0;
}
function firstFiniteNumber(...values) {
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return null;
}
function asString(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}
function normalizeDateIso(value) {
  if (typeof value === "string" && value.startsWith("0001-01-01")) return null;
  if (typeof value === "number" && Number.isFinite(value)) {
    const d = new Date(value > 1e12 ? value : value * 1e3);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof value === "string" && value.trim() !== "") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  return null;
}
function isRecord3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// src/host/config.ts
import z from "@deepseek-ai/schemastery";
var PREFS_CONFIG_FIELD = "disabledModels";
var DEFAULT_MAX_AUTO_CONTINUES = 2;
var DEFAULT_IMAGE_MAX_TOTAL_BYTES = 6 * 1024 * 1024;
var DEFAULT_IMAGE_MAX_PER_IMAGE_BYTES = 1 * 1024 * 1024;
var DEFAULT_IMAGE_MAX_COUNT = 32;
var DEFAULT_IMAGE_PIXEL_BUDGET = 4194304;
var SETTINGS_BOUNDS = Object.freeze({
  minOutputTokens: 256,
  maxOutputTokens: HARD_MAX_OUTPUT_TOKENS,
  maxStallContinues: 10,
  minTimeoutSec: 5,
  maxTimeoutSec: 3600,
  minImageTotalMiB: 1,
  maxImageTotalMiB: 64,
  minImagePerMiB: 1,
  maxImagePerMiB: 16,
  minImageCount: 1,
  maxImageCount: 64,
  minImagePixels: 262144,
  // 512 x 512
  maxImagePixels: 16777216
  // 4096 x 4096
});
var BYTES_PER_MIB = 1024 * 1024;
var Config = z.object({
  enabledSites: z.array(z.union([z.const("cn"), z.const("intl")])).default(["cn", "intl"]).description("\u542F\u7528\u7684\u5343\u95EE\u529E\u516C\u7AD9\u70B9\uFF08cn = \u56FD\u5185\u7248\uFF0Cintl = \u56FD\u9645\u7248\uFF09"),
  disabledModels: z.dict(z.array(z.string())).default({}).volatile().description('\u6309\u7AD9\u70B9\u8BB0\u5F55\u5DF2\u505C\u7528\u7684\u6A21\u578B key\uFF08\u5982 { cn: ["flash"] }\uFF09'),
  generation: z.object({
    maxOutputTokens: z.number().default(DEFAULT_MAX_OUTPUT_TOKENS)
  }).default({ maxOutputTokens: DEFAULT_MAX_OUTPUT_TOKENS }).volatile().description("\u751F\u6210\u53C2\u6570\uFF1AmaxOutputTokens\uFF080 = \u4E0D\u4F20 max_tokens \u7531\u4E0A\u6E38\u51B3\u5B9A\uFF1B\u9ED8\u8BA4 131072\uFF0C\u601D\u8003\u4E0E\u6B63\u6587\u5171\u4EAB\uFF09"),
  images: z.object({
    maxTotalBytes: z.number().default(DEFAULT_IMAGE_MAX_TOTAL_BYTES),
    maxPerImageBytes: z.number().default(DEFAULT_IMAGE_MAX_PER_IMAGE_BYTES),
    maxImages: z.number().default(DEFAULT_IMAGE_MAX_COUNT),
    pixelBudget: z.number().default(DEFAULT_IMAGE_PIXEL_BUDGET)
  }).default({
    maxTotalBytes: DEFAULT_IMAGE_MAX_TOTAL_BYTES,
    maxPerImageBytes: DEFAULT_IMAGE_MAX_PER_IMAGE_BYTES,
    maxImages: DEFAULT_IMAGE_MAX_COUNT,
    pixelBudget: DEFAULT_IMAGE_PIXEL_BUDGET
  }).volatile().description("\u89C6\u89C9\u8BF7\u6C42\u56FE\u7247\u9884\u7B97\uFF1A\u5355\u6B21\u603B\u5B57\u8282\u3001\u5355\u5F20\u5B57\u8282\u3001\u6700\u5927\u5F20\u6570\u4E0E\u5355\u56FE\u50CF\u7D20\u9884\u7B97"),
  trustedHosts: z.array(z.string()).default([]).volatile().description("\u989D\u5916\u4FE1\u4EFB\u7684\u53CD\u5411\u4EE3\u7406 Host \u57DF\u540D\u5217\u8868\uFF08\u672C\u5730\u63D2\u4EF6 HTTP \u8DEF\u7531\u653E\u884C\u7528\uFF09"),
  timeouts: z.object({
    headerMs: z.number().default(DEFAULT_HEADER_TIMEOUT_MS),
    firstContentMs: z.number().default(DEFAULT_FIRST_CONTENT_TIMEOUT_MS),
    idleMs: z.number().default(DEFAULT_IDLE_TIMEOUT_MS)
  }).default({
    headerMs: DEFAULT_HEADER_TIMEOUT_MS,
    firstContentMs: DEFAULT_FIRST_CONTENT_TIMEOUT_MS,
    idleMs: DEFAULT_IDLE_TIMEOUT_MS
  }).volatile().description("\u4E0A\u6E38\u54CD\u5E94\u5934 / \u9996\u5E27 / \u6D41\u7A7A\u95F2\u8D85\u65F6\uFF08\u6BEB\u79D2\uFF09"),
  vpc: z.object({
    caCertPath: z.string().default(""),
    insecureTls: z.boolean().default(false)
  }).default({ caCertPath: "", insecureTls: false }).volatile().description("\u4F01\u4E1A VPC \u7F51\u5173 TLS \u914D\u7F6E\uFF1A\u63A8\u8350\u914D\u7F6E\u81EA\u7B7E\u6839\u8BC1\u4E66\u8DEF\u5F84 caCertPath\uFF0C\u6216\u663E\u5F0F\u5F00\u542F insecureTls"),
  stallGuard: z.object({
    enabled: z.boolean().default(true),
    maxContinues: z.number().default(DEFAULT_MAX_AUTO_CONTINUES)
  }).default({ enabled: true, maxContinues: DEFAULT_MAX_AUTO_CONTINUES }).volatile().description("\u300C\u53EA\u8BF4\u4E0D\u505A\u300D\u81EA\u52A8\u7EED\u8DD1\u5B88\u536B\u5F00\u5173\u4E0E\u5355\u8F6E\u6700\u5927\u7EED\u8DD1\u6B21\u6570"),
  debugTrace: z.object({
    enabled: z.boolean().default(false),
    logPath: z.string().default("")
  }).default({ enabled: false, logPath: "" }).volatile().description("\u8BF7\u6C42\u7EA7\u5F02\u6B65\u8BCA\u65AD\u65E5\u5FD7\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09")
});
function unwrap(field) {
  if (field !== null && typeof field === "object" && typeof field.get === "function") {
    return field.get();
  }
  return field;
}
function readPluginConfig(rawConfig) {
  const cfg = rawConfig !== null && typeof rawConfig === "object" ? rawConfig : {};
  const rawSites = unwrap(cfg.enabledSites);
  const enabledSites = Array.isArray(rawSites) ? [...new Set(rawSites.map((s) => parseSiteId(s)).filter((s) => s !== void 0))] : [...SITE_IDS];
  const disabledModels = disabledDict(rawConfig);
  const rawGeneration = unwrap(cfg.generation) ?? {};
  const generation = {
    maxOutputTokens: maxOutputTokensOr(rawGeneration.maxOutputTokens, DEFAULT_MAX_OUTPUT_TOKENS)
  };
  const rawImages = unwrap(cfg.images) ?? {};
  const maxPerImageBytes = positiveIntOr(rawImages.maxPerImageBytes, DEFAULT_IMAGE_MAX_PER_IMAGE_BYTES);
  const maxTotalBytes = Math.max(
    maxPerImageBytes,
    positiveIntOr(rawImages.maxTotalBytes, DEFAULT_IMAGE_MAX_TOTAL_BYTES)
  );
  const images = {
    maxTotalBytes,
    maxPerImageBytes,
    maxImages: positiveIntOr(rawImages.maxImages, DEFAULT_IMAGE_MAX_COUNT),
    pixelBudget: positiveIntOr(rawImages.pixelBudget, DEFAULT_IMAGE_PIXEL_BUDGET)
  };
  const rawHosts = unwrap(cfg.trustedHosts);
  const trustedHosts = Array.isArray(rawHosts) ? rawHosts.filter((h) => typeof h === "string" && h.trim() !== "").map((h) => h.trim().toLowerCase()) : [];
  const rawTimeouts = unwrap(cfg.timeouts) ?? {};
  const timeouts = {
    headerMs: positiveOr(rawTimeouts.headerMs, DEFAULT_HEADER_TIMEOUT_MS),
    firstContentMs: positiveOr(rawTimeouts.firstContentMs, DEFAULT_FIRST_CONTENT_TIMEOUT_MS),
    idleMs: positiveOr(rawTimeouts.idleMs, DEFAULT_IDLE_TIMEOUT_MS)
  };
  const rawVpc = unwrap(cfg.vpc) ?? {};
  const vpc = {
    caCertPath: typeof rawVpc.caCertPath === "string" ? rawVpc.caCertPath.trim() : "",
    insecureTls: rawVpc.insecureTls === true
  };
  const rawStall = unwrap(cfg.stallGuard) ?? {};
  const stallGuard = {
    enabled: rawStall.enabled !== false,
    maxContinues: nonNegIntOr(rawStall.maxContinues, DEFAULT_MAX_AUTO_CONTINUES)
  };
  const rawTrace = unwrap(cfg.debugTrace) ?? {};
  const debugTrace = {
    enabled: rawTrace.enabled === true,
    logPath: typeof rawTrace.logPath === "string" ? rawTrace.logPath.trim() : ""
  };
  return {
    enabledSites: enabledSites.length > 0 ? enabledSites : [...SITE_IDS],
    disabledModels,
    generation,
    images,
    trustedHosts,
    timeouts,
    vpc,
    stallGuard,
    debugTrace
  };
}
function defaultSettingsSnapshot() {
  return settingsSnapshotOf(readPluginConfig({}));
}
function settingsSnapshotOf(cfg) {
  return {
    maxOutputTokens: cfg.generation.maxOutputTokens,
    stallGuardEnabled: cfg.stallGuard.enabled,
    stallGuardMaxContinues: cfg.stallGuard.maxContinues,
    headerTimeoutSec: Math.max(1, Math.round(cfg.timeouts.headerMs / 1e3)),
    firstContentTimeoutSec: Math.max(1, Math.round(cfg.timeouts.firstContentMs / 1e3)),
    idleTimeoutSec: Math.max(1, Math.round(cfg.timeouts.idleMs / 1e3)),
    imageMaxTotalMiB: Math.max(1, Math.round(cfg.images.maxTotalBytes / BYTES_PER_MIB)),
    imageMaxPerImageMiB: Math.max(1, Math.round(cfg.images.maxPerImageBytes / BYTES_PER_MIB)),
    imageMaxCount: cfg.images.maxImages,
    imageMaxPixels: cfg.images.pixelBudget,
    debugTraceEnabled: cfg.debugTrace.enabled
  };
}
function validateSettingsPatch(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "\u8BF7\u6C42\u4F53\u5FC5\u987B\u662F JSON \u5BF9\u8C61" };
  }
  const rec = input;
  const patch = {};
  if ("maxOutputTokens" in rec) {
    const n = rec.maxOutputTokens;
    if (typeof n !== "number" || !Number.isInteger(n) || n !== 0 && (n < SETTINGS_BOUNDS.minOutputTokens || n > SETTINGS_BOUNDS.maxOutputTokens)) {
      return {
        ok: false,
        error: `maxOutputTokens \u5FC5\u987B\u4E3A 0\uFF08\u4E0A\u6E38\u9ED8\u8BA4\uFF09\u6216 ${SETTINGS_BOUNDS.minOutputTokens}\u2013${SETTINGS_BOUNDS.maxOutputTokens} \u4E4B\u95F4\u7684\u6574\u6570`
      };
    }
    patch.maxOutputTokens = n;
  }
  if ("stallGuardEnabled" in rec) {
    if (typeof rec.stallGuardEnabled !== "boolean") {
      return { ok: false, error: "stallGuardEnabled \u5FC5\u987B\u662F\u5E03\u5C14\u503C" };
    }
    patch.stallGuardEnabled = rec.stallGuardEnabled;
  }
  if ("stallGuardMaxContinues" in rec) {
    const n = rec.stallGuardMaxContinues;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > SETTINGS_BOUNDS.maxStallContinues) {
      return {
        ok: false,
        error: `stallGuardMaxContinues \u5FC5\u987B\u662F 0\u2013${SETTINGS_BOUNDS.maxStallContinues} \u4E4B\u95F4\u7684\u6574\u6570`
      };
    }
    patch.stallGuardMaxContinues = n;
  }
  for (const field of ["headerTimeoutSec", "firstContentTimeoutSec", "idleTimeoutSec"]) {
    if (field in rec) {
      const n = rec[field];
      if (typeof n !== "number" || !Number.isInteger(n) || n < SETTINGS_BOUNDS.minTimeoutSec || n > SETTINGS_BOUNDS.maxTimeoutSec) {
        return {
          ok: false,
          error: `${field} \u5FC5\u987B\u662F ${SETTINGS_BOUNDS.minTimeoutSec}\u2013${SETTINGS_BOUNDS.maxTimeoutSec} \u79D2\u4E4B\u95F4\u7684\u6574\u6570`
        };
      }
      patch[field] = n;
    }
  }
  if ("imageMaxPerImageMiB" in rec) {
    const n = rec.imageMaxPerImageMiB;
    if (typeof n !== "number" || !Number.isInteger(n) || n < SETTINGS_BOUNDS.minImagePerMiB || n > SETTINGS_BOUNDS.maxImagePerMiB) {
      return {
        ok: false,
        error: `imageMaxPerImageMiB \u5FC5\u987B\u662F ${SETTINGS_BOUNDS.minImagePerMiB}\u2013${SETTINGS_BOUNDS.maxImagePerMiB} \u4E4B\u95F4\u7684\u6574\u6570`
      };
    }
    patch.imageMaxPerImageMiB = n;
  }
  if ("imageMaxTotalMiB" in rec) {
    const n = rec.imageMaxTotalMiB;
    if (typeof n !== "number" || !Number.isInteger(n) || n < SETTINGS_BOUNDS.minImageTotalMiB || n > SETTINGS_BOUNDS.maxImageTotalMiB) {
      return {
        ok: false,
        error: `imageMaxTotalMiB \u5FC5\u987B\u662F ${SETTINGS_BOUNDS.minImageTotalMiB}\u2013${SETTINGS_BOUNDS.maxImageTotalMiB} \u4E4B\u95F4\u7684\u6574\u6570`
      };
    }
    patch.imageMaxTotalMiB = n;
  }
  if ("imageMaxCount" in rec) {
    const n = rec.imageMaxCount;
    if (typeof n !== "number" || !Number.isInteger(n) || n < SETTINGS_BOUNDS.minImageCount || n > SETTINGS_BOUNDS.maxImageCount) {
      return {
        ok: false,
        error: `imageMaxCount \u5FC5\u987B\u662F ${SETTINGS_BOUNDS.minImageCount}\u2013${SETTINGS_BOUNDS.maxImageCount} \u4E4B\u95F4\u7684\u6574\u6570`
      };
    }
    patch.imageMaxCount = n;
  }
  if ("imageMaxPixels" in rec) {
    const n = rec.imageMaxPixels;
    if (typeof n !== "number" || !Number.isInteger(n) || n < SETTINGS_BOUNDS.minImagePixels || n > SETTINGS_BOUNDS.maxImagePixels) {
      return {
        ok: false,
        error: `imageMaxPixels \u5FC5\u987B\u662F ${SETTINGS_BOUNDS.minImagePixels}\u2013${SETTINGS_BOUNDS.maxImagePixels} \u4E4B\u95F4\u7684\u6574\u6570`
      };
    }
    patch.imageMaxPixels = n;
  }
  if ("debugTraceEnabled" in rec) {
    if (typeof rec.debugTraceEnabled !== "boolean") {
      return { ok: false, error: "debugTraceEnabled \u5FC5\u987B\u662F\u5E03\u5C14\u503C" };
    }
    patch.debugTraceEnabled = rec.debugTraceEnabled;
  }
  if (typeof patch.imageMaxPerImageMiB === "number" && typeof patch.imageMaxTotalMiB === "number" && patch.imageMaxTotalMiB < patch.imageMaxPerImageMiB) {
    return { ok: false, error: "\u56FE\u7247\u603B\u5927\u5C0F\u4E0A\u9650\u4E0D\u80FD\u5C0F\u4E8E\u5355\u5F20\u4E0A\u9650" };
  }
  if (Object.keys(patch).length === 0) {
    return { ok: false, error: "\u672A\u63D0\u4F9B\u4EFB\u4F55\u53EF\u66F4\u65B0\u7684\u53C2\u6570\u5B57\u6BB5" };
  }
  return { ok: true, patch };
}
function nextSettingsRawConfig(currentRaw, patch) {
  const base = currentRaw !== null && typeof currentRaw === "object" && !Array.isArray(currentRaw) ? { ...currentRaw } : {};
  const resolved = readPluginConfig(base);
  if (patch.maxOutputTokens !== void 0) {
    const prev = asPlainObject(unwrap(base.generation));
    base.generation = { ...prev, maxOutputTokens: patch.maxOutputTokens };
  }
  if (patch.stallGuardEnabled !== void 0 || patch.stallGuardMaxContinues !== void 0) {
    const prev = asPlainObject(unwrap(base.stallGuard));
    base.stallGuard = {
      ...prev,
      enabled: patch.stallGuardEnabled ?? resolved.stallGuard.enabled,
      maxContinues: patch.stallGuardMaxContinues ?? resolved.stallGuard.maxContinues
    };
  }
  if (patch.headerTimeoutSec !== void 0 || patch.firstContentTimeoutSec !== void 0 || patch.idleTimeoutSec !== void 0) {
    const prev = asPlainObject(unwrap(base.timeouts));
    base.timeouts = {
      ...prev,
      headerMs: patch.headerTimeoutSec !== void 0 ? patch.headerTimeoutSec * 1e3 : resolved.timeouts.headerMs,
      firstContentMs: patch.firstContentTimeoutSec !== void 0 ? patch.firstContentTimeoutSec * 1e3 : resolved.timeouts.firstContentMs,
      idleMs: patch.idleTimeoutSec !== void 0 ? patch.idleTimeoutSec * 1e3 : resolved.timeouts.idleMs
    };
  }
  if (patch.imageMaxTotalMiB !== void 0 || patch.imageMaxPerImageMiB !== void 0 || patch.imageMaxCount !== void 0 || patch.imageMaxPixels !== void 0) {
    const prev = asPlainObject(unwrap(base.images));
    const perBytes = patch.imageMaxPerImageMiB !== void 0 ? patch.imageMaxPerImageMiB * BYTES_PER_MIB : resolved.images.maxPerImageBytes;
    const rawTotalBytes = patch.imageMaxTotalMiB !== void 0 ? patch.imageMaxTotalMiB * BYTES_PER_MIB : resolved.images.maxTotalBytes;
    base.images = {
      ...prev,
      maxPerImageBytes: perBytes,
      maxTotalBytes: Math.max(perBytes, rawTotalBytes),
      maxImages: patch.imageMaxCount ?? resolved.images.maxImages,
      pixelBudget: patch.imageMaxPixels ?? resolved.images.pixelBudget
    };
  }
  if (patch.debugTraceEnabled !== void 0) {
    const prev = asPlainObject(unwrap(base.debugTrace));
    base.debugTrace = {
      ...prev,
      enabled: patch.debugTraceEnabled
    };
  }
  return base;
}
function disabledDict(config) {
  if (config === null || config === void 0 || typeof config !== "object") return {};
  const field = config[PREFS_CONFIG_FIELD];
  const value = unwrap(field);
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  const out = {};
  for (const [siteId, list] of Object.entries(value)) {
    if (!Array.isArray(list)) continue;
    const keys = list.filter((k) => typeof k === "string" && k !== "");
    if (keys.length > 0) out[siteId] = [...new Set(keys)];
  }
  return out;
}
function disabledForSite(config, siteId) {
  return disabledDict(config)[siteId] ?? [];
}
function nextRawConfig(currentRaw, siteId, modelKey, enabled) {
  const base = currentRaw !== null && typeof currentRaw === "object" && !Array.isArray(currentRaw) ? { ...currentRaw } : {};
  const dict = disabledDict(base);
  const list = [...dict[siteId] ?? []];
  const at = list.indexOf(modelKey);
  if (enabled) {
    if (at >= 0) list.splice(at, 1);
  } else if (at < 0) {
    list.push(modelKey);
  }
  if (list.length === 0) delete dict[siteId];
  else dict[siteId] = list;
  if (Object.keys(dict).length === 0) delete base[PREFS_CONFIG_FIELD];
  else base[PREFS_CONFIG_FIELD] = dict;
  return base;
}
function filterEnabledModels(models, disabled) {
  if (disabled.length === 0) return [...models];
  const set = new Set(disabled);
  return models.filter((m) => !set.has(m.id));
}
function wouldLeaveNone(models, disabled, modelKey, enabled) {
  if (enabled) return false;
  const set = new Set(disabled);
  if (set.has(modelKey)) return false;
  return models.filter((m) => !set.has(m.id)).length <= 1;
}
function catalogForCard(models, disabled) {
  const off = new Set(disabled);
  return models.map((model) => ({
    id: model.id,
    name: model.shortName || model.id,
    description: describeModel(model),
    rate: model.billingRate,
    enabled: !off.has(model.id),
    ...model.isDefault === true ? { isDefault: true } : {},
    ...model.isRecommended === true ? { isRecommended: true } : {},
    ...model.isNew === true ? { isNew: true } : {}
  }));
}
function asPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? { ...value } : {};
}
function positiveOr(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}
function positiveIntOr(value, fallback) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : fallback;
}
function nonNegIntOr(value, fallback) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}
function maxOutputTokensOr(value, fallback) {
  if (typeof value !== "number" || !Number.isInteger(value)) return fallback;
  if (value === 0) return 0;
  if (value >= SETTINGS_BOUNDS.minOutputTokens && value <= SETTINGS_BOUNDS.maxOutputTokens) {
    return value;
  }
  return fallback;
}

// src/host/adapter.ts
var REQUEST_IMAGE_PIXEL_BUDGET = DEFAULT_IMAGE_PIXEL_BUDGET;
var REQUEST_IMAGE_MAX_BYTES = DEFAULT_IMAGE_MAX_PER_IMAGE_BYTES;
var QwenWorkLlmAdapter = class extends LlmAdapter {
  runtimes;
  getAttachments;
  getFs;
  tracer;
  retryPolicy;
  constructor(options) {
    super();
    this.runtimes = options.runtimes;
    this.getAttachments = options.getAttachments;
    this.getFs = options.getFs;
    this.tracer = options.tracer;
    this.retryPolicy = resolveRetryPolicy(void 0, "dsh-qwenwork-connect retryPolicy");
  }
  providerInfo(provider) {
    const runtime = this.runtimeForProvider(provider);
    return {
      id: provider,
      name: runtime.site.label
    };
  }
  providerRetryPolicy(_provider) {
    return this.retryPolicy;
  }
  async listModels(provider) {
    const runtime = this.runtimeForProvider(provider);
    if (!await runtime.gateway.hasCredential()) {
      return [];
    }
    return runtime.visibleModels().map((entry) => ({
      provider,
      id: entry.id,
      name: formatModelDisplayName(entry),
      description: describeModel(entry),
      inputModalities: entry.supportsImages ? ["text", "image"] : ["text"]
    }));
  }
  async resolveModel(provider, model, _signal) {
    return this.buildSnapshot(provider, model).resolvedModel;
  }
  imageRequestTarget(provider, _model, image) {
    const siteId = siteIdOfProvider(provider);
    const runtime = siteId !== void 0 ? this.runtimes.get(siteId) : void 0;
    const imgCfg = runtime?.config().images;
    const pixelBudget = imgCfg?.pixelBudget ?? REQUEST_IMAGE_PIXEL_BUDGET;
    const perImageMax = imgCfg?.maxPerImageBytes ?? REQUEST_IMAGE_MAX_BYTES;
    const { width, height } = fitPixelBudget(image.width, image.height, pixelBudget);
    return {
      width,
      height,
      // DSH <= 0.2.2-rc.5 validates `maxBytes`; DSH >= 0.2.3-alpha.1 validates
      // `maxImageBytes` + `imageTargetBytes`. Both hosts ignore unknown keys, so
      // emitting all three keeps a single build compatible with both lines.
      maxBytes: perImageMax,
      maxImageBytes: perImageMax,
      imageTargetBytes: perImageMax
    };
  }
  async prepareCall(provider, model, _signal) {
    const snapshot = this.buildSnapshot(provider, model);
    return {
      model: snapshot.resolvedModel,
      stream: (options) => this.streamWithSnapshot(options, snapshot)
    };
  }
  stream(options) {
    const snapshot = this.buildSnapshot(options.provider, options.model);
    return this.streamWithSnapshot(options, snapshot);
  }
  runtimeForProvider(provider) {
    const siteId = siteIdOfProvider(provider);
    const runtime = siteId !== void 0 ? this.runtimes.get(siteId) : void 0;
    if (runtime === void 0) {
      throw new LlmError(`Provider "${provider}" is not owned by dsh-qwenwork-connect`, "NO_ADAPTER");
    }
    return runtime;
  }
  buildSnapshot(provider, requestedModel) {
    const runtime = this.runtimeForProvider(provider);
    const catalog = runtime.allModels();
    const modelKey = normalizeModelKey(requestedModel, catalog);
    const entry = runtime.findModel(modelKey);
    const disabled = runtime.disabledModels().includes(modelKey);
    const cfg = runtime.config();
    const isVl = entry?.supportsImages ?? true;
    const isReasoning = entry?.isReasoning ?? true;
    const contextWindow = entry?.contextWindow ?? MAX_INPUT_TOKENS;
    const configuredMaxOutputTokens = cfg.generation.maxOutputTokens;
    const defaultMaxTokens = configuredMaxOutputTokens > 0 ? configuredMaxOutputTokens : entry?.maxTokens;
    const resolvedModel = {
      provider,
      id: requestedModel,
      name: entry ? formatModelDisplayName(entry) : requestedModel,
      ...entry ? { description: describeModel(entry) } : {},
      inputModalities: isVl ? ["text", "image"] : ["text"],
      context: { contextWindow },
      ...configuredMaxOutputTokens > 0 && defaultMaxTokens !== void 0 ? { defaultMaxTokens } : {}
    };
    return {
      runtime,
      provider,
      modelKey,
      resolvedModel,
      isVl,
      isReasoning,
      isDisabled: disabled,
      configuredMaxOutputTokens
    };
  }
  async *streamWithSnapshot(options, snapshot) {
    const startedAt = Date.now();
    const { runtime, modelKey, isVl, isReasoning, isDisabled, configuredMaxOutputTokens } = snapshot;
    if (isDisabled) {
      throw new LlmError(
        `\u6A21\u578B ${modelKey} \u5DF2\u88AB\u505C\u7528\uFF0C\u8BF7\u5728\u300C\u63D2\u4EF6 \u2192 \u5343\u95EE\u529E\u516C\u300D\u5361\u7247\u4E2D\u91CD\u65B0\u542F\u7528\uFF0C\u6216\u6539\u9009\u5176\u5B83\u6A21\u578B\u3002`,
        "INVALID_REQUEST"
      );
    }
    options.signal?.throwIfAborted();
    const wireMessages = await this.serializeMessages(options, snapshot);
    if (!wireMessages.some((m) => m.role === "user")) {
      throw new LlmError("messages must contain at least one user message", "INVALID_REQUEST");
    }
    const sessionId = options.sessionId !== void 0 && String(options.sessionId) !== "" ? String(options.sessionId) : deriveSessionId(wireMessages);
    const tools = serializeTools(options.tools);
    const maxOutputTokens = typeof options.maxTokens === "number" && options.maxTokens > 0 ? Math.floor(options.maxTokens) : configuredMaxOutputTokens > 0 ? configuredMaxOutputTokens : null;
    const bodyJson = buildInferBody({
      messages: wireMessages,
      modelKey,
      sessionId,
      isVl,
      isReasoning,
      tools,
      maxInputTokens: snapshot.resolvedModel.context?.contextWindow ?? MAX_INPUT_TOKENS,
      maxOutputTokens
    });
    const timeouts = runtime.config().timeouts;
    this.tracer?.record("request-start", {
      siteId: runtime.siteId,
      model: modelKey,
      sessionId,
      messageCount: wireMessages.length,
      toolCount: tools.length
    });
    let firstContentAt = null;
    let outputChars = 0;
    let thinkingChars = 0;
    let upstreamRequestId;
    try {
      const { response, requestId, frames } = await runtime.gateway.openChatStream({
        bodyJson,
        modelKey,
        signal: options.signal,
        headerTimeoutMs: timeouts.headerMs,
        firstContentTimeoutMs: timeouts.firstContentMs,
        idleTimeoutMs: timeouts.idleMs,
        attributionHeaders: attributionHeaders(),
        onHeaders: (info) => {
          this.tracer?.record("upstream-headers", {
            siteId: runtime.siteId,
            model: modelKey,
            status: info.status,
            requestId: info.requestId ?? null,
            ms: Date.now() - startedAt
          });
        }
      });
      upstreamRequestId = requestId;
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        const parsed = parseUpstreamFailureText(text);
        const failure = classifyUpstreamFailure({ status: response.status, ...parsed });
        throw new LlmError(failure.message, failure.llmCode, {
          status: failure.status,
          ...failure.retryAfterMs !== void 0 ? { providerRetryAfterMs: failure.retryAfterMs } : {},
          ...upstreamRequestId ? { requestId: ProviderRequestId(upstreamRequestId) } : {}
        });
      }
      let nextBlockIndex = 0;
      let reasoningBlock = null;
      let textBlock = null;
      const toolNormalizer = new ToolCallIndexNormalizer();
      const toolBlocks = /* @__PURE__ */ new Map();
      let latestUsage = null;
      let rawFinishReason = null;
      const closeReasoning = function* () {
        if (reasoningBlock === null) return;
        const done = reasoningBlock;
        reasoningBlock = null;
        yield {
          type: "block-end",
          index: done.index,
          block: { type: "reasoning", text: done.text }
        };
      };
      const closeText = function* () {
        if (textBlock === null) return;
        const done = textBlock;
        textBlock = null;
        yield {
          type: "block-end",
          index: done.index,
          block: { type: "text", text: done.text }
        };
      };
      for await (const frame of frames) {
        if (frame.kind === "skip") continue;
        if (frame.kind === "error") {
          const afterOutput = outputChars > 0 || thinkingChars > 0 || toolBlocks.size > 0;
          const failure = classifyUpstreamFailure(frame.error, { afterOutput });
          throw new LlmError(failure.message, failure.llmCode, {
            status: failure.status,
            ...failure.retryAfterMs !== void 0 ? { providerRetryAfterMs: failure.retryAfterMs } : {},
            ...upstreamRequestId ? { requestId: ProviderRequestId(upstreamRequestId) } : {}
          });
        }
        if (frame.usage !== void 0) {
          latestUsage = frame.usage;
        }
        const { reasoning, content, toolCalls } = frame.delta;
        if (reasoning !== void 0 && reasoning !== "") {
          yield* closeText();
          if (reasoningBlock === null) {
            reasoningBlock = { index: nextBlockIndex++, text: "" };
            yield {
              type: "block-start",
              index: reasoningBlock.index,
              blockType: "reasoning"
            };
          }
          reasoningBlock.text += reasoning;
          thinkingChars += reasoning.length;
          yield {
            type: "reasoning-delta",
            index: reasoningBlock.index,
            text: reasoning
          };
        }
        if (content !== void 0 && content !== "") {
          yield* closeReasoning();
          if (textBlock === null) {
            textBlock = { index: nextBlockIndex++, text: "" };
            yield {
              type: "block-start",
              index: textBlock.index,
              blockType: "text"
            };
          }
          if (firstContentAt === null) {
            firstContentAt = Date.now();
            this.tracer?.record("first-content", {
              siteId: runtime.siteId,
              model: modelKey,
              ms: firstContentAt - startedAt
            });
          }
          textBlock.text += content;
          outputChars += content.length;
          yield {
            type: "text-delta",
            index: textBlock.index,
            text: content
          };
        }
        if (toolCalls !== void 0 && toolCalls.length > 0) {
          yield* closeReasoning();
          yield* closeText();
          const normalized = toolNormalizer.normalize(toolCalls);
          for (const tc of normalized) {
            let slot = toolBlocks.get(tc.index);
            if (slot === void 0) {
              const id = typeof tc.id === "string" && tc.id !== "" ? tc.id : `call_${tc.index}_${Date.now().toString(36)}`;
              const name2 = tc.function?.name ?? "";
              slot = { blockIndex: nextBlockIndex++, id, name: name2, args: "" };
              toolBlocks.set(tc.index, slot);
              yield {
                type: "block-start",
                index: slot.blockIndex,
                blockType: "tool-call"
              };
            } else {
              if (typeof tc.id === "string" && tc.id !== "" && slot.id === "") {
                slot.id = tc.id;
              }
              if (typeof tc.function?.name === "string" && tc.function.name !== "") {
                slot.name += tc.function.name;
              }
            }
            const argsDelta = typeof tc.function?.arguments === "string" ? tc.function.arguments : "";
            slot.args += argsDelta;
            yield {
              type: "tool-call-delta",
              index: slot.blockIndex,
              id: ToolCallId(slot.id),
              ...tc.function?.name ? { name: tc.function.name } : {},
              argumentsDelta: argsDelta
            };
          }
        }
        if (frame.finishReason !== null) {
          rawFinishReason = frame.finishReason;
        }
      }
      yield* closeReasoning();
      yield* closeText();
      for (const slot of toolBlocks.values()) {
        yield {
          type: "block-end",
          index: slot.blockIndex,
          block: {
            type: "tool-call",
            id: ToolCallId(slot.id),
            name: slot.name,
            arguments: slot.args === "" ? "{}" : slot.args
          }
        };
      }
      const hasOutput = outputChars > 0 || toolBlocks.size > 0;
      if (rawFinishReason === null && !hasOutput) {
        throw new LlmError(
          `Upstream stream ended without finish or content (thinking ${thinkingChars} chars)`,
          "STREAM_CLOSED",
          upstreamRequestId ? { requestId: ProviderRequestId(upstreamRequestId) } : void 0
        );
      }
      if (!hasOutput && thinkingChars === 0) {
        throw new LlmError(
          "QwenWork returned an empty response",
          EMPTY_RESPONSE_CODE,
          upstreamRequestId ? { requestId: ProviderRequestId(upstreamRequestId) } : void 0
        );
      }
      if (latestUsage !== null) {
        const usage = {
          inputTokens: latestUsage.inputTokens,
          outputTokens: latestUsage.outputTokens,
          totalTokens: latestUsage.totalTokens,
          ...latestUsage.cacheReadTokens !== void 0 ? { cacheReadTokens: latestUsage.cacheReadTokens } : {},
          ...latestUsage.cacheWriteTokens !== void 0 ? { cacheWriteTokens: latestUsage.cacheWriteTokens } : {},
          ...latestUsage.reasoningTokens !== void 0 ? { reasoningTokens: latestUsage.reasoningTokens } : {}
        };
        yield { type: "usage", usage };
      }
      const reason = mapFinishReason(rawFinishReason, toolBlocks.size > 0);
      yield { type: "finish", reason };
      if (firstContentAt !== null && outputChars > 0) {
        const endedAt = Date.now();
        const genMs = endedAt - firstContentAt;
        runtime.recordPerf(modelKey, {
          ttftMs: firstContentAt - startedAt,
          charsPerSec: genMs > 0 ? outputChars / genMs * 1e3 : 0,
          totalMs: endedAt - startedAt,
          outputChars
        });
      }
      this.tracer?.record("stream-end", {
        siteId: runtime.siteId,
        model: modelKey,
        finish: reason.kind,
        outputChars,
        thinkingChars,
        toolCalls: toolBlocks.size,
        ms: Date.now() - startedAt
      });
    } catch (error) {
      this.tracer?.record("stream-error", {
        siteId: runtime.siteId,
        model: modelKey,
        error: redactSecrets(error),
        ms: Date.now() - startedAt
      });
      if (error instanceof LlmError) throw error;
      if (options.signal?.aborted) {
        throw new LlmError("QwenWork request aborted", "ABORTED", { cause: error });
      }
      if (error instanceof DOMException && error.name === "TimeoutError") {
        throw new LlmError(error.message || "QwenWork request timed out", "TIMEOUT", { cause: error });
      }
      if (isQwenError(error)) {
        if (error.code === "CREDENTIALS_MISSING") {
          throw new LlmError(error.message, "MISSING_CREDENTIAL", { cause: error });
        }
        if (error.code === "API_UNAUTHORIZED" || error.code === "REFRESH_REJECTED" || error.code === "TOKEN_EXPIRED_NO_REFRESH") {
          throw new LlmError(error.message, "AUTH", { cause: error });
        }
        if (error.code === "TLS_CERTIFICATE") {
          throw new LlmError(`${error.message} ${error.recovery}`, "TRANSPORT", { cause: error });
        }
      }
      throw new LlmError(`QwenWork transport failed: ${redactSecrets(error)}`, "TRANSPORT", {
        cause: error,
        ...upstreamRequestId ? { requestId: ProviderRequestId(upstreamRequestId) } : {}
      });
    }
  }
  async serializeMessages(options, snapshot) {
    const attachments = this.getAttachments?.();
    const fsService = this.getFs?.();
    const resolveAccess = (ref) => {
      if (attachments === void 0) return void 0;
      try {
        const mapHostPath = fsService?.processPathFromHostPath ? (hostPath) => fsService.processPathFromHostPath(hostPath) : () => void 0;
        return resolveImageAttachmentAccess(attachments, mapHostPath, ref);
      } catch {
        return void 0;
      }
    };
    const projected = projectOffloadedImages(
      options.messages,
      (ref) => offloadedImageText(ref, resolveAccess(ref))
    );
    const retainedRefs = collectRetainedImages(projected);
    const imageVersions = /* @__PURE__ */ new Map();
    if (retainedRefs.length > 0 && snapshot.isVl) {
      if (attachments === void 0) {
        throw new LlmError(
          "QwenWork image input requires the durable attachment service",
          "UNSUPPORTED_CONTENT"
        );
      }
      for (const block of retainedRefs) {
        const id = attachmentKey(block.attachment);
        if (imageVersions.has(id)) continue;
        const target = this.imageRequestTarget(
          snapshot.provider,
          snapshot.modelKey,
          block.attachment
        );
        const loaded = await attachments.readImageRequest(
          block.attachment,
          target,
          options.signal
        );
        imageVersions.set(id, loaded);
      }
      const imgCfg = snapshot.runtime.config().images;
      const offloadImages = requiredImageOffload(
        projected,
        {
          representation: "base64",
          maxBytes: imgCfg.maxTotalBytes,
          maxImages: imgCfg.maxImages
        },
        (block) => {
          const version = imageVersions.get(attachmentKey(block.attachment));
          return version === void 0 ? 0 : requestImageByteLength(version);
        }
      );
      if (offloadImages > 0) {
        throw new LlmError(
          `Request image payload exceeds QwenWork limit (${imgCfg.maxTotalBytes} bytes / ${imgCfg.maxImages} images); offload ${offloadImages} oldest image(s).`,
          IMAGE_OFFLOAD_REQUIRED_CODE,
          { offloadImages }
        );
      }
    }
    const out = [];
    if (typeof options.system === "string" && options.system !== "") {
      out.push({ role: "system", content: options.system });
    }
    for (let i = 0; i < projected.length; i += 1) {
      const message = projected[i];
      if (message.role === "tool") {
        const toolImageParts = [];
        let j = i;
        for (; j < projected.length && projected[j].role === "tool"; j += 1) {
          const toolMsg = projected[j];
          if (toolMsg.role !== "tool") break;
          const textParts = [];
          let toolHasRetainedImage = false;
          for (const block of toolMsg.content) {
            if (block.type === "text") {
              textParts.push(block.text);
            } else if (block.type === "image") {
              if (!snapshot.isVl || block.offloaded === true) {
                textParts.push(
                  block.offloaded === true ? offloadedImageText(block.attachment, resolveAccess(block.attachment)) : textOnlyImageText(block.attachment)
                );
                continue;
              }
              const version = imageVersions.get(attachmentKey(block.attachment));
              if (version === void 0) {
                textParts.push(textOnlyImageText(block.attachment));
                continue;
              }
              toolHasRetainedImage = true;
              toolImageParts.push({
                type: "text",
                text: requestImageHandleText(
                  block.attachment,
                  version,
                  resolveAccess(block.attachment)
                )
              });
              const base64 = Buffer.from(version.data).toString("base64");
              toolImageParts.push({
                type: "image_url",
                image_url: { url: `data:${version.mediaType};base64,${base64}` }
              });
            }
          }
          const content = textParts.join("");
          out.push({
            role: "tool",
            tool_call_id: String(toolMsg.toolCallId),
            content: content !== "" ? content : toolHasRetainedImage ? "(see attached image)" : ""
          });
        }
        i = j - 1;
        if (toolImageParts.length > 0) {
          out.push({
            role: "user",
            content: [
              { type: "text", text: "Attached image(s) from tool result:" },
              ...toolImageParts
            ]
          });
        }
        continue;
      }
      const converted = convertMessage(message, {
        isVl: snapshot.isVl,
        imageVersions,
        resolveAccess
      });
      if (converted !== null) out.push(converted);
    }
    return out;
  }
};
function attachmentKey(ref) {
  return String(ref.attachmentId);
}
function requestImageByteLength(version) {
  return typeof version.bytes === "number" ? version.bytes : version.data.byteLength;
}
function collectRetainedImages(messages) {
  const out = [];
  for (const message of messages) {
    for (const block of message.content) {
      if (block.type === "image" && block.offloaded !== true) {
        out.push(block);
      }
    }
  }
  return out;
}
function convertMessage(message, ctx) {
  if (message.role === "tool") {
    return {
      role: "tool",
      tool_call_id: String(message.toolCallId),
      content: joinTextBlocks(message.content, ctx.resolveAccess)
    };
  }
  if (message.role === "assistant") {
    const textParts = [];
    const toolCalls = [];
    for (const block of message.content) {
      if (block.type === "text") textParts.push(block.text);
      else if (block.type === "tool-call") {
        toolCalls.push({
          id: String(block.id),
          type: "function",
          function: {
            name: block.name,
            arguments: block.arguments
          }
        });
      }
    }
    const content = textParts.join("");
    if (toolCalls.length > 0) {
      return { role: "assistant", content, tool_calls: toolCalls };
    }
    if (content === "") return null;
    return { role: "assistant", content };
  }
  if (message.role === "system" || message.role === "developer") {
    const content = joinTextBlocks(message.content, ctx.resolveAccess);
    if (content === "") return null;
    return { role: "system", content };
  }
  const parts = [];
  let hasImage = false;
  for (const block of message.content) {
    if (block.type === "text") {
      if (block.text !== "") parts.push({ type: "text", text: block.text });
    } else if (block.type === "image") {
      if (!ctx.isVl || block.offloaded === true) {
        parts.push({
          type: "text",
          text: block.offloaded === true ? offloadedImageText(block.attachment, ctx.resolveAccess(block.attachment)) : textOnlyImageText(block.attachment)
        });
        continue;
      }
      const version = ctx.imageVersions.get(attachmentKey(block.attachment));
      if (version === void 0) {
        parts.push({ type: "text", text: textOnlyImageText(block.attachment) });
        continue;
      }
      hasImage = true;
      parts.push({
        type: "text",
        text: requestImageHandleText(block.attachment, version, ctx.resolveAccess(block.attachment))
      });
      const base64 = Buffer.from(version.data).toString("base64");
      parts.push({
        type: "image_url",
        image_url: { url: `data:${version.mediaType};base64,${base64}` }
      });
    }
  }
  if (hasImage) {
    return { role: "user", content: parts };
  }
  const text = parts.filter((p) => p.type === "text").map((p) => p.text).join("");
  if (text === "") return null;
  return { role: "user", content: text };
}
function joinTextBlocks(blocks, resolveAccess) {
  const parts = [];
  for (const block of blocks) {
    if (block.type === "text") parts.push(block.text);
    else if (block.type === "image") {
      parts.push(
        block.offloaded === true ? offloadedImageText(block.attachment, resolveAccess(block.attachment)) : textOnlyImageText(block.attachment)
      );
    }
  }
  return parts.join("");
}
function serializeTools(tools) {
  if (!Array.isArray(tools) || tools.length === 0) return [];
  return tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters
    }
  }));
}
function mapFinishReason(raw, hadToolCalls) {
  if (raw === "tool_calls" || raw === "function_call") return { kind: "tool-calls" };
  if (raw === "length" || raw === null) return { kind: "max-tokens" };
  if (hadToolCalls && raw === "stop") return { kind: "tool-calls" };
  return { kind: "stop" };
}
function fitPixelBudget(width, height, maxPixels) {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  if (w * h <= maxPixels) return { width: w, height: h };
  const scale = Math.sqrt(maxPixels / (w * h));
  return {
    width: Math.max(1, Math.floor(w * scale)),
    height: Math.max(1, Math.floor(h * scale))
  };
}
function deriveSessionId(messages) {
  const first = messages[0];
  if (first === void 0) return `sess-${Date.now().toString(36)}`;
  const seed = typeof first.content === "string" ? first.content : first.content.filter((p) => p.type === "text").map((p) => p.text).join("");
  return seed === "" ? `sess-${Date.now().toString(36)}` : `conv-${fnv1a(seed)}`;
}
function fnv1a(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

// src/host/dsh-credential-store.ts
function recordKeyForSite(siteId) {
  return `${PLUGIN_CORDIS_NAME}/${siteId}`;
}
var HybridCredentialStore = class {
  getDshCredentials;
  fileFallback;
  constructor(getDshCredentials, fileFallback = new FileCredentialStore()) {
    this.getDshCredentials = getDshCredentials;
    this.fileFallback = fileFallback;
  }
  async read(siteId) {
    const svc = this.getDshCredentials();
    if (svc !== void 0) {
      const record = await svc.readRecord(recordKeyForSite(siteId));
      if (record !== void 0 && record.kind === "grant" && record.payload !== void 0) {
        return normalizeCredential(record.payload, siteId);
      }
    }
    return this.fileFallback.read(siteId);
  }
  async write(siteId, credential) {
    const svc = this.getDshCredentials();
    if (svc !== void 0) {
      await svc.modifyRecord(recordKeyForSite(siteId), async () => ({
        kind: "grant",
        payload: credential
      }));
      return;
    }
    await this.fileFallback.write(siteId, credential);
  }
  async update(siteId, mutate) {
    const svc = this.getDshCredentials();
    if (svc !== void 0) {
      const key = recordKeyForSite(siteId);
      const record = await svc.readRecord(key);
      let result;
      await svc.modifyRecord(
        key,
        async (existing) => {
          const current = existing !== void 0 && existing.kind === "grant" && existing.payload !== void 0 ? normalizeCredential(existing.payload, siteId) : record === void 0 ? await this.fileFallback.read(siteId) : void 0;
          const next = await mutate(current);
          if (next === void 0) {
            result = current;
            return void 0;
          }
          result = next;
          return { kind: "grant", payload: next };
        }
      );
      return result;
    }
    return this.fileFallback.update(siteId, mutate);
  }
  async clear(siteId) {
    let removed = false;
    const svc = this.getDshCredentials();
    if (svc !== void 0) {
      const key = recordKeyForSite(siteId);
      const had = await svc.readRecord(key) !== void 0;
      await svc.deleteRecord(key);
      if (had) removed = true;
    }
    const removedFile = await this.fileFallback.clear(siteId);
    return removed || removedFile;
  }
};

// src/host/routes.ts
var MAX_BODY_BYTES = 4096;
var LOOPBACK_HOSTS = /* @__PURE__ */ new Set(["127.0.0.1", "localhost", "[::1]"]);
function isTrustedRequest(req, trustedHosts) {
  const extra = new Set(trustedHosts.map((h) => h.trim().toLowerCase()).filter(Boolean));
  return isHostAllowed(req.headers.host, extra) && isOriginAllowed(req.headers.origin, extra);
}
function hostnameOfHost(host) {
  let hostname = host.trim().toLowerCase();
  if (hostname.startsWith("[")) {
    const end = hostname.indexOf("]");
    return end === -1 ? hostname : hostname.slice(0, end + 1);
  }
  const colon = hostname.lastIndexOf(":");
  if (colon !== -1 && !hostname.slice(0, colon).includes(":") && /^\d+$/.test(hostname.slice(colon + 1))) {
    hostname = hostname.slice(0, colon);
  }
  return hostname;
}
function isHostAllowed(host, extra) {
  if (host === void 0 || host.trim() === "") return false;
  const hostname = hostnameOfHost(host);
  return LOOPBACK_HOSTS.has(hostname) || extra.has(hostname);
}
function isOriginAllowed(origin, extra) {
  if (origin === void 0 || origin.trim() === "") return true;
  try {
    const { hostname } = new URL(origin);
    return LOOPBACK_HOSTS.has(hostname) || hostname === "::1" || extra.has(hostname);
  } catch {
    return false;
  }
}
function createPluginRoutesHandler(deps) {
  return async (req, res) => {
    const cfg = readPluginConfig(deps.rawConfig);
    if (!isTrustedRequest(req, cfg.trustedHosts)) {
      sendJson(res, 403, { error: "request-not-trusted" });
      return;
    }
    const rawUrl = req.url ?? "";
    const pathname = rawUrl.split("?")[0] ?? "";
    try {
      if (pathname === SETTINGS_PATH) {
        if (req.method === "GET") {
          sendJson(res, 200, {
            ok: true,
            settings: settingsSnapshotOf(readPluginConfig(deps.rawConfig))
          });
          return;
        }
        if (req.method === "POST") {
          await handleSettingsUpdate(req, res, deps);
          return;
        }
        sendJson(res, 405, { error: "GET or POST only" });
        return;
      }
      const siteId = siteFromRequestUrl(rawUrl);
      const runtime = deps.runtimes.get(siteId);
      if (runtime === void 0) {
        sendJson(res, 404, { error: `site "${siteId}" is not enabled` });
        return;
      }
      if (pathname === STATUS_PATH) {
        if (req.method !== "GET") {
          sendJson(res, 405, { error: "method not allowed" });
          return;
        }
        const force = /[?&]force=1(?:&|$)/.test(rawUrl);
        sendJson(res, 200, await runtime.buildStatusResponse(force));
        return;
      }
      if (pathname === LOGIN_STATUS_PATH) {
        if (req.method !== "GET") {
          sendJson(res, 405, { error: "method not allowed" });
          return;
        }
        sendJson(res, 200, runtime.getLoginStatus());
        return;
      }
      if (pathname === LOGIN_START_PATH) {
        if (req.method !== "POST") {
          sendJson(res, 405, { error: "POST only" });
          return;
        }
        sendJson(res, 200, await runtime.startLogin());
        return;
      }
      if (pathname === LOGOUT_PATH) {
        if (req.method !== "POST") {
          sendJson(res, 405, { error: "POST only" });
          return;
        }
        const { removed } = await runtime.logout();
        sendJson(res, 200, {
          ok: true,
          removed,
          siteId: runtime.siteId,
          siteLabel: runtime.site.label
        });
        return;
      }
      if (pathname === MODELS_TOGGLE_PATH) {
        if (req.method !== "POST") {
          sendJson(res, 405, { error: "POST only" });
          return;
        }
        await handleModelsToggle(req, res, deps, runtime);
        return;
      }
      sendJson(res, 404, { error: "not found" });
    } catch (error) {
      deps.logger?.warn?.("dsh-qwenwork-connect: route handler failed", redactSecrets(error));
      sendJson(res, 500, { error: redactSecrets(error, 300) });
    }
  };
}
async function handleModelsToggle(req, res, deps, runtime) {
  let payload;
  try {
    const raw = await readBody(req, MAX_BODY_BYTES);
    const parsed = raw === "" ? {} : JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      sendJson(res, 400, { error: "\u8BF7\u6C42\u4F53\u5FC5\u987B\u662F JSON \u5BF9\u8C61" });
      return;
    }
    payload = parsed;
  } catch (error) {
    const status = error?.status ?? 400;
    sendJson(res, status, {
      error: status === 400 ? "\u8BF7\u6C42\u4F53\u4E0D\u662F\u5408\u6CD5 JSON" : redactSecrets(error, 200)
    });
    return;
  }
  const modelKey = typeof payload.model === "string" ? payload.model.trim() : "";
  if (modelKey === "" || typeof payload.enabled !== "boolean") {
    sendJson(res, 400, { error: "\u9700\u8981 { model: string, enabled: boolean }" });
    return;
  }
  const enabled = payload.enabled;
  const catalog = runtime.allModels();
  if (!catalog.some((m) => m.id === modelKey)) {
    sendJson(res, 400, {
      error: `${runtime.site.label} \u5F53\u524D\u76EE\u5F55\u91CC\u6CA1\u6709\u6A21\u578B "${modelKey}"`
    });
    return;
  }
  const disabled = disabledForSite(deps.rawConfig, runtime.siteId);
  if (wouldLeaveNone(catalog, disabled, modelKey, enabled)) {
    sendJson(res, 409, { error: `\u81F3\u5C11\u8981\u4E3A ${runtime.site.label} \u4FDD\u7559\u4E00\u4E2A\u53EF\u7528\u6A21\u578B` });
    return;
  }
  if (disabled.includes(modelKey) === !enabled) {
    sendJson(res, 200, {
      ok: true,
      unchanged: true,
      siteId: runtime.siteId,
      model: modelKey,
      enabled
    });
    return;
  }
  const editor = deps.rootCtx.get?.("configEditor");
  const entry = deps.rootCtx.fiber?.entry;
  if (editor === void 0 || typeof editor.edit !== "function" || entry === void 0) {
    sendJson(res, 503, { error: "\u5F53\u524D\u73AF\u5883\u6CA1\u6709\u914D\u7F6E\u7F16\u8F91\u5668\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u6A21\u578B\u5F00\u5173" });
    return;
  }
  try {
    await editor.edit(entry, (current) => nextRawConfig(current, runtime.siteId, modelKey, enabled));
  } catch (error) {
    const message = redactSecrets(error, 300);
    deps.logger?.warn?.(
      `dsh-qwenwork-connect: \u4FDD\u5B58\u6A21\u578B\u5F00\u5173\u5931\u8D25\uFF08${runtime.site.label} ${modelKey}\uFF09`,
      message
    );
    sendJson(res, 500, { error: message });
    return;
  }
  try {
    deps.onModelsChanged?.(runtime.siteId);
  } catch (error) {
    deps.logger?.warn?.("dsh-qwenwork-connect: \u6A21\u578B\u76EE\u5F55\u5237\u65B0\u4E8B\u4EF6\u5931\u8D25", error);
  }
  deps.logger?.info?.(
    `dsh-qwenwork-connect: \u6A21\u578B${enabled ? "\u542F\u7528" : "\u505C\u7528"}\uFF08${runtime.site.label}\uFF09${modelKey}`
  );
  sendJson(res, 200, {
    ok: true,
    siteId: runtime.siteId,
    model: modelKey,
    enabled
  });
}
async function handleSettingsUpdate(req, res, deps) {
  let payload;
  try {
    const raw = await readBody(req, MAX_BODY_BYTES);
    payload = raw === "" ? {} : JSON.parse(raw);
  } catch (error) {
    const status = error?.status ?? 400;
    sendJson(res, status, {
      error: status === 400 ? "\u8BF7\u6C42\u4F53\u4E0D\u662F\u5408\u6CD5 JSON" : redactSecrets(error, 200)
    });
    return;
  }
  const validation = validateSettingsPatch(payload);
  if (!validation.ok) {
    sendJson(res, 400, { error: validation.error });
    return;
  }
  const editor = deps.rootCtx.get?.("configEditor");
  const entry = deps.rootCtx.fiber?.entry;
  if (editor === void 0 || typeof editor.edit !== "function" || entry === void 0) {
    sendJson(res, 503, { error: "\u5F53\u524D\u73AF\u5883\u6CA1\u6709\u914D\u7F6E\u7F16\u8F91\u5668\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u53C2\u6570\u8BBE\u7F6E" });
    return;
  }
  let savedRaw = null;
  try {
    await editor.edit(entry, (current) => {
      savedRaw = nextSettingsRawConfig(current, validation.patch);
      return savedRaw;
    });
  } catch (error) {
    const message = redactSecrets(error, 300);
    deps.logger?.warn?.("dsh-qwenwork-connect: \u4FDD\u5B58\u53C2\u6570\u8BBE\u7F6E\u5931\u8D25", message);
    sendJson(res, 500, { error: message });
    return;
  }
  const nextSettings = settingsSnapshotOf(readPluginConfig(savedRaw ?? deps.rawConfig));
  deps.logger?.info?.(
    `dsh-qwenwork-connect: \u53C2\u6570\u8BBE\u7F6E\u5DF2\u66F4\u65B0\uFF08maxOutputTokens=${nextSettings.maxOutputTokens}, stallGuard=${nextSettings.stallGuardEnabled}/${nextSettings.stallGuardMaxContinues}\uFF09`
  );
  sendJson(res, 200, {
    ok: true,
    settings: nextSettings
  });
}
function registerPluginRoutes(webCtx, deps) {
  const handler = createPluginRoutesHandler(deps);
  const mount = () => {
    const dispose = webCtx.webServer?.register({
      kind: "prefix",
      path: ROUTE_PREFIX,
      handler
    });
    return () => {
      try {
        dispose?.();
      } catch {
      }
    };
  };
  if (typeof webCtx.effect === "function") {
    return webCtx.effect(mount, "dsh-qwenwork-connect: web routes");
  }
  return mount();
}
function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store"
  });
  res.end(payload);
}
function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error("request body too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

// src/host/site-runtime.ts
import crypto4 from "node:crypto";

// src/core/device-flow.ts
import crypto3 from "node:crypto";
function createPkce() {
  const verifier = crypto3.randomBytes(48).toString("base64url");
  const challenge = crypto3.createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}
function buildAuthUrl(params) {
  const site = siteOf(params.siteId);
  const qs = new URLSearchParams({
    challenge: params.challenge,
    challenge_method: "S256",
    nonce: params.nonce,
    machine_id: params.machineId,
    client_id: site.clientId,
    redirect_uri: site.redirectUri
  });
  return `${params.base ?? site.gateway}/device/selectAccounts?${qs.toString()}`;
}
async function pollDeviceToken(options) {
  const {
    siteId,
    nonce,
    verifier,
    intervalMs = 2e3,
    timeoutMs = 5 * 60 * 1e3,
    fetchImpl = globalThis.fetch,
    base = siteOf(siteId).gateway,
    signal
  } = options;
  const qs = new URLSearchParams({ nonce, verifier, challenge_method: "S256" });
  const url = `${base}/api/v1/deviceToken/poll?${qs.toString()}`;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (signal?.aborted) {
      throw new Error("login aborted");
    }
    let response;
    try {
      response = await fetchImpl(url, { signal });
    } catch (error) {
      if (signal?.aborted) throw error;
      await cancellableSleep(intervalMs, signal);
      continue;
    }
    if (response.status === 200) {
      const body = await response.json().catch(() => ({}));
      if (typeof body.token === "string" && body.token.length > 0) {
        return body;
      }
    } else if (response.status !== 404) {
      const text = await response.text().catch(() => "");
      throw new Error(
        `deviceToken/poll HTTP ${response.status}${text ? `: ${text.slice(0, 200)}` : ""}`
      );
    }
    await cancellableSleep(intervalMs, signal);
  }
  throw new Error(`login timed out after ${Math.round(timeoutMs / 1e3)}s`);
}
function credentialFromPollPayload(payload, params) {
  const claims = decodeJwtPayload(payload.token) ?? {};
  return normalizeCredential(
    {
      schemaVersion: 2,
      token: payload.token,
      refreshToken: payload.refresh_token ?? payload.refreshToken ?? "",
      expiresAt: payload.expires_at ?? claims.exp,
      loginDeviceId: params.machineId,
      loginMethod: "device-flow",
      user: {
        id: payload.user_id ?? claims.user_id ?? claims.sub ?? null,
        name: payload.user_name ?? claims.username ?? null,
        username: claims.username ?? null,
        email: claims.email ?? null,
        organizationId: claims.biz_org_id ?? null,
        dataPolicyAgreed: true
      }
    },
    params.siteId
  );
}
function cancellableSleep(ms, signal) {
  if (signal?.aborted) return Promise.reject(new Error("login aborted"));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("login aborted"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

// src/host/site-runtime.ts
var CATALOG_TTL_MS = 5 * 60 * 1e3;
var ACCOUNT_CACHE_TTL_MS = 1e4;
var PERF_WINDOW = 20;
var CREDIT_BASELINE_SEED = 2e3;
var SiteRuntime = class {
  siteId;
  site;
  gateway;
  store;
  rawConfig;
  logger;
  fetchImpl;
  machineIdPath;
  onCatalogChanged;
  // Dynamic model catalog state
  catalog;
  catalogFetchedAt = 0;
  catalogInflight = null;
  catalogAuthNoticed = false;
  catalogTimer = null;
  lastAuthenticated = null;
  // Account overview short-TTL cache + per-site baseline
  accountCache = null;
  accountInflight = null;
  maxObservedCredits = 0;
  // Per-site + per-model performance telemetry
  perfSamples = [];
  perfByModel = /* @__PURE__ */ new Map();
  // Per-site login flow state machine with AbortController
  loginSlot = {
    phase: "idle",
    url: null,
    error: null,
    account: null,
    startedAt: null,
    controller: null,
    epoch: 0
  };
  constructor(options) {
    this.siteId = options.siteId;
    this.site = siteOf(options.siteId);
    this.store = options.store;
    this.rawConfig = options.rawConfig;
    this.logger = options.logger;
    this.fetchImpl = options.fetchImpl;
    this.machineIdPath = options.machineIdPath;
    this.onCatalogChanged = options.onCatalogChanged;
    this.catalog = [...this.site.fallbackModels];
    this.gateway = new GatewayClient({
      siteId: this.siteId,
      store: this.store,
      getTlsOptions: () => this.config().vpc,
      fetchImpl: this.fetchImpl
    });
  }
  config() {
    return readPluginConfig(this.rawConfig);
  }
  disabledModels() {
    return disabledForSite(this.rawConfig, this.siteId);
  }
  allModels() {
    return this.catalog;
  }
  visibleModels() {
    return filterEnabledModels(this.catalog, this.disabledModels());
  }
  findModel(modelId) {
    return this.catalog.find((m) => m.id === modelId);
  }
  startBackgroundCatalogSync() {
    void this.refreshCatalog(false);
    if (this.catalogTimer !== null) return;
    this.catalogTimer = setInterval(() => {
      void this.refreshCatalog(false);
    }, CATALOG_TTL_MS);
    this.catalogTimer.unref?.();
  }
  syncAuthState(authenticated, forceNotify = false) {
    const changed = this.lastAuthenticated !== null && this.lastAuthenticated !== authenticated;
    this.lastAuthenticated = authenticated;
    if (forceNotify || changed) {
      this.onCatalogChanged?.(this.siteId);
      return true;
    }
    return false;
  }
  async refreshCatalog(force = false) {
    if (!force && Date.now() - this.catalogFetchedAt < CATALOG_TTL_MS && this.catalogFetchedAt > 0) {
      return this.catalog;
    }
    if (this.catalogInflight !== null) return this.catalogInflight;
    const run = (async () => {
      try {
        if (!await this.gateway.hasCredential()) {
          this.syncAuthState(false);
          if (!this.catalogAuthNoticed) {
            this.catalogAuthNoticed = true;
            this.logger?.info?.(
              `dsh-qwenwork-connect: ${this.site.label} \u5C1A\u672A\u767B\u5F55\uFF0C\u6A21\u578B\u76EE\u5F55\u5148\u7528\u5185\u7F6E\u5FEB\u7167`
            );
          }
          return this.catalog;
        }
        const notifiedAuth = this.syncAuthState(true);
        const next = await this.gateway.fetchModelCatalog();
        const prevIds = this.catalog.map((m) => `${m.id}:${m.billingRate}`).join(",");
        const nextIds = next.map((m) => `${m.id}:${m.billingRate}`).join(",");
        this.catalog = next;
        this.catalogFetchedAt = Date.now();
        this.catalogAuthNoticed = false;
        this.logger?.info?.(
          `dsh-qwenwork-connect: \u6A21\u578B\u76EE\u5F55\u5DF2\u5237\u65B0\uFF08${this.siteId}\uFF0C${next.length} \u4E2A\uFF09`
        );
        if (!notifiedAuth && prevIds !== nextIds) {
          this.onCatalogChanged?.(this.siteId);
        }
        return this.catalog;
      } catch (error) {
        const expected = isQwenError(error) && (error.code === "CREDENTIALS_MISSING" || error.code === "TOKEN_EXPIRED_NO_REFRESH" || error.code === "REFRESH_REJECTED");
        if (expected) {
          this.syncAuthState(false);
          if (!this.catalogAuthNoticed) {
            this.catalogAuthNoticed = true;
            this.logger?.info?.(
              `dsh-qwenwork-connect: ${this.site.label} \u5C1A\u672A\u767B\u5F55\uFF0C\u6A21\u578B\u76EE\u5F55\u5148\u7528\u5185\u7F6E\u5FEB\u7167`
            );
          }
        } else {
          this.logger?.warn?.(
            `dsh-qwenwork-connect: ${this.site.label} \u6A21\u578B\u76EE\u5F55\u5237\u65B0\u5931\u8D25\uFF0C\u6CBF\u7528\u4E0A\u6B21\u5FEB\u7167`,
            redactSecrets(error)
          );
        }
        return this.catalog;
      }
    })();
    this.catalogInflight = run;
    const clear = () => {
      if (this.catalogInflight === run) this.catalogInflight = null;
    };
    run.then(clear, clear);
    return run;
  }
  // ── Performance metrics (per-site & per-model) ──────────────────────────
  recordPerf(modelKey, sample) {
    if (!Number.isFinite(sample.charsPerSec) || sample.charsPerSec <= 0 || sample.outputChars <= 0 || !Number.isFinite(sample.ttftMs) || sample.ttftMs < 0) {
      return;
    }
    const entry = {
      ttftMs: Math.round(sample.ttftMs),
      charsPerSec: Math.round(sample.charsPerSec * 10) / 10,
      totalMs: Math.round(sample.totalMs),
      outputChars: Math.round(sample.outputChars)
    };
    pushBounded(this.perfSamples, entry);
    let list = this.perfByModel.get(modelKey);
    if (list === void 0) {
      list = [];
      this.perfByModel.set(modelKey, list);
    }
    pushBounded(list, entry);
  }
  perfSummary(modelKey) {
    const list = modelKey !== void 0 ? this.perfByModel.get(modelKey) : this.perfSamples;
    if (!list || list.length === 0) return null;
    const avg = (pick) => list.reduce((sum, s) => sum + pick(s), 0) / list.length;
    const last = list[list.length - 1];
    return {
      samples: list.length,
      ttftMs: Math.round(avg((s) => s.ttftMs)),
      charsPerSec: Math.round(avg((s) => s.charsPerSec) * 10) / 10,
      totalMs: Math.round(avg((s) => s.totalMs)),
      lastTtftMs: last.ttftMs,
      lastCharsPerSec: last.charsPerSec
    };
  }
  // ── Account overview + status DTO ───────────────────────────────────────
  invalidateAccountCache() {
    this.accountCache = null;
  }
  async getAccountOverview(force = false) {
    if (!force && this.accountCache !== null && Date.now() - this.accountCache.fetchedAt < ACCOUNT_CACHE_TTL_MS) {
      return this.accountCache.overview;
    }
    if (this.accountInflight !== null) return this.accountInflight;
    const run = this.gateway.fetchAccountOverview().then((overview) => {
      this.accountCache = { overview, fetchedAt: Date.now() };
      return overview;
    });
    this.accountInflight = run;
    const clear = () => {
      if (this.accountInflight === run) this.accountInflight = null;
    };
    run.then(clear, clear);
    return run;
  }
  async buildStatusResponse(force = false) {
    const base = {
      provider: this.site.provider,
      siteId: this.siteId,
      siteLabel: this.site.label,
      gateway: this.site.gateway
    };
    const models = catalogForCard(this.catalog, this.disabledModels());
    const perf = this.perfSummary();
    const settings = settingsSnapshotOf(this.config());
    try {
      const context = await this.getAccountOverview(force);
      const remaining = context.quota.remaining ?? void 0;
      const total = context.quota.total ?? void 0;
      const used = context.quota.used ?? void 0;
      const entitlements = [];
      if (remaining !== void 0) {
        entitlements.push({
          key: "credits",
          label: "\u79EF\u5206",
          remain: remaining,
          ...total !== void 0 ? { size: total } : {},
          unit: context.quota.unit || "credits"
        });
      }
      const creditBaseline = remaining !== void 0 && total === void 0 ? this.updateCreditBaseline(remaining) : void 0;
      this.syncAuthState(true);
      return {
        ...base,
        status: "signed-in",
        ...context.degraded ? { degraded: true } : {},
        ...context.user?.name ? { nickname: context.user.name } : {},
        ...context.user?.username || context.user?.email ? { account: context.user.username ?? context.user.email ?? void 0 } : {},
        ...remaining !== void 0 ? { remaining } : {},
        ...used !== void 0 ? { used } : {},
        ...total !== void 0 ? { total } : {},
        ...context.plan?.name ? { tierName: context.plan.name } : {},
        ...context.plan?.pid ? { tier: context.plan.pid } : {},
        ...typeof context.plan?.isPersonalVersion === "boolean" ? { isPersonal: context.plan.isPersonalVersion } : {},
        ...context.plan?.nextDueDate ? { nextDueDate: context.plan.nextDueDate } : {},
        ...entitlements.length > 0 ? { entitlements } : {},
        ...creditBaseline !== void 0 ? { creditBaseline } : {},
        ...models.length > 0 ? { models } : {},
        ...perf !== null ? { perf } : {},
        settings
      };
    } catch (error) {
      const retryable = isQwenError(error) && error.retryable;
      if (!retryable) {
        this.syncAuthState(false);
      }
      const errPayload = isQwenError(error) ? error.toJSON() : { code: "UNKNOWN", message: redactSecrets(error) };
      return {
        ...base,
        status: retryable ? "signed-in" : "signed-out",
        ...retryable ? { degraded: true } : {},
        error: errPayload,
        ...models.length > 0 ? { models } : {},
        ...perf !== null ? { perf } : {},
        settings
      };
    }
  }
  updateCreditBaseline(remaining) {
    if (!Number.isFinite(remaining) || remaining <= 0) return void 0;
    if (CREDIT_BASELINE_SEED > this.maxObservedCredits) {
      this.maxObservedCredits = CREDIT_BASELINE_SEED;
    }
    if (remaining > this.maxObservedCredits) {
      this.maxObservedCredits = remaining;
    }
    return this.maxObservedCredits;
  }
  // ── Device flow login / logout ──────────────────────────────────────────
  getLoginStatus() {
    return {
      phase: this.loginSlot.phase,
      url: this.loginSlot.url,
      error: this.loginSlot.error,
      account: this.loginSlot.account,
      siteId: this.siteId,
      siteLabel: this.site.label
    };
  }
  async startLogin() {
    if (this.loginSlot.phase === "pending" && this.loginSlot.url !== null) {
      return { phase: "pending", url: this.loginSlot.url, siteId: this.siteId };
    }
    this.loginSlot.controller?.abort("restarted");
    const machineId = await getOrCreateMachineId(this.machineIdPath);
    const { verifier, challenge } = createPkce();
    const nonce = crypto4.randomUUID();
    const authUrl = buildAuthUrl({
      siteId: this.siteId,
      challenge,
      nonce,
      machineId
    });
    const controller = new AbortController();
    const epoch = this.loginSlot.epoch + 1;
    this.loginSlot = {
      phase: "pending",
      url: authUrl,
      error: null,
      account: null,
      startedAt: Date.now(),
      controller,
      epoch
    };
    void pollDeviceToken({
      siteId: this.siteId,
      nonce,
      verifier,
      fetchImpl: this.fetchImpl,
      signal: controller.signal
    }).then(async (payload) => {
      if (this.loginSlot.epoch !== epoch) return;
      const cred = credentialFromPollPayload(payload, { siteId: this.siteId, machineId });
      await this.store.write(this.siteId, cred);
      if (this.loginSlot.epoch !== epoch) return;
      this.loginSlot.phase = "ready";
      this.loginSlot.controller = null;
      this.loginSlot.account = {
        id: cred.user.id,
        name: cred.user.name,
        organizationId: cred.user.organizationId,
        email: cred.user.email
      };
      this.invalidateAccountCache();
      this.syncAuthState(true, true);
      this.logger?.info?.(`dsh-qwenwork-connect: device login completed (${this.siteId})`);
      void this.refreshCatalog(true);
    }).catch((error) => {
      if (this.loginSlot.epoch !== epoch) return;
      this.loginSlot.phase = "failed";
      this.loginSlot.controller = null;
      this.loginSlot.error = redactSecrets(error, 300);
      this.logger?.warn?.(
        `dsh-qwenwork-connect: device login failed (${this.siteId})`,
        this.loginSlot.error
      );
    });
    return { phase: "pending", url: authUrl, siteId: this.siteId };
  }
  resetLogin() {
    this.loginSlot.controller?.abort("reset");
    this.loginSlot = {
      phase: "idle",
      url: null,
      error: null,
      account: null,
      startedAt: null,
      controller: null,
      epoch: this.loginSlot.epoch + 1
    };
  }
  async logout() {
    this.resetLogin();
    const removed = await this.store.clear(this.siteId);
    this.invalidateAccountCache();
    this.maxObservedCredits = 0;
    this.syncAuthState(false, true);
    this.logger?.info?.(
      `dsh-qwenwork-connect: \u5DF2\u9000\u51FA\u767B\u5F55\uFF08${this.site.label}\uFF09${removed ? "" : "\uFF08\u51ED\u636E\u539F\u672C\u4E0D\u5B58\u5728\uFF09"}`
    );
    return { removed };
  }
  dispose() {
    if (this.catalogTimer !== null) {
      clearInterval(this.catalogTimer);
      this.catalogTimer = null;
    }
    this.resetLogin();
    this.gateway.dispose();
  }
};
function pushBounded(arr, item) {
  arr.push(item);
  if (arr.length > PERF_WINDOW) arr.shift();
}

// src/host/stall-guard.ts
import { createUserMessage as createUserMessage2 } from "@deepseek-ai/dsh-llm";
import { z as z2 } from "zod";

// src/host/stall-detector.ts
var TAIL_BLOCK_COUNT = 2;
var TAIL_CHAR_LIMIT = 600;
var MIN_WEIGHTED_CHARS = 14;
var REQUEST_PATTERNS = [
  /请你?(?:确认|批准|授权|选择|决定|提供|粘贴|发送|告知|告诉|现在|立刻|马上|配合|扫码|扫|在)/,
  /你(?:可以|需要|来)(?:确认|决定|选择|提供|先)/,
  /需要你(?:确认|决定|操作|提供|回复|选择)/,
  /(?:是否|要不要|需不需要|要不要我|需要我)(?:继续|执行|我|帮|先|再)?/,
  /等你(?:确认|回复|决定|操作|安排|一句话|发话|开口|拍板|点头|指示)/,
  /(?:你|您)(?:的)?一句话[^。！？\n]{0,16}(?:我|就)/,
  /告诉我(?:你|是否|要|结果|选择|一声|什么时候)/,
  /(?:说|吱|喊)一声/,
  /你(?:点个?头|说[「“"']?开[」”"']?)(?:我就|我立刻|我马上)?/,
  /要我[^。！？\n]{0,24}(?:就|的话|吗)/,
  /扫完(?:不用回复|告诉我|说一声)/,
  /让我知道/,
  /由你(?:决定|来|选|定)/,
  /你(?:先|来)(?:确认|决定|操作|选|说)/,
  /确认后(?:我)?再/,
  /(?:你|您)看(?:看|一下)?(?:是否|要不要|行不行)/,
  /\blet me know\b/i,
  /\bwould you like\b/i,
  /\bdo you want\b/i,
  /\bshall i\b/i,
  /\bplease (?:confirm|advise|provide|choose)\b/i,
  /\byour call\b/i,
  /\bwhich (?:one|option|approach) (?:do you|would you)\b/i,
  /\bcan you (?:confirm|provide|share|tell)\b/i,
  /\bwaiting (?:for|on) your\b/i
];
var STANDING_RULE_PATTERNS = [
  /(?:以后|今后|之后|下次|后续|往后|接下来每次|每当|每次)[^。！？\n]{0,40}(?:提到|遇到|收到|让我|你让我|要求|需要|开始|做|时|的时候)[^。！？\n]{0,30}我(?:会|将|都会|先|就)/,
  /^(?:可以|好的?|明白|没问题|收到|记下了|知道了)[，,。！!\s]*(?:主人|小主|老板)?[，,。！!\s]*(?:以后|今后|之后|下次|后续|往后|每当|每次)/
];
var DONE_PATTERNS = [
  /(?:已|已经)(?:经)?(?:完成|修好|改好|搞定|处理完|就绪|生效|上线|发布|通过)/,
  /(?:全部|都)(?:完成|通过|搞定|就绪|闭合)/,
  /(?:搞定|收工|完事|可以收尾)(?:了)?[。.!！]?$/,
  /(?:到|就)这里(?:为止|结束)?/,
  /(?:没有|无需)(?:其他|更多|别的)(?:改动|问题|需要)/,
  /\b(?:all )?done\b/i,
  /\b(?:finished|completed|ready to go)\b/i,
  /\bnothing (?:else|more) (?:to do|needed)\b/i,
  /\ball (?:tests? )?pass(?:ed|ing)?\b/i
];
var FUTURE_STRONG = [
  /我(?:先|这就|马上|立刻|接下来|现在)/,
  /我(?:来|将|会|要|去)(?:先|先来)?/,
  /先让我/,
  /让(?:我们|我)先/,
  /(?:接下来|下面|现在)我(?:来|将|会|要)/,
  /开始(?:执行|处理|修改|实现|写|改|跑|检查)/,
  /(?:^|[。！？\n]\s*)(?:开始[。，,\s]*)?先(?:把|将|从|去|给|对|用|跑|看|查|改|写|读|登记|核对|整理|创建|执行|检查)[^。！？\n]{1,60}再/,
  /(?:^|[。！？\n]\s*)现在(?:重新|开始|把|将|先|去|来|给|对|跑|开|改|写|整理|执行|检查)/,
  /\blet me\b/i,
  /\bi'?ll\b/i,
  /\bi will\b/i,
  /\bi'?m going to\b/i,
  /\bnow i'?ll\b/i,
  /\blet'?s\b/i
];
var FUTURE_WEAK = [
  /接下来/,
  /下一步/,
  /下面(?:我|我们)?/,
  /然后(?:我|我们)?/,
  /首先/,
  /现在(?:我|我们)?/,
  /\bnext,?\b/i
];
var ACTION_VERB = [
  /(?:检查|查看|看看|查一下|读取|打开|搜索|定位|核对|登记|整理)/,
  /(?:修改|改成|改掉|编辑|写入|创建|新建|删除|移除|重写|写进)/,
  /(?:执行|运行|跑一下|跑起|启动|重启|安装|部署|发布|提交|开窗口|重新开)/,
  /(?:修复|实现|添加|增加|补充|更新|替换|迁移|重构)/,
  /(?:验证|测试|校验|确认一下|跑通|编译|上机)/,
  /\b(?:check|read|open|inspect|look at|search|grep)\b/i,
  /\b(?:edit|write|create|add|remove|delete|rewrite|patch|update)\b/i,
  /\b(?:run|execute|install|deploy|build|start|restart|publish)\b/i,
  /\b(?:fix|implement|refactor|migrate|verify|test)\b/i
];
var COLON_TAIL = /[:：]\s*$/;
var ELLIPSIS_TAIL = /(?:\.{3,}|…)\s*$/;
var THRESHOLD_STRONG = 3;
var THRESHOLD_WEAK_ONLY = 4.5;
var CONTINUE_PROMPT = [
  "\u4F60\u4E0A\u4E00\u6761\u56DE\u590D\u5BA3\u5E03\u4E86\u4E0B\u4E00\u6B65\u64CD\u4F5C\uFF08\u4F8B\u5982\u300C\u6211\u5148\u2026\u300D\u300C\u63A5\u4E0B\u6765\u2026\u300D\u300CLet me\u2026\u300D\uFF09\uFF0C\u4F46\u6CA1\u6709\u8C03\u7528\u4EFB\u4F55\u5DE5\u5177\u5C31\u7ED3\u675F\u4E86\u8FD9\u4E00\u8F6E\u3002",
  "\u8BF7\u76F4\u63A5\u6267\u884C\u8FD9\u4E2A\u64CD\u4F5C\u3002",
  "\u5982\u679C\u5B83\u5176\u5B9E\u5DF2\u7ECF\u5B8C\u6210\uFF0C\u6216\u4E0D\u9700\u8981\u6267\u884C\uFF0C\u7528\u4E00\u53E5\u8BDD\u8BF4\u660E\u7ED3\u8BBA\u5373\u53EF\uFF0C\u4E0D\u8981\u91CD\u8FF0\u8BA1\u5212\u3002",
  "\u5982\u679C\u9700\u8981\u7528\u6237\u5148\u51B3\u5B9A\uFF0C\u63D0\u51FA\u4E00\u4E2A\u5177\u4F53\u7684\u95EE\u9898\uFF0C\u4E0D\u8981\u7EE7\u7EED\u63CF\u8FF0\u5F85\u529E\u3002"
].join("\n");
function detectStall(rawText, options = {}) {
  const toolCallCount = typeof options.toolCallCount === "number" && Number.isFinite(options.toolCallCount) ? options.toolCallCount : 0;
  const none = (verdict, score2 = 0, signals2 = []) => ({
    stall: false,
    verdict,
    score: score2,
    signals: signals2,
    prompt: null
  });
  if (toolCallCount > 0) return none("had-tools");
  const raw = String(rawText ?? "").trim();
  if (raw === "") return none("empty");
  const text = stripNoise(raw);
  if (weightedLength(text) < MIN_WEIGHTED_CHARS) return none("too-short");
  const tail = tailOf(text);
  const trimmedRaw = raw.trim();
  if (/[?？]\s*$/.test(trimmedRaw)) return none("question");
  if (anyMatch(REQUEST_PATTERNS, tail)) return none("asked-user");
  if (anyMatch(STANDING_RULE_PATTERNS, tail)) return none("standing-rule");
  const hasStrongFuture = anyMatch(FUTURE_STRONG, tail);
  const hasWeakFuture = anyMatch(FUTURE_WEAK, tail);
  if (!hasStrongFuture && !hasWeakFuture && anyMatch(DONE_PATTERNS, tail)) {
    return none("already-done");
  }
  let score = 0;
  const signals = [];
  if (hasStrongFuture) {
    score += 2;
    signals.push("future-strong");
  }
  if (hasWeakFuture) {
    score += 1.5;
    signals.push("future-weak");
  }
  const hasVerb = anyMatch(ACTION_VERB, tail);
  if (hasVerb) {
    score += 1;
    signals.push("action-verb");
  }
  const hasColon = COLON_TAIL.test(trimmedRaw);
  if (hasColon) {
    score += 1.5;
    signals.push("colon-tail");
  }
  if (ELLIPSIS_TAIL.test(trimmedRaw)) {
    score += 0.5;
    signals.push("ellipsis-tail");
  }
  const lastLine = trimmedRaw.split("\n").map((l) => l.trim()).filter(Boolean).at(-1) ?? "";
  const isActionColon = hasColon && hasVerb && !/^[-*•\d|]/.test(lastLine) && lastLine.length <= 160;
  if (!hasStrongFuture && !hasWeakFuture && isActionColon) {
    score += 1;
    signals.push("action-colon");
  }
  if (!hasStrongFuture && !hasWeakFuture && !isActionColon) {
    return none("no-future-cue", score, signals);
  }
  const threshold = hasStrongFuture || isActionColon ? THRESHOLD_STRONG : THRESHOLD_WEAK_ONLY;
  if (score < threshold) {
    return none("weak-only", score, signals);
  }
  return { stall: true, verdict: "stall", score, signals, prompt: CONTINUE_PROMPT };
}
function stripNoise(text) {
  return text.replace(/```[\s\S]*?```/g, " ").replace(/`[^`\n]*`/g, " ").replace(/<\/?[a-zA-Z][^>]{0,200}>/g, " ").replace(/\[[^\]]{0,80}\]\([^)]{0,300}\)/g, " ").replace(/[ \t]+/g, " ").trim();
}
function tailOf(text) {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 0) return "";
  const joined = blocks.slice(-TAIL_BLOCK_COUNT).join("\n").trim();
  return joined.length > TAIL_CHAR_LIMIT ? joined.slice(-TAIL_CHAR_LIMIT) : joined;
}
function anyMatch(patterns, text) {
  return patterns.some((re) => re.test(text));
}
function weightedLength(text) {
  let total = 0;
  for (const ch of text) {
    total += /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(ch) ? 1.6 : 1;
  }
  return total;
}

// src/host/stall-guard.ts
var STALL_PROJECTION_KEY = "qwenwork.stallGuard";
var STALL_STEER_SOURCE_KIND = "qwenwork-stall-continue";
var StallProjectionStateSchema = z2.object({
  stopped: z2.boolean(),
  currentTurn: z2.number().nullable(),
  sessionContinues: z2.number(),
  lastTurn: z2.number().nullable(),
  lastTurnContinues: z2.number(),
  lastAssistant: z2.object({
    turn: z2.number().nullable(),
    provider: z2.string().nullable(),
    text: z2.string(),
    toolCallCount: z2.number()
  }).nullable()
});
function initStallProjection() {
  return {
    stopped: false,
    currentTurn: null,
    sessionContinues: 0,
    lastTurn: null,
    lastTurnContinues: 0,
    lastAssistant: null
  };
}
function foldStallEvent(state, event) {
  const data = event.data;
  if (!data) return state;
  if (event.type === "turn/start") {
    if (typeof data.turn !== "number" || data.turn === state.currentTurn) return state;
    return {
      ...state,
      currentTurn: data.turn
    };
  }
  if (event.type === "user/message") {
    const source = asRecord(data.source);
    const kind = typeof source?.kind === "string" ? source.kind : "";
    if (kind === "user") {
      if (!state.stopped && state.sessionContinues === 0 && state.lastTurnContinues === 0) {
        return state;
      }
      return {
        ...state,
        stopped: false,
        sessionContinues: 0,
        lastTurn: null,
        lastTurnContinues: 0
      };
    }
    if (kind === STALL_STEER_SOURCE_KIND) {
      const turn = state.currentTurn ?? state.lastAssistant?.turn ?? state.lastTurn;
      const sameTurn = turn !== null && turn === state.lastTurn;
      return {
        ...state,
        sessionContinues: state.sessionContinues + 1,
        lastTurn: turn,
        lastTurnContinues: sameTurn ? state.lastTurnContinues + 1 : 1
      };
    }
    return state;
  }
  if (event.type === "assistant/message") {
    const summary = summarizeAssistantMessage(data.message);
    if (summary === null) return state;
    const turn = typeof data.turn === "number" ? data.turn : null;
    return {
      ...state,
      currentTurn: turn ?? state.currentTurn,
      lastAssistant: {
        turn,
        provider: summary.provider ?? null,
        text: summary.text,
        toolCallCount: summary.toolCallCount
      }
    };
  }
  if (event.type === "turn/end") {
    const reason = asRecord(data.reason);
    const kind = typeof reason?.kind === "string" ? reason.kind : "";
    if (kind !== "" && kind !== "completed") {
      if (state.stopped) return state;
      return { ...state, stopped: true };
    }
    return state;
  }
  return state;
}
function installStallGuard(ctx, options) {
  const targets = new Set(options.providers);
  const logger = options.logger ?? ctx.logger;
  let projectionHandle = null;
  let disposed = false;
  const attachProjections = (projections) => {
    if (disposed || projectionHandle !== null || projections === void 0 || typeof projections.register !== "function") {
      return;
    }
    void Promise.resolve(
      projections.register({
        key: STALL_PROJECTION_KEY,
        stateVersion: 2,
        stateSchema: StallProjectionStateSchema,
        init: () => initStallProjection(),
        apply: foldStallEvent
      })
    ).then((handle) => {
      if (disposed) {
        void handle.dispose().catch(() => void 0);
        return;
      }
      projectionHandle = handle;
    }).catch((error) => {
      logger?.debug?.("dsh-qwenwork-connect: sessionProjections unavailable for stall-guard", error);
    });
  };
  if (typeof ctx.inject === "function") {
    ctx.inject(["sessionProjections"], (projCtx) => {
      attachProjections(projCtx.sessionProjections ?? projCtx.get?.("sessionProjections"));
    });
  } else {
    attachProjections(ctx.get?.("sessionProjections"));
  }
  const disposeStopping = ctx.on(
    "agent/turn-stopping",
    async ({
      agent,
      turn,
      signal
    }) => {
      try {
        const cfg = readPluginConfig(options.rawConfig).stallGuard;
        if (!cfg.enabled || cfg.maxContinues <= 0) return;
        if (signal?.aborted) return;
        const session = agent?.session;
        if (!session) return;
        if (hasQueuedWork(agent)) return;
        const state = readSessionState(session, projectionHandle);
        if (state.stopped) return;
        const last = state.lastAssistant;
        if (last === null || last.provider === null || !targets.has(last.provider)) return;
        if (turn !== void 0 && last.turn !== null && last.turn !== turn) return;
        const turnContinues = turn !== void 0 && state.lastTurn === turn ? state.lastTurnContinues : 0;
        if (turnContinues >= cfg.maxContinues || state.sessionContinues >= cfg.maxContinues) {
          return;
        }
        const res = detectStall(last.text, { toolCallCount: last.toolCallCount });
        if (!res.stall || res.prompt === null) return;
        logger?.info?.(
          `dsh-qwenwork-connect: stall detected (turn=${turn}, attempt=${turnContinues + 1}/${cfg.maxContinues}, score=${res.score}, signals=${res.signals.join("+")}); steering continuation`
        );
        agent.steer(
          createUserMessage2({
            content: [{ type: "text", text: res.prompt }],
            source: {
              kind: STALL_STEER_SOURCE_KIND,
              form: "notice",
              summary: "\u6A21\u578B\u5BA3\u5E03\u4E86\u4E0B\u4E00\u6B65\u4F46\u672A\u8C03\u7528\u5DE5\u5177\uFF0C\u5DF2\u81EA\u52A8\u63D0\u793A\u7EE7\u7EED\u6267\u884C"
            }
          })
        );
      } catch (error) {
        logger?.debug?.("dsh-qwenwork-connect: stall-guard skipped due to error", error);
      }
    }
  );
  return () => {
    disposed = true;
    disposeStopping();
    if (projectionHandle !== null) {
      const handle = projectionHandle;
      projectionHandle = null;
      void handle.dispose().catch(() => void 0);
    }
  };
}
function readSessionState(session, handle) {
  if (handle !== null) {
    try {
      return handle.stateOf(session);
    } catch {
    }
  }
  let state = initStallProjection();
  for (const ev of readEventsFromSession(session)) {
    if (ev) state = foldStallEvent(state, ev);
  }
  return state;
}
function readEventsFromSession(session) {
  if (typeof session.snapshotEvents === "function") {
    return session.snapshotEvents();
  }
  if (typeof session.eventAt === "function" && typeof session.seq === "number") {
    const out = [];
    for (let seq = 0; seq < session.seq; seq += 1) {
      const ev = session.eventAt(seq);
      if (ev !== void 0) out.push(ev);
    }
    return out;
  }
  return [];
}
function hasQueuedWork(agent) {
  try {
    const inbox = agent.inbox;
    if (inbox === void 0) return false;
    return Array.isArray(inbox.nextStep) && inbox.nextStep.length > 0 || Array.isArray(inbox.nextTurn) && inbox.nextTurn.length > 0;
  } catch {
    return false;
  }
}
function summarizeAssistantMessage(raw) {
  const msg = asRecord(raw);
  if (msg === null) return null;
  const source = asRecord(msg.source);
  const provider = typeof source?.provider === "string" ? source.provider : void 0;
  const content = Array.isArray(msg.content) ? msg.content : [];
  let toolCallCount = 0;
  const textParts = [];
  for (const block of content) {
    const b = asRecord(block);
    if (b === null) continue;
    if (b.type === "tool-call") toolCallCount += 1;
    else if (b.type === "text" && typeof b.text === "string") textParts.push(b.text);
  }
  return { provider, text: textParts.join("\n").trim(), toolCallCount };
}
function asRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}

// src/host/trace.ts
import fs3 from "node:fs/promises";
import os2 from "node:os";
import path2 from "node:path";
var MAX_BYTES = 2 * 1024 * 1024;
var DebugTracer = class {
  getSettings;
  queue = Promise.resolve();
  constructor(getSettings) {
    this.getSettings = getSettings;
  }
  record(event, data = {}) {
    const settings = this.getSettings();
    if (!settings.enabled) return;
    const targetPath = settings.logPath !== "" ? settings.logPath : path2.join(os2.homedir(), ".dsh", "logs", "qwenwork-trace.log");
    const line = JSON.stringify({
      t: (/* @__PURE__ */ new Date()).toISOString(),
      source: "dsh-qwenwork-connect",
      pid: process.pid,
      event,
      ...data
    }) + "\n";
    this.queue = this.queue.then(() => appendRotated(targetPath, line)).catch(() => void 0);
  }
};
async function appendRotated(filePath, line) {
  await fs3.mkdir(path2.dirname(filePath), { recursive: true });
  try {
    const stat = await fs3.stat(filePath);
    if (stat.size > MAX_BYTES) {
      await fs3.writeFile(filePath, "", { encoding: "utf8", mode: 384 });
    }
  } catch {
  }
  await fs3.appendFile(filePath, line, { encoding: "utf8", mode: 384 });
}

// src/host/index.ts
var name = PLUGIN_CORDIS_NAME;
var inject = ["llm"];
function apply(ctx, config) {
  const initialConfig = readPluginConfig(config);
  const credentialStore = new HybridCredentialStore(
    () => ctx.get?.("credentials")
  );
  const tracer = new DebugTracer(() => readPluginConfig(config).debugTrace);
  let directoryHandle = null;
  const directoryEntries = [];
  const publishModelsChanged = () => {
    try {
      directoryHandle?.replace?.(directoryEntries);
    } catch (error) {
      ctx.logger?.warn?.("dsh-qwenwork-connect: \u76EE\u5F55\u5237\u65B0\u901A\u77E5\u5931\u8D25", error);
    }
  };
  const settingsNs = ctx.fiber?.entry?.options?.id ?? name;
  const runtimes = /* @__PURE__ */ new Map();
  for (const siteId of initialConfig.enabledSites) {
    try {
      const runtime = new SiteRuntime({
        siteId,
        store: credentialStore,
        rawConfig: config,
        logger: ctx.logger,
        onCatalogChanged: () => publishModelsChanged()
      });
      runtime.startBackgroundCatalogSync();
      runtimes.set(siteId, runtime);
      directoryEntries.push({
        provider: runtime.site.provider,
        displayName: runtime.site.label,
        settingsNs,
        settingsPath: []
      });
    } catch (error) {
      ctx.logger?.error?.(`dsh-qwenwork-connect: \u7AD9\u70B9 ${siteId} \u521D\u59CB\u5316\u5931\u8D25`, error);
    }
  }
  ctx.effect(() => () => {
    for (const runtime of runtimes.values()) {
      try {
        runtime.dispose();
      } catch {
      }
    }
    runtimes.clear();
  }, "dsh-qwenwork-connect: site runtimes");
  const providers = [...runtimes.values()].map((r) => r.site.provider);
  if (providers.length > 0) {
    try {
      const adapter = new QwenWorkLlmAdapter({
        runtimes,
        getAttachments: () => {
          const svc = ctx.get?.("attachments");
          return svc !== void 0 && typeof svc.readImageRequest === "function" ? svc : void 0;
        },
        getFs: () => ctx.get?.("fs"),
        tracer
      });
      const releaseAdapter = ctx.llm.registerAdapter(providers, adapter);
      let releaseDirectory;
      try {
        releaseDirectory = ctx.llm.registerConfigurableProviders(directoryEntries);
      } catch (error) {
        releaseAdapter();
        throw error;
      }
      directoryHandle = releaseDirectory;
      ctx.effect(() => () => {
        directoryHandle = null;
        releaseAdapter();
        releaseDirectory();
      }, "dsh-qwenwork-connect: llm adapter & directory");
      ctx.logger?.info?.(
        `dsh-qwenwork-connect: native LlmAdapter registered (${providers.join(", ")})`
      );
    } catch (error) {
      ctx.logger?.error?.("dsh-qwenwork-connect: LLM adapter registration failed", error);
    }
  }
  ctx.inject(["webServer"], (webCtx) => {
    registerPluginRoutes(webCtx, {
      rootCtx: ctx,
      rawConfig: config,
      runtimes,
      onModelsChanged: () => publishModelsChanged(),
      logger: ctx.logger
    });
  });
  if (providers.length > 0) {
    try {
      const disposeGuard = installStallGuard(ctx, {
        rawConfig: config,
        providers,
        logger: ctx.logger
      });
      ctx.effect(() => disposeGuard, "dsh-qwenwork-connect: stall-guard");
    } catch (error) {
      ctx.logger?.warn?.("dsh-qwenwork-connect: stall-guard installation failed", error);
    }
  }
}
export {
  Config,
  HybridCredentialStore,
  QwenWorkLlmAdapter,
  SETTINGS_BOUNDS,
  SiteRuntime,
  apply,
  defaultSettingsSnapshot,
  inject,
  installStallGuard,
  name,
  nextSettingsRawConfig,
  readPluginConfig,
  settingsSnapshotOf,
  validateSettingsPatch
};
//# sourceMappingURL=index.js.map
