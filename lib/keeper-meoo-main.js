/**
 * Meoo 保活（独立子进程）。
 *
 * 为什么要单独进程：与 CodeArts 保活同理——宿主进程忙、窗口关掉或引擎被系统杀掉时，
 * 主进程里的定时器（采集时才触发的 refreshMeooToken）根本不会跑。
 * Meoo 的 access token 只有 1 小时，refresh_token 到期前没人续就掉登录。
 *
 * 与主进程的分工（避免互相踩 refresh_token 轮换）：
 *   - 本进程：提前续，默认「剩余不到 20 分钟」时续，每 10 分钟检查一轮
 *   - 主进程/适配器：只在「剩余不到 60 秒」时兜底续
 * 两个窗口基本不重叠；即便撞上，写回前会重读文件确认别人是否已经续过。
 *
 * 用法：node keeper-meoo-main.js <meooJsonPath> [intervalMs] [--once] [--force] [--dry-run]
 *
 * @module local-credit-expiry/keeper-meoo-main
 */

import { readFile, writeFile, rename, open, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const API_BASE = 'https://meoo.com'
const OAUTH_CLIENT_ID = 'meoo_app_tdWlRbpvAxN1EjmZ8XICxdTh'
/** 提前多久续（默认 20 分钟）。 */
const LEAD_MS = 20 * 60_000
/** 单次 HTTP 超时。 */
const HTTP_TIMEOUT_MS = 20_000
/** 日志保留行数。 */
const LOG_MAX_LINES = 200

const args = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const positional = args.filter((a) => !a.startsWith('--'))
const accountsPath = positional[0] ?? '/root/.dsh/model-pool/meoo.json'
const intervalMs = Number(positional[1] ?? 10 * 60_000) || 10 * 60_000
const once = flags.has('--once')
const force = flags.has('--force')
const dryRun = flags.has('--dry-run')

const logPath = join(dirname(accountsPath), '.meoo-keeper.log')

/** 追加一行日志；超过上限时只保留尾部。 */
async function log(message) {
  const line = `${new Date().toISOString()} ${message}\n`
  try {
    const current = await readFile(logPath, 'utf8').catch(() => '')
    const lines = `${current}${line}`.split('\n')
    const kept = lines.length > LOG_MAX_LINES ? lines.slice(-LOG_MAX_LINES).join('\n') : `${current}${line}`
    await writeFile(logPath, kept, 'utf8')
  } catch {
    // 日志失败不影响续期
  }
}

async function readDoc() {
  const text = await readFile(accountsPath, 'utf8')
  return JSON.parse(text)
}

/** 原子写：先写临时文件再 rename，避免半个 JSON 落盘。 */
async function writeDoc(doc) {
  const tmp = `${accountsPath}.tmp-keeper`
  await writeFile(tmp, `${JSON.stringify(doc, null, 2)}\n`, 'utf8')
  await rename(tmp, accountsPath)
}

/** 单实例锁：防止插件重载后拉起多个 keeper 同时续期同一个 refresh_token。 */
async function acquireLock() {
  const lockPath = `${accountsPath}.keeper.lock`
  try {
    const handle = await open(lockPath, 'wx')
    await handle.write(`${process.pid} ${Date.now()}\n`)
    await handle.close()
    return lockPath
  } catch {
    // 已有锁：看是否陈旧（进程死了但锁还在）
    try {
      const info = await stat(lockPath)
      if (Date.now() - info.mtimeMs > 5 * 60_000) {
        const handle = await open(lockPath, 'w')
        await handle.write(`${process.pid} ${Date.now()}\n`)
        await handle.close()
        return lockPath
      }
    } catch {
      // 锁刚被删，下一轮再说
    }
    return undefined
  }
}

/**
 * 用一个 refresh_token 换新 access_token。
 * @param {string} refreshToken
 * @returns {Promise<{ok: true, accessToken: string, refreshToken?: string, expiresAtMs: number} | {ok: false, dead: boolean, reason: string}>}
 */
async function refresh(refreshToken) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: OAUTH_CLIENT_ID,
    refresh_token: refreshToken,
  }).toString()
  let response
  try {
    response = await fetch(`${API_BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body,
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
    })
  } catch (error) {
    return { ok: false, dead: false, reason: `网络异常 ${String(error?.message ?? error).slice(0, 80)}` }
  }
  const text = await response.text().catch(() => '')
  let json
  try {
    json = JSON.parse(text)
  } catch {
    json = undefined
  }
  if (!response.ok || typeof json?.access_token !== 'string') {
    const desc = String(json?.error_description ?? json?.message ?? json?.error ?? text.slice(0, 80))
    const dead = json?.error === 'invalid_grant' || /无效或已过期|invalid.?grant/i.test(desc)
    return { ok: false, dead, reason: `http ${response.status} ${desc}` }
  }
  const expiresIn = typeof json.expires_in === 'number' ? json.expires_in : 3600
  return {
    ok: true,
    accessToken: json.access_token,
    refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : undefined,
    expiresAtMs: Date.now() + expiresIn * 1000,
  }
}

/** 跑一轮：续所有需要续的账号。 */
async function tick() {
  let doc
  try {
    doc = await readDoc()
  } catch (error) {
    await log(`读取 ${accountsPath} 失败：${String(error?.message ?? error).slice(0, 80)}`)
    return
  }
  const accounts = Array.isArray(doc.accounts) ? doc.accounts : []
  if (accounts.length === 0) {
    await log('没有账号，跳过')
    return
  }
  const now = Date.now()
  for (const account of accounts) {
    const credential = account?.credential
    const label = String(account?.label ?? account?.id ?? '?')
    if (credential === null || typeof credential !== 'object') continue
    const refreshToken = typeof credential.refreshToken === 'string' ? credential.refreshToken : ''
    if (refreshToken === '') {
      await log(`${label}: 没有 refreshToken，跳过（需要重新登录）`)
      continue
    }
    const expiresAtMs = typeof credential.expiresAtMs === 'number' ? credential.expiresAtMs : 0
    const remainMin = Math.round((expiresAtMs - now) / 60_000)
    if (!force && expiresAtMs - now > LEAD_MS) {
      if (dryRun) await log(`${label}: 剩余 ${remainMin} 分钟，无需续期`)
      continue
    }
    if (dryRun) {
      await log(`${label}: 剩余 ${remainMin} 分钟，将续期（dry-run 未执行）`)
      continue
    }
    const got = await refresh(refreshToken)
    if (!got.ok) {
      await log(`${label}: 续期失败 ${got.dead ? '[登录已失效，需重新认证]' : '[可重试]'} ${got.reason}`)
      continue
    }
    // 写回前重读：别人（主进程/适配器）可能刚续过，避免覆盖成更旧的 token
    let fresh
    try {
      fresh = await readDoc()
    } catch {
      fresh = doc
    }
    const target = (Array.isArray(fresh.accounts) ? fresh.accounts : [])
      .find((a) => String(a?.id ?? '') === String(account?.id ?? ''))
    if (target === undefined || target.credential === null || typeof target.credential !== 'object') {
      await log(`${label}: 续期成功但账号在文件中消失，放弃写回`)
      continue
    }
    const currentExp = typeof target.credential.expiresAtMs === 'number' ? target.credential.expiresAtMs : 0
    if (!force && currentExp - Date.now() > LEAD_MS) {
      await log(`${label}: 其它进程已续期（剩余 ${Math.round((currentExp - Date.now()) / 60_000)} 分钟），跳过写回`)
      continue
    }
    target.credential.accessToken = got.accessToken
    if (got.refreshToken !== undefined) target.credential.refreshToken = got.refreshToken
    target.credential.expiresAtMs = got.expiresAtMs
    try {
      await writeDoc(fresh)
      const minutes = Math.round((got.expiresAtMs - Date.now()) / 60_000)
      await log(`${label}: 续期成功，新 token 有效期 ${minutes} 分钟`)
    } catch (error) {
      await log(`${label}: 续期成功但写回失败 ${String(error?.message ?? error).slice(0, 80)}`)
    }
  }
}

async function main() {
  const lockPath = await acquireLock()
  if (lockPath === undefined) {
    await log('已有 keeper 实例在运行，本进程退出')
    return
  }
  const cleanup = () => {
    import('node:fs/promises').then(({ unlink }) => unlink(lockPath).catch(() => {})).catch(() => {})
  }
  process.on('SIGTERM', () => {
    cleanup()
    process.exit(0)
  })
  process.on('SIGINT', () => {
    cleanup()
    process.exit(0)
  })

  await log(`启动：${accountsPath} 间隔 ${Math.round(intervalMs / 60_000)} 分钟${force ? ' [force]' : ''}${dryRun ? ' [dry-run]' : ''}`)
  await tick()
  if (once) {
    cleanup()
    return
  }
  const timer = setInterval(() => {
    void tick()
  }, intervalMs)
  timer.unref?.()
  // 子进程不主动退出：靠父进程 kill 或系统回收
  process.on('exit', cleanup)
}

void main()
