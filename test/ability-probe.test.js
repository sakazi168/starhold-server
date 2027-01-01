"use strict";
/* 角色特色 · 数值探针（4 角色 × 5 条 = 20 条）
 *
 * 用途：逐条回答"每个角色的特色是不是真的能触发、真的有效果"。
 * 与 test/engine.test.js 的分工：
 *   - 快照测试：锁"行为不变"（防回归），覆盖度靠日志文案匹配；
 *   - 本探针：  锁"每条特色真的有效果"，直接断言数值，不依赖日志文案。
 *     快照里的文案可能被别的能力的日志顶替（例如"双攻"既是今在额3也是重剑天赋的词），
 *     数值断言不存在这种歧义。
 *
 * 用法：node test/ability-probe.test.js
 */
const { LocalEngine: E } = require("../src/engine.js");

const DECK = { reserve: 4, store: 4, pressure: 3, oath: 2, aim: 2, multi: 2, shatter: 1, thorns: 1, punish: 1 };
const ATTACK = true;

let pass = 0, fail = 0;
const failures = [];
function probe(name, fn) {
  try { fn(); pass++; console.log("✅ " + name); }
  catch (err) { fail++; failures.push(name + " → " + err.message); console.log("❌ " + name + " → " + err.message); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || "断言失败"); }
function eq(actual, expected, msg) { if (actual !== expected) throw new Error((msg ? msg + "：" : "") + "期望 " + expected + "，实际 " + actual); }
function near(actual, expected, tol, msg) { if (Math.abs(actual - expected) > tol) throw new Error((msg ? msg + "：" : "") + "期望 ≈" + expected + "，实际 " + actual); }

function duel(a, b) { return E.createGame([{ role: a, decks: DECK }, { role: b, decks: DECK }]); }
function U(s, id) { return E.getUnit(s, id); }
function unlock(unit, ...tiers) { for (const t of tiers) unit.unlocked[t - 1] = true; }
function logs(s) { return (s.logs || []).map(l => l.text); }
function hasLog(s, needle) { return logs(s).some(t => t.includes(needle)); }

/* 推进到行动阶段（1v1 也会走天赋选择与决策阶段） */
function toAlternation(s, max = 24) {
  let n = 0;
  while (s.phase !== "alternation" && n++ < max) {
    if (s.phase === "talentChoice") { const t = E.currentTalentPlayer(s); if (t) { E.applyIntent(s, t.id, { action: "heavyTalent", activate: false }); continue; } }
    if (s.phase === "troopAllocation") { const d = E.currentDecisionPlayer(s); if (d) { E.applyIntent(s, d.id, { action: "troopSkip" }); continue; } }
    if (s.phase === "cardExchange") { const d = E.currentDecisionPlayer(s); if (d) { E.applyIntent(s, d.id, { action: "finishExchange" }); continue; } }
    break;
  }
  return s.phase === "alternation";
}

/* ============ 今在 ============ */
probe("今在·基础天赋【异香】：攻击命中后目标获得 1 层异香", () => {
  const s = duel("今在", "植物");
  const jin = U(s, 0), target = U(s, 1);
  E.performAttackAction(s, jin, target, ATTACK);
  eq(E.getStatus(target, "fragrance")?.stacks, 1, "异香层数");
});

probe("今在·额1【持盾异香】：持盾目标异香扣血每层额外 +1", () => {
  const s = duel("今在", "植物");
  const jin = U(s, 0), target = U(s, 1);
  unlock(jin, 1);
  E.performAttackAction(s, jin, target, ATTACK);
  target.shield = 10;
  const before = target.hp;
  E.performAttackAction(s, target, jin, ATTACK);
  eq(before - target.hp, 2, "异香 1 层 + 持盾加成 1 = 2 HP");
});

probe("今在·额2【debuff 扩散】：敌方获得其他 debuff 时额外叠等量异香", () => {
  const s = duel("今在", "植物");
  const jin = U(s, 0), target = U(s, 1);
  unlock(jin, 2);
  E.addStatus(s, target, "poison", 2);
  eq(E.getStatus(target, "poison")?.stacks, 2, "猛毒层数");
  eq(E.getStatus(target, "fragrance")?.stacks, 2, "扩散出的异香层数");
});

