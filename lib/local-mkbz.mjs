/**
 * MonkeyCode 国内站（monkeycode）与百智云（baizhi）的本地渠道实现。
 *
 * ## 为什么要本地化
 *
 * 这两家原先只存在于 dsh-providers-hub（Jet Hub）里：面板调 `credits.status` /
 * `credits.claimAll` 时，请求被发到 `/api/jet-hub`，由那个插件替我们打上游。
 * 渠道聚合于是对 Jet Hub 形成硬依赖 —— 它一停，这两家的余额与签到同时消失。
 * 本模块把「余额 + 签到 + 模型开关」三件事改成插件自己直连上游，形状与其它
 * 六个裸写 HTTP 的渠道（raccoon / loomy / qodercn / trae / codearts / minimax）
 * 一致，不再经过任何后端 RPC。
 *
 * ## 上游协议（全部来自 credits-bundle.mjs 的真机取证，不重复实现）
 *
 * | 渠道 | 签到 | 余额 | 认证 |
 * |---|---|---|---|
 * | MonkeyCode | `POST /api/v1/public/captcha/challenge` → 本地解 Cap PoW → `redeem` → `POST /api/v1/users/wallet/checkin` | `GET /api/v1/users/wallet` | 网页会话 cookie（HttpOnly） |
 * | 百智云 | 同构，最后一步换成 `POST /api/v1/user/wallet/daily-temporary-credit` | `GET /api/v1/user/wallet/balance` | 同构 |
 *
 * ⚠️ **签到接口只认网页登录态**：`oma_…` / `sk-…` 这类 API Key 能推理但签不了到。
 * 凭据里缺 `session_cookie` 时本模块直接判「未登录」，不去打上游（打了也是 401）。
 *
 * ## 依赖
 *
 * `vendor/mk-bz/credits-bundle.mjs` 是 dsh-providers-hub 里这两家 credits 闭包
 * （30 个模块）的 bun 打包产物，逐字未改算法；重新生成方式见该目录 README。
 */

import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

import {
  MONKEYCODE,
  MONKEYCODE_GATEWAY_MODELS,
  BAIZHI,
  BAIZHI_FALLBACK_MODELS,
  fetchMonkeycodeBalanceDetailed,
  fetchMonkeycodeCheckinStatus,
  claimMonkeycodeDailyCheckin,
  fetchBaizhiBalanceDetailed,
  fetchBaizhiWallet,
  claimBaizhiDailyCheckin,
} from '../vendor/mk-bz/credits-bundle.mjs'

/**
 * 下一个 UTC+8 零点（毫秒）。
 *
 * ⚠️ 不能按本机时区算：`new Date().setHours(24)` 用的是**运行环境**的时区，
 * 而百智云的每日临时积分按 **UTC+8** 过期。本机恰好是 Asia/Shanghai 时看不出来，
 * 一旦宿主在别的时区（或 proot 里 TZ 丢失退回 UTC），算出的到期日会差几小时，
 * 面板上「01-02 过期」就会显示成错误的日期。这里显式按 UTC+8 偏移计算。
 */
export function nextUtc8MidnightMs(nowMs = Date.now()) {
  const UTC8_OFFSET_MS = 8 * 3600_000
  // 把「现在」平移到 UTC+8 的墙上时间，取下一个日历日的零点，再平移回绝对时刻
  const shifted = new Date(nowMs + UTC8_OFFSET_MS)
  const nextDayUtc8Midnight = Date.UTC(
    shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + 1, 0, 0, 0, 0,
  )
  return nextDayUtc8Midnight - UTC8_OFFSET_MS
}

/** provider → 产品常量。国际站（monkeycodeintl）已按用户要求移除。 */
const PRODUCTS = {
  monkeycode: MONKEYCODE,
  baizhi: BAIZHI,
}

export const LOCAL_MKBZ_PROVIDERS = Object.keys(PRODUCTS)

