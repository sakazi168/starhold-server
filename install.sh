#!/usr/bin/env bash
# 星垒 · 联机 2v2 —— Linux VPS 一键安装
# 用法：sudo bash install.sh your-domain.com
#
# 做完之后你会得到：
#   - 一个常驻的 Node 服务（systemd 管理，开机自启）
#   - 一个 Nginx 反向代理（wss://your-domain.com/ws）
#   - 客户端里填这个地址即可开房

set -euo pipefail

DOMAIN="${1:-}"
APP_DIR="/opt/starhold"
SERVICE="starhold"
PORT="${STARHOLD_PORT:-8787}"

if [ "$(id -u)" -ne 0 ]; then
  echo "请用 root 执行：sudo bash install.sh your-domain.com" >&2
  exit 1
fi

if [ -z "$DOMAIN" ]; then
  echo "用法：sudo bash install.sh your-domain.com" >&2
  exit 1
fi

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> 检查 Node.js"
if ! command -v node >/dev/null 2>&1; then
  echo "未安装 Node.js，正在安装 Node 22 ..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
NODE_VER="$(node -v)"
echo "    node $NODE_VER"
if ! node -e "process.exit(parseInt(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"; then
  echo "需要 Node.js >= 22，当前为 $NODE_VER" >&2
  exit 1
fi

echo "==> 安装依赖"
cd "$SRC_DIR"
if [ -d node_modules/ws ]; then
  echo "    使用包内自带的 ws（无需联网）"
else
  npm install --omit=dev --no-audit --no-fund
fi

echo "==> 部署到 $APP_DIR"
mkdir -p "$APP_DIR/server"
cp -r "$SRC_DIR/src" "$SRC_DIR/scripts" "$SRC_DIR/web" "$APP_DIR/server/"
cp "$SRC_DIR/package.json" "$SRC_DIR/package-lock.json" "$APP_DIR/server/" 2>/dev/null || true
[ -d "$SRC_DIR/node_modules" ] && cp -r "$SRC_DIR/node_modules" "$APP_DIR/server/" || true
mkdir -p "$APP_DIR/server/data"
chown -R root:root "$APP_DIR"

echo "==> 写入 systemd 服务"
cat > /etc/systemd/system/$SERVICE.service <<UNIT
[Unit]
Description=Starhold online 2v2 server
After=network.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR/server
Environment=PORT=$PORT
Environment=HOST=127.0.0.1
Environment=DATA_DIR=$APP_DIR/server/data
# 战绩模式：sqlite=落库长期保留 / memory=仅本次运行内累计（不写盘）/ off=完全不记录
Environment=STATS=sqlite
ExecStart=/usr/bin/env node src/server.js
Restart=always
RestartSec=3
StandardOutput=append:/var/log/starhold.log
StandardError=append:/var/log/starhold.log

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable $SERVICE
systemctl restart $SERVICE
sleep 2
systemctl --no-pager --lines=10 status $SERVICE || true

echo "==> 安装 Nginx 反向代理"
if ! command -v nginx >/dev/null 2>&1; then
  apt-get update && apt-get install -y nginx
fi

cat > /etc/nginx/sites-available/$SERVICE.conf <<NGINX
server {
    listen 80;
    server_name $DOMAIN;

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 3600s;
    }
}
NGINX

ln -sf /etc/nginx/sites-available/$SERVICE.conf /etc/nginx/sites-enabled/$SERVICE.conf
nginx -t && systemctl reload nginx

echo "==> 健康检查"
curl -fsS "http://127.0.0.1:$PORT/healthz" && echo

echo "==> 申请 HTTPS 证书（如需）"
if command -v certbot >/dev/null 2>&1; then
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "admin@$DOMAIN" || \
    echo "certbot 失败，请稍后手动执行：certbot --nginx -d $DOMAIN"
else
  apt-get install -y certbot python3-certbot-nginx
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "admin@$DOMAIN" || \
    echo "certbot 失败，请稍后手动执行：certbot --nginx -d $DOMAIN"
fi

cat <<DONE

================================================================
安装完成。

  对局地址（客户端「联机服务器地址」填这个）：
      wss://$DOMAIN/ws

  页面地址（也可直接用本机自带的静态页）：
      https://$DOMAIN/

  常用运维：
      systemctl status $SERVICE      查看状态
      systemctl restart $SERVICE     重启
      tail -f /var/log/starhold.log   看日志
      sqlite3 $APP_DIR/server/data/starhold.db "SELECT * FROM matches ORDER BY id DESC LIMIT 10;"
================================================================
DONE