probe("今在·额3【二连攻击】：一次攻击结算两击、每击 50% 倍率", () => {
  const s = duel("今在", "植物");
  const jin = U(s, 0), target = U(s, 1);
  unlock(jin, 3);
  E.performAttackAction(s, jin, target, ATTACK);
  eq(logs(s).filter(t => t.includes("本次攻击倍率 50%")).length, 2, "50% 倍率击数");
});

probe("今在·额3【二连攻击】：异香重置时回补 10 兵力", () => {
  const s = duel("今在", "植物");
  const jin = U(s, 0), target = U(s, 1);
  unlock(jin, 3);
  E.performAttackAction(s, jin, target, ATTACK);
  const before = jin.troops;
  s.round += 2;
  E.endRound(s);
  eq(jin.troops - before, 10, "回补兵力");
});

probe("今在·额4【异香结算】：异香重置时按重置层数等量扣血", () => {
  const s = duel("今在", "植物");
  const jin = U(s, 0), target = U(s, 1);
  unlock(jin, 4);
  E.performAttackAction(s, jin, target, ATTACK);
  E.addStatus(s, target, "fragrance", 1, { sourceUnitId: jin.id });
  eq(E.getStatus(target, "fragrance")?.stacks, 2, "异香层数");
  const before = target.hp;
  s.round += 2;
  E.endRound(s);
  eq(before - target.hp, 2, "重置结算扣血（2 层 × 1）");
});

probe("今在·额4【异香结算】：攻击消耗兵力 -5", () => {
  const s = duel("今在", "植物");
  const jin = U(s, 0);
  const plain = duel("今在", "植物");
  unlock(jin, 4);
  eq(E.attackTroopCost(plain) - E.attackTroopCost(jin), 5, "攻击兵力减免");
});

/* ============ 奏 ============ */
probe("奏·基础天赋【七攻刷新】：第 7 次攻击行动后清空自身状态", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0), foe = U(s, 1);
  for (let i = 0; i < 6; i++) { E.addStatus(s, zou, "zouyin", 1); E.performAttackAction(s, zou, foe, ATTACK); }
  ok(E.getStatus(zou, "zouyin"), "第 6 次后奏音应仍在");
  E.performAttackAction(s, zou, foe, ATTACK);
  eq(E.getStatus(zou, "zouyin"), undefined, "第 7 次后状态应被清空");
  ok(hasLog(s, "七次攻击行动完成"), "应记录刷新日志");
});

probe("奏·额1【音时奏音】：抽卡行动获得 1 层音时", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0);
  unlock(zou, 1);
  ok(toAlternation(s), "应进入行动阶段，实际 " + s.phase);
  zou.slots.push("draw");
  const res = E.applyIntent(s, zou.id, { action: "useAction", index: zou.slots.length - 1 });
  ok(res.ok, "抽卡行动应成功：" + res.error);
  eq(E.getStatus(zou, "yinshi")?.stacks, 1, "音时层数");
});

probe("奏·额1【音时奏音】：攻击消耗 1 层音时并获得 1 层奏音", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0), foe = U(s, 1);
  unlock(zou, 1);
  E.addStatus(s, zou, "yinshi", 2);
  E.performAttackAction(s, zou, foe, ATTACK);
  eq(E.getStatus(zou, "yinshi")?.stacks, 1, "音时应剩 1 层");
  eq(E.getStatus(zou, "zouyin")?.stacks, 1, "奏音层数");
});

probe("奏·额1【音时奏音】：每层音时受伤 -5%", () => {
  // 音时是"承伤方"的减益：让植物分别攻击带 2 层音时的奏与普通奏
  const s = duel("植物", "奏");
  const plant = U(s, 0), zou = U(s, 1);
  const plain = duel("植物", "奏");
  const plant2 = U(plain, 0), zou2 = U(plain, 1);
  plant.atk = 100; plant2.atk = 100;
  E.addStatus(s, zou, "yinshi", 2);
  const b1 = zou.hp, b2 = zou2.hp;
  E.performAttackAction(s, plant, zou, ATTACK);
  E.performAttackAction(plain, plant2, zou2, ATTACK);
  const reduced = b1 - zou.hp, full = b2 - zou2.hp;
  ok(reduced < full, "带音时受伤应更少：实际 " + reduced + " vs " + full);
  near(full - reduced, Math.round(full * 0.1), 2, "2 层音时约 -10%");
});

