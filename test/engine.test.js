/* 引擎行为快照测试
 *
 * 用途：锁定引擎当前行为，作为"角色属性体系分层化改造"的回归安全网。
 * 任何行为改动（哪怕只改一个魔数）都会让快照不一致 → 测试失败。
 *
 * 用法：
 *   node test/engine.test.js            对比基线，不一致则失败
 *   node test/engine.test.js --update   重写基线（仅在确认行为变更符合预期后使用）
 *
 * 确定性：引擎用 Math.random 洗牌，测试用固定种子的 mulberry32 替换，
 * 同一脚本必然产生同一结果。
 *
 * 覆盖度断言：每个角色的全部能力（基础天赋 + 4 条额能力）都必须至少被触发一次，
 * 否则测试失败——保证安全网不会因为"场景没走到"而悄悄失效。
 *
 * 策略层：场景可以按角色指定"行为风格"（styles），例如优先解锁、优先攻击、
 * 指定购买计划等。默认风格保持通用自动对局；专项场景用专门风格把
 * 默认对局走不到的能力分支逼出来。
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { LocalEngine } = require("../src/engine.js");

const BASELINE_DIR = path.join(__dirname, "baseline");
const UPDATE = process.argv.includes("--update");

/* ---------- 固定随机源 ---------- */
function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
Math.random = mulberry32(1);

/* ---------- 通用卡组（各 20 张） ---------- */
const DECK_A = { reserve: 4, store: 4, pressure: 3, oath: 2, aim: 2, multi: 2, shatter: 1, thorns: 1, punish: 1 };
const DECK_B = { fraud: 2, poison: 3, paralyze: 3, tremor: 2, curse: 2, reserve: 3, store: 2, sacrifice: 1, disaster: 1, hint: 1 };
const DECK_C = { reserve: 5, store: 3, pressure: 3, oath: 2, multi: 2, poison: 2, paralyze: 1, thorns: 1, punish: 1 };

function teamConfig(roles, deck) { return { roles, decks: [deck] }; }

/* ---------- 行为风格 ---------- */
const DEFAULT_STYLE = {
  unlockLimit: 1,        // 每名角色每大回合最多解锁次数
  maxUnlockIndex: 3,     // 允许解锁到第几项额能力（0 起）
  maxBuy: 99,            // 每次行动卡更换最多购买张数
  expandSlot: false,     // 行动卡更换阶段是否尝试永久扩容卡槽
  exchangeSpecialDraw: true, // 行动卡更换阶段是否使用特殊抽卡
  buyPlan: null,         // (state, actor, ctx) => 行动卡 id 或 null
  actPriority: ["unlock", "hand", "attack", "endTurn"]
};
function styleFor(ctx, actor) {
  const style = (ctx.styles || {})[actor.char];
  return style ? { ...DEFAULT_STYLE, ...style } : DEFAULT_STYLE;
}

/* ---------- 状态摘要 ---------- */
function digest(state) {
  const units = state.units || state.players || [];
  return {
    phase: state.phase, round: state.round,
    order: state.order, orderIndex: state.orderIndex,
    decision: state.decision, talentChoice: state.talentChoice,
    handDiscard: state.handDiscard, fraud: state.fraud, pendingAction: state.pendingAction,
    winner: state.winner, loser: state.loser, endReason: state.endReason,
    nextSummonId: state.nextSummonId,
    units: units.map(unit => ({
      id: unit.id, char: unit.char, hp: unit.hp, mhp: unit.mhp, atk: unit.atk, sp: unit.sp,
      cost: unit.cost, baseCost: unit.baseCost, troops: unit.troops, shield: unit.shield,
      slots: unit.slots, slotCap: unit.slotCap, unlocked: unit.unlocked,
      statuses: (unit.statuses || []).map(status => ({
        kind: status.kind, stacks: status.stacks, remainingRounds: status.remainingRounds,
        value: status.value, extraRounds: status.extraRounds, armed: status.armed
      })),
      summons: (unit.summons || []).map(summon => ({ id: summon.id, hp: summon.hp })),
      endedTurnThisRound: unit.endedTurnThisRound,
      troopParticipated: unit.troopParticipated,
      specialDrawUsed: unit.specialDrawUsed,
      attackCount: unit.attackCount, yinshiCounter: unit.yinshiCounter,
      costDiscount: unit.costDiscount, healProgress: unit.healProgress,
      retainedCost: unit.retainedCost, sdefReduced: unit.sdefReduced,
      pendingDisasterCost: unit.pendingDisasterCost,
      hand: state.controllers ? undefined : (unit.hand || []).map(card => card.cardId),
      grave: (unit.grave || []).map(card => card.cardId)
    })),
    controllers: (state.controllers || []).map(controller => ({
      id: controller.id,
      hand: (controller.hand || []).map(card => card.cardId),
      deck: (controller.deck || []).map(card => card.cardId),
      exhaustedRound: controller.exhaustedRound,
      handLimit: controller.handLimit
    }))
  };
}

