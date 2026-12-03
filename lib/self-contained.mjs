/**
 * 自包含自举：把「渠道池」（channel-pack）、「魔桥」（model-gateway）、
 * 「千问办公」（qwenwork）三个插件的 Host 半身能力内建进本插件，
 * 这样只装「积分过期」一个插件，渠道显示 / 登录 / 签到 / 余额 全部可用。
 *
 * ── 触发方式（两种，自动优先）─────────────────────────────────
 *
 * 1. 自动（默认）：启动后检测三个模块各自的服务/路由在不在，
 *    不在就 apply 内建副本补位。所以你关掉那三个插件、重启，
 *    本插件会自动接管；它们开着时本插件不动作，不会冲突。
 *
 * 2. 强制：开关文件 <插件目录>/self-contained.enabled 存在时，
 *    跳过检测直接 apply 全部（用于排查）。
 *
 * ── 为什么能无缝接管 ────────────────────────────────────────
 *
 * 内建副本 apply 后注册的路由（/api/channel-pack、/model-pool/*、
 * /plugins/dsh-qwenwork-connect/*）与独立插件完全同名，而本插件
 * 现有的调用代码正是按这些路径取 handler，所以调用侧零改动。
 *
 * ── 关键技术点 ──────────────────────────────────────────────
 *
 * 三个模块都直接读 ctx.llm / ctx.connection 这类服务属性，cordis 对
 * 未声明 inject 的服务属性直接抛错（`cannot get property "llm"
 * without inject`），不是返回 undefined。原版靠各自包里的
 * `export const inject` 让框架预先注入；这里是裸 apply，必须自己走
 * ctx.inject([...], ictx => ...) 拿注入后的子 context。
 */

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const HOME = process.env.DSH_HOME || join(homedir(), '.dsh')
const PLUGIN_DIR = join(HOME, 'dsh-go', 'plugins', 'local-credit-expiry')
const ENABLE_FILE = join(PLUGIN_DIR, 'self-contained.enabled')
const PACK_PATH = join(PLUGIN_DIR, 'vendor', 'channel-pack-pack.js')
const GATEWAY_PATH = join(PLUGIN_DIR, 'vendor', 'gateway', 'lib', 'index.js')
const QWENWORK_PATH = join(PLUGIN_DIR, 'vendor', 'qwenwork', 'host.js')

/** 首次检测延迟：留够时间让独立插件完成 apply 与服务注册。 */
const PROBE_DELAY_MS = 9000
/** 二次确认延迟：首次判缺失后隔这么久再看一次，避免加载顺序误判。 */
const CONFIRM_DELAY_MS = 4000

/**
 * 启动自举。
 *
 * @param {object} ctx 引擎的 cordis Context（真 Context，含 inject/provide）
 * @param {function} log 日志函数，写插件自己的 run.log
 */
/** 自举幂等保护：一个进程只允许启动一次检测/apply，重复调用直接忽略。 */
let BOOTSTRAP_STARTED = false

export function bootstrapSelfContained(ctx, log = () => {}) {
  // 重复 apply 会打坏引擎里已经在运行的 pack/gateway 实例（路由被覆盖、服务被顶掉），
  // 现场表现就是「apply 失败 + 之后所有 RPC 都报路由未注册」。
  if (BOOTSTRAP_STARTED) {
    log('自举已启动过，忽略重复调用')
    return
  }
  BOOTSTRAP_STARTED = true
  const diag = (msg) => {
    try { log(`[self] ${msg}`) } catch { /* 日志失败不影响自举 */ }
  }

  const forced = existsSync(ENABLE_FILE)
  const missing = []
  for (const [label, file] of [
    ['pack', PACK_PATH],
    ['gateway', GATEWAY_PATH],
    ['qwenwork', QWENWORK_PATH],
  ]) {
    if (!existsSync(file)) missing.push(label)
  }
  if (missing.length > 0) {
    diag(`内建副本缺失（${missing.join('/')}），自举不可用`)
    return
  }

  if (forced) {
    diag('强制开关已开启，直接 apply 全部内建副本')
    schedule(ctx, diag, { pack: true, gateway: true, qwenwork: true })
    return
  }

  diag(`自动模式：${PROBE_DELAY_MS}ms 后检测三个模块归属`)
  setTimeout(() => {
    const first = probeAll(ctx)
    diag(`首次检测：${describe(first)}`)
    if (!first.pack && !first.gateway && !first.qwenwork) {
      diag('三个模块都在，本插件不接管')
      return
    }
    // 有一项判缺失 → 隔一会儿再确认，排除「独立插件只是还没 apply 完」
    setTimeout(() => {
      const second = probeAll(ctx)
      diag(`二次确认：${describe(second)}`)
      if (!second.pack && !second.gateway && !second.qwenwork) {
        diag('二次确认三个都在，放弃接管')
        return
      }
      schedule(ctx, diag, second)
    }, CONFIRM_DELAY_MS).unref?.()
  }, PROBE_DELAY_MS).unref?.()
}