probe("奏·额1【音时奏音】：每层奏音双攻 +1", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0), foe = U(s, 1);
  const plain = duel("奏", "今在");
  zou.atk = 100; U(plain, 0).atk = 100;
  E.addStatus(s, zou, "zouyin", 3);
  const b1 = foe.hp, b2 = U(plain, 1).hp;
  E.performAttackAction(s, zou, foe, ATTACK);
  E.performAttackAction(plain, U(plain, 0), U(plain, 1), ATTACK);
  const boosted = b1 - foe.hp, base = b2 - U(plain, 1).hp;
  ok(boosted > base, "奏音应提升伤害：" + boosted + " vs " + base);
  near(boosted, Math.round(base * 103 / 100), 3, "3 层奏音应使攻击值 +3");
});

probe("奏·额2【攻击补给】：持有音时时攻击消耗兵力 -5", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0);
  const plain = duel("奏", "今在");
  unlock(zou, 2);
  E.addStatus(s, zou, "yinshi", 1);
  eq(E.attackTroopCost(plain) - E.attackTroopCost(zou), 5, "持音时攻击兵力减免");
});

probe("奏·额2【攻击补给】：每消耗 3 层音时换 1 张不占卡槽上限的攻击行动卡", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0), foe = U(s, 1);
  unlock(zou, 1, 2);
  const slotsBefore = zou.slots.length;
  for (let i = 0; i < 3; i++) {
    E.addStatus(s, zou, "yinshi", 1);
    E.performAttackAction(s, zou, foe, ATTACK);
  }
  eq(zou.yinshiCounter, 0, "计数应满 3 后清零");
  eq(zou.slots.length, slotsBefore + 1, "应多出 1 张行动卡");
  ok(zou.slots.includes("attack"), "行动卡槽应含攻击卡");
});

probe("奏·额3【音时回响】：天赋刷新后音时 +5", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0), foe = U(s, 1);
  unlock(zou, 3);
  for (let i = 0; i < 7; i++) { E.performAttackAction(s, zou, foe, ATTACK); }
  eq(E.getStatus(zou, "yinshi")?.stacks, 5, "刷新后音时层数");
});

probe("奏·额4【低耗演奏】：天赋刷新后永久 cost 消耗 -1，至多两层", () => {
  const s = duel("奏", "今在");
  const zou = U(s, 0), foe = U(s, 1);
  unlock(zou, 4);
  for (let i = 0; i < 7; i++) { E.performAttackAction(s, zou, foe, ATTACK); }
  eq(zou.costDiscount, 1, "减耗层数");
  for (let i = 0; i < 7; i++) { E.performAttackAction(s, zou, foe, ATTACK); }
  eq(zou.costDiscount, 2, "减耗层数应封顶在 2");
  for (let i = 0; i < 7; i++) { E.performAttackAction(s, zou, foe, ATTACK); }
  eq(zou.costDiscount, 2, "减耗层数不应超过 2");
});

/* ============ 植物 ============ */
probe("植物·基础天赋【法术转化】：攻击转为法伤，按 sp 与目标 s.def 结算", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0), foe = U(s, 1);
  const before = foe.hp;
  E.performAttackAction(s, plant, foe, ATTACK);
  const expected = Math.round(plant.sp * 10 * (1 - foe.sdef) / 2);
  near(before - foe.hp, expected, 1, "法伤数值");
  ok(hasLog(s, "点法术伤害"), "日志应记为法术伤害");
});

probe("植物·额1【法术汲取】：法伤 +25%，并按实际伤害 40% 吸血", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0), foe = U(s, 1);
  unlock(plant, 1);
  plant.hp = 200;
  const foeBefore = foe.hp, plantBefore = plant.hp;
  E.performAttackAction(s, plant, foe, ATTACK);
  const dmg = foeBefore - foe.hp;
  const expected = Math.round(plant.sp * 10 * (1 - foe.sdef) / 2 * 1.25);
  near(dmg, expected, 2, "法伤（含 25% 加成）");
  eq(plant.hp - plantBefore, Math.round(dmg * 0.4), "吸血回复");
});