/**
 * 凭据键 → (provider, accountId)。
 *
 * ## 为什么放在这里（而不是各处复制）
 *
 * 这条规则有三处消费者：面板账号行（index.js）、模型槽位（local-mkbz-llm.mjs）、
 * 账号池可见性（local-mkbz-pool.mjs）。复制三份必然漂移 —— 而它一旦算错，
 * 表现是「账号行显示成未知渠道」或「两个号同 id 互相覆盖」，都是静默故障。
 *
 * 命名由 Jet Hub 建号时决定：`<PREFIX>_ACCOUNT_<KEY尾8大写>`，
 * 尾 8 撞车时追加 `_<sha8>` 消歧 ⇒ id 也要带上那一段。
 *
 * @returns {{provider: string, id: string}|null} 非本渠道键返回 null
 */
export function identityOfRef(ref) {
  // ⚠️ 只认这两家：`MONKEYCODEINTL_ACCOUNT_*` 故意**不匹配**（国际站已移除）。
  // 正则里 MONKEYCODE 后面紧跟 `_ACCOUNT_`，所以国际站的键名（MONKEYCODEINTL_）
  // 天然不会被误认成国内站 —— 不需要额外排除。
  const hit = /^(MONKEYCODE|BAIZHI)_ACCOUNT_([A-Z0-9]+)(?:_([0-9A-F]{8}))?$/.exec(String(ref ?? ''))
  if (hit === null) return null
  const provider = hit[1] === 'BAIZHI' ? 'baizhi' : 'monkeycode'
  const disamb = typeof hit[3] === 'string' ? `-${hit[3].toLowerCase()}` : ''
  return { provider, id: `${provider}-${hit[2].toLowerCase()}${disamb}` }
}

/**
 * 从凭据推出本渠道的全部账号。
 *
 * ⚠️ **凭据是唯一权威**：Jet Hub 在跑时它的账号池是内存态，巡逻续期会把整份
 * state.json 写回磁盘、冲掉手工加的号（实测 15:10 写入 15:21 就没了）。
 * 只要有 `*_ACCOUNT_*` 键且带 access_token，这个号就该存在。
 *
 * @param {object} creds readCredentials() 的结果
 * @param {string} provider 目标渠道
 * @param {object} [meta] 可选的池文件映射（ref → 条目），只用来补 enabled/昵称
 */
export function accountsFromCredentials(creds, provider, meta = {}) {
  const out = []
  for (const [ref, credential] of Object.entries(creds ?? {})) {
    const who = identityOfRef(ref)
    if (who === null || who.provider !== provider) continue
    if (credential === null || typeof credential !== 'object') continue
    const m = meta[ref]
    out.push({
      id: who.id,
      provider: who.provider,
      credentialRef: ref,
      nickname: String(credential.nickname ?? m?.nickname ?? who.id),
      enabled: m?.enabled === false ? false : true,
    })
  }
  return out
}

/**
 * 账号消耗顺序：插件私有文件 `~/.dsh/channel-hub/account-order.json`。
 *
 * ## 为什么不能沿用 state.json 的顺序
 *
 * 上一轮把「有哪些号」的来源从 `jet-hub/state.json` 改成了**凭据键**（因为
 * Jet Hub 的巡逻续期会整份回写那个文件、冲掉手工改的条目）。于是
 * `reorderAccounts` 改 state.json 的顺序**不再影响模型槽位** ——
 * `slotsFor` 读的是凭据键序。现场就是低分切换对这三家静默失效。
 *
 * 也不能去重排 `.credentials.yaml` 的键序：那是凭据插件的地盘，它自己会
 * 整份重写（CodeArts 续期实测冲掉过我的写入）。
 *
 * ⇒ 顺序单独存一份私有文件，读槽位时按它排。Jet Hub 在不在、凭据怎么回写，
 *   都不影响切换生效。
 *
 * @typedef {{ [provider: string]: string[] }} OrderMap
 */
