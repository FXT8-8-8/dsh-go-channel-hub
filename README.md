# 渠道聚合 Channel Hub

dsh-go 手机 App 的原生插件：把 16 个「积分换模型」渠道聚合成一个面板——积分余额、登录态、模型开关、自动签到、自动续签、低分自动切换。

## 功能

- **渠道列表**：千问办公（国内/国际）、秒悟 Meoo、WPS 灵犀、SCNet、CodeArts、CodeBuddy、TRAE、Qoder、Loomy、Raccoon、LobsterAI、MiniMax Code、MonkeyCode（国内/国际）、百智云
- **两个口径分开**：
  - 渠道页：账号/渠道的**总余额**（0 分不显示）
  - 积分页：只列 **30 天内明确到期**的额度，一行一个到期日，日期与金额严格对应
- **账号显示手机号**：凭证里挖得到手机号（完整或掩码）就显示号码，否则显示昵称
- **账号数口径**：只统计面板会展示的渠道（`CARD_ORDER`），账号池里本面板没有渠道卡的其它后端账号不计入；「已登录」按 token 未过期且本轮采集未判失效算，不再只信本地 enabled
- **登录态**：以 token 有效期为权威判据，余额接口 403（风控）不会误报失效
- **模型开关**：每渠道模型清单展开/收起，逐个启用停用，数量实时更新
- **自动签到**：跨零点补跑（看门狗），只跑支持每日签到的渠道；签到结果落到账号行
- **全部领取**：面板一键跑完所有「已接入 + 支持签到」的渠道，汇总 +N 分 / 已领 / 失败；连续天数与最近 3 天结果进面板
- **自动续签**：401/403/超时自动调 `account.refresh`，10 分钟节流
- **低分切换**：首位账号 0 分时自动把有分账号排到前面
- **防空壳**：credentialRef 指向不存在凭证的残留壳自动回收（三重保护：凭证读不到不动手、判壳比例过高不动手、连续 3 轮确认才删，登录进行中/15 分钟宽限期内不碰）
- **防风控**：同域名串行 + 2.5s 最小间隔 + 随机抖动；403/429 冷却 10 分钟
- **MonkeyCode 与百智云本地直连**：这两家的余额、每日签到、模型开关、低分切换、
  删除账号全部由插件自己打上游（`lib/local-mkbz.mjs` + `vendor/mk-bz/`），
  不再调用 Jet Hub 的 `/api/jet-hub` RPC。账号登记表仍读
  `~/.dsh/jet-hub/state.json` 那份**静态文件**（建号时写入的 accountId ↔ 凭据键
  对应关系），那个插件停不停用都不影响这两家签到。
  **模型侧也已本地化**（`lib/local-mkbz-llm.mjs` + `lib/local-mkbz-pool.mjs`）：
  启动后延迟检测 `llm` 里这两家的 provider 有没有人注册，两次都缺才由本插件补注册
  （Jet Hub 在位时**主动让位**，不抢 —— 它的适配器接完整账号池，功能更多）。
  实测：两家推理均通过（`monkeycode-basic/deepseek-flash`、`baizhi/deepseek-flash`）。
  ⚠️ MonkeyCode 网关要求请求**必须带 system**（签名取 system 文本），无 system 会 403 ——
  DSH 真实调用恒带 system，故不受影响；手工 curl 测试时记得加。
- **登录回填**：浏览器授权后自动检测、回填、续签 token、延迟采余额

## 采集分层（0.6.2）

以前两个定时器都是「每 20/30 秒全量重采」：19 个账号按同域名 2.5 秒串行要 25 秒左右，等于几乎一直在打上游——耗电、发热，还容易被风控。现在按「谁真的需要新鲜数据」分层：

| 场景 | 行为 |
|---|---|
| 状态条 | 10 分钟内复用快照推缓存，不碰上游 |
| 打开面板 | 快照 3 分钟内不重采；渠道页展开某渠道时只补该渠道，积分页/总览才全量 |
| 面板停留 | 展开渠道只采该渠道；每 30 分钟仍做一次全量轮转，避免其它渠道永远不更新 |
| 手动「刷新」 | 永远全量（撞上部分采集时等它跑完再补一次） |

另外 `collectChannelPack` 从「全局 4 个一批」改成 **每个 provider 一个 worker：组内串行、组间并行**。同域名 2.5 秒最小间隔仍由 `throttleHost` 保证，防风控节奏不变；实测一轮从 ~25 秒降到 ~10 秒。

## 自包含模式

内建 `vendor/` 里有 channel-pack、model-gateway（魔桥）、qwenwork 三个固化副本。
默认自动探测：`dsh-free-model` / `dsh-connect-model-gateway` / `dsh-qwenwork-connect` 任一不在位，插件自动 apply 内建副本补位；三个都在则不接管。

手动开关：

```sh
sh toggle.sh on      # 强制使用内建副本（需先禁用那三个插件）
sh toggle.sh off     # 交还给独立插件
sh toggle.sh status  # 查看当前模式
```

改完必须重启引擎。

## 安装

```sh
dsh plugin --profile web add dsh-go-channel-hub
```

安装后 `postinstall` 会自动把引擎私有依赖（`@deepseek-ai/*`、`@earendil-works/pi-ai`、`zod`）软链进来；找不到引擎目录时静默跳过，运行期自动降级。

## 数据位置

- 账号池：`~/.dsh/channel-pack/state.json`
- 签到状态：`~/.dsh/channel-pack/auto-checkin.json`
- 魔桥账号：`~/.dsh/model-pool/{meoo,lingxi,scnet}.json`
- meoo 到期明细缓存：`~/.dsh/channel-hub/meoo-grants.json`
- 「全部领取」历史：`~/.dsh/channel-hub/checkin-history.json`（最多 60 条，只写插件自己的文件）
- 凭据：`~/.dsh/.credentials.yaml`（键名 `*_ACCOUNT_*`）
- 运行日志：插件目录 `run.log`（滚动 64KB，每行带进程 PID）

## 要求

- dsh `>=0.2.1-rc.2 <0.3.0-0`
- dsh-go 原生界面（App 内「全部功能」或输入框上方状态条打开）