/** 把三个模块的检测结果格式化成一行日志。 */
function describe(need) {
  const part = (key, label) => `${label}=${need[key] ? '缺→接管' : '在'}`
  return `${part('pack', 'pack')} ${part('gateway', 'gateway')} ${part('qwenwork', 'qwenwork')}`
}

/**
 * 检测三个模块是否已经在引擎里提供服务。
 * true = 缺失（需要本插件补位）。
 */
function probeAll(ctx) {
  return {
    pack: !packPresent(ctx),
    gateway: !gatewayPresent(ctx),
    qwenwork: !qwenworkPresent(ctx),
  }
}

/** pack 在不在：它 apply 时会 provide codeartsAuth / accountPool。 */
function packPresent(ctx) {
  try {
    if (ctx.get?.('codeartsAuth', false)) return true
    if (ctx.get?.('accountPool', false)) return true
    const conn = ctx.get?.('connection', false)
    if (typeof conn?.fetchRoutes?.get?.('/api/channel-pack')?.fetch === 'function') return true
  } catch { /* 服务未就绪按缺失处理 */ }
  return false
}

/** 魔桥在不在：它把 /model-pool/* 挂在 webServer 上。 */
function gatewayPresent(ctx) {
  try {
    const ws = ctx.get?.('webServer', false)
    if (ws?.exact?.has?.('/model-pool/status')) return true
    if (ws?.prefixes?.has?.('/model-pool')) return true
  } catch { /* 同上 */ }
  return false
}

/** 千问办公在不在：它把 /plugins/dsh-qwenwork-connect/* 挂在 webServer 上。 */
function qwenworkPresent(ctx) {
  try {
    const ws = ctx.get?.('webServer', false)
    if (ws?.prefixes?.has?.('/plugins/dsh-qwenwork-connect')) return true
    if (ws?.exact?.has?.('/plugins/dsh-qwenwork-connect/status')) return true
  } catch { /* 同上 */ }
  return false
}

/** 按需 apply。等下再注入 llm/credentials/connection 这三个硬依赖。 */
function schedule(ctx, diag, need) {
  const targets = []
  if (need.pack) targets.push(['pack', PACK_PATH, { disableOpencode: true }])
  if (need.gateway) targets.push(['gateway', GATEWAY_PATH, {}])
  if (need.qwenwork) targets.push(['qwenwork', QWENWORK_PATH, {}])
  if (targets.length === 0) return

  try {
    // connection 必须列出：pack 里写的是 `ctx.connection` 属性访问，
    // cordis 对未声明 inject 的服务属性直接抛错，不是返回 undefined。
    ctx.inject(['llm', 'credentials', 'connection'], (ictx) => {
      diag(`llm/credentials/connection 就绪，开始 apply ${targets.map((t) => t[0]).join('+')}`)
      for (const [label, path, config] of targets) {
        void applyOne(ictx, diag, label, path, config)
      }
    })
  } catch (error) {
    diag(`inject 注册失败：${String(error?.message ?? error).slice(0, 160)}`)
  }
}

/** apply 一个内建模块。 */
async function applyOne(ctx, diag, label, path, config) {
  try {
    const mod = await import(path)
    if (typeof mod.apply !== 'function') {
      diag(`${label} 模块没有 apply 导出`)
      return
    }
    const result = mod.apply(ctx, config)
    if (result?.then) await result
    diag(`${label}.apply 成功`)
    if (label === 'pack') verifyPackRpc(ctx, diag)
  } catch (error) {
    diag(`${label}.apply 失败：${String(error?.message ?? error).slice(0, 200)}`)
  }
}

/** apply 之后核实 RPC 路由真的挂上了，免得「apply 成功但调不通」。 */
function verifyPackRpc(ctx, diag) {
  setTimeout(() => {
    try {
      const conn = ctx.get?.('connection', false)
      const route = conn?.fetchRoutes?.get?.('/api/channel-pack')
      if (typeof route?.fetch === 'function') {
        diag('验证通过：/api/channel-pack 路由已注册')
        return
      }
      const table = conn?.fetchRoutes ? [...conn.fetchRoutes.keys()] : []
      diag(`验证失败：/api/channel-pack 不在路由表（现有 ${table.length} 条）`)
    } catch (error) {
      diag(`验证异常：${String(error?.message ?? error).slice(0, 120)}`)
    }
  }, 3000).unref?.()
}
