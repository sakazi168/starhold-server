# 星垒 · 联机 2v2 权威服务端


## 0. 五步上线（要注册哪两个账号）

只需要 **两个免费账号**，全程不绑卡、不花钱：

| 顺序 | 去哪里注册 | 注册网址 | 用来做什么 |
| --- | --- | --- | --- |
| 1 | GitHub | https://github.com/signup | 存放服务端代码（Render 从这里拉取代码） |
| 2 | Render | https://dashboard.render.com/signup | 托管 Node 服务，提供 WebSocket 端点 |

> 备选：**Railway（https://railway.app）Free 档同样免绑卡**，适合 Render 强制要卡时的替代；
> Fly.io（https://fly.io/signup）需要绑卡。
> 注意：Zeabur 已官宣 2026-12-31 停运并停止新注册，不再可用。

**本仓库已推好，代码就在这里：** https://github.com/sakazi168/starhold-server

**上线五步：**

```bash
# 1) 代码已经推好了（跳过建仓库/推送这两步）
# 2) 直接点这个一键部署链接，仓库已自动填好：
#    https://render.com/deploy?repo=https://github.com/sakazi168/starhold-server
# 3) 首次会要求安装 Render 的 GitHub App —— 只勾 starhold-server 这一个仓库 → Install
# 4) 回到 Blueprint 页面 → Apply → 确认服务名 starhold-online-2v2
# 5) 等 2~3 分钟构建完成，拿到 https://starhold-online-2v2.onrender.com
```

> 手动路线：https://dashboard.render.com → New → Blueprint → 选 starhold-server → Apply。

部署完在游戏大厅的「联机服务器地址」里填 **`starhold-online-2v2.onrender.com`**（不要带 `https://`，
客户端会自动补 `wss://` 并追加 `/ws`）。

---

一个 Node 进程同时提供三样东西：

| 能力 | 地址 | 说明 |
| --- | --- | --- |
| 游戏静态页 | `GET /` | 即 `web/index.html`，与单文件版同一个客户端 |
| 联机 WebSocket | `GET /ws`（Upgrade） | 房间 / 对局 / 战绩的权威端点 |
| 健康检查 | `GET /healthz` | 返回 `{"ok":true,"rooms":N,"store":"sqlite"}` |

对局规则完全复用客户端里的 `LocalEngine`（从 `index.html` 自动抽取，服务端与客户端**零漂移**），
服务端只做三件事：**权威执行意图**、**按观看者裁剪投影**、**结算落库**。

---

## 1. 环境要求

* Node.js ≥ 22.5（需要内置 `node:sqlite`；不可用时自动退回 JSON 文件存储）
* 一个能长期对外提供 TCP 端口的主机（VPS / 云主机 / 容器）

> **注意**：纯静态托管（如对象存储 / CDN / GitHub Pages）无法承载 WebSocket，
> 不能用来跑本服务端。静态托管只能放"客户端页面"，且必须另配一个真实 WS 端点。

## 2. 安装与启动

```bash
cd server
npm install
node src/server.js
# 默认监听 0.0.0.0:8787
```

