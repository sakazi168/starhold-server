"use strict";
/*
 * 星垒 · PVP 卡牌对战 —— 联机 2v2 权威服务端
 * 一个进程同时提供：
 *   - 静态页面（server/web/index.html）
 *   - WebSocket 端点 /ws
 * 环境变量：PORT（默认 8787）、HOST（默认 0.0.0.0）、DATA_DIR（默认 ./data）
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { WebSocketServer } = require("ws");

const { RoomManager } = require("./rooms.js");
const { createStore } = require("./store.js");

const PORT = Number(process.env.PORT || 8787);
/* 托管平台常把 HOST 设成 "[::]"（带方括号的 IPv6 未指定地址）。
   Node 的 listen(port, host) 会把它交给 getaddrinfo，遇到方括号直接 ENOTFOUND 抛错，
   服务会在启动瞬间崩溃 —— 平台看到"部署成功"却连不上，健康检查必然失败。
   这里统一规范化：去掉方括号；"::" / "0.0.0.0" / 空 视为"监听所有网卡"（不传 host，走双栈）。 */
const RAW_HOST = String(process.env.HOST || "0.0.0.0").trim();
const HOST = RAW_HOST.replace(/^\[/, "").replace(/\]$/, "");
const LISTEN_ALL = !HOST || HOST === "::" || HOST === "0.0.0.0" || HOST === "*";
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "..", "data"));
const WEB_DIR = path.resolve(process.env.WEB_DIR || path.join(__dirname, "..", "web"));

fs.mkdirSync(DATA_DIR, { recursive: true });

/* STATS 决定战绩怎么存：
   sqlite（默认）= 落库到 DATA_DIR/starhold.db，跨重启保留
   memory        = 只在本次进程内累计，不落库（托管平台免费实例没持久盘时用）
   off           = 完全不记录战绩 */
const STATS_MODE = String(process.env.STATS || "sqlite").toLowerCase();
const store = createStore(path.join(DATA_DIR, "starhold.db"), STATS_MODE);
const io = {
  send(player, message) {
    if (!player || !player.socket) return;
    if (player.socket.readyState !== 1) return;
    try { player.socket.send(JSON.stringify(message)); } catch { /* 连接已断开 */ }
  }
};
const rooms = new RoomManager(io, store);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp"
};

/* 静态页预压缩缓存：单文件客户端约 285KB，gzip 后约 60KB。
   弱网 / 移动端 / 限速隧道下首屏差别巨大，压缩后还能显著缩短托管平台的冷启动体感。 */
const gzipCache = new Map();

function gzipFor(target, data) {
  const cached = gzipCache.get(target);
  if (cached && cached.mtime === data.mtimeMs && cached.size === data.length) return cached.buffer;
  const buffer = zlib.gzipSync(data, { level: 9 });
  gzipCache.set(target, { mtime: data.mtimeMs, size: data.length, buffer });
  return buffer;
}

function serveStatic(req, res) {
  const url = new URL(req.url, "http://localhost");
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/" || pathname === "") pathname = "/index.html";
  const target = path.join(WEB_DIR, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ""));
  if (!target.startsWith(WEB_DIR)) { res.writeHead(403); return res.end("forbidden"); }
  fs.readFile(target, (error, data) => {
    if (error) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      return res.end("404");
    }
    const ext = path.extname(target).toLowerCase();
    const compressible = ext === ".html" || ext === ".js" || ext === ".css" || ext === ".json" || ext === ".svg";
    const accept = String(req.headers["accept-encoding"] || "");
    const useGzip = compressible && /\bgzip\b/.test(accept);
    const body = useGzip ? gzipFor(target, data) : data;
    const headers = {
      "content-type": MIME[ext] || "application/octet-stream",
      "cache-control": ext === ".html" ? "no-cache" : "public, max-age=300",
      "content-length": body.length,
      vary: "Accept-Encoding"
    };
    if (useGzip) headers["content-encoding"] = "gzip";
    res.writeHead(200, headers);
    res.end(body);
  });
}

function handleRequest(req, res) {
  // 取规范化路径：去掉查询串与结尾斜杠，避免平台用 /healthz/ 或 /healthz?x=1 探测时落到静态页分支
  const reqPath = String(req.url || "").split("?")[0].replace(/\/+$/, "") || "/";
  if (reqPath === "/favicon.ico") { res.writeHead(204); return res.end(); }
  if (reqPath === "/healthz") {
    res.writeHead(200, {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "cache-control": "no-store"
    });
    return res.end(JSON.stringify({ ok: true, rooms: rooms.rooms.size, store: store.kind }));
  }
  serveStatic(req, res);
}

const server = http.createServer(handleRequest);

/* 自管 upgrade：部分隧道/反代会改写路径，这里放宽到"路径以 /ws 结尾"，
   同时记录实际收到的路径，便于排查代理改写。 */
