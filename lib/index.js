// 积分过期提醒 + 渠道池登录状态 + 一键签到。
// 到期提醒：读出各渠道积分包的到期日，在输入框上方长条里提示最近要作废的那一笔。
// 签到：面板里一键触发 channel-pack 的 credits.claimAll（复用引擎现有签到实现）。
// 只读为主：唯一的外部写入是 meoo 的 access token 续期回写与用户主动点「签到」。
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import * as MKBZ from './local-mkbz.mjs'

export const name = 'local-credit-expiry'

const __dirname = dirname(fileURLToPath(import.meta.url))
const HOME = process.env.DSH_HOME || join(homedir(), '.dsh')
// 余额刷新：面板打开 20 秒一次、长条 30 秒一次。改快后签到/消费的积分能及时反映。
const PANEL_REFRESH_MS = 20 * 1000
const TICK_MS = 30 * 1000
/**
 * 采集分层（0.6.2）。
 *
 * 0.6.1 之前两个定时器都是「每 20/30 秒全量重采」：19 个账号按同域名 2.5 秒
 * 串行要 25 秒左右，等于几乎一直在打上游——耗电、发热，还容易被风控。
 * 现在按「谁真的需要新鲜数据」分层：
 *   - 状态条：10 分钟内复用快照，只推缓存，不碰上游
 *   - 面板：打开时快照 3 分钟内不重采；展开某个渠道就只采该渠道
 *   - 没展开渠道时每 30 分钟做一次全量轮转，兜住「其它渠道变了自己不知道」
 *   - 手动「刷新」永远全量
 */
const STRIP_TTL_MS = 10 * 60_000
const PANEL_OPEN_TTL_MS = 3 * 60_000
const FULL_ROTATE_MS = 30 * 60_000
/** 采集分组：provider → 采集组（同组共用一个采集函数）。 */
const COLLECT_GROUP = {
  meoo: 'meoo',
  lingxi: 'lingxi',
  scnet: 'lingxi',
  qwenwork: 'qwenwork',
  'qwenwork-intl': 'qwenwork',
  raccoon: 'channel-pack',
  loomy: 'channel-pack',
  qodercn: 'channel-pack',
  trae: 'channel-pack',
  codearts: 'channel-pack',
  buddy: 'channel-pack',
  lobsterai: 'channel-pack',
  minimax: 'channel-pack',
  // MonkeyCode 与百智云：插件自己直连上游，不经 /api/jet-hub（见 lib/local-mkbz.mjs）
  monkeycode: 'mkbz',
  baizhi: 'mkbz',
}
/** 每个采集组覆盖的 provider 名单（部分采集时据此保留其它组的旧数据）。 */
const GROUP_SOURCES = {
  meoo: ['meoo'],
  lingxi: ['lingxi', 'scnet'],
  qwenwork: ['qwenwork', 'qwenwork-intl'],
  'channel-pack': ['raccoon', 'loomy', 'qodercn', 'trae', 'codearts', 'buddy', 'lobsterai', 'minimax'],
  mkbz: ['monkeycode', 'baizhi'],
}
const PACK_PROVIDERS = GROUP_SOURCES['channel-pack']
const WARN_DAYS = 7
/** 积分页只列这么久内要过期的（超出不显示）。 */
const WINDOW_DAYS = 30
const BAD_DAYS = 3
const TIMEOUT_MS = 20_000
/**
 * 每组余额采集的并发上限。
 *
 * ⚠️ 必须放在**模块级**：原先它写在 `collectChannelPack` 内部，`collectMkbz`
 * 里也用了同一个名字 —— 函数作用域不通，运行时直接
 * `ReferenceError: MAX_PARALLEL_PROVIDERS is not defined`。
 * 现场表现是「MonkeyCode / 百智云 永远没有积分」，而报错被采集组吞成一行
 * 「采集组 mkbz 失败」，看不出是代码错（这条诊断是后来补的才暴露出来）。
 */
const MAX_PARALLEL_PROVIDERS = 8
/**
 * 渠道池后端自适应：本机可能跑老 channel-pack（端点 /api/channel-pack、账号池
 * ~/.dsh/channel-pack），也可能跑新一代 dsh-providers-hub（端点 /api/jet-hub、
 * 账号池 ~/.dsh/jet-hub）。面板的「显示账号」与「删除账号」必须命中同一个池，
 * 否则显示读一套、删除发另一套 → 点了删不掉（本机现场即如此）。用宿主
 * connection.fetchRoutes 探测当前在跑哪个后端，端点与账号池目录随之一起切换。
 */
let PACK_BACKEND = null
function detectPackBackend() {
  try {
    const conn = connectionService()
    const has = (p) => typeof conn?.fetchRoutes?.get?.(p)?.fetch === 'function'
    if (has('/api/channel-pack')) PACK_BACKEND = 'channel-pack'
    else if (has('/api/jet-hub')) PACK_BACKEND = 'jet-hub'
  } catch { /* connection 未就绪：沿用上一次判定，下次再探 */ }
  return PACK_BACKEND
}
const CHANNEL_PACK_DIR = () => join(HOME, (PACK_BACKEND || detectPackBackend() || 'channel-pack') === 'jet-hub' ? 'jet-hub' : 'channel-pack')

/** 插件全局引擎 ctx（apply 时保存，供 RPC 调用）。 */
let PLUGIN_CTX = null

/** 最近一次采集结果，供 strip 的定时 tick 复用。 */
let snapshot = { at: 0, fullAt: 0, grants: [], failed: [] }
let inflight = null
/** 在途采集的范围（null = 全量）；手动全量撞上部分采集时据此补一次全量。 */
let inflightScope = null
/** 面板当前标签页：'credit'（积分）或 'channel'（渠道）。 */
let activeTab = 'credit'
/** 渠道页当前展开的渠道（模型接入式的分组展开）。 */
let activeProvider = null
/** 展开块里选中的账号（删除/查看用），点账号行切换。 */
let activeAccount = null
/** 删除二次确认：10 秒内连点两次才真删。 */
let deleteArm = null
/** 面板内提示条（替代底部 toast：toast 会被面板弹框挡住）。 */
let panelNotice = { text: '', at: 0, tone: 'info' }
/** 面板里直接展示的登录二维码（data URL）；空串表示不显示。 */
let panelQr = { src: '', provider: '', at: 0 }
/**
 * 短信登录流程状态（目前只有讯飞 Loomy 支持）。
 * stage: '' 未开始 · 'phone' 等手机号 · 'code' 已发码等验证码
 */
let smsFlow = { provider: '', accountId: '', phone: '', stage: '', at: 0 }
/** 当前展开模型清单的渠道（null = 都不展开）。 */
let activeModels = null
/** 模型清单缓存：provider → [{id,name,enabled}]，展开时拉一次。 */
const modelsCache = new Map()
/** 自动签到开关的本地即时状态（null=以文件为准），点按后立刻反映到视图图标。 */
let autoCheckinOn = null
/** 每账号最近一次签到结果：accountId -> { label, at, day }。 */
const checkinByAccount = new Map()
/**
 * MonkeyCode / 百智云的账号登记表：`~/.dsh/jet-hub/state.json`。
 *
 * ⚠️ 这里是**只读一个静态文件**，不是调用 Jet Hub 插件的 RPC —— 这两家的账号
 * 历史上由它建号并登记在该文件的 `accounts[]` 里，而面板自己的
 * `channel-pack/state.json` 没有它们。要「不依赖那个插件」，只需继续读这张表
 * 拿到 accountId ↔ credentialRef 的对应关系，余额与签到全部本地直连。
 * 那个插件停用后文件仍在，账号照常显示与签到。
 */
const MKBZ_POOL_STATE = join(HOME, 'jet-hub', 'state.json')

/**
 * 从 credentialRef 反推 (provider, accountId)。
 *
 * 命名规则与 Jet Hub 建号时逐字一致（`baizhiSlotNamesOf` / monkeycode 的
 * `slotNamesOf`）：`<PREFIX>_ACCOUNT_<KEY尾8大写>` ⇒ id = `<provider>-<尾8小写>`。
 * 对不住这块规则，账号行就会显示成「未知渠道」或者干脆消失。
 */
/** 凭据键 → (provider, accountId)：实现见 lib/local-mkbz.mjs 的 identityOfRef。 */
const mkbzIdentityOfRef = MKBZ.identityOfRef

/**
 * 读这三家的账号 —— **以凭据为准，不读 Jet Hub 的账号池文件**。
 *
 * ## 为什么改成读凭据
 *
 * 原先读 `jet-hub/state.json`，实测踩坑：Jet Hub 在跑时它的账号池是**内存态**，
 * 巡逻续期（`refresh-journal` 里每几十秒一条 `trigger: patrol`）会把整份池子
 * 写回磁盘，于是**手工加进文件的账号 5 分钟内被冲掉**（15:10 写入，15:21 就没了）。
 * 那条路走不通。
 *
 * 而凭据文件（`.credentials.yaml`）是**唯一权威**：引擎的凭据插件维护它，
 * Jet Hub 只读不整份覆盖。所以「有哪些号」由凭据里的 `*_ACCOUNT_*` 键决定，
 * 账号池文件最多只用来补 nickname / enabled 这些展示属性。
 *
 * ⇒ 这也正是「不依赖 Jet Hub」的彻底实现：加号只需写凭据一条键，
 *    Jet Hub 在不在跑、下次巡逻写什么，都不影响面板与签到。
 */
function readMkbzPoolAccounts() {
  const creds = readCredentials()
  /** 池文件只作展示属性来源（昵称、启用状态），缺了也不影响账号存在。 */
  let poolMeta = {}
  try {
    const doc = JSON.parse(readFileSync(MKBZ_POOL_STATE, 'utf8'))
    for (const a of Array.isArray(doc.accounts) ? doc.accounts : []) {
      const ref = String(a?.credentialRef ?? '')
      if (ref !== '') poolMeta[ref] = a
    }
  } catch { /* 池文件读不到就用凭据里的昵称 */ }
  return MKBZ.LOCAL_MKBZ_PROVIDERS.flatMap((p) => MKBZ.accountsFromCredentials(creds, p, poolMeta))
}

/** credentialRef → accountId 的对应表，只含这三家。 */
function mkbzRefMap() {
  const map = {}
  for (const a of readMkbzPoolAccounts()) {
    const ref = String(a?.credentialRef ?? '')
    const id = String(a?.id ?? '')
    if (ref !== '' && id !== '') map[ref] = id
  }
  return map
}

/**
 * 凭据服务（`ctx.credentials`）：写凭据要用它自己的入口，不能直接改文件。
 *
 * ⚠️ 直接改 `.credentials.yaml` 会被**下一次别的渠道续期**覆盖回去
 * （凭据插件持有内存态，回写时整份重写）。所以 set/unset 一律走这个服务。
 */
function credentialsService() {
  try {
    const ctx = PLUGIN_CTX
    return typeof ctx?.get === 'function' ? (ctx.get('credentials', false) ?? null) : null
  } catch {
    return null
  }
}

/**
 * 从 accountId 反推 credentialRef（删除账号那条路径只有 id）。
 *
 * 账号 id 形如 `monkeycode-c3bcce65` / `baizhi-91e1f031`，
 * 凭据键则是 `<PREFIX>_ACCOUNT_<KEY尾8大写>` —— 两者只能通过**凭据键列表**对上
 * （尾 8 位与键名里的那段一致），不能靠字符串拼。
 */
function credentialRefOfAccount(accountId) {
  const id = String(accountId ?? '')
  if (id === '') return ''
  /**
   * ⚠️ **正向生成比对**，不要反向猜尾段。
   *
   * 反查原先取 id 最后一段（`id.slice(lastIndexOf('-')+1)`）去匹配键名里的尾 8 位，
   * 但 Key 尾 8 位撞车时 Jet Hub 会给 id 和键**都**追加消歧段：
   *   id = `baizhi-aabbccdd-deadbeef`，键 = `BAIZHI_ACCOUNT_AABBCCDD_DEADBEEF`
   * 于是取到的尾段是 `DEADBEEF`，而键名非贪婪匹配出的尾 8 位是 `AABBCCDD` ——
   * 对不上，**这类号点「删除选中」会静默删不掉**（凭据键找不到，unset 不执行）。
   *
   * 正确做法：用与账号行**同一个** `identityOfRef` 正向算出每个键的 id，再比 id。
   * 两边同源，命名规则将来变了也只有一处要改。
   */
  for (const key of Object.keys(readCredentials())) {
    if (MKBZ.identityOfRef(key)?.id === id) return key
  }
  return ''
}

/**
 * 从 accountId 反推 provider（删除账号那条路径只有 id）。
 *
 * 账号 id 形如 `monkeycode-c3bcce65` / `baizhi-d93e3ed6`，前缀即 provider；
 * 登记表读得到时优先用表里的 provider 字段，读不到再按前缀猜。
 */
function providerOfAccount(accountId) {
  const id = String(accountId ?? '')
  const hit = readMkbzPoolAccounts().find((a) => String(a?.id ?? '') === id)
  if (hit !== undefined) return String(hit.provider ?? '')
  for (const p of MKBZ.LOCAL_MKBZ_PROVIDERS) {
    if (id.startsWith(`${p}-`)) return p
  }
  return ''
}

/**
 * 每账号真实登录态：accountId -> { state: 'ok'|'expired'|'unknown', at }。
 *
 * 由采集时接口返回的 401/403 判定（state.json 的 enabled 只反映本地开关，
 * 上游单方面吊销 token 时它还是 true——表现就是「明明显示已接入却取不到分」）。
 */
const authByAccount = new Map()
function markAuth(accountId, state) {
  if (accountId === '') return
  authByAccount.set(accountId, { state, at: Date.now() })
}
/** 无限量渠道/账号：SCNet 全量不限量、qodercn 企业版不限量。渲染时显示「无限」。 */
const unlimitedAccounts = new Set()
const unlimitedProviders = new Set(['scnet'])
/** 需要显示无限但无账户级数据的账号（按 provider 标记，展开时套用）。 */
const unlimitedByProvider = new Set(['scnet'])
/** 已采集过账号明细的自动签到轮次（用 lastAt 标识，避免重复跑）。 */
let autoCheckinSeenAt = 0
/** 正在采集自动签到明细（防重入）。 */
let autoDetailInflight = false
/** 自动签到开启后重签一轮进行中（防连点重复跑）。 */
let rerunInflight = false
/** 「全部领取」进行中（防连点重复跑）。 */
let checkinAllInflight = false
/**
 * 等待用户选择「微信 / 浏览器」的渠道。
 *
 * ⚠️ 为什么要有这个状态：handler 的**返回值只能**是 insert / toast / copy / link
 * 四种效果（契约见 dsh-go-plugin 技能），塞 `options` 进去会被静默丢弃 ——
 * 现场表现就是「点添加账号只出一条提示、选择框根本没弹」。要弹选项只能放进
 * **视图树**，所以这里存一笔状态，刷新后由 buildData 渲染成可点的行。
 */
let mkbzChoice = { provider: '', at: 0 }
/**
 * 本地三家（MonkeyCode / 百智云）最近一次自动补跑的日期。
 *
 * 只在内存里记（进程重启后由看门狗再补一轮，签到本身幂等，重复调用安全）。
 */
let mkbzAutoDay = ''
function mkbzLocalDay() { return mkbzAutoDay }
function mkbzLocalDaySet(day) { mkbzAutoDay = day }
/** 面板当前 emit（登录轮询完成后即时刷新用）。 */
let panelEmit = null
let panelLocale = 'zh'
/** 进行中的登录流程（模型接入式两段：拿链接 → login.poll 轮询回填）。 */
let loginFlow = null

/** 登录流程提示文字。带 provider 参数时只返回该渠道的提示（其它渠道的不掺进来）。 */
function loginNoticeText(provider = null) {
  if (!loginFlow) return ''
  if (provider !== null && loginFlow.provider !== provider) return ''
  const who = PROVIDER_LABEL[loginFlow.provider] ?? loginFlow.provider
  if (!loginFlow.done) return `${who}：等待浏览器授权，完成即自动回填…`
  if (loginFlow.error) return `${who}：登录失败（${loginFlow.error}）`
  return `${who}：登录成功，账号已回填`
}

/**
 * 往面板内写一条提示。
 *
 * 底部 toast 会被面板自己的弹框盖住，所以操作结果统一显示在面板里。
 * @param {string} text 提示文字，空串表示清除
 * @param {'info'|'good'|'warn'|'bad'} tone 语气
 * @param {string|null} [provider] 归属渠道。给了就只在该渠道块下面显示，
 *   别的渠道块不显示这条（展开 A 渠道时不会看到 B 渠道的提示）。
 *   不给 = 全局提示（全部领取、自动签到开关这类跨渠道操作）。
 */
function note(text, tone = 'info', provider = null) {
  panelNotice = { text: String(text ?? ''), at: Date.now(), tone, provider: provider ?? null }
}

/**
 * 操作提示行。
 * 用 list 行而不是 callout —— callout 在文本为空时也会画一个空框，
 * 用户看到的就是列表底部那个只有图标的空蓝条。
 * @param {'global'|'channel'} scope
 *   global = 只放全局提示（全部领取、自动签到开关这类跨渠道操作），永远显示在顶部；
 *   channel = 只放归属该渠道的提示，显示在该渠道块下面。
 * @param {string|null} [provider] scope='channel' 时的归属渠道。
 */
function buildNotices(scope, provider = null) {
  const rows = []
  if (panelNotice.text !== '' && Date.now() - panelNotice.at < 60_000) {
    const owned = panelNotice.provider === null || panelNotice.provider === provider
    const want = scope === 'global' ? panelNotice.provider === null : owned
    if (want) rows.push({ title: panelNotice.text, icon: 'info', tone: panelNotice.tone })
  }
  if (scope === 'channel') {
    const loginNotice = loginNoticeText(provider)
    if (loginNotice !== '') rows.push({ title: loginNotice, icon: 'info' })
  }
  return rows
}

/**
 * 某个渠道自己那条操作提示（60 秒内有效），没有就返回 null。
 * 渠道没展开时用它做卡片行的短标记，避免提示「切走就看不见」。
 */
function pendingNotice(provider) {
  if (panelNotice.text === '' || Date.now() - panelNotice.at >= 60_000) return null
  if (panelNotice.provider !== provider) return null
  return panelNotice.text
}

function refreshPanel() {
  try { panelEmit?.(buildData(panelLocale)) } catch { /* 面板已关 */ }
}

/** 3 秒一次轮询 login.poll，10 分钟窗口（与模型接入一致）。 */
function startLoginPolling(provider, accountId) {
  const who = PROVIDER_LABEL[provider] ?? provider
  if (loginFlow?.timer) clearInterval(loginFlow.timer)
  loginFlow = { provider, accountId, startedAt: Date.now(), done: false, error: '' }
  const timer = setInterval(async () => {
    if (loginFlow?.accountId !== accountId) { clearInterval(timer); return }
    if (Date.now() - loginFlow.startedAt > 10 * 60_000) {
      loginFlow = { ...loginFlow, done: true, error: '超时', timer: null }
      clearInterval(timer)
      // 超时后再发一次 poll：pack 侧发现占位超龄且无凭证会删掉，不留空壳
      void callChannelPack('login.poll', { accountId, provider }, 8000).catch(() => {})
      refreshPanel()
      return
    }
    const r = await callChannelPack('login.poll', { accountId, provider }, 8000)
    const v = r?.ok === true ? r.value : null
    if (v?.done === true) {
      loginFlow = {
        ...loginFlow,
        done: true,
        error: v.success === false ? String(v.error ?? '未知原因').slice(0, 40) : '',
        timer: null,
      }
      clearInterval(timer)
      // 登录成功后：先自动续签 token，再延迟采余额
      // token 刷新需要时间，立刻采会 403 标记为 expired
      void (async () => {
        // 先尝试自动续签
        try {
          const r = await callChannelPack('account.refresh', { accountId: loginFlow.accountId }, 30_000)
          diag(`回填后自动续签 ${provider}/${loginFlow.accountId}: ${r?.ok === true ? '成功' : '失败'}`)
        } catch (error) {
          diag(`回填后自动续签 ${provider}/${loginFlow.accountId} 失败: ${String(error?.message ?? error).slice(0, 80)}`)
        }
        // 延迟 10 秒采余额（给 token 生效时间）
        setTimeout(() => {
          void (async () => {
            try {
              const r = await callChannelPack('credits.status', { provider }, 15_000)
              if (r?.ok === true) {
                diag(`回填后延迟采集 ${provider} 成功`)
              }
            } catch (error) {
              diag(`回填后延迟采集 ${provider} 失败: ${String(error?.message ?? error).slice(0, 80)}`)
            }
          })()
        }, 10000)
      })()
      await refreshAfterLogin(who)
    }
  }, 3000)
  timer.unref?.()
  loginFlow.timer = timer
}

/** 登录链接缓存（第二次点同步直跳）与在途任务标记。 */
const loginCache = {}
const loginPending = {}

/** 展开渠道时后台预取授权链接：点「登录新号」时已备好，可同步跳浏览器。 */
function warmLogin(provider) {
  if (loginPending[provider]) return loginPending[provider]
  if (loginCache[provider]) return Promise.resolve(loginCache[provider])
  const task = callChannelPack('account.create', { provider }, 15_000)
    .then(async (r) => {
      const url = r?.ok === true && typeof r.value?.loginUrl === 'string' ? r.value.loginUrl : ''
      const accountId = r?.ok === true && typeof r.value?.accountId === 'string' ? r.value.accountId : ''
      if (url !== '' && accountId !== '') {
        // 本机临时页先扒素材：二维码 data URL（面板里直接显示）+ https 跳转地址
        let jump = url
        let qr = ''
        if (isLocalLoginUrl(url)) {
          const probed = await probeLoginPage(url)
          jump = probed.jump
          qr = probed.qr
        }
        loginCache[provider] = { url, jump, qr, accountId, at: Date.now() }
        startLoginPolling(provider, accountId)
      }
      return loginCache[provider] ?? null
    })
    .catch((e) => { diag(`${provider} 登录预热异常：${String(e?.message ?? e).slice(0, 80)}`); return null })
    .finally(() => { delete loginPending[provider] })
  loginPending[provider] = task
  return task
}

/**
 * 这个登录链接是不是「本机临时服务器」。
 *
 * Loomy / Raccoon 的微信扫码是 channel-pack 在进程内起一个随机端口的
 * HTTP 服务，返回 `http://127.0.0.1:<port>/...`；登录结束或失败后服务就关了。
 * 这种地址**不能缓存也不能预取**——展开渠道时预取的链接，等用户真去点
 * 「添加账号」时服务器早没了，打开就是一片空白。
 */
function isLocalLoginUrl(url) {
  return /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/)/i.test(String(url ?? ''))
}

function cachedLogin(provider) {
  const hit = loginCache[provider]
  if (!hit) return null
  // 本机临时服务的登录页生命周期很短（登录成功/失败就关），缓存只留 90 秒；
  // 远程 OAuth 页可以留 10 分钟。
  const ttl = isLocalLoginUrl(hit.url) ? 90_000 : 10 * 60 * 1000
  if (Date.now() - hit.at > ttl) {
    delete loginCache[provider]
    return null
  }
  delete loginCache[provider]
  return hit
}

/**
 * 点「登录新号」——处理函数必须**同步**返回效果对象（App 不 await Promise）：
 *   · 有缓存链接（上次发起过）→ 同步返回 link，直接跳浏览器；
 *   · 否则同步返回 pending（按钮立刻进等待态），result 里发起 account.create，
 *     拿到链接后放进输入框 + 启动 login.poll 轮询回填。
 */
/** 外部渠道登录：预热拿链接缓存，点按钮同步返回 link 直跳浏览器。 */
function warmExternalLogin(provider) {
  if (loginPending[provider]) return loginPending[provider]
  if (loginCache[provider]) return Promise.resolve(loginCache[provider])
  const qwen = provider === 'qwenwork' || provider === 'qwenwork-intl'
  const task = (qwen
    ? callWebRoute(`/plugins/dsh-qwenwork-connect/login/start?site=${QWENWORK_SITE[provider] ?? 'cn'}`, 'POST', {}, 30_000)
      .then((r) => (r?.ok === true ? { url: String(r.value?.url ?? ''), key: QWENWORK_SITE[provider] ?? 'cn' } : null))
    : callWebRoute('/model-pool/login/start', 'POST', { provider }, 30_000)
      .then((r) => (r?.ok === true
        ? { url: String(r.value?.verificationUri ?? ''), key: String(r.value?.loginId ?? '') }
        : null)))
    .then((got) => {
      if (got && got.url !== '') {
        loginCache[provider] = { url: got.url, accountId: got.key, at: Date.now() }
        void pollExternalLogin(provider, got.key)
      }
      return loginCache[provider] ?? null
    })
    .catch((e) => { diag(`${provider} 登录预热异常：${String(e?.message ?? e).slice(0, 80)}`); return null })
    .finally(() => { delete loginPending[provider] })
  loginPending[provider] = task
  return task
}

/** 只能在网页端完成的渠道：直接给各自的登录页。 */
const DIRECT_LOGIN_URL = {
  scnet: 'https://www.scnet.cn',
}

/** 外部渠道「添加账号」：同步返回效果。有缓存 → link 直跳；没缓存 → 预热并提示再点。 */
function handleExternalLogin(provider) {
  const who = PROVIDER_LABEL[provider] ?? provider
  const hit = cachedLogin(provider)
  if (hit !== null) {
    note('浏览器里完成授权即自动回填', 'info', provider)
    refreshPanel()
    if (typeof hit.jump === 'string' && hit.jump !== '') return { link: hit.jump }
    // 本机临时登录页：走 Android intent 让系统浏览器打开（link 只收 https）
    if (isLocalLoginUrl(hit.url)) {
      const ok = openUrlByIntent(hit.url)
      note(ok ? `${who}：已在浏览器打开登录页` : `${who}：打开浏览器失败，稍后再点一次`, ok ? 'good' : 'warn', provider)
      refreshPanel()
      return {}
    }
    return openLoginUrl(hit.url)
  }
  // SCNet 要手机号+验证码，本机拿不到可回填的会话，只能开登录页。
  // 灵犀（WPS）在本机走 CDP 伪装浏览器（/Applications/Google Chrome.app → tools/lingxi-cdp-shim.mjs），
  // 它从 Via 浏览器的 CookieStore 只读取 wps_sid，所以和秒悟一样能自动回填。
  const direct = DIRECT_LOGIN_URL[provider]
  if (direct !== undefined) {
    note(`${who}：已打开登录页；手机端登录不会自动回填，回填请在模型接入页完成`, 'warn', provider)
    refreshPanel()
    return openLoginUrl(direct)
  }
  if (loginPending[provider]) {
    note('链接马上好，过两秒再点一次', 'info', provider)
    refreshPanel()
    return {}
  }
  void warmExternalLogin(provider).catch(() => {})
  note(`${who}：正在准备登录链接，两秒后再点一次直接跳`, 'info', provider)
  refreshPanel()
  return {}
}

