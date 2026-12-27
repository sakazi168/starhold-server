# -*- coding: utf-8 -*-
"""把 index.html 从"联机 1v1"改造成"联机 2v2"。每处替换都必须唯一命中，否则整体中止。"""
import sys, pathlib

TARGET = pathlib.Path("/workspace/attachments/90c44886c3b1c19e/index.html")
text = TARGET.read_text(encoding="utf-8")
edits = []

def E(old, new, tag):
    edits.append((tag, old, new))

E('<p>本地双人 2v2；原联机 1v1 保持独立兼容。</p>',
  '<p>本地双人 2v2；联机 2v2 开房间对战，双方各带两名角色，规则与本地一致。</p>', "menu-hero")

E('<button class="menu-button" data-action="menu-online"><strong>联机 1v1</strong><small>保留原有房间、观战与跨设备同步</small></button>',
  '<button class="menu-button" data-action="menu-online"><strong>联机 2v2</strong><small>开房间联机对战：双方各带两名角色，共享卡组与手牌</small></button>', "menu-button")

E('setup.step = "roles"; setup.configSubmitted = false; setup.roles = [null, null]; setup.decks = [defaultDeck(), defaultDeck()];',
  'setup.step = "roles"; setup.configSubmitted = false; setup.roles = [null, null, null, null]; setup.decks = [defaultDeck(), defaultDeck()];', "online-reset")

E('''      if (setup.online) {
        const seat = online.seat ?? 0;
        const role = setup.roles[seat];
        const submitted = setup.configSubmitted;
        if (setup.step === "roles") {
          $("setupScreen").innerHTML = `<section class="panel setup-hero"><h2>私密选择角色</h2><p>仅您本人可见；提交前对端不会收到角色或卡组。</p></section>
            <section class="panel"><div class="role-options">${Object.keys(CHARACTERS).map(char => { const c = CHARACTERS[char]; return `<button class="role-option ${role === char ? "selected" : ""}" data-action="select-role" data-player="${seat}" data-role="${char}" ${submitted ? "disabled" : ""}><span class="role-letter">${char}</span><strong>MHP ${c.mhp}</strong><small>atk ${c.atk} · sp ${c.sp} · sd ${c.sd}</small></button>`; }).join("")}</div>
            <div class="button-row" style="margin-top:14px"><button class="primary" data-action="to-decks" ${submitted ? "disabled" : ""}>下一步：配置卡组</button></div></section>`;
        } else {''',
  '''      if (setup.online) {
        const seat = online.seat ?? 0;
        const slotA = seat * 2, slotB = seat * 2 + 1;
        const roleA = setup.roles[slotA];
        const roleB = setup.roles[slotB];
        const submitted = setup.configSubmitted;
        if (setup.step === "roles") {
          const roleGroup = (slot, current, other, label) => `<div><p class="tiny muted">${label}</p><div class="role-options" style="margin-bottom:12px">${Object.keys(CHARACTERS).map(char => {
            const c = CHARACTERS[char];
            const disabled = other === char && current !== char;
            return `<button class="role-option ${current === char ? "selected" : ""}" data-action="select-role" data-player="${slot}" data-role="${char}" ${submitted || disabled ? "disabled" : ""}><span class="role-letter">${char}</span><strong>MHP ${c.mhp}</strong><small>atk ${c.atk} · sp ${c.sp} · sd ${c.sd}</small></button>`;
          }).join("")}</div></div>`;
          $("setupScreen").innerHTML = `<section class="panel setup-hero"><h2>私密选择两名角色</h2><p>仅您本人可见；提交前对端不会收到角色或卡组。同一玩家的两名角色必须不同。</p></section>
            <section class="panel"><div class="role-groups">${roleGroup(slotA, roleA, roleB, "角色 1")}${roleGroup(slotB, roleB, roleA, "角色 2")}</div>
            <div class="button-row" style="margin-top:14px"><button class="primary" data-action="to-decks" ${submitted ? "disabled" : ""}>下一步：配置共享卡组</button></div></section>`;
        } else {''', "online-roles-ui")

E('''          $("setupScreen").innerHTML = `<section class="panel"><h2 class="section-title">私密配置卡组</h2><p class="section-subtitle">玩家 ${seat + 1} · 角色 ${role || "未选择"} · 仅本人可见</p>''',
  '''          $("setupScreen").innerHTML = `<section class="panel"><h2 class="section-title">私密配置共享卡组</h2><p class="section-subtitle">玩家 ${seat + 1} · 角色 ${roleA || "未选择"} / ${roleB || "未选择"} · 两名角色共用同一副牌库与共享手牌 · 仅本人可见</p>''', "online-deck-ui")