export function createOrderStore(orderFile) {
  const load = () => {
    try {
      const doc = JSON.parse(readFileSync(orderFile, 'utf8'))
      const out = {}
      for (const [k, v] of Object.entries(doc ?? {})) {
        if (Array.isArray(v)) out[k] = v.map(String)
      }
      return out
    } catch {
      return {}
    }
  }
  return {
    load,
    /** 按存储顺序排 accounts；表里没有的号保持原相对顺序追加在后面（新加的号不能丢） */
    sort: (provider, accounts) => {
      const order = load()[provider]
      if (!Array.isArray(order) || order.length === 0) return accounts
      const rank = new Map(order.map((id, i) => [id, i]))
      /**
       * ⚠️ 两种字段名都要认：账号条目用 `id`（accountsFromCredentials 的产出），
       * 采集侧的余额行用 `accountId`（collectMkbz 的 balances）。
       * 原先只读 `a.id`，传进来的却是 `accountId` ⇒ 两个 rank 都取到
       * undefined ⇒ 比较恒 0 ⇒ **排序静默失效**，切换判据读到的「首位」
       * 还是凭据键序，跟模型实际用的槽位顺序不是一回事。
       */
      const keyOf = (r) => String(r?.id ?? r?.accountId ?? '')
      return [...accounts].sort((a, b) => {
        const ra = rank.get(keyOf(a)), rb = rank.get(keyOf(b))
        if (ra === undefined && rb === undefined) return 0
        if (ra === undefined) return 1
        if (rb === undefined) return -1
        return ra - rb
      })
    },
    save: (provider, orderedIds) => {
      const doc = load()
      doc[provider] = orderedIds.map(String)
      try {
        mkdirSync(dirname(orderFile), { recursive: true })
        const tmp = `${orderFile}.tmp-${process.pid}`
        writeFileSync(tmp, JSON.stringify(doc, null, 2), 'utf8')
        renameSync(tmp, orderFile)
        return true
      } catch {
        return false
      }
    },
  }
}

export function isLocalMkbzProvider(provider) {
  return Object.prototype.hasOwnProperty.call(PRODUCTS, provider)
}

/**
 * 判断凭据是否具备签到/查积分所需的网页会话。
 *
 * ⚠️ 只认 `session_cookie`：这是真机实测结论（拿 API Key 打平台接口恒 401）。
 * @returns {boolean}
 */
export function hasSession(credential) {
  return typeof credential?.session_cookie === 'string' && credential.session_cookie.trim() !== ''
}

// ── 余额 ─────────────────────────────────────────────────────────────────────

/**
 * 从 bundle 的失败文案里抠出 HTTP 状态码。
 *
 * ⚠️ 必须抠：bundle 里 `fetchMonkeycodeWallet` 这类入口**不抛错也不回状态码**，
 * 只回一句中文（「网页登录态未生效（HTTP 401）…」）。而面板要靠 401/403 触发
 * 自动续签与失效判定 —— 抠不到就一律当「取不到」，账号会永远显示正常却零积分。
 */
function statusFromError(error) {
  const m = /HTTP\s+(\d{3})/i.exec(String(error ?? ''))
  return m ? Number(m[1]) : 0
}

/**
 * 取某账号的积分余额，返回形状与其它渠道的 fetchChannelCredit 一致：
 * `{ amount, expiresAt }`；取不到返回 null，接口明确拒绝带上 status。
 *
 * 两家的钱包单位都是 1/100 积分（bundle 内已换算），这里不再除。
 * 每日额度（token 单位）不计入 amount —— 面板积分页只列 credit，混进 token 会算错总数。
 */