/* 每步只存哈希 + 关键标量，基线体积可控 */
function stepKey(state) {
  const units = state.units || state.players || [];
  return [
    state.phase, state.round, state.orderIndex,
    units.map(unit => [unit.id, unit.hp, unit.cost, unit.troops, unit.shield, unit.slots.length,
      unit.unlocked.filter(Boolean).length, (unit.statuses || []).length,
      (unit.summons || []).length, unit.costDiscount, unit.healProgress, unit.sdefReduced].join("/")).join(";"),
    (state.controllers || []).map(c => (c.hand || []).length + ":" + (c.deck || []).length).join(";")
  ].join("|");
}
function hashOf(value) { return crypto.createHash("sha1").update(value).digest("hex").slice(0, 16); }

/* ---------- 自动行动者 ---------- */
function usableHandIndex(state, actor) {
  const hand = LocalEngine.handOf(state, actor) || [];
  for (let index = 0; index < hand.length; index++) {
    const cardId = LocalEngine.cardIdOf(hand[index]);
    const def = LocalEngine.CARD_DEFS[cardId];
    if (!def) continue;
    if (!LocalEngine.canUseHand(state, actor, cardId)) continue;
    if (cardId === "disturb") {
      const target = LocalEngine.allUnits(state).find(unit => (unit.statuses || []).some(status => status.cardEffect));
      if (!target) continue;
    }
    return index;
  }
  return -1;
}

/* 单个行动意图（行动交替阶段） */
function alternationIntent(state, actor, ctx, style, token) {
  if (token === "unlock") {
    const unlockedCount = actor.unlocked.filter(Boolean).length;
    let tracked = ctx.unlockTracker.get(actor.id);
    if (!tracked || tracked.round !== state.round) {
      tracked = { round: state.round, base: unlockedCount };
      ctx.unlockTracker.set(actor.id, tracked);
    }
    if (unlockedCount - tracked.base >= style.unlockLimit) return null;
    const locked = actor.unlocked.findIndex((value, index) => !value && index <= style.maxUnlockIndex);
    if (locked < 0 || actor.cost < LocalEngine.costFor(actor, 10)) return null;
    return { action: "unlockExtra", index: locked };
  }
  if (token === "hand") {
    const handIndex = usableHandIndex(state, actor);
    if (handIndex < 0) return null;
    const hand = LocalEngine.handOf(state, actor);
    const cardId = LocalEngine.cardIdOf(hand[handIndex]);
    const def = LocalEngine.CARD_DEFS[cardId];
    const intent = { action: "useHand", index: handIndex };
    if (cardId === "fraud") { intent.keyword = "血量变动类"; intent.target = "character"; }
    else if (cardId === "disturb") {
      const target = LocalEngine.allUnits(state).find(unit => (unit.statuses || []).some(status => status.cardEffect));
      intent.statusKind = (target.statuses.find(status => status.cardEffect) || {}).kind;
      intent.target = target.isSummon ? "mimic:" + target.id : "player:" + target.id;
    }
    else if (!["self", "enemyAll", "all"].includes(def.targetScope)) intent.target = "character";
    else if (cardId === "sacrifice") intent.mode = "self";
    return intent;
  }
  if (token === "attack" || token === "attackWhenWounded") {
    if (token === "attackWhenWounded" && actor.hp >= actor.mhp) return null;
    const attackIndex = actor.slots.indexOf("attack");
    if (attackIndex < 0 || actor.troops < LocalEngine.attackTroopCost(actor)) return null;
    return { action: "useAction", index: attackIndex, target: "character" };
  }
  if (token === "defend") {
    const defendIndex = actor.slots.indexOf("defend");
    if (defendIndex < 0) return null;
    return { action: "useAction", index: defendIndex };
  }
  if (token === "drawCard") {
    const drawIndex = actor.slots.indexOf("draw");
    if (drawIndex < 0) return null;
    return { action: "useAction", index: drawIndex };
  }
  if (token === "endTurn") return { action: "endTurn" };
  return null;
}

