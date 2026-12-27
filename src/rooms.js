"use strict";
/*
 * 房间与对局管理：服务端是唯一权威。
 * 房间 = 2 个席位，每席 2 名角色（共享一副牌库、一副共享手牌），与本地 2v2 规则完全一致。
 * 状态机：waiting（等人/就绪）→ config（双方私密配卡）→ playing（对局）→ finished（结算落库）
 */

const crypto = require("crypto");
const { LocalEngine } = require("./engine.js");
const { projectTeamState } = require("./project.js");

const SEAT_COUNT = 2;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

const INTENT_ACTIONS = new Set([
  "useHand", "useAction", "unlockExtra", "endTurn",
  "buyAction", "specialDraw", "expandSlots", "finishExchange",
  "heavyTalent", "troopJoin", "troopSkip",
  "handDiscard", "fraudResponse", "fraudSkip", "fraudDiscard"
]);

function randomCode(taken) {
  for (let attempt = 0; attempt < 200; attempt++) {
    let code = "";
    const bytes = crypto.randomBytes(CODE_LENGTH);
    for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    if (!taken.has(code)) return code;
  }
  throw new Error("房间码空间耗尽");
}

function randomToken() { return crypto.randomBytes(12).toString("hex"); }

function addLog(state, text) {
  state.logs.push({ seq: state.logs.length + 1, round: state.round, text });
}

class Seat {
  constructor(index) {
    this.index = index;
    this.player = null;
    this.token = randomToken();
    this.name = "";
    this.deviceId = "";
    this.connected = false;
    this.ready = false;
    this.configured = false;
    this.roles = null;
    this.decks = null;
  }
  get empty() { return !this.player; }
}

class Room {
  constructor(options) {
    this.code = options.code;
    this.name = options.name || "未命名房间";
    this.isPublic = options.isPublic !== false;
    this.allowSpectators = options.allowSpectators !== false;
    this.timeoutSec = Math.min(300, Math.max(10, Number(options.timeout) || 60));
    this.phase = "waiting";
    this.hostSeat = 0;
    this.seats = Array.from({ length: SEAT_COUNT }, (_, index) => new Seat(index));
    this.spectators = new Set();
    this.state = null;
    this.version = 0;
    this.paused = false;
    this.disconnectedSeat = null;
    this.disconnectDeadline = 0;
    this.disconnectTimer = null;
    this.cleanupTimer = null;
    this.result = null;
    this.startedAt = 0;
    this.createdAt = Date.now();
  }

  get hostSeatIndex() { return this.hostSeat; }
  get occupiedCount() { return this.seats.filter(seat => !seat.empty).length; }
  seatOfPlayer(player) { return this.seats.find(seat => seat.player === player) || null; }
  seatByToken(token) { return this.seats.find(seat => seat.token === token) || null; }
  get members() {
    const list = [];
    for (const seat of this.seats) if (seat.player) list.push({ player: seat.player, seat });
    for (const player of this.spectators) list.push({ player, seat: null });
    return list;
  }
}

class RoomManager {
  constructor(io, store) {
    this.io = io;
    this.store = store;
    this.rooms = new Map();
    this.players = new Map();
  }

  /* ---------- 玩家与连接 ---------- */

  attach(socket, playerId) {
    let player = this.players.get(playerId);
    if (!player) {
      player = { id: playerId, name: "", deviceId: "", socket: null, room: null, seat: null, spectator: false };
      this.players.set(playerId, player);
    }
    if (player.socket && player.socket !== socket) {
      try { player.socket.close(); } catch { /* ignore */ }
    }
    player.socket = socket;
    return player;
  }

  identify(player, deviceId, name) {
    player.deviceId = String(deviceId || "").slice(0, 64);
    if (name) player.name = String(name).slice(0, 16);
    // 昵称变更同步到席位，房主/玩家列表与战绩都显示最新名字。
    if (player.seat && player.name) player.seat.name = player.name;
    return this.store.getStats(player.deviceId);
  }

  stats(player) { return this.store.getStats(player.deviceId); }

