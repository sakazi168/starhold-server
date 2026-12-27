"use strict";
/*
 * 战绩存储：优先使用 node:sqlite（Node 22.5+ / 23.4+），不可用时退回 JSON 文件。
 * 对外接口：
 *   recordMatch(entry)  写入一场对局并更新累计战绩
 *   getStats(deviceId)   读取某设备的累计战绩（含历史）
 *   recentMatches(limit) 最近若干场（运维查看用）
 */

const fs = require("fs");
const path = require("path");

const OUTCOME_LABEL = { win: "胜利", loss: "失败", draw: "平局" };
const REASON_LABEL = { hp: "HP 判负", surrender: "投降", disconnect: "断线超时判负" };

function emptyStats() {
  return { total: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, history: [] };
}

class SqliteStore {
  constructor(file) {
    const { DatabaseSync } = require("node:sqlite");
    this.kind = "sqlite";
    this.file = file;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS player_stats (
        device_id TEXT PRIMARY KEY,
        name TEXT,
        total INTEGER NOT NULL DEFAULT 0,
        wins INTEGER NOT NULL DEFAULT 0,
        losses INTEGER NOT NULL DEFAULT 0,
        draws INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        best_streak INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS matches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_code TEXT NOT NULL,
        device_id TEXT NOT NULL,
        name TEXT,
        outcome TEXT NOT NULL,
        winner_seat INTEGER,
        loser_seat INTEGER,
        reason TEXT,
        roles TEXT,
        opponent TEXT,
        started_at INTEGER NOT NULL,
        ended_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_matches_device ON matches(device_id, id DESC);
    `);
    this.insertMatch = this.db.prepare(
      "INSERT INTO matches (room_code, device_id, name, outcome, winner_seat, loser_seat, reason, roles, opponent, started_at, ended_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    this.upsertStats = this.db.prepare(`
      INSERT INTO player_stats (device_id, name, total, wins, losses, draws, streak, best_streak, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(device_id) DO UPDATE SET
        name = excluded.name,
        total = excluded.total,
        wins = excluded.wins,
        losses = excluded.losses,
        draws = excluded.draws,
        streak = excluded.streak,
        best_streak = excluded.best_streak,
        updated_at = excluded.updated_at
    `);
    this.selectStats = this.db.prepare("SELECT * FROM player_stats WHERE device_id = ?");
    this.selectHistory = this.db.prepare("SELECT * FROM matches WHERE device_id = ? ORDER BY id DESC LIMIT 30");
  }

  recordMatch(entry) {
    const now = entry.endedAt || Date.now();
    this.insertMatch.run(
      entry.roomCode, entry.deviceId, entry.name || "", entry.outcome,
      entry.winnerSeat ?? null, entry.loserSeat ?? null, entry.reason || "",
      JSON.stringify(entry.roles || []), entry.opponent || "",
      entry.startedAt || now, now);
    const current = this.selectStats.get(entry.deviceId);
    const stats = current
      ? { total: current.total, wins: current.wins, losses: current.losses, draws: current.draws, streak: current.streak, bestStreak: current.best_streak }
      : { total: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0 };
    stats.total += 1;
    if (entry.outcome === "win") {
      stats.wins += 1;
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    } else if (entry.outcome === "loss") {
      stats.losses += 1;
      stats.streak = 0;
    } else {
      stats.draws += 1;
      stats.streak = 0;
    }
    this.upsertStats.run(
      entry.deviceId, entry.name || "", stats.total, stats.wins, stats.losses, stats.draws,
      stats.streak, stats.bestStreak, now);
  }

  getStats(deviceId) {
    const stats = emptyStats();
    if (!deviceId) return stats;
    const row = this.selectStats.get(deviceId);
    if (row) {
      stats.total = row.total;
      stats.wins = row.wins;
      stats.losses = row.losses;
      stats.draws = row.draws;
      stats.streak = row.streak;
      stats.bestStreak = row.best_streak;
    }
    stats.history = this.selectHistory.all(deviceId).map(row => ({
      result: OUTCOME_LABEL[row.outcome] || row.outcome,
      role: (JSON.parse(row.roles || "[]")).join(" / "),
      opponent: row.opponent || "",
      code: row.room_code,
      reason: REASON_LABEL[row.reason] || row.reason || "",
      time: row.ended_at
    }));
    return stats;
  }

  recentMatches(limit) {
    const stmt = this.db.prepare("SELECT * FROM matches ORDER BY id DESC LIMIT ?");
    return stmt.all(limit || 20);
  }

  close() { try { this.db.close(); } catch { /* ignore */ } }
}

class JsonStore {
  constructor(file) {
    this.kind = "json";
    this.file = file;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.data = { stats: {}, matches: [] };
    try {
      this.data = JSON.parse(fs.readFileSync(file, "utf8"));
      if (!this.data || typeof this.data !== "object") this.data = { stats: {}, matches: [] };
    } catch { /* 首次启动无文件 */ }
    if (!this.data.stats) this.data.stats = {};
    if (!Array.isArray(this.data.matches)) this.data.matches = [];
  }

  flush() {
    const tmp = this.file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), "utf8");
    fs.renameSync(tmp, this.file);
  }

  recordMatch(entry) {
    const now = entry.endedAt || Date.now();
    this.data.matches.push({
      roomCode: entry.roomCode, deviceId: entry.deviceId, name: entry.name || "",
      outcome: entry.outcome, winnerSeat: entry.winnerSeat ?? null, loserSeat: entry.loserSeat ?? null,
      reason: entry.reason || "", roles: entry.roles || [], opponent: entry.opponent || "",
      startedAt: entry.startedAt || now, endedAt: now
    });
    if (this.data.matches.length > 2000) this.data.matches = this.data.matches.slice(-2000);
    const key = entry.deviceId;
    const stats = this.data.stats[key] || { name: "", total: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0 };
    stats.name = entry.name || stats.name;
    stats.total += 1;
    if (entry.outcome === "win") { stats.wins += 1; stats.streak += 1; stats.bestStreak = Math.max(stats.bestStreak, stats.streak); }
    else if (entry.outcome === "loss") { stats.losses += 1; stats.streak = 0; }
    else { stats.draws += 1; stats.streak = 0; }
    this.data.stats[key] = stats;
    this.flush();
  }

  getStats(deviceId) {
    const stats = emptyStats();
    if (!deviceId) return stats;
    const row = this.data.stats[deviceId];
    if (row) {
      stats.total = row.total; stats.wins = row.wins; stats.losses = row.losses;
      stats.draws = row.draws; stats.streak = row.streak; stats.bestStreak = row.bestStreak;
    }
    stats.history = this.data.matches
      .filter(match => match.deviceId === deviceId)
      .slice(-30).reverse()
      .map(match => ({
        result: OUTCOME_LABEL[match.outcome] || match.outcome,
        role: (match.roles || []).join(" / "),
        opponent: match.opponent || "",
        code: match.roomCode,
        reason: REASON_LABEL[match.reason] || match.reason || "",
        time: match.endedAt
      }));
    return stats;
  }

  recentMatches(limit) { return this.data.matches.slice(-(limit || 20)).reverse(); }
}

/* 内存档：不落库。
   适用场景：托管平台免费实例没有持久盘，实例休眠/重建后战绩本来也留不住，
   这时直接放弃持久化，可以省掉卷、$DATA_DIR 挂载和 node:sqlite 依赖。
   - kind "memory"：统计只在本次进程内累计，实例重启后清零（战绩页仍可用）
   - kind "off"   ：完全不记录，战绩页不显示 */
class MemoryStore {
  constructor(options = {}) {
    this.kind = options.disabled ? "off" : "memory";
    this.persistent = false;
    this.stats = new Map();
    this.matches = [];
  }

  recordMatch(entry) {
    if (this.kind === "off") return;
    const now = entry.endedAt || Date.now();
    const deviceId = entry.deviceId || "";
    this.matches.push({
      roomCode: entry.roomCode, deviceId, name: entry.name || "",
      outcome: entry.outcome, winnerSeat: entry.winnerSeat ?? null, loserSeat: entry.loserSeat ?? null,
      reason: entry.reason || "", roles: entry.roles || [], opponent: entry.opponent || "",
      startedAt: entry.startedAt || now, endedAt: now
    });
    if (this.matches.length > 200) this.matches.shift();
    const cur = this.stats.get(deviceId) || { name: "", total: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0 };
    cur.name = entry.name || cur.name;
    cur.total += 1;
    if (entry.outcome === "win") { cur.wins += 1; cur.streak += 1; cur.bestStreak = Math.max(cur.bestStreak, cur.streak); }
    else if (entry.outcome === "loss") { cur.losses += 1; cur.streak = 0; }
    else { cur.draws += 1; cur.streak = 0; }
    this.stats.set(deviceId, cur);
  }

  getStats(deviceId) {
    const stats = emptyStats();
    if (!deviceId || this.kind === "off") return stats;
    const row = this.stats.get(deviceId);
    if (row) {
      stats.total = row.total; stats.wins = row.wins; stats.losses = row.losses;
      stats.draws = row.draws; stats.streak = row.streak; stats.bestStreak = row.bestStreak;
    }
    stats.history = this.matches
      .filter(match => match.deviceId === deviceId)
      .slice(-30).reverse()
      .map(match => ({
        result: OUTCOME_LABEL[match.outcome] || match.outcome,
        role: (match.roles || []).join(" / "),
        opponent: match.opponent || "",
        code: match.roomCode,
        reason: REASON_LABEL[match.reason] || match.reason || "",
        time: match.endedAt
      }));
    return stats;
  }

  recentMatches(limit) { return this.matches.slice(-(limit || 20)).reverse(); }

  close() { /* 内存档无资源需要释放 */ }
}

function createStore(file, mode) {
  const wanted = String(mode || process.env.STATS || "sqlite").toLowerCase();
  if (wanted === "off" || wanted === "none" || wanted === "false") return new MemoryStore({ disabled: true });
  if (wanted === "memory" || wanted === "mem" || wanted === "tmp") return new MemoryStore();
  try {
    return new SqliteStore(file);
  } catch (error) {
    console.warn("[store] node:sqlite 不可用（" + error.message + "），改用 JSON 文件存储。");
    try {
      return new JsonStore(file.replace(/\.db$/, ".json"));
    } catch (jsonError) {
      console.warn("[store] JSON 文件存储也不可用（" + jsonError.message + "），改用内存存储。");
      return new MemoryStore();
    }
  }
}

module.exports = { createStore, emptyStats, MemoryStore, SqliteStore, JsonStore };