/** 外部渠道登录轮询：完成后重采一次并提示。 */
async function pollExternalLogin(provider, key) {
  const who = PROVIDER_LABEL[provider] ?? provider
  const started = Date.now()
  while (Date.now() - started < 10 * 60 * 1000) {
    await new Promise((r) => setTimeout(r, 3000))
    try {
      if (provider === 'meoo' || provider === 'lingxi') {
        const r = await callWebRoute('/model-pool/login/poll', 'POST', { provider, loginId: key }, 15_000)
        if (r?.ok !== true) continue
        if (r.value?.done === true) {
          if (r.value?.error) { diag(`meoo 登录失败：${String(r.value.error).slice(0, 60)}`); return }
          await refreshAfterLogin(who)
          return
        }
      } else {
        const site = QWENWORK_SITE[provider] ?? 'cn'
        const r = await callWebRoute(`/plugins/dsh-qwenwork-connect/login/status?site=${site}`, 'GET', undefined, 15_000)
        if (r?.ok !== true) continue
        const phase = String(r.value?.phase ?? '')
        if (phase === 'error') { diag(`${who} 登录失败：${String(r.value?.error ?? '').slice(0, 60)}`); return }
        if (phase === 'done' || r.value?.account) {
          await refreshAfterLogin(who)
          return
        }
      }
    } catch { /* 继续轮询 */ }
  }
}

/**
 * 把登录地址交给用户。
 *
 * 框架的 link 效果只接受 https（schema 里 url 的正则是 `^https://`），
 * 而 Loomy / Raccoon 的微信扫码页是 channel-pack 在进程内起的
 * `http://127.0.0.1:<port>` 本地服务 —— 直接 link 会被丢掉，表现就是
 * 「点添加账号什么也没发生 / 链接加载不出来」。
 * 这种情况退回 insert：把地址放进输入框，点一下就能打开。
 *
 * @param {string} url 登录地址
 */
/**
 * 用 Android 系统 intent 打开一个地址。
 *
 * 为什么不能直接用 link 效果：框架 schema 把 link.url 限死成 `^https://`，
 * 而讯飞/商汤的登录页是 channel-pack 临时起的 `http://127.0.0.1:<随机端口>`，
 * 走 link 会被直接丢掉（表现就是「点了没反应」）。
 * 这里改成经 root 桥发 `am start -a android.intent.action.VIEW`，
 * 由系统拉起浏览器，http/https 都能开。
 *
 * @param {string} url 要打开的地址
 * @returns {boolean} 是否成功派发
 */