E('''        if (setup.online) {
          if (!setup.roles[online.seat]) return showToast("请先选择您的角色");
        } else {''',
  '''        if (setup.online) {
          const seat = online.seat ?? 0;
          const roles = [setup.roles[seat * 2], setup.roles[seat * 2 + 1]];
          if (!roles[0] || !roles[1]) return showToast("请先为您的两名角色各选一个角色");
          if (roles[0] === roles[1]) return showToast("同一玩家的两名角色必须不同");
        } else {''', "to-decks")

E('      if (action === "select-role") { setup.roles[pid] = button.dataset.role; render(); }',
  '''      if (action === "select-role") {
        if (setup.online) {
          const seat = online.seat ?? 0;
          const other = setup.roles[pid === seat * 2 ? seat * 2 + 1 : seat * 2];
          if (other === button.dataset.role && setup.roles[pid] !== button.dataset.role) return showToast("同一玩家的两名角色必须不同");
        }
        setup.roles[pid] = button.dataset.role; render();
      }''', "select-role")

E('''          if (!setup.roles[seat]) return showToast("请先选择角色");
          const invalid = LocalEngine.validateConfig({ role: setup.roles[seat], decks: setup.decks[seat] });
          if (invalid) return showToast(invalid);
          setup.configSubmitted = true;
          if (!sendOnline({ type: "configure", role: setup.roles[seat], decks: clone(setup.decks[seat]) })) setup.configSubmitted = false;''',
  '''          const roles = [setup.roles[seat * 2], setup.roles[seat * 2 + 1]];
          if (!roles[0] || !roles[1]) return showToast("请先为您的两名角色各选一个角色");
          const invalid = LocalEngine.validateTeamConfig({ roles, decks: [setup.decks[seat]] });
          if (invalid) return showToast(invalid);
          setup.configSubmitted = true;
          if (!sendOnline({ type: "configure", roles, decks: [clone(setup.decks[seat])] })) setup.configSubmitted = false;''', "configure-payload")

E('''    function handCountOf(unit) {
      if (!unit) return 0;
      return isTeamGame() ? handOf(unit).length : (unit.handCount ?? handOf(unit).length);
    }''',
  '''    function handCountOf(unit) {
      if (!unit) return 0;
      if (!isTeamGame()) return unit.handCount ?? handOf(unit).length;
      // 联机快照只下发自己这方的手牌内容，对手只有张数。
      const controller = LocalEngine.controllerOf(gameState, unit);
      return controller ? (controller.handCount ?? handOf(unit).length) : handOf(unit).length;
    }''', "hand-count")

E('''    function bandGroup(kind, p) {
      if (!p) return "";
      const sharedDeck = isTeamGame() ? (LocalEngine.controllerOf(gameState, p)?.deck || []) : null;
      const deckCount = sharedDeck ? sharedDeck.length : (p.deckCount ?? p.deck.length);''',
  '''    function bandGroup(kind, p) {
      if (!p) return "";
      const controller = isTeamGame() ? LocalEngine.controllerOf(gameState, p) : null;
      const sharedDeck = controller ? (controller.deck || []) : null;
      const deckCount = controller ? (controller.deckCount ?? sharedDeck.length) : (p.deckCount ?? p.deck.length);''', "band-deck-count")

E('''    function renderDeckModal(modal) {
      const p = modalUnit(modal);
      const sharedDeck = isTeamGame() ? (LocalEngine.controllerOf(gameState, p)?.deck || []) : null;
      const deckCount = sharedDeck ? sharedDeck.length : (p.deckCount ?? p.deck.length);''',
  '''    function renderDeckModal(modal) {
      const p = modalUnit(modal);
      const controller = isTeamGame() ? LocalEngine.controllerOf(gameState, p) : null;
      const sharedDeck = controller ? (controller.deck || []) : null;
      const deckCount = controller ? (controller.deckCount ?? sharedDeck.length) : (p.deckCount ?? p.deck.length);''', "deck-modal-count")

E('''      invitedCode: new URLSearchParams(location.search).get("room")?.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || ""
    };''',
  '''      invitedCode: new URLSearchParams(location.search).get("room")?.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "",
      serverUrl: (() => {
        const query = new URLSearchParams(location.search).get("server");
        if (query) return query.trim();
        try { return (localStorage.getItem("starhold-server") || "").trim(); } catch { return ""; }
      })()
    };''', "server-url-init")

E('''      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      const socket = new WebSocket(`${protocol}//${location.host}/ws`);''',
  '''      const socket = new WebSocket(onlineSocketUrl());''', "socket-url")