export async function fetchCredit(provider, credential, deps = {}) {
  if (!isLocalMkbzProvider(provider)) return null
  if (!hasSession(credential)) {
    // 缺会话不是网络故障，不去打上游；文案与 Jet Hub 侧一致，便于用户知道要补什么。
    return { amount: null, expiresAt: 0, status: 0, noSession: true }
  }
  try {
    const r = provider === 'baizhi'
      ? await fetchBaizhiBalanceDetailed(credential, BAIZHI, deps)
      : await fetchMonkeycodeBalanceDetailed(credential, PRODUCTS[provider], deps)
    // 拆笔要用 temporary/permanent 明细，balanceDetailed 里没有，单独取一次钱包。
    // ⚠️ 取失败不影响余额本身：退回合成一笔（不拆），别把积分整个弄没。
    const wallet = provider === 'baizhi'
      ? await fetchBaizhiWallet(credential, BAIZHI, deps).catch(() => null)
      : null
    /**
     * ⚠️ 必须**累加所有 credit 包**，不能 `.find()` 只取第一个。
     *
     * 百智云的 `buildBaizhiBalance` 对非后付费账号返回**两个** credit 包：
     *   ·「每日积分」remaining = temporary（≈100，每天重置）
     *   ·「充值积分」remaining = permanent（500，长期）
     * `.find()` 只命中第一个 ⇒ 显示 99 分、漏掉永久 500（现场：每号本应 600）。
     * MonkeyCode 只有一个 credit 包（另有一个 unit=token 的每日额度），累加同样正确。
     * 冻结包 remaining=0，累加无害。
     */
    const creditPkgs = (r?.balance?.packages ?? []).filter((p) => p?.unit === 'credit')
    if (creditPkgs.length === 0) {
      // ⚠️ 必须区分「网络不通」与「会话失效」，否则文案会误导排查方向。
      // 现场：国际站平台接口在国内出口下 10 秒超时，旧文案报「接口无积分字段」，
      // 看起来像上游改了报文或代码坏了，实际是根本连不通（要 VPN 走海外出口）。
      const errText = String(r?.error ?? '')
      const netFail = /请求失败|timeout|abort|ENOTFOUND|ECONN|fetch failed/i.test(errText)
      if (netFail) return { amount: null, expiresAt: 0, status: 0, netFail: true }
      // 读不到余额：把上游真实状态码带回去（401 ⇒ 面板触发续签并判失效）
      return { amount: null, expiresAt: 0, status: statusFromError(errText) }
    }
    const amount = creditPkgs.reduce((sum, p) => sum + Number(p.remaining ?? 0), 0)
    /**
     * 百智云要**拆成两笔**上报，不能合成一笔 `expiresAt: 0`。
     *
     * 它的钱包里 `temporary_credit_cents`（每日临时积分）每天 UTC+8 零点作废，
     * `permanent_credit_cents`（充值积分）长期有效。合成一笔写 expiresAt=0
     * 会被积分页的 `g.expiresAt > 0` 筛掉 ⇒ 那 100 分/号明明会过期，
     * 「积分」页却不列（现场：积分页只有 WPS 灵犀与 MiniMax）。
     *
     * `packs` 是给采集侧逐笔记账用的；`amount` 仍是合计，渠道页口径不变。
     */
    if (provider === 'baizhi') {
      const daily = Number(wallet?.wallet?.temporary ?? 0)
      const permanent = Number(wallet?.wallet?.permanent ?? 0)
      const packs = []
      if (daily > 0) packs.push({ amount: Math.round(daily * 100) / 100, expiresAt: nextUtc8MidnightMs() })
      if (permanent > 0) packs.push({ amount: Math.round(permanent * 100) / 100, expiresAt: 0 })
      // 两个字段都没读到（上游改版/字段改名）时退回合计一笔，别报成 0
      if (packs.length === 0) packs.push({ amount: Math.round(amount * 100) / 100, expiresAt: 0 })
      // daily/permanent 一并回传：跨号切换的判据要用「每日是否还有」，
      // 合计余额判不出来（每日 0 + 永久 251 也是「有分」）。
      return {
        amount: Math.round(amount * 100) / 100,
        expiresAt: 0,
        packs,
        daily: Math.round(daily * 100) / 100,
        permanent: Math.round(permanent * 100) / 100,
      }
    }
    // MonkeyCode：积分余额是长期有效的单一额度，没有每日/永久分桶
    return { amount: Math.round(amount * 100) / 100, expiresAt: 0 }
  } catch (error) {
    const msg = String(error?.message ?? error)
    // 401/403 交给调用方触发续签与失效判定，别在这里吞掉
    if (/401|403/.test(msg)) return { amount: null, expiresAt: 0, status: /403/.test(msg) ? 403 : 401 }
    throw error
  }
}

// ── 签到 ─────────────────────────────────────────────────────────────────────

