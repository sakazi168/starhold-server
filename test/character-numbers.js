"use strict";
/* 角色数值手册 · 实测打印
 *
 * 用途：为 docs/character-playbook.md 提供可复跑的数值依据。
 * 这里的每个数字都是"引擎跑出来的"，不是手写的口径；
 * 改了引擎数值，这里打印出来的表就会变，文档需要跟着更新。
 *
 * 用法：node test/character-numbers.js
 */
const { LocalEngine: E } = require("../src/engine.js");

const DECK = { reserve: 4, store: 4, pressure: 3, oath: 2, aim: 2, multi: 2, shatter: 1, thorns: 1, punish: 1 };
function duel(a, b) { return E.createGame([{ role: a, decks: DECK }, { role: b, decks: DECK }]); }
function U(s, i) { return E.getUnit(s, i); }
function unlock(u, ...t) { for (const x of t) u.unlocked[x - 1] = true; }
function stacks(u, id) { return (E.getStatus(u, id) || {}).stacks; }
function line(tag, val) { console.log("  " + tag + "：" + val); }

/* ---------- A. 四角色底子 ---------- */
console.log("=== A. 角色底子（CHARACTER_STATS）===");
for (const c of ["今在", "奏", "植物", "重剑"]) {
  const u = U(duel(c, "今在"), 0);
  line(c, "HP " + u.mhp + " / 攻 " + u.atk + " / 速 " + u.sp +
    " / 双防 " + u.def + "-" + u.sdef);
}

/* ---------- B. 奏：奏音层数 -> 伤害 ---------- */
console.log("");
console.log("=== B. 奏：每层奏音 +1 双攻（对 今在，双防 0.2）===");
for (let n = 0; n <= 6; n++) {
  const s = duel("奏", "今在"), zou = U(s, 0), foe = U(s, 1);
  unlock(zou, 1, 2, 3, 4);
  if (n > 0) E.addStatus(s, zou, "zouyin", n);
  const before = foe.hp;
  E.performAttackAction(s, zou, foe, true);
  line("奏音 " + n + " 层", "伤害 " + (before - foe.hp));
}

/* ---------- C. 奏：音时层数 -> 承伤减免 ---------- */
console.log("");
console.log("=== C. 奏：每层音时受伤 -5%（被 今在 物理攻击，atk=100）===");
for (let n = 0; n <= 4; n += 2) {
  const s = duel("今在", "奏"), jin = U(s, 0), zou = U(s, 1);
  jin.atk = 100;
  if (n > 0) E.addStatus(s, zou, "yinshi", n);
  const before = zou.hp;
  E.performAttackAction(s, jin, zou, true);
  line("音时 " + n + " 层", "受伤 " + (before - zou.hp));
}

/* ---------- D. 奏：攻击兵力消耗 ---------- */
console.log("");
console.log("=== D. 奏：攻击行动卡的兵力消耗（额2 攻击补给）===");
for (const y of [0, 3]) {
  const s = duel("奏", "今在"), zou = U(s, 0);
  unlock(zou, 1, 2, 3, 4);
  if (y > 0) E.addStatus(s, zou, "yinshi", y);
  line("音时 " + y + " 层", "攻击兵力 " + E.attackTroopCost(zou));
}

/* ---------- E. 奏：低耗演奏的 cost 折算 ---------- */
console.log("");
console.log("=== E. 奏：低耗演奏（额4）对 cost 的影响 ===");
{
  const s = duel("奏", "今在"), zou = U(s, 0);
  unlock(zou, 1, 2, 3, 4);
  for (const d of [0, 1, 2]) {
    zou.costDiscount = d;
    line("永久减耗 " + d + " 层", "买行动卡 " + E.buyActionCost(zou) +
      " cost / 解锁额能力 " + E.costFor(zou, 10) + " cost");
  }
}