E('''    function connectOnline() {
      online.shouldReconnect = true;''',
  '''    /* 联机服务器地址：留空＝与本页同源；可填 wss://host/ws 或 host:port。 */
    function onlineSocketUrl() {
      const raw = (online.serverUrl || "").trim();
      if (!raw) {
        const protocol = location.protocol === "https:" ? "wss:" : "ws:";
        return `${protocol}//${location.host}/ws`;
      }
      const withScheme = /^wss?:\\/\\//i.test(raw)
        ? raw
        : `${location.protocol === "https:" ? "wss:" : "ws:"}//${raw.replace(/^\\/+/, "")}`;
      const trimmed = withScheme.replace(/\\/+$/, "");
      return /\\/ws$/i.test(trimmed) ? trimmed : `${trimmed}/ws`;
    }
    function connectOnline() {
      online.shouldReconnect = true;''', "socket-url-helper")

E('''          <label class="field"><span>显示名称</span><input id="playerName" maxlength="16" placeholder="输入昵称" value="${esc(online.name)}"></label>''',
  '''          <label class="field"><span>显示名称</span><input id="playerName" maxlength="16" placeholder="输入昵称" value="${esc(online.name)}"></label>
          <label class="field"><span>联机服务器地址（留空＝与本页同源）</span><input id="serverUrl" maxlength="160" placeholder="例如 wss://game.example.com/ws" value="${esc(online.serverUrl)}"></label>''', "lobby-server-field")

E('<h2 class="section-title">联机对战</h2>', '<h2 class="section-title">联机 2v2 对战</h2>', "lobby-title")

E('''      if (event.target.id === "playerName") {''',
  '''      if (event.target.id === "serverUrl") {
        online.serverUrl = event.target.value.trim().slice(0, 160);
        try { localStorage.setItem("starhold-server", online.serverUrl); } catch {}
        clearTimeout(online.reconnectTimer);
        if (online.socket) { const old = online.socket; online.socket = null; try { old.close(); } catch {} }
        online.connected = false; online.reconnecting = false; online.waitingAck = false; online.queue = [];
        connectOnline();
        render();
      }
      if (event.target.id === "playerName") {''', "server-url-input")

E('        if (responder) gameMode === "online" ? sendIntent({ action: "fraudResponse", keyword }) : respondFraud(responder, keyword);',
  '        if (responder) gameMode === "online" ? sendIntent({ action: "fraudResponse", keyword, responderId: responder.id }) : respondFraud(responder, keyword);', "fraud-respond")
E('        if (responder) gameMode === "online" ? sendIntent({ action: "fraudSkip" }) : skipFraud(responder);',
  '        if (responder) gameMode === "online" ? sendIntent({ action: "fraudSkip", responderId: responder.id }) : skipFraud(responder);', "fraud-skip")

E('''${room.players.map((p, i) => `<div class="subzone row between"><div><strong>${esc(p.name)}${p.isHost ? "（房主）" : ""}</strong><br><span class="tiny muted">玩家 ${i + 1} · ${p.connected ? "在线" : "断线"} · ${p.configured ? "已配卡" : p.ready ? "已就绪" : "未就绪"}</span></div>${i === online.seat ? '<span class="turn-pill">我</span>' : ""}</div>`).join("")}''',
  '''${room.players.map((p, i) => p ? `<div class="subzone row between"><div><strong>${esc(p.name)}${p.isHost ? "（房主）" : ""}</strong><br><span class="tiny muted">玩家 ${i + 1} · ${p.connected ? "在线" : "断线"} · ${p.configured ? `已配卡（${(p.roles || []).join(" / ")}）` : p.ready ? "已就绪" : "未就绪"}</span></div>${i === online.seat ? '<span class="turn-pill">我</span>' : ""}</div>` : `<div class="subzone row between"><div><strong>等待玩家加入</strong><br><span class="tiny muted">玩家 ${i + 1} · 空位</span></div></div>`).join("")}''', "room-players")

E('${!room.isHost || room.players.length !== 2 || !room.players.every(p => p.ready && p.connected) ? "disabled" : ""}',
  '${!room.isHost || room.players.filter(Boolean).length !== 2 || !room.players.filter(Boolean).every(p => p.ready && p.connected) ? "disabled" : ""}', "start-match-condition")

E('''        } else if (message.room.phase === "config") {
          gameState = null;''',
  '''        } else if (message.room.phase === "config") {
          gameState = null;
          online.version = 0;''', "config-version-reset")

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
print("OK 全部", len(edits), "处替换成功；文件", len(text.encode('utf-8')), "字节")