  /* ---------- 房间生命周期 ---------- */

  createRoom(player, options) {
    const code = randomCode(new Set(this.rooms.keys()));
    const room = new Room({ ...options, code });
    this.rooms.set(code, room);
    this.joinRoom(player, code, { silent: true });
    room.phase = "waiting";
    this.io.send(player, { type: "room-state", room: this.roomState(room, player) });
    this.broadcastRoomState(room);
    return room;
  }

  listRooms() {
    const rooms = [];
    for (const room of this.rooms.values()) {
      if (!room.isPublic) continue;
      if (room.phase === "finished") continue;
      rooms.push({
        code: room.code,
        name: room.name,
        host: room.seats.find(seat => !seat.empty)?.name || "",
        players: room.occupiedCount,
        status: this.statusText(room),
        phase: room.phase,
        canJoin: room.phase === "waiting" && room.occupiedCount < SEAT_COUNT,
        canSpectate: room.allowSpectators && room.phase !== "waiting"
      });
    }
    return rooms.sort((a, b) => a.code.localeCompare(b.code));
  }

  joinRoom(player, code, options = {}) {
    const room = this.rooms.get(String(code || "").toUpperCase());
    if (!room) throw new Error("房间不存在或已关闭");
    if (room.phase === "finished") throw new Error("该房间的对局已结束");
    if (player.room) this.leaveRoom(player, { silent: true });

    const emptySeat = room.seats.find(seat => seat.empty);
    if (emptySeat) {
      emptySeat.player = player;
      emptySeat.name = player.name || `玩家${emptySeat.index + 1}`;
      emptySeat.deviceId = player.deviceId;
      emptySeat.connected = true;
      emptySeat.ready = false;
      emptySeat.configured = false;
      emptySeat.roles = null;
      emptySeat.decks = null;
      player.room = room;
      player.seat = emptySeat;
      player.spectator = false;
    } else {
      if (!room.allowSpectators) throw new Error("房间已满且不允许观战");
      room.spectators.add(player);
      player.room = room;
      player.seat = null;
      player.spectator = true;
    }

    if (!options.silent) {
      this.io.send(player, { type: "room-state", room: this.roomState(room, player) });
      this.broadcastRoomState(room);
    }
    return room;
  }

  spectateRoom(player, code) {
    const room = this.rooms.get(String(code || "").toUpperCase());
    if (!room) throw new Error("房间不存在或已关闭");
    if (!room.allowSpectators) throw new Error("该房间不允许观战");
    if (player.room) this.leaveRoom(player, { silent: true });
    room.spectators.add(player);
    player.room = room;
    player.seat = null;
    player.spectator = true;
    this.io.send(player, { type: "room-state", room: this.roomState(room, player) });
    this.broadcastRoomState(room);
    return room;
  }

  leaveRoom(player, options = {}) {
    const room = player.room;
    if (!room) return;
    const seat = player.seat;
    player.room = null;
    player.seat = null;
    player.spectator = false;

    if (seat) {
      seat.player = null;
      seat.connected = false;
      seat.ready = false;
      seat.configured = false;
      seat.roles = null;
      seat.decks = null;
      seat.token = randomToken();
      if (seat.index === room.hostSeat) {
        const heir = room.seats.find(other => !other.empty);
        if (heir) room.hostSeat = heir.index;
      }
      if (room.phase === "playing") {
        this.beginDisconnect(room, seat.index);
      } else if (room.phase === "config") {
        room.phase = "waiting";
      }
    } else {
      room.spectators.delete(player);
    }

    if (!options.silent) {
      this.io.send(player, { type: "left-room" });
      this.broadcastRoomState(room);
    }
    if (room.occupiedCount === 0 && room.spectators.size === 0) this.destroyRoom(room);
  }

  destroyRoom(room) {
    if (room.disconnectTimer) clearTimeout(room.disconnectTimer);
    room.disconnectTimer = null;
    if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
    room.cleanupTimer = null;
    for (const { player } of room.members) {
      player.room = null;
      player.seat = null;
      player.spectator = false;
    }
    this.rooms.delete(room.code);
  }