function nextIntent(state, ctx) {
  const phase = state.phase;
  if (phase === "talentChoice") {
    const actor = LocalEngine.currentTalentPlayer(state);
    return actor ? { actorId: actor.id, intent: { action: "heavyTalent", activate: true } } : null;
  }
  if (phase === "troopAllocation") {
    const actor = LocalEngine.currentDecisionPlayer(state);
    return actor ? { actorId: actor.id, intent: { action: "troopJoin" } } : null;
  }
  if (phase === "cardExchange") {
    const actor = LocalEngine.currentDecisionPlayer(state);
    if (!actor) return null;
    const style = styleFor(ctx, actor);
    const key = state.round + ":" + actor.id;
    const bought = ctx.exchangeBought.get(key) || 0;
    if (style.expandSlot && actor.slotCap < 7 && actor.cost >= LocalEngine.costFor(actor, 10)) {
      return { actorId: actor.id, intent: { action: "expandSlots" } };
    }
    const wanted = style.buyPlan
      ? style.buyPlan(state, actor, ctx)
      : ["attack", "draw", "attack", "defend"][(state.decision.index + actor.id) % 4];
    if (wanted && bought < style.maxBuy) {
      const cost = LocalEngine.buyActionCost(actor, wanted);
      if (actor.cost >= cost && actor.slots.length < actor.slotCap) {
        ctx.exchangeBought.set(key, bought + 1);
        return { actorId: actor.id, intent: { action: "buyAction", card: wanted } };
      }
    }
    // 特殊抽卡只在"行动卡更换"阶段被引擎接受
    if (style.exchangeSpecialDraw && !actor.specialDrawUsed && actor.cost >= LocalEngine.costFor(actor, 5)) {
      return { actorId: actor.id, intent: { action: "specialDraw" } };
    }
    return { actorId: actor.id, intent: { action: "finishExchange" } };
  }
  if (phase === "fraudResponse") {
    const actor = LocalEngine.currentResponsePlayer(state);
    return actor ? { actorId: actor.id, intent: { action: "fraudSkip" } } : null;
  }
  if (phase === "fraudDiscard") {
    const actor = LocalEngine.currentResponsePlayer(state);
    return actor ? { actorId: actor.id, intent: { action: "fraudDiscard", index: 0 } } : null;
  }
  if (phase === "handDiscard") {
    const actor = LocalEngine.currentResponsePlayer(state);
    if (!actor) return null;
    const hand = LocalEngine.handOf(state, actor) || [];
    const limit = LocalEngine.handLimitOf(state, LocalEngine.controllerIdOf(actor));
    const required = Math.max(0, hand.length - limit);
    const indices = [];
    for (let i = 0; i < required && i < hand.length; i++) indices.push(i);
    return { actorId: actor.id, intent: { action: "handDiscard", indices } };
  }
  if (phase !== "alternation") return null;
  const actor = LocalEngine.currentActor(state);
  if (!actor) return null;
  const style = styleFor(ctx, actor);
  for (const token of style.actPriority) {
    const intent = alternationIntent(state, actor, ctx, style, token);
    if (intent) return { actorId: actor.id, intent };
  }
  return null;
}