环境变量：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8787` | 监听端口 |
| `HOST` | `0.0.0.0` | 监听地址 |
| `DATA_DIR` | `./data` | 战绩数据库目录 |
| `WEB_DIR` | `./web` | 静态页面目录 |
| `STATS` | `sqlite` | 战绩模式：`sqlite` 落库 / `memory` 仅内存 / `off` 不记录（见下） |

### 战绩模式：要不要保留战绩

```bash
STATS=sqlite node src/server.js   # 默认：落库到 DATA_DIR/starhold.db，跨重启保留
STATS=memory node src/server.js   # 只在本次进程内累计，不写磁盘，实例重启/休眠后清零
STATS=off    node src/server.js   # 完全不记录战绩（客户端会自动隐藏「战绩」入口）
```

**不保留战绩（`STATS=memory`）能省掉什么：**

* 不需要持久盘 / 卷 → **托管平台免费档（Render Free，$0）就是完整方案**，不必升级 $5–7/月；
* 不需要 `node:sqlite` → 少一个实验性依赖，冷启动更快；
* 没有任何磁盘写入 → 实例休眠、重建、重启都不会有"战绩被清空"的困惑。

代价只有一个：**关掉页面或实例重启后，胜/负/连胜会归零**。
客户端会自动识别当前模式——内存模式下战绩页会显示"统计只在本次运行内累计"，`off` 模式下直接不显示战绩入口。

> 托管平台付费档想留历史时，把 `STATS` 设成 `sqlite` 并把 `DATA_DIR` 指到卷上即可（模板已配好）。

## 3. 一键部署（推荐）

### 方式 A：托管平台（最省事，5 分钟内可开房）

这些平台原生支持 WebSocket。把 `deploy/` 下对应的文件放到**仓库根目录**即可
（交付包里的 `starhold-server-repo/` 就是已经摆好的仓库根目录，推到 GitHub 就能直接用）。

| 平台 | 需要的文件 | 操作 | 费用 |
| --- | --- | --- | --- |
| **Render（免费版）** | `render.yaml` | 仓库根目录放该文件 → Render 控制台 New → Blueprint → 选仓库 → Apply | $0（模板默认 `STATS=memory`，不需要持久盘；**注意：2026 年新建服务时可能弹「需要付款信息」，点 Cancel 可跳过**） |
| **Zeabur（免费版）** | `Dockerfile`（仓库已有） | Zeabur 控制台 New Project → Add Service → Git → 选仓库 → 自动识别 Dockerfile → 部署 | $0（官方文档明确 **无需绑定信用卡**，注册即部署；空闲会自动休眠，冷启动几秒） |
| **Railway（Free 档）** | `railway.json` | Railway 控制台 New Project → Deploy from GitHub Repo → 自动读取 railway.json | $0（官方定价页 Free 档明确 **No credit card required**；1 vCPU / 0.5GB RAM，服务空闲会休眠） |
| **Fly.io** | `fly.toml` + `Dockerfile` | `fly launch --no-deploy` → 覆盖这两个文件 → `fly volumes create starhold_data` → `fly deploy` | 约 $2–5/月（按秒计费，无月费） |
| Render 付费档 | `render.paid.yaml` | 覆盖仓库根目录的 `render.yaml` 后 Apply | $7/月起，常驻不休眠 + 持久盘 |

**三个必须知道的平台限制（均按官方文档核实）**

1. **空闲休眠**：Render 免费版空闲 15 分钟（无入站流量）会休眠，唤醒约需 1 分钟。
   → 本服务已内置**双向心跳**：服务端每 25 秒发协议层 ping 探活，客户端每 60 秒发一帧应用层 ping。
   Render 官方明确“现有连接上的 WebSocket 消息”计入入站流量，**因此对局中的房间不会被休眠掐断**。
2. **持久盘**：Render **免费版不能挂持久盘**，SQLite 战绩在实例休眠/重建后会清空。
   → 若你**不保留战绩**（`STATS=memory`），这条限制直接消失：免费档就是完整方案，$0 成本。
   想留历史就换 `render.paid.yaml`（$7/月，附盘）或 Railway / Fly（都支持卷，已写好挂载点）。
3. **冷启动**：服务端刚被唤醒时客户端会连不上，页面会提示“正在重连，首次可能要等约 1 分钟”；
   客户端已内置每 1.8 秒一次的重连，会自动接上。

> 部署完成后，在游戏页面大厅的「联机服务器地址」填 `wss://<平台域名>/ws` 即可开房。

### 方式 B：Linux VPS（一条命令）

```bash
sudo bash deploy/install.sh your-domain.com
```

脚本会完成：检查/安装 Node 22 → 安装依赖 → 部署到 `/opt/starhold` →
写入并启用 systemd → 配置 Nginx 反代（含 WebSocket 头）→ 申请 Let's Encrypt 证书 →
输出健康检查结果与客户端要填的服务器地址。

### 方式 C：Docker

```bash
docker compose up -d
```

---

## 4. 目录结构