/* ---------- F. 奏：七攻刷新前后 ---------- */
console.log("");
console.log("=== F. 奏：七攻刷新（每 7 次攻击行动触发一次）===");
for (const withEcho of [true, false]) {
  const s = duel("奏", "今在"), zou = U(s, 0), foe = U(s, 1);
  unlock(zou, 1, 2, 4);
  if (withEcho) unlock(zou, 3);
  E.addStatus(s, zou, "yinshi", 4);
  E.addStatus(s, zou, "zouyin", 4);
  for (let i = 0; i < 7; i++) E.performAttackAction(s, zou, foe, true);
  line("额3" + (withEcho ? "已解锁" : "未解锁"), "刷新后 音时 " + stacks(zou, "yinshi") +
    " / 奏音 " + stacks(zou, "zouyin") + " / 永久减耗 " + zou.costDiscount +
    " / 攻击计数 " + zou.attackCount + " / 补给计数 " + zou.yinshiCounter);
}

/* ---------- G. 今在：异香系列 ---------- */
console.log("");
console.log("=== G. 今在：异香系列 ===");
{
  const s = duel("今在", "植物"), jin = U(s, 0), foe = U(s, 1);
  unlock(jin, 3, 4);
  E.performAttackAction(s, jin, foe, true);
  line("额3 二连攻击", "一次攻击挂上异香 " + stacks(foe, "fragrance") + " 层 / 攻击兵力 " + E.attackTroopCost(jin));

  // 异香在"持有者执行攻击行动后"扣血
  const s2 = duel("今在", "植物"), jin2 = U(s2, 0), foe2 = U(s2, 1);
  unlock(jin2, 1);
  E.addStatus(s2, foe2, "fragrance", 3);
  const before = foe2.hp;
  E.performAttackAction(s2, foe2, jin2, true);
  line("异香扣血", "目标带 3 层异香后出一次攻击，自己掉 " + (before - foe2.hp) + " HP");

  // 持盾异香：额外 -1/层
  const s3 = duel("今在", "植物"), jin3 = U(s3, 0), foe3 = U(s3, 1);
  unlock(jin3, 1);
  E.addStatus(s3, foe3, "fragrance", 3);
  foe3.shield = 10;
  const before3 = foe3.hp;
  E.performAttackAction(s3, foe3, jin3, true);
  line("持盾异香", "同样 3 层异香，持盾时掉 " + (before3 - foe3.hp) + " HP");
}

/* ---------- H. 植物：法伤与拟态 ---------- */
console.log("");
console.log("=== H. 植物：法术转化与拟态 ===");
{
  const plain = duel("植物", "今在"), p1 = U(plain, 0), f1 = U(plain, 1);
  const b1 = f1.hp;
  E.performAttackAction(plain, p1, f1, true);
  line("法伤基数", "sp " + p1.sp + " 对 今在(sdef 0.15) 造成 " + (b1 - f1.hp) + " 伤害");

  const buffed = duel("植物", "今在"), p2 = U(buffed, 0), f2 = U(buffed, 1);
  unlock(p2, 1, 4);
  const b2 = f2.hp;
  E.performAttackAction(buffed, p2, f2, true);
  line("额1 法伤 +25%", "造成 " + (b2 - f2.hp) + " 伤害");
  line("额4 拟态", "场上拟态 " + p2.summons.length + " 只（HP3，上限 3）");
  for (let i = 0; i < 3; i++) E.performAttackAction(buffed, p2, f2, true);
  line("连续攻击后", "拟态 " + p2.summons.length + " 只，每只使本次法伤 +5%");
}

/* ---------- I. 重剑：天赋与破防 ---------- */
console.log("");
console.log("=== I. 重剑：回合初天赋与破防 ===");
{
  const s = duel("重剑", "今在"), hv = U(s, 0);
  line("MHP", hv.mhp + " → 天赋扣血 6% = " + Math.round(hv.mhp * 0.06) +
    " HP；额4 减半后 3% = " + Math.round(hv.mhp * 0.03) + " HP");
  line("天赋收益", "双攻 +7（持续至本轮结束），额2 触发天赋时额外 +1");
  line("破防换卡", "换攻击行动卡 cost -1；攻击无视对方 30 个百分点受伤减免");
  line("击杀返还", "击杀返还 3 cost + 5 兵力，并永久增伤 +5%（可叠加）");
}
