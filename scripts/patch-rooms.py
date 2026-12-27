# -*- coding: utf-8 -*-
"""修正服务端房间状态的两个问题：房主席位固定、空位用 null 表示。"""
import sys, pathlib

TARGET = pathlib.Path("/workspace/server/src/rooms.js")
text = TARGET.read_text(encoding="utf-8")
edits = []

def E(old, new, tag):
    edits.append((tag, old, new))

E('''    this.phase = "waiting";
    this.seats = Array.from({ length: SEAT_COUNT }, (_, index) => new Seat(index));''',
  '''    this.phase = "waiting";
    this.hostSeat = 0;
    this.seats = Array.from({ length: SEAT_COUNT }, (_, index) => new Seat(index));''', "host-seat-init")

E('  get hostSeatIndex() { return this.seats.findIndex(seat => !seat.empty); }',
  '  get hostSeatIndex() { return this.hostSeat; }', "host-seat-getter")

E('''      isHost: viewerSeat !== null && viewerSeat === room.hostSeatIndex,
      players: room.seats.map(seat => ({
        index: seat.index,
        empty: seat.empty,
        name: seat.name,
        isHost: seat.index === room.hostSeatIndex,
        connected: seat.connected,
        ready: seat.ready,
        configured: seat.configured,
        roles: seat.configured ? seat.roles.slice() : null
      })),''',
  '''      isHost: viewerSeat !== null && viewerSeat === room.hostSeat,
      // 空位用 null 表示，客户端据此统计已加入人数；角色在开局前保密。
      players: room.seats.map(seat => seat.empty ? null : ({
        index: seat.index,
        name: seat.name,
        isHost: seat.index === room.hostSeat,
        connected: seat.connected,
        ready: seat.ready,
        configured: seat.configured,
        roles: revealRoles ? seat.roles.slice() : null
      })),''', "room-state-players")

E('''  roomState(room, viewer) {
    const viewerSeat = viewer && viewer.seat ? viewer.seat.index : null;
    return {''',
  '''  roomState(room, viewer) {
    const viewerSeat = viewer && viewer.seat ? viewer.seat.index : null;
    const revealRoles = room.phase === "playing" || room.phase === "finished";
    return {''', "room-state-reveal")

E('''      seat.token = randomToken();
      if (room.phase === "playing") {''',
  '''      seat.token = randomToken();
      if (seat.index === room.hostSeat) {
        const heir = room.seats.find(other => !other.empty);
        if (heir) room.hostSeat = heir.index;
      }
      if (room.phase === "playing") {''', "leave-host-transfer")

E('''    if (seat.player && seat.player !== player) {
      this.leaveRoom(seat.player, { silent: true });
    }''',
  '''    if (seat.player && seat.player !== player) {
      // 断线重连：只迁移席位归属，保留席位 token 以便再次重连。
      const stale = seat.player;
      stale.room = null;
      stale.seat = null;
      stale.spectator = false;
    }''', "reconnect-token")

failed = []
for tag, old, new in edits:
    count = text.count(old)
    if count != 1:
        failed.append((tag, count))
        continue
    text = text.replace(old, new, 1)
if failed:
    for tag, count in failed:
        print("FAIL", tag, "命中", count, "次")
    sys.exit(1)
TARGET.write_text(text, encoding="utf-8")
print("OK 服务端", len(edits), "处替换成功")