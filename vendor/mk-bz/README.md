# vendor/mk-bz — MonkeyCode 与百智云的本地实现

这两家的**余额与签到**原先只存在于 dsh-providers-hub（Jet Hub）插件里，面板要
用就得调它的 `/api/jet-hub` RPC。这里的两个 bundle 把那部分代码固化进来，
让渠道聚合自己直连上游，不再依赖那个插件是否运行。

## 文件

| 文件 | 内容 | 状态 |
|---|---|---|
| `credits-bundle.mjs` | 30 个模块：两家的 credits（钱包 / 签到 / Cap PoW）+ 产品常量与内置模型表 | **已接入** `lib/local-mkbz.mjs` |
| `llm-bundle.mjs` | 122 个模块：两家的推理适配器与 auth | **已接入** `lib/local-mkbz-llm.mjs` |

## 重新生成

上游（dsh-providers-hub）改了签到算法或模型表之后，重跑一次即可，算法逐字不改：

```sh
cd /tmp
cat > ent.mjs <<'JS'
export * from '/root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-credits.js'
export * from '/root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-credits.js'
export * from '/root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/monkeycode-product.js'
export * from '/root/.dsh/profiles/web/node_modules/dsh-providers-hub/lib/baizhi-product.js'
JS
bun build ent.mjs --target=node --format=esm \
  --outfile /root/.dsh/dsh-go/plugins/local-credit-expiry/vendor/mk-bz/credits-bundle.mjs \
  --external '@deepseek-ai/*' --external 'undici'
```

推理侧 bundle 已接入（见 README「模型侧」），入口换成 `monkeycode-adapter.js`、
`baizhi-adapter.js`、`monkeycode-auth.js`、`baizhi-auth.js`，
外部依赖再加 `--external 'zod'`。

## 模型侧的让位规则

`lib/local-mkbz-llm.mjs` 只在**没人注册这两家**时才注册自己的适配器：启动后延迟
检测 `llm.listProviders()`，两次都缺才动手，且 `ctx.get('officeaceAuth')` 存在
（= Jet Hub 在跑）时直接让位。

两边都注册不行 —— `registerAdapterIdempotent` 撞重复 provider 会跳过后来者，
用哪套取决于插件 apply 顺序。显式让位，不靠时序赌。

本地适配器只用到账号池的两个方法（`listAccountsByProvider`、
`updateModelRateLimit`）+ 目录层的四个读方法，都在 `lib/local-mkbz-pool.mjs`
里实现；bundle 里 AggregateAdapter 用到的 `getAvailableAccount` /
`setModelsDisabled` 属于聚合渠道，本插件不注册它，故不需要实现。

## 外部依赖

bundle 保留四个外部 import，全部由引擎或 profile 提供：

- `@deepseek-ai/dsh-credentials`、`@deepseek-ai/schemastery`、`@deepseek-ai/dsh-llm`
  —— 插件 `node_modules` 里的引擎软链（postinstall 自动建）
- `undici` —— 同样由 postinstall 软链；已在清单里补上
