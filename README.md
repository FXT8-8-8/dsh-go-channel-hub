# 渠道聚合 Channel Hub

dsh-go 手机 App 的原生插件：把 13 个「积分换模型」渠道聚合成一个面板——积分余额、登录态、模型开关、自动签到、自动续签、低分自动切换。

## 功能

- **渠道列表**：千问办公（国内/国际）、秒悟 Meoo、WPS 灵犀、SCNet、CodeArts、CodeBuddy、TRAE、Qoder、Loomy、Raccoon、LobsterAI、MiniMax Code
- **积分余额**：账号级 + 渠道级实时显示；魔桥系渠道直接复用网关已采好的缓存
- **登录态**：以 token 有效期为权威判据，接口 403（风控）不会误报失效
- **模型开关**：每渠道模型清单展开/收起，逐个启用停用，数量实时更新
- **自动签到**：跨零点补跑（看门狗），只跑支持签到的渠道；签到结果落到账号行
- **自动续签**：401/403/超时自动调 `account.refresh`，10 分钟节流
- **低分切换**：首位账号 0 分时自动把有分账号排到前面
- **防风控**：同域名串行 + 2.5s 最小间隔 + 随机抖动；403/429 冷却 10 分钟
- **登录回填**：浏览器授权后自动检测、回填、延迟采余额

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
- 凭据：`~/.dsh/.credentials.yaml`（键名 `*_ACCOUNT_*`）
- 运行日志：插件目录 `run.log`（滚动 64KB）

## 要求

- dsh `>=0.2.1-rc.2 <0.3.0-0`
- dsh-go 原生界面（App 内「全部功能」或输入框上方状态条打开）
