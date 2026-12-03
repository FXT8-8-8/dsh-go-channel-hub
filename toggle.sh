#!/bin/sh
# 积分过期插件：内建副本开关（pack / gateway / qwenwork 三个自包含模块）
#
# 用法：
#   sh toggle.sh on     → 打开内建副本（前提：先禁用 dsh-free-model、
#                          dsh-qwenwork-connect、dsh-connect-model-gateway）
#   sh toggle.sh off    → 关闭内建副本（回到由独立插件提供服务）
#   sh toggle.sh status → 看当前状态
#
# 改完必须重启引擎才生效。

PLUG="${DSH_HOME:-$HOME/.dsh}/dsh-go/plugins/local-credit-expiry"
FLAG="$PLUG/self-contained.enabled"

case "$1" in
  on)
    if [ ! -f "$PLUG/vendor/channel-pack-pack.js" ] || \
       [ ! -f "$PLUG/vendor/gateway/lib/index.js" ] || \
       [ ! -f "$PLUG/vendor/qwenwork/host.js" ]; then
      echo "内建副本不完整，无法开启"
      exit 1
    fi
    : > "$FLAG"
    echo "已开启内建副本。现在重启引擎。"
    echo "注意：dsh-free-model / dsh-qwenwork-connect / dsh-connect-model-gateway 必须先禁用，"
    echo "      否则会重复注册服务与路由（codeartsAuth、/model-pool/*、/api/channel-pack）。"
    ;;
  off)
    rm -f "$FLAG"
    echo "已关闭内建副本，回到由独立插件提供服务。现在重启引擎。"
    ;;
  status)
    if [ -f "$FLAG" ]; then
      echo "内建副本：已开启（独立插件应处于禁用状态）"
    else
      echo "内建副本：已关闭（独立插件正常提供服务）"
    fi
    ;;
  *)
    echo "用法：sh toggle.sh on|off|status"
    exit 2
    ;;
esac