/* ---------- 跑一局 ---------- */
function runScenario(scenario) {
  Math.random = mulberry32(scenario.seed);
  const state = LocalEngine.createGame(scenario.configs);
  const ctx = {
    unlockTracker: new Map(),
    exchangeBought: new Map(),
    counters: new Map(),
    styles: scenario.styles || {}
  };
  const steps = [];
  let consecutiveFailures = 0;
  for (let i = 0; i < scenario.maxSteps; i++) {
    if (state.phase === "gameOver") break;
    const move = nextIntent(state, ctx);
    if (!move) break;
    const result = LocalEngine.applyIntent(state, move.actorId, move.intent);
    if (result && result.ok) {
      consecutiveFailures = 0;
      if (move.intent.action === "buyAction") {
        const key = "buy:" + move.actorId + ":" + move.intent.card;
        ctx.counters.set(key, (ctx.counters.get(key) || 0) + 1);
      }
    } else {
      consecutiveFailures++;
      // 连续无效动作说明策略与引擎脱节，停在这里而不是空转到步数上限
      if (consecutiveFailures >= 8) {
        steps.push({ i, actorId: move.actorId, action: move.intent.action, ok: false,
          error: result && result.error ? result.error : "unknown", h: hashOf(JSON.stringify(digest(state))),
          k: stepKey(state), stall: true });
        break;
      }
    }
    const full = JSON.stringify(digest(state));
    steps.push({
      i, actorId: move.actorId, action: move.intent.action,
      ok: !!(result && result.ok), error: result && result.error ? result.error : undefined,
      h: hashOf(full), k: stepKey(state)
    });
  }
  return { steps, logs: state.logs, final: digest(state) };
}

/* ---------- 场景 ---------- */
const SCENARIOS = [
  { name: "2v2-植物今在-vs-奏重剑", seed: 20260101, maxSteps: 1400, configs: [teamConfig(["植物", "今在"], DECK_A), teamConfig(["奏", "重剑"], DECK_B)] },
  { name: "2v2-重剑奏-vs-植物今在", seed: 20260202, maxSteps: 1400, configs: [teamConfig(["重剑", "奏"], DECK_A), teamConfig(["植物", "今在"], DECK_C)] },
  { name: "2v2-全部角色同场", seed: 20260303, maxSteps: 1400, configs: [teamConfig(["重剑", "今在"], DECK_A), teamConfig(["奏", "植物"], DECK_C)] },
  { name: "1v1-今在-vs-植物", seed: 20260404, maxSteps: 1400, configs: [{ role: "今在", decks: DECK_A }, { role: "植物", decks: DECK_B }] },
  { name: "1v1-重剑-vs-奏", seed: 20260505, maxSteps: 1400, configs: [{ role: "重剑", decks: DECK_A }, { role: "奏", decks: DECK_B }] },

  /* 专项场景：把"通用自动对局走不到"的能力分支逼出来 */
  {
    name: "专项-奏-七攻与音时", seed: 20260606, maxSteps: 4000,
    configs: [{ role: "奏", decks: DECK_B }, { role: "重剑", decks: DECK_A }],
    styles: {
      "奏": {
        unlockLimit: 4, maxUnlockIndex: 3, maxBuy: 3, exchangeSpecialDraw: false,
        buyPlan: (state, actor, ctx) => {
          const locked = actor.unlocked.findIndex(value => !value);
          const reserve = locked >= 0 ? LocalEngine.costFor(actor, 10) : 0;
          if (actor.cost - reserve < 5) return null;          // 先攒钱解锁额能力
          const drawn = ctx.counters.get("buy:" + actor.id + ":draw") || 0;
          return drawn < 3 ? "draw" : "attack";                 // 只攒 3 层音时，之后全买攻击
        },
        actPriority: ["unlock", "drawCard", "attack", "endTurn"]
      },
      "重剑": { maxBuy: 1, exchangeSpecialDraw: false, buyPlan: () => "attack", actPriority: ["attack", "hand", "endTurn"] }
    }
  },
  {
    name: "专项-植物-生机护盾", seed: 20260707, maxSteps: 3000,
    configs: [{ role: "植物", decks: DECK_C }, { role: "重剑", decks: DECK_A }],
    styles: {
      "植物": {
        unlockLimit: 4, maxUnlockIndex: 1, maxBuy: 2, exchangeSpecialDraw: false,
        buyPlan: (state, actor) => (actor.unlocked[0] && actor.unlocked[1]) ? "attack" : null,
        actPriority: ["unlock", "attackWhenWounded", "endTurn"]
      },
      "重剑": { maxBuy: 1, exchangeSpecialDraw: false, buyPlan: () => "attack", actPriority: ["attack", "hand", "endTurn"] }
    }
  },
  {
    name: "专项-重剑-回初攻击", seed: 20260808, maxSteps: 3000,
    configs: [{ role: "重剑", decks: DECK_A }, { role: "奏", decks: DECK_B }],
    styles: {
      "重剑": {
        unlockLimit: 4, maxUnlockIndex: 3, maxBuy: 1, exchangeSpecialDraw: false,
        buyPlan: () => "attack",
        actPriority: ["unlock", "attack", "hand", "endTurn"]
      }
    }
  },
  {
    /* 今在的招牌【二连攻击】：必须先解锁到额3，再打出 50% 倍率的两击 */
    name: "专项-今在-二连攻击", seed: 20261010, maxSteps: 3000,
    configs: [{ role: "今在", decks: DECK_A }, { role: "奏", decks: DECK_B }],
    styles: {
      "今在": {
        unlockLimit: 4, maxUnlockIndex: 2, maxBuy: 1, exchangeSpecialDraw: false,
        buyPlan: (state, actor) => {
          const locked = actor.unlocked.findIndex(value => !value);
          const reserve = locked >= 0 ? LocalEngine.costFor(actor, 10) : 0;
          if (actor.cost - reserve < 4) return null;
          return "attack";
        },
        actPriority: ["unlock", "attack", "endTurn"]
      },
      /* 对手要够"软"：今在 400 血、atk 0 只能挨打，植物法伤 264 两回合就把它打死 */
      "奏": { unlockLimit: 0, maxBuy: 1, exchangeSpecialDraw: false, buyPlan: () => "attack", actPriority: ["attack", "endTurn"] }
    }
  },
  {
    /* 重剑【破防换卡】：目标用【防御】拿到 50% 受伤减免后，重剑攻击应无视 30 个百分点 */
    name: "专项-重剑-破防无视减免", seed: 20261111, maxSteps: 3000,
    configs: [{ role: "重剑", decks: DECK_A }, { role: "奏", decks: DECK_B }],
    styles: {
      "重剑": {
        unlockLimit: 2, maxUnlockIndex: 1, maxBuy: 2, exchangeSpecialDraw: false,
        buyPlan: (state, actor) => {
          const locked = actor.unlocked.findIndex(value => !value);
          const reserve = locked >= 0 ? LocalEngine.costFor(actor, 10) : 0;
          if (actor.cost - reserve < 4) return null;
          return "attack";
        },
        actPriority: ["unlock", "attack", "endTurn"]
      },
      "奏": { maxBuy: 2, exchangeSpecialDraw: false, buyPlan: () => "defend", actPriority: ["defend", "attack", "endTurn"] }
    }
  },
  {
    name: "专项-引擎-行动卡与特殊抽卡", seed: 20260909, maxSteps: 3000,
    configs: [{ role: "重剑", decks: DECK_A }, { role: "奏", decks: DECK_B }],
    styles: {
      "重剑": {
        unlockLimit: 1, maxBuy: 6, expandSlot: true, exchangeSpecialDraw: true,
        buyPlan: () => "attack",
        actPriority: ["unlock", "attack", "hand", "endTurn"]
      },
      "奏": {
        unlockLimit: 1, maxBuy: 6, exchangeSpecialDraw: true,
        buyPlan: () => "draw",
        actPriority: ["hand", "drawCard", "attack", "endTurn"]
      }
    }
  }
];

