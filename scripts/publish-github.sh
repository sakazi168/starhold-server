#!/usr/bin/env bash
# 一键把星垒服务端推到 GitHub 并创建公开仓库
# 用法：
#   export GITHUB_TOKEN=ghp_xxx        # 需要 public_repo 权限
#   bash scripts/publish-github.sh [仓库名，默认 starhold-server]
set -euo pipefail

REPO_NAME="${1:-starhold-server}"
TOKEN="${GITHUB_TOKEN:-}"
if [ -z "$TOKEN" ]; then
  echo "缺少 GITHUB_TOKEN 环境变量" >&2
  exit 1
fi

cd "$(dirname "$0")/.."

# 1) 建公开仓库（已存在则忽略）
code=$(curl -4 -sS -o /tmp/repo.json -w '%{http_code}' -X POST https://api.github.com/user/repos \
  -H "Authorization: Bearer $TOKEN" -H 'Accept: application/vnd.github+json' \
  -d "{\"name\":\"$REPO_NAME\",\"private\":false,\"description\":\"星垒 · 联机 2v2 权威服务端\",\"auto_init\":false}")
if [ "$code" = "201" ]; then
  echo "✅ 仓库已创建：$REPO_NAME"
elif grep -q 'already exists' /tmp/repo.json; then
  echo "ℹ️  仓库已存在，跳过创建"
else
  echo "❌ 创建仓库失败（HTTP $code）："; cat /tmp/repo.json; exit 1
fi

# 2) 推代码（令牌不写进 .git/config）
OWNER=$(curl -4 -sS -H "Authorization: Bearer $TOKEN" -H 'Accept: application/vnd.github+json' \
  https://api.github.com/user | python3 -c 'import sys,json; print(json.load(sys.stdin)["login"])')
AUTH=$(printf 'x-access-token:%s' "$TOKEN" | base64 | tr -d '\n')
git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$OWNER/$REPO_NAME.git"
BR=$(git rev-parse --abbrev-ref HEAD)

# 推送：强制 HTTP/1.1（HTTP/2 偶发 framing 错误）+ 失败自动重试
for i in 1 2 3 4 5; do
  if git -c http.version=HTTP/1.1 -c http.postBuffer=524288000 \
         -c http.lowSpeedLimit=0 -c http.lowSpeedTime=999999 \
         -c "http.extraHeader=Authorization: Basic $AUTH" push -u origin "$BR:main"; then
    break
  fi
  echo "推送失败，第 $i 次重试……"; sleep 5
done

echo
echo "✅ 推送完成：https://github.com/$OWNER/$REPO_NAME"
echo "下一步：Render → New → Blueprint → 选 $REPO_NAME → Apply"
