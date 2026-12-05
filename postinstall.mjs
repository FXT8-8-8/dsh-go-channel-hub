// 渠道聚合 postinstall：把宿主引擎的内部包软链进插件依赖。
//
// @deepseek-ai/* 与 @earendil-works/pi-ai 是引擎私有包，npm 上没有；
// 插件（含内建副本 vendor/）运行时需要它们。安装后自动定位引擎
// node_modules 并建软链，引擎不在位时静默跳过（运行期有降级）。
import { existsSync, mkdirSync, symlinkSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
const NEED = [
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-credentials',
  '@deepseek-ai/dsh-llm',
  '@deepseek-ai/dsh-llm-pi-ai',
  '@deepseek-ai/schemastery',
  '@earendil-works/pi-ai',
  'zod',
  // MonkeyCode / 百智云 本地签到与余额（vendor/mk-bz/credits-bundle.mjs）里
  // opencode-proxy 建 dispatcher 要用 undici；引擎自带，npm 上装的是另一份。
  'undici',
]

function findEngineModules() {
  const candidates = []
  if (process.env.DSH_ENGINE_MODULES) candidates.push(process.env.DSH_ENGINE_MODULES)
  candidates.push('/opt/dsh/node_modules')
  candidates.push(join(homedir(), '.dsh', 'engine', 'node_modules'))
  try {
    const bin = execSync('command -v dsh', { encoding: 'utf8' }).trim()
    if (bin) {
      const real = execSync(`readlink -f ${bin}`, { encoding: 'utf8' }).trim()
      candidates.push(join(dirname(real), '..', 'node_modules'))
      candidates.push(join(dirname(real), '..', '..', 'node_modules'))
    }
  } catch { /* 没有 dsh 命令 */ }
  try {
    const pkgs = readdirSync(join(homedir(), '.dsh', 'profiles', 'web', 'node_modules'))
    if (pkgs.some((p) => p.startsWith('@deepseek-ai'))) {
      candidates.push(join(homedir(), '.dsh', 'profiles', 'web', 'node_modules'))
    }
  } catch { /* 无 profile */ }
  for (const c of candidates) {
    if (c && existsSync(join(c, '@deepseek-ai', 'cordis'))) return c
  }
  return null
}

const engine = findEngineModules()
if (!engine) {
  console.log('[channel-hub] 未找到引擎 node_modules：跳过软链（运行期自动降级）')
  process.exit(0)
}
const target = join(PLUGIN_DIR, 'node_modules')
mkdirSync(target, { recursive: true })
let linked = 0
for (const name of NEED) {
  const src = join(engine, ...name.split('/'))
  const dst = join(target, ...name.split('/'))
  if (!existsSync(src)) continue
  if (existsSync(dst)) continue
  mkdirSync(dirname(dst), { recursive: true })
  try {
    symlinkSync(src, dst, 'dir')
    linked += 1
  } catch { /* 已存在或权限不足 */ }
}
console.log(`[channel-hub] 引擎依赖软链完成：${linked} 项（来自 ${engine}）`)
