/**
 * MonkeyCode / 百智云的本地账号池桩 —— 只为「模型侧」服务。
 *
 * ## 为什么需要它
 *
 * 这两家的推理适配器（`registerMonkeycodeLlm` / `registerBaizhiLlm`）不直接读
 * 凭据，而是要求接线层传一个 `accountPool`。原先那个池住在 dsh-providers-hub
 * （Jet Hub）里，于是「模型能不能被选中」也绑死在那个插件上。本文件实现适配器
 * **实际用到**的那几个方法，让渠道聚合自己就能注册这两家的模型。
 *
 * ## 真实需求清单（逐行核过 bundle，不是猜的）
 *
 * | 方法 | 谁调 | 语义 |
 * |---|---|---|
 * | `listAccountsByProvider(p)` | MonkeycodeAuth / BaizhiAuth 的 `status()` | 同步返回该渠道账号条目 |
 * | `updateModelRateLimit(id, model, resetAtMs)` | 两个 adapter 的 429 冷却 | 写模型级限流水位线 |
 * | `disabledModelsFor(p)` | `createModelCatalogInner.listModels` | 返回 `Set<modelId>`（黑名单） |
 * | `listDisabledModels(p)` | 同上（设置页形状） | 返回原始 dict |
 * | `providerClosedFor(p)` | 同上 | 整渠道关闭意图 |
 * | `hasEnabledLoggedInAccount(p)` | `providerCatalogVisible` | 有启用的号才显示模型 |
 *
 * ⚠️ bundle 里 AggregateAdapter 也调 `getAvailableAccount` / `setModelsDisabled`，
 * 但那是**聚合渠道**的代码，本文件不注册它 ⇒ 不需要实现；写了也是死代码。
 *
 * ## 数据落点
 *
 * 账号条目与 `disabledModels` 读 `~/.dsh/jet-hub/state.json` 这份**静态文件**
 * （这两家的账号历史上由 Jet Hub 建在那里）。适配器与本地面板读写同一份，
 * 所以「选择模型」里关掉一个模型，面板的模型开关立刻一致，反之亦然。
 *
 * ⚠️ 只读文件、不调它的 RPC —— 那个插件停用后模型与签到照常。
 */

import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { accountsFromCredentials } from './local-mkbz.mjs'

/** 限流水位线只在内存里（进程重启即清零）：它本来就是「一小时冷却」这种短状态。 */
const rateLimits = new Map()

/**
 * @param {object} deps
 * @param {function} deps.readCredentials 返回 { [credentialRef]: 解析后的凭据对象 }
 * @param {string} deps.stateFile 账号登记表路径（~/.dsh/jet-hub/state.json）
 * @param {function} [deps.log] 诊断日志
 */
export function createMkbzPool({ readCredentials, stateFile, log = () => {} }) {
  /** 登记表读一次用一次，不缓存：面板的模型开关、低分重排、删除都会改这个文件。 */
  const accountsOf = (provider) => {
    try {
      const doc = JSON.parse(readFileSync(stateFile, 'utf8'))
      return (Array.isArray(doc.accounts) ? doc.accounts : [])
        .filter((a) => String(a?.provider ?? '') === String(provider))
    } catch {
      return []
    }
  }

  const disabledDictOf = (provider) => {
    try {
      const doc = JSON.parse(readFileSync(stateFile, 'utf8'))
      const m = doc?.disabledModels?.[provider]
      return m && typeof m === 'object' ? m : {}
    } catch {
      return {}
    }
  }

  return {
    /** 同步：账号条目原样返回（含 credentialRef / enabled / nickname）。 */
    listAccountsByProvider: (provider) => accountsOf(provider),

    /** 黑名单 Set，供目录过滤。空集用同一个常量，省分配。 */
    disabledModelsFor: (provider) => {
      const d = disabledDictOf(provider)
      const ids = Object.keys(d).filter((id) => d[id] === true)
      return ids.length > 0 ? new Set(ids) : new Set()
    },

    /** 原始 dict（含显式 false），设置页据此区分「没设过」与「关了又开」。 */
    listDisabledModels: (provider) => ({ ...disabledDictOf(provider) }),

    /**
     * 整渠道关闭：本面板没有「关闭整个 MonkeyCode」这个入口（只有逐模型开关），
     * 恒回 false。⚠️ 不要为了兼容去读 `providerClosed` 字段 —— 那是 Jet Hub
     * 设置页的语义，两边都写会变成两个判据。
     */
    providerClosedFor: () => false,

    /**
     * 「有已启用的号才显示模型」：`DSH_HIDE_MODELS_WITHOUT_ACCOUNT` 打开时
     * 目录层会调它。判据用凭据是否解析得到，而不是只看 enabled ——
     * 空壳号（credentialRef 指向不存在的键）不该让模型显示出来然后每请求报错。
     */
    hasEnabledLoggedInAccount: async (provider) => {
      // 判据走凭据（与槽位、账号行同源）：池文件会被 Jet Hub 巡逻覆盖，
      // 拿它判断「有没有号」会让模型在号还在时被隐藏。
      return accountsFromCredentials(readCredentials(), provider).some((a) => a.enabled === true)
    },

    /** 同 hasEnabledLoggedInAccount（老契约的宽松版）。 */
    hasLoggedInAccount: async (provider) => accountsFromCredentials(readCredentials(), provider).length > 0,

    /**
     * 写模型级限流水位线。
     *
     * ⚠️ 只存内存：它的用途是「这个模型一小时内别再试这个号」，重启后上游
     * 限流窗口多半也过了。落盘反而会把一次抖动记成永久状态。
     */
    updateModelRateLimit: async (accountId, modelId, resetAtMs) => {
      const key = `${accountId}|${modelId}`
      if (typeof resetAtMs === 'number' && resetAtMs > Date.now()) rateLimits.set(key, resetAtMs)
      else rateLimits.delete(key)
      return true
    },

    /** 供接线层过滤槽位：目录里带 modelId 时，跳过仍在冷却窗内的账号。 */
    mkbzRateLimited: (accountId, modelId) => {
      const v = rateLimits.get(`${accountId}|${modelId}`)
      return typeof v === 'number' && v > Date.now()
    },

    /**
     * 写回黑名单（面板的模型开关用）。与 lib/local-mkbz.mjs 的 setModelDisabled
     * 同一字段、同样原子写盘，两边行为必须一致。
     */
    setModelsDisabled: async (provider, modelIds) => {
      try {
        const doc = JSON.parse(readFileSync(stateFile, 'utf8'))
        doc.disabledModels = doc.disabledModels && typeof doc.disabledModels === 'object' ? doc.disabledModels : {}
        doc.disabledModels[provider] = Array.isArray(modelIds)
          ? Object.fromEntries(modelIds.map((id) => [String(id), true]))
          : {}
        const tmp = `${stateFile}.tmp-pool-${process.pid}`
        writeFileSync(tmp, JSON.stringify(doc), 'utf8')
        renameSync(tmp, stateFile)
        return true
      } catch (error) {
        log(`写模型黑名单失败：${String(error?.message ?? error).slice(0, 80)}`)
        return false
      }
    },
  }
}