/**
 * 读某账号今日签到状态，返回 `{ active, todayCheckedIn }`；拿不到返回 null。
 *
 * 百智云没有独立的签到状态端点，判据是钱包的 `daily_temporary_credit_claimed`
 * （bundle 里 fetchBaizhiWallet 已归一成 wallet.dailyClaimed）。
 */
export async function checkinStatus(provider, credential, deps = {}) {
  if (!isLocalMkbzProvider(provider) || !hasSession(credential)) return null
  try {
    if (provider === 'baizhi') {
      const w = await fetchBaizhiWallet(credential, BAIZHI, deps)
      if (!w.ok) return null
      return { active: true, todayCheckedIn: w.wallet.dailyClaimed === true }
    }
    const s = await fetchMonkeycodeCheckinStatus(credential, PRODUCTS[provider], deps)
    if (s === null || s === undefined) return null
    return { active: s.active !== false, todayCheckedIn: s.todayCheckedIn === true }
  } catch {
    return null
  }
}

/**
 * 执行一次签到，返回与其它渠道 claimAll 结果同形状：
 * `{ kind: 'claimed'|'already-claimed'|'failed', credit?, message? }`
 */
export async function claim(provider, credential, deps = {}) {
  if (!isLocalMkbzProvider(provider)) {
    return { kind: 'failed', message: '未知渠道' }
  }
  if (!hasSession(credential)) {
    return {
      kind: 'failed',
      message: '未配置会话（session_cookie）—— 签到只认网页登录态，请用浏览器登录补 cookie',
    }
  }
  try {
    const r = provider === 'baizhi'
      ? await claimBaizhiDailyCheckin(credential, BAIZHI, deps)
      : await claimMonkeycodeDailyCheckin(credential, PRODUCTS[provider], deps)
    return r ?? { kind: 'failed', message: '无返回' }
  } catch (error) {
    return { kind: 'failed', message: String(error?.message ?? error).slice(0, 80) }
  }
}

// ── 模型清单与开关 ───────────────────────────────────────────────────────────

/**
 * 取内置模型目录，返回 `[{ id, name }]`。
 *
 * ⚠️ MonkeyCode 网关 `GET /v1/models` 实测 405（没有远端目录），清单只有内置常量；
 * 百智云有远端目录但拉取要 API Key 且慢，面板这里同样先用内置表 ——
 * 开关状态本来就是本地存的，用内置表反而与「选择模型」页签一致。
 */
export function builtinModels(provider) {
  if (provider === 'baizhi') {
    return BAIZHI_FALLBACK_MODELS
      .map((m) => ({ id: String(m?.id ?? ''), name: String(m?.id ?? '') }))
      .filter((m) => m.id !== '')
  }
  return (MONKEYCODE_GATEWAY_MODELS ?? [])
    .map((m) => ({ id: String(m?.id ?? ''), name: String(m?.name ?? m?.id ?? '') }))
    .filter((m) => m.id !== '')
}

/**
 * 账号池 state.json 的位置。
 *
 * ⚠️ 由调用方（index.js）传入，本模块不自己猜：面板有 `PACK_BACKEND` 探测
 * （jet-hub / channel-pack 两套池目录），这里跟着走才能和「显示账号 / 删除账号」
 * 命中同一个池 —— 否则会出现开关写 A 池、适配器读 B 池的错位。
 */
function readPoolDoc(stateFile) {
  try {
    return JSON.parse(readFileSync(stateFile, 'utf8'))
  } catch {
    return null
  }
}

/** 读某渠道的停用模型表（与 Jet Hub 同一份 disabledModels，两边读写一致）。 */
export function disabledMapFor(provider, stateFile) {
  const doc = readPoolDoc(stateFile)
  const m = doc?.disabledModels?.[provider]
  return m && typeof m === 'object' ? m : {}
}

/**
 * 写回模型开关。直接改 state.json 的 `disabledModels[provider][modelId]`，
 * 与 Jet Hub 的 `model.setDisabled` 落的是同一个字段 —— 谁在跑都能读到最新值。
 *
 * ⚠️ 写盘要原子（tmp + rename）：这个文件同时被 Jet Hub 的适配器读。
 */