```
server/
├─ package.json
├─ scripts/
│  ├─ extract-engine.js   # 从 index.html 抽取 LocalEngine → src/engine.js（防漂移）
│  ├─ sync-client.js      # 把 index.html 同步到 web/ 并重抽引擎
│  ├─ check-engine-drift.js # 逐字节校验 src/engine.js ↔ web/index.html 内嵌引擎一致
│  └─ patch-*.py          # 客户端 / 服务端的历史补丁脚本（留档）
├─ test/
│  ├─ engine.test.js      # 引擎行为快照测试（11 场景 + 21 条唯一证据覆盖度断言）
│  ├─ ability-probe.test.js # 角色特色数值探针（32 条断言，逐条验证 20 条特色）
│  ├─ character-numbers.js # 角色数值手册实测打印（打法手册里的数字来源）
│  └─ baseline/           # 行为基线（改引擎前必须先跑 --update 确认是有意变更）
├─ deploy/                # 一键部署模板
│  ├─ render.yaml         # Render Blueprint
│  ├─ fly.toml            # Fly.io
│  ├─ railway.json        # Railway
│  ├─ Dockerfile / docker-compose.yml
│  ├─ ecosystem.config.cjs  # PM2
│  └─ install.sh          # Linux VPS 一键安装（systemd + Nginx + TLS）
├─ src/
│  ├─ engine.js           # 自动生成，勿手改
│  ├─ project.js          # 按观看者裁剪状态（自己手牌 vs 对手张数）
│  ├─ rooms.js            # 房间状态机 + 权威意图校验 + 断线重连
│  ├─ store.js            # node:sqlite 落库（player_stats / matches）
│  └─ server.js           # HTTP + WebSocket 入口
├─ docs/                  # 说明文档
│  ├─ character-system-refactor.md  # 角色属性体系：四层结构（数据驱动）
│  ├─ ability-verification.md       # 验证体系：唯一证据覆盖度 + 数值探针
│  ├─ onboarding-guide.md           # 新手指引（分步高亮浮层）
│  └─ character-playbook.md         # 角色打法手册（数值全部实测，可复跑）
├─ web/index.html         # 客户端（由 sync-client.js 同步）
└─ data/starhold.db       # SQLite 数据库（WAL 模式）
```

### 改完客户端后同步

```bash
node scripts/sync-client.js
# 会把 ../attachments/<id>/index.html 复制到 web/ 并重新抽取引擎
```

### 角色属性体系：四层结构（数据驱动）

| 层 | 落点 | 说明 |
| --- | --- | --- |
| L1 数值层 | `CHARACTER_STATS`、`RULES` | 角色基础属性 / 全局通用常量 |
| L2 能力层 | `CHARACTER_ABILITIES` | 每角色 5 条能力 `{id, tier, name, text, triggers, params}`，**文案与参数同源** |
| L3 触发点层 | `TRIGGERS`、`ABILITY_EFFECTS`、`runAbilities()` | 10 个触发点；引擎主干不再按角色分支 |
| L4 文案层 | `CHARACTERS`（由能力表派生） | 界面 / 日志 / 提示语同源 |

改数值、改文案、**加角色**都不需要改引擎主干。详见 `docs/character-system-refactor.md`。

### 回归安全网

```bash
npm run verify          # 漂移校验 + 11 场景行为快照 + 21 条覆盖度断言 + 32 条数值探针
npm test                # 只跑行为快照测试
npm run test:abilities  # 只跑角色特色数值探针
```

- 快照覆盖 **11 个场景**，全部跑到 gameOver，并强制断言 **21 条角色能力分支全部被触发**（标记是唯一证据，不会被别的能力顶替）。
- 数值探针 `test/ability-probe.test.js` 逐条断言 **20 条角色特色（32 项数值）真的生效**，不依赖日志文案。
- **部署链路自带卡口**：Railway / Render / Docker 构建阶段都会先跑 `npm run verify`，不通过就不发布新版本。

### 新手指引（分步高亮浮层）

首次进入站点会自动弹出分步引导：遮罩 + 聚光灯 + 气泡卡片，**边玩边学**（遮罩不拦截点击，
玩家在真实界面里完成每一步）。覆盖 **菜单 → 选角 → 配卡 → 对局 → 结算** 共 12 步。

- 主菜单第 5 个按钮「新手指引」可随时重看；设置弹窗里也有入口。
- 步骤是一张纯数据表 `COACH_STEPS`：加一步 = 加一条记录，不改逻辑。
- 标记写在 `localStorage["starhold-coach-v1"]`，跳过后不再自动打扰。
- 引导层完全在客户端内，**不碰引擎**；规则说明仍看设置里的「观看教程」。

详见 `docs/onboarding-guide.md`。

### 角色打法手册（含实测数值）

`docs/character-playbook.md` 写清四个角色怎么打：奏的资源循环、今在的异香叠层、
植物的法伤曲线、重剑的换血爆发，以及各自的卡组与解锁顺序建议。

**手册里的每个数字都由 `test/character-numbers.js` 实测打印**，不靠手写口径；
改了引擎数值就重跑一次脚本对齐手册。

```bash
npm run numbers        # 打印 A~I 九段实测数值（底子 / 奏 / 今在 / 植物 / 重剑）
```

## 5. 对外暴露（Nginx + TLS）