function openUrlByIntent(url) {
  const target = String(url ?? '').trim()
  if (!/^https?:\/\//i.test(target)) return false
  try {
    // 引号要转义，避免地址里的 " 破掉 shell
    const safe = target.replace(/"/g, '\\"')
    const script = `am start -a android.intent.action.VIEW -d "${safe}" >/dev/null 2>&1 && echo am-ok || echo am-fail`
    const r = spawnSync('bash', ['-c', `printf '%s\\n' ${JSON.stringify(script)} | bash ~/rootctl/root-run.sh`], {
      encoding: 'utf8',
      timeout: 12_000,
    })
    const out = `${r.stdout ?? ''}${r.stderr ?? ''}`
    const ok = out.includes('am-ok')
    diag(`intent 打开 ${target.slice(0, 60)} → ${ok ? 'ok' : 'fail'} ${ok ? '' : out.trim().slice(0, 80)}`)
    return ok
  } catch (error) {
    diag(`intent 打开失败：${String(error?.message ?? error).slice(0, 100)}`)
    return false
  }
}

/**
 * 微信打开链接：走系统 SEND intent 把地址分享进微信。
 *
 * 为什么不是 VIEW：微信没有「用某个 Activity 直接打开网页」的公开 intent，
 * `VIEW + 微信包名` 会被拒。可行的是把链接当**文本分享**给微信 —— 用户选
 * 「文件传输助手」发给自己，点开即在微信内置浏览器里登录，登录态就落在
 * 微信的 WebView（`app_xweb_data`）里，之后本插件能抓到。
 *
 * ⚠️ 这正是多开场景的价值：主微信 / 微信分身 / 外部浏览器各有独立 cookie 库，
 * 三个号可以同时存在，不会互相覆盖。
 */
function openUrlInWechat(url) {
  const target = String(url ?? '').trim()
  if (!/^https?:\/\//i.test(target)) return false
  try {
    const safe = target.replace(/"/g, '\\"')
    const script = 'am start -a android.intent.action.SEND -t text/plain '
      + `--es android.intent.extra.TEXT "${safe}" -p com.tencent.mm `
      + '>/dev/null 2>&1 && echo wx-ok || echo wx-fail'
    const r = spawnSync('bash', ['-c', `printf '%s\\n' ${JSON.stringify(script)} | bash ~/rootctl/root-run.sh`], {
      encoding: 'utf8',
      timeout: 12_000,
    })
    const out = `${r.stdout ?? ''}${r.stderr ?? ''}`
    const ok = out.includes('wx-ok')
    diag(`微信分享 ${target.slice(0, 60)} → ${ok ? 'ok' : 'fail'} ${ok ? '' : out.trim().slice(0, 80)}`)
    return ok
  } catch (error) {
    diag(`微信分享失败：${String(error?.message ?? error).slice(0, 100)}`)
    return false
  }
}

/**
 * 这两家的登录页地址（点「添加账号」跳这里）。
 *
 * ⚠️ 只是**打开登录页**，不提交任何凭据：登录本身由用户在微信/浏览器里完成，
 * 插件只负责之后把 cookie 抓回来（见 tools/mkbz-grab-cookie.mjs）。
 */
const MKBZ_LOGIN_URL = {
  monkeycode: 'https://monkeycode-ai.com/login',
  baizhi: 'https://ai-models.app.baizhi.cloud/',
}

/**
 * MonkeyCode / 百智云 的「添加账号」：让用户选在微信还是浏览器里登录。
 *
 * 两家都只认网页登录态的 cookie（API Key 打平台接口 401），所以这里不做
 * `account.create`（那套是 OAuth / 设备码流程，对这两家会回「未知渠道」）。
 */
function handleMkbzAddAccount(provider) {
  const url = MKBZ_LOGIN_URL[provider]
  if (url === undefined) {
    note('这个渠道不支持这样添加', 'warn', provider)
    refreshPanel()
    return {}
  }
  const label = PROVIDER_LABEL[provider] ?? provider
  // 记下待选渠道 → 面板重绘时渲染两行「用微信打开 / 用浏览器打开」。
  // ⚠️ 不要在这里返回 options：handler 只认 insert / toast / copy / link，
  // options 是**视图组件**，塞进返回值会被静默丢弃（实测点「添加账号」只出提示、
  // 选择框根本不弹）。所以走 mkbzChoice 状态 + 视图渲染。
  mkbzChoice = { provider, at: Date.now() }
  diag(`添加账号 ${label}：已挂出微信/浏览器两个入口`)
  note(`${label}：选在微信还是浏览器里登录`, 'info', provider)
  refreshPanel()
  /**
   * ⚠️ 必须带 `patch`：面板重绘靠 handler 返回的 patch，**不是**靠 refreshPanel()
   * （后者只 emit 数据，视图结构不变）。只返回 {} 的话那两行入口永远不出现 ——
   * 现场表现就是「点了添加账号，只出一条提示，选择框不弹」。
   * 视图里那两行是 `data.mkbzChoices` 绑定的 list，patch 才能把它换上去。
   */
  return { refresh: true, patch: buildData(panelLocale) }
}

/** 处理「微信 / 浏览器」选择结果。 */
function openMkbzLogin(provider, how) {
  const url = MKBZ_LOGIN_URL[provider]
  if (url === undefined) return {}
  const label = PROVIDER_LABEL[provider] ?? provider
  if (how === 'wechat' || how.includes('微信')) {
    const ok = openUrlInWechat(url)
    note(ok
      ? '已转发到微信：选「文件传输助手」发给自己，点链接登录'
      : '微信打开失败，改用浏览器试试', ok ? 'good' : 'warn', provider)
  } else {
    const ok = openUrlByIntent(url)
    note(ok ? `已在浏览器打开 ${label} 登录页` : '打开浏览器失败，稍后再试', ok ? 'good' : 'warn', provider)
  }
  refreshPanel()
  return {}
}

/** 把登录地址交给用户：https 用 App 的 link，其它（本机 http）走系统 intent。 */
function openLoginUrl(url) {
  const text = String(url ?? '')
  if (text === '') return {}
  if (text.startsWith('https://')) return { link: text }
  return {}
}

/**
 * 本机临时登录页里能直接用的素材。
 *
 * - Loomy 的扫码页把微信二维码内联成 `data:image/...` → 可以放进面板直接显示
 * - Raccoon 的扫码页是内联 SVG → 面板 image 组件只收 png/jpeg/webp/gif，
 *   转不了，只能拿页面里的 https 跳转地址
 *
 * @param {string} localUrl 本地登录页
 * @returns {Promise<{ qr: string, jump: string }>} qr 是 data URL，jump 是 https 地址
 */
/**
 * 从二维码 data URL 里解出它编码的文本。
 *
 * 讯飞页面把微信二维码内联成 PNG（data URL），图里编的就是
 * `https://open.weixin.qq.com/connect/qrcode/<uuid>` 这类 https 地址。
 * 解出来就能直接 link 跳转，不用让用户截图再扫。
 *
 * @param {string} dataUrl `data:image/png;base64,...`
 * @returns {Promise<string>} 解码出的文本；失败返回空串
 */
async function decodeQrDataUrl(dataUrl) {
  try {
    const m = /^data:image\/(?:png|jpeg|webp|gif);base64,(.+)$/s.exec(String(dataUrl ?? ''))
    if (m === null) return ''
    const buf = Buffer.from(m[1].replace(/\s/g, ''), 'base64')
    const { PNG } = await import('pngjs')
    const { default: jsQR } = await import('jsqr')
    const png = PNG.sync.read(buf)
    const hit = jsQR(new Uint8ClampedArray(png.data), png.width, png.height)
    return typeof hit?.data === 'string' ? hit.data : ''
  } catch {
    return ''
  }
}

async function probeLoginPage(localUrl) {
  try {
    const res = await fetch(localUrl, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return { qr: '', jump: '' }
    const html = await res.text()
    const qrMatch = /data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s]+/.exec(html)
    const qr = qrMatch === null ? '' : qrMatch[0]
    // 只认「能当登录页打开」的链接：微信授权页优先。
    // 不能像以前那样抓页面里第一个 https——那多半是静态资源
    // （阿里云验证码的 o.alicdn.com/...js），跳过去是一坨源码。
    let jump = ''
    const jumpMatch = /https:\/\/open\.weixin\.qq\.com\/connect\/(?:qrconnect|qrcode|l\/)[^\s"'<>]+/.exec(html)
    if (jumpMatch !== null) {
      jump = jumpMatch[0]
    } else if (qr !== '') {
      // 页面把二维码做成图片了：解图拿里面的 https 地址
      const decoded = await decodeQrDataUrl(qr)
      if (/^https:\/\//.test(decoded)) jump = decoded
    }
    return { qr, jump }
  } catch {
    return { qr: '', jump: '' }
  }
}

/** 从本地登录页 HTML 里抠出真正的 https 地址（微信二维码图）。 */
function extractHttpsFromQrPage(html) {
  const m = /https:\/\/open\.weixin\.qq\.com\/connect\/(?:qrcode|l\/)[A-Za-z0-9_\-./?=&%]+/.exec(String(html ?? ''))
  return m === null ? '' : m[0]
}

/**
 * 本机临时登录页 → 真正能跳转的 https 地址。
 *
 * channel-pack 的 Loomy / Raccoon 微信扫码页是 `http://127.0.0.1:<port>`，
 * 框架的 link 效果只收 https（schema 正则写死），所以不能直接给。
 * 但那个页面里内嵌的二维码图本身就是 https（open.weixin.qq.com），
 * 把它抠出来直接跳转，用户点一下就能扫。
 *
 * @param {string} localUrl 本地登录页地址
 * @returns {Promise<string>} https 地址；抠不到返回空串
 */
async function resolveJumpUrl(localUrl) {
  try {
    const res = await fetch(localUrl, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return ''
    const html = await res.text()
    return extractHttpsFromQrPage(html)
  } catch {
    return ''
  }
}

function handleLoginProvider(event) {
  const picked = event?.value?.provider ?? event?.value?.args?.provider ?? event?.value
  const provider = String(picked ?? '')
  diag(`登录点击 provider=${provider} 缓存=${loginCache[provider] ? '有' : '无'} 在途=${loginPending[provider] ? '是' : '否'}`)
  if (!LOGIN_OPTIONS.some(([id]) => id === provider)) {
    note('未知渠道', 'bad', provider)
    refreshPanel()
    return {}
  }
  const hit = cachedLogin(provider)
  if (hit !== null) {
    if (typeof hit.accountId === 'string' && hit.accountId !== '') startLoginPolling(provider, hit.accountId)
    note('浏览器里完成授权即自动回填', 'info', provider)
    refreshPanel()
    // 预取时已经解析好的 https 二维码地址：同步 link 直接跳浏览器。
    // （异步拿到的地址没法再发 link，所以解析必须放在预取阶段完成。）
    // 解出来的 https：直接跳浏览器
    if (typeof hit.jump === 'string' && hit.jump !== '') return { link: hit.jump }
    // 本机临时登录页（讯飞 /wechat/qr、商汤 /raccoon/login）：走 Android intent 打开
    if (isLocalLoginUrl(hit.url)) {
      const ok = openUrlByIntent(hit.url)
      note(ok ? '已在浏览器打开登录页' : '打开浏览器失败，稍后再点一次', ok ? 'good' : 'warn', provider)
      refreshPanel()
      return {}
    }
    return openLoginUrl(hit.url)
  }
  if (loginPending[provider]) {
    note('链接马上好，过两秒再点一次', 'info', provider)
    refreshPanel()
    return {}
  }
  // 没有缓存就先预热，不插链接进输入框；预热完再点一次直接跳浏览器
  void warmLogin(provider).then((hit) => {
    if (hit && typeof hit.qr === 'string' && hit.qr !== '') {
      panelQr = { src: hit.qr, provider, at: Date.now() }
      note(`${PROVIDER_LABEL[provider] ?? provider}：二维码已显示，长按识别或扫码`, 'info', provider)
      refreshPanel()
    }
  }).catch(() => {})
  note('正在准备登录链接，两秒后再点一次直接跳', 'info', provider)
  refreshPanel()
  return {}
}

const toMs = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 1e12 ? value : value > 1e9 ? value * 1000 : 0
  }
  if (typeof value !== 'string' || value === '') return 0
  if (/^\d+$/.test(value)) return toMs(Number(value))
  // 上游给的是东八区本地时间且不带后缀，按 +08:00 解析
  const withZone = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}+08:00`
  const parsed = Date.parse(withZone.replace(' ', 'T'))
  return Number.isFinite(parsed) ? parsed : 0
}

const dayKey = (ms) => {
  const d = new Date(ms + 8 * 3600 * 1000)
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

const fullDayKey = (ms) => {
  const d = new Date(ms + 8 * 3600 * 1000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

const daysLeft = (ms, now = Date.now()) => Math.ceil((ms - now) / 86_400_000)

/** 面板里的到期写法：超过一年才补上年份，一年内的保持 MM-DD。 */
const expiryLabel = (ms, now = Date.now()) => (daysLeft(ms, now) > 365 ? fullDayKey(ms) : dayKey(ms))

/** 读取 .credentials.yaml 里的凭据（值为单引号包住的 JSON，可能被 YAML 折行）。 */
function readCredentials() {
  const out = {}
  let text
  try {
    text = readFileSync(join(HOME, '.credentials.yaml'), 'utf8')
  } catch {
    return out
  }
  const re = /^ {2}([A-Z0-9_]+):\s*'((?:[^']|'')*)'\s*$/gm
  let m
  while ((m = re.exec(text)) !== null) {
    const raw = m[2].replace(/[ \t]*\n[ \t]*/g, ' ')
    try {
      out[m[1]] = JSON.parse(raw)
    } catch {
      // 单条解析失败不影响其它渠道
    }
  }
  return out
}

const pick = (creds, prefix) =>
  Object.entries(creds)
    .filter(([key]) => key.startsWith(prefix))
    .map(([, value]) => value)
    .filter((value) => value !== null && typeof value === 'object')

/**
 * ── 防风控层 ─────────────────────────────────────────────────────────────
 * 所有对上游的直连请求都过这里：同域名串行 + 最小间隔 + 随机抖动，
 * 收到 403/429 就把该域名冷却 10 分钟（期间请求直接短路，不碰上游）。
 * 目的：面板 20 秒一刷 × 21 个账号，不能让任何一家看到「机器人节奏」。
 */
const HOST_PACE = {
  /** 同域名两次请求的最小间隔（毫秒），实际再加 0~1500ms 抖动。 */
  minGapMs: 2_500,
  /** 403/429 后的冷却时长。 */
  cooldownMs: 10 * 60_000,
}
const hostState = new Map()
function hostOf(url) {
  try { return new URL(String(url)).host } catch { return String(url).slice(0, 40) }
}
async function throttleHost(host) {
  const st = hostState.get(host) ?? { nextAt: 0, cooldownUntil: 0, tail: Promise.resolve() }
  hostState.set(host, st)
  // 同域名请求排队串行：前一个没排完就挂在它后面
  const prev = st.tail
  let release
  st.tail = new Promise((r) => { release = r })
  await prev.catch(() => {})
  try {
    const now = Date.now()
    if (st.cooldownUntil > now) throw new Error(`host-cooldown:${host}`)
    const wait = Math.max(0, st.nextAt - now) + Math.floor(Math.random() * 1_500)
    if (wait > 0) await new Promise((r) => setTimeout(r, wait).unref?.())
    st.nextAt = Date.now() + HOST_PACE.minGapMs
  } finally {
    release()
  }
}
function markHostBlocked(host, status) {
  const st = hostState.get(host) ?? { nextAt: 0, cooldownUntil: 0, tail: Promise.resolve() }
  st.cooldownUntil = Date.now() + HOST_PACE.cooldownMs
  hostState.set(host, st)
  diag(`防风控：${host} 返回 ${status}，冷却 ${HOST_PACE.cooldownMs / 60_000} 分钟`)
}

async function request(url, init) {
  const host = hostOf(url)
  let response
  try {
    await throttleHost(host)
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch (error) {
    // 超时 / 网络错误：把原因抛给调用方，别静默变成「取不到」
    throw new Error(`${String(error?.name ?? 'fetch')}: ${String(error?.message ?? error).slice(0, 60)}`)
  }
  const text = await response.text().catch(() => '')
  let json
  try {
    json = JSON.parse(text)
  } catch {
    json = undefined
  }
  if (!response.ok) {
    diag(`HTTP ${response.status} ${url.slice(0, 60)}`)
    // 403/429 是风控信号：该域名立刻冷却，别继续拿同一批 token 撞墙
    if (response.status === 403 || response.status === 429) markHostBlocked(host, response.status)
  }
  return { ok: response.ok, status: response.status, json }
}

// ── meoo：activeGrants[].grantDetails[].{remainingAmount, expiresDate} ─────────
const MEOO_FILE = () => join(HOME, 'model-pool', 'meoo.json')

async function refreshMeooToken(credential) {
  if (typeof credential.refreshToken !== 'string' || credential.refreshToken === '') return undefined
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: 'meoo_app_tdWlRbpvAxN1EjmZ8XICxdTh',
    refresh_token: credential.refreshToken,
  }).toString()
  const { ok, json, status } = await request('https://meoo.com/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body,
  }).catch(() => ({ ok: false }))
  if (!ok || json === undefined || typeof json.access_token !== 'string') return undefined
  credential.accessToken = json.access_token
  if (typeof json.refresh_token === 'string') credential.refreshToken = json.refresh_token
  credential.expiresAtMs = Date.now() + (typeof json.expires_in === 'number' ? json.expires_in : 3600) * 1000
  return credential.accessToken
}

/**
 * 读网关 /model-pool/status 里已经采好的余额缓存。
 *
 * 模型接入的余额不是每次现算：它后台每 5 分钟刷全部账号、当前账号 30 秒刷一次，
 * 缓存在内存的 quotaByAccount 里，还做了「一个账号失败只影响它自己」的隔离。
 * 我们以前自己读 model-pool/*.json + 自己请求，那份文件根本不含缓存，
 * 所以数字忽大忽小、很不稳定。这里改为直接复用网关采好的结果。
 *
 * @returns {Promise<Map<string, {remaining:number, expiringSoon:number, nearestExpiryMs:number, err:string}>>}
 *   key 是 `${provider}:${accountId}`
 */
const GW_QUOTA_CACHE = { at: 0, data: new Map(), inflight: null }
async function readGatewayQuotas(force = false) {
  const now = Date.now()
  // 网关侧已经是 30 秒 ~ 5 分钟的缓存，我们这边 20 秒复用一次就够
  if (!force && now - GW_QUOTA_CACHE.at < 20_000) return GW_QUOTA_CACHE.data
  if (GW_QUOTA_CACHE.inflight !== null) return GW_QUOTA_CACHE.inflight
  GW_QUOTA_CACHE.inflight = (async () => {
    try {
      const r = await callWebRoute('/model-pool/status', 'GET', undefined, 15_000)
      const map = new Map()
      const plats = Array.isArray(r?.value?.platforms) ? r.value.platforms : []
      if (plats.length === 0 && r?.error?.code === 'not-ready') return GW_QUOTA_CACHE.data
      for (const plat of plats) {
        const provider = String(plat?.provider ?? '')
        if (provider === '' || provider === 'auto') continue
        const rows = Array.isArray(plat.quotaByAccount) ? plat.quotaByAccount : []
        for (const row of rows) {
          const id = String(row?.id ?? '')
          if (id === '') continue
          const remaining = Number(row?.remaining)
          const expiringSoon = Number(row?.expiringSoon)
          const nearest = Number(row?.nearestExpiryMs)
          const err = typeof row?.error === 'string' ? row.error : ''
          if (!Number.isFinite(remaining) && err === '') continue
          map.set(`${provider}:${id}`, {
            remaining: Number.isFinite(remaining) ? remaining : 0,
            expiringSoon: Number.isFinite(expiringSoon) ? expiringSoon : 0,
            nearestExpiryMs: Number.isFinite(nearest) && nearest > 0 ? nearest : 0,
            err,
          })
          diag(`  网关账号 ${provider}:${id} remaining=${Number.isFinite(remaining) ? remaining : 'NA'} err=${err.slice(0, 30)}`)
        }
      }
      // 拿到 0 个账号时不要缓存（网关可能刚启动还没刷新完），下次立即重试
      if (map.size > 0) {
        GW_QUOTA_CACHE.data = map
        GW_QUOTA_CACHE.at = Date.now()
      }
      diag(`网关余额缓存: ${map.size} 个账号`)
    } catch (error) {
      diag(`网关余额读取失败: ${String(error?.message ?? error).slice(0, 80)}`)
    } finally {
      GW_QUOTA_CACHE.inflight = null
    }
    return GW_QUOTA_CACHE.data
  })()
  return GW_QUOTA_CACHE.inflight
}

/**
 * 魔桥渠道（meoo/lingxi/scnet）的自动续签与账号切换。
 *
 * 这三家的账号和 token 存在 model-pool/<provider>.json，网关有自己的路由：
 *   POST /model-pool/account/reauth   { provider, id }   重新授权/续签
 *   POST /model-pool/account/select   { provider, id }   切到指定账号
 *
 * @param {string} provider 渠道
 * @param {Array<{id:string, amount:number, ok:boolean}>} rows 本轮采集结果
 */
const gwSelfHealAt = new Map()
async function selfHealGateway(provider, rows) {
  if (rows.length === 0) return
  const key = provider
  const last = gwSelfHealAt.get(key) ?? 0
  if (Date.now() - last < 5 * 60_000) return
  // 有账号采集失败 → 续签它
  const broken = rows.filter((r) => r.ok === false)
  for (const b of broken) {
    try {
      const r = await callWebRoute('/model-pool/account/reauth', 'POST', { provider, id: b.id }, 30_000)
      if (r?.error?.code === 'not-ready') { gwSelfHealAt.delete(key); return }
      diag(`自动续签 ${provider}/${b.id}: ${r?.ok === true ? '成功' : `失败 ${String(r?.error?.message ?? '').slice(0, 40)}`}`)
    } catch (error) {
      diag(`自动续签 ${provider}/${b.id} 异常: ${String(error?.message ?? error).slice(0, 50)}`)
    }
  }
  // 当前使用的账号没分、别的有分 → 切过去
  const good = rows.filter((r) => r.ok !== false && r.amount > 0)
  if (broken.length === 0 && good.length > 0) {
    const top = good.sort((a, b) => b.amount - a.amount)[0]
    const cur = rows[0]
    if (cur !== undefined && cur.ok !== false && cur.amount <= 0 && cur.id !== top.id) {
      try {
        const r = await callWebRoute('/model-pool/account/select', 'POST', { provider, id: top.id }, 15_000)
        diag(`积分不足切换 ${provider}: ${cur.id}(0分) → ${top.id} ${r?.ok === true ? '已切换' : '切换失败'}`)
      } catch (error) {
        diag(`积分不足切换 ${provider} 异常: ${String(error?.message ?? error).slice(0, 50)}`)
      }
    }
  }
  gwSelfHealAt.set(key, Date.now())
}

/**
 * meoo 成功的到期明细缓存：accountId → { grants, at }。
 * 直连偶尔 429 冷却时，到期数据不会变得那么快——复用上轮结果，
 * 积分页就不会「一会儿有一会儿没」。
 *
 * 关键：这份缓存必须**落盘**。429 冷却是按域名计的，重启引擎不会清掉
 * 上游的限流窗口；纯内存缓存一重启就空，被限流的那个账号就再也补不回来
 * （现场表现：状态条/积分页只剩另一个账号的 7198 分）。
 */
const MEOO_CACHE_FILE = () => join(HOME, 'channel-hub', 'meoo-grants.json')
const MEOO_GRANT_CACHE = new Map()
const MEOO_CACHE_TTL_MS = 24 * 3600_000
function loadMeooCache() {
  try {
    const doc = JSON.parse(readFileSync(MEOO_CACHE_FILE(), 'utf8'))
    for (const [id, hit] of Object.entries(doc?.accounts ?? {})) {
      const arr = Array.isArray(hit?.grants) ? hit.grants : []
      const at = Number(hit?.at)
      // 严格校验每一条：source/amount/accountId/expiresAt 缺一不进缓存。
      // 现场教训：测试写的假数据（没有 source）被当真缓存读进来，
      // 表现就是状态条渠道名 undefined、积分页多出假账号行、总额翻倍。
      const clean = arr.filter((g) =>
        g !== null && typeof g === 'object'
        && typeof g.source === 'string' && g.source !== ''
        && typeof g.accountId === 'string' && g.accountId === id
        && Number.isFinite(g.amount) && g.amount > 0
        && Number.isFinite(g.expiresAt) && g.expiresAt > 0)
      if (clean.length > 0 && Number.isFinite(at) && Date.now() - at < MEOO_CACHE_TTL_MS) {
        MEOO_GRANT_CACHE.set(id, { grants: clean, at })
      }
    }
  } catch { /* 首次没有缓存文件 */ }
}
function saveMeooCache() {
  try {
    const accounts = {}
    for (const [id, hit] of MEOO_GRANT_CACHE) accounts[id] = hit
    mkdirSync(dirname(MEOO_CACHE_FILE()), { recursive: true })
    writeFileSync(MEOO_CACHE_FILE(), JSON.stringify({ schema: 'dsh-channel-hub/meoo-grants/v1', accounts }), 'utf8')
  } catch (error) {
    diag(`meoo 缓存落盘失败: ${String(error?.message ?? error).slice(0, 60)}`)
  }
}
loadMeooCache()

async function collectMeoo() {
  // 登录态与自愈仍参考网关缓存；但积分页要显示「到期日」，
  // 网关 meoo 适配器不输出 nearestExpiryMs（只有 workbuddy/lingxi 有），
  // 用网关数据会让 meoo 在积分页 30 天窗口里消失——
  // 所以 meoo 优先直连接口（带真实到期日），网关缓存只作兜底。
  const gw = await readGatewayQuotas()
  const gwRows = []
  const gwGrants = []
  for (const entry of gw) {
    const [prov, id] = entry[0].split(':')
    if (prov !== 'meoo' || id === undefined) continue
    const q = entry[1]
    if (q.err !== '') { markAuth(`${prov}:${id}`, 'expired'); gwRows.push({ id, amount: 0, ok: false }); continue }
    if (q.remaining > 0) {
      gwGrants.push({ source: 'meoo', amount: q.remaining, expiresAt: q.nearestExpiryMs > 0 ? q.nearestExpiryMs : 0, accountId: `meoo:${id}` })
    }
    markAuth(`${prov}:${id}`, 'ok')
    gwRows.push({ id, amount: q.remaining, ok: true })
  }
  void selfHealGateway('meoo', gwRows)

  // 先走直连（带到期日）；直连失败/冷却才用网关缓存兜底
  const path = MEOO_FILE()
  let doc
  try {
    doc = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    // 文件还没写好：引擎刚启动时模型池可能还没落盘，交给外层重试
    return { grants: [], failed: true }
  }
  const accounts = Array.isArray(doc.accounts) ? doc.accounts : []
  if (accounts.length === 0) return { grants: [], failed: true }
  const grants = []
  /** 每个账号本轮采集结果，供自愈（续签/切换）使用。 */
  const meooRows = []
  let changed = false
  let attempts = 0
  let succeeded = 0
  /** 登录是否已死：401/403 或凭证被清空（续签也救不回）。区别于 429 限流。 */
  let authDead = false
  /** 本轮明确「登录失效」的账号 id（区别于限流失败），这些不能用缓存补。 */
  const deadIds = new Set()
  for (const entry of accounts) {
    const credential = entry?.credential
    if (credential === null || typeof credential !== 'object') continue
    attempts += 1
    const headers = { accept: 'application/json', 'x-meoo-client': 'cli', 'x-meoo-cli-version': '0.5.6' }
    let accountTotal = 0
    let token = typeof credential.accessToken === 'string' ? credential.accessToken : ''
    if (token === '' || (credential.expiresAtMs ?? 0) - 60_000 <= Date.now()) {
      const renewed = await refreshMeooToken(credential).catch(() => undefined)
      if (renewed !== undefined) {
        token = renewed
        changed = true
      }
    }
    // 续签后仍没有 token = 上游把凭证清空了，这是登录失效，不是限流。
    if (token === '') {
      authDead = true
      deadIds.add(String(entry.id ?? ''))
      markAuth(`meoo:${String(entry.id ?? '')}`, 'expired')
      meooRows.push({ id: String(entry.id ?? ''), amount: 0, ok: false })
      continue
    }
    const { ok, json, status } = await request('https://meoo.com/open/v1/cli-compat/account/points', {
      headers: { ...headers, authorization: `Bearer ${token}` },
    }).catch(() => ({ ok: false }))
    if (!ok || json?.data === undefined) {
      // 401/403：登录已死；429/其它：只是限流，区别对待（见末尾兜底）。
      if (status === 401 || status === 403) {
        authDead = true
        deadIds.add(String(entry.id ?? ''))
        markAuth(`meoo:${String(entry.id ?? '')}`, 'expired')
      }
      meooRows.push({ id: String(entry.id ?? ''), amount: 0, ok: false })
      continue
    }
    succeeded += 1
    for (const grant of Array.isArray(json.data.activeGrants) ? json.data.activeGrants : []) {
      for (const detail of Array.isArray(grant?.grantDetails) ? grant.grantDetails : []) {
        const amount = Number(detail?.remainingAmount) || 0
        const expiresAt = toMs(detail?.expiresDate)
        // 带上 accountId：面板按账号显示积分时用（`meoo:<id>` 与 readExternalChannels 的 accountId 对齐）
        if (amount > 0 && expiresAt > 0) grants.push({ source: 'meoo', amount, expiresAt, accountId: `meoo:${String(entry.id ?? '')}` })
        accountTotal += amount
      }
    }
    meooRows.push({ id: String(entry.id ?? ''), amount: accountTotal, ok: true })
  }
  if (changed) {
    try {
      const tmp = `${path}.tmp`
      writeFileSync(tmp, JSON.stringify(doc, null, 2), 'utf8')
      renameSync(tmp, path)
    } catch {
      // 回写失败不影响本次读数
    }
  }
  // 一个账号都没查到 → 采集失败（token 失效 / 接口异常），不放行当作「没有积分」
  void selfHealGateway('meoo', meooRows)
  // 本轮直连有成功：按账号更新缓存（整账号替换，避免旧笔残留导致金额虚高）
  if (grants.length > 0) {
    const byAcc = new Map()
    for (const g of grants) {
      const arr = byAcc.get(g.accountId) ?? []
      arr.push(g)
      byAcc.set(g.accountId, arr)
    }
    for (const [id, arr] of byAcc) MEOO_GRANT_CACHE.set(id, { grants: arr, at: Date.now() })
    // 本轮部分账号失败：用这些账号 24 小时内的缓存补齐，保证金额完整。
    // 但只补「限流失败」的号——401/403 的死号不能用缓存冒充，否则登录失效被遮住。
    const failedIds = meooRows
      .filter((r) => r.ok === false && !deadIds.has(String(r.id)))
      .map((r) => `meoo:${r.id}`)
    for (const id of failedIds) {
      const hit = MEOO_GRANT_CACHE.get(id)
      if (hit !== undefined && Date.now() - hit.at < MEOO_CACHE_TTL_MS) grants.push(...hit.grants)
    }
    saveMeooCache()
    return { grants, failed: false }
  }
  // 直连全军覆没：
  //  - 若是登录死了（401/403/凭证清空）→ 绝不拿缓存冒充余额，标 failed 让面板显示失效；
  //  - 若只是 429 限流 → 先用上轮带到期日的缓存，再用网关余额兜底。
  if (attempts > 0 && succeeded === 0) {
    if (authDead) {
      diag('meoo 登录已失效（401/403/凭证清空），不再用缓存冒充余额')
      return { grants: [], failed: true }
    }
    const cached = []
    for (const hit of MEOO_GRANT_CACHE.values()) {
      if (Date.now() - hit.at < MEOO_CACHE_TTL_MS) cached.push(...hit.grants)
    }
    if (cached.length > 0) return { grants: cached, failed: false }
    if (gwGrants.length > 0) return { grants: gwGrants, failed: false }
  }
  return { grants, failed: attempts > 0 && succeeded === 0 }
}

// ── lingxi（WPS 灵犀）：bonus_credits[].{balance, expire_time} ─────────────────
const LINGXI_FILE = () => join(HOME, 'model-pool', 'lingxi.json')
const LINGXI_BASES = ['https://lingxi.wps.cn', 'https://365.kdocs.cn/3rd/lingxi', 'https://lingxi.kdocs.cn']
const LINGXI_KSO = 'x-kso-app-name=win-lingxi-desktop; x-kso-app-version=1.3.31; x-kso-device-id=dsh-connect-model-gateway-lingxi-device'

/**
 * 灵犀 cookie 的实时来源：Via 浏览器（mark.via）的 WebView CookieStore。
 *
 * 网关握着 credential 快照，会话过期后只会把旧 cookie 反复写回 lingxi.json：
 * 文件里明明换过、采集仍旧 401（实测死循环，账号行永远没分）。所以采集时
 * 先试文件里的值，401 再按 uid 从浏览器当前会话取最新 wps_sid 重试。
 */
let lingxiLiveCache = { at: 0, cookies: new Map() }
function readLingxiLiveCookies() {
  if (Date.now() - lingxiLiveCache.at < 120_000) return lingxiLiveCache.cookies
  const cookies = new Map()
  try {
    const staging = '/tmp/dsh-lingxi-live.db'
    const script = [
      `rm -f ${staging}`,
      `cp /data/data/mark.via/app_webview/Default/Cookies ${staging} 2>/dev/null`,
      `chmod 666 ${staging} 2>/dev/null`,
      'echo ok',
    ].join('\n')
    const run = spawnSync('bash', ['-c', `printf '%s\\n' ${JSON.stringify(script)} | bash ~/rootctl/root-run.sh`], {
      encoding: 'utf8',
      timeout: 15_000,
    })
    if (run.status !== 0) {
      lingxiLiveCache = { at: Date.now(), cookies }
      return cookies
    }
    const py = [
      'import sqlite3,sys,json',
      "rows=sqlite3.connect(sys.argv[1]).execute(\"select host_key,name,value,last_access_utc from cookies where name in ('wps_sid','uid')\").fetchall()",
      "best=max([(int(a or 0),h,v) for h,n,v,a in rows if n=='wps_sid'],default=None)",
      'if best:',
      '    acc,host,val=best',
      "    uid=[v for h,n,v,a in rows if n=='uid' and h==host]",
      '    print(json.dumps({"uid":uid[0] if uid else "","sid":val}))',
    ].join('\n')
    const out = spawnSync('python3', ['-c', py, staging], { encoding: 'utf8', timeout: 15_000 })
    for (const line of String(out.stdout ?? '').split('\n')) {
      const text = line.trim()
      if (text === '' || !text.startsWith('{')) continue
      try {
        const item = JSON.parse(text)
        const uid = String(item.uid ?? '')
        if (uid !== '' && typeof item.sid === 'string' && item.sid !== '') {
          cookies.set(uid, `wps_sid=${item.sid}; uid=${uid}`)
        }
      } catch { /* 跳过坏行 */ }
    }
  } catch { /* 读不到就当没有 */ }
  lingxiLiveCache = { at: Date.now(), cookies }
  return cookies
}

/** 逐个 base 试余额接口；全失败返回 undefined。 */
async function fetchLingxiBalance(headers) {
  for (const base of LINGXI_BASES) {
    const got = await request(`${base}/api/public/v1/credits/balance`, { headers }).catch(() => null)
    if (got?.ok && got.json?.data !== undefined) return got.json
  }
  return undefined
}

async function collectLingxi() {
  // 优先用网关已采好的余额缓存
  const gw = await readGatewayQuotas()
  const gwGrants = []
  const gwRows = []
  for (const entry of gw) {
    const [prov, id] = entry[0].split(':')
    if (prov !== 'lingxi' || id === undefined) continue
    const q = entry[1]
    if (q.err !== '') { markAuth(`${prov}:${id}`, 'expired'); gwRows.push({ id, amount: 0, ok: false }); continue }
    if (q.remaining > 0) {
      gwGrants.push({ source: 'lingxi', amount: q.remaining, expiresAt: q.nearestExpiryMs > 0 ? q.nearestExpiryMs : 0, accountId: `lingxi:${id}` })
    }
    markAuth(`${prov}:${id}`, 'ok')
    gwRows.push({ id, amount: q.remaining, ok: true })
  }
  void selfHealGateway('lingxi', gwRows)
  // 网关数据带真实到期日才直接采用；否则继续走直连解析 bonus_credits 的到期时间
  if (gwGrants.length > 0 && gwGrants.some((g) => g.expiresAt > 0)) return { grants: gwGrants, failed: false }

  const path = LINGXI_FILE()
  let doc
  try {
    doc = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return { grants: [], failed: true }
  }
  const accounts = Array.isArray(doc.accounts) ? doc.accounts : []
  if (accounts.length === 0) return { grants: [], failed: true }
  const grants = []
  let attempts = 0
  let succeeded = 0
  /** 每账号采集结果，供自愈使用。 */
  const lingxiRows = []
  for (const entry of accounts) {
    const cookie = String(entry?.credential?.cookie ?? '')
    if (cookie === '') {
      // 账号没有凭据（reauth 失败时会被清掉）：也要记一笔失败行，
      // 否则账号行既没积分也没状态，显示成「已登录 + 空白」，看着像采集坏了。
      const id = String(entry?.id ?? '')
      if (id !== '') markAuth(`lingxi:${id}`, 'expired')
      lingxiRows.push({ id, amount: 0, ok: false })
      continue
    }
    attempts += 1
    const headers = {
      accept: 'application/json',
      cookie: `${cookie}; ${LINGXI_KSO}`,
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      referer: 'https://lingxi.wps.cn/',
    }
    const branch = /copilot_server_branch=([^;]+)/.exec(cookie)
    if (branch !== null) headers['x-cc-region'] = branch[1].trim()
    // 文件里的 cookie 失效时，按 uid 用浏览器当前会话重试一次；拿到结果就顺手写回池子
    let json = await fetchLingxiBalance(headers)
    if (json?.data === undefined) {
      const uid = /(?:^|;\s*)uid=(\d+)/.exec(cookie)?.[1] ?? String(entry?.label ?? '').replace(/\D/g, '')
      const liveCookie = uid === '' ? undefined : readLingxiLiveCookies().get(uid)
      if (liveCookie !== undefined && liveCookie !== cookie) {
        const liveHeaders = { ...headers, cookie: `${liveCookie}; ${LINGXI_KSO}` }
        const liveBranch = /copilot_server_branch=([^;]+)/.exec(liveCookie)
        if (liveBranch !== null) liveHeaders['x-cc-region'] = liveBranch[1].trim()
        json = await fetchLingxiBalance(liveHeaders)
        if (json?.data !== undefined) {
          entry.credential = { ...(entry.credential ?? {}), cookie: liveCookie }
          doc.__cookieRefreshed = true
          diag(`lingxi ${uid} 用浏览器当前会话续上（文件里的 cookie 已 401）`)
        }
      }
    }
    if (json?.data === undefined) { lingxiRows.push({ id: String(entry.id ?? ''), amount: 0, ok: false }); continue }
    succeeded += 1
    const data = json.data
    const accountId = `lingxi:${String(entry.id ?? '')}`
    // 与引擎 parseBalance 同口径：totel_balance 是总额，bonus_credits 逐笔带到期时间。
    // 一笔都用到期日生成一个 grant，随渠道汇总按到期日合并；无到期日的总额兜底放 15 天后。
    const batches = Array.isArray(data.bonus_credits) ? data.bonus_credits : []
    let covered = 0
    for (const batch of batches) {
      const amount = Number(batch?.balance) || 0
      const expiresAt = toMs(batch?.expire_time)
      if (amount > 0 && expiresAt > nowMs()) {
        grants.push({ source: 'lingxi', amount, expiresAt, accountId })
        covered += amount
      }
    }
    const total = Number(data.total_balance ?? data.balance) || 0
    lingxiRows.push({ id: String(entry.id ?? ''), amount: total, ok: true })
    if (total > covered) {
      // 剩余部分（购买包 / 合同包 / 无到期日的赠送）没有确切到期日，兜底一年后，
      // 这样会进「积分」页但在 WARN_DAYS 内不报警，也不会被 live 过滤掉。
      // 灵犀这个接口不带到期日：expiresAt=0 表示未知（面板显示「—」）
      grants.push({ source: 'lingxi', amount: total - covered, expiresAt: 0, accountId })
    }
  }
  if (doc.__cookieRefreshed === true) {
    try {
      const { __cookieRefreshed, ...rest } = doc
      writeFileSync(path, JSON.stringify(rest, null, 2))
      diag('lingxi.json 已写回浏览器最新 cookie')
    } catch { /* 写不进去也不影响本轮余额 */ }
  }
  void selfHealGateway('lingxi', lingxiRows)
  return { grants, failed: attempts > 0 && succeeded === 0 }
}

const nowMs = () => Date.now()

// ── 千问办公（qwenwork / qwenwork-intl）：两条凭据来源，按 provider 去重 ──
//   1) 插件设备码登录写的 ~/.dsh/qwenwork-desktop.json / qwenwork-global.json
//      （CLI 与面板「登录新号」都走这条，字段是平铺的 token / user.name）
//   2) .credentials.yaml 里的 llm-qwenwork/<site> 段（credentials 服务的 grant 记录）
// 只认 YAML 会漏掉 CLI 登录的两个站：模型能调，面板却显示未登录、余额 0（实测）。
const QWENWORK_SITES = [
  ['qwenwork', 'qwenwork/cn', 'https://gateway.qwenwork.cn', 'qwenwork-desktop.json'],
  ['qwenwork-intl', 'qwenwork/intl', 'https://gateway.qwenwork.ai', 'qwenwork-global.json'],
]
/**
 * 读千问办公凭据：provider / base / token / name / expiresAt。
 *
 * ⚠️ 账号名两条来源必须**同源共用**（这里返回的 name 同时喂 collectQwenwork 与
 * readExternalChannels 拼 accountId）；两边各取一处会让渠道卡有分、账号行空白。
 */
function readQwenworkCredentials() {
  const out = new Map()
  for (const [provider, marker, base, file] of QWENWORK_SITES) {
    try {
      const doc = JSON.parse(readFileSync(join(HOME, file), 'utf8'))
      const token = typeof doc?.token === 'string' ? doc.token : ''
      if (token === '') continue
      const name = String(doc?.user?.name ?? doc?.user?.username ?? '').trim()
      out.set(provider, { provider, marker, base, token, name, expiresAt: String(doc?.expiresAt ?? '') })
    } catch { /* 文件不存在或坏掉就跳过 */ }
  }
  try {
    const text = readFileSync(join(HOME, '.credentials.yaml'), 'utf8')
    for (const [provider, marker, base] of QWENWORK_SITES) {
      if (out.has(provider)) continue
      const at = text.indexOf(`llm-${marker}:`)
      if (at < 0) continue
      const seg = text.slice(at, at + 2000)
      const token = /^\s{6}token:\s*(\S+)/m.exec(seg)?.[1] ?? ''
      if (token === '') continue
      // ⚠️ 账号名必须与 readExternalChannels 用**同一个来源**（凭证段里的 user.name）。
      // 采集时若改用它处（如接口返回的 user.name），两边拼出的 accountId 会不一致
      // ⇒ 渠道卡有分、账号行却空白（实测：接口 name=2907 而凭证 name=2907amp）。
      const name = /^\s*name:\s*(.+)$/m.exec(seg)?.[1]?.trim().replace(/^["']|["']$/g, '') ?? ''
      out.set(provider, { provider, marker, base, token, name, expiresAt: /expiresAt:\s*(\S+)/.exec(seg)?.[1] ?? '' })
    }
  } catch { /* 没有就不显示 */ }
  return [...out.values()]
}
function readQwenworkTokens() {
  return readQwenworkCredentials().map((c) => ({ provider: c.provider, base: c.base, token: c.token, name: c.name }))
}
async function collectQwenwork() {
  const grants = []
  for (const site of readQwenworkTokens()) {
    const url = `${site.base}/api/v1/adapter/user/account-context?include=user,plan,quota,page,data_sharing`
    const { ok, json, status } = await request(url, {
      headers: { authorization: `Bearer ${site.token}`, accept: 'application/json' },
    }).catch(() => ({ ok: false }))
    if (!ok) continue
    const n = Number(json?.data?.quota?.remaining ?? json?.data?.quota?.remaining_credits ?? json?.data?.quota?.left)
    // 接口成功但余额为 0 的账号也记一笔（amount=0），让账号行显示「剩 0 分」而不是留空
    if (Number.isFinite(n) && n >= 0) {
      // 千问每站点单账号：账号行 id 是 `${provider}:${name}`。name 必须取
      // **凭证段里的 user.name**（与 readExternalChannels 同源）；接口返回的
      // user.name 可能与它不同（实测接口 2907 / 凭证 2907amp），用它拼 id
      // 会让账号行挂不上积分。凭证没有 name 时才退回接口值。
      const apiName = String(json?.data?.user?.name ?? '')
      const apiUser = String(json?.data?.user?.username ?? '')
      const name = site.name !== '' ? site.name : (apiName !== '' ? apiName : apiUser)
      // 千问配额接口不带到期日：expiresAt=0 表示未知
      grants.push({ source: site.provider, amount: n, expiresAt: 0, accountId: name === '' ? undefined : `${site.provider}:${name}` })
    }
  }
  return grants
}

// ── channel-pack 渠道统一采集 ─────────────────────────────────────────────────
// 账号行 id（buddy-xxx）与凭证键（BUDDY_ACCOUNT_xxx）通过 channel-pack/state.json
// 的 credentialRef 精确对应。余额接口都是各渠道私有协议，逐渠道实现；对每个凭证
// 键入参，产出带 accountId 的 grant，账号行据此显示剩余积分。
function readCredentialRefMap() {
  const map = {}
  try {
    const doc = JSON.parse(readFileSync(join(CHANNEL_PACK_DIR(), 'state.json'), 'utf8'))
    for (const account of Array.isArray(doc.accounts) ? doc.accounts : []) {
      const ref = String(account?.credentialRef ?? '')
      const id = String(account?.id ?? '')
      if (ref !== '' && id !== '') map[ref] = id
    }
  } catch { /* 没有就返回空 */ }
  return map
}

/**
 * 账号 token 的权威有效期：channel-pack/state.json 的 expiresAt。
 *
 * 余额接口 403 **不代表登录失效**——商汤的积分接口有独立风控，
 * 现场就是「模型正在用这个账号跑，界面却显示登录失效」。
 * 登录态只认 token 有效期；过期了才算真失效。
 */
function readPackExpiryMap() {
  const map = new Map()
  try {
    const doc = JSON.parse(readFileSync(join(CHANNEL_PACK_DIR(), 'state.json'), 'utf8'))
    for (const account of Array.isArray(doc.accounts) ? doc.accounts : []) {
      const id = String(account?.id ?? '')
      const exp = Number(account?.expiresAt)
      /**
       * ⚠️ **只在真有有效期时才放进表里**（`exp > 0`）。
       *
       * 原先无论有没有都 `set(id, 0)`，而调用方是
       * `expiryMs !== undefined ? (expiryMs > Date.now() ? '' : 'expired') : …`
       * —— `0` 是 defined 且 `0 > now` 为假，于是**所有没写 expiresAt 的账号
       * 一律被判「登录失效」**。现场就是本项目自己那六条：MonkeyCode / 百智云
       * 的凭据是 cookie / 静态 key，本来就没有过期时刻，state.json 里
       * `expiresAt: null` ⇒ 面板显示「3/3 · 3 个登录失效」，而实际上刚签到成功。
       *
       * 正确的权威判据是采集时的 401/403（`authByAccount`）。「不知道有效期」
       * 必须表达成「不在表里」，不能表达成「0」。
       */
      if (id !== '' && Number.isFinite(exp) && exp > 0) map.set(id, exp)
    }
  } catch { /* 读不到返回空 Map */ }
  return map
}

/** 华为云 AK/SK 签名 GET（CodeArts 余额接口必须签）。直接复用引擎的签名器，避免算法漂移。 */
let _huaweiSigner = null
async function huaweiSignedGet(url, credential) {
  try {
    if (_huaweiSigner === null || typeof _huaweiSigner.signedGet !== 'function') {
      // 优先用本插件 vendor 里的固化副本；独立插件不在了也能签
      const signerPath = join(__dirname, '..', 'vendor', 'gateway', 'lib', 'core', 'huawei-signer.js')
      _huaweiSigner = await import(signerPath)
    }
    const engineCred = {
      accessKeyId: credential.access_key_id,
      secretAccessKey: credential.secret_access_key,
      securityToken: credential.security_token ?? '',
    }
    await throttleHost(hostOf(url))
    const result = await _huaweiSigner.signedGet(
      url, engineCred, undefined, AbortSignal.timeout(TIMEOUT_MS),
    )
    if (result.status === 403 || result.status === 429) markHostBlocked(hostOf(url), result.status)
    let json
    try { json = JSON.parse(result.text) } catch { /* 非 JSON */ }
    diag(`CodeArts 签名请求 ok=${result.ok} status=${result.status} metrics=${json?.metrics?.length ?? 'NA'} text=${String(result.text ?? '').slice(0, 60)}`)
    return { ok: result.ok, status: result.status, json }
  } catch (error) {
    // 别再吞错误：把真实原因写进日志，否则只能看到「无余额字段」猜不出根因
    diag(`CodeArts 签名异常: ${String(error?.message ?? error).slice(0, 120)}`)
    _huaweiSigner = null
    return { ok: false, status: 0, json: undefined }
  }
}

/** 单个凭证 → 余额数值；返回 null 表示取不到。 */
async function fetchChannelCredit(provider, credential) {
  const token = String(credential?.access_token ?? credential?.security_oauth_token ?? '')
  if (provider === 'raccoon') {
    const { ok, json, status } = await request('https://xiaohuanxiong.com/api/web/points/v1/balance', {
      headers: { accept: 'application/json', 'content-type': 'application/json', authorization: `Bearer ${token}`, 'x-org-code': '', 'x-raccoon-language': 'zh', 'x-client-platform': 'web' },
    }).catch(() => ({ ok: false }))
    if (!ok) return { amount: null, expiresAt: 0, status: status || 0 }
    const n = Number(json?.data?.available_points ?? json?.data?.total)
    return Number.isFinite(n) && n >= 0 ? { amount: n, expiresAt: 0 } : null
  }
  if (provider === 'loomy') {
    const { ok, json, status } = await request('https://loomyad.xunfei.cn/api/v1/points/records?pageNo=1&pageSize=1&recordType=all', {
      headers: { accept: 'application/json', token },
    }).catch(() => ({ ok: false }))
    if (!ok || json?.code !== '000000') return null
    const d = json?.data ?? {}
    const n = Number(d.availableBalance ?? (Number(d.balance) + Number(d.dailyBalance ?? 0)))
    return Number.isFinite(n) && n >= 0 ? { amount: n, expiresAt: 0 } : null
  }
  if (provider === 'qodercn') {
    const { ok, json, status } = await request('https://openapi.qoder.com.cn/sash/api/v2/me/usage', {
      headers: { accept: 'application/json', authorization: `Bearer ${token}`, 'cosy-clienttype': '10', 'user-agent': 'Qoder' },
    }).catch(() => ({ ok: false }))
    if (!ok || json?.displayMode === 'enterprise') return ok ? 'unlimited' : null
    const u = json?.qoderUsage ?? {}
    const pos = (x) => Math.max(0, Number(x?.remaining) || 0)
    const n = pos(u.userQuota) + pos(u.addOnQuota) + (Array.isArray(u.dedicatedResourcePackages) ? u.dedicatedResourcePackages.reduce((s, p) => s + pos(p), 0) : 0)
    // 0 也要返回：面板显示「剩 0 分」，而不是当成取不到
    // Qoder 的 usage 自带真实到期时刻（qoderUsage.expiresAt）
    const exp = Number(u.expiresAt) || 0
    return { amount: n, expiresAt: exp > 0 ? exp : 0 }
  }
  if (provider === 'trae') {
    const { ok, json, status } = await request('https://api.trae.cn/trae/api/v2/pay/ide_user_ent_usage', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Cloud-IDE-JWT ${token}` },
      body: '{}',
    }).catch(() => ({ ok: false }))
    if (!ok) return { amount: null, expiresAt: 0, status: status || 0 }
    const n = Number(json?.total_balance ?? json?.balance_summary?.[0]?.total_balance)
    return Number.isFinite(n) && n >= 0 ? { amount: n, expiresAt: 0 } : null
  }
  if (provider === 'codearts') {
    const r = await huaweiSignedGet('https://snap-access.cn-north-4.myhuaweicloud.com/snap-manager/v1/statistics/plugin', credential).catch(() => ({ ok: false }))
    if (!r.ok) {
      /**
       * ⚠️ 华为云用 **HTTP 400** 表达「security token 过期」，不是 401/403。
       *
       * 采集侧的续签判据是 `status === 401 || status === 403`，400 落在判据外
       * ⇒ **永远不触发续签**，三个 CodeArts 号卡在过期态反复报
       * 「接口无余额字段」（实测 17:48 每轮都这样，而 14:05→15:10 之间引擎
       * 明明续成功过三个 AK，说明续签本身是通的）。
       * 这里把「过期」归一成 401，让既有的续签链路照常接手。
       */
      const expired = /token.*expired|expired.*token|security token has expired|invalid[_ ]?token|token is expired/i
        .test(String(r.json?.error_msg ?? r.text ?? ''))
      if (expired) {
        diag(`CodeArts security_token 已过期（HTTP ${r.status}），归一为 401 以触发续签`)
        return { amount: null, expiresAt: 0, status: 401 }
      }
      return { amount: null, expiresAt: 0, status: r.status ?? 0 }
    }
    const metrics = Array.isArray(r.json?.metrics) ? r.json.metrics : []
    // 优先按名字取；取不到就退而求其次找第一个带 package_credit_remain 的项
    // （上游改字段名时不至于整块余额直接消失）
    let n = Number(metrics.find((x) => x?.name === 'usageTotalPackageCredit')?.package_credit_remain)
    if (!Number.isFinite(n)) {
      const anyHit = metrics.find((x) => x?.package_credit_remain !== undefined)
      n = Number(anyHit?.package_credit_remain)
    }
    if (!Number.isFinite(n)) {
      diag(`CodeArts 余额字段缺失，metrics=${JSON.stringify(metrics.map((x) => x?.name)).slice(0, 120)}`)
      return { amount: null, expiresAt: 0, status: 200 }
    }
    return { amount: n, expiresAt: 0 }
  }
  if (provider === 'minimax') {
    // page_size=1000 服务端返回 400 internal error，实测 ≤100 正常
    const { ok, json, status } = await request('https://agent.minimax.cn/minimax-cloud/api/v1/credit/details?page_size=100', {
      headers: { accept: 'application/json', authorization: `Bearer ${token}` },
    }).catch(() => ({ ok: false }))
    if (!ok || (json?.base_resp?.status_code !== undefined && json.base_resp.status_code !== 0)) return null
    // 实测响应是 {details,total_count,base_resp}，details 在**顶层**；
    // 早先只读 json.data.details，取不到就累加成 0，面板一直显示「剩 0 分」。
    // 两种形状都兼容（channel-pack 侧是 unwrap 过的信封）。
    const list = Array.isArray(json?.details) ? json.details
      : Array.isArray(json?.data?.details) ? json.data.details
        : []
    let total = 0
    for (const item of list) {
      total += Number(item?.remaining_amount) || 0
    }
    // 0 也返回（不是 null），让面板显示「剩 0 分」
    // 到期日取最早的一条 expire_at_ms（真实值，不做兜底）
    let soonest = 0
    for (const item of list) {
      const exp = Number(item?.expire_at_ms) || 0
      if (exp > 0 && (soonest === 0 || exp < soonest)) soonest = exp
    }
    return { amount: Math.round(total * 100) / 100, expiresAt: soonest }
  }
  if (provider === 'lobsterai') {
    const { ok, json, status } = await request('https://lobsterai-server.youdao.com/api/user/profile-summary', {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json', 'User-Agent': 'LobsterAI/0.1.0' },
    }).catch(() => ({ ok: false }))
    if (!ok) return { amount: null, expiresAt: 0, status: status || 0 }
    let total = 0
    for (const item of Array.isArray(json?.data?.creditItems) ? json.data.creditItems : []) {
      total += Number(item?.creditsRemaining) || 0
    }
    return Number.isFinite(total) ? { amount: total, expiresAt: 0 } : null
  }
  if (provider === 'buddy' || provider === 'workbuddy') {
    const headers = { authorization: `Bearer ${token}`, accept: 'application/json', 'content-type': 'application/json', 'x-product': 'SaaS', 'x-product-code': 'codebuddy' }
    if (credential?.domain) headers['x-domain'] = credential.domain
    if (credential?.user_id) headers['x-user-id'] = credential.user_id
    const { ok, json, status } = await request('https://copilot.tencent.com/v2/billing/meter/get-user-resource', {
      method: 'POST', headers, body: '{}',
    }).catch(() => ({ ok: false }))
    if (!ok) return { amount: null, expiresAt: 0, status: status || 0 }
    const accounts = json?.data?.Response?.Data?.Accounts ?? json?.data?.accounts ?? []
    let total = 0
    for (const a of Array.isArray(accounts) ? accounts : []) {
      const n = Number(a?.CapacityRemain ?? a?.CycleCapacityRemain ?? a?.capacityRemain) || 0
      if (n > 0) total += n
    }
    return total > 0 ? { amount: total, expiresAt: 0 } : null
  }
  return null
}

