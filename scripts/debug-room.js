
const WebSocket = require("/workspace/server/node_modules/ws");
const code = process.argv[2];
const ws = new WebSocket("ws://127.0.0.1:8787/ws");
ws.on("open", () => {
  ws.send(JSON.stringify({ type: "identify", deviceId: "debug-1", name: "调试" }));
  setTimeout(() => ws.send(JSON.stringify({ type: "spectateRoom", code })), 200);
});
ws.on("message", raw => {
  const m = JSON.parse(String(raw));
  if (m.type === "game-state") {
    const s = m.state;
    console.log("VERSION", m.version, "PHASE", s.phase, "ROUND", s.round);
    console.log("UNITS", s.units.map(u => u.char + "#" + u.id + "@c" + u.ownerControllerId + " hp" + u.hp + "/" + u.mhp + " cost" + u.cost + " troops" + u.troops).join(" | "));
    console.log("DECISION", JSON.stringify(s.decision));
    console.log("CONTROLLERS", JSON.stringify(s.controllers.map(c => ({ id: c.id, handCount: c.handCount, deckCount: c.deckCount, handLimit: c.handLimit }))));
    console.log("LOGS(last 12)");
    (s.logs || []).slice(-12).forEach(l => console.log("   ", l.round, l.text));
    process.exit(0);
  } else if (m.type === "error") { console.log("ERROR", m.message); process.exit(1); }
});
setTimeout(() => { console.log("TIMEOUT"); process.exit(2); }, 6000);