```nginx
server {
    listen 443 ssl http2;
    server_name game.example.com;

    ssl_certificate     /etc/letsencrypt/live/game.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/game.example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 3600s;
    }
}

server {
    listen 80;
    server_name game.example.com;
    return 301 https://$host$request_uri;
}
```

> **必须透传 `Upgrade` / `Connection`**，否则 WebSocket 握手会失败。

## 6. systemd 常驻

```ini
# /etc/systemd/system/starhold.service
[Unit]
Description=Starhold online 2v2 server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/starhold/server
Environment=PORT=8787
Environment=HOST=127.0.0.1
Environment=DATA_DIR=/opt/starhold/server/data
ExecStart=/usr/bin/node src/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now starhold
systemctl status starhold
```

## 7. Docker

```dockerfile
FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY src ./src
COPY web ./web
EXPOSE 8787
CMD ["node", "src/server.js"]
```

## 8. 客户端接入

* **同源**：客户端留空"联机服务器地址"时，自动连 `ws(s)://<当前域名>/ws`
* **跨域**：大厅里填 `wss://game.example.com/ws`，或用链接参数
  `https://<页面域名>/?server=wss://game.example.com/ws`
* 客户端会把地址记在 `localStorage["starhold-server"]`

## 9. WebSocket 协议

**客户端 → 服务端**

| type | 载荷 | 说明 |
| --- | --- | --- |
| `identify` | `{deviceId, name}` | 绑定设备身份（战绩按 deviceId 归档） |
| `listRooms` | — | 拉取公开房间列表 |
| `createRoom` | `{name, isPublic, allowSpectators, timeout}` | 开房（自己入座 0 号席） |
| `joinRoom` | `{code}` | 用房码加入（满员则转观战） |
| `spectateRoom` | `{code}` | 观战（只读） |
| `ready` | `{ready}` | 就绪 |
| `startMatch` | — | 房主开局（需双方就绪且在线） |
| `configure` | `{roles:[2], decks:[deck]}` | 私密提交两名角色 + 共享卡组 |
| `intent` | `{intent}` | **唯一改动对局的入口** |
| `resync` | — | 请求重发全量快照 |
| `reconnect` | `{code, token}` | 断线重连（保留席位 token） |
| `leaveRoom` | — | 离开 |
| `rematch` | — | 再来一局 |
| `stats` | — | 拉取个人战绩 |

**服务端 → 客户端**

```
identified   { stats }
room-list    { rooms[] }
room-state   { room }
game-state   { state, version, viewer:{seat}, connection:{paused,...} }
stats        { stats }
notice/error { message }
```

**意图（intent.action）全集**

`useHand` / `useAction` / `unlockExtra` / `endTurn` / `buyAction` / `specialDraw` /
`expandSlots` / `heavyTalent` / `troopJoin` / `troopSkip` / `finishExchange` /
`fraudResponse` / `fraudSkip` / `fraudDiscard` / `handDiscard` / `resign`

服务端会自行判定当前行动方并校验席位归属，客户端**只发意图、不预判结果**。

## 10. 数据与备份

* 主库：`data/starhold.db`（SQLite，WAL 模式）
* 表：`player_stats`（累计战绩）、`matches`（每场明细，含角色、对手、房间码、结局）

```bash
# 备份
sqlite3 data/starhold.db ".backup 'backup/starhold-$(date +%F).db'"
# 查最近战绩
sqlite3 -header -column data/starhold.db "SELECT name,outcome,reason,roles,opponent FROM matches ORDER BY id DESC LIMIT 20;"
```

## 11. 运维要点

* 健康检查：`GET /healthz` → `{"ok":true,"rooms":N,"store":"sqlite|json|memory|off"}`（带 CORS 头，可跨域探活）
* 静态页压缩：`text/html|js|css|json|svg` 自动 gzip（单文件客户端 285KB → 70KB），弱网首屏与冷启动体感差别很大
* 心跳：服务端每 25 秒向所有连接发协议层 ping（并清理死连接），客户端每 60 秒发一帧应用层 `ping`。
  两者共同保证托管平台免费实例在**对局期间不会因空闲而休眠**，同时能及时发现断线。
* 断线：任一方掉线 → 对局暂停 → 等待 `roomTimeout` 秒（默认 60，可 10~300）→ 仍没回来判负
* 重连：客户端持有 `seatToken`，用 `reconnect{code,token}` 恢复席位
* 房间回收：全部玩家离线后自动清理，不会堆积空房
* 观战：房内第三个及以后的人自动进入观战，只读、看不到任何人的手牌内容