async function collectChannelPack(onlyProviders = null) {
  const creds = readCredentials()
  const refMap = readCredentialRefMap()
  const grants = []
  const providers = PACK_PROVIDERS.filter((p) => onlyProviders === null || onlyProviders.has(p))
  /** 按 provider 分组：组内串行（同渠道账号顺序请求），组间并行。 */
  const byProvider = new Map(providers.map((p) => [p, []]))
  /** 采集时发现 401/403/超时的账号：稍后统一自动续签。 */
  const needsRefresh = []
  /** 每个账号的余额：用于「积分不足自动切到有分的账号」。 */
  const balances = []
  for (const provider of providers) {
    const prefix = `${provider.toUpperCase()}_ACCOUNT_`
    const jobs = byProvider.get(provider)
    for (const [key, credential] of Object.entries(creds)) {
      if (!key.startsWith(prefix) || credential === null || typeof credential !== 'object') continue
      const accountId = refMap[key]
      if (accountId === undefined) continue // 凭证没对应到账号行就跳过，避免余额挂不上
      jobs.push(async () => {
        let value
        try {
          value = await fetchChannelCredit(provider, credential)
        } catch (error) {
          const msg = String(error?.message ?? error)
          // 防风控冷却中：静默跳过本轮，不打上游、不记失败、不触发续签
          if (msg.startsWith('host-cooldown')) { diag(`余额 ${provider}/${accountId}: 域名冷却中，跳过`); return }
          diag(`余额 ${provider}/${accountId} 异常: ${msg.slice(0, 80)}`)
          // 401/403/超时 → 记下来，稍后自动续签
          if (/401|403|timeout|abort/i.test(msg)) needsRefresh.push({ provider, accountId })
          return
        }
        // 接口明确拒绝也要续签
        if (value !== null && typeof value === 'object' && (value.status === 401 || value.status === 403)) {
          needsRefresh.push({ provider, accountId })
          // 403 是余额接口自己的风控，不等于登录失效（商汤就是模型能用但积分 403）。
          // 登录态只由 token 有效期判定，见 authFromExpiry。
        }
        if (value !== null && typeof value === 'object' && value.amount === null) {
          diag(`余额 ${provider}/${accountId}: 接口无余额字段`)
          return
        }
        // channel-pack 账号行的 accountId 是裸 id（buddy-xxx），必须与它一致才能挂上
        if (value === 'unlimited') { unlimitedAccounts.add(accountId); return }
        if (value === null) { diag(`余额 ${provider}/${accountId}: 取不到（接口失败或字段缺失）`); return }
        if (value === undefined) { diag(`余额 ${provider}/${accountId}: 返回 undefined`); return }
        // 值为 0 也记一条（amount=0），让面板显示「剩 0 分」而不是留空。
        // expiresAt 用接口给的**真实**到期时刻；拿不到就是 0（面板显示「—」），
        // 不再拿「一年后」兜底——那是假数据。
        markAuth(accountId, 'ok')
        diag(`余额OK ${provider}/${accountId} = ${value.amount}`)
        grants.push({ source: provider, amount: value.amount, expiresAt: value.expiresAt ?? 0, accountId })
        balances.push({ provider, accountId, amount: value.amount })
      })
    }
  }
  // 分组并发（0.6.2）：以前是全局 4 个一批，19 个账号混在一起排队，
  // 一轮要 20 多秒。现在每个 provider 一个 worker，组内串行、组间并行——
  // 同一域名的 2.5 秒最小间隔仍由 throttleHost 保证，不会打乱防风控节奏，
  // 但不同渠道之间不用互相等了。实测总时长从 ~25 秒降到 ~10 秒。
  // （并发上限 MAX_PARALLEL_PROVIDERS 在模块级定义，见那里的注释）
  const groups = [...byProvider.values()].filter((tasks) => tasks.length > 0)
  let cursor = 0
  const worker = async () => {
    while (cursor < groups.length) {
      const tasks = groups[cursor++]
      for (const task of tasks) await task()
    }
  }
  await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL_PROVIDERS, groups.length) }, worker))
  // 采集完了：把三类自愈动作跑掉（不阻塞本轮结果，下一轮采集就能看到效果）
  // 防空壳要读整个账号池，只在全量采集时扫，部分采集时跳过省一次磁盘读。
  if (onlyProviders === null) void sweepOrphanAccounts()
  void autoRefreshAccounts(needsRefresh)
  void autoSwitchLowBalance(balances)
  return grants
}

/**
 * MonkeyCode（国内/国际）与百智云的本地采集：插件直连上游钱包接口，
 * 不发 `/api/jet-hub` RPC —— 这两家的余额与签到从此不依赖那个插件。
 *
 * 形状与 collectChannelPack 保持一致：每笔余额带 accountId，
 * 既汇总到渠道行，也显示到账号行；401/403 记下来交给 autoRefreshAccounts。
 *
 * ⚠️ 缺 `session_cookie` 的账号（只填了 API Key）不打上游：两家的钱包与签到
 * 接口只认网页登录态，硬打必是 401，白烧一次请求还容易被风控。
 * 这类账号记 `noSession`，面板显示「未登录」而不是「失效」。
 */
async function collectMkbz(onlyProviders = null) {
  const creds = readCredentials()
  /** accountId ↔ credentialRef 的对应关系（凭据推导，见 readMkbzPoolAccounts）。 */
  const refMap = mkbzRefMap()
  const grants = []
  const providers = GROUP_SOURCES.mkbz.filter((p) => onlyProviders === null || onlyProviders.has(p))
  // 入口诊断：余额一直不显示时，先看这一步有没有数（空的就说明账号没被认出来）
  diag(`采集 mkbz 开始：provider=${providers.join('/')} 凭据键=${Object.keys(creds).length} 已识别账号=${Object.keys(refMap).length}`)
  const byProvider = new Map(providers.map((p) => [p, []]))
  const needsRefresh = []
  const balances = []
  for (const provider of providers) {
    const prefix = `${provider.toUpperCase()}_ACCOUNT_`
    const jobs = byProvider.get(provider)
    for (const [key, credential] of Object.entries(creds)) {
      if (!key.startsWith(prefix) || credential === null || typeof credential !== 'object') continue
      const accountId = refMap[key]
      if (accountId === undefined) continue
      jobs.push(async () => {
        if (!MKBZ.hasSession(credential)) {
          diag(`余额 ${provider}/${accountId}: 无会话 cookie，跳过（签到需网页登录态）`)
          return
        }
        let value
        try {
          value = await MKBZ.fetchCredit(provider, credential, {
            // bundle 内部用 warn 上报「预检失败」这类非致命信息，接到插件日志
            warn: (msg) => diag(`${provider} ${String(msg).slice(0, 100)}`),
          })
        } catch (error) {
          const msg = String(error?.message ?? error)
          if (msg.startsWith('host-cooldown')) { diag(`余额 ${provider}/${accountId}: 域名冷却中，跳过`); return }
          diag(`余额 ${provider}/${accountId} 异常: ${msg.slice(0, 80)}`)
          if (/401|403|timeout|abort/i.test(msg)) needsRefresh.push({ provider, accountId })
          return
        }
        if (value !== null && typeof value === 'object' && (value.status === 401 || value.status === 403)) {
          needsRefresh.push({ provider, accountId })
          diag(`余额 ${provider}/${accountId}: 登录态被拒 HTTP ${value.status}`)
          return
        }
        if (value === null || value.amount === null || !Number.isFinite(value.amount)) {
          // ⚠️ 三种「取不到」必须分开记，否则排查方向完全跑偏：
          //   · 网络不通（国际站在国内出口下连不通）—— 要 VPN，与会话无关
          //   · 会话失效（401/403）—— 要重新登录
          //   · 真的没有积分字段 —— 上游改版
          // 以前一律写「接口无积分字段」，现场就是 VPN 没开被当成代码 bug 查了半天。
          if (value?.netFail === true) {
            diag(`余额 ${provider}/${accountId}: 平台接口连不通（超时/网络），需 VPN 走海外出口，不判会话失效`)
            return
          }
          diag(`余额 ${provider}/${accountId}: 取不到（接口无积分字段）`)
          return
        }
        markAuth(accountId, 'ok')
        /**
         * 百智云拆成两笔记账（每日临时 + 充值长期），MonkeyCode 一笔。
         *
         * ⚠️ 拆开后渠道页合计不变：`creditsByProvider` 把同一 source 的所有
         * grant **相加**（100 + 500 = 600），600 分照旧显示；而积分页按
         * `expiresAt > 0` 筛，会列出那 100 分（明天 UTC+8 零点作废）。
         * 合成一笔写 expiresAt=0 的话，这 100 分在积分页永远不出现。
         */
        if (Array.isArray(value.packs) && value.packs.length > 0) {
          diag(`余额OK ${provider}/${accountId} = ${value.amount}（拆 ${value.packs.length} 笔：${value.packs.map((x) => `${x.amount}@${x.expiresAt > 0 ? dayKey(x.expiresAt) : '长期'}`).join(' + ')}）`)
          for (const pack of value.packs) {
            grants.push({ source: provider, amount: pack.amount, expiresAt: pack.expiresAt ?? 0, accountId })
          }
        } else {
          diag(`余额OK ${provider}/${accountId} = ${value.amount}`)
          grants.push({ source: provider, amount: value.amount, expiresAt: value.expiresAt ?? 0, accountId })
        }
        // daily/permanent 一并带上：跨号切换要按「每日是否还有」排，合计判不出来
        balances.push({
          provider,
          accountId,
          amount: value.amount,
          daily: typeof value.daily === 'number' ? value.daily : undefined,
          permanent: typeof value.permanent === 'number' ? value.permanent : undefined,
        })
      })
    }
  }
  const groups = [...byProvider.values()].filter((tasks) => tasks.length > 0)
  let cursor = 0
  const worker = async () => {
    while (cursor < groups.length) {
      const tasks = groups[cursor++]
      for (const task of tasks) await task()
    }
  }
  await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL_PROVIDERS, groups.length) }, worker))
  void autoRefreshAccounts(needsRefresh)
  void autoSwitchLowBalance(balances)
  // ⚠️ 带上本轮**实际采集**的 provider 列表：部分采集（如只展开 MonkeyCode）时
  // 本组只采了一个渠道，调用方若把整组都算成「已替换」，另外两个渠道的旧余额
  // 会被清掉 —— 现场表现是「展开某个渠道后，别的渠道积分整块消失」。
  return { grants, touchedProviders: providers }
}

/**
 * 自动续签：对采集时被 401/403/超时打回的账号调一次 `account.refresh`。
 *
 * 只在**同一账号 10 分钟内不重复尝试**，避免 token 真的坏了时每 20 秒打一次上游。
 */
const refreshTriedAt = new Map()
async function autoRefreshAccounts(list) {
  const seen = new Set()
  for (const item of list) {
    const key = `${item.provider}/${item.accountId}`
    if (seen.has(key)) continue
    seen.add(key)
    const last = refreshTriedAt.get(key) ?? 0
    if (Date.now() - last < 10 * 60_000) continue
    refreshTriedAt.set(key, Date.now())
    try {
      // MonkeyCode / 百智云：凭据是长期 API Key + 网页 cookie，**没有 refresh 端点**
      // （state.json 里 refreshable=false）。对它们调 account.refresh 只会白发一次
      // RPC，Jet Hub 停用后更是直接报错 —— 401 的真实解法是重新浏览器登录。
      if (MKBZ.isLocalMkbzProvider(item.provider)) {
        diag(`自动续签 ${key}: 该渠道凭据不可续签，需重新登录补 cookie`)
        continue
      }
      const r = await callChannelPack('account.refresh', { accountId: item.accountId }, 30_000)
      if (r?.error?.code === 'not-ready') { refreshTriedAt.delete(key); continue }
      diag(`自动续签 ${key}: ${r?.ok === true ? '成功' : `失败 ${String(r?.error?.message ?? '').slice(0, 50)}`}`)
    } catch (error) {
      diag(`自动续签 ${key} 异常: ${String(error?.message ?? error).slice(0, 60)}`)
    }
  }
}

/**
 * 防空壳：credentialRef 指向不存在的凭证 = 登录失败/凭证被清的残留壳。
 * 表现是「已接入」却永远采不到分、还占着账号数。建号 10 分钟内的不动
 * （登录流程可能还在跑），超期就调 account.delete 回收。
 */
const shellSweepAt = new Map()
/** 连续判定为空壳的次数：只看一次不动手，防瞬时读盘抖动误删。 */
const shellSeen = new Map()
let shellSweepInflight = false
async function sweepOrphanAccounts() {
  if (shellSweepInflight) return
  shellSweepInflight = true
  try {
    let doc
    try {
      doc = JSON.parse(readFileSync(join(CHANNEL_PACK_DIR(), 'state.json'), 'utf8'))
    } catch { return }
    const accounts = Array.isArray(doc.accounts) ? doc.accounts : []
    if (accounts.length === 0) return

    // 硬保护 1：凭证必须读得到。readCredentials() 在文件读失败时返回空对象，
    // 那会让**每个**账号都判成空壳——一次抖动就把账号池全删了。
    const creds = readCredentials()
    const credKeyCount = Object.keys(creds).length
    if (credKeyCount === 0) {
      diag('防空壳：凭证读不到（0 键），本轮跳过')
      return
    }
    // 硬保护 2：判空壳的比例超过一半，说明多半是凭证文件异常而不是真的一堆壳，
    // 这种时候一律不动手，只记日志。
    const now = Date.now()
    const candidates = []
    for (const account of accounts) {
      const ref = String(account?.credentialRef ?? '')
      if (ref !== '' && !(ref in creds)) candidates.push(account)
    }
    if (candidates.length === 0) {
      shellSeen.clear()
      return
    }
    if (candidates.length * 2 > accounts.length) {
      diag(`防空壳：${candidates.length}/${accounts.length} 个判为壳，比例过高，疑似凭证文件异常，不动手`)
      return
    }

    for (const account of candidates) {
      const id = String(account?.id ?? '')
      if (id === '') continue
      // 正在走登录流程（未结束）的账号：ref 还没落盘是正常的，别删。
      if (loginFlow !== null && loginFlow !== undefined
          && loginFlow.done !== true
          && String(loginFlow.accountId ?? '') === id) continue
      // 宽限期 15 分钟：pack 自己的登录超时是 10 分钟，等它先超时回收，
      // 避免和正在进行的登录抢删同一个号。
      const createdAt = Number(account?.createdAt) || 0
      if (createdAt > 0 && now - createdAt < 15 * 60_000) continue
      const seen = (shellSeen.get(id) ?? 0) + 1
      shellSeen.set(id, seen)
      // 硬保护 3：连续 3 轮（约 60 秒）都判为空壳才删，单次抖动不致命。
      if (seen < 3) continue
      const last = shellSweepAt.get(id) ?? 0
      if (now - last < 5 * 60_000) continue
      shellSweepAt.set(id, now)
      try {
        // MonkeyCode / 百智云：账号登记在 jet-hub 表里，本地删这一条即可，不发 RPC。
        if (MKBZ.isLocalMkbzProvider(String(account?.provider ?? ''))) {
          if (MKBZ.deleteAccount(id, MKBZ_POOL_STATE)) {
            shellSeen.delete(id)
            diag(`防空壳：回收 ${account?.provider ?? ''}/${id} 已删除（本地）`)
          } else {
            diag(`防空壳：${id} 删除失败（写盘）`)
          }
          continue
        }
        const r = await callChannelPack('account.delete', { accountId: id }, 20_000)
        if (r?.ok === true) {
          shellSeen.delete(id)
          diag(`防空壳：回收 ${account?.provider ?? ''}/${id} 已删除`)
        } else {
          diag(`防空壳：${id} 删除失败 ${String(r?.error?.message ?? '').slice(0, 40)}`)
        }
      } catch (error) {
        diag(`防空壳：${id} 删除异常 ${String(error?.message ?? error).slice(0, 60)}`)
      }
    }
  } finally {
    shellSweepInflight = false
  }
}

/**
 * 积分不足自动切换：同一渠道里，如果排在最前的账号余额已经耗尽、
 * 而有别的账号还有分，就把有分的排到前面（`account.reorder`）。
 *
 * 只在「首位确实为 0 且存在有分账号」时才动顺序，避免打乱用户手动排的序。
 */
const switchTriedAt = new Map()
async function autoSwitchLowBalance(list) {
  const byProvider = new Map()
  for (const b of list) {
    const arr = byProvider.get(b.provider) ?? []
    arr.push(b)
    byProvider.set(b.provider, arr)
  }
  for (const [provider, rows] of byProvider) {
    if (rows.length < 2) continue
    const key = provider
    const last = switchTriedAt.get(key) ?? 0
    if (Date.now() - last < 5 * 60_000) continue

    /**
     * 两级消耗规则（用户定的）：
     *
     *   ① 号内：每日积分 → 永久积分。百智云服务端本来就这么扣（实测：
     *      别无所求 temporary 先烧到 0，之后 permanent 才从 268 一路降），
     *      客户端改不了也不需要改。
     *   ② 跨号：**只要还有任何号留着每日积分，就先烧那个号**（每日积分
     *      今晚 00:00 UTC+8 作废，永久积分不会）；所有号的每日都烧完后，
     *      才进入永久阶段 —— 烧穿一个号（永久到 0）再切下一个。
     *
     * ⚠️ 两个阶段判「首位还能不能用」的**口径不同**，这是这段的要害：
     *   · 每日阶段：只看首位的**每日**余额。原先用「合计 > 0」判，于是
     *     别无所求（每日 0 + 永久 251）永远算「有分」，永远占着首位，
     *     另两个号那 200 分每日积分整晚干等到作废 —— 现场就是
     *     「状态条 200 分不动」「百智云积分不更新」。
     *   · 永久阶段：看首位的**永久**余额，> 0 就不动（烧穿它），
     *     到 0 才切下一个。这里不能反过来按余额降序排，否则变成
     *     「谁多先用谁」= 均衡消耗，不是用户要的「用到 0 再切」。
     */
    const dailyOf = (r) => (typeof r.daily === 'number' ? r.daily : undefined)
    const permOf = (r) => (typeof r.permanent === 'number' ? r.permanent : undefined)
    const hasBuckets = rows.some((r) => dailyOf(r) !== undefined || permOf(r) !== undefined)

    /** 读桶失败（钱包接口抖动，两个桶都是 undefined）时退回合计，不能判死。 */
    const dailyOr = (r) => {
      const d = dailyOf(r)
      if (d !== undefined) return d
      return permOf(r) !== undefined ? 0 : Math.max(r.amount, 0)
    }
    const permOr = (r) => {
      const pm = permOf(r)
      if (pm !== undefined) return pm
      // 没有分桶数据（MonkeyCode 形态）：合计就是可用额度，视作永久
      return dailyOf(r) !== undefined ? 0 : Math.max(r.amount, 0)
    }

    /**
     * ⚠️ 判「首位」必须用**模型实际取槽位的顺序**，不是采集数组的顺序。
     *
     * `balances` 来自遍历凭据键（键序），而适配器 `slotsFor` 取的是
     * `mkbzOrder.sort(...)` 排过的顺序。两者不同源时，粘滞判断读到的
     * 「首位」根本不是模型正在用的那个号 —— 表现为「明明切了号，下一轮
     * 又按旧号判断，切回去或干脆不切」。这里先按同一份顺序表排一次。
     */
    const ordered = MKBZ.isLocalMkbzProvider(provider) ? mkbzOrder.sort(provider, rows) : rows
    const first = ordered[0]
    const anyDaily = ordered.some((r) => dailyOr(r) > 0)
    /** 当前首位在本阶段还算不算「能用」 */
    const firstUsable = anyDaily ? dailyOr(first) > 0 : permOr(first) > 0
    if (firstUsable) continue // 首位还能烧，不动（粘滞，避免抖动）

    /** 挑下一个：每日阶段挑还有每日的，永久阶段挑还有永久的。 */
    const pool = ordered.filter((r) => r.accountId !== first.accountId)
    const candidates = pool.filter((r) => (anyDaily ? dailyOr(r) > 0 : permOr(r) > 0))
    if (candidates.length === 0) continue // 全烧干了，切了也没用
    // 同阶段内挑余额多的先烧（每日阶段优先烧多的，减少作废风险）
    candidates.sort((a, b) => (anyDaily ? dailyOr(b) - dailyOr(a) : permOr(b) - permOr(a)))
    const picked = candidates[0]

    /** 顺序：选中的首位 → 其余候选 → 已烧干的（保持相对顺序，别丢号） */
    const dead = ordered.filter((r) => r.accountId !== picked.accountId
      && !candidates.some((c) => c.accountId === r.accountId))
    const orderedIds = [picked.accountId,
      ...candidates.filter((c) => c.accountId !== picked.accountId).map((c) => c.accountId),
      ...dead.map((r) => r.accountId)]

    switchTriedAt.set(key, Date.now())
    const why = hasBuckets
      ? `每日 ${dailyOr(first).toFixed(2)} / 永久 ${permOr(first).toFixed(2)}`
      : `合计 ${first.amount}`
    const into = hasBuckets
      ? `每日 ${dailyOr(picked).toFixed(2)} / 永久 ${permOr(picked).toFixed(2)}`
      : `合计 ${picked.amount}`

    try {
      if (MKBZ.isLocalMkbzProvider(provider)) {
        const ok = mkbzOrder.save(provider, orderedIds)
        diag(`消耗顺序切换 ${provider}: ${first.accountId}(${why}) → ${picked.accountId}(${into}) ${ok ? '已切换' : '写盘失败'}`)
        if (ok) refreshPanel()
        continue
      }
      const r = await callChannelPack('account.reorder', { provider, orderedIds }, 15_000)
      // 渠道池还没就绪：不算失败，清掉节流时间戳，下轮立即重试
      if (r?.error?.code === 'not-ready') { switchTriedAt.delete(key); continue }
      diag(`积分不足切换 ${provider}: 首位 ${first.accountId}(${why}) → ${picked.accountId}(${into}) ${r?.ok === true ? '已切换' : '切换失败'}`)
    } catch (error) {
      diag(`积分不足切换 ${provider} 异常: ${String(error?.message ?? error).slice(0, 60)}`)
    }
  }
}

// ── lobsterai：creditItems[].{creditsRemaining, expiresAt} ────────────────────
async function collectLobsterai(creds) {
  const grants = []
  for (const credential of pick(creds, 'LOBSTERAI_ACCOUNT_')) {
    if (typeof credential.access_token !== 'string') continue
    const { ok, json, status } = await request('https://lobsterai-server.youdao.com/api/user/profile-summary', {
      headers: {
        authorization: `Bearer ${credential.access_token}`,
        accept: 'application/json',
        'User-Agent': 'LobsterAI/0.1.0',
      },
    }).catch(() => ({ ok: false }))
    if (!ok) continue
    for (const item of Array.isArray(json?.data?.creditItems) ? json.data.creditItems : []) {
      const amount = Number(item?.creditsRemaining) || 0
      const expiresAt = toMs(item?.expiresAt)
      if (amount > 0 && expiresAt > 0) grants.push({ source: 'lobsterai', amount, expiresAt })
    }
  }
  return grants
}

// ── buddy：Accounts[].{Status=0, CapacityRemain, DeductionEndTime} ────────────
async function collectBuddy(creds) {
  const grants = []
  for (const credential of pick(creds, 'BUDDY_ACCOUNT_')) {
    if (typeof credential.access_token !== 'string') continue
    const headers = {
      authorization: `Bearer ${credential.access_token}`,
      accept: 'application/json',
      'content-type': 'application/json',
      'X-Domain': credential.domain ?? '',
      'X-Product': 'SaaS',
      'X-Product-Code': 'codebuddy',
      'User-Agent': 'CodeBuddyIDE/1.106.1',
    }
    if (typeof credential.user_id === 'string' && credential.user_id !== '') headers['X-User-Id'] = credential.user_id
    const { ok, json, status } = await request('https://copilot.tencent.com/v2/billing/meter/get-user-resource', {
      method: 'POST',
      headers,
      body: '{}',
    }).catch(() => ({ ok: false }))
    if (!ok) continue
    const accounts = json?.data?.Response?.Data?.Accounts
    for (const pkg of Array.isArray(accounts) ? accounts : []) {
      const amount = pkg?.Status === 0 ? Number(pkg?.CapacityRemain) || 0 : 0
      const expiresAt = toMs(pkg?.DeductionEndTime)
      if (amount > 0 && expiresAt > 0) grants.push({ source: 'buddy', amount, expiresAt })
    }
  }
  return grants
}

// ── trae：user_entitlement_pack_list[]（expire_time 为秒） ────────────────────
function seededStream(seed, salt, n) {
  const prefix = `${salt}:${seed}`
  const out = []
  let counter = 0
  while (out.length < n) {
    const buf = Buffer.alloc(4)
    buf.writeUInt32BE(counter >>> 0, 0)
    const h = createHash('sha256').update(prefix, 'utf8').update(buf).digest()
    for (const b of h) {
      out.push(b)
      if (out.length >= n) break
    }
    counter += 1
  }
  return out
}

function traeHeaders(credential, uid) {
  const bytes = seededStream(uid, 'market', 16)
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
  const marketUserId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
  const deviceId = seededStream(uid, 'devid', 15).map((b) => String(b % 10)).join('')
  const sessionId = seededStream(uid, 'sess', 32).map((b) => b.toString(16).padStart(2, '0')).join('')
  return {
    'Content-Type': 'application/json',
    Accept: '*/*',
    'Accept-Language': 'zh-CN',
    'User-Agent': 'VSCode 1.107.1 (TRAE SOLO CN)',
    authorization: `Cloud-IDE-JWT ${credential.access_token}`,
    'X-Market-Client-Id': 'VSCode 1.107.1',
    'X-Market-User-Id': marketUserId,
    'X-User-Region': 'CN',
    'X-Device-Id': deviceId,
    'X-Lgw-Req-Sdk-Type': '3',
    'Package-Type': 'stable_cn',
    'X-Lscbd-Aid': '787976',
    'X-Lscbd-Platform': 'windows',
    'App-Version': '0.1.52',
    'Vscode-Sessionid': sessionId,
  }
}

async function collectTrae(creds) {
  const grants = []
  for (const credential of pick(creds, 'TRAE_ACCOUNT_')) {
    const uid = typeof credential.uid === 'string' ? credential.uid : ''
    if (uid === '' || typeof credential.access_token !== 'string') continue
    const { ok, json, status } = await request('https://api.trae.cn/trae/api/v2/pay/ide_user_ent_usage', {
      method: 'POST',
      headers: traeHeaders(credential, uid),
      body: '{}',
    }).catch(() => ({ ok: false }))
    if (!ok) continue
    for (const pack of Array.isArray(json?.user_entitlement_pack_list) ? json.user_entitlement_pack_list : []) {
      const quota = pack?.entitlement_base_info?.quota?.credits_limit
      const amount = Number(quota) || 0
      const expiresAt = toMs(pack?.expire_time) || toMs(pack?.entitlement_base_info?.end_time)
      if (amount > 0 && expiresAt > 0) grants.push({ source: 'trae', amount, expiresAt })
    }
  }
  return grants
}

/** 采集全部渠道；任一渠道失败只记数，不影响其它渠道。返回采集结果与失败渠道名。 */
/** 引擎连接服务（用来调 channel-pack 的 RPC）。 */
function connectionService() {
  // ⚠️ 引擎的 ctx.connection 属性在未 inject 时**直接抛错**，必须先走 get；
  // 属性访问单独包 try，避免一个 throw 连坐整个表达式。
  try {
    const got = PLUGIN_CTX?.get?.('connection', false)
    if (got) {
      if (!globalThis.__connDiagDone) {
        globalThis.__connDiagDone = true
        try {
          const keys = []
          for (const k in got) keys.push(k)
          const own = Object.getOwnPropertyNames(got ?? {})
          diag(`conn keys=[${keys.join(',')}] own=[${own.join(',')}] rpc=${typeof got.rpc} call=${typeof got.call} fetch=${typeof got.fetch}`)
        } catch (e) { diag(`conn 探针失败: ${e?.message}`) }
      }
      return got
    }
  } catch { /* 继续试属性 */ }
  try {
    return PLUGIN_CTX?.connection ?? null
  } catch {
    return null
  }
}

/** 调 channel-pack 的一个 RPC 方法。 */
/** 诊断日志：写插件目录 run.log（超 64KB 自动截半），排查 RPC 链路用。 */
const RUN_LOG = join(HOME, 'dsh-go', 'plugins', 'local-credit-expiry', 'run.log')
function diag(msg) {
  try {
    let old = ''
    try { old = readFileSync(RUN_LOG, 'utf8'); if (old.length > 64_000) old = old.slice(-32_000) } catch { /* 新建 */ }
    writeFileSync(RUN_LOG, `${old}${new Date().toTimeString().slice(0, 8)} [p${process.pid}] ${msg}\n`, 'utf8')
  } catch { /* 日志失败不影响功能 */ }
}

async function callChannelPack(method, payload, timeoutMs = 20_000) {
  const t0 = Date.now()
  const conn = connectionService()
  // 后端自适应：外层 method 与端点必须与探测到的后端一致，否则被 fetch handler
  // 判 bad-request（channel-pack 认 'channel-pack'，jet-hub 认 'jet-hub'）。
  if (PACK_BACKEND == null) detectPackBackend()
  const backend = PACK_BACKEND || 'channel-pack'
  const apiPath = backend === 'jet-hub' ? '/api/jet-hub' : '/api/channel-pack'
  const route = conn?.fetchRoutes?.get?.(apiPath)
  if (typeof route?.fetch !== 'function') {
    // 引擎刚启动时后端可能还没注册路由：标记未就绪，调用方跳过本轮而不是报错
    diag(`${method}: 路由未注册（等待渠道池就绪，探测=${backend}）`)
    return { ok: false, error: { code: 'not-ready', message: '渠道池尚未就绪' } }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const resp = await route.fetch(new Request(`http://in-process${apiPath}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        type: 'client-request',
        rpcId: `ce-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        method: backend === 'jet-hub' ? 'jet-hub' : 'channel-pack',
        payload: { method, payload },
      }),
      signal: controller.signal,
    }))
    const body = await resp.json().catch(() => null)
    const result = body?.result ?? body
    diag(`${method}: ${Date.now() - t0}ms ok=${result?.ok} ${result?.ok === true ? '' : (result?.error?.code ?? '')} ${(result?.error?.message ?? '').slice(0, 120)}`)
    return result ?? { ok: false, error: { code: 'no-result', message: '无返回' } }
  } catch (error) {
    diag(`${method}: ${Date.now() - t0}ms 抛出 ${String(error?.message ?? error).slice(0, 150)}`)
    return { ok: false, error: { code: 'rpc-error', message: error?.message ?? String(error) } }
  } finally {
    clearTimeout(timer)
  }
}

/** 走 channel-pack `model.list` 的渠道（有完整 disabled 状态）。 */
const PACK_MODEL_PROVIDERS = new Set(['codearts', 'buddy', 'workbuddy', 'lobsterai', 'qodercn', 'trae', 'loomy', 'raccoon', 'minimax', 'cline', 'gemini', 'zcode'])
/** 走魔桥 model-pool 的渠道（knownModels + disabledModels）。 */
const GATEWAY_MODEL_PROVIDERS = new Set(['meoo', 'lingxi', 'scnet'])

/**
 * 取某渠道的模型清单。
 *
 * 三种来源分开处理，因为它们的开关状态存法不同：
 *   - channel-pack 渠道：`model.list` RPC 直接给 disabled 标记（适配器自己读黑名单）
 *   - 魔桥渠道：model-pool/<provider>.json 的 modelMeta.knownModels + disabledModels
 *   - 千问办公：没有独立模型开关，返回空（模型随套餐走）
 *
 * @returns {Promise<Array<{id:string,name:string,enabled:boolean}>>}
 */
async function fetchProviderModels(provider) {
  // MonkeyCode / 百智云：内置目录 + 登记表里的 disabledModels（与 Jet Hub 同一份字段，
  // 谁在跑都读到最新值）。MonkeyCode 网关 GET /v1/models 实测 405，本来就没有远端目录。
  if (MKBZ.isLocalMkbzProvider(provider)) {
    const out = MKBZ.listModels(provider, MKBZ_POOL_STATE)
    diag(`模型 ${provider}: ${out.length} 个（本地内置目录）`)
    return out
  }
  if (PACK_MODEL_PROVIDERS.has(provider)) {
    const r = await callChannelPack('model.list', { provider }, 20_000).catch(() => null)
    if (r?.ok !== true) return []
    const list = Array.isArray(r.value?.models) ? r.value.models : []
    const out = list.map((m) => ({
      id: String(m?.id ?? ''),
      name: String(m?.name ?? m?.id ?? ''),
      enabled: m?.disabled !== true,
    })).filter((m) => m.id !== '')
    diag(`模型 ${provider}: ${out.length} 个${out.length === 0 ? ` (model.list ok=${r?.ok} err=${String(r?.error?.message ?? '').slice(0, 60)})` : ''}`)
    return out
  }
  if (GATEWAY_MODEL_PROVIDERS.has(provider)) {
    try {
      const doc = JSON.parse(readFileSync(join(HOME, 'model-pool', `${provider}.json`), 'utf8'))
      const known = Array.isArray(doc?.modelMeta?.knownModels) ? doc.modelMeta.knownModels : []
      // **黑名单两种形态都要认**（网关 core/manager.js 的 toggleModel 写的是数组，
      // 旧版/别的写入方可能是 { id: true } 对象）。之前只按对象索引 `disabled[id]`，
      // 数组形态下恒为 undefined ⇒ 面板永远显示「已开」，用户点了关也看不到效果，
      // 再点一次又把同一条重复写进去 —— 表现为「模型关不掉」。
      const raw = doc?.disabledModels
      const disabled = new Set(
        Array.isArray(raw) ? raw
          : Object.keys(raw ?? {}).filter((k) => raw[k] === true),
      )
      // modelSettings[id].enabled 是 patchModel 的另一条写入路径，同样要认
      const ms = doc?.modelSettings ?? {}
      return known.filter((id) => typeof id === 'string' && id !== '')
        .map((id) => ({ id, name: id, enabled: !disabled.has(id) && ms[id]?.enabled !== false }))
    } catch { return [] }
  }
  if (provider === 'qwenwork' || provider === 'qwenwork-intl') {
    const site = QWENWORK_SITE[provider] ?? 'cn'
    // 千问自己的 status 路由已经带完整目录 + enabled 标记（catalogForCard），
    // 比走 llm 适配器可靠：adapter 在内建 apply 下不一定注册得进引擎。
    const r = await callWebRoute(`/plugins/dsh-qwenwork-connect/status?site=${site}`, 'GET', undefined, 20_000)
    if (r?.ok !== true) return []
    const list = Array.isArray(r.value?.models) ? r.value.models : []
    return list.map((m) => ({
      id: String(m?.id ?? ''),
      name: String(m?.name ?? m?.id ?? ''),
      enabled: m?.enabled !== false,
    })).filter((m) => m.id !== '')
  }
  return []
}

/** 模型预取在途集合：避免同一渠道被并发重复拉。 */
const modelsLoading = new Set()

/**
 * 后台预取某渠道的模型清单，拿到后刷新面板。
 *
 * 这样「模型（N）」在用户还没点开模型区时就已经是真实数字，
 * 而不是一直显示 0（以前只有展开模型区才拉）。
 */
async function preloadModels(provider) {
  if (provider === '' || provider === null || provider === undefined) return
  if (modelsLoading.has(provider)) return
  modelsLoading.add(provider)
  try {
    const rows = await fetchProviderModels(provider)
    modelsCache.set(provider, rows)
    refreshPanel()
  } catch { /* 拉失败保留上一次缓存 */ }
  finally {
    modelsLoading.delete(provider)
  }
}

/** 切换某渠道的一个模型开关。 */
async function toggleProviderModel(provider, modelId, enabled) {
  // MonkeyCode / 百智云：写登记表里的 disabledModels[provider][modelId]，
  // 与 Jet Hub 的 model.setDisabled 落同一字段，两边读写一致。
  //
  // ⚠️ 这个文件会被 Jet Hub 的巡逻续期**整份回写**（内存态），所以写完必须
  // 立刻确认 —— 写完读不回来就说明被冲掉了，要重写（否则模型开关无声失效）。
  if (MKBZ.isLocalMkbzProvider(provider)) {
    const ok = MKBZ.setModelDisabled(provider, modelId, !enabled, MKBZ_POOL_STATE)
    if (!ok) {
      diag(`模型开关写盘失败：${provider}/${modelId}`)
      return false
    }
    const back = MKBZ.disabledMapFor(provider, MKBZ_POOL_STATE)[modelId] === true
    if (back !== !enabled) {
      diag(`模型开关被回写覆盖（${provider}/${modelId}）：已重试一次`)
      return MKBZ.setModelDisabled(provider, modelId, !enabled, MKBZ_POOL_STATE)
    }
    return true
  }
  if (PACK_MODEL_PROVIDERS.has(provider)) {
    const r = await callChannelPack('model.setDisabled', { provider, modelId, disabled: !enabled }, 15_000)
    return r?.ok === true
  }
  if (GATEWAY_MODEL_PROVIDERS.has(provider)) {
    const r = await callWebRoute('/model-pool/model/toggle', 'POST', { provider, id: modelId, enabled }, 20_000)
    return r?.ok === true
  }
  if (provider === 'qwenwork' || provider === 'qwenwork-intl') {
    const site = QWENWORK_SITE[provider] ?? 'cn'
    const r = await callWebRoute(`/plugins/dsh-qwenwork-connect/models/toggle?site=${site}`, 'POST', { model: modelId, enabled }, 20_000)
    return r?.ok === true
  }
  return false
}

/** 读渠道池 state.json：各 provider 计数 + 每账号明细（昵称/启用状态）。 */
function readPoolLoginState() {
  try {
    const doc = JSON.parse(readFileSync(join(CHANNEL_PACK_DIR(), 'state.json'), 'utf8'))
    const accounts = Array.isArray(doc.accounts) ? doc.accounts : []
    // 空壳账号（占位创建但登录没完成、凭证不存在）不进列表：
    // 登录成功前不显示占位，避免「点一下就多出一个账号」的观感。
    // 用原始文本匹配判断存在性（解析失败的凭证也算存在，避免误过滤真实账号）。
    let credsRaw = ''
    try { credsRaw = readFileSync(join(HOME, '.credentials.yaml'), 'utf8') } catch { /* 无文件 */ }
    const hasRef = (ref) => credsRaw.includes(`  ${ref}:`)
    const visible = accounts.filter((entry) => {
      const ref = String(entry?.credentialRef ?? '')
      return ref !== '' && hasRef(ref)
    })
    const byProvider = new Map()
    const rows = []
    for (const entry of visible) {
      const provider = entry?.provider
      if (typeof provider !== 'string' || provider === '') continue
      const bucket = byProvider.get(provider) ?? { provider, total: 0, enabled: 0 }
      bucket.total += 1
      const enabled = entry.enabled === true
      if (enabled) bucket.enabled += 1
      const nickname = typeof entry.nickname === 'string' && entry.nickname !== '' ? entry.nickname : String(entry.id ?? '')
      rows.push({ provider, nickname, enabled, accountId: String(entry.id ?? '') })
      byProvider.set(provider, bucket)
    }
    /**
     * MonkeyCode / 百智云：账号以**凭据**为准并进来。
     *
     * ⚠️ 主池（jet-hub/state.json）里也可能有同 id 的条目 —— 那边的 `nickname`
     * 是建号时的默认值（`monkeycode-c3bcce65` 这种），凭据里的才是用户认得的
     * 名字（「风与光」）。所以**不能**用「主池优先、同 id 跳过」：那会把昵称
     * 退回 id。这里改成：同 id 已存在就用凭据昵称**覆盖**它，不新增行。
     */
    {
      const rowById = new Map(rows.map((r) => [r.accountId, r]))
      for (const entry of readMkbzPoolAccounts()) {
        const id = String(entry?.id ?? '')
        if (id === '') continue
        const provider = String(entry.provider)
        const nickname = typeof entry.nickname === 'string' && entry.nickname !== '' ? entry.nickname : id
        const enabled = entry.enabled === true
        const hit = rowById.get(id)
        if (hit !== undefined) {
          // 主池已经有这条：只把昵称/启用状态换成凭据口径，数量不重复计
          hit.nickname = nickname
          hit.enabled = enabled
          continue
        }
        const bucket2 = byProvider.get(provider) ?? { provider, total: 0, enabled: 0 }
        bucket2.total += 1
        if (enabled) bucket2.enabled += 1
        const row = { provider, nickname, enabled, accountId: id }
        rows.push(row)
        rowById.set(id, row)
        byProvider.set(provider, bucket2)
      }
    }
    rows.sort((a, b) => a.provider.localeCompare(b.provider) || Number(b.enabled) - Number(a.enabled) || a.nickname.localeCompare(b.nickname))
    return { providers: [...byProvider.values()].sort((a, b) => b.enabled - a.enabled || b.total - a.total), rows }
  } catch {
    return { providers: [], rows: [] }
  }
}

/**
 * 自动签到跑完（lastAt 变化）后，用 credits.status 采集每账号今日签到状态：
 * 自动签到本身只落渠道级汇总，账号行要显示结果只能这样补。
 */
async function harvestAutoDetail() {
  const st = readAutoCheckinState()
  if (st.lastAt <= 0 || st.lastAt === autoCheckinSeenAt) return
  if (autoDetailInflight) return
  autoCheckinSeenAt = st.lastAt
  autoDetailInflight = true
  const day = st.lastDate
  const now = Date.now()
  try {
    for (const provider of ALL_PROVIDERS) {
      // MonkeyCode / 百智云：本地读签到状态，不经 /api/jet-hub。
      // MonkeyCode 有独立状态端点；百智云用钱包的 daily_temporary_credit_claimed。
      if (MKBZ.isLocalMkbzProvider(provider)) {
        const creds = readCredentials()
        const refMap = mkbzRefMap()
        const prefix = `${provider.toUpperCase()}_ACCOUNT_`
        for (const [key, credential] of Object.entries(creds)) {
          if (!key.startsWith(prefix) || credential === null || typeof credential !== 'object') continue
          const id = refMap[key]
          if (id === undefined) continue
          if (!MKBZ.hasSession(credential)) {
            checkinByAccount.set(id, { label: '未登录', at: now, day })
            continue
          }
          const s = await MKBZ.checkinStatus(provider, credential, { warn: () => {} }).catch(() => null)
          if (s === null) continue
          checkinByAccount.set(id, { label: s.todayCheckedIn ? '已签' : '未签', at: now, day })
        }
        continue
      }
      let rows = []
      try {
        const r = await callChannelPack('credits.status', { provider }, 20_000)
        if (r?.ok !== true) continue
        rows = Array.isArray(r.value?.accounts) ? r.value.accounts : []
      } catch { continue }
      for (const item of rows) {
        const id = String(item?.accountId ?? '')
        if (id === '') continue
        const st2 = item?.status
        let label = ''
        if (st2 === null || st2 === undefined) continue
        if (typeof st2.todayCheckedIn === 'boolean') label = st2.todayCheckedIn ? '已签' : '未签'
        if (st2.active === false) label = '未开启'
        if (label !== '') checkinByAccount.set(id, { label, at: now, day })
      }
    }
  } finally {
    autoDetailInflight = false
    refreshPanel()
  }
}

/**
 * 读千问办公（凭证里的 llm-qwenwork/cn、llm-qwenwork/intl）与魔桥（model-pool/meoo.json）
 * 的账号，形状与 readPoolLoginState 相同，直接并进渠道列表。
 */
function readExternalChannels() {
  const providers = []
  const rows = []
  // 千问办公：两个站点各一份凭据（插件 JSON 优先，credentials.yaml 的 grant 兜底）
  for (const cred of readQwenworkCredentials()) {
    const expMs = cred.expiresAt === '' ? 0 : Date.parse(cred.expiresAt)
    const expired = Number.isFinite(expMs) && expMs > 0 && expMs < Date.now()
    const label = cred.provider === 'qwenwork-intl' ? '千问办公·国际' : '千问办公'
    const name = cred.name !== '' ? cred.name : label
    providers.push({ provider: cred.provider, total: 1, enabled: expired ? 0 : 1 })
    rows.push({ provider: cred.provider, nickname: name, enabled: !expired, accountId: `${cred.provider}:${name}` })
  }
  // 模型接入侧渠道：统一读 model-pool/<provider>.json 的 accounts
  for (const provider of ['meoo', 'lingxi', 'scnet']) {
    // scnet 没有余额接口（恒无限额度），但 token 会失效：一旦读到 authError
    // 就顺手触发一次续签，否则会一直显示「停用」等用户手动处理
    try {
      const doc0 = JSON.parse(readFileSync(join(HOME, 'model-pool', `${provider}.json`), 'utf8'))
      const broken0 = (Array.isArray(doc0.accounts) ? doc0.accounts : []).filter((a) => a?.authError === true)
      if (broken0.length > 0) void selfHealGateway(provider, broken0.map((a) => ({ id: String(a?.id ?? ''), amount: 0, ok: false })))
    } catch { /* 文件不存在就算了 */ }
    try {
      const doc = JSON.parse(readFileSync(join(HOME, 'model-pool', `${provider}.json`), 'utf8'))
      const accounts = Array.isArray(doc.accounts) ? doc.accounts : []
      if (accounts.length === 0) continue
      const checkin = doc.checkInByAccount ?? {}
      let enabled = 0
      for (const a of accounts) {
        const id = String(a?.id ?? '')
        if (id === '') continue
        const bad = a?.authError === true
        if (!bad) enabled += 1
        const c = checkin[id]
        const label = c === undefined ? '' : (c.alreadyCheckedIn ? '已领' : Number(c.credit) > 0 ? `+${Number(c.credit)}` : '')
        rows.push({
          provider,
          nickname: String(a?.label ?? a?.name ?? id),
          enabled: !bad,
          accountId: `${provider}:${id}`,
          external: { label, day: c?.date ?? '', detail: c?.detail ?? '' },
        })
      }
      providers.push({ provider, total: accounts.length, enabled })
    } catch { /* 没有就不显示 */ }
  }
  return { providers, rows }
}

/** 读渠道池 auto-checkin.json：最近一次自动/手动签到的结果。 */
function readAutoCheckinState() {
  try {
    const doc = JSON.parse(readFileSync(join(CHANNEL_PACK_DIR(), 'auto-checkin.json'), 'utf8'))
    return {
      enabled: doc.enabled,
      lastDate: typeof doc.lastDate === 'string' ? doc.lastDate : '',
      lastResult: typeof doc.lastResult === 'string' ? doc.lastResult : '',
      lastAt: typeof doc.lastAt === 'number' ? doc.lastAt : 0,
    }
  } catch {
    return { enabled: false, lastDate: '', lastResult: '', lastAt: 0 }
  }
}

/**
 * 「全部领取」历史：插件自己记，不写 channel-pack 的 auto-checkin.json
 * （那是 pack 的私有格式，混写会让它下次自己读完报错）。
 * 一份文件最多 60 条，够算连续天数与最近几天的结果。
 */
const CHECKIN_HISTORY_FILE = () => join(HOME, 'channel-hub', 'checkin-history.json')
/**
 * MonkeyCode / 百智云 的账号消耗顺序（插件私有文件）。
 *
 * ⚠️ 不能用 `jet-hub/state.json` 的 accounts[] 顺序：上一轮把「有哪些号」的
 * 来源改成了**凭据键**（那个文件会被 Jet Hub 巡逻续期整份回写、冲掉手工改动），
 * 于是 `reorderAccounts` 改它已**不再影响模型槽位** —— 低分切换对这三家静默失效。
 * 也不能重排 `.credentials.yaml` 的键序（凭据插件自己会重写）。
 * ⇒ 顺序单独存一份，`slotsFor` 读它。
 */