export function setModelDisabled(provider, modelId, disabled, stateFile) {
  const doc = readPoolDoc(stateFile)
  if (doc === null) return false
  doc.disabledModels = doc.disabledModels && typeof doc.disabledModels === 'object' ? doc.disabledModels : {}
  const map = doc.disabledModels[provider] && typeof doc.disabledModels[provider] === 'object'
    ? doc.disabledModels[provider]
    : {}
  if (disabled) map[modelId] = true
  else delete map[modelId]
  doc.disabledModels[provider] = map
  try {
    mkdirSync(dirname(stateFile), { recursive: true })
    const tmp = `${stateFile}.tmp-mkbz-${process.pid}`
    writeFileSync(tmp, JSON.stringify(doc), 'utf8')
    renameSync(tmp, stateFile)
    return true
  } catch {
    return false
  }
}

/** 模型清单 + 开关状态，形状对齐 index.js 的 fetchProviderModels 返回值。 */
export function listModels(provider, stateFile) {
  const disabled = disabledMapFor(provider, stateFile)
  return builtinModels(provider).map((m) => ({ id: m.id, name: m.name, enabled: disabled[m.id] !== true }))
}

/**
 * 删除登记表里的某个账号条目。
 *
 * ⚠️ 只删 `accounts[]` 里匹配 id 的那一条，**不动凭据**（`.credentials.yaml` 的
 * 键由凭据插件管，插件侧不应直接删用户凭据）。Jet Hub 在跑时它的 `account.delete`
 * 也会做同一件事，两边语义一致。
 */
export function deleteAccount(accountId, stateFile) {
  const doc = readPoolDoc(stateFile)
  if (doc === null || !Array.isArray(doc.accounts)) return false
  const id = String(accountId ?? '')
  const next = doc.accounts.filter((a) => String(a?.id ?? '') !== id)
  if (next.length === doc.accounts.length) return false
  doc.accounts = next
  try {
    mkdirSync(dirname(stateFile), { recursive: true })
    const tmp = `${stateFile}.tmp-del-${process.pid}`
    writeFileSync(tmp, JSON.stringify(doc), 'utf8')
    renameSync(tmp, stateFile)
    return true
  } catch {
    return false
  }
}

/**
 * 低分切换：把某渠道的账号按给定顺序写回登记表。
 *
 * ⚠️ 只改 `accounts[]` 里属于该 provider 的那些条目的相对位置，其它 provider
 * 的条目**原样保留**（这张表是全渠道共用的，重排整表会把别的渠道也搅乱）。
 * Jet Hub 适配器与本地采集都按这个相对顺序取槽位，所以改顺序就等于切换首位。
 */
export function reorderAccounts(provider, orderedIds, stateFile) {
  const doc = readPoolDoc(stateFile)
  if (doc === null || !Array.isArray(doc.accounts)) return false
  const rank = new Map(orderedIds.map((id, i) => [String(id), i]))
  const mine = doc.accounts
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => String(a?.provider ?? '') === String(provider))
  if (mine.length === 0) return false
  // 表内本渠道的槽位（升序），与排好序的账号一一对应填回
  const slots = mine.map(({ i }) => i).sort((x, y) => x - y)
  const sorted = [...mine].sort((x, y) => {
    const rx = rank.get(String(x.a?.id ?? ''))
    const ry = rank.get(String(y.a?.id ?? ''))
    if (rx === undefined && ry === undefined) return x.i - y.i
    if (rx === undefined) return 1
    if (ry === undefined) return -1
    return rx - ry
  })
  slots.forEach((slotIndex, k) => { doc.accounts[slotIndex] = sorted[k].a })
  try {
    mkdirSync(dirname(stateFile), { recursive: true })
    const tmp = `${stateFile}.tmp-reorder-${process.pid}`
    writeFileSync(tmp, JSON.stringify(doc), 'utf8')
    renameSync(tmp, stateFile)
    return true
  } catch {
    return false
  }
}