  /* ---------- 房间内操作 ---------- */

  setReady(player, ready) {
    const room = player.room;
    if (!room || !player.seat) throw new Error("您不在房间中");
    if (room.phase !== "waiting") throw new Error("当前阶段无法修改就绪状态");
    player.seat.ready = !!ready;
    this.broadcastRoomState(room);
  }

  startMatch(player) {
    const room = player.room;
    if (!room || !player.seat) throw new Error("您不在房间中");
    if (room.phase !== "waiting") throw new Error("当前阶段无法开始对战");
    if (room.occupiedCount !== SEAT_COUNT) throw new Error("需要两位玩家都已加入");
    if (!room.seats.every(seat => seat.ready && seat.connected)) throw new Error("两位玩家都需就绪且在线");
    room.phase = "config";
    this.broadcastRoomState(room);
  }

  configure(player, payload) {
    const room = player.room;
    if (!room || !player.seat) throw new Error("您不在房间中");
    if (room.phase !== "config") throw new Error("当前阶段无法配置角色与卡组");
    const roles = Array.isArray(payload?.roles) ? payload.roles.map(role => String(role)) : [];
    const decks = Array.isArray(payload?.decks) ? payload.decks : [];
    const invalid = LocalEngine.validateTeamConfig({ roles, decks });
    if (invalid) throw new Error(invalid);

    player.seat.roles = roles;
    player.seat.decks = decks;
    player.seat.configured = true;
    this.broadcastRoomState(room);

    if (room.seats.every(seat => seat.configured)) this.beginMatch(room);
  }

  beginMatch(room) {
    const configs = room.seats.map(seat => ({ roles: seat.roles.slice(), decks: seat.decks.map(deck => ({ ...deck })) }));
    const state = LocalEngine.createGame(configs);
    state.mode = "online2v2";
    room.state = state;
    room.phase = "playing";
    room.version = 0;
    room.startedAt = Date.now();
    room.result = null;
    this.broadcastRoomState(room);
    this.broadcastState(room);
  }

  rematch(player) {
    const room = player.room;
    if (!room) throw new Error("您不在房间中");
    if (room.phase !== "finished") throw new Error("对局尚未结束");
    room.phase = "config";
    room.state = null;
    room.result = null;
    room.paused = false;
    room.disconnectedSeat = null;
    for (const seat of room.seats) {
      seat.configured = false;
      seat.roles = null;
      seat.decks = null;
      seat.ready = true;
    }
    this.broadcastRoomState(room);
  }

  /* ---------- 意图处理 ---------- */

  applyIntent(player, intent) {
    const room = player.room;
    if (!room) throw new Error("您不在房间中");
    if (!player.seat) throw new Error("观战端为只读模式");
    if (room.phase !== "playing" || !room.state) throw new Error("当前没有进行中的对局");
    if (room.paused) throw new Error("对局已暂停，等待对方重连");
    if (!intent || typeof intent.action !== "string") throw new Error("非法操作");

    const state = room.state;
    if (intent.action === "resign") {
      this.concede(room, player.seat.index);
      return;
    }
    if (!INTENT_ACTIONS.has(intent.action)) throw new Error("未知操作");

    const actor = this.resolveActor(state, intent, player.seat.index);
    if (!actor) throw new Error("当前不是您的操作时机");
    if (LocalEngine.controllerIdOf(actor) !== player.seat.index) throw new Error("当前不是您的操作时机");

    const result = LocalEngine.applyIntent(state, actor.id, intent);
    if (!result || !result.ok) {
      throw new Error((result && result.error) || "操作无效");
    }
    this.afterMutation(room);
  }

  resolveActor(state, intent, seatIndex) {
    if (state.phase === "fraudResponse") {
      const ids = state.fraud?.responderIds || [];
      const requested = intent.responderId !== undefined ? Number(intent.responderId) : null;
      if (requested !== null && ids.includes(requested)) return LocalEngine.getUnit(state, requested);
      const fallback = LocalEngine.currentResponsePlayer(state);
      if (fallback && LocalEngine.controllerIdOf(fallback) === seatIndex) return fallback;
      return null;
    }
    return LocalEngine.activePlayer(state);
  }