probe("植物·额2【生机护盾】：累计回复满 10 换 10 盾", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0);
  unlock(plant, 2);
  plant.hp = 300;
  E.heal(s, plant, 10, null);
  eq(plant.shield, 10, "护盾值");
  E.heal(s, plant, 9, null);
  eq(plant.shield, 10, "不足 10 时不应再给盾");
  E.heal(s, plant, 1, null);
  eq(plant.shield, 20, "再满 10 应再给一盾");
});

probe("植物·额2【生机护盾】：持盾攻击削敌方 s.def 2 个百分点（上限 10）", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0), foe = U(s, 1);
  unlock(plant, 2);
  plant.shield = 10;
  const before = foe.sdef;
  E.performAttackAction(s, plant, foe, ATTACK);
  near(foe.sdef, before - 0.02, 1e-9, "目标 s.def");
  eq(foe.sdefReduced, 0.02, "累计削减");
});

probe("植物·额3【cost 继承】：回合末保留 50% cost", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0);
  unlock(plant, 3);
  plant.cost = 18;
  E.endRound(s);
  eq(plant.retainedCost, 9, "保留 cost");
});

probe("植物·额3【cost 继承】：保留值大于 10 时 sp 永久 +1", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0);
  unlock(plant, 3);
  plant.cost = 30;
  const spBefore = plant.sp;
  E.endRound(s);
  eq(plant.retainedCost, 15, "保留 cost");
  eq(plant.sp, spBefore + 1, "sp 永久 +1");
});

probe("植物·额4【拟态】：攻击生成拟态（HP3，上限 3 只）", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0), foe = U(s, 1);
  unlock(plant, 4);
  foe.hp = 5000; foe.mhp = 5000;
  E.performAttackAction(s, plant, foe, ATTACK);
  eq(plant.summons.length, 1, "拟态数");
  eq(plant.summons[0].hp, 3, "拟态 HP");
  E.performAttackAction(s, plant, foe, ATTACK);
  E.performAttackAction(s, plant, foe, ATTACK);
  eq(plant.summons.length, 3, "拟态数应到 3");
  E.performAttackAction(s, plant, foe, ATTACK);
  eq(plant.summons.length, 3, "拟态数不应超过 3");
});

probe("植物·额4【拟态】：每只拟态使本次法伤 +5%", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0), foe = U(s, 1);
  unlock(plant, 4);
  foe.hp = 5000; foe.mhp = 5000;
  const base = plant.sp * 10 * (1 - foe.sdef) / 2;
  E.performAttackAction(s, plant, foe, ATTACK);
  const first = 5000 - foe.hp;
  near(first, Math.round(base), 2, "第一击（无拟态加成）");
  const before = foe.hp;
  E.performAttackAction(s, plant, foe, ATTACK);
  const second = before - foe.hp;
  near(second, Math.round(base * 1.05), 3, "第二击（1 只拟态 +5%）");
});

probe("植物·额4【拟态】：回末每只拟态为植物回血 3", () => {
  const s = duel("植物", "今在");
  const plant = U(s, 0), foe = U(s, 1);
  unlock(plant, 4);
  foe.hp = 5000; foe.mhp = 5000;
  E.performAttackAction(s, plant, foe, ATTACK);
  E.performAttackAction(s, plant, foe, ATTACK);
  plant.hp = 200;
  E.endRound(s);
  eq(plant.hp, 206, "2 只拟态回末回血");
});

/* ============ 重剑 ============ */
probe("重剑·基础天赋【回合初天赋】：扣 6% MHP 换双攻 +7", () => {
  const s = duel("重剑", "今在");
  const heavy = U(s, 0);
  eq(s.phase, "talentChoice", "应处于天赋选择阶段");
  const before = heavy.hp;
  const res = E.applyIntent(s, heavy.id, { action: "heavyTalent", activate: true });
  ok(res.ok, "天赋意图应成功：" + res.error);
  eq(before - heavy.hp, 30, "扣血（6% × 500 MHP）");
  eq(E.getStatus(heavy, "heavyPower")?.stacks, 7, "双攻层数");
});

