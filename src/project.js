"use strict";
/*
 * 对局状态投影：把服务端权威状态裁剪成"某个观看者可见"的快照。
 * 规则：
 *   - 自己那方的共享手牌完整下发（保持顺序，索引与意图对齐）；对方只下发张数。
 *   - 自己那方的共享牌库只下发"按卡牌 ID 排序"的副本：暴露构成，不暴露抽牌顺序。
 *   - 墓地、状态、行动卡、召唤物等公开信息双方一致。
 */

const { LocalEngine } = require("./engine.js");

const clone = value => JSON.parse(JSON.stringify(value));

function projectUnit(unit) {
  return {
    id: unit.id,
    char: unit.char,
    ownerControllerId: unit.ownerControllerId,
    teamId: unit.teamId,
    alive: unit.alive !== false,
    mhp: unit.mhp,
    hp: unit.hp,
    atk: unit.atk,
    sp: unit.sp,
    def: unit.def,
    sdef: unit.sdef,
    sd: unit.sd,
    cost: unit.cost,
    baseCost: unit.baseCost,
    troops: unit.troops,
    shield: unit.shield,
    grave: clone(unit.grave || []),
    slots: clone(unit.slots || []),
    slotCap: unit.slotCap,
    statuses: clone(unit.statuses || []),
    unlocked: clone(unit.unlocked || []),
    summons: (unit.summons || []).map(summon => ({
      id: summon.id,
      ownerId: summon.ownerId,
      isSummon: true,
      name: summon.name,
      hp: summon.hp,
      mhp: summon.mhp,
      shield: summon.shield || 0,
      statuses: clone(summon.statuses || [])
    })),
    endedTurnThisRound: !!unit.endedTurnThisRound,
    troopParticipated: unit.troopParticipated ?? null,
    specialDrawUsed: !!unit.specialDrawUsed,
    exhaustedRound: unit.exhaustedRound || 0,
    attackCount: unit.attackCount || 0,
    yinshiCounter: unit.yinshiCounter || 0,
    costDiscount: unit.costDiscount || 0,
    healProgress: unit.healProgress || 0,
    retainedCost: unit.retainedCost || 0,
    sdefReduced: unit.sdefReduced || 0,
    pendingDisasterCost: unit.pendingDisasterCost || 0,
    deckCount: (unit.deck || []).length
  };
}

function projectController(state, controller, isOwn) {
  const projected = {
    id: controller.id,
    teamId: controller.teamId,
    unitIds: (controller.unitIds || []).slice(),
    handCount: (controller.hand || []).length,
    deckCount: (controller.deck || []).length,
    handLimit: LocalEngine.handLimitOf(state, controller.id),
    exhaustedRound: controller.exhaustedRound || 0
  };
  if (isOwn) {
    projected.hand = clone(controller.hand || []);
    projected.deck = clone(controller.deck || []).sort((a, b) => String(a.cardId).localeCompare(String(b.cardId)));
  }
  return projected;
}

function projectTeamState(state, viewerSeat) {
  const seat = typeof viewerSeat === "number" ? viewerSeat : null;
  return {
    mode: "online2v2",
    round: state.round,
    phase: state.phase,
    units: (state.units || []).map(projectUnit),
    controllers: (state.controllers || []).map(controller =>
      projectController(state, controller, seat !== null && controller.id === seat)),
    order: (state.order || []).slice(),
    orderIndex: state.orderIndex || 0,
    decision: clone(state.decision || null),
    talentChoice: clone(state.talentChoice || null),
    fraud: state.fraud ? {
      responderId: state.fraud.responderId ?? null,
      responderUnitId: state.fraud.responderUnitId ?? null,
      responderIds: clone(state.fraud.responderIds || []),
      fraudsterId: state.fraud.fraudsterId ?? null,
      ownerId: state.fraud.ownerId ?? null,
      ownerControllerId: state.fraud.ownerControllerId ?? null,
      ownerUnitId: state.fraud.ownerUnitId ?? null,
      targetUnitId: state.fraud.targetUnitId ?? null,
      keyword: state.fraud.keyword ?? null,
      response: !!state.fraud.response
    } : null,
    pendingAction: state.pendingAction ? {
      actorId: state.pendingAction.actorId,
      priority: state.pendingAction.priority
    } : null,
    handDiscard: state.handDiscard ? clone(state.handDiscard) : null,
    logs: clone(state.logs || []),
    winner: state.winner ?? null,
    loser: state.loser ?? null,
    endReason: state.endReason ?? null,
    nextSummonId: state.nextSummonId || 1
  };
}

module.exports = { projectTeamState, projectUnit };