const wss = new WebSocketServer({ noServer: true });
function handleUpgrade(request, socket, head) {
  let pathname = "";
  try { pathname = new URL(request.url, "http://localhost").pathname; } catch { pathname = request.url || ""; }
  if (!/\/ws\/?$/.test(pathname)) {
    try { socket.write("HTTP/1.1 404 Not Found\r\n\r\n"); } catch { /* ignore */ }
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, ws => wss.emit("connection", ws, request));
}
server.on("upgrade", handleUpgrade);

let playerSeq = 0;

/* 心跳：托管平台的免费实例会在空闲 15 分钟后休眠，正在对局的房间会被直接掐断。
   这里双向保活——协议层 ping 用于发现死连接，应用层 ping 让流量持续到达。 */
const HEARTBEAT_MS = 25000;
const heartbeatTimer = setInterval(() => {
  for (const socket of wss.clients) {
    if (socket.readyState !== 1) continue;
    if (socket.isAlive === false) { try { socket.terminate(); } catch { /* ignore */ } continue; }
    socket.isAlive = false;
    try { socket.ping(); } catch { /* ignore */ }
  }
}, HEARTBEAT_MS);
if (heartbeatTimer.unref) heartbeatTimer.unref();

wss.on("connection", socket => {
  playerSeq += 1;
  const playerId = `p${Date.now().toString(36)}-${playerSeq}`;
  const player = rooms.attach(socket, playerId);
  socket.isAlive = true;
  socket.on("pong", () => { socket.isAlive = true; });

  socket.on("message", raw => {
    let message;
    try { message = JSON.parse(String(raw)); }
    catch { return io.send(player, { type: "error", message: "消息格式错误" }); }
    if (!message || typeof message.type !== "string") return;
    try {
      handleMessage(player, message);
    } catch (error) {
      io.send(player, { type: "error", message: error && error.message ? error.message : "服务器处理失败" });
    }
  });

  socket.on("close", () => rooms.disconnectSocket(socket));
  socket.on("error", () => rooms.disconnectSocket(socket));
});

function handleMessage(player, message) {
  switch (message.type) {
    case "identify": {
      const stats = rooms.identify(player, message.deviceId, message.name);
      io.send(player, { type: "identified", stats, statsMode: store.kind });
      return;
    }
    case "listRooms":
      io.send(player, { type: "room-list", rooms: rooms.listRooms() });
      return;
    case "createRoom":
      rooms.createRoom(player, {
        name: message.name,
        isPublic: message.isPublic,
        allowSpectators: message.allowSpectators,
        timeout: message.timeout
      });
      return;
    case "joinRoom":
      rooms.joinRoom(player, message.code);
      return;
    case "spectateRoom":
      rooms.spectateRoom(player, message.code);
      return;
    case "ready":
      rooms.setReady(player, message.ready);
      return;
    case "startMatch":
      rooms.startMatch(player);
      return;
    case "configure":
      rooms.configure(player, { roles: message.roles, decks: message.decks });
      return;
    case "intent":
      rooms.applyIntent(player, message.intent);
      return;
    case "resync": {
      const room = player.room;
      if (room && room.state) io.send(player, rooms.gameStateMessage(room, player));
      return;
    }
    case "reconnect":
      rooms.reconnect(player, message.code, message.token);
      return;
    case "leaveRoom":
      rooms.leaveRoom(player);
      return;
    case "rematch":
      rooms.rematch(player);
      return;
    case "stats":
      io.send(player, { type: "stats", stats: rooms.stats(player), statsMode: store.kind });
      return;
    case "ping":
      io.send(player, { type: "pong", at: Date.now() });
      return;
    default:
      io.send(player, { type: "error", message: "未知消息类型" });
  }
}

/* 统一的监听入口：HOST 规范化后，"所有网卡"走不传 host 的双栈绑定，
   否则指定 host。 */
function listenOn(target, port, label) {
  const ready = () => {
    console.log(`[星垒] ${label} http://${LISTEN_ALL ? "0.0.0.0/::" : HOST}:${port}  （WebSocket: ws://…:${port}/ws，战绩模式：${store.kind}）`);
  };
  if (LISTEN_ALL) target.listen(port, ready);
  else target.listen(port, HOST, ready);
}

server.on("error", error => {
  console.error(`[星垒] 主服务出错：${error && error.message}`);
});

listenOn(server, PORT, "联机 2v2 服务端已启动");

/* 端口兜底：托管平台注入的 PORT 与它实际探测的目标端口可能不一致
   （例如 Dockerfile 的 EXPOSE 8787 与平台默认目标端口 8080 不匹配），
   健康检查就会一直连不上。这里额外监听几个常见端口，
   它们共用同一套房间状态、同一份 WS 处理，任意端口被占用都不影响其它端口。 */
for (const extraPort of [8787, 8080]) {
  if (extraPort === PORT) continue;
  const extra = http.createServer(handleRequest);
  extra.on("upgrade", handleUpgrade);
  extra.on("error", error => {
    if (!error || error.code !== "EADDRINUSE") console.warn(`[网络] 端口 ${extraPort} 监听失败：${error && error.message}`);
  });
  listenOn(extra, extraPort, "[网络] 额外监听（兼容不同平台的探测端口）");
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    try { store.close && store.close(); } catch { /* ignore */ }
    process.exit(0);
  });
}