/* ---------- 覆盖度要求：每个角色的每条能力都要被触发 ---------- */
const REQUIRED_COVERAGE = [
  ["今在-基础天赋-异香", /异香经过两个整轮，重置/],
  ["今在-额1-持盾异香", /异香 \d+ 层（持盾加成）/],
  ["今在-额2-debuff扩散", /额2触发：玩家 \d+ · .+ 异香 \+\d+/],
  ["今在-额3-二连攻击", /玩家 \d+ · 今在 本次攻击倍率 50%/],
  ["今在-额4-异香结算", /今在 额4异香重置/],
  ["奏-基础天赋-七攻刷新", /七次攻击行动完成/],
  ["奏-额1-音时奏音", /消耗 \d+ 层音时，获得 1 层奏音/],
  ["奏-额2-攻击补给", /奏 额2计数满 3/],
  ["奏-额3-音时回响", /额3：音时 \+5/],
  ["奏-额4-低耗演奏", /额4：永久 cost 消耗 -1/],
  ["植物-基础天赋-法伤", /造成 \d+ 点法术伤害/],
  ["植物-额1-法术汲取", /额1吸血：玩家 \d+ · 植物 HP \+\d+/],
  ["植物-额2-生机护盾", /额2累计回复：玩家 \d+ · 植物 护盾 \+\d+/],
  ["植物-额3-cost继承", /额3：下轮额外继承 \d+ cost/],
  ["植物-额4-拟态", /生成拟态 #\d+/],
  ["重剑-基础天赋-扣血双攻", /重剑 天赋扣血：玩家 \d+ · 重剑 HP -30/],
  ["重剑-额1-破防换卡（解锁）", /解锁额1【破防换卡】/],
  ["重剑-额1-破防换卡（无视减免生效）", /无视减免 30 个百分点/],
  ["重剑-额2-回初攻击", /额2：回合初获得攻击行动卡/],
  ["重剑-额3-击杀返还", /重剑 击杀玩家 \d+ · .+：cost \+\d+、兵力 \+\d+、伤害 \+\d+%/],
  ["重剑-额4-扣血减半", /重剑 天赋扣血：玩家 \d+ · 重剑 HP -15/]
];

/* ---------- 主流程 ---------- */
function run() {
  if (!fs.existsSync(BASELINE_DIR)) fs.mkdirSync(BASELINE_DIR, { recursive: true });
  const allLogs = [];
  const perScenario = [];
  let failed = 0, created = 0;
  for (const scenario of SCENARIOS) {
    const result = runScenario(scenario);
    const text = result.logs.map(log => log.text);
    allLogs.push(...text);
    perScenario.push({ name: scenario.name, text: text.join("\n"), steps: result.steps.length, logs: text.length });
    const payload = { name: scenario.name, seed: scenario.seed, steps: result.steps, logs: result.logs, final: result.final };
    const file = path.join(BASELINE_DIR, scenario.name + ".json");
    const json = JSON.stringify(payload);
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, json);
      created++;
      console.log("🆕 基线已创建：" + scenario.name + "（" + result.steps.length + " 步，" + text.length + " 条日志）");
      continue;
    }
    const baseline = JSON.parse(fs.readFileSync(file, "utf8"));
    if (JSON.stringify(baseline) === json) {
      console.log("✅ " + scenario.name + "：与基线一致（" + result.steps.length + " 步）");
      continue;
    }
    failed++;
    console.log("❌ " + scenario.name + "：与基线不一致！");
    const now = JSON.parse(json);
    let detail = "";
    if (baseline.steps.length !== now.steps.length) {
      detail = "步数不同：基线 " + baseline.steps.length + " → 现在 " + now.steps.length;
    } else {
      for (let i = 0; i < baseline.steps.length; i++) {
        const a = baseline.steps[i], b = now.steps[i];
        if (a.h !== b.h || a.k !== b.k) {
          detail = "第 " + i + " 步开始不同（角色 " + a.actorId + " · 动作 " + a.action + "）\n    基线: " + a.k + "\n    现在: " + b.k;
          break;
        }
      }
    }
    console.log("   " + detail);
    if (UPDATE) { fs.writeFileSync(file, json); console.log("   ↻ 已按 --update 重写基线"); }
  }

  const joined = allLogs.join("\n");
  const missing = REQUIRED_COVERAGE.filter(([, marker]) => !marker.test(joined));
  if (missing.length) {
    console.log("\n❌ 覆盖度不足，以下能力分支在场景中从未被触发：");
    missing.forEach(([label, marker]) => console.log("   - " + label + "（日志标记：" + marker + "）"));
    process.exit(1);
  }
  console.log("\n覆盖度检查通过：" + REQUIRED_COVERAGE.length + " 条角色能力分支全部被触发。");
  console.log("各能力由哪个场景覆盖：");
  for (const [label, marker] of REQUIRED_COVERAGE) {
    const owners = perScenario.filter(item => marker.test(item.text)).map(item => item.name);
    console.log("   " + label + " ← " + (owners.join("、") || "（无）"));
  }

  if (created) { console.log("\n共创建 " + created + " 份基线。再次运行 node test/engine.test.js 即可校验。"); return; }
  if (failed) { console.log("\n引擎行为发生变化：" + failed + " 个场景与基线不一致。"); process.exit(1); }
  console.log("全部场景与基线一致，引擎行为未变。");
}

if (require.main === module) run();

module.exports = { runScenario, SCENARIOS, nextIntent, mulberry32 };