const mkbzOrder = MKBZ.createOrderStore(join(HOME, 'channel-hub', 'account-order.json'))
function readCheckinHistory() {
  try {
    const doc = JSON.parse(readFileSync(CHECKIN_HISTORY_FILE(), 'utf8'))
    return Array.isArray(doc) ? doc.filter((r) => r !== null && typeof r === 'object' && typeof r.day === 'string') : []
  } catch {
    return []
  }
}
function recordCheckinRun(run) {
  try {
    const list = readCheckinHistory()
    list.unshift(run)
    mkdirSync(dirname(CHECKIN_HISTORY_FILE()), { recursive: true })
    writeFileSync(CHECKIN_HISTORY_FILE(), JSON.stringify(list.slice(0, 60)), 'utf8')
  } catch (error) {
    diag(`领取历史写入失败：${String(error?.message ?? error).slice(0, 80)}`)
  }
}
/** 连续有渠道签到成功的天数：今天还没签不算断，从昨天往前数。 */
function checkinStreak(list) {
  if (list.length === 0) return 0
  const days = new Set(list.filter((r) => Number(r.ok) > 0).map((r) => r.day))
  let streak = 0
  const d = new Date()
  for (let i = 0; i < 366; i++) {
    if (!days.has(fullDayKey(d.getTime()))) {
      if (i === 0) { d.setDate(d.getDate() - 1); continue } // 今天还没签
      break
    }
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}

function startAutoCheckinWatchdog(log) {
  /** 兜底轮询间隔：主路径是定点定时器，这个只防定时器丢失。 */
  const CHECK_MS = 10 * 60 * 1000
  /** 过零点后等这么久再签，避开上游 0 点重置的抖动。 */
  const AFTER_MIDNIGHT_MS = 2 * 60 * 1000
  const todayKey = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  let lastTry = 0
  let armed = null
  /**
   * 本地三家（MonkeyCode 国内/国际、百智云）的跨天补跑。
   *
   * ⚠️ 为什么不能只靠 `usage.autoCheckin`：那是后端 RPC，Jet Hub 插件停用后
   * 这条直接没人跑，这三家就再也不自动签到。这里独立补一轮，同一天只跑一次
   * （签到本身带幂等预检，后端也在跑时最多多一次 GET，不会重复领）。
   */
  const localCheckin = async () => {
    const day = todayKey()
    if (mkbzLocalDay() === day) return
    mkbzLocalDaySet(day)
    for (const provider of GROUP_SOURCES.mkbz) {
      const r = await runProviderCheckin(provider).catch((error) => ({ ok: false, text: String(error?.message ?? error).slice(0, 60) }))
      log(`自动签到本地 ${PROVIDER_LABEL[provider] ?? provider}：${r.ok ? 'ok' : 'fail'} ${r.text ?? ''}`)
    }
  }
  const check = async () => {
    try {
      const st = readAutoCheckinState()
      if (st.enabled !== true) return
      // 本地三家**先跑**，且不看后端的 lastDate：后端今天签过了会在这里提前
      // return，那三家就永远轮不到补跑（它们的状态本来也不在后端那份文件里）。
      // localCheckin 自带按天去重，重复调用只是多一次幂等预检。
      await localCheckin().catch((error) => {
        log(`自动签到本地补跑异常：${String(error?.message ?? error).slice(0, 100)}`)
      })
      if (st.lastDate === todayKey()) return
      // 失败也最多每 10 分钟试一次，避免上游抖动时打爆
      if (Date.now() - lastTry < CHECK_MS) return
      lastTry = Date.now()
      log(`自动签到跨天补跑（上次 ${st.lastDate || '无'}）`)
      await callChannelPack('usage.autoCheckin', { enabled: true }, 120_000).catch((error) => {
        log(`自动签到后端补跑异常（本地已跑）：${String(error?.message ?? error).slice(0, 80)}`)
      })
      const after = readAutoCheckinState()
      log(`自动签到补跑结果：${after.lastResult || '无返回'}`)
      refreshPanel()
    } catch (error) {
      log(`自动签到补跑异常：${String(error?.message ?? error).slice(0, 120)}`)
    } finally {
      arm()
    }
  }
  /** 排下一次「刚过午夜」的触发点（跑完自动重排，天天生效）。 */
  const arm = () => {
    if (armed !== null) clearTimeout(armed)
    const now = Date.now()
    const d = new Date()
    d.setHours(24, 0, 0, 0) // 下一个零点
    const wait = Math.max(60_000, d.getTime() - now + AFTER_MIDNIGHT_MS)
    armed = setTimeout(() => {
      armed = null
      void check()
    }, wait)
    armed.unref?.()
  }
  arm()
  const ticker = setInterval(() => { void check() }, CHECK_MS)
  ticker.unref?.()
  // 启动后先等 90 秒（避开启停阶段的采集高峰）再检查一次
  const boot = setTimeout(() => { void check() }, 90_000)
  boot.unref?.()
  return () => {
    if (armed !== null) clearTimeout(armed)
    clearInterval(ticker)
    clearTimeout(boot)
  }
}

/** 全覆盖渠道列表（与 auto-checkin 一致；raccoon/qodercn 无签到接口也被覆盖，用于汇总提示）。 */
const ALL_PROVIDERS = ['buddy', 'codearts', 'lobsterai', 'loomy', 'qodercn', 'raccoon', 'trae', 'monkeycode', 'baizhi']
/**
 * 真正支持签到的渠道。判定依据（run.log 实测 + adapter 源码）：
 *   - buddy/codearts/lobsterai/loomy/trae：credits.status 返回 ok=true
 *   - qodercn：credits.claimAll 走 claimQoderDailyCheckin，实测今日 +200 分
 *   - meoo/lingxi：魔桥 adapter 有 checkIn
 *   - minimax：channel-pack 有 signin/status + signin/claim
 *   - raccoon：只有一次性登录奖励（onboarding.claim），无每日签到
 *   - scnet：adapter 无签到接口
 *   - monkeycode/baizhi：插件本地直连（lib/local-mkbz.mjs），
 *     challenge → 本地解 Cap PoW → redeem → checkin，实测无需人工
 *     ⚠️ 这三家**只认网页登录态 cookie**：凭据里没 session_cookie 的号签不了到
 *     （API Key 打平台接口恒 401），签到会明确回「未配置会话」而不是静默失败。
 */
const CHECKIN_PROVIDERS = new Set(['buddy', 'codearts', 'lobsterai', 'loomy', 'trae', 'qodercn', 'meoo', 'lingxi', 'minimax', 'monkeycode', 'baizhi'])

/** 可登录渠道（点渠道名直接跳授权页）。minimax 走 channel-pack 的设备码 OAuth。 */
const LOGIN_OPTIONS = [['buddy', 'Buddy'], ['codearts', 'CodeArts'], ['lobsterai', 'Lobster'], ['qodercn', 'Qoder'], ['raccoon', 'Raccoon'], ['trae', 'Trae'], ['loomy', 'Loomy'], ['minimax', 'MiniMax']]


/** 把 channel-pack 的 claim summary 压成短文案。 */
function describeClaimSummary(summary) {
  if (!summary || typeof summary !== 'object') return '完成'
  const parts = []
  const claimed = Number(summary.claimed ?? 0)
  const already = Number(summary.alreadyClaimed ?? 0)
  const failed = Number(summary.failed ?? 0)
  const credit = Number(summary.totalCredit ?? 0)
  if (claimed > 0) parts.push(`+${credit} 分`)
  if (already > 0) parts.push(`${already} 已领`)
  if (failed > 0) parts.push(`${failed} 失败`)
  if (parts.length === 0) return '无领取'
  return parts.join(' · ')
}

/**
 * 积分按到期日升序：0 = 上游没给到期日，排在最后（不能丢，面板要显示金额）。
 * 全量与部分采集合并后都要过这一遍。
 */
function sortGrants(list) {
  return [...list].sort((a, b) => {
    if (a.expiresAt === 0 && b.expiresAt === 0) return 0
    if (a.expiresAt === 0) return 1
    if (b.expiresAt === 0) return -1
    return a.expiresAt - b.expiresAt
  })
}

/**
 * 采集余额。
 *
 * @param {{ providers?: Set<string> } | null} [scope] 省略 = 全量；给了 provider 集合 =
 *   只采这些渠道所在的组（channel-pack 组再按 provider 精确过滤），其余组沿用旧快照。
 */
async function collect(scope = null) {
  const only = scope?.providers instanceof Set && scope.providers.size > 0 ? scope.providers : null
  const groups = only === null
    ? ['meoo', 'lingxi', 'qwenwork', 'channel-pack', 'mkbz']
    : [...new Set([...only].map((p) => COLLECT_GROUP[p]).filter(Boolean))]
  const jobs = []
  if (groups.includes('meoo')) jobs.push(['meoo', () => collectMeoo()])
  if (groups.includes('lingxi')) jobs.push(['lingxi', () => collectLingxi()])
  if (groups.includes('qwenwork')) jobs.push(['qwenwork', () => collectQwenwork()])
  // channel-pack 渠道（buddy/trae/lobsterai/raccoon/loomy/qodercn/codearts）统一采集，
  // 每笔余额带 accountId，既能汇总到渠道行，也能显示到账号行。
  if (groups.includes('channel-pack')) jobs.push(['channel-pack', () => collectChannelPack(only)])
  // MonkeyCode / 百智云：本地直连采集，与 channel-pack 组并行（不同域名，不抢节流）
  if (groups.includes('mkbz')) jobs.push(['mkbz', () => collectMkbz(only)])
  const results = await Promise.allSettled(jobs.map(([, fn]) => fn()))
  // 当前展开的渠道每轮都预取模型数：保证「模型（N）」在点开前就是真实值
  if (activeProvider !== null && (only === null || only.has(activeProvider))) void preloadModels(activeProvider)
  const grants = []
  const failed = []
  // 部分采集：只替换本轮**真正采到**的渠道，其它渠道的旧数据原样保留。
  // 注意 channel-pack 组一个函数管 8 个渠道：展开 buddy 时只会采 buddy，
  // 不能把整组 8 个 source 都当成「已替换」，否则其它 7 个渠道的积分会瞬间消失。
  const touchedSources = new Set()
  /**
   * 本轮**逐渠道**采到的 provider（部分采集时与「整组替换」不同）。
   *
   * ⚠️ channel-pack 组一直是整组口径（8 个渠道共用一个采集函数），mkbz 组则是
   * 三个渠道各自独立采集 —— 部分采集时只采其中一个，另两个的旧余额必须留着。
   * 这个集合给出逐渠道口径；有它时优先用它，别按整组算。
   */
  const touchedProviders = new Set()
  const fullyTouched = new Set()

  jobs.forEach(([name], index) => {
    const result = results[index]
    if (result.status === 'fulfilled') {
      const value = result.value
      if (Array.isArray(value)) {
        grants.push(...value)
      } else if (value !== null && typeof value === 'object' && Array.isArray(value.grants)) {
        grants.push(...value.grants)
        if (value.failed === true) failed.push(name)
        // 部分采集时逐渠道标记「已替换」，别把整组都算进去
        if (Array.isArray(value.touchedProviders) && value.touchedProviders.length > 0) {
          for (const p of value.touchedProviders) touchedProviders.add(p)
        }
      }
    } else {
      failed.push(name)
      // ⚠️ 必须记原因：以前只 push 名字，采集整体抛错时日志里只有
      // 「快照渠道里少一个渠道」，完全看不出是鉴权、网络还是代码错。
      const why = result.reason
      diag(`采集组 ${name} 失败：${String(why?.message ?? why).slice(0, 160)}`)
    }
  })
  const now = Date.now()
  // expiresAt=0 表示上游没给到期日 —— 这类余额**必须保留**（面板要显示金额），
  // 以前这里是 `expiresAt > now`，把 0 全过滤掉了，表现就是「渠道/账号后面的积分全没了」。
  const fresh = grants.filter((g) => g.expiresAt === 0 || g.expiresAt > now)
  for (const [name] of jobs) {
    if (name !== 'channel-pack') {
      // 逐渠道口径优先（mkbz 组部分采集时只替换采到的那几个渠道）
      const per = GROUP_SOURCES[name]?.filter((p) => touchedProviders.has(p)) ?? []
      if (per.length > 0) {
        for (const p of per) touchedSources.add(p)
      } else {
        for (const s of GROUP_SOURCES[name] ?? []) touchedSources.add(s)
      }
      fullyTouched.add(name)
      continue
    }
    const touched = only === null ? PACK_PROVIDERS : PACK_PROVIDERS.filter((p) => only.has(p))
    for (const p of touched) touchedSources.add(p)
    // 只有整组 8 个渠道都采过，才算「这个组的失败记录可以清」
    if (only === null || PACK_PROVIDERS.every((p) => only.has(p))) fullyTouched.add(name)
  }
  const kept = only === null ? [] : snapshot.grants.filter((g) => !touchedSources.has(g.source) && (g.expiresAt === 0 || g.expiresAt > now))
  const live = sortGrants([...kept, ...fresh])
  const keptFailed = only === null ? [] : snapshot.failed.filter((name) => !fullyTouched.has(name))
  snapshot = { at: now, fullAt: only === null ? now : (snapshot.fullAt ?? 0), grants: live, failed: [...keptFailed, ...failed] }
  // 诊断：本轮 snapshot 里每个渠道的合计（确认 CodeArts 等是否真的进了面板数据）
  const bySrc = {}
  for (const g of live) bySrc[g.source] = (bySrc[g.source] ?? 0) + g.amount
  diag(`快照渠道（${only === null ? '全量' : '部分'}）: ${JSON.stringify(bySrc)}`)
  return snapshot
}

function scheduleRefresh(scope = null) {
  if (inflight !== null) {
    // 手动全量刷新撞上部分采集：等它跑完再全量补一次，别拿到半份数据
    if (scope === null && inflightScope !== null) {
      return inflight.catch(() => {}).then(() => scheduleRefresh(null))
    }
    return inflight
  }
  inflightScope = scope
  inflight = collect(scope)
    .catch(() => {
      snapshot = { ...snapshot, at: Date.now(), failed: [...new Set([...(snapshot.failed ?? []), 'all'])] }
    })
    .finally(() => {
      inflight = null
      inflightScope = null
    })
  return inflight
}

/**
 * 强制重新采集：登录回填后用。
 *
 * scheduleRefresh 有在途去重（inflight 非空直接返回旧 promise），回填那一刻
 * 若正好有一次采集在跑，新账号的余额就采不到——面板上账号出来了、积分还是空的。
 * 这里等当前采集结束后再补一次，保证拿到的是回填之后的凭据。
 */
async function refreshAfterLogin(label) {
  try {
    if (inflight !== null) await inflight.catch(() => {})
    await scheduleRefresh()
    diag(`${label} 回填后已重新采集`)
  } catch { /* 采集失败不影响回填本身 */ }
  refreshPanel()
}

/**
 * 调 webServer 上注册的路由（千问办公 / 魔桥）。它们的 handler 是 node(http) 风格，
 * 直接拿 route.handler 并喂一个最小的 mock req/res，跳过 HTTP 与鉴权。
 */
async function callWebRoute(path, method = 'POST', body = undefined, timeoutMs = 30_000) {
  const ws = PLUGIN_CTX?.get?.('webServer', false)
  const route = typeof ws?.responderFor === 'function' ? ws.responderFor(path) : undefined
  const target = typeof ws?.match === 'function' ? ws.match(path) : route
  if (typeof target?.handler !== 'function') {
    // 引擎刚启动时网关可能还没注册路由：统一记 not-ready，调用方跳过而不是报错
    return { ok: false, error: { code: 'not-ready', message: '网关尚未就绪' } }
  }
  const payload = body === undefined ? '' : JSON.stringify(body)
  const req = {
    method,
    url: path,
    headers: { host: '127.0.0.1:3080', 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(payload)) },
    async *[Symbol.asyncIterator]() { if (payload !== '') yield Buffer.from(payload) },
  }
  const out = { status: 0, text: '' }
  const res = {
    writeHead(status) { out.status = status; return res },
    setHeader() { return res },
    end(chunk) { if (chunk !== undefined && chunk !== null) out.text += String(chunk); return res },
    write(chunk) { if (chunk !== undefined && chunk !== null) out.text += String(chunk); return true },
    on() { return res },
    once() { return res },
    emit() { return false },
  }
  let timer
  try {
    const work = Promise.resolve(target.handler(req, res))
    const guard = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), timeoutMs)
    })
    await Promise.race([work, guard])
    if (out.status >= 400) return { ok: false, error: { code: out.status, message: out.text.slice(0, 200) || '请求失败' } }
    let value = {}
    try { value = out.text === '' ? {} : JSON.parse(out.text) } catch { value = { raw: out.text } }
    return { ok: true, value }
  } catch (e) {
    return { ok: false, error: { code: 'exception', message: e instanceof Error ? e.message : String(e) } }
  } finally {
    clearTimeout(timer)
  }
}

/** 引擎刚启动时 model-pool 可能还没就绪：meoo 渠道失败就延迟重试，直到采到为止。 */
function scheduleMeooRetry(report, maxAttempts) {
  let attempt = 0
  const tryOnce = () => {
    attempt += 1
    scheduleRefresh().then(() => {
      report?.()
      const alive = snapshot.failed !== null && Array.isArray(snapshot.failed) && snapshot.failed.includes('meoo')
      if (alive && attempt < maxAttempts) setTimeout(tryOnce, 4000)
    }).catch(() => {
      if (attempt < maxAttempts) setTimeout(tryOnce, 4000)
    })
  }
  tryOnce()
}

const fmtAmount = (value) => {
  const n = Math.round(value)
  return n >= 10_000 ? `${(n / 10_000).toFixed(1)}万` : String(n)
}

const PROVIDER_LABEL = {
  // 渠道池：与 dsh-go 渠道页同名
  buddy: 'CodeBuddy (腾讯)',
  trae: 'TRAE (字节)',
  qodercn: 'Qoder (中国版)',
  loomy: 'Loomy (讯飞)',
  raccoon: 'Raccoon (商汤)',
  lobsterai: 'LobsterAI (有道)',
  codearts: 'CodeArts',
  minimax: 'MiniMax Code',
  zcode: 'ZCode (智谱)',
  cline: 'Cline',
  gemini: 'Gemini Code Assist',
  // 模型接入侧
  qwenwork: '千问办公',
  'qwenwork-intl': '千问办公·国际',
  meoo: 'Meoo 秒悟',
  lingxi: 'WPS 灵犀',
  scnet: 'SCNet',
  // 本地直连（不经 /api/jet-hub，见 lib/local-mkbz.mjs）
  monkeycode: 'MonkeyCode',
  baizhi: '百智云',
}
/** 渠道厂商副标题（模型接入卡片同款）。 */
const PROVIDER_VENDOR = { qwenwork: '千问', 'qwenwork-intl': '千问', meoo: '秒悟', lingxi: 'WPS', scnet: '国家超算', codearts: '华为云', buddy: '腾讯', trae: '字节', loomy: '讯飞', raccoon: '商汤', lobsterai: '有道', qodercn: 'Qoder', minimax: 'MiniMax', monkeycode: 'MonkeyCode', baizhi: '百智云' }
/** 不走 channel-pack 的渠道：登录/删除走各自接入页的路由。 */
const EXTERNAL_PROVIDERS = ['qwenwork', 'qwenwork-intl', 'meoo', 'lingxi', 'scnet']
/** 外部渠道里支持签到的（魔桥有签到接口；千问办公没有）。 */
const EXTERNAL_CHECKIN = ['meoo', 'lingxi']
/** 千问办公两个站点 → site 参数。 */
const QWENWORK_SITE = { qwenwork: 'cn', 'qwenwork-intl': 'intl' }
/** 卡片固定顺序（视图静态渲染用）。 */
const CARD_ORDER = ['qwenwork', 'qwenwork-intl', 'meoo', 'lingxi', 'scnet', 'codearts', 'buddy', 'trae', 'qodercn', 'loomy', 'raccoon', 'lobsterai', 'minimax', 'monkeycode', 'baizhi']
/** 渠道图标（模型接入式行首图标）。 */
const PROVIDER_ICON = { qwenwork: 'chat', 'qwenwork-intl': 'globe', meoo: 'coin', lingxi: 'summary', scnet: 'cloud', buddy: 'chat', codearts: 'code', lobsterai: 'bot', qodercn: 'model', raccoon: 'account', trae: 'terminal', loomy: 'sparkle', minimax: 'sparkle', zcode: 'code', cline: 'terminal', gemini: 'sparkle', monkeycode: 'bot', baizhi: 'cloud' }

/** 长条用的渠道短名：24 字上限，全名会把渠道名挤掉。 */
const PROVIDER_SHORT = {
  qwenwork: '千问',
  'qwenwork-intl': '千问·国际',
  meoo: 'Meoo',
  lingxi: '灵犀',
  scnet: 'SCNet',
  codearts: 'CodeArts',
  buddy: 'CodeBuddy',
  workbuddy: 'WorkBuddy',
  trae: 'TRAE',
  qodercn: 'Qoder',
  loomy: 'Loomy',
  raccoon: 'Raccoon',
  lobsterai: 'LobsterAI',
  minimax: 'MiniMax',
  cline: 'Cline',
  gemini: 'Gemini',
  zcode: 'ZCode',
}

/** 长条只有 24 字：超了就退回不带渠道的短版。 */
const fit = (text, fallback) => ([...text].length <= 24 ? text : fallback)

/** 同一渠道同一自然日的积分包合并成一笔；上游给的是精确时刻，先归到日再合并。 */
function groupGrants() {
  const groups = new Map()
  for (const grant of snapshot.grants) {
    // expiresAt=0 表示上游没给到期日：单独归一组，不跟真实日期混
    const day = grant.expiresAt > 0 ? dayKey(grant.expiresAt) : 'none'
    const key = `${grant.source}|${day}`
    const current = groups.get(key) ?? { source: grant.source, expiresAt: grant.expiresAt, amount: 0 }
    if (grant.expiresAt > 0 && (current.expiresAt === 0 || grant.expiresAt < current.expiresAt)) {
      current.expiresAt = grant.expiresAt
    }
    current.amount += grant.amount
    groups.set(key, current)
  }
  // 未知到期日的排最后，有日期的按时间升序
  return [...groups.values()].sort((a, b) => {
    if (a.expiresAt === 0 && b.expiresAt === 0) return 0
    if (a.expiresAt === 0) return 1
    if (b.expiresAt === 0) return -1
    return a.expiresAt - b.expiresAt
  })
}