  afterMutation(room) {
    this.broadcastState(room);
    if (room.state.phase === "gameOver" && room.phase === "playing") this.finishMatch(room);
  }

  concede(room, seatIndex) {
    const state = room.state;
    if (!state || state.phase === "gameOver") return;
    state.phase = "gameOver";
    state.loser = seatIndex;
    state.winner = 1 - seatIndex;
    state.endReason = "surrender";
    addLog(state, `玩家 ${seatIndex + 1} 投降，玩家 ${state.winner + 1} 获胜`);
    this.afterMutation(room);
  }

  finishMatch(room) {
    room.phase = "finished";
    const state = room.state;
    room.result = { winner: state.winner, endReason: state.endReason };
    const endedAt = Date.now();
    for (const seat of room.seats) {
      if (!seat.player) continue;
      const outcome = state.winner === null ? "draw" : (state.winner === seat.index ? "win" : "loss");
      const rival = room.seats[seat.index === 0 ? 1 : 0];
      this.store.recordMatch({
        roomCode: room.code,
        deviceId: seat.deviceId || seat.player.deviceId,
        name: seat.name,
        outcome,
        winnerSeat: state.winner,
        loserSeat: state.loser,
        reason: state.endReason,
        roles: seat.roles || [],
        opponent: `${rival.name}（${(rival.roles || []).join(" / ")}）`,
        startedAt: room.startedAt,
        endedAt
      });
    }
    this.broadcastRoomState(room);
    this.broadcastStats(room);
    this.cleanupRoomIfEmpty(room);
  }

  /* ---------- 断线与重连 ---------- */

  beginDisconnect(room, seatIndex) {
    room.paused = true;
    room.disconnectedSeat = seatIndex;
    room.disconnectDeadline = Date.now() + room.timeoutSec * 1000;
    if (room.disconnectTimer) clearTimeout(room.disconnectTimer);
    room.disconnectTimer = setTimeout(() => {
      room.disconnectTimer = null;
      if (!room.paused) return;
      const state = room.state;
      if (state && state.phase !== "gameOver") {
        LocalEngine.forceGameOver(state, seatIndex, "disconnect");
        this.afterMutation(room);
      } else {
        room.paused = false;
      }
      this.broadcastRoomState(room);
      this.cleanupRoomIfEmpty(room);
    }, room.timeoutSec * 1000);
    if (room.disconnectTimer.unref) room.disconnectTimer.unref();
    this.broadcastRoomState(room);
    this.broadcastState(room);
  }

  reconnect(player, code, token) {
    const room = this.rooms.get(String(code || "").toUpperCase());
    if (!room) throw new Error("房间不存在或已关闭");
    const seat = room.seatByToken(String(token || ""));
    if (!seat) throw new Error("重连凭证已失效");
    if (seat.player && seat.player !== player) {
      // 断线重连：只迁移席位归属，保留席位 token 以便再次重连。
      const stale = seat.player;
      stale.room = null;
      stale.seat = null;
      stale.spectator = false;
    }
    if (player.room && player.room !== room) this.leaveRoom(player, { silent: true });

    seat.player = player;
    seat.name = player.name || seat.name;
    seat.deviceId = player.deviceId || seat.deviceId;
    seat.connected = true;
    player.room = room;
    player.seat = seat;
    player.spectator = false;

    if (room.paused && room.disconnectedSeat === seat.index) {
      room.paused = false;
      room.disconnectedSeat = null;
      room.disconnectDeadline = 0;
      if (room.disconnectTimer) clearTimeout(room.disconnectTimer);
      room.disconnectTimer = null;
      addLog(room.state, `玩家 ${seat.index + 1} 已重新连接，对局继续`);
    }
    this.io.send(player, { type: "room-state", room: this.roomState(room, player) });
    if (room.state) this.io.send(player, this.gameStateMessage(room, player));
    this.broadcastRoomState(room);
    this.broadcastState(room);
    return room;
  }