probe("重剑·额1【破防换卡】：换取攻击行动卡 cost -1", () => {
  const s = duel("重剑", "今在");
  const heavy = U(s, 0);
  const plain = duel("重剑", "今在");
  unlock(heavy, 1);
  eq(E.buyActionCost(plain, "attack") - E.buyActionCost(heavy, "attack"), 1, "攻击行动卡 cost 减免");
});

probe("重剑·额1【破防换卡】：攻击无视对方 30 个百分点受伤减免", () => {
  const s = duel("重剑", "今在");
  const heavy = U(s, 0), foe = U(s, 1);
  const plain = duel("重剑", "今在");
  unlock(heavy, 1);
  heavy.atk = 100; U(plain, 0).atk = 100;
  E.addStatus(s, foe, "resist", 2);          // 受伤减免 36%
  E.addStatus(s, U(plain, 1), "resist", 2);
  const base = 100 * 10 * (1 - foe.def) / 2;
  const before = foe.hp;
  E.performAttackAction(s, heavy, foe, ATTACK);
  const pierced = before - foe.hp;
  const before2 = U(plain, 1).hp;
  E.performAttackAction(plain, U(plain, 0), U(plain, 1), ATTACK);
  const unpierced = before2 - U(plain, 1).hp;
  near(unpierced, Math.round(base * 0.64), 2, "未破防时伤害（减免 36%）");
  near(pierced, Math.round(base * 0.94), 2, "破防后伤害（减免 36% - 无视 30 点）");
  ok(hasLog(s, "无视减免 30 个百分点"), "日志应记录无视 30 个百分点");
});

probe("重剑·额2【回初攻击】：回合初获得一张攻击行动卡", () => {
  const s = duel("重剑", "今在");
  const heavy = U(s, 0);
  unlock(heavy, 2);
  ok(toAlternation(s), "应进入行动阶段");
  const slotsBefore = heavy.slots.length;
  let rounds = 0;
  while (s.round === 1 && rounds++ < 40) {
    const actor = E.currentActor(s);
    if (!actor) break;
    E.applyIntent(s, actor.id, { action: "endTurn" });
  }
  ok(s.round > 1, "应推进到下一大回合，实际停在第 " + s.round + " 回合");
  eq(heavy.slots.length, slotsBefore + 1, "回合初应多出 1 张行动卡");
  ok(heavy.slots.includes("attack"), "应含攻击行动卡");
});

probe("重剑·额2【回初攻击】：触发天赋时双攻额外 +1", () => {
  const s = duel("重剑", "今在");
  const heavy = U(s, 0);
  unlock(heavy, 2);
  const res = E.applyIntent(s, heavy.id, { action: "heavyTalent", activate: true });
  ok(res.ok, "天赋意图应成功：" + res.error);
  eq(E.getStatus(heavy, "heavyPower")?.stacks, 8, "双攻应为 7 + 1");
});

probe("重剑·额3【击杀返还】：击杀返还 3 cost、5 兵力，并永久增伤 +5%", () => {
  const s = duel("重剑", "今在");
  const heavy = U(s, 0), foe = U(s, 1);
  unlock(heavy, 3);
  heavy.atk = 100;
  foe.hp = 10;
  const costBefore = heavy.cost, troopsBefore = heavy.troops;
  E.performAttackAction(s, heavy, foe, ATTACK);
  eq(heavy.cost - costBefore, 3, "返还 cost");
  eq(heavy.troops - troopsBefore, 5, "返还兵力");
  eq(E.getStatus(heavy, "slaughter")?.stacks, 1, "击杀增伤层数");
});

probe("重剑·额4【扣血减半】：天赋扣血由 6% MHP 减为 3%", () => {
  const s = duel("重剑", "今在");
  const heavy = U(s, 0);
  unlock(heavy, 4);
  const before = heavy.hp;
  const res = E.applyIntent(s, heavy.id, { action: "heavyTalent", activate: true });
  ok(res.ok, "天赋意图应成功：" + res.error);
  eq(before - heavy.hp, 15, "扣血（3% × 500 MHP）");
});

console.log("\n" + "─".repeat(56));
console.log("特色探针：" + pass + " 通过 / " + fail + " 失败（共 " + (pass + fail) + " 条）");
if (fail) {
  console.log("失败明细：");
  failures.forEach(item => console.log("  - " + item));
  process.exit(1);
}