/** 详情面板的数据：表头提示、明细行、页脚。视图用绑定取值，刷新时只更新数据。 */
function buildData(locale) {
  const en = String(locale).startsWith('en')
  const now = Date.now()
  const groups = groupGrants()
  const login = readPoolLoginState()
  const ext = readExternalChannels()
  const loginMerged = {
    providers: [...login.providers, ...ext.providers].sort((a, b) => b.enabled - a.enabled || b.total - a.total),
    rows: [...login.rows, ...ext.rows],
  }
  const signin = readAutoCheckinState()
  const packExpiry = readPackExpiryMap()
  // 账号数只算面板真的会展示的渠道（CARD_ORDER）。账号池里可能有
  // monkeycode / opencode / baizhi 这类本面板没有渠道卡的账号，算进来会
  // 出现「顶部 30 个账号，列表加起来只有 25 个」的错位，用户看到的就是数字不对。
  const visibleRows = loginMerged.rows.filter((r) => CARD_ORDER.includes(r.provider))
  const totalAccounts = visibleRows.length
  // 「已登录」按真实状态算：本地 enabled + token 未过期 + 本轮采集没判失效
  const enabledAccounts = visibleRows.filter((r) => {
    if (r.enabled !== true) return false
    const exp = packExpiry.get(r.accountId)
    if (exp !== undefined && exp <= Date.now()) return false
    return authByAccount.get(r.accountId)?.state !== 'expired'
  }).length
  // 模型接入式：渠道一行一组，点开看该渠道的账号明细
  const providerRows = loginMerged.providers.map((p) => {
    const expanded = activeProvider === p.provider
    return {
      title: PROVIDER_LABEL[p.provider] ?? p.provider,
      subtitle: `${p.enabled}/${p.total} ${en ? 'accounts' : '个号'}`,
      trailing: expanded ? '▾' : '▸',
      icon: PROVIDER_ICON[p.provider] ?? 'server',
      ...(p.enabled === 0 ? { tone: 'bad' } : {}),
      action: { id: 'toggle-provider', args: { provider: p.provider } },
    }
  })
  // 账号显示在所属渠道行正下方：列表按展开位置切成三段
  const expandAt = activeProvider === null ? -1 : providerRows.findIndex((r) => r.action.args.provider === activeProvider)
  const beforeRows = expandAt < 0 ? providerRows : providerRows.slice(0, expandAt)
  const activeRow = expandAt < 0 ? [] : [providerRows[expandAt]]
  const afterRows = expandAt < 0 ? [] : providerRows.slice(expandAt + 1)
  // 模型接入式卡片：每渠道一个 list 组件（items 绑 data.card_<p>）
  const provMap = {}
  for (const p of loginMerged.providers) provMap[p.provider] = p
  const creditsByProvider = {}
  const creditsByAccount = {}
  const percentByProvider = new Set()
  const percentByAccount = new Set()
  // ── 渠道页口径：账号/渠道的**总余额**，不看 30 天窗口。
  // 积分页有自己的一套（soonGrants / byAccount，按到期日筛窗口），
  // 两个面板各算各的，不共用汇总——之前共用一份，改一边另一边就崩。
  for (const g of snapshot.grants) {
    creditsByProvider[g.source] = (creditsByProvider[g.source] ?? 0) + g.amount
    if (g.percent === true) percentByProvider.add(g.source)
    if (g.accountId !== undefined && g.accountId !== '') {
      creditsByAccount[g.accountId] = (creditsByAccount[g.accountId] ?? 0) + g.amount
      if (g.percent === true) percentByAccount.add(g.accountId)
    }
  }
  /** 积分文本：百分比额度显示「剩 62%」，其余显示「剩 1.3万 分」。 */
  const creditText = (value, isPercent) => isPercent
    ? `${en ? 'left' : '剩'} ${Math.round(value)}%`
    : `${en ? 'left' : '剩'} ${fmtAmount(value)}${en ? '' : ' 分'}`
  /** 有余额接口但当前为 0 的渠道也要显示「剩 0 分」，不能留空像没接一样。 */
  const hasBalanceApi = (p) => ['meoo', 'lingxi', 'qwenwork', 'qwenwork-intl', 'raccoon', 'qodercn', 'trae', 'lobsterai', 'loomy', 'codearts', 'buddy', 'minimax'].includes(p)
  /** 账号行：有凭证且该渠道有余额接口就显示积分（哪怕是 0）。 */
  const accountHasApi = (accountId) => {
    if (!accountId) return false
    const p = accountId.split(':')[0]
    if (hasBalanceApi(p)) return true
    // channel-pack 账号是裸 id（buddy-xxx），取前缀匹配
    return hasBalanceApi(p.replace(/-.*$/, ''))
  }
  const cardRows = {}
  for (const p of CARD_ORDER) {
    const prov = provMap[p] ?? { total: 0, enabled: 0 }
    const expanded = activeProvider === p
    const credit = creditsByProvider[p]
    // 副标题：账号数 + 登录态（采集判定出的失效账号数，跟模型接入一致）
    const bits = [`${en ? 'accounts' : '账号'} ${prov.enabled}/${prov.total}`]
    const expiredCount = (loginMerged.rows ?? []).filter((r) => {
      if (r.provider !== p) return false
      const exp = packExpiry.get(r.accountId)
      if (exp !== undefined) return exp <= Date.now()
      return authByAccount.get(r.accountId)?.state === 'expired'
    }).length
    if (expiredCount > 0) bits.push(en ? `${expiredCount} expired` : `${expiredCount} 个登录失效`)
    // 渠道没展开时，它的提示不在视图里（提示挂在渠道块下面）。
    // 在卡片行副标题挂个短标记，不然用户点了操作看不到反馈。
    const own = pendingNotice(p) ?? loginNoticeText(p)
    if (own !== '') bits.push(own.length > 18 ? `${own.slice(0, 18)}…` : own)
    // 积分放 trailing（最醒目的位置）；展开箭头挪到标题前面，
    // 这样展开/收起时积分也一直可见（以前一展开 trailing 就变成 ▾，积分消失）。
    // 0 分也要显示「剩 0 分」：Qoder 这种全 0 渠道以前整行右侧空白，
    // 看起来像采集坏了。只有「采集失败、本轮没拿到值」才留空。
    const creditTrail = unlimitedProviders.has(p)
      ? (en ? 'unlimited' : '无限')
      : credit !== undefined && (credit > 0 || hasBalanceApi(p))
        ? creditText(credit, percentByProvider.has(p))
        : prov.enabled > 0 ? '' : (en ? 'off' : '未接入')
    cardRows[p] = [{
      title: `${expanded ? '▾ ' : (prov.enabled > 0 ? '▸ ' : '')}${PROVIDER_LABEL[p] ?? p}`,
      subtitle: `${(PROVIDER_LABEL[p] ?? '').includes('(') ? '' : `${PROVIDER_VENDOR[p] ?? ''} · `}${bits.join(' · ')}${prov.enabled > 0 ? (en ? ' · on' : ' · 已接入') : ''}`,
      ...(creditTrail !== '' ? { trailing: creditTrail } : {}),
      icon: PROVIDER_ICON[p] ?? 'server',
      ...(prov.enabled === 0 || expiredCount > 0 ? { tone: 'bad' } : {}),
      action: { id: 'toggle-provider', args: { provider: p } },
    }]
  }
  // 账号行显示手机号：凭证里有完整号就用完整号；只有掩码（上游只回掩码的渠道）
  // 就显示掩码；没有手机号的（昵称型）保留昵称。
  const phoneOf = (() => {
    const map = new Map()
    try {
      const creds = readCredentials()
      for (const [key, c] of Object.entries(creds)) {
        if (c === null || typeof c !== 'object') continue
        const raw = String(c.phone ?? c.mobile ?? '')
        const nick = String(c.nickname ?? '')
        const id = readCredentialRefMap()[key]
        if (id === undefined) continue
        // 手机号形态宽松判定：完整号（13730452907）或任意星数掩码（137****2907 / 137******07）
        const looksPhone = (v) => /^1[3-9]?[0-9*]{8,10}$/.test(v) && /\d/.test(v)
        if (looksPhone(raw)) map.set(id, raw)
        else if (looksPhone(nick)) map.set(id, nick)
      }
    } catch { /* 读不到就全用昵称 */ }
    return map
  })()
  const accountsByProvider = {}
  for (const a of loginMerged.rows) {
    const selected = activeAccount !== null && a.accountId === activeAccount
    const hit = a.accountId === '' ? undefined : checkinByAccount.get(a.accountId)
    const today = fullDayKey(Date.now())
    const extLabel = a.external && a.external.label !== '' && a.external.day === today ? a.external.label : ''
    const hitFresh = hit !== undefined && hit !== null && (hit.day === today || Date.now() - hit.at < 30 * 60 * 1000)
    const list = accountsByProvider[a.provider] ?? []
    // 账号名后面跟剩余积分（和 meoo 渠道行同款）；签到标签降级到 trailing。
    const accCredit = creditsByAccount[a.accountId]
    const isUnlimited = unlimitedAccounts.has(a.accountId) || unlimitedByProvider.has(a.provider)
    // 0 分也要显示「剩 0 分」：只要该渠道有余额接口、本轮确实采到了值（哪怕 0），
    // 就画出来，避免「空白像没接/坏了」。采集失败时 accCredit 是 undefined，仍留空。
    const creditBit = isUnlimited
      ? (en ? 'unlimited' : '无限')
      : accCredit !== undefined && (accCredit > 0 || accountHasApi(a.accountId))
        ? creditText(accCredit, percentByAccount.has(a.accountId))
        : ''
    // 真实登录态：优先用采集时接口返回的 401/403，其次网关 error，
    // 最后才退回 state.json 的 enabled（那个只反映本地开关，上游吊销 token 时是过时的）
    const authHit = authByAccount.get(a.accountId)
    // 登录态：本轮采集结果（authByAccount）最权威——它直接反映接口 401/403；
    // 其次 token 有效期（pack 渠道），再次 externalAuthError（网关渠道标记）。
    // 之前账号行漏了 expired 分支，出现「渠道卡说失效、账号行还说启用」的矛盾。
    const expiryMs = packExpiry.get(a.accountId)
    let realState = ''
    if (authHit?.state === 'ok') realState = 'ok'
    else if (authHit?.state === 'expired') realState = 'expired'
    else if (expiryMs !== undefined) realState = expiryMs > Date.now() ? '' : 'expired'
    else if (a.externalAuthError === true) realState = 'expired'
    const stateBit = realState === 'expired'
      ? (en ? 'expired' : '登录失效')
      : realState === 'ok'
        ? (en ? 'active' : '已登录')
        : a.enabled ? (en ? 'enabled' : '启用') : (en ? 'disabled' : '停用')
    // 和「模型接入」一样：账号行右侧永远是积分（最重要），
    // 签到/领取结果降到副标题里，避免把积分挤走
    const checkinBit = hitFresh ? hit.label : (extLabel !== '' ? extLabel : '')
    list.push({
      title: `${selected ? '✓ ' : ''}${phoneOf.get(a.accountId.replace(`${a.provider}:`, '')) ?? phoneOf.get(a.accountId) ?? a.nickname}`,
      subtitle: [stateBit, checkinBit].filter((s) => s !== '').join(' · '),
      ...(creditBit !== '' ? { trailing: creditBit } : {}),
      ...(selected ? { tone: 'info' } : (realState === 'expired' || !a.enabled) ? { tone: 'bad' } : {}),
      ...(a.accountId === '' ? {} : { action: { id: 'select-account', args: { accountId: a.accountId, provider: a.provider } } }),
    })
    accountsByProvider[a.provider] = list
  }
  const activeAccounts = activeProvider !== null ? (accountsByProvider[activeProvider] ?? []) : []
  const loginSummary = totalAccounts === 0
    ? (en ? 'No accounts connected' : '渠道池没有账号')
    : enabledAccounts === totalAccounts
      ? (en ? `All ${totalAccounts} accounts logged in` : `全部 ${totalAccounts} 个账号已登录`)
      : (en ? `${enabledAccounts}/${totalAccounts} accounts logged in` : `${enabledAccounts}/${totalAccounts} 个账号已登录`)
  const loginTone = enabledAccounts === 0 ? 'bad' : enabledAccounts < totalAccounts ? 'warn' : 'good'
  // 渠道页顶部总积分：所有渠道余额合计（无限额度渠道不计入）。
  // 口径与各渠道行一致：qwenwork 这类 token 数按原数字加，不换算。
  const totalCredit = snapshot.grants.reduce((sum, g) => {
    if (unlimitedProviders.has(g.source)) return sum
    return sum + (Number.isFinite(g.amount) ? g.amount : 0)
  }, 0)
  const totalCreditText = en ? `Total ${fmtAmount(totalCredit)} credits` : `总积分 ${fmtAmount(totalCredit)} 分`
  const signedToday = typeof signin.lastDate === 'string' && signin.lastDate !== '' && signin.lastAt > 0
  // 「全部领取」的历史：连续天数 + 最近 3 天结果（渠道数/领取分），
  // 让用户一眼看出「是不是天天都在领」。
  const checkinHistory = readCheckinHistory()
  const streak = checkinStreak(checkinHistory)
  const recentRuns = checkinHistory.slice(0, 3).map((r) => {
    const bit = `${r.ok}/${r.total}`
    return `${String(r.day).slice(5)} ${bit}${Number(r.gained) > 0 ? ` +${r.gained}` : ''}`
  }).join(' · ')
  const checkinRows = [
    [en ? 'Checked today' : '今日签到', signedToday ? (en ? 'Yes' : '已签') : (en ? 'No' : '未签')],
    [en ? 'Streak' : '连续签到', streak > 0 ? (en ? `${streak} days` : `${streak} 天`) : (en ? '—' : '—')],
    [en ? 'Last result' : '最近结果', signin.lastResult || (en ? 'never run' : '尚未运行')],
    [en ? 'Claim history' : '领取历史', recentRuns || (en ? 'never claimed' : '还没领取过')],
  ]
  const base = {
    loginSummary,
    loginTone,
    totalCreditText,
    providerRows,
    beforeRows,
    cardRows,
    ...Object.fromEntries(CARD_ORDER.map((p) => [`card_${p}`, cardRows[p]])),
    activeRow,
    afterRows,
    activeProvider,
    activeProviderLabel: activeProvider !== null ? (PROVIDER_LABEL[activeProvider] ?? activeProvider) : '',
    activeAccounts,
    // 标题里的渠道名去掉：上面那行渠道卡已经写了，这里只标数量
    activeAccountsTitle: activeProvider === null ? '' : `账号（${activeAccounts.length}）`,
    // 标题行右侧：模型（n）▸ / 模型（n）▾
    modelsTrailing: activeProvider === null
      ? ''
      : `模型（${(modelsCache.get(activeProvider) ?? []).length}）${activeModels === activeProvider ? '▾' : '▸'}`,
    modelsExpanded: activeModels !== null && activeModels === activeProvider,
    // 账号区当前该显示什么：展开模型时换成模型行，否则账号行
    accountAreaItems: activeModels !== null && activeModels === activeProvider
      ? ((modelsCache.get(activeModels) ?? []).length === 0
        // 还没拉到：面板内自己给个占位，而不是弹底部「加载中」条
        ? [{ title: '正在读取模型清单…', tone: 'muted' }]
        : (modelsCache.get(activeModels) ?? []).map((m) => ({
        title: m.name === m.id ? m.id : m.name,
        subtitle: m.id === m.name ? undefined : m.id,
        trailing: m.enabled ? '已开' : '已关',
        ...(m.enabled ? {} : { tone: 'bad' }),
        action: { id: 'toggle-model', args: { provider: activeModels, modelId: m.id, enabled: m.enabled } },
      })))
      : activeAccounts,
    checkinRows,
    loginNotice: loginNoticeText(),
    // 操作提示（0.6.3）：以前放在整张列表最底部，展开的渠道在列表中间，
    // 操作完看不到提示。现在跟当前展开渠道走，显示在该渠道块的最下面；
    // 没有展开渠道时（如顶部「全部领取」）放页面顶部兜底。
    // 全局提示（全部领取、自动签到开关）放顶部；渠道自己的提示跟渠道走，
    // 显示在该渠道块最下面，操作完立刻能看到。
    channelNotices: activeProvider !== null ? buildNotices('channel', activeProvider) : [],
    /**
     * 「添加账号」后的两个登录入口。
     *
     * 只在点了添加账号、且渠道匹配、且 5 分钟内有效时给两行；否则空数组
     * （list 组件 items 为空就不渲染，等于自动收起）。
     */
    mkbzChoices: (() => {
      const p = mkbzChoice.provider
      if (p === '') return []
      // ⚠️ 不要求 activeProvider === p：那两行挂在**渠道块内**，而渠道块只在
      // 展开该渠道时渲染。若强制相等，恰好在别的渠道展开时点的「添加账号」
      // 就永远看不到那两行（现场：提示出了、按钮不出现）。
      // 放宽后它们会出现在所有渠道块里 —— 用下面的 channelNotice 提示指明归属。
      if (Date.now() - mkbzChoice.at > 5 * 60_000) return []
      return [
        {
          title: en ? 'Open in WeChat' : '用微信打开',
          subtitle: en ? 'Send to File Transfer, then tap the link' : '发给文件传输助手，点开登录；登录态落在微信里',
          icon: 'chat',
          action: { id: 'mkbz-open', args: { provider: p, how: 'wechat' } },
        },
        {
          title: en ? 'Open in browser' : '用浏览器打开',
          subtitle: en ? 'System browser picker' : '系统浏览器选择器（Via / 内置浏览器等）',
          icon: 'globe',
          action: { id: 'mkbz-open', args: { provider: p, how: 'browser' } },
        },
      ]
    })(),
    topNotices: buildNotices('global'),
    // 面板内提示条：只显示最近 60 秒内写入的那条
    notice: Date.now() - panelNotice.at < 60_000 ? panelNotice.text : '',
    // 短信登录（讯飞 Loomy）：面板里填手机号 → 收码 → 填码登录
    smsActive: smsFlow.stage !== '' && smsFlow.provider === activeProvider,
    smsStage: smsFlow.stage,
    smsPhoneHint: smsFlow.stage === 'code' ? `${smsFlow.phone} 已发送验证码` : '',
    smsPhone: '',
    smsCode: '', 
    noticeTone: panelNotice.tone,
    checkedToday: signedToday,
    checkinEnabled: signin.enabled === true,
    // 刷新按钮默认文案；有数据时会被 buildCreditTab 覆盖成「刷新 HH:MM」
    refreshLabel: '刷新',
  }
  if (groups.length === 0) {
    return {
      ...base,
      head: en ? 'No credit data yet' : '还没取到积分数据，稍后会自动重试',
      tone: 'info',
      columns: en ? ['Provider', 'Account', 'Expires', 'Credits'] : ['渠道', '账号', '到期', '积分'],
      rows: [],
      foot: en ? 'Credit packs do not carry over.' : '积分到期即作废，不结转。',
    }
  }
  // 提示条必须和下面的表**同一个窗口**（30 天），否则会出现
  // 「提示 7 天内 6269 分、表里却列 2.1 万」这种自相矛盾。
  // 只显示「快过期且还有分」的笔：0 分不占行，无到期日的滚动额度不进表
  const soonGrants = snapshot.grants.filter(
    (g) => g.expiresAt > 0 && g.amount > 0 && daysLeft(g.expiresAt, now) <= WINDOW_DAYS,
  )
  // 积分页只列「有明确到期日、30 天内到期、还有分」的笔——这些才是「将作废」的钱。
  // 无到期日的滚动额度（TRAE/Loomy/CodeBuddy/千问等）不写「作废」，只在渠道页显示总额。
  const soon = groups
    .filter((g) => g.expiresAt > 0 && g.amount > 0 && daysLeft(g.expiresAt, now) <= WINDOW_DAYS)
    .sort((a, b) => a.expiresAt - b.expiresAt)
  const soonTotal = soon.reduce((sum, g) => sum + g.amount, 0)
  // 笔数与下面表格的行数同口径（账号×到期日），别一个说 4 笔一个列 5 行
  const allTotal = groups.reduce((sum, g) => sum + g.amount, 0)
  const byAccount = new Map()
  for (const g of soonGrants) {
    const acc = typeof g.accountId === 'string' && g.accountId !== '' ? g.accountId : `${g.source}~default`
    const key = `${acc}|${g.expiresAt === 0 ? 'none' : dayKey(g.expiresAt)}`
    const cur = byAccount.get(key) ?? {
      source: g.source,
      accountId: typeof g.accountId === 'string' ? g.accountId : '',
      amount: 0,
      expiresAt: g.expiresAt,
    }
    cur.amount += g.amount
    // key 已含到期日（或 none），同组内 expiresAt 一致，无需再比较
    byAccount.set(key, cur)
  }

  const head = soon.length === 0
    ? (en
        ? `Nothing expires within ${WINDOW_DAYS} days`
        : `${WINDOW_DAYS} 天内没有要过期的积分`)
    : (soon[0].expiresAt === 0
        ? (en
          ? `${byAccount.size} pack(s) · ${fmtAmount(soonTotal)} credits total (rolling, no fixed expiry)`
          : `共 ${byAccount.size} 笔 ${fmtAmount(soonTotal)} 分（滚动额度，无固定到期日）`)
        : (en
        ? `${byAccount.size} pack(s) · ${fmtAmount(soonTotal)} credits expire within ${WINDOW_DAYS} days, soonest ${dayKey(soon[0].expiresAt)}`
        : `${WINDOW_DAYS} 天内 ${byAccount.size} 笔共 ${fmtAmount(soonTotal)} 分将作废，最近 ${dayKey(soon[0].expiresAt)}`))
  // 颜色只看「最紧急那笔」离 7 天/3 天还有多远
  const tone = soon.length === 0 || soon[0].expiresAt === 0
    ? 'good'
    : daysLeft(soon[0].expiresAt, now) <= BAD_DAYS ? 'bad' : daysLeft(soon[0].expiresAt, now) <= WARN_DAYS ? 'warn' : 'good'
  // 积分页：把**每个账号**在 30 天内要过期的额度各列一行（不是按渠道合并）。
  // 数据取自 snapshot.grants（那里带 accountId），groups 已按渠道+日期合并过，拿不到账号。
  // 一行 = 一个账号在**一个到期日**上的钱（和长条口径一致）。
  // 以前按账号合并全部日期、再配最早那天，会出现「1.4万 · 6 天」——
  // 1.4万 里只有一部分是 6 天后到期的，日期和金额对不上。
  // 账号 id → 昵称（渠道池与外部渠道各自有列表）
  const nickOf = new Map()
  for (const r of [...login.rows, ...ext.rows]) {
    if (r.accountId !== '') nickOf.set(r.accountId, r.nickname)
  }
  const accountRows = [...byAccount.values()]
    .sort((a, b) => {
      if (a.expiresAt === 0 && b.expiresAt === 0) return 0
      if (a.expiresAt === 0) return 1
      if (b.expiresAt === 0) return -1
      return a.expiresAt - b.expiresAt
    })
    .map((a) => {
      const providerLabel = PROVIDER_LABEL[a.source] ?? a.source
      const nick = nickOf.get(a.accountId) ?? a.accountId
      // 第三列直接写到期日（MM-DD），天数放括号里；日期与第四列金额严格同一天
      const dayCol = a.expiresAt === 0
        ? '—'
        : (en ? `${dayKey(a.expiresAt)} (${daysLeft(a.expiresAt, now)}d)` : `${dayKey(a.expiresAt)}（${daysLeft(a.expiresAt, now)} 天）`)
      return [
        providerLabel,
        nick === '' ? '—' : nick,
        dayCol,
        fmtAmount(a.amount),
      ]
    })
  const rows = accountRows
  const footBase = en
    ? `Each account expiring within ${WINDOW_DAYS} days.`
    : `按账号列出 ${WINDOW_DAYS} 天内要过期的额度。`
  // 显示「全量采集」的时间：分层后部分采集也会更新 at，用 at 会让人误以为
  // 所有渠道都刚刷过。fullAt 为 0（还没全量过）时退回 at。
  const hhmm = new Date(snapshot.fullAt || snapshot.at).toTimeString().slice(0, 5)
  const foot = footBase
  // 「更新于 HH:MM」挪到刷新按钮上（见 refreshLabel），表格脚注只留说明
  const refreshLabel = en ? `Refresh ${hhmm}` : `刷新 ${hhmm}`
  return {
    ...base,
    head,
    tone,
    columns: en ? ['Provider', 'Account', 'Expires', 'Credits'] : ['渠道', '账号', '到期', '积分'],
    rows,
    refreshLabel,
    foot,
  }
}

/** 长条文案：优先说最近要作废的那几笔。首次采集未完成时返回 null（不闪「暂无数据」）。 */
function buildText(locale) {
  const en = String(locale).startsWith('en')
  const now = Date.now()
  if (snapshot.at === 0) return null
  const days = groupGrants().filter((d) => typeof d.source === 'string' && d.source !== '' && d.amount > 0)
  if (days.length === 0) {
    return en ? { text: 'No credit data', tone: 'muted' } : { text: '暂无积分数据', tone: 'muted' }
  }
  // 布局维持原样：`渠道 日期 · 总额分`——日期是最早到期那天，
  // 金额是该渠道 30 天内到期的总额（与积分页表头同一个数）。
  const nearest = days[0]
  const remaining = daysLeft(nearest.expiresAt, now)
  const tone = remaining <= BAD_DAYS ? 'bad' : remaining <= WARN_DAYS ? 'warn' : 'good'
  const fullName = PROVIDER_LABEL[nearest.source] ?? nearest.source ?? ''
  const shortName = PROVIDER_SHORT[nearest.source] ?? fullName
  const day = nearest.expiresAt > 0 ? expiryLabel(nearest.expiresAt, now) : ''
  // 金额只算「这个日期到期」的那一笔，不叠加别的日期——
  // `12-08 · 1634分` 读作「12-08 到期 1634 分」，字字对应。
  const sameDay = days
    .filter((d) => d.source === nearest.source && d.expiresAt > 0 && dayKey(d.expiresAt) === dayKey(nearest.expiresAt))
    .reduce((sum, d) => sum + d.amount, 0)
  const amount = fmtAmount(sameDay > 0 ? sameDay : nearest.amount)
  const dayBit = day === '' ? (en ? 'no-expiry' : '无到期日') : day
  // 「金额 + 最早到期日」的顺序，日期明确写成「X 起」：
  // 以前写成「12-08 · 2.1万分」，会被读成「2.1万在 12-08 全过期」——
  // 实际是 2.1万分在 30 天内陆续到期，最早那笔是 12-08。
  const withFull = en ? `${fullName} ${dayBit} · ${amount}c` : `${fullName} ${dayBit} · ${amount}分`
  const withShort = en ? `${shortName} ${dayBit} · ${amount}c` : `${shortName} ${dayBit} · ${amount}分`
  const bare = en ? `${dayBit} · ${amount}c` : `${dayBit} · ${amount}分`
  const text = fit(withFull, fit(withShort, bare))
  return { text, tone }
}

async function runLocalMkbzCheckin(provider, who) {
  const creds = readCredentials()
  const refMap = mkbzRefMap()
  const prefix = `${provider.toUpperCase()}_ACCOUNT_`
  const entries = Object.entries(creds).filter(([key, credential]) =>
    key.startsWith(prefix) && credential !== null && typeof credential === 'object' && refMap[key] !== undefined)
  if (entries.length === 0) return { ok: false, text: `${who} 无账号` }
  const host = provider === 'baizhi' ? 'https://baizhi.cloud'
    : 'https://monkeycode-ai.com'
  let claimed = 0, already = 0, failed = 0, credit = 0
  const notes = []
  for (const [key, credential] of entries) {
    const accountId = refMap[key]
    const at = Date.now()
    const day = fullDayKey(at)
    if (!MKBZ.hasSession(credential)) {
      failed += 1
      checkinByAccount.set(accountId, { label: '未登录', at, day })
      notes.push('缺会话 cookie')
      continue
    }
    let outcome
    try {
      await throttleHost(hostOf(host)).catch(() => {})
      outcome = await MKBZ.claim(provider, credential, { warn: (m) => diag(`${provider} ${String(m).slice(0, 90)}`) })
    } catch (error) {
      outcome = { kind: 'failed', message: String(error?.message ?? error).slice(0, 60) }
    }
    if (outcome.kind === 'claimed') {
      claimed += 1
      credit += Number(outcome.credit ?? 0)
      checkinByAccount.set(accountId, { label: `+${Number(outcome.credit ?? 0)}`, at, day })
    } else if (outcome.kind === 'already-claimed') {
      already += 1
      checkinByAccount.set(accountId, { label: '已领', at, day })
    } else {
      failed += 1
      checkinByAccount.set(accountId, { label: '失败', at, day })
      diag(`签到失败 ${provider}/${accountId}: ${String(outcome.message ?? '').slice(0, 90)}`)
      notes.push(String(outcome.message ?? '').slice(0, 24))
    }
  }
  if (claimed === 0 && already === 0 && failed > 0) {
    return { ok: false, text: `${who} 签到失败：${notes[0] ?? '上游拒绝'}` }
  }
  const tail = notes.length > 0 ? `（${notes[0]}）` : ''
  return {
    ok: true,
    text: `${who} 签到：领 ${claimed}，已领 ${already}，败 ${failed}${credit > 0 ? `，+${Math.round(credit * 100) / 100} 分` : ''}${tail}`,
  }
}

async function runProviderCheckin(provider) {
  const who = PROVIDER_LABEL[provider] ?? provider
  if (provider === 'meoo' || provider === 'lingxi') {
    const r = await callWebRoute('/model-pool/checkin', 'POST', { provider }, 50_000).catch(() => ({ ok: false }))
    if (r?.ok !== true) {
      return { ok: false, text: `${who} 签到失败：${String(r?.error?.message ?? '').slice(0, 30)}` }
    }
    return { ok: true, text: `${who} 签到已执行` }
  }
  // MonkeyCode / 百智云：插件本地直连上游签到，不发 /api/jet-hub RPC。
  // 逐账号串行（同域名连续 PoW 容易触发风控），单号失败不中断整体 —— 与其它
  // 渠道 claimAll 的「单个失败不拖垮一批」语义一致。
  if (MKBZ.isLocalMkbzProvider(provider)) {
    return runLocalMkbzCheckin(provider, who)
  }
  const r = await callChannelPack('credits.claimAll', { provider }, 50_000).catch(() => ({ ok: false }))
  if (r?.ok !== true || r.value === undefined) {
    const message = String(r?.error?.message ?? '调用失败')
    return { ok: false, text: /不支持签到|无签到接口/.test(message) ? `${who} 不支持签到` : `${who} 签到失败：${message.slice(0, 30)}` }
  }
  const sm = r.value.summary ?? {}
  const now = Date.now()
  for (const item of Array.isArray(r.value.results) ? r.value.results : []) {
    const id = String(item?.accountId ?? '')
    if (id === '') continue
    const o = item.outcome ?? {}
    let label = '失败'
    if (o.kind === 'claimed') label = `+${Number(o.credit ?? 0)}`
    else if (o.kind === 'already-claimed') label = '已领'
    else if (o.kind === 'inactive') label = '未开启'
    checkinByAccount.set(id, { label, at: now, day: fullDayKey(now) })
  }
  return {
    ok: true,
    text: `${who} 签到：领 ${Number(sm.claimed ?? 0)}，已领 ${Number(sm.alreadyClaimed ?? 0)}，败 ${Number(sm.failed ?? 0)}${Number(sm.totalCredit ?? 0) > 0 ? `，+${sm.totalCredit} 分` : ''}`,
  }
}