  disconnectSocket(socket) {
    const touched = new Set();
    for (const player of this.players.values()) {
      if (player.socket !== socket) continue;
      player.socket = null;
      const room = player.room;
      if (!room) continue;
      const seat = player.seat;
      if (!seat) { room.spectators.delete(player); touched.add(room); continue; }
      seat.connected = false;
      touched.add(room);
      if (room.phase === "playing") this.beginDisconnect(room, seat.index);
      else this.broadcastRoomState(room);
    }
    for (const room of touched) this.cleanupRoomIfEmpty(room);
  }

  /* 无人在线时回收房间，避免长时间运行后内存里堆积空房。 */
  anyConnected(room) {
    for (const seat of room.seats) if (seat.player && seat.connected) return true;
    for (const player of room.spectators) if (player.socket) return true;
    return false;
  }

  cleanupRoomIfEmpty(room) {
    if (this.anyConnected(room)) return;
    if (room.phase === "playing" || room.phase === "config") {
      // 断线重连窗口内保留房间
      if (room.cleanupTimer) return;
      room.cleanupTimer = setTimeout(() => {
        room.cleanupTimer = null;
        if (!this.anyConnected(room)) this.destroyRoom(room);
      }, room.timeoutSec * 1000);
      if (room.cleanupTimer.unref) room.cleanupTimer.unref();
      return;
    }
    this.destroyRoom(room);
  }

  /* ---------- 广播 ---------- */

  statusText(room) {
    return { waiting: "等待玩家", config: "配置中", playing: "进行中", finished: "已结束" }[room.phase] || room.phase;
  }

  roomState(room, viewer) {
    const viewerSeat = viewer && viewer.seat ? viewer.seat.index : null;
    const revealRoles = room.phase === "playing" || room.phase === "finished";
    return {
      code: room.code,
      name: room.name,
      status: this.statusText(room),
      phase: room.phase,
      isHost: viewerSeat !== null && viewerSeat === room.hostSeat,
      // 空位用 null 表示，客户端据此统计已加入人数；角色在开局前保密。
      players: room.seats.map(seat => seat.empty ? null : ({
        index: seat.index,
        name: seat.name,
        isHost: seat.index === room.hostSeat,
        connected: seat.connected,
        ready: seat.ready,
        configured: seat.configured,
        roles: revealRoles ? seat.roles.slice() : null
      })),
      viewerSeat,
      seatToken: viewerSeat !== null ? room.seats[viewerSeat].token : null,
      allowSpectators: room.allowSpectators,
      paused: room.paused,
      disconnectedSeat: room.disconnectedSeat,
      disconnectDeadline: room.disconnectDeadline,
      result: room.result,
      spectatorCount: room.spectators.size
    };
  }

  gameStateMessage(room, viewer) {
    const viewerSeat = viewer && viewer.seat ? viewer.seat.index : null;
    return {
      type: "game-state",
      roomCode: room.code,
      version: room.version,
      state: projectTeamState(room.state, viewerSeat),
      viewer: { seat: viewerSeat },
      connection: {
        paused: room.paused,
        disconnectedSeat: room.disconnectedSeat,
        disconnectDeadline: room.disconnectDeadline
      }
    };
  }

  broadcastRoomState(room) {
    for (const { player } of room.members) {
      this.io.send(player, { type: "room-state", room: this.roomState(room, player) });
    }
  }

  broadcastState(room) {
    if (!room.state) return;
    room.version += 1;
    for (const { player } of room.members) {
      this.io.send(player, this.gameStateMessage(room, player));
    }
  }

  broadcastStats(room) {
    for (const { player } of room.members) {
      this.io.send(player, { type: "stats", stats: this.store.getStats(player.deviceId), statsMode: this.store.kind });
    }
  }
}

module.exports = { RoomManager, Room, Seat, SEAT_COUNT, INTENT_ACTIONS };
