/**
 * MonkeyCode / 百智云的**模型侧**本地接线。
 *
 * ## 为什么要有这个文件
 *
 * 面板的余额、签到、模型开关已由 lib/local-mkbz.mjs 直连上游，但「这两家的模型
 * 能不能在「选择模型」里被选中、点了能不能真跑」取决于有没有人往 `ctx.llm` 注册
 * `monkeycode` / `baizhi` 两个 provider 的适配器。原先只有
 * dsh-providers-hub（Jet Hub）注册，于是模型侧仍绑死在那个插件上。
 *
 * ## 让位规则（关键取舍）
 *
 * ⚠️ **Jet Hub 在位时本模块不注册**，判据是 `ctx.get('accountPool')` 在不在：
 *
 * | 情况 | 谁注册模型 | 为什么 |
 * |---|---|---|
 * | Jet Hub 在跑 | **Jet Hub** | 它的适配器接的是完整账号池（限流恢复、会话均衡、成长任务…），本地池只是够用的子集。让位 = 功能不降级 |
 * | Jet Hub 停用/卸载 | **本模块** | 没别人注册时这两家的模型会直接从「选择模型」消失，本地顶上 |
 *
 * 两边都注册也不行：`registerAdapterIdempotent` 撞重复 provider 时**跳过后来者**、
 * 保留先注册的 ⇒ 用哪套取决于插件 apply 顺序，等于把行为交给加载时序。所以显式
 * 让位，不靠顺序赌。
 *
 * ## 余额/签到不受影响
 *
 * 无论谁注册模型，面板的余额与签到都走本地直连（index.js 的 collectMkbz /
 * runLocalMkbzCheckin），不调 `/api/jet-hub` RPC。
 */



import { MONKEYCODE, BAIZHI } from '../vendor/mk-bz/credits-bundle.mjs'
import { createMkbzPool } from './local-mkbz-pool.mjs'
import { accountsFromCredentials, createOrderStore } from './local-mkbz.mjs'

/**
 * @param {object} ctx 已 inject 到 llm / logger 的 cordis context
 * @param {object} deps
 * @param {function} deps.readCredentials () => { [credentialRef]: 解析后的凭据对象 }
 * @param {string} deps.stateFile 账号登记表（~/.dsh/jet-hub/state.json）
 * @param {function} deps.log 诊断日志
 * @returns {() => void} 反注册（卸载时调用）
 */
export async function registerMkbzLlm(ctx, { readCredentials, stateFile, log, orderFile }) {
  const bundle = await import('../vendor/mk-bz/llm-bundle.mjs')
  const { registerMonkeycodeLlm, registerBaizhiLlm } = bundle

  /** 从登记表取该渠道启用的账号，解析凭据 → 适配器槽位。 */
  /**
   * 槽位来源 = **凭据**，不是账号池文件。
   *
   * ⚠️ 与 index.js 的 readMkbzPoolAccounts 同一判据：Jet Hub 在跑时它的池子
   * 是内存态，巡逻续期会把整份 state.json 写回磁盘、冲掉手工加的号（实测：
   * 15:10 写入 15:21 就没了）。凭据文件才是唯一权威 —— 只要有 `*_ACCOUNT_*`
   * 键且带 access_token，这个号就该参与轮换，不管池文件里有没有它。
   */
  /** 消耗顺序（渠道聚合的低分切换写这份文件；没记录时保持凭据键序）。 */
  const order = createOrderStore(orderFile)
  const slotsFor = (provider, shape) => async () => {
    const out = []
    // 账号来源 = 凭据（见 lib/local-mkbz.mjs 的 accountsFromCredentials 注释：
    // Jet Hub 的池文件会被巡逻续期覆盖，不能当权威）。
    // ⚠️ 必须再过一道 order.sort：切换写的是私有顺序文件，不是凭据键序，
    // 不排的话面板切了号、模型仍从旧首位开始烧。
    for (const a of order.sort(provider, accountsFromCredentials(readCredentials(), provider))) {
      if (a.enabled !== true) continue
      const credential = readCredentials()[a.credentialRef]
      if (credential === null || typeof credential !== 'object') continue
      // ⚠️ 坏凭据不该让整个 provider 不可用：跳过这一槽，其余账号照常轮换
      if (typeof credential.access_token !== 'string' || credential.access_token === '') continue
      out.push(shape === 'baizhi'
        ? { id: a.id, apiKey: credential.access_token }
        : { accountId: a.id, credential })
    }
    return out
  }

  /**
   * 图片内联。附件服务拿不到时抛明确错误，让适配器按「不支持图片」处理 ——
   * ⚠️ 绝不静默丢图：丢图会让用户以为模型看了图，实际根本没发。
   */
  const readImage = async (attachment) => {
    // 与 llm 同：优先属性，get 兜底
    const attachments = ctx?.attachments ?? (typeof ctx.get === 'function' ? ctx.get('attachments', false) : undefined)
    if (attachments?.readImage === undefined) {
      throw new Error('渠道聚合：附件服务不可用，无法把图片内联进请求')
    }
    const stored = await attachments.readImage(attachment)
    return { data: stored.data, mediaType: stored.ref.mediaType }
  }

  const pool = createMkbzPool({ readCredentials, stateFile, log })

  const adapters = [
    ['monkeycode', registerMonkeycodeLlm(ctx, {
      credentialRef: MONKEYCODE.defaultCredentialRef,
      slots: slotsFor('monkeycode', 'mc'),
      accountPool: pool,
      product: MONKEYCODE,
      readImage,
      warn: log,
    })],
    ['baizhi', registerBaizhiLlm(ctx, {
      credentialRef: BAIZHI.defaultCredentialRef,
      slots: slotsFor('baizhi', 'baizhi'),
      accountPool: pool,
      product: BAIZHI,
      readImage,
      warn: log,
    })],
  ]

  // 返回 undefined 表示撞 DUPLICATE 被 registerAdapterIdempotent 跳过（已有别人注册），
  // 那是预期行为，不是失败。
  log(`模型侧本地注册：${adapters.map(([n, a]) => `${n}=${a ? 'ok' : '已在位'}`).join(' ')}`)

  return () => {
    for (const [, a] of adapters) {
      try { a?.stop?.() } catch { /* 停机失败不影响卸载 */ }
    }
  }
}