export function apply(ctx) {
  PLUGIN_CTX = ctx
  // 自包含自举：魔桥/模型接入卸载后，由本插件 apply 固化副本接管全部功能。
  // 默认关闭（开关文件不存在时跳过），验证无误后再开启。
  void import('./self-contained.mjs')
    .then((m) => m.bootstrapSelfContained(ctx, diag))
    .catch((error) => diag(`self-contained 模块加载失败：${String(error?.message ?? error).slice(0, 120)}`))
  // 跨天自动签到自愈：channel-pack 自己的定时器只跑一次，过零点不会重排
  try {
    ctx.effect(() => startAutoCheckinWatchdog(diag), 'credit-expiry: 自动签到跨天看门狗')
  } catch { /* 老引擎没有 effect 时忽略 */ }
  // MonkeyCode / 百智云的模型侧本地接线：Jet Hub 停用或卸载后，这两家的模型
  // 会没人注册（从「选择模型」消失）。等 llm 就绪后延迟检测，两次都缺才补注册。
  try {
    ctx.inject(['llm'], (ictx) => {
      void import('./local-mkbz-llm.mjs')
        .then((m) => ctx.effect(
          () => m.startMkbzLlmBootstrap({
            ctx: ictx,
            log: diag,
            readCredentials,
            stateFile: MKBZ_POOL_STATE,
            // 消耗顺序文件：切换写它、模型槽位读它（同一个路径必须一致）
            orderFile: join(HOME, 'channel-hub', 'account-order.json'),
          }),
          'credit-expiry: MonkeyCode/百智云 模型本地接线',
        ))
        .catch((error) => diag(`mkbz-llm 模块加载失败：${String(error?.message ?? error).slice(0, 120)}`))
    })
  } catch { /* 老引擎没有 llm/inject 时忽略 */ }
  // connection 服务必须 inject 声明后才允许访问；就绪前按需走 ctx.get
  try { ctx.inject(['connection'], () => { diag(`connection 服务已就绪，渠道池后端=${detectPackBackend() ?? '未探测到'}`) }) } catch { /* 老引擎无此服务 */ }
  ctx.inject(['dshGo'], (ctx) => {
    ctx.dshGo.strip('expiry', (scope, emit, caps) => {
      const push = () => {
        try {
          const value = buildText(caps.locale)
          if (value !== null) emit(value)
        } catch {
          // 视图数据异常时静默，不影响输入框
        }
      }
      push()
      scheduleRefresh().then(() => {
        push()
        // 引擎刚启动时 meoo 采集可能失败（model-pool 未就绪），定向重试到出现为止
        if (Array.isArray(snapshot.failed) && snapshot.failed.includes('meoo')) {
          scheduleMeooRetry(push, 5)
        }
      })

      // 分层采集：10 分钟内直接用快照，只推缓存不碰上游；超过才真正重采。
      // 以前这里每 30 秒全量重采一次，19 个账号串行 25 秒，等于一直在请求。
      const tick = setInterval(() => {
        if (Date.now() - (snapshot.fullAt || 0) < STRIP_TTL_MS) {
          push()
          return
        }
        scheduleRefresh().then(() => push()).catch(() => {})
      }, TICK_MS)
      return () => {
        clearInterval(tick)
      }
    })

/**
 * 本地签到：MonkeyCode（国内/国际）与百智云，逐账号直连上游，不经 /api/jet-hub。
 *
 * ⚠️ 三条与其它渠道对齐的行为：
 *   1. 逐账号**串行** —— PoW 求解吃 CPU，且同域名连续写请求易触发风控；
 *   2. 单号失败**不中断**整体，失败原因进汇总文案；
 *   3. 结果按 accountId 写进 checkinByAccount，账号行显示「+N / 已领 / 失败」，
 *      与 claimAll 那条路径的展示完全一致。
 *
 * 域名节流复用 throttleHost：与余额采集共享同一份冷却状态。
 */

/**
 * 跑单个渠道签到：meoo/lingxi 走 model-pool web route，其余走 channel-pack credits.claimAll。
 * 手动「一键领取」与开启自动签到后的批量重签共用这一条路径。
 * @returns {Promise<{ok: boolean, text: string}>}
 */

    // 点长条打开详情：视图走数据绑定，打开时重取一次，避免看到 30 分钟前的旧账
    ctx.dshGo.panel('detail', {
      view: (scope, caps) => {
        const en = String(caps.locale).startsWith('en')
        // 顶部横向标签：积分 / 渠道，点一个换一屏
        const tabs = {
          type: 'actions',
          items: [
            { label: en ? 'Credits' : '积分', action: 'tab-credit', style: activeTab === 'credit' ? 'primary' : 'plain', icon: 'coin' },
            { label: en ? 'Channels' : '渠道', action: 'tab-channel', style: activeTab === 'channel' ? 'primary' : 'plain', icon: 'group' },
          ],
        }
        // 自动签到开关：图标即时切换（对勾=开，叉=关），文案不带开关字样
        const autoOn = autoCheckinOn === null ? readAutoCheckinState().enabled === true : autoCheckinOn
        const autoLabel = en ? 'Auto check-in' : '自动签到'
        const creditTab = [
          { type: 'callout', text: { $: 'data.head' }, tone: { $: 'data.tone' } },
          {
            type: 'actions',
            items: [
              { label: { $: 'data.refreshLabel' }, action: 'refresh', icon: 'replay' },
            ],
          },
          { type: 'table', columns: { $: 'data.columns' }, rows: { $: 'data.rows' } },
          { type: 'text', text: { $: 'data.foot' }, tone: 'muted' },
        ]
        const channelTab = [
          { type: 'text', text: { $: 'data.loginSummary' }, tone: { $: 'data.loginTone' } },
          // 总积分：所有渠道余额合计（无限额度渠道不计入）
          { type: 'text', text: { $: 'data.totalCreditText' }, tone: 'muted' },
          // 没展开渠道时（如顶部「全部领取」）提示放这里，避免跑到列表最底部看不见
          { type: 'list', items: { $: 'data.topNotices' } },
          // 第一行：自动签到 + 全部领取（两个同宽并排）
          {
            type: 'actions',
            items: [
              { label: autoLabel, action: 'toggle-auto-checkin', style: 'plain', icon: autoOn ? 'check' : 'close' },
              { label: en ? 'Claim all' : '全部领取', action: 'checkin-all', style: 'plain', icon: 'gift' },
            ],
          },
          // 第二行：全量刷新单独一行，避免和上面两个高频按钮挤在一起误点
          {
            type: 'actions',
            items: [
              { label: en ? 'Refresh all' : '全部刷新', action: 'refresh', style: 'plain', icon: 'replay' },
            ],
          },
          // 渠道分组行：点一组展开该渠道的账号（模型接入列表的样子）
          ...CARD_ORDER.flatMap((p) => {
            const card = { type: 'list', items: { $: `data.card_${p}` } }
            if (activeProvider !== p) return [card]
            const canCheckin = CHECKIN_PROVIDERS.has(p)
            return [
              card,
              {
                // 标题行：左边「账号（n）」，右边小字「模型（n）▸」——点整行切换。
                // 展开模型时账号列表整个收起来，只留模型，避免两坨列表挤在一起。
                type: 'list',
                items: [{
                  title: { $: 'data.activeAccountsTitle' },
                  trailing: { $: 'data.modelsTrailing' },
                  action: { id: 'toggle-models', args: { provider: p } },
                }],
              },
              // 内容由 data.accountAreaItems 决定：展开模型给模型行，否则给账号行。
              // 不能在这里写 activeModels 三元——patch 只换 data，不重建视图结构。
              { type: 'list', items: { $: 'data.accountAreaItems' } },
              // 第一行：添加账号 + 删除选中；第二行：一键领取（部分渠道没有签到接口时不显示）
              {
                type: 'actions',
                items: [
                  { label: en ? 'Add account' : '添加账号', action: { id: 'login-provider', args: { provider: p } }, icon: 'qr' },
                  { label: en ? 'Delete sel.' : '删除选中', action: { id: 'account-delete', args: { provider: p, accountId: activeAccount } }, icon: 'trash' },
                ],
              },
              ...(canCheckin
                ? [{
                  type: 'actions',
                  items: [{ label: en ? 'Check in' : '一键领取', action: { id: 'provider-checkin', args: { provider: p } }, icon: 'gift' }],
                }]
                : []),
              // 「添加账号」→ 微信 / 浏览器 两个入口（点完自动收起）
              { type: 'list', items: { $: 'data.mkbzChoices' } },
              // 操作提示：贴在这个渠道块的最下面，操作完立刻能看到
              { type: 'list', items: { $: 'data.channelNotices' } },
            ]
          }),
          { type: 'keyValue', items: { $: 'data.checkinRows' } },
        ]
        return {
          type: 'stack',
          title: en ? 'Channel Hub' : '渠道聚合',
          children: [tabs, ...(activeTab === 'channel' ? channelTab : creditTab)],
        }
      },
      data: (scope, emit, caps) => {
        panelEmit = emit
        panelLocale = caps.locale
        emit(buildData(caps.locale))
        const refreshNow = (req) => scheduleRefresh(req)
          .then(() => emit(buildData(caps.locale)))
          .catch(() => {})
        void harvestAutoDetail().catch(() => {})
        // 打开面板：快照 3 分钟内直接用；过期了才采。
        // 渠道页展开了某个渠道时只补这一个，积分页/渠道总览才全量。
        const stale = Date.now() - (snapshot.at || 0) >= PANEL_OPEN_TTL_MS
        const fullStale = Date.now() - (snapshot.fullAt || 0) >= FULL_ROTATE_MS
        if (stale || fullStale) {
          const only = !fullStale && activeTab === 'channel' && activeProvider !== null
            ? { providers: new Set([activeProvider]) }
            : null
          refreshNow(only)
        }
        // 分层刷新：展开渠道只采该渠道；每 30 分钟仍做一次全量轮转，
        // 否则一直展开同一个渠道时其它渠道的余额永远不会更新。
        const panelTimer = setInterval(() => {
          void harvestAutoDetail().catch(() => {})
          const fullStale = Date.now() - (snapshot.fullAt || 0) >= FULL_ROTATE_MS
          if (activeProvider !== null && !fullStale) {
            refreshNow({ providers: new Set([activeProvider]) })
            return
          }
          if (!fullStale) return
          refreshNow(null)
        }, PANEL_REFRESH_MS)
        // 引擎刚启动时 meoo 采集可能失败（model-pool 未就绪），定向重试到出现为止
        if (Array.isArray(snapshot.failed) && snapshot.failed.includes('meoo')) {
          scheduleMeooRetry(() => emit(buildData(caps.locale)), 5)
        }
        return () => {
          clearInterval(panelTimer)
          if (panelEmit === emit) panelEmit = null
        }
      },
      actions: {
        'tab-switch': (scope, event) => {
          const v = String(event?.value ?? event?.value?.value ?? '')
          if (v === 'credit' || v === 'channel') activeTab = v
          return { refresh: true, patch: buildData(event.locale) }
        },
        'tab-credit': (scope, event) => {
          activeTab = 'credit'
          return { refresh: true }
        },
        'tab-channel': (scope, event) => {
          activeTab = 'channel'
          return { refresh: true }
        },
        // 手动刷新：真的重采一次数据再重绘，而不是只 {refresh:true} 重画旧快照。
        // 面板另有 20 秒定时采集，但用户点「刷新」就是想立刻看到最新余额。
        refresh: (scope, event) => {
          void scheduleRefresh().then(refreshPanel).catch(() => {})
          return { refresh: true }
        },
        // 点渠道名登录新号：同步发起 account.create，3 秒窗口内把授权链接交给浏览器
        // 渠道行：点一下展开/收起该渠道的账号明细
        'toggle-provider': (scope, event) => {
          const provider = String(event?.value?.provider ?? event?.value?.args?.provider ?? '')
          activeProvider = activeProvider === provider ? null : provider
          // 换渠道就收起模型清单，避免上一个渠道的模型挂在新渠道下面
          if (activeModels !== activeProvider) activeModels = null
          // 展开即后台预取模型数，「模型（N）」立刻有真实值
          if (activeProvider !== null) void preloadModels(activeProvider)
          // 展开即后台预取授权链接，点「登录新号」时可同步直跳浏览器
          if (activeProvider !== null && LOGIN_OPTIONS.some(([id]) => id === activeProvider)) void warmLogin(activeProvider).catch(() => {})
          if (activeProvider !== null && EXTERNAL_PROVIDERS.includes(activeProvider)) void warmExternalLogin(activeProvider).catch(() => {})
          // 展开时默认选中该渠道第一个账号；收起清选中与删除确认
          const allRows = [...readPoolLoginState().rows, ...readExternalChannels().rows]
          activeAccount = activeProvider === null ? null : (allRows.find((a) => a.provider === activeProvider && a.accountId !== '')?.accountId ?? null)
          deleteArm = null
          return { refresh: true, patch: buildData(event.locale) }
        },
        'select-account': (scope, event) => {
          const accountId = String(event?.value?.accountId ?? '')
          const provider = String(event?.value?.provider ?? '')
          if (accountId === '') {
            note('该账号没有可操作的 id', 'warn', provider || activeProvider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          activeAccount = activeAccount === accountId ? null : accountId
          deleteArm = null
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 渠道签到：只跑当前展开渠道的 credits.claimAll（与开启自动签到后的重签共用路径）
        'provider-checkin': (scope, event) => {
          const provider = String(event?.value?.provider ?? activeProvider ?? '')
          if (!CHECKIN_PROVIDERS.has(provider)) {
            note('该渠道不支持签到', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          // 面板内先显示进度，跑完再写结果（底部 toast 会被弹框挡住）
          note(`${PROVIDER_LABEL[provider] ?? provider} 签到中…`, 'info', provider)
          void (async () => {
            const r = await runProviderCheckin(provider)
            note(r.text, r.ok ? 'good' : 'bad', provider)
            if (r.ok) await scheduleRefresh().catch(() => {})
            refreshPanel()
          })()
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 全部渠道一键领取：只跑「已接入 + 支持签到」的渠道，按 CARD_ORDER 串行，
        // 不额外并发（各渠道内部已有 2.5 秒同域名节流）。结果写进插件自己的
        // channel-hub/checkin-history.json，面板顶部显示连续天数与最近 3 天。
        'checkin-all': (scope, event) => {
          if (checkinAllInflight || rerunInflight) {
            note('正在领取，请稍候', 'info')
            return { refresh: true, patch: buildData(event.locale) }
          }
          checkinAllInflight = true
          note('正在领取全部渠道…')
          void (async () => {
            try {
              const rows = [...readPoolLoginState().rows, ...readExternalChannels().rows]
              const connected = new Set(rows.filter((r) => r.accountId !== '').map((r) => r.provider))
              const targets = CARD_ORDER.filter((p) => CHECKIN_PROVIDERS.has(p) && connected.has(p))
              const results = []
              for (const provider of targets) {
                const r = await runProviderCheckin(provider)
                results.push({ provider, ...r })
                diag(`全部领取：${PROVIDER_LABEL[provider] ?? provider} ${r.ok ? 'ok' : 'fail'} ${String(r.text).slice(0, 60)}`)
              }
              let gained = 0
              let already = 0
              let failedCount = 0
              for (const r of results) {
                const g = /\+([\d.]+)\s*分/.exec(r.text)
                if (g !== null) gained += Number(g[1])
                const a = /已领\s*(\d+)/.exec(r.text)
                if (a !== null) already += Number(a[1])
                const f = /败\s*(\d+)/.exec(r.text)
                if (f !== null) failedCount += Number(f[1])
              }
              const ok = results.filter((r) => r.ok)
              const bad = results.filter((r) => !r.ok)
              if (results.length > 0) {
                recordCheckinRun({
                  at: Date.now(),
                  day: fullDayKey(Date.now()),
                  total: results.length,
                  ok: ok.length,
                  bad: bad.length,
                  gained,
                  already,
                  failed: failedCount,
                  targets: results.map((r) => ({ provider: r.provider, ok: r.ok })),
                })
              }
              const summary = results.length === 0
                ? '没有已接入且支持签到的渠道'
                : bad.length === 0
                  ? `全部领取完成：${results.length} 个渠道${gained > 0 ? `，+${gained} 分` : ''}${already > 0 ? `，${already} 个已领` : ''}`
                  : `全部领取：${ok.length}/${results.length} 成功${gained > 0 ? `，+${gained} 分` : ''}；失败 ${bad.length} 个：${bad.slice(0, 2).map((r) => `${PROVIDER_LABEL[r.provider] ?? r.provider} ${String(r.text).replace(/^[^：]*：/, '').slice(0, 16)}`).join('；')}`
              note(summary, results.length === 0 ? 'info' : bad.length === 0 ? 'good' : 'warn')
              await scheduleRefresh().catch(() => {})
              refreshPanel()
            } finally {
              checkinAllInflight = false
            }
          })()
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 自动签到开关：先本地翻转并立刻重绘图标（对勾/叉），后台落库，失败回滚；
        // 开启时顺手把面板里所有可签到渠道再签一遍（今天已签的会回「已领」，零副作用）。
        'toggle-auto-checkin': (scope, event) => {
          const current = autoCheckinOn === null ? readAutoCheckinState().enabled === true : autoCheckinOn
          const next = !current
          autoCheckinOn = next
          void callChannelPack('usage.autoCheckin', { enabled: next }, 10_000)
            .then((r) => {
              if (r?.ok === true) {
                const st = r.value?.autoCheckin
                if (st && typeof st.enabled === 'boolean') autoCheckinOn = st.enabled
              } else {
                autoCheckinOn = current
                diag(`自动签到切换失败：${String(r?.error?.message ?? '').slice(0, 80)}`)
              }
            })
            .catch(() => { autoCheckinOn = current })
            .finally(() => refreshPanel())
          note(next ? '自动签到已开启' : '自动签到已关闭', next ? 'good' : 'info')
          if (next && !rerunInflight) {
            rerunInflight = true
            note('自动签到已开启，正在重签可签到渠道…')
            void (async () => {
              const targets = CARD_ORDER.filter((p) => CHECKIN_PROVIDERS.has(p))
              const results = []
              for (const p of targets) {
                const r = await runProviderCheckin(p)
                results.push(r)
                diag(`自动签到开启重签：${PROVIDER_LABEL[p] ?? p} ${r.ok ? 'ok' : 'fail'}`)
              }
              const failed = results.filter((r) => !r.ok)
              note(failed.length === 0
                ? `重签完成：${results.length} 个渠道全部签到（已领的按已领计）`
                : `重签完成：${results.length - failed.length}/${results.length} 成功，${failed.length} 个失败：${failed.map((r) => r.text.slice(0, 24)).join('；')}`,
                failed.length === 0 ? 'good' : 'warn')
              await scheduleRefresh().catch(() => {})
              refreshPanel()
              rerunInflight = false
            })().catch(() => { rerunInflight = false })
          }
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 删除选中账号：10 秒内二次确认，走延后结果
        'account-delete': (scope, event) => {
          const accountId = String(event?.value?.accountId ?? activeAccount ?? '')
          const provider = String(event?.value?.provider ?? activeProvider ?? '')
          if (accountId === '') {
            note('先点一个账号', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          const nick = readExternalChannels().rows.find((a) => a.accountId === accountId)?.nickname
            ?? readPoolLoginState().rows.find((a) => a.accountId === accountId)?.nickname
            ?? accountId
          if (deleteArm?.accountId !== accountId || Date.now() - deleteArm.at > 10_000) {
            deleteArm = { accountId, at: Date.now() }
            note(`再点一次确认删除「${nick}」`, 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          deleteArm = null
          // 不用 pending：面板内显示「删除中…」，跑完写结果
          note(`正在删除「${nick}」…`, 'info', provider)
          void (async () => {
            const external = EXTERNAL_PROVIDERS.find((p) => accountId.startsWith(`${p}:`))
            let r
            try {
              if (external === 'meoo' || external === 'lingxi' || external === 'scnet') {
                r = await callWebRoute('/model-pool/account/remove', 'POST', { provider: external, id: accountId.slice(external.length + 1) }, 20_000)
              } else if (external === 'qwenwork' || external === 'qwenwork-intl') {
                const site = QWENWORK_SITE[external] ?? 'cn'
                r = await callWebRoute(`/plugins/dsh-qwenwork-connect/logout?site=${site}`, 'POST', {}, 20_000)
              } else if (MKBZ.isLocalMkbzProvider(providerOfAccount(accountId))) {
                // MonkeyCode / 百智云：账号**由凭据键决定**（见 readMkbzPoolAccounts），
                // 所以删号 = unset 那个凭据键；顺带把池文件里的条目也清掉
                // （留着会让 Jet Hub 那边看到幽灵账号）。
                //
                // ⚠️ 走 `ctx.credentials.unset`：那是凭据插件自己的写入口，
                // 它会正确地落盘 .credentials.yaml 并广播引用更新事件 ——
                // 直接改文件会绕过它的内存态，下次它回写就把删除冲掉
                // （现场：手工删了键，引擎一续期别的渠道又写回来）。
                const ref = credentialRefOfAccount(accountId)
                if (ref === '') {
                  r = { ok: false, error: { message: '找不到该账号对应的凭据键' } }
                } else {
                  await credentialsService()?.unset?.(ref)
                  MKBZ.deleteAccount(accountId, MKBZ_POOL_STATE)
                  r = { ok: true }
                }
              } else {
                r = await callChannelPack('account.delete', { accountId }, 10_000)
              }
            } catch (error) {
              r = { ok: false, error: { message: String(error?.message ?? error) } }
            }
            if (r?.ok !== true) {
              note(`删除失败：${String(r?.error?.message ?? '').slice(0, 30)}`, 'bad', provider)
            } else {
              activeAccount = null
              await scheduleRefresh().catch(() => {})
              note(`已删除「${nick}」`, 'good', provider)
            }
            refreshPanel()
          })()
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 短信登录（讯飞）：入口按钮在「添加账号」那一行旁边
        'sms-start': (scope, event) => {
          const provider = String(event?.value?.provider ?? activeProvider ?? '')
          if (provider !== 'loomy') {
            note('该渠道暂不支持面板内短信登录', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          // 短信登录也要先建一个账号占位，拿到 accountId 才能提交验证码
          note('正在准备短信登录…', 'info', provider)
          void (async () => {
            try {
              const r = await callChannelPack('account.create', { provider }, 20_000)
              const accountId = r?.ok === true && typeof r.value?.accountId === 'string' ? r.value.accountId : ''
              if (accountId === '') {
                note('准备短信登录失败：拿不到账号 id', 'bad', provider)
              } else {
                smsFlow = { provider, accountId, phone: '', stage: 'phone', at: Date.now() }
                note('输入手机号后点「发送验证码」', 'info', provider)
                startLoginPolling(provider, accountId)
              }
            } catch (error) {
              note(`准备短信登录失败：${String(error?.message ?? error).slice(0, 40)}`, 'bad', provider)
            }
            refreshPanel()
          })()
          return { refresh: true, patch: buildData(event.locale) }
        },
        'sms-cancel': (scope, event) => {
          const cancelProvider = String(event?.value?.provider ?? smsFlow.provider ?? '')
          smsFlow = { provider: '', accountId: '', phone: '', stage: '', at: 0 }
          note('已取消短信登录', 'info', cancelProvider)
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 发验证码
        'sms-send': (scope, event) => {
          const provider = String(event?.value?.provider ?? '')
          const phone = String(event?.value?.phone ?? '').replace(/\s/g, '')
          if (!/^1[3-9]\d{9}$/.test(phone)) {
            note('手机号要 11 位', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          if (smsFlow.accountId === '') {
            note('先点「短信登录」', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          note('正在发送验证码…', 'info', provider)
          void (async () => {
            try {
              const r = await callChannelPack('login.sendSms', { provider, accountId: smsFlow.accountId, phone }, 30_000)
              if (r?.ok !== true) {
                note(`发送失败：${String(r?.error?.message ?? '未知错误').slice(0, 40)}`, 'bad', provider)
              } else {
                smsFlow = { ...smsFlow, phone, stage: 'code', at: Date.now() }
                note('验证码已发送，填进去点登录', 'info', provider)
              }
            } catch (error) {
              note(`发送失败：${String(error?.message ?? error).slice(0, 40)}`, 'bad', provider)
            }
            refreshPanel()
          })()
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 提交验证码
        'sms-submit': (scope, event) => {
          const provider = String(event?.value?.provider ?? '')
          const code = String(event?.value?.code ?? '').trim()
          if (code === '') {
            note('填一下验证码', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          note('正在登录…', 'info', provider)
          void (async () => {
            try {
              const r = await callChannelPack('login.submitSms', { provider, accountId: smsFlow.accountId, code }, 40_000)
              const v = r?.ok === true ? r.value : null
              if (v?.done === true) {
                smsFlow = { provider: '', accountId: '', phone: '', stage: '', at: 0 }
                note('登录成功，账号已回填', 'good', provider)
                await refreshAfterLogin(provider)
              } else {
                note(`登录失败：${String(v?.error ?? r?.error?.message ?? '未知错误').slice(0, 40)}`, 'bad', provider)
              }
            } catch (error) {
              note(`登录失败：${String(error?.message ?? error).slice(0, 40)}`, 'bad', provider)
            }
            refreshPanel()
          })()
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 展开/收起模型清单：展开时拉一次（带缓存），再点关闭
        'toggle-models': (scope, event) => {
          const provider = String(event?.value?.provider ?? activeProvider ?? '')
          if (provider === '') {
            note('先选一个渠道', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          if (activeModels === provider) {
            activeModels = null
            return { refresh: true, patch: buildData(event.locale) }
          }
          activeModels = provider
          // 不用 pending：pending 会弹屏幕底部那条「加载中…」黑条，正好被面板挡住。
          // 改成面板内自己显示「加载中」，拉完再重绘一次。
          void fetchProviderModels(provider).then((rows) => {
            modelsCache.set(provider, rows)
            if (rows.length === 0) note(`${PROVIDER_LABEL[provider] ?? provider}：没有可切换的模型`, 'warn', provider)
            refreshPanel()
          }).catch(() => {
            note(`${PROVIDER_LABEL[provider] ?? provider}：模型清单读取失败`, 'bad', provider)
            refreshPanel()
          })
          return { refresh: true, patch: buildData(event.locale) }
        },
        // 单个模型开关
        'toggle-model': (scope, event) => {
          const provider = String(event?.value?.provider ?? '')
          const modelId = String(event?.value?.modelId ?? '')
          const enabled = event?.value?.enabled === true
          if (provider === '' || modelId === '') {
            note('参数缺失', 'warn', provider)
            return { refresh: true, patch: buildData(event.locale) }
          }
          const next = !enabled
          // 先本地翻转，界面立刻响应；落库失败再翻回来
          const rows = modelsCache.get(provider) ?? []
          const hit = rows.find((m) => m.id === modelId)
          // 立即翻转 + 立刻 patch：开关手感即时。落库走后台，
          // 失败再翻回来并重绘（pending 与 refresh/patch 互斥，不能混用）。
          if (hit !== undefined) hit.enabled = next
          void toggleProviderModel(provider, modelId, next).then((ok) => {
            if (ok) return
            if (hit !== undefined) hit.enabled = enabled
            diag(`模型开关失败：${provider}/${modelId}`)
            refreshPanel()
          }).catch(() => {
            if (hit !== undefined) hit.enabled = enabled
            refreshPanel()
          })
          return { refresh: true, patch: buildData(event.locale) }
        },
        'login-provider': (scope, event) => {
          const provider = String(event?.value?.provider ?? activeProvider ?? '')
          diag(`login-provider 触发 provider=${provider}`)
          // MonkeyCode / 百智云 没有 OAuth：点「添加账号」只可能是想打开登录页，
          // 让用户选微信还是浏览器（见 handleMkbzAddAccount 的注释）。
          if (MKBZ.isLocalMkbzProvider(provider)) return handleMkbzAddAccount(provider)
          if (EXTERNAL_PROVIDERS.includes(provider)) return handleExternalLogin(provider)
          return handleLoginProvider(event)
        },
        // 「微信 / 浏览器」选择结果：option 的 label 文本原样回传，按关键字分派
        'mkbz-open': (scope, event) => {
          // 行的 action.args 带 provider / how（见 buildData 的 mkbzChoices）
          const args = event?.value ?? {}
          const provider = String(args.provider ?? mkbzChoice.provider ?? activeProvider ?? '')
          const how = String(args.how ?? '')
          mkbzChoice = { provider: '', at: 0 }   // 选完立刻收起这两行
          const r = openMkbzLogin(provider, how)
          // 同样要 patch：那两行是视图里的 list 项，不 patch 就留在屏幕上
          return { ...r, refresh: true, patch: buildData(event.locale) }
        },
      },
    })
  })
}