/** Jet Hub 独有的服务：它在位时说明这两家的模型稍后会由它注册，本模块让位。 */
export function jetHubPoolPresent(ctx) {
  try {
    // officeaceAuth 只有 dsh-providers-hub 会 provide（channel-pack 没有这一家）
    // 同样两种取法都试：属性优先
    if (ctx?.officeaceAuth !== undefined && ctx?.officeaceAuth !== null) return true
    return Boolean(ctx.get?.('officeaceAuth', false))
  } catch {
    return false
  }
}

/** llm 里这两个 provider 是否已被某个适配器注册。 */
export function mkbzProvidersRegistered(llm) {
  try {
    const ids = new Set((llm?.listProviders?.() ?? []).map((p) => String(p?.id ?? '')))
    return { monkeycode: ids.has('monkeycode'), baizhi: ids.has('baizhi') }
  } catch {
    return { monkeycode: true, baizhi: true } // 探测失败按「已注册」处理，不抢注
  }
}

/**
 * 启动本地模型接线：只在「没人注册这两家」时才注册。
 *
 * ## 为什么要两阶段延迟
 *
 * 插件 apply 顺序不固定：本插件先跑完时，Jet Hub 的适配器还没注册到 llm，
 * 直接判「缺席」会**抢注** —— 之后 Jet Hub 撞 DUPLICATE 会跳过自己，
 * 这两家的模型就永久走本地池（少了限流恢复、会话均衡那些完整实现）。
 *
 * 所以先等一段（让别的插件有机会注册），检测；判缺失再等一段复测，
 * 两次都缺才动手。与 lib/self-contained.mjs 的探测同构。
 *
 * @returns {() => void} 取消（卸载时调用）
 */
export function startMkbzLlmBootstrap(deps) {
  const { ctx, log, firstDelayMs = 15_000, confirmDelayMs = 6_000 } = deps
  void deps
  let stopFn = null
  let t1 = null
  let t2 = null

  const attempt = async (stage) => {
    /**
     * ⚠️ 已 inject 的服务要**直接读属性**，`ctx.get('llm', false)` 在这里取不到。
     *
     * 本模块由 `ctx.inject(['llm'], (ictx) => …)` 的回调启动，回调触发时 llm
     * **一定已经就绪**；但 cordis 的注入是把服务挂成 ictx 的属性（与
     * lib/self-contained.mjs 里 pack/gateway 读 `ctx.llm` 同一机制），
     * 不是让 `get()` 再查一遍。原先只走 `ctx.get('llm', false)` ⇒ 恒拿
     * undefined，日志「llm 服务未就绪，放弃」，于是 **Jet Hub 卸载后
     * MonkeyCode / 百智云 的模型没人注册**（现场：18:22:13 那条日志）。
     * 两种取法都留：属性优先，get 兜底（老引擎/不同注入形态）。
     */
    const llm = ctx?.llm ?? (typeof ctx.get === 'function' ? ctx.get('llm', false) : undefined)
    if (llm === undefined || llm === null) {
      log(`模型侧本地接线（${stage}）：llm 服务取不到（属性与 get 都空），放弃`)
      return
    }
    const have = mkbzProvidersRegistered(llm)
    const missing = Object.entries(have).filter(([, v]) => v !== true).map(([k]) => k)
    if (missing.length === 0) {
      log(`模型侧本地接线（${stage}）：三家都已被注册，本模块不介入`)
      return
    }
    if (jetHubPoolPresent(ctx)) {
      log(`模型侧本地接线（${stage}）：Jet Hub 在位（officeaceAuth 存在），让位不注册`)
      return
    }
    if (stage === '首次') {
      log(`模型侧本地接线：${missing.join('/')} 未见注册，${confirmDelayMs / 1000}s 后复测`)
      t2 = setTimeout(() => { t2 = null; void attempt('复测') }, confirmDelayMs)
      t2.unref?.()
      return
    }
    log(`模型侧本地接线（复测仍缺 ${missing.join('/')}）：开始注册`)
    try {
      stopFn = await registerMkbzLlm(ctx, deps)
    } catch (error) {
      log(`模型侧本地注册失败：${String(error?.message ?? error).slice(0, 160)}`)
    }
  }

  t1 = setTimeout(() => { t1 = null; void attempt('首次') }, firstDelayMs)
  t1.unref?.()

  return () => {
    if (t1 !== null) clearTimeout(t1)
    if (t2 !== null) clearTimeout(t2)
    if (stopFn !== null) { try { stopFn() } catch { /* 卸载失败不影响 */ } }
  }
}
