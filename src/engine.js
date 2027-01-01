"use strict";
/* 本文件由 scripts/extract-engine.js 从客户端 index.html 自动生成，请勿手工修改。 */
/* 源文件：/run/csi/mount-root/nas/eab0d61a99b6696edb3d2aff87b585e8/attachments/90c44886c3b1c19e/index.html */
const LocalEngine = (() => {


      const KEYWORDS = Object.freeze(["血量变动类", "速攻类", "除外类", "场地类", "效果类", "衍生类", "检索类"]);
      const PRIORITY_NAMES = Object.freeze({ 1: "一速", 2: "二速", 3: "三速", 4: "四速", 5: "五速" });
      const CARD_DEFS = Object.freeze({
        reserve: { name: "备用能", cost: 3, priority: 2, keywords: ["效果类"], target: "自身", targetScope: "self", effect: "获得 5 cost。" },
        store: { name: "储珍", cost: 3, priority: 2, keywords: ["效果类"], target: "自身", targetScope: "self", effect: "获得【储珍】：若回末剩余至少 4 cost，下次换取行动卡阶段获得 10 cost 并消除标记。" },
        sacrifice: { name: "献祭", cost: 3, priority: 2, keywords: ["血量变动类"], target: "自身", targetScope: "self", effect: "消耗自身 4% MHP，自身永久伤害 +15%；或我方其他全体 3% MHP 与自身 2% MHP，我方永久伤害 +10%。当前无其他我方单位，第二种模式不可发动。" },
        hint: { name: "暗示", cost: 3, priority: 2, keywords: ["效果类"], target: "我方其他单位", targetScope: "allyOther", effect: "选择我方其他单位，复制其伤害加成和伤害减免的一半，持续至回合结束。当前无合法目标时不可发动。" },
        fraud: { name: "欺诈", cost: 3, priority: 2, keywords: ["速攻类"], target: "敌单体", targetScope: "enemy", effect: "消耗 5 兵力，选择一种词条；对方手牌有该词条时，由对方自选弃置一张，随后以 50% 倍率无消耗攻击；无对应词条则无弃置和攻击。对手使用手牌时可以三速响应。" },
        pressure: { name: "施威", cost: 3, priority: 2, keywords: ["效果类"], target: "敌全体", targetScope: "enemyAll", effect: "赋予敌全体【施威】：本回双攻 -1，可叠加，debuff。" },
        curse: { name: "咒术", cost: 3, priority: 2, keywords: ["效果类"], target: "敌单体", targetScope: "enemy", effect: "赋予敌单体【咒术】：无法回复 HP、获得盾，持续两回。" },
        oath: { name: "宣誓", cost: 3, priority: 2, keywords: ["效果类"], target: "我方单体", targetScope: "ally", effect: "指定我方单体获得【宣誓】：双防 +10 个百分点，持续两回；自身获得 15% 易伤一回。" },
        aim: { name: "瞄准", cost: 3, priority: 2, keywords: ["效果类"], target: "自身", targetScope: "self", effect: "获得【瞄准】：攻击时无视敌我免伤、伤害衰减、受伤减免，持续一回。" },
        poison: { name: "猛毒", cost: 3, priority: 2, keywords: ["血量变动类"], target: "指定单位", targetScope: "any", effect: "赋予指定单位【猛毒】：每次行动后 HP -3，持续三回，debuff。" },
        disturb: { name: "扰动", cost: 3, priority: 2, keywords: ["效果类"], target: "指定单位", targetScope: "any", effect: "去除指定单位一项由卡牌产生的特定名称 buff/debuff。" },
        paralyze: { name: "麻痹", cost: 3, priority: 2, keywords: ["效果类"], target: "指定单位", targetScope: "any", effect: "赋予指定单位【麻痹】：每轮回末兵力 -5×层数，至多三层。" },
        tremor: { name: "震颤", cost: 3, priority: 2, keywords: ["效果类"], target: "敌单体", targetScope: "enemy", effect: "以 50% 倍率攻击，再赋予【震颤】：无法使用手牌，完成一次行动后消除；行动卡、解锁和结束回合不受禁卡影响。" },
        delay: { name: "推延", cost: 3, priority: 2, keywords: ["效果类"], target: "全体", targetScope: "all", effect: "全体非永久 buff/debuff/dot 的剩余持续时间 +1 回；护盾、词条与永久状态不受影响。" },
        multi: { name: "连续攻击", cost: 3, priority: 2, keywords: ["效果类"], target: "自身", targetScope: "self", effect: "获得【多段】：本回攻击倍率 50%，每次攻击行动获得【连攻】×1；每层连攻追加一次既定 10% 倍率攻击，追击不再触发追击，回末清除。" },
        shatter: { name: "碎铠", cost: 3, priority: 2, keywords: ["效果类"], target: "自身", targetScope: "self", effect: "获得【碎铠】：双防 -5 个百分点，每次受击自身获得 1 cost 并永久造成伤害 +5%；碎铠主体持续两回，增伤可叠加且永久。" },
        parasite: { name: "寄生", cost: 3, priority: 2, keywords: ["效果类"], target: "指定单位", targetScope: "any", effect: "指定单位获得 5 cost，并获得【寄生】：所有需要判定 cost 的行为消耗 +1，持续三回，至多两层；减耗与加耗同时存在时合并计算。" },
        disaster: { name: "应灾", cost: 3, priority: 2, keywords: ["效果类"], target: "自身", targetScope: "self", effect: "下回合初获得 10 cost，获得【应灾】：两回合无法获得行动卡；已有行动卡、抽卡和卡槽扩充不受影响。" },
        thorns: { name: "荆棘", cost: 3, priority: 2, keywords: ["血量变动类"], target: "敌单体", targetScope: "enemy", effect: "先扣除敌方单体当前 5% HP，再按敌全体护盾总量的一半扣除该单位 HP；均为血量变动，四舍五入，可致死，不消耗护盾。本次实际扣除的 HP 有一半转化为该单位获得的护盾。" },
        punish: { name: "惩戒", cost: 3, priority: 2, keywords: ["效果类"], target: "敌单体", targetScope: "enemy", effect: "按敌方持有的伤害加成与受伤减免百分比总和，每 5% 造成 2 点真伤；档数四舍五入，无视受伤减免但计算易伤与护盾。" }
      });
      const CARD_IDS = Object.keys(CARD_DEFS);
      const ACTION_DEFS = Object.freeze({
        attack: { name: "〖攻击〗", short: "攻击", priority: 2, effect: "造成一次物理攻击伤害；使用不消耗 cost，但消耗 10 兵力。" },
        defend: { name: "〖防御〗", short: "防御", priority: 2, effect: "自身下次受伤 -50%，仅 1 层；重复使用不叠加、不刷新，但照常消耗并计一次行动；回合末失效。" },
        draw: { name: "〖抽卡〗", short: "抽卡", priority: 2, effect: "从牌库抽 1 张；牌库空时先洗回。不消耗 cost。" }
      });
      const ACTION_IDS = Object.keys(ACTION_DEFS);
      /* ================= L1 通用规则常量 =================
       * 与角色无关的通用数值（调平衡只改这里），避免散落在各处。
       */
      const RULES = Object.freeze({
        baseCost: 20,             // 每名角色每大回合的基础 cost
        initialTroops: 20,        // 初始兵力
        actionCost: 5,            // 购买一张行动卡的 cost
        specialDrawCost: 5,       // 特殊抽卡的 cost
        attackTroopCost: 10,      // 使用攻击行动卡消耗的兵力
        unlockCost: 10,           // 解锁一条额能力的 cost
        expandSlotCost: 10,       // 永久扩容一格行动卡卡槽的 cost
        troopAllocationCost: 5,  // 参与兵力分配消耗的 cost
        slotCapBase: 5,           // 行动卡卡槽初始上限
        slotCapMax: 7,            // 行动卡卡槽扩容上限
        deckMaxCards: 20,         // 每套卡组最多张数
        troopPoolTeam: 60,        // 2v2 兵力池
        troopPoolSolo: 30,        // 1v1 兵力池
        fraudResponseCost: 3,     // 欺诈三速响应消耗的 cost
        fraudTroopCost: 5         // 欺诈三速响应消耗的兵力
      });

      /* ================= L2 能力层 =================
       * 每名角色 5 条能力：tier 0 = 基础天赋（始终生效）；tier 1..4 = 额1..额4（对应 unit.unlocked[0..3]）。
       * text（展示给玩家的说明）与 params（引擎真正使用的数值）写在同一条定义里，
       * 杜绝"文案写 +10 兵力、代码是 +8"这类双写不一致。
       */
      const CHARACTER_ABILITIES = Object.freeze({
        "今在": Object.freeze([
          { id: "jin-fragrance", tier: 0, name: "异香", triggers: ["onAttack"],
            text: "基础行动攻击时赋予受击单位【异香】：该单位执行攻击行动后，每层扣除 1 HP；从获得起经过两个整轮后重置层数。",
            params: { fragrancePerAttack: 1, resetAfterRounds: 2 } },
          { id: "jin-shield-fragrance", tier: 1, name: "持盾异香", triggers: ["onStatus"],
            text: "持盾单位受到【异香】扣血时，每层额外 +1。",
            params: { extraHpPerStack: 1 } },
          { id: "jin-debuff-spread", tier: 2, name: "debuff 扩散", triggers: ["onDebuff"],
            text: "敌方每获得 1 层其他 debuff，额外获得 1 层【异香】；【异香】本身不触发。",
            params: { fragrancePerDebuffStack: 1 } },
          { id: "jin-double-strike", tier: 3, name: "二连攻击", triggers: ["onAttack", "onStatus"],
            text: "所有攻击改为 50% 倍率二连攻；每击均结算，第一击击杀后不再结算第二击；【异香】重置时兵力 +10。",
            params: { rate: .5, hits: 2, troopsOnFragranceReset: 10 } },
          { id: "jin-fragrance-settle", tier: 4, name: "异香结算", triggers: ["onStatus"],
            text: "【异香】重置时按重置层数结算一次等量 HP 扣减；攻击消耗兵力 -5。",
            params: { attackTroopDiscount: 5, settleOnReset: true } }
        ]),
        "奏": Object.freeze([
          { id: "zou-refresh", tier: 0, name: "七攻刷新", triggers: ["onAttack"],
            text: "攻击行动七次后刷新自身状态：清除自身全部 buff、debuff 及专属名称状态，其余数值、护盾、计数和永久减耗保留。",
            params: { refreshAfterAttacks: 7 } },
          { id: "zou-yinshi", tier: 1, name: "音无绝弦之时", triggers: ["onDraw", "onAttack"],
            text: "主动抽卡行动获得【音时】；攻击行动消耗 1 层【音时】并获得 1 层【奏音】。每层【音时】受伤 -5%；每层【奏音】双攻 +1，【奏音】属于 buff。",
            params: { yinshiPerDraw: 1, yinshiPerAttack: 1, zouyinPerAttack: 1 } },
          { id: "zou-supply", tier: 2, name: "攻击补给", triggers: ["onAttack"],
            text: "持有【音时】时攻击消耗兵力 -5；每消耗 1 层【音时】获得 1 点计数，每满 3 点消除计数并获得一张不占卡槽上限的攻击行动卡。",
            params: { attackTroopDiscount: 5, counterThreshold: 3 } },
          { id: "zou-echo", tier: 3, name: "音时回响", triggers: ["onTalent"],
            text: "触发天赋时，【音时】+5。",
            params: { yinshiOnRefresh: 5 } },
          { id: "zou-lowcost", tier: 4, name: "低耗演奏", triggers: ["onTalent"],
            text: "触发天赋后，所有 cost 消耗 -1，至多两层；永久生效且不视为 buff。",
            params: { costDiscountPerStack: 1, costDiscountMax: 2 } }
        ]),
        "植物": Object.freeze([
          { id: "plant-magic", tier: 0, name: "法术转化", triggers: [],
            text: "攻击伤害转变为法伤，使用 sp 与目标 s.def 结算。",
            params: { magicAttack: true } },
          { id: "plant-lifesteal", tier: 1, name: "法术汲取", triggers: ["onDamageDealt"],
            text: "法伤 +25%，获得 40% 吸血；吸血按护盾抵扣后的实际 HP 伤害四舍五入。",
            params: { magicBonus: .25, lifesteal: .4 } },
          { id: "plant-shield", tier: 2, name: "生机护盾", triggers: ["onHeal", "onAttack"],
            text: "实际回复量每累计满 10 HP，获得 10 盾；持有护盾攻击后敌方 s.def -2 个百分点，至多累计降低 10 个百分点，永久生效。",
            params: { healPerShield: 10, shieldAmount: 10, sdefCutPerHit: .02, sdefCutMax: .1 } },
          { id: "plant-inherit", tier: 3, name: "cost 继承", triggers: ["onTurnEnd"],
            text: "每轮结束时保留 50% cost（四舍五入），下轮在基础 cost 上额外继承；若保留值大于 10，则 sp 永久 +1。",
            params: { costRetainRatio: .5, spBonusThreshold: 10 } },
          { id: "plant-mimic", tier: 4, name: "拟态", triggers: ["onAttack", "onTurnEnd"],
            text: "攻击时生成召唤物【拟态】（HP3），至多三只；每只拟态在轮末使植物 HP +3，并按攻击前已有数量各提供 5% 法伤加成。拟态可被攻击，HP 归零后移除。",
            params: { maxSummons: 3, summonHp: 3, summonHealPerTurn: 3, magicBonusPerSummon: .05 } }
        ]),
        "重剑": Object.freeze([
          { id: "heavy-talent", tier: 0, name: "回合初天赋", triggers: ["onTalent"],
            text: "每轮开始可选择扣除 6% MHP，获得双攻 +7，持续至本轮结束；扣血可致死。额4解锁后扣血减半。",
            params: { roundStartTalent: true, hpCostRatio: .06, doubleAttack: 7 } },
          { id: "heavy-pierce", tier: 1, name: "破防换卡", triggers: [],
            text: "换取攻击行动卡 cost -1；自身攻击最多无视对方 30 个百分点的受伤减免。",
            params: { actionCostDiscount: 1, ignoreReductionCap: .3 } },
          { id: "heavy-startcard", tier: 2, name: "回初攻击", triggers: ["onTurnStart"],
            text: "解锁后，回合初获得一张攻击行动卡（占用卡槽，已满时无法获得）；触发天赋时双攻额外 +1，持续至本轮结束。",
            params: { startAttackCard: true, talentDoubleAttackBonus: 1 } },
          { id: "heavy-kill", tier: 3, name: "击杀返还", triggers: ["onKill"],
            text: "击杀任意敌方单位时返还 3 cost 及 5 兵力，并永久获得伤害 +5%，可叠加。",
            params: { costOnKill: 3, troopsOnKill: 5, damagePerKill: .05 } },
          { id: "heavy-halve", tier: 4, name: "扣血减半", triggers: [],
            text: "天赋扣血由 6% MHP 减半为 3% MHP。",
            params: { hpCostRatioHalved: .03 } }
        ])
      });

      /* L1 数值层：角色基础属性（与能力表分离，便于单独调平衡） */
      const CHARACTER_STATS = Object.freeze({
        "今在": { mhp: 400, atk: 0, sp: 65, def: .2, sdef: .15, sd: 2 },
        "奏": { mhp: 400, atk: 3, sp: 110, def: .2, sdef: .15, sd: 2 },
        "植物": { mhp: 400, atk: 4, sp: 62, def: .1, sdef: .3, sd: 7 },
        "重剑": { mhp: 500, atk: 0, sp: 50, def: .25, sdef: .2, sd: 0 }
      });
      /* 文案与数值的单一来源：CHARACTERS 的 talent / extras 均由能力表派生 */
      function buildCharacter(char) {
        const stats = CHARACTER_STATS[char];
        const list = CHARACTER_ABILITIES[char] || [];
        const talent = (list.find(item => item.tier === 0) || {}).text || "";
        const extras = list.filter(item => item.tier >= 1).sort((a, b) => a.tier - b.tier)
          .map(item => Object.freeze({ name: item.name, text: item.text }));
        return Object.freeze({ ...stats, talent, extras: Object.freeze(extras) });
      }
      const CHARACTERS = Object.freeze({
        "今在": buildCharacter("今在"),
        "奏": buildCharacter("奏"),
        "植物": buildCharacter("植物"),
        "重剑": buildCharacter("重剑")
      });

      /* 能力查询：取当前生效的能力（额能力需已解锁）；参数缺失时回落到 fallback */
      function activeAbility(unit, tier) {
        if (!unit) return null;
        const list = CHARACTER_ABILITIES[unit.char];
        if (!list) return null;
        const found = list.find(item => item.tier === tier);
        if (!found) return null;
        if (tier > 0 && !(unit.unlocked || [])[tier - 1]) return null;
        return found;
      }
      function abilityParam(unit, tier, key, fallback = 0) {
        const ability = activeAbility(unit, tier);
        if (!ability || !ability.params) return fallback;
        const value = ability.params[key];
        return value === undefined ? fallback : value;
      }
      /* 状态数值：与状态说明文案同源，避免"文案 +15%、代码 +10%" */
      function statusParam(kind, key, fallback = 0) {
        const params = STATUS_DEFS[kind]?.params;
        if (!params) return fallback;
        const value = params[key];
        return value === undefined ? fallback : value;
      }

      /* ================= L3 触发点层 =================
       * 引擎主干只在下列触发点分派能力；能力表里的 triggers 决定某条能力挂在哪些点。
       * 加新角色 = 加能力表条目 + 在 ABILITY_EFFECTS 注册实现，引擎主干不再按角色分支。
       */
      const TRIGGERS = Object.freeze({
        ON_ATTACK: "onAttack",             // 攻击行动（pre=行动开始 / hit=每击开始 / afterHit=每击结束 / post=行动结束）
        ON_DAMAGE_DEALT: "onDamageDealt",  // 造成伤害后
        ON_HEAL: "onHeal",                 // 回复后
        ON_TURN_START: "onTurnStart",       // 大回合初
        ON_TURN_END: "onTurnEnd",           // 大回合末
        ON_KILL: "onKill",                 // 击杀敌方单位时
        ON_DRAW: "onDraw",                 // 抽卡时
        ON_TALENT: "onTalent",              // 角色天赋发动（phase: activate / refresh）
        ON_DEBUFF: "onDebuff",              // 敌方获得 debuff 时
        ON_STATUS: "onStatus"              // 状态结算时（phase: tick=扣血 / reset=重置）
      });

      /* 能力实现注册表：ability.id → (state, unit, ability, ctx) => void
       * ctx 由触发点决定含义；纯数值型能力（只改倍率/消耗）无需注册实现，
       * 直接用 abilityParam(unit, tier, key) 读取即可。 */
      const ABILITY_EFFECTS = Object.create(null);

      /* 找出拥有指定能力的敌方角色（用于状态来源与击杀归属，不再按角色名硬编码） */
      function findEnemyWithAbility(state, unit, abilityId) {
        return enemyUnits(state, unit).find(candidate => !candidate.isSummon &&
          (CHARACTER_ABILITIES[candidate.char] || []).some(ability => ability.id === abilityId));
      }
      /* 分派：按触发点执行某角色当前生效的能力（额能力需已解锁）
       * 多个能力在同一触发点协作时，能力实现可把日志放进 ctx.deferredLogs，
       * 由分派器在本触发点结束时统一输出，以保证日志先后顺序稳定。 */
      function runAbilities(state, unit, trigger, ctx = {}) {
        if (!unit) return;
        const list = CHARACTER_ABILITIES[unit.char] || [];
        for (const ability of list) {
          if (!(ability.triggers || []).includes(trigger)) continue;
          if (ability.tier > 0 && !(unit.unlocked || [])[ability.tier - 1]) continue;
          const handler = ABILITY_EFFECTS[ability.id];
          if (handler) handler(state, unit, ability, ctx);
        }
        if (ctx.deferredLogs && ctx.deferredLogs.length) {
          for (const text of ctx.deferredLogs) addLog(state, text);
          ctx.deferredLogs.length = 0;
        }
      }

      /* ---------- 能力实现 ---------- */
      /* 今在 · 异香：基础攻击给受击单位挂【异香】 */
      ABILITY_EFFECTS["jin-fragrance"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "hit" || !ctx.basicAction) return;
        const per = ability.params.fragrancePerAttack;
        addStatus(state, ctx.defender, "fragrance", per, { sourceUnitId: unit.id });
        addLog(state, `${playerLabel(unit)} 天赋：${ctx.defender.isSummon ? `拟态 #${ctx.defender.id}` : playerLabel(ctx.defender)} 异香 +${per}`);
      };
      /* 今在 · 持盾异香：持盾目标每层额外多掉 1 HP */
      ABILITY_EFFECTS["jin-shield-fragrance"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "tick" || !ctx.target) return;
        if (!(ctx.target.shield > 0)) return;
        ctx.extraHp = (ctx.extraHp || 0) + ability.params.extraHpPerStack * ctx.stacks;
      };
      /* 今在 · debuff 扩散：敌方每获得 1 层其他 debuff 就额外叠 1 层异香 */
      ABILITY_EFFECTS["jin-debuff-spread"] = (state, unit, ability, ctx) => {
        const per = ability.params.fragrancePerDebuffStack;
        addStatus(state, ctx.target, "fragrance", ctx.gained * per, { sourceUnitId: unit.id });
        addLog(state, `${playerLabel(unit)} 额2触发：${playerLabel(ctx.target)} 异香 +${ctx.gained * per}`);
      };
      /* 今在 · 二连攻击：异香重置时回补兵力 */
      ABILITY_EFFECTS["jin-double-strike"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "reset") return;
        const troops = ability.params.troopsOnFragranceReset;
        unit.troops += troops;
        addLog(state, `${playerLabel(unit)} 额3：兵力 +${troops}`);
      };
      /* 今在 · 异香结算：异香重置时按层数结算一次等量 HP 扣减 */
      ABILITY_EFFECTS["jin-fragrance-settle"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "reset") return;
        hpLoss(state, ctx.target, ctx.stacks * statusParam("fragrance", "hpPerStack", 1), `${unit.char} 额4异香重置`, unit);
      };

      /* 奏 · 音无绝弦之时：抽卡得【音时】；攻击消耗 1 层【音时】换 1 层【奏音】 */
      ABILITY_EFFECTS["zou-yinshi"] = (state, unit, ability, ctx) => {
        if (ctx.phase === "draw") {
          addStatus(state, unit, "yinshi", ability.params.yinshiPerDraw);
          addLog(state, `${playerLabel(unit)} 抽卡行动：音时 +${ability.params.yinshiPerDraw}`);
          return;
        }
        if (ctx.phase !== "pre" || !getStatus(unit, "yinshi")) return;
        removeStatus(unit, "yinshi", ability.params.yinshiPerAttack);
        addStatus(state, unit, "zouyin", ability.params.zouyinPerAttack);
        ctx.consumedYinshi = (ctx.consumedYinshi || 0) + ability.params.yinshiPerAttack;
        /* 延后输出：让"攻击补给"的计数日志先于本条出现，保持与原实现一致的日志顺序 */
        (ctx.deferredLogs = ctx.deferredLogs || []).push(`${playerLabel(unit)} 消耗 ${ability.params.yinshiPerAttack} 层音时，获得 1 层奏音`);
      };
      /* 奏 · 攻击补给：每消耗 1 层音时计 1 点，满 N 点换一张攻击行动卡
       * 依赖顺序：音时消耗（额1）先于计数（额2），能力表按 tier 升序排列保证这一点。 */
      ABILITY_EFFECTS["zou-supply"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "pre" || !ctx.consumedYinshi) return;
        unit.yinshiCounter++;
        if (unit.yinshiCounter >= ability.params.counterThreshold) {
          unit.yinshiCounter -= ability.params.counterThreshold;
          grantActionCard(state, unit, `${unit.char} 额2计数满 3`);
        }
      };
      /* 奏 · 七攻刷新：攻击行动累计到 N 次后清空自身状态 */
      ABILITY_EFFECTS["zou-refresh"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "post") return;
        unit.attackCount++;
        if (unit.attackCount < ability.params.refreshAfterAttacks) return;
        unit.attackCount = 0; clearStatuses(unit);
        addLog(state, `${playerLabel(unit)} 天赋：七次攻击行动完成，刷新自身全部状态`);
        runAbilities(state, unit, TRIGGERS.ON_TALENT, { phase: "refresh" });
      };
      /* 奏 · 音时回响：天赋刷新后回补音时 */
      ABILITY_EFFECTS["zou-echo"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "refresh") return;
        addStatus(state, unit, "yinshi", ability.params.yinshiOnRefresh);
        addLog(state, `${playerLabel(unit)} 额3：音时 +${ability.params.yinshiOnRefresh}`);
      };
      /* 奏 · 低耗演奏：天赋刷新后永久减耗（至多 N 层） */
      ABILITY_EFFECTS["zou-lowcost"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "refresh") return;
        if (unit.costDiscount >= ability.params.costDiscountMax) return;
        unit.costDiscount += ability.params.costDiscountPerStack;
        addLog(state, `${playerLabel(unit)} 额4：永久 cost 消耗 -1，当前 ${unit.costDiscount} 层`);
      };

      /* 植物 · 法术汲取：法伤吸血 */
      ABILITY_EFFECTS["plant-lifesteal"] = (state, unit, ability, ctx) => {
        if (!ctx.isAttack || !ctx.isMagic) return;
        if (!(ctx.actualHpDamage > 0)) return;
        heal(state, unit, Math.round(ctx.actualHpDamage * ability.params.lifesteal), `${unit.char} 额1吸血`);
      };
      /* 植物 · 生机护盾：回复累计换护盾；持盾攻击削敌方 s.def */
      ABILITY_EFFECTS["plant-shield"] = (state, unit, ability, ctx) => {
        if (ctx.phase === "heal") {
          if (!(ctx.amount > 0)) return;
          unit.healProgress += ctx.amount;
          const triggers = Math.floor(unit.healProgress / ability.params.healPerShield);
          if (triggers > 0) {
            unit.healProgress -= triggers * ability.params.healPerShield;
            gainShield(state, unit, triggers * ability.params.shieldAmount, `${unit.char} 额2累计回复`);
          }
          return;
        }
        if (ctx.phase !== "afterHit" || !ctx.hadShield || !ctx.defender || ctx.defender.isSummon) return;
        const amount = Math.min(ability.params.sdefCutPerHit, ability.params.sdefCutMax - ctx.defender.sdefReduced);
        if (amount > 0) {
          ctx.defender.sdef = Math.max(0, ctx.defender.sdef - amount);
          ctx.defender.sdefReduced += amount;
          addLog(state, `${playerLabel(unit)} 额2：${playerLabel(ctx.defender)} s.def -${Math.round(amount * 100)} 个百分点`);
        }
      };
      /* 植物 · cost 继承：回合末保留部分 cost，下轮继承 */
      ABILITY_EFFECTS["plant-inherit"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "turnEnd" || !ctx.tasks) return;
        ctx.tasks.push({ priority: 2, source: "character", actorId: unit.id, resolve: () => {
          unit.retainedCost = Math.round(unit.cost * ability.params.costRetainRatio);
          if (unit.retainedCost > ability.params.spBonusThreshold) {
            unit.sp++;
            addLog(state, `${playerLabel(unit)} 额3：保留 ${unit.retainedCost} cost 大于 ${ability.params.spBonusThreshold}，sp 永久 +1`);
          } else addLog(state, `${playerLabel(unit)} 额3：下轮额外继承 ${unit.retainedCost} cost`);
        } });
      };
      /* 植物 · 拟态：攻击时生成拟态；回合末每只拟态回血 */
      ABILITY_EFFECTS["plant-mimic"] = (state, unit, ability, ctx) => {
        if (ctx.phase === "hit") {
          ctx.preMimicCount = unit.summons.length;
          if (unit.summons.length >= ability.params.maxSummons) return;
          const hp = ability.params.summonHp;
          const summon = { id: state.nextSummonId++, ownerId: unit.id, isSummon: true, name: "拟态", hp, mhp: hp, shield: 0, statuses: [] };
          unit.summons.push(summon);
          addLog(state, `${playerLabel(unit)} 生成拟态 #${summon.id}（HP${hp}；本次法伤加成按攻击前 ${ctx.preMimicCount} 只计算）`);
          return;
        }
        if (ctx.phase !== "turnEnd" || !ctx.tasks) return;
        unit.summons.slice().forEach(summon => ctx.tasks.push({
          priority: 2, source: "character", actorId: unit.id,
          resolve: () => heal(state, unit, ability.params.summonHealPerTurn, `拟态 #${summon.id} 回末`)
        }));
      };

      /* 重剑 · 回合初天赋：扣 MHP 换双攻 */
      ABILITY_EFFECTS["heavy-talent"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "activate") return;
        const halved = abilityParam(unit, 4, "hpCostRatioHalved", 0);
        const ratio = halved > 0 ? halved : ability.params.hpCostRatio;
        hpLoss(state, unit, Math.round(unit.mhp * ratio), `${unit.char} 天赋扣血`);
        if (state.phase === "gameOver") return;
        if (unit.alive !== false && unit.hp > 0) {
          const doubleAttack = ability.params.doubleAttack + abilityParam(unit, 2, "talentDoubleAttackBonus", 0);
          addStatus(state, unit, "heavyPower", doubleAttack);
          addLog(state, `${playerLabel(unit)} 天赋：双攻 +${doubleAttack} 至本轮结束`);
        }
      };
      /* 重剑 · 回初攻击：回合初白送一张攻击行动卡 */
      ABILITY_EFFECTS["heavy-startcard"] = (state, unit, ability, ctx) => {
        if (ctx.phase !== "turnStart") return;
        if (getStatus(unit, "disaster")) addLog(state, `${playerLabel(unit)} 额2：因应灾未获得攻击行动卡`);
        else if (unit.slots.length < unit.slotCap) { unit.slots.push("attack"); addLog(state, `${playerLabel(unit)} 额2：回合初获得攻击行动卡`); }
        else addLog(state, `${playerLabel(unit)} 额2：卡槽已满，未获得攻击行动卡`);
      };
      /* 重剑 · 击杀返还 */
      ABILITY_EFFECTS["heavy-kill"] = (state, unit, ability, ctx) => {
        unit.cost += ability.params.costOnKill;
        unit.troops += ability.params.troopsOnKill;
        addStatus(state, unit, "slaughter");
        addLog(state, `${playerLabel(unit)} 击杀${ctx.targetName}：cost +${ability.params.costOnKill}、兵力 +${ability.params.troopsOnKill}、伤害 +${Math.round(ability.params.damagePerKill * 100)}%`);
      };

      const STATUS_DEFS = Object.freeze({
        boost: { name: "伤害加成", type: "增益", category: "伤害加成", expiry: "造成攻击伤害后消耗 1 层", source: "通用状态", trigger: "每层伤害 +10%", params: { damagePerStack: .1 } },
        resist: { name: "受伤减免", type: "增益", category: "受伤减免", expiry: "受击后消耗 1 层", source: "通用状态", trigger: "每层提供 20% 受伤减免，连乘", params: { reductionPerStack: .8 } },
        defense: { name: "防御", type: "增益", category: "受伤减免", expiry: "回合末失效", source: "行动卡【防御】", trigger: "受到攻击伤害时触发", params: { reduction: .5 } },
        fragrance: { name: "异香", type: "减益", category: "行动后血量变动", expiry: "获得起经过两个整轮后重置", source: "今在", trigger: "持有者执行攻击行动后按层数扣除 HP", params: { hpPerStack: 1 } },
        yinshi: { name: "音时", fullName: "音无绝弦之时", type: "增益", category: "受伤减免", expiry: "攻击行动消耗 1 层；奏的天赋刷新时清除", source: "奏 额1", trigger: "每层受伤 -5%", params: { reductionPerStack: .05 } },
        zouyin: { name: "奏音", fullName: "奏响天籁之音", type: "增益", category: "双攻提升", expiry: "奏的天赋刷新时清除", source: "奏 额1", trigger: "每层双攻 +1" },
        heavyPower: { name: "重剑发力", type: "增益", category: "双攻提升", expiry: "本轮结束", source: "重剑 天赋", trigger: "每层双攻 +1", duration: 1 },
        slaughter: { name: "击杀增伤", type: "增益", category: "伤害加成", expiry: "永久", source: "重剑 额3", trigger: "每层伤害 +5%", params: { damagePerStack: .05 } },
        store: { name: "储珍", type: "增益", category: "延迟资源", expiry: "触发后消除", source: "卡牌【储珍】", trigger: "回末 cost≥4 时标记，下次换取行动卡阶段 cost +10", cardEffect: true, params: { armThreshold: 4, costGain: 10 } },
        sacrifice: { name: "献祭", type: "增益", category: "伤害加成", expiry: "永久", source: "卡牌【献祭】", trigger: "永久伤害加成", cardEffect: true, params: { damagePerStack: .15 } },
        pressure: { name: "施威", type: "减益", category: "双攻降低", expiry: "本回结束", source: "卡牌【施威】", trigger: "每层双攻 -1", duration: 1, cardEffect: true, params: { doubleAttackPerStack: -1 } },
        curse: { name: "咒术", type: "减益", category: "回复与护盾封锁", expiry: "两回", source: "卡牌【咒术】", trigger: "无法回复 HP 或获得护盾", duration: 2, cardEffect: true },
        oath: { name: "宣誓", type: "增益", category: "双防提升", expiry: "两回", source: "卡牌【宣誓】", trigger: "双防 +10 个百分点", duration: 2, cardEffect: true, params: { defenseBonusPerStack: .1 } },
        vulnerable: { name: "易伤", type: "减益", category: "受伤加成", expiry: "一回", source: "卡牌【宣誓】", trigger: "每层受伤 +15%", duration: 1, cardEffect: true, params: { damagePerStack: .15 } },
        aim: { name: "瞄准", type: "增益", category: "减免穿透", expiry: "一回", source: "卡牌【瞄准】", trigger: "攻击无视双方免伤、伤害衰减与受伤减免", duration: 1, cardEffect: true },
        poison: { name: "猛毒", type: "减益", category: "行动后血量变动", expiry: "三回", source: "卡牌【猛毒】", trigger: "每次行动后 HP -3", duration: 3, cardEffect: true, params: { hpLossPerTurn: 3 } },
        paralyze: { name: "麻痹", type: "减益", category: "回末兵力变动", expiry: "永久", source: "卡牌【麻痹】", trigger: "每轮回末兵力 -5×层数，至多 3 层", maxStacks: 3, cardEffect: true, params: { troopsLossPerStack: 5 } },
        tremor: { name: "震颤", type: "减益", category: "手牌封锁", expiry: "完成一次行动后", source: "卡牌【震颤】", trigger: "无法使用手牌；行动卡、解锁和结束回合可用", cardEffect: true },
        multi: { name: "多段", type: "增益", category: "倍率与追击", expiry: "本回结束", source: "卡牌【连续攻击】", trigger: "攻击倍率 50%，攻击行动获得 1 层连攻", duration: 1, cardEffect: true },
        flurry: { name: "连攻", type: "增益", category: "追加攻击", expiry: "本回结束", source: "卡牌【连续攻击】", trigger: "每层追加一次 10% 倍率攻击，追击不再追击", duration: 1, cardEffect: true },
        shatter: { name: "碎铠", type: "减益", category: "双防降低与受击反馈", expiry: "两回", source: "卡牌【碎铠】", trigger: "双防 -5 个百分点；每次受击 cost +1 并永久增伤 +5%", duration: 2, cardEffect: true, params: { defensePenaltyPerStack: .05, costOnHit: 1 } },
        shatterPower: { name: "碎铠·增伤", type: "增益", category: "伤害加成", expiry: "永久", source: "卡牌【碎铠】", trigger: "每层伤害 +5%", cardEffect: true, params: { damagePerStack: .05 } },
        parasite: { name: "寄生", type: "减益", category: "cost 消耗增加", expiry: "三回", source: "卡牌【寄生】", trigger: "每层需要判定 cost 的行为消耗 +1", duration: 3, maxStacks: 2, cardEffect: true, params: { costSurcharge: 1, costGain: 5 } },
        disaster: { name: "应灾", type: "减益", category: "行动卡获得封锁", expiry: "两回", source: "卡牌【应灾】", trigger: "无法获得行动卡；下轮回初 cost +10", duration: 2, cardEffect: true, params: { costNextTurn: 10 } },
        hintPower: { name: "暗示·伤害加成", type: "增益", category: "伤害加成", expiry: "本回结束", source: "卡牌【暗示】", trigger: "复制目标一半伤害加成", duration: 1, cardEffect: true },
        hintReduction: { name: "暗示·伤害减免", type: "增益", category: "伤害衰减", expiry: "本回结束", source: "卡牌【暗示】", trigger: "复制目标一半伤害减免", duration: 1, cardEffect: true }
      });

      const clone = value => JSON.parse(JSON.stringify(value));
      const isTeamState = state => Array.isArray(state?.units);
      const baseUnits = state => isTeamState(state) ? state.units : (state?.players || []);
      // 兵力池：2v2 固定 60（60÷1/2/3/4 = 60/30/20/15，均为 5 的倍数且整除无余数）；1v1 保持 30。
      const TROOP_POOL_TEAM = RULES.troopPoolTeam;
      const TROOP_POOL_SOLO = RULES.troopPoolSolo;
      const troopPoolOf = state => isTeamState(state) ? TROOP_POOL_TEAM : TROOP_POOL_SOLO;
      const getUnit = (state, id) => baseUnits(state).find(unit => unit.id === id) || null;
      const controllerIdOf = unit => unit ? (unit.ownerControllerId ?? unit.controllerId ?? unit.id) : null;
      const teamIdOf = unit => unit ? (unit.teamId ?? controllerIdOf(unit)) : null;
      const controllerOf = (state, unit) => {
        if (!unit) return null;
        if (!isTeamState(state)) return getUnit(state, controllerIdOf(unit));
        return state.controllers.find(controller => controller.id === controllerIdOf(unit)) || null;
      };
      const controllerUnits = (state, controllerId, aliveOnly = false) => baseUnits(state).filter(unit => controllerIdOf(unit) === controllerId && (!aliveOnly || (unit.alive !== false && unit.hp > 0)));
      // 牌库持有者：2v2 为玩家级共享牌库，1v1 为角色自身牌库。
      const deckHolder = (state, unit) => isTeamState(state) ? (controllerOf(state, unit) || unit) : unit;
      // 共享手牌上限：与该玩家当前存活角色中最高的行动卡槽上限同步（1v1 维持固定 5，不改动）。
      const handLimitOf = (state, controllerId) => {
        if (!isTeamState(state)) return 5;
        const members = controllerUnits(state, controllerId);
        const alive = members.filter(unit => unit.alive !== false && unit.hp > 0);
        const basis = alive.length ? alive : members;
        const limit = basis.reduce((max, unit) => Math.max(max, unit.slotCap || 0), 0);
        return limit || 5;
      };
      const livingUnits = state => baseUnits(state).filter(unit => unit.alive !== false && unit.hp > 0);
      const handOf = (state, unit) => isTeamState(state) ? (controllerOf(state, unit)?.hand || []) : (unit?.hand || []);
      const cardIdOf = card => typeof card === "string" ? card : card?.cardId;
      const cardSourceId = (card, fallback = null) => typeof card === "object" && card ? (card.sourceUnitId ?? fallback) : fallback;
      const playerLabel = unit => unit?.isSummon ? `拟态 #${unit.id}` : `玩家 ${Number(controllerIdOf(unit)) + 1} · ${unit?.char || "未知角色"}`;
      const controllerLabel = (state, controllerId) => {
        const names = controllerUnits(state, controllerId).map(unit => unit.char).join(" / ");
        return `玩家 ${controllerId + 1}${names ? `（${names}）` : ""}`;
      };
      const shuffled = array => {
        const result = array.slice();
        for (let i = result.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
      };
      const currentDecisionPlayer = state => {
        if (!["troopAllocation", "cardExchange"].includes(state.phase)) return null;
        const id = state.decision.order[state.decision.index];
        return id === undefined ? null : getUnit(state, id);
      };
      const currentTalentPlayer = state => {
        if (state.phase !== "talentChoice") return null;
        const id = state.talentChoice?.order[state.talentChoice.index];
        return id === undefined ? null : getUnit(state, id);
      };
      const currentActor = state => {
        if (state.phase !== "alternation") return null;
        const id = state.order[state.orderIndex];
        return id === undefined ? null : getUnit(state, id);
      };
      const currentResponsePlayer = state => {
        if (state.phase === "fraudResponse") return getUnit(state, state.fraud?.responderUnitId ?? state.fraud?.responderId);
        if (state.phase === "fraudDiscard") return getUnit(state, state.fraud?.ownerUnitId ?? state.fraud?.ownerId);
        if (state.phase === "handDiscard") return getUnit(state, state.handDiscard?.unitId);
        return null;
      };
      const activePlayer = state => currentActor(state) || currentDecisionPlayer(state) || currentTalentPlayer(state) || currentResponsePlayer(state);
      const SOURCE_RANK = { character: 0, field: 1, card: 2 };
      function runPriorityQueue(state, entries) {
        const completed = [];
        const actionRank = entry => {
          const unit = getUnit(state, entry.actorId);
          return unit ? { sd: unit.sd, seat: unit.id } : { sd: -Infinity, seat: Number.MAX_SAFE_INTEGER };
        };
        entries.map((entry, index) => ({ ...entry, index }))
          .sort((a, b) => {
            const priority = (b.priority || 2) - (a.priority || 2);
            if (priority) return priority;
            const source = SOURCE_RANK[a.source || "card"] - SOURCE_RANK[b.source || "card"];
            if (source) return source;
            const ar = actionRank(a), br = actionRank(b);
            return br.sd - ar.sd || ar.seat - br.seat || a.index - b.index;
          })
          .forEach(entry => {
            if (state.phase === "gameOver") return;
            completed.push(entry);
            entry.resolve();
          });
        return completed;
      }

      function validateConfig(config) {
        if (!config || !CHARACTERS[config.role] || !config.decks) return "请选择角色并配置卡组";
        if (Object.keys(config.decks).some(id => !CARD_DEFS[id])) return "卡组包含已删除或不存在的卡牌";
        let total = 0;
        for (const id of CARD_IDS) {
          const count = config.decks[id];
          if (!Number.isInteger(count) || count < 0 || count > 99) return "卡组数量必须是 0–99 的整数";
          total += count;
        }
        if (total > RULES.deckMaxCards) return "每套卡组总张数最多 20 张";
        return null;
      }
      function validateTeamConfig(config) {
        if (!config || !Array.isArray(config.roles) || !Array.isArray(config.decks) || config.roles.length !== 2 || !config.decks.length) return "请为每名玩家选择两名角色并配置一套共享卡组";
        if (new Set(config.roles).size !== 2) return "同一玩家的两名角色必须不同";
        const merged = {};
        CARD_IDS.forEach(id => { merged[id] = config.decks.reduce((sum, entry) => sum + (Number(entry[id]) || 0), 0); });
        if (Object.keys(merged).some(id => !CARD_DEFS[id])) return "卡组包含已删除或不存在的卡牌";
        const total = CARD_IDS.reduce((sum, id) => sum + merged[id], 0);
        if (total > RULES.deckMaxCards) return "每名玩家的共享卡组总张数最多 20 张";
        return null;
      }
      function makeUnit(id, ownerControllerId, char, deckCounts) {
        const c = CHARACTERS[char];
        let serial = 0;
        const deck = CARD_IDS.flatMap(cardId => Array.from({ length: deckCounts[cardId] }, () => ({
          instanceId: `unit-${id}-card-${serial++}`, cardId, sourceUnitId: id
        })));
        return {
          id, char, ownerControllerId, teamId: ownerControllerId, alive: true,
          mhp: c.mhp, hp: c.mhp, atk: c.atk, sp: c.sp, def: c.def, sdef: c.sdef, sd: c.sd,
          cost: RULES.baseCost, baseCost: RULES.baseCost, troops: RULES.initialTroops, shield: 0, deck: shuffled(deck), grave: [],
          slots: [], slotCap: RULES.slotCapBase, statuses: [], unlocked: [false, false, false, false], summons: [],
          endedTurnThisRound: false, troopParticipated: null, specialDrawUsed: false, exhaustedRound: 0,
          attackCount: 0, yinshiCounter: 0, costDiscount: 0, healProgress: 0, retainedCost: 0, sdefReduced: 0,
          pendingDisasterCost: 0
        };
      }
      function createGame(configs) {
        const teamMode = Array.isArray(configs[0]?.roles);
        if (!teamMode) {
          const players = configs.map((config, id) => {
            const player = makeUnit(id, id, config.role, config.decks);
            player.hand = [];
            player.deck = player.deck.map(card => card.cardId);
            return player;
          });
          const state = {
            round: 1, phase: "setup", players,
            order: [], orderIndex: 0, decision: { order: [], index: 0, pool: TROOP_POOL_SOLO, participants: [] }, talentChoice: null,
            fraud: null, pendingAction: null, logs: [], winner: null, loser: null, endReason: "hp", nextSummonId: 1
          };
          players.forEach(player => drawCards(state, player, 3, "起手"));
          startRound(state);
          return state;
        }
        const units = configs.flatMap((config, controllerId) => config.roles.map((role, slot) => makeUnit(controllerId * 2 + slot, controllerId, role, {})));
        const state = {
          mode: "local2v2", round: 1, phase: "setup",
          controllers: configs.map((config, id) => {
            // 2v2：两名角色共用同一副牌库，牌面归属到玩家级，不区分角色。
            const sharedCounts = {};
            let serial = 0;
            (config.decks || []).forEach(entry => CARD_IDS.forEach(cardId => { sharedCounts[cardId] = (sharedCounts[cardId] || 0) + (Number(entry[cardId]) || 0); }));
            const sharedDeck = CARD_IDS.flatMap(cardId => Array.from({ length: sharedCounts[cardId] || 0 }, () => ({ instanceId: `team-${id}-card-${serial++}`, cardId, sourceUnitId: null })));
            return { id, teamId: id, unitIds: [id * 2, id * 2 + 1], hand: [], handLimit: 5, deck: shuffled(sharedDeck), exhaustedRound: 0 };
          }),
          units,
          order: [], orderIndex: 0, decision: { order: [], index: 0, pool: TROOP_POOL_TEAM, participants: [] }, talentChoice: null,
          fraud: null, pendingAction: null, handDiscard: null, logs: [], winner: null, loser: null, endReason: "hp", nextSummonId: 1
        };
        configs.forEach((config, controllerId) => addLog(state, `对局开始：玩家 ${controllerId + 1} 选择 ${config.roles.join(" / ")}，共享卡组、共享手牌`));
        // 2v2 起手：每名玩家共享手牌共 5 张（两名角色各 3、2 张），与共享手牌上限 5 对齐，开局不再超限。
        state.controllers.forEach(controller => {
          const members = controller.unitIds.map(id => getUnit(state, id)).filter(Boolean);
          members.forEach((unit, index) => drawCards(state, unit, index === 0 ? 3 : 2, "起手"));
        });
        startRound(state);
        return state;
      }
      function addLog(state, text) { state.logs.push({ seq: state.logs.length + 1, round: state.round, text }); }
      function speedOrder(state) { return livingUnits(state).map(unit => unit.id).sort((a, b) => getUnit(state, b).sd - getUnit(state, a).sd || a - b); }
      function getStatus(unit, kind) { return (unit.statuses || []).find(s => s.kind === kind); }
      function refreshStatus(status) {
        const n = status.stacks;
        const descriptions = {
          boost: `伤害 +${Math.round(n * statusParam("boost", "damagePerStack") * 100)}%`,
          resist: `受伤减免 ${Math.round((1 - Math.pow(statusParam("resist", "reductionPerStack"), n)) * 100)}%`,
          defense: `下次受伤 -${Math.round(statusParam("defense", "reduction") * 100)}%`,
          fragrance: `攻击行动后 HP -${n * statusParam("fragrance", "hpPerStack", 1)}；持盾且今在额1已解锁时额外 -${n}${status.extraRounds ? `；重置额外推迟 ${status.extraRounds} 回` : ""}`,
          yinshi: `每层受伤 -${Math.round(statusParam("yinshi", "reductionPerStack") * 100)}%，当前 ${n} 层`,
          zouyin: `双攻 +${n}`, heavyPower: `双攻 +${n}，本轮结束清除`,
          slaughter: `伤害 +${Math.round(n * statusParam("slaughter", "damagePerStack") * 100)}%`,
          store: status.armed ? `已满足回末条件；下次换取行动卡阶段 cost +${statusParam("store", "costGain")}` : `等待回末 cost≥${statusParam("store", "armThreshold")}`,
          sacrifice: `伤害 +${Math.round((status.value || n * statusParam("sacrifice", "damagePerStack")) * 100)}%`,
          pressure: `双攻 ${n * statusParam("pressure", "doubleAttackPerStack")}`, curse: "无法回复 HP 或获得护盾",
          oath: `双防 +${Math.round(n * statusParam("oath", "defenseBonusPerStack") * 100)} 个百分点`,
          vulnerable: `受伤 +${Math.round(n * statusParam("vulnerable", "damagePerStack") * 100)}%`, aim: "攻击无视双方免伤、伤害衰减与受伤减免",
          poison: `每次行动后 HP -${statusParam("poison", "hpLossPerTurn")}`,
          paralyze: `回末兵力 -${n * statusParam("paralyze", "troopsLossPerStack")}`, tremor: "无法使用手牌；完成一次行动后消除",
          multi: "攻击倍率 50%；每次攻击行动获得 1 层连攻", flurry: `追加 ${n} 次 10% 倍率攻击`,
          shatter: `双防 -${Math.round(statusParam("shatter", "defensePenaltyPerStack") * 100)} 个百分点；受击 cost +${statusParam("shatter", "costOnHit")}、永久伤害 +${Math.round(statusParam("shatterPower", "damagePerStack") * 100)}%`,
          shatterPower: `伤害 +${Math.round(n * statusParam("shatterPower", "damagePerStack") * 100)}%`,
          parasite: `cost 消耗 +${n * statusParam("parasite", "costSurcharge")}`, disaster: "无法获得行动卡",
          hintPower: `伤害 +${Math.round((status.value || 0) * 100)}%`, hintReduction: `伤害衰减 ${Math.round((status.value || 0) * 100)}%`
        };
        if (descriptions[status.kind] !== undefined) status.desc = descriptions[status.kind];
        if (status.remainingRounds !== null && status.remainingRounds !== undefined) status.desc += `；剩余 ${status.remainingRounds} 回`;
        return status;
      }
      function normalizeUnit(unit) {
        if (!Array.isArray(unit.statuses)) unit.statuses = [];
        if (unit.alive === undefined) unit.alive = unit.hp > 0;
        unit.statuses.forEach(status => {
          if (!Number.isInteger(status.stacks)) status.stacks = Number.isInteger(status.layers) ? status.layers : 1;
          Object.assign(status, STATUS_DEFS[status.kind] || {});
          delete status.layers;
          refreshStatus(status);
        });
      }
      function normalizeStatuses(unit) {
        normalizeUnit(unit);
        if (!Array.isArray(unit.summons)) unit.summons = [];
        unit.summons.forEach(normalizeUnit);
      }
      function allUnits(state) { return livingUnits(state).flatMap(unit => [unit, ...(unit.summons || []).filter(summon => summon.hp > 0)]); }
      function sideUnits(state, reference) {
        const unit = typeof reference === "number" ? getUnit(state, reference) : reference;
        const teamId = teamIdOf(unit);
        return allUnits(state).filter(candidate => teamIdOf(candidate.isSummon ? unitOwner(state, candidate) : candidate) === teamId);
      }
      function enemyUnits(state, reference) {
        const unit = typeof reference === "number" ? getUnit(state, reference) : reference;
        const teamId = teamIdOf(unit);
        return allUnits(state).filter(candidate => teamIdOf(candidate.isSummon ? unitOwner(state, candidate) : candidate) !== teamId);
      }
      function unitOwner(state, unit) { return unit?.isSummon ? getUnit(state, unit.ownerId) : unit; }
      function unitId(unit) { return unit.isSummon ? `mimic:${unit.id}` : `player:${unit.id}`; }
      function resolveUnit(state, id) {
        if (id === "character") return livingUnits(state)[0] || null;
        return allUnits(state).find(unit => unitId(unit) === id) || null;
      }
      function legalTargets(state, actor, scope) {
        if (!actor || actor.alive === false || actor.hp <= 0) return [];
        if (scope === "self") return [actor];
        if (scope === "ally") return sideUnits(state, actor);
        if (scope === "allyOther") return sideUnits(state, actor).filter(unit => unit !== actor);
        if (scope === "enemy") return enemyUnits(state, actor);
        if (scope === "enemyAll") return enemyUnits(state, actor);
        if (scope === "any") return allUnits(state);
        if (scope === "all") return allUnits(state);
        return [];
      }
      function resolveCardTarget(state, actor, scope, id) {
        const legal = legalTargets(state, actor, scope);
        if (!legal.length) return null;
        return legal.find(unit => unitId(unit) === id) || (id === undefined || id === null || id === "" || id === "character" ? legal[0] : null);
      }
      function addStatus(state, target, kind, amount = 1, extra = {}) {
        let status = getStatus(target, kind);
        const def = STATUS_DEFS[kind];
        if (kind === "defense" && status) return false;
        if (!status) {
          status = { kind, stacks: 0, acquiredRound: state.round, ...def };
          if (def?.duration) status.remainingRounds = def.duration;
          target.statuses.push(status);
        }
        const before = status.stacks;
        status.stacks = kind === "defense" ? 1 : Math.min(def?.maxStacks || Infinity, status.stacks + amount);
        if (def?.duration) status.remainingRounds = Math.max(status.remainingRounds || 0, def.duration);
        Object.assign(status, extra);
        refreshStatus(status);
        if (kind !== "fragrance" && def?.type === "减益") {
          const owner = unitOwner(state, target);
          const jin = findEnemyWithAbility(state, owner, "jin-debuff-spread");
          if (jin) {
            const gained = status.stacks - before;
            if (gained > 0) {
              /* 触发点 onDebuff：敌方获得 debuff 时的扩散类效果 */
              runAbilities(state, jin, TRIGGERS.ON_DEBUFF, { target, gained });
            }
          }
        }
        return true;
      }
      function removeStatus(target, kind, amount) {
        const index = (target.statuses || []).findIndex(s => s.kind === kind);
        if (index < 0) return;
        if (amount === undefined || target.statuses[index].stacks <= amount) target.statuses.splice(index, 1);
        else { target.statuses[index].stacks -= amount; refreshStatus(target.statuses[index]); }
      }
      function clearStatuses(unit) { unit.statuses = []; }
      function costFor(p, base) {
        const surcharge = (getStatus(p, "parasite")?.stacks || 0) * statusParam("parasite", "costSurcharge");
        const discount = abilityParam(p, 4, "costDiscountPerStack", 0) > 0 ? p.costDiscount : 0;
        return Math.max(0, base + surcharge - discount);
      }
      function buyActionCost(p, actionId) {
        const discount = actionId === "attack" ? abilityParam(p, 1, "actionCostDiscount", 0) : 0;
        return costFor(p, RULES.actionCost - discount);
      }
      function attackTroopCost(p) {
        const jinDiscount = abilityParam(p, 4, "attackTroopDiscount", 0);
        const zouDiscount = getStatus(p, "yinshi") ? abilityParam(p, 2, "attackTroopDiscount", 0) : 0;
        return Math.max(0, RULES.attackTroopCost - jinDiscount - zouDiscount);
      }
      function recycleDeck(state, unit) {
        const controller = controllerOf(state, unit);
        const hand = handOf(state, unit);
        if (isTeamState(state)) {
          // 2v2：牌库为玩家级共享牌库，回收时合并本方两名角色的墓地与共享手牌中的全部卡。
          const holder = deckHolder(state, unit);
          const members = controllerUnits(state, controllerIdOf(unit));
          const graveCards = members.flatMap(member => member.grave || []);
          const recyclable = [...graveCards, ...hand];
          if (!recyclable.length) {
            if (holder.exhaustedRound !== state.round) addLog(state, `${playerLabel(unit)} 共享牌库枯竭：本回合抽卡效果失效，不重复洗牌`);
            holder.exhaustedRound = state.round;
            return false;
          }
          const graveCount = graveCards.length;
          members.forEach(member => { member.grave = []; });
          controller.hand = [];
          holder.deck = shuffled(recyclable);
          holder.exhaustedRound = 0;
          addLog(state, `${playerLabel(unit)} 共享牌库为空：合并本方两名角色墓地（${graveCount} 张）与共享手牌 ${hand.length} 张，洗回共享牌库`);
          return true;
        }
        const handCards = hand.filter(card => cardSourceId(card, unit.id) === unit.id);
        const recyclable = [...unit.grave, ...handCards];
        if (!recyclable.length) {
          if (unit.exhaustedRound !== state.round) addLog(state, `${playerLabel(unit)} 牌库枯竭：本回合抽卡效果失效，不重复洗牌`);
          unit.exhaustedRound = state.round;
          return false;
        }
        const graveCount = unit.grave.length;
        unit.grave = [];
        const remainingHand = hand.filter(card => cardSourceId(card, unit.id) !== unit.id);
        unit.hand = remainingHand;
        unit.deck = shuffled(recyclable);
        unit.exhaustedRound = 0;
        addLog(state, `${playerLabel(unit)} 牌库为空：清空本角色墓地（${graveCount} 张），并洗回共享手牌中来源为本角色的 ${handCards.length} 张卡`);
        return true;
      }
      function drawCards(state, unit, count, reason = "") {
        if (!unit || unit.alive === false || unit.hp <= 0) return 0;
        const controller = controllerOf(state, unit);
        const holder = deckHolder(state, unit);
        if (holder.exhaustedRound === state.round) return 0;
        let drawn = 0;
        for (let i = 0; i < count; i++) {
          if (holder.deck.length === 0 && !recycleDeck(state, unit)) break;
          if (holder.deck.length === 0) break;
          const card = holder.deck.pop();
          if (isTeamState(state)) controller.hand.push(card);
          else unit.hand.push(card);
          drawn++;
        }
        if (count > 0) addLog(state, `${playerLabel(unit)} 抽了 ${drawn} 张卡进入玩家 ${controllerIdOf(unit) + 1} 共享手牌${reason ? `（${reason}）` : ""}`);
        return drawn;
      }
      function drawForController(state, controllerId, reason = "") {
        return controllerUnits(state, controllerId, true).reduce((sum, unit) => sum + drawCards(state, unit, 1, reason), 0);
      }
      function takeHandCard(state, actor, index) {
        const controller = controllerOf(state, actor), hand = handOf(state, actor);
        const card = hand[index];
        if (card === undefined) return null;
        const remaining = hand.filter((_, cardIndex) => cardIndex !== index);
        if (isTeamState(state)) controller.hand = remaining;
        else actor.hand = remaining;
        const source = getUnit(state, cardSourceId(card, actor.id)) || actor;
        source.grave.push(card);
        return { card, cardId: cardIdOf(card), source };
      }
      function grantKill(state, killer, targetName) {
        if (!killer || killer.alive === false) return;
        /* 触发点 onKill：击杀返还等 */
        runAbilities(state, killer, TRIGGERS.ON_KILL, { targetName });
      }
      function checkDefeat(state, unit, killer = null) {
        if (unit.hp > 0) return false;
        if (state.phase === "gameOver" || unit.alive === false) return true;
        unit.alive = false; unit.endedTurnThisRound = true;
        unit.lastQueueIndex = state.order.indexOf(unit.id);
        state.order = state.order.filter(id => id !== unit.id);
        if (killer && teamIdOf(killer) !== teamIdOf(unit)) grantKill(state, killer, playerLabel(unit));
        addLog(state, `${playerLabel(unit)} HP ≤ 0，永久移出行动队列`);
        const loser = controllerIdOf(unit);
        if (controllerUnits(state, loser, true).length) return true;
        const winnerUnit = livingUnits(state).find(candidate => controllerIdOf(candidate) !== loser);
        state.phase = "gameOver"; state.loser = loser; state.winner = winnerUnit ? controllerIdOf(winnerUnit) : null; state.endReason = "hp";
        addLog(state, `${controllerLabel(state, loser)} 两名角色均已阵亡，玩家 ${state.winner + 1} 获胜`);
        return true;
      }
      function checkSummonDefeat(state, summon, killer = null) {
        if (summon.hp > 0) return false;
        const owner = getUnit(state, summon.ownerId);
        if (!owner) return false;
        const index = owner.summons.findIndex(item => item.id === summon.id);
        if (index >= 0) owner.summons.splice(index, 1);
        addLog(state, `${playerLabel(owner)} 的拟态 #${summon.id} HP ≤ 0，被消灭`);
        if (killer && teamIdOf(killer) !== teamIdOf(owner)) grantKill(state, killer, `拟态 #${summon.id}`);
        return true;
      }
      function hpLoss(state, target, amount, source, killer = null) {
        if (state.phase === "gameOver" || !target || target.hp <= 0 || target.alive === false) return;
        target.hp -= amount;
        addLog(state, `${source}：${playerLabel(target)} HP -${amount}（血量变动，不经护盾或增减伤）`);
        if (target.isSummon) checkSummonDefeat(state, target, killer); else checkDefeat(state, target, killer);
      }
      function heal(state, p, amount, source) {
        if (state.phase === "gameOver" || !p || p.hp <= 0 || p.alive === false) return 0;
        if (getStatus(p, "curse")) { addLog(state, `${source}：${playerLabel(p)} 因咒术无法回复 HP`); return 0; }
        const actual = Math.max(0, Math.min(amount, p.mhp - p.hp));
        p.hp += actual;
        addLog(state, `${source}：${playerLabel(p)} HP +${actual}`);
        /* 触发点 onHeal：回复后的护盾等效果 */
        runAbilities(state, p, TRIGGERS.ON_HEAL, { phase: "heal", amount: actual });
        return actual;
      }
      function gainShield(state, target, amount, source) {
        if (state.phase === "gameOver" || !target || target.hp <= 0 || target.alive === false || amount <= 0) return 0;
        if (getStatus(target, "curse")) { addLog(state, `${source}：${target.isSummon ? "拟态" : playerLabel(target)} 因咒术无法获得护盾`); return 0; }
        target.shield = (target.shield || 0) + amount;
        addLog(state, `${source}：${target.isSummon ? `拟态 #${target.id}` : playerLabel(target)} 护盾 +${amount}，当前 ${target.shield}`);
        return amount;
      }
      function resolveTarget(state, attacker, target) {
        const enemies = enemyUnits(state, attacker);
        if (target === "character" || target === undefined || target === null || target === "") return enemies.find(unit => !unit.isSummon) || null;
        return enemies.find(unit => unitId(unit) === target) || null;
      }
      function damageBonus(unit, magic = false, preMimicCount = 0) {
        return (getStatus(unit, "boost")?.stacks || 0) * statusParam("boost", "damagePerStack") +
          (getStatus(unit, "sacrifice")?.value || (getStatus(unit, "sacrifice")?.stacks || 0) * statusParam("sacrifice", "damagePerStack")) +
          (getStatus(unit, "slaughter")?.stacks || 0) * statusParam("slaughter", "damagePerStack") +
          (getStatus(unit, "shatterPower")?.stacks || 0) * statusParam("shatterPower", "damagePerStack") +
          (getStatus(unit, "hintPower")?.value || 0) +
          (magic ? abilityParam(unit, 1, "magicBonus", 0) : 0) +
          (magic ? preMimicCount * abilityParam(unit, 4, "magicBonusPerSummon", 0) : 0);
      }
      function damageOutReduction(unit) { return Math.max(0, 1 - (getStatus(unit, "hintReduction")?.value || 0)); }
      function damageTakenReduction(unit) {
        const resist = getStatus(unit, "resist")?.stacks || 0;
        const defense = !!getStatus(unit, "defense");
        const yinshi = getStatus(unit, "yinshi")?.stacks || 0;
        return Math.pow(statusParam("resist", "reductionPerStack"), resist) *
          (defense ? statusParam("defense", "reduction") : 1) *
          Math.max(0, 1 - yinshi * statusParam("yinshi", "reductionPerStack"));
      }
      function applyDamage(state, attacker, defender, rawDamage, options = {}) {
        if (state.phase === "gameOver") return { killed: false, damage: 0, hpDamage: 0 };
        const aiming = options.attack && !!getStatus(attacker, "aim");
        const ignoreReduction = aiming || !!options.ignoreReduction;
        let reduction = ignoreReduction ? 1 : damageTakenReduction(defender);
        let ignored = 0;
        const pierceCap = options.attack ? abilityParam(attacker, 1, "ignoreReductionCap", 0) : 0;
        if (pierceCap > 0) {
          ignored = Math.min(pierceCap, 1 - reduction);
          reduction += ignored;
        }
        const outReduction = aiming ? 1 : damageOutReduction(attacker);
        const vulnerable = 1 + (getStatus(defender, "vulnerable")?.stacks || 0) * statusParam("vulnerable", "damagePerStack");
        const bonus = damageBonus(attacker, !!options.magic, options.preMimicCount || 0);
        const damage = Math.max(0, Math.round(rawDamage * (1 + bonus) * reduction * outReduction * vulnerable));
        const absorbed = Math.min(defender.shield || 0, damage);
        defender.shield = (defender.shield || 0) - absorbed;
        const hpDamage = damage - absorbed;
        const oldHp = defender.hp;
        defender.hp -= hpDamage;
        const actualHpDamage = Math.max(0, Math.min(oldHp, hpDamage));
        addLog(state, `${playerLabel(attacker)} 对 ${defender.isSummon ? `拟态 #${defender.id}` : playerLabel(defender)} 造成 ${damage} 点${options.trueDamage ? "真实" : options.magic ? "法术" : options.attack ? "物理" : "特殊"}伤害；护盾抵扣 ${absorbed}，HP -${hpDamage}（伤害加成 ${Math.round(bonus * 100)}%，易伤 ${Math.round((vulnerable - 1) * 100)}%，无视减免 ${Math.round(ignored * 100)} 个百分点${ignoreReduction ? "，忽略受伤减免" : ""}）`);
        if (options.attack) {
          if (getStatus(attacker, "boost")) removeStatus(attacker, "boost", 1);
          if (getStatus(defender, "resist")) removeStatus(defender, "resist", 1);
          if (getStatus(defender, "defense")) removeStatus(defender, "defense");
        }
        if (getStatus(defender, "shatter")) {
          const owner = unitOwner(state, defender);
          owner.cost += statusParam("shatter", "costOnHit");
          addStatus(state, owner, "shatterPower");
          addLog(state, `${playerLabel(owner)} 碎铠受击：cost +1，永久伤害 +5%`);
        }
        /* 触发点 onDamageDealt：造成伤害后的吸血等效果 */
        runAbilities(state, attacker, TRIGGERS.ON_DAMAGE_DEALT, {
          isAttack: !!options.attack, isMagic: !!options.magic, actualHpDamage
        });
        const killed = defender.isSummon ? checkSummonDefeat(state, defender, attacker) : checkDefeat(state, defender, attacker);
        return { killed, damage, hpDamage };
      }
      function dealAttackDamage(state, attacker, defender, options = {}) {
        if (state.phase === "gameOver") return false;
        const magic = !!abilityParam(attacker, 0, "magicAttack", false);
        const doubleAttack = (getStatus(attacker, "heavyPower")?.stacks || 0) + (getStatus(attacker, "zouyin")?.stacks || 0) +
          (getStatus(attacker, "pressure")?.stacks || 0) * statusParam("pressure", "doubleAttackPerStack");
        const attackValue = (magic ? attacker.sp : attacker.atk) + doubleAttack;
        const oath = getStatus(defender, "oath")?.stacks || 0;
        const shatter = getStatus(defender, "shatter")?.stacks || 0;
        const defenseValue = defender.isSummon ? 0 : Math.max(0, (magic ? defender.sdef : defender.def) +
          oath * statusParam("oath", "defenseBonusPerStack") - shatter * statusParam("shatter", "defensePenaltyPerStack"));
        const rate = options.damageRate === undefined ? 1 : options.damageRate;
        const base = attackValue * 10 * (1 - defenseValue) / 2 * rate;
        addLog(state, `${playerLabel(attacker)} 本次攻击倍率 ${Math.round(rate * 100)}%`);
        return !applyDamage(state, attacker, defender, base, { ...options, attack: true, magic }).killed;
      }
      function triggerFragranceAfterAction(state, actor) {
        const status = getStatus(actor, "fragrance");
        if (!status || state.phase === "gameOver" || actor.alive === false) return;
        const jin = getUnit(state, status.sourceUnitId) || findEnemyWithAbility(state, actor, "jin-fragrance");
        /* 触发点 onStatus · tick：异香扣血（持盾加成由能力实现累加到 ctx.extraHp） */
        const ctx = { kind: "fragrance", phase: "tick", target: actor, stacks: status.stacks, source: jin, extraHp: 0 };
        runAbilities(state, jin, TRIGGERS.ON_STATUS, ctx);
        const hpPerStack = statusParam("fragrance", "hpPerStack", 1);
        hpLoss(state, actor, status.stacks * hpPerStack + ctx.extraHp, `异香 ${status.stacks} 层${ctx.extraHp ? "（持盾加成）" : ""}`, jin || null);
      }
      function afterUnitAction(state, actor) {
        if (!actor || actor.alive === false || actor.hp <= 0 || state.phase === "gameOver") return;
        runPriorityQueue(state, [
          ...(getStatus(actor, "poison") ? [{ priority: 2, source: "card", actorId: actor.id, resolve: () => hpLoss(state, actor, statusParam("poison", "hpLossPerTurn"), "猛毒") }] : []),
          ...(getStatus(actor, "tremor") ? [{ priority: 2, source: "card", actorId: actor.id, resolve: () => { removeStatus(actor, "tremor"); addLog(state, `${playerLabel(actor)} 完成行动，震颤消除`); } }] : [])
        ]);
      }
      function grantActionCard(state, player, source) {
        if (getStatus(player, "disaster")) { addLog(state, `${playerLabel(player)} 因应灾无法获得行动卡（${source}）`); return false; }
        player.slots.push("attack");
        addLog(state, `${playerLabel(player)} 获得攻击行动卡（${source}，不占卡槽上限）`);
        return true;
      }
      function performAttackAction(state, attacker, defender, basicAction, options = {}) {
        if (!attacker || !defender || attacker.alive === false || attacker.hp <= 0 || defender.hp <= 0) return false;
        /* 触发点 onAttack · pre：攻击行动开始（消耗型能力：音时→奏音、攻击补给计数） */
        const ctx = { defender, basicAction, consumedYinshi: 0, preMimicCount: 0, deferredLogs: [] };
        ctx.phase = "pre";
        runAbilities(state, attacker, TRIGGERS.ON_ATTACK, ctx);
        if (getStatus(attacker, "multi")) addStatus(state, attacker, "flurry");
        const baseRate = options.baseRate === undefined ? 1 : options.baseRate;
        const jinRate = abilityParam(attacker, 3, "rate", 1);
        const multiRate = getStatus(attacker, "multi") ? .5 : 1;
        const baseHits = abilityParam(attacker, 3, "hits", 1);
        const followups = getStatus(attacker, "flurry")?.stacks || 0;
        const hits = [
          ...Array.from({ length: baseHits }, () => baseRate * jinRate * multiRate),
          ...Array.from({ length: followups }, () => baseRate * .1)
        ];
        for (const rate of hits) {
          /* 触发点 onAttack · hit：每一击开始（异香附加、拟态生成） */
          ctx.phase = "hit";
          ctx.preMimicCount = 0;
          runAbilities(state, attacker, TRIGGERS.ON_ATTACK, ctx);
          const preMimicCount = ctx.preMimicCount;
          const hadShield = attacker.shield > 0;
          const alive = dealAttackDamage(state, attacker, defender, { damageRate: rate, preMimicCount });
          /* 触发点 onAttack · afterHit：每一击结束（s.def 削减等） */
          ctx.phase = "afterHit";
          ctx.hadShield = hadShield;
          runAbilities(state, attacker, TRIGGERS.ON_ATTACK, ctx);
          if (!alive || state.phase === "gameOver") break;
        }
        /* 触发点 onAttack · post：攻击行动结束（七攻刷新等） */
        if (state.phase !== "gameOver") {
          ctx.phase = "post";
          runAbilities(state, attacker, TRIGGERS.ON_ATTACK, ctx);
        }
        triggerFragranceAfterAction(state, attacker);
      }
      function triggerCardUse(state, p, publicCardName) { addLog(state, `${playerLabel(p)} 使用${publicCardName}`); }
      function startRound(state) {
        state.phase = "roundStart"; state.talentChoice = null; state.fraud = null; state.pendingAction = null; state.handDiscard = null;
        baseUnits(state).forEach(unit => {
          unit.endedTurnThisRound = unit.alive === false || unit.hp <= 0;
          unit.troopParticipated = null; unit.specialDrawUsed = false; unit.exhaustedRound = 0;
        });
        if (isTeamState(state)) state.controllers.forEach(controller => { controller.exhaustedRound = 0; });
        addLog(state, `第 ${state.round} 大回合开始`);
        if (state.round === 1) addLog(state, "第 1 大回合保留初始 20 cost 与每名玩家 5 张起手（两名角色各 3、2 张），跳过默认回合初抽卡；角色回合初天赋正常结算");
        else {
          livingUnits(state).forEach(unit => {
            const inherited = abilityParam(unit, 3, "costRetainRatio", 0) > 0 ? unit.retainedCost : 0;
            const disaster = unit.pendingDisasterCost || 0;
            unit.cost = unit.baseCost + inherited + disaster;
            unit.retainedCost = 0; unit.pendingDisasterCost = 0;
            addLog(state, `${playerLabel(unit)} cost 重置为 ${unit.baseCost}${inherited ? ` + 继承 ${inherited}` : ""}${disaster ? ` + 应灾 ${disaster}` : ""}，当前 ${unit.cost}`);
          });
          const controllerIds = isTeamState(state) ? state.controllers.map(controller => controller.id) : [...new Set(livingUnits(state).map(controllerIdOf))];
          controllerIds.forEach(controllerId => drawForController(state, controllerId, "大回合初·每存活角色各抽 1 张"));
        }
        livingUnits(state).forEach(unit => {
          /* 触发点 onTurnStart · turnStart：回合初白送行动卡等 */
          runAbilities(state, unit, TRIGGERS.ON_TURN_START, { phase: "turnStart" });
        });
        const order = speedOrder(state).filter(id => abilityParam(getUnit(state, id), 0, "roundStartTalent", false));
        if (order.length) { state.phase = "talentChoice"; state.talentChoice = { order, index: 0 }; addLog(state, "重剑按行动顺序选择是否触发回合初天赋"); }
        else decisionPhase(state);
      }
      function chooseRoundStartTalent(state, actor, activate) {
        if (state.phase !== "talentChoice" || currentTalentPlayer(state) !== actor || !abilityParam(actor, 0, "roundStartTalent", false)) return false;
        if (activate) {
          /* 触发点 onTalent · activate：扣血换双攻 */
          runAbilities(state, actor, TRIGGERS.ON_TALENT, { phase: "activate" });
          if (state.phase === "gameOver") return true;
        } else addLog(state, `${playerLabel(actor)} 本轮不触发天赋`);
        state.talentChoice.index++;
        while (state.talentChoice.index < state.talentChoice.order.length) {
          const next = getUnit(state, state.talentChoice.order[state.talentChoice.index]);
          if (next && next.alive !== false && next.hp > 0) break;
          state.talentChoice.index++;
        }
        if (state.talentChoice.index >= state.talentChoice.order.length) { state.talentChoice = null; decisionPhase(state); }
        return true;
      }
      function decisionPhase(state) {
        state.phase = "troopAllocation"; state.decision = { order: speedOrder(state), index: 0, pool: troopPoolOf(state), participants: [] };
        addLog(state, "进入公共决策：四名存活角色分别进行兵力分配");
      }
      function cardExchange(state) {
        state.phase = "cardExchange"; state.decision.order = speedOrder(state); state.decision.index = 0;
        livingUnits(state).forEach(unit => {
          unit.specialDrawUsed = false;
          const store = getStatus(unit, "store");
          if (store?.armed) { unit.cost += statusParam("store", "costGain"); removeStatus(unit, "store"); addLog(state, `${playerLabel(unit)} 储珍触发：cost +${statusParam("store", "costGain")}，标记消除`); }
        });
        addLog(state, "进入公共决策：四名存活角色分别更换行动卡");
      }
      function startAlternation(state) {
        state.phase = "alternation"; state.order = speedOrder(state); state.orderIndex = 0;
        livingUnits(state).forEach(unit => { unit.endedTurnThisRound = false; });
        addLog(state, `进入行动交替阶段：${state.order.map(id => playerLabel(getUnit(state, id))).join(" → ")}`);
        forceEndCheck(state, currentActor(state));
      }
      function canUseHand(state, unit, cardId) {
        const def = CARD_DEFS[cardId];
        if (!def || !unit || unit.alive === false || unit.hp <= 0 || getStatus(unit, "tremor") || unit.cost < costFor(unit, def.cost)) return false;
        if (cardId === "fraud" && unit.troops < RULES.fraudTroopCost) return false;
        if (["self", "enemyAll", "all"].includes(def.targetScope)) return true;
        return legalTargets(state, unit, def.targetScope).length > 0;
      }
      function canAct(state, unit) {
        if (!unit || unit.alive === false || unit.hp <= 0) return false;
        return unit.slots.some(id => id !== "attack" || unit.troops >= attackTroopCost(unit)) ||
          handOf(state, unit).some(card => canUseHand(state, unit, cardIdOf(card))) ||
          (unit.cost >= costFor(unit, RULES.unlockCost) && unit.unlocked.some(value => !value));
      }
      function forceEndCheck(state, unit) {
        if (!unit || unit.endedTurnThisRound || unit.alive === false || state.phase !== "alternation") return;
        if (!canAct(state, unit)) { addLog(state, `${playerLabel(unit)} 无法执行任何行动，强制跳过本次行动`); endTurn(state, unit, true); }
      }
      function nextActor(state, fromActorId = null) {
        if (state.phase !== "alternation") return;
        const alive = livingUnits(state);
        if (!alive.length || alive.every(unit => unit.endedTurnThisRound)) {
          endRound(state);
          if (state.phase !== "gameOver" && !requestRoundEndDiscard(state)) { state.round++; startRound(state); }
          return;
        }
        state.order = speedOrder(state);
        const previousActor = getUnit(state, fromActorId);
        let fromIndex = state.order.indexOf(fromActorId);
        if (fromIndex < 0 && previousActor?.lastQueueIndex >= 0) fromIndex = previousActor.lastQueueIndex - 1;
        for (let offset = 0; offset < state.order.length; offset++) {
          const nextIndex = fromIndex < 0 ? offset : (fromIndex + 1 + offset) % state.order.length;
          const candidate = getUnit(state, state.order[nextIndex]);
          if (candidate && !candidate.endedTurnThisRound) {
            state.orderIndex = nextIndex;
            forceEndCheck(state, candidate);
            return;
          }
        }
      }
      function resetFragrance(state, unit) {
        const status = getStatus(unit, "fragrance");
        const sourceUnit = status ? getUnit(state, status.sourceUnitId) : null;
        const resetAfterRounds = abilityParam(sourceUnit, 0, "resetAfterRounds", 2);
        if (!status || state.round - status.acquiredRound < resetAfterRounds + (status.extraRounds || 0)) return;
        const stacks = status.stacks, sourceUnitId = status.sourceUnitId; removeStatus(unit, "fragrance");
        const jin = sourceUnit || findEnemyWithAbility(state, unitOwner(state, unit), "jin-fragrance");
        addLog(state, `${playerLabel(unit)} 异香经过两个整轮，重置 ${stacks} 层`);
        /* 触发点 onStatus · reset：异香重置（兵力回补、等量扣血） */
        runAbilities(state, jin, TRIGGERS.ON_STATUS, { kind: "fragrance", phase: "reset", target: unit, stacks });
      }
      function tickDurations(state) {
        allUnits(state).forEach(unit => {
          (unit.statuses || []).slice().forEach(status => {
            if (!Number.isInteger(status.remainingRounds)) return;
            status.remainingRounds--;
            if (status.remainingRounds <= 0) { removeStatus(unit, status.kind); addLog(state, `${playerLabel(unit)} 的【${STATUS_DEFS[status.kind]?.name || status.kind}】持续时间结束`); }
            else refreshStatus(status);
          });
        });
      }
      function endRound(state) {
        const tasks = [];
        livingUnits(state).forEach(unit => {
          /* 触发点 onTurnEnd · turnEnd：回合末的 cost 继承、拟态回血等 */
          runAbilities(state, unit, TRIGGERS.ON_TURN_END, { phase: "turnEnd", tasks });
        });
        allUnits(state).forEach(unit => {
          const owner = unitOwner(state, unit);
          if (getStatus(unit, "fragrance")) {
            const jin = getUnit(state, getStatus(unit, "fragrance").sourceUnitId) || owner;
            tasks.push({ priority: 2, source: "character", actorId: jin.id, resolve: () => resetFragrance(state, unit) });
          }
          if (getStatus(unit, "paralyze")) {
            tasks.push({ priority: 2, source: "card", actorId: owner.id, resolve: () => { const loss = statusParam("paralyze", "troopsLossPerStack") * getStatus(unit, "paralyze").stacks; owner.troops = Math.max(0, owner.troops - loss); addLog(state, `${playerLabel(owner)} 麻痹：兵力 -${loss}，当前 ${owner.troops}`); } });
          }
          if (getStatus(unit, "defense")) tasks.push({ priority: 2, source: "card", actorId: owner.id, resolve: () => removeStatus(unit, "defense") });
          if (getStatus(unit, "store") && !getStatus(unit, "store").armed) tasks.push({ priority: 2, source: "card", actorId: owner.id, resolve: () => {
            const store = getStatus(unit, "store");
            if (owner.cost >= statusParam("store", "armThreshold")) { store.armed = true; refreshStatus(store); addLog(state, `${playerLabel(owner)} 储珍已标记：下次换取行动卡阶段 cost +${statusParam("store", "costGain")}`); }
          } });
        });
        runPriorityQueue(state, tasks);
        if (state.phase !== "gameOver") { tickDurations(state); addLog(state, "本大回合结束：持续状态统一减少一回"); }
      }
      // 大回合结束时统一检查共享手牌上限：双方全部角色行动完毕后结算，超限方自选弃牌至上限。
      function requestRoundEndDiscard(state) {
        if (!isTeamState(state) || state.phase === "gameOver") return false;
        for (const controller of state.controllers) {
          const hand = controller.hand || [];
          const limit = handLimitOf(state, controller.id);
          if (hand.length <= limit) continue;
          const unit = controllerUnits(state, controller.id, true)[0] || controllerUnits(state, controller.id)[0];
          if (!unit) continue;
          state.handDiscard = { controllerId: controller.id, unitId: unit.id, resume: "roundEnd" };
          state.phase = "handDiscard";
          addLog(state, `大回合结束：玩家 ${controller.id + 1} 共享手牌 ${hand.length} 张，超出上限 ${limit} 张，需弃置 ${hand.length - limit} 张`);
          return true;
        }
        return false;
      }
      function advanceTroopDecision(state) {
        state.decision.index++;
        if (state.decision.index >= state.decision.order.length) {
          const participants = state.decision.participants.map(id => getUnit(state, id)).filter(unit => unit && unit.alive !== false && unit.hp > 0);
          if (participants.length) {
            const gain = Math.floor(state.decision.pool / participants.length);
            participants.forEach(unit => { unit.troops += gain; });
            addLog(state, `兵力池 ${state.decision.pool} 由 ${participants.length} 名存活角色平分，每角色兵力 +${gain}`);
          } else addLog(state, "无人参与，跳过兵力池分配");
          cardExchange(state);
        }
      }
      function advanceExchangeDecision(state) {
        state.decision.index++;
        if (state.decision.index >= state.decision.order.length) startAlternation(state);
      }
      function continueAfterHandDiscard(state) {
        const pending = state.handDiscard;
        if (!pending) return;
        state.handDiscard = null;
        state.phase = pending.resume;
        if (pending.resume === "roundEnd" && !requestRoundEndDiscard(state)) { state.round++; startRound(state); }
      }
      function confirmHandDiscard(state, actor, indices) {
        if (state.phase !== "handDiscard" || !state.handDiscard || state.handDiscard.unitId !== actor.id) return { ok: false, error: "当前不是该角色的弃置时机" };
        const controller = controllerOf(state, actor), hand = handOf(state, actor);
        const required = hand.length - handLimitOf(state, controllerIdOf(actor));
        const unique = [...new Set(indices)];
        if (!Array.isArray(indices) || unique.length !== indices.length || unique.length !== required || unique.some(index => !Number.isInteger(index) || index < 0 || index >= hand.length)) return { ok: false, error: `请选择恰好 ${required} 张手牌弃置` };
        const discarded = unique.map(index => hand[index]);
        const selected = new Set(unique);
        const remaining = hand.filter((_, index) => !selected.has(index));
        if (isTeamState(state)) controller.hand = remaining;
        else actor.hand = remaining;
        discarded.forEach(card => {
          const source = getUnit(state, cardSourceId(card, actor.id)) || actor;
          source.grave.push(card);
        });
        addLog(state, `${playerLabel(actor)} 弃置 ${discarded.length} 张共享手牌，剩余 ${remaining.length} 张`);
        continueAfterHandDiscard(state);
        return { ok: true };
      }
      function completeUnitAction(state, actor) {
        if (isTeamState(state)) actor.endedTurnThisRound = true;
        nextActor(state, actor.id);
      }
      function endTurn(state, actor, forced = false) {
        if (!actor || actor.endedTurnThisRound || state.phase !== "alternation") return;
        afterUnitAction(state, actor);
        if (state.phase === "gameOver") return;
        addLog(state, `${playerLabel(actor)} ${forced ? "强制" : "主动"}跳过本次行动，回到队列尾`);
        if (!isTeamState(state)) actor.endedTurnThisRound = true;
        completeUnitAction(state, actor);
      }
      function doAlternation(state, actor, callback) {
        callback();
        if (state.phase !== "gameOver") afterUnitAction(state, actor);
        if (state.phase !== "gameOver") completeUnitAction(state, actor);
      }
      function totalDamageAndReductionPercent(unit) {
        const damage = damageBonus(unit, !!abilityParam(unit, 0, "magicAttack", false), (unit.summons || []).length) * 100;
        const reduction = Math.round((1 - damageTakenReduction(unit)) * 100);
        return damage + reduction;
      }
      function canRespondFraud(state, responder) {
        return !!responder && responder.alive !== false && responder.hp > 0 && handOf(state, responder).some(card => cardIdOf(card) === "fraud") && !getStatus(responder, "tremor") && responder.cost >= costFor(responder, RULES.fraudResponseCost) && responder.troops >= RULES.fraudTroopCost;
      }
      function matchingFraudIndices(state, owner, keyword) { return handOf(state, owner).map((card, index) => CARD_DEFS[cardIdOf(card)]?.keywords.includes(keyword) ? index : -1).filter(index => index >= 0); }
      function beginFraud(state, fraudster, target, keyword, response) {
        const owner = unitOwner(state, target);
        const ownerControllerId = controllerIdOf(owner);
        const matches = matchingFraudIndices(state, owner, keyword);
        state.fraud = {
          fraudsterId: fraudster.id, ownerId: ownerControllerId, ownerControllerId, ownerUnitId: owner.id,
          targetUnitId: unitId(target), keyword, response, originalIntent: response ? state.fraud.originalIntent : null
        };
        addLog(state, `${playerLabel(fraudster)} 以${response ? "三速响应" : "二速"}发动欺诈，指定词条【${keyword}】`);
        if (!matches.length) {
          addLog(state, `玩家 ${ownerControllerId + 1} 共享手牌没有该词条，欺诈无弃置与攻击`);
          finishFraud(state, null);
          return;
        }
        if (matches.length === 1) { finishFraud(state, matches[0]); return; }
        state.phase = "fraudDiscard";
        addLog(state, `${playerLabel(owner)} 代表玩家 ${ownerControllerId + 1} 选择一张符合【${keyword}】的共享手牌弃置`);
      }
      function finishFraud(state, discardIndex) {
        const fraud = state.fraud;
        if (!fraud) return;
        const fraudster = getUnit(state, fraud.fraudsterId), owner = getUnit(state, fraud.ownerUnitId ?? fraud.ownerId);
        const controller = controllerOf(state, owner), hand = handOf(state, owner);
        const target = resolveUnit(state, fraud.targetUnitId);
        let cancelled = false;
        if (discardIndex !== null && discardIndex !== undefined) {
          const card = hand[discardIndex], cardId = cardIdOf(card);
          if (!cardId || !CARD_DEFS[cardId].keywords.includes(fraud.keyword)) return;
          const remaining = hand.filter((_, index) => index !== discardIndex);
          if (isTeamState(state)) controller.hand = remaining;
          else owner.hand = remaining;
          const source = getUnit(state, cardSourceId(card, owner.id)) || owner;
          source.grave.push(card);
          addLog(state, `欺诈公开弃置：玩家 ${controllerIdOf(owner) + 1} 的【${CARD_DEFS[cardId].name}】进入${playerLabel(source)}墓地`);
          if (fraud.response && fraud.originalIntent) {
            if (discardIndex === fraud.originalIntent.index) cancelled = true;
            else if (discardIndex < fraud.originalIntent.index) fraud.originalIntent.index--;
          }
        }
        if (discardIndex !== null && target && state.phase !== "gameOver") performAttackAction(state, fraudster, target, false, { baseRate: .5 });
        if (state.phase === "gameOver") return;
        const originalIntent = fraud.originalIntent;
        const wasResponse = fraud.response;
        state.fraud = null;
        if (wasResponse) afterUnitAction(state, fraudster);
        if (state.phase === "gameOver") return;
        state.phase = "alternation";
        if (wasResponse) {
          const pending = state.pendingAction;
          state.pendingAction = null;
          const originalActor = getUnit(state, pending?.actorId);
          if (!originalActor) return;
          if (cancelled) {
            addLog(state, `${playerLabel(originalActor)} 准备使用的手牌已被弃置，本次发卡取消；仍可继续选择其他行动`);
            forceEndCheck(state, originalActor);
            return;
          }
          resolveHandIntent(state, originalActor, originalIntent);
        } else {
          afterUnitAction(state, fraudster);
          if (state.phase !== "gameOver") completeUnitAction(state, fraudster);
        }
      }
      function resolveHandIntent(state, actor, intent) {
        const hand = handOf(state, actor), index = intent.index, card = hand[index], cardId = cardIdOf(card);
        if (!Number.isInteger(index) || !cardId || !CARD_DEFS[cardId]) { addLog(state, `${playerLabel(actor)} 原手牌已变化，本次行动取消`); forceEndCheck(state, actor); return; }
        const def = CARD_DEFS[cardId];
        const cost = costFor(actor, def.cost);
        if (actor.cost < cost || getStatus(actor, "tremor")) { addLog(state, `${playerLabel(actor)} 当前无法继续该手牌行动`); forceEndCheck(state, actor); return; }
        const target = resolveCardTarget(state, actor, def.targetScope, intent.target);
        if (!["self", "enemyAll", "all"].includes(def.targetScope) && !target) { addLog(state, "原目标已不存在，本次行动取消"); forceEndCheck(state, actor); return; }
        if (cardId === "sacrifice" && intent.mode === "allies" && !legalTargets(state, actor, "allyOther").length) { addLog(state, "献祭没有我方其他单位，该模式不能发动"); forceEndCheck(state, actor); return; }
        if (cardId === "disturb" && (!target || !getStatus(target, intent.statusKind)?.cardEffect)) { addLog(state, "扰动目标状态不存在，本次行动取消"); forceEndCheck(state, actor); return; }
        doAlternation(state, actor, () => {
          actor.cost -= cost;
          const taken = takeHandCard(state, actor, index);
          if (!taken) return;
          triggerCardUse(state, actor, `手牌【${def.name}】`);
          switch (cardId) {
            case "reserve": actor.cost += 5; addLog(state, `${playerLabel(actor)} cost +5`); break;
            case "store": addStatus(state, actor, "store"); addLog(state, `${playerLabel(actor)} 获得储珍`); break;
            case "sacrifice": {
              if (intent.mode === "allies") {
                legalTargets(state, actor, "allyOther").forEach(unit => hpLoss(state, unit, Math.round(unit.mhp * .03), "献祭其他我方单位", actor));
                if (state.phase !== "gameOver") hpLoss(state, actor, Math.round(actor.mhp * .02), "献祭自身", null);
                if (state.phase !== "gameOver") sideUnits(state, actor.id).forEach(unit => { addStatus(state, unit, "sacrifice"); const status = getStatus(unit, "sacrifice"); status.value = (status.value || 0) + .1; refreshStatus(status); });
              } else {
                hpLoss(state, actor, Math.round(actor.mhp * .04), "献祭自身", null);
                if (state.phase !== "gameOver") { addStatus(state, actor, "sacrifice"); const status = getStatus(actor, "sacrifice"); status.value = (status.value || 0) + .15; refreshStatus(status); }
              }
              break;
            }
            case "hint": {
              const power = damageBonus(target, !!abilityParam(target, 0, "magicAttack", false), (target.summons || []).length) / 2;
              const reduction = (1 - damageOutReduction(target)) / 2;
              if (power > 0) addStatus(state, actor, "hintPower", 1, { value: power });
              if (reduction > 0) addStatus(state, actor, "hintReduction", 1, { value: reduction });
              addLog(state, `${playerLabel(actor)} 复制目标一半伤害加成与伤害减免至本回结束`);
              break;
            }
            case "pressure": enemyUnits(state, actor).forEach(unit => addStatus(state, unit, "pressure")); addLog(state, `${playerLabel(actor)} 对敌全体施加施威`); break;
            case "curse": addStatus(state, target, "curse"); addLog(state, `${playerLabel(actor)} 赋予目标咒术`); break;
            case "oath": addStatus(state, target, "oath"); addStatus(state, actor, "vulnerable"); addLog(state, `${playerLabel(actor)} 宣誓：目标双防 +10 个百分点，自身易伤 +15%`); break;
            case "aim": addStatus(state, actor, "aim"); addLog(state, `${playerLabel(actor)} 获得瞄准`); break;
            case "poison": addStatus(state, target, "poison"); addLog(state, `${playerLabel(actor)} 赋予目标猛毒`); break;
            case "disturb": { const name = STATUS_DEFS[intent.statusKind].name; removeStatus(target, intent.statusKind); addLog(state, `${playerLabel(actor)} 扰动移除目标【${name}】`); break; }
            case "paralyze": addStatus(state, target, "paralyze"); addLog(state, `${playerLabel(actor)} 赋予目标麻痹`); break;
            case "tremor": performAttackAction(state, actor, target, false, { baseRate: .5 }); if (state.phase !== "gameOver") { addStatus(state, target, "tremor"); addLog(state, `${playerLabel(actor)} 赋予目标震颤`); } break;
            case "delay": {
              let count = 0;
              allUnits(state).forEach(unit => unit.statuses.forEach(status => {
                if (Number.isInteger(status.remainingRounds)) status.remainingRounds++;
                else if (status.kind === "fragrance") status.extraRounds = (status.extraRounds || 0) + 1;
                else return;
                refreshStatus(status); count++;
              }));
              addLog(state, `${playerLabel(actor)} 推延：${count} 项非永久状态持续时间 +1 回`);
              break;
            }
            case "multi": addStatus(state, actor, "multi"); addLog(state, `${playerLabel(actor)} 获得多段`); break;
            case "shatter": addStatus(state, actor, "shatter"); addLog(state, `${playerLabel(actor)} 获得碎铠`); break;
            case "parasite": { const owner = unitOwner(state, target); owner.cost += statusParam("parasite", "costGain"); addStatus(state, target, "parasite"); addLog(state, `${playerLabel(owner)} cost +${statusParam("parasite", "costGain")} 并获得寄生`); break; }
            case "disaster": actor.pendingDisasterCost = (actor.pendingDisasterCost || 0) + statusParam("disaster", "costNextTurn"); addStatus(state, actor, "disaster"); addLog(state, `${playerLabel(actor)} 下轮回初 cost +${statusParam("disaster", "costNextTurn")}，两回无法获得行动卡`); break;
            case "thorns": {
              const targetId = unitId(target);
              let lost = 0;
              const hpBeforeFirst = target.hp;
              hpLoss(state, target, Math.round(target.hp * .05), "荆棘第一段", actor);
              lost += Math.max(0, hpBeforeFirst - Math.max(0, target.hp));
              const survivingTarget = resolveUnit(state, targetId);
              if (state.phase !== "gameOver" && survivingTarget) {
                const shieldTotal = enemyUnits(state, actor).reduce((sum, unit) => sum + (unit.shield || 0), 0);
                const hpBeforeSecond = survivingTarget.hp;
                hpLoss(state, survivingTarget, Math.round(shieldTotal / 2), "荆棘第二段", actor);
                lost += Math.max(0, hpBeforeSecond - Math.max(0, survivingTarget.hp));
              }
              const aliveTarget = resolveUnit(state, targetId);
              if (state.phase !== "gameOver" && aliveTarget && lost > 0) {
                gainShield(state, aliveTarget, Math.round(lost / 2), "荆棘产盾");
              }
              break;
            }
            case "punish": {
              const percent = totalDamageAndReductionPercent(target);
              const steps = Math.round(percent / 5);
              addLog(state, `${playerLabel(target)} 伤害加成与受伤减免合计 ${Math.round(percent)}%，惩戒档数 ${steps}`);
              applyDamage(state, actor, target, steps * 2, { trueDamage: true, ignoreReduction: true });
              break;
            }
          }
        });
      }
      function beginHandIntent(state, actor, intent) {
        const card = handOf(state, actor)[intent.index], cardId = cardIdOf(card);
        const def = CARD_DEFS[cardId];
        if (!def || !canUseHand(state, actor, cardId)) return { ok: false, error: "当前无法使用该手牌" };
        const target = resolveCardTarget(state, actor, def.targetScope, intent.target);
        if (!["self", "enemyAll", "all"].includes(def.targetScope) && !target) return { ok: false, error: "没有合法目标或目标不存在" };
        if (cardId === "sacrifice" && intent.mode === "allies" && !legalTargets(state, actor, "allyOther").length) return { ok: false, error: "当前没有我方其他单位，不能选择该献祭模式" };
        if (cardId === "disturb" && (!target || !getStatus(target, intent.statusKind)?.cardEffect)) return { ok: false, error: "请选择目标持有的卡效特定名称状态" };
        if (cardId === "fraud") {
          if (!KEYWORDS.includes(intent.keyword)) return { ok: false, error: "请选择有效词条" };
          actor.cost -= costFor(actor, RULES.fraudResponseCost); actor.troops -= RULES.fraudTroopCost; takeHandCard(state, actor, intent.index);
          triggerCardUse(state, actor, "手牌【欺诈】"); addLog(state, `${playerLabel(actor)} 兵力 -5`);
          state.fraud = { originalIntent: null };
          beginFraud(state, actor, target, intent.keyword, false);
          return { ok: true };
        }
        const responders = enemyUnits(state, actor).filter(unit => !unit.isSummon && canRespondFraud(state, unit));
        if (responders.length) {
          const responderIds = responders.map(unit => unit.id);
          state.pendingAction = { actorId: actor.id, priority: 2, intent: clone(intent) };
          state.fraud = { responderId: responderIds[0], responderUnitId: responderIds[0], responderIds, originalIntent: clone(intent) };
          state.phase = "fraudResponse";
          addLog(state, `玩家 ${controllerIdOf(responders[0]) + 1} 可选择存活角色三速响应对手的手牌行动`);
          return { ok: true };
        }
        resolveHandIntent(state, actor, intent);
        return { ok: true };
      }

      function applyIntent(state, actorId, intent) {
        if (!state || state.phase === "gameOver") return { ok: false, error: "本局已经结束" };
        const actor = getUnit(state, actorId); baseUnits(state).forEach(normalizeStatuses);
        if (!actor || actor.alive === false || actor.hp <= 0 || !intent || typeof intent.action !== "string") return { ok: false, error: "非法操作" };
        const active = activePlayer(state);
        const responderAllowed = state.phase === "fraudResponse" && (state.fraud?.responderIds || [state.fraud?.responderUnitId ?? state.fraud?.responderId]).includes(actorId);
        if ((!active || active.id !== actorId) && !responderAllowed) return { ok: false, error: "当前不是您的操作时机" };
        const type = intent.action;
        if (state.phase === "fraudResponse") {
          if (type === "fraudSkip") {
            addLog(state, `${playerLabel(actor)} 不进行欺诈响应`);
            const pending = state.pendingAction, original = state.fraud.originalIntent;
            state.fraud = null; state.pendingAction = null; state.phase = "alternation";
            resolveHandIntent(state, getUnit(state, pending.actorId), original);
            return { ok: true };
          }
          if (type !== "fraudResponse") return { ok: false, error: "当前只能选择是否响应欺诈" };
          if (!responderAllowed || !canRespondFraud(state, actor) || !KEYWORDS.includes(intent.keyword)) return { ok: false, error: "响应资源不足或词条无效" };
          const fraudIndex = handOf(state, actor).findIndex(card => cardIdOf(card) === "fraud");
          actor.cost -= costFor(actor, RULES.fraudResponseCost); actor.troops -= RULES.fraudTroopCost; takeHandCard(state, actor, fraudIndex);
          triggerCardUse(state, actor, "手牌【欺诈】（三速响应）"); addLog(state, `${playerLabel(actor)} 兵力 -5`);
          const original = state.fraud.originalIntent, target = getUnit(state, state.pendingAction.actorId);
          state.fraud = { originalIntent: original };
          beginFraud(state, actor, target, intent.keyword, true);
          return { ok: true };
        }
        if (state.phase === "fraudDiscard") {
          if (type !== "fraudDiscard") return { ok: false, error: "当前必须选择一张符合词条的手牌弃置" };
          const cardId = cardIdOf(handOf(state, actor)[intent.index]);
          if (!Number.isInteger(intent.index) || !cardId || !CARD_DEFS[cardId].keywords.includes(state.fraud.keyword)) return { ok: false, error: "所选手牌不符合指定词条" };
          finishFraud(state, intent.index); return { ok: true };
        }
        if (state.phase === "handDiscard") {
          if (type !== "handDiscard") return { ok: false, error: "当前必须先完成共享手牌弃置" };
          return confirmHandDiscard(state, actor, intent.indices);
        }
        if (state.phase === "talentChoice") {
          if (type !== "heavyTalent") return { ok: false, error: "当前只能选择是否发动重剑天赋" };
          chooseRoundStartTalent(state, actor, !!intent.activate); return { ok: true };
        }
        if (state.phase === "troopAllocation") {
          if (type !== "troopJoin" && type !== "troopSkip") return { ok: false, error: "当前只能进行兵力分配" };
          const participate = type === "troopJoin", cost = costFor(actor, RULES.troopAllocationCost);
          if (participate && actor.cost < cost) return { ok: false, error: "cost 不足，无法参与兵力分配" };
          actor.troopParticipated = participate;
          if (participate) { actor.cost -= cost; state.decision.participants.push(actor.id); addLog(state, `${playerLabel(actor)} 花费 ${cost} cost 参与兵力分配`); }
          else addLog(state, `${playerLabel(actor)} 跳过兵力分配`);
          afterUnitAction(state, actor);
          if (state.phase === "gameOver") return { ok: true };
          advanceTroopDecision(state);
          return { ok: true };
        }
        if (state.phase === "cardExchange") {
          if (type === "buyAction") {
            const actionId = intent.card, cost = buyActionCost(actor, actionId);
            if (!ACTION_DEFS[actionId]) return { ok: false, error: "行动卡不存在" };
            if (getStatus(actor, "disaster")) return { ok: false, error: "应灾生效中，无法获得行动卡" };
            if (actor.cost < cost) return { ok: false, error: `cost 不足，购买需要 ${cost} cost` };
            if (actor.slots.length >= actor.slotCap) return { ok: false, error: "行动卡卡槽已满" };
            actor.cost -= cost; actor.slots.push(actionId); addLog(state, `${playerLabel(actor)} 购买行动卡【${ACTION_DEFS[actionId].short}】，花费 ${cost} cost`);
            afterUnitAction(state, actor);
            if (actor.alive === false) advanceExchangeDecision(state);
            return { ok: true };
          }
          if (type === "specialDraw") {
            const cost = costFor(actor, RULES.specialDrawCost);
            if (actor.specialDrawUsed) return { ok: false, error: "本次决策的特殊抽卡已使用" };
            if (actor.cost < cost) return { ok: false, error: `cost 不足，特殊抽卡需要 ${cost} cost` };
            actor.cost -= cost; actor.specialDrawUsed = true; addLog(state, `${playerLabel(actor)} 使用特殊抽卡，花费 ${cost} cost`);
            if (isTeamState(state)) {
              drawCards(state, actor, 2, "特殊抽卡·发动者");
              controllerUnits(state, controllerIdOf(actor), true).filter(unit => unit.id !== actor.id)
                .forEach(unit => drawCards(state, unit, 1, "特殊抽卡·其余存活角色"));
            } else drawCards(state, actor, 2, "特殊抽卡");
            afterUnitAction(state, actor);
            if (actor.alive === false) advanceExchangeDecision(state);
            return { ok: true };
          }
          if (type === "expandSlots") {
            const cost = costFor(actor, RULES.expandSlotCost);
            if (actor.slotCap >= RULES.slotCapMax) return { ok: false, error: `卡槽容量已达上限 ${RULES.slotCapMax}` };
            if (actor.cost < cost) return { ok: false, error: `cost 不足，扩容需要 ${cost} cost` };
            actor.cost -= cost; actor.slotCap++; addLog(state, `${playerLabel(actor)} 永久扩容至 ${actor.slotCap}，花费 ${cost} cost`);
            afterUnitAction(state, actor);
            if (actor.alive === false) advanceExchangeDecision(state);
            return { ok: true };
          }
          if (type === "finishExchange") {
            addLog(state, `${playerLabel(actor)} 完成行动卡更换`); afterUnitAction(state, actor);
            if (state.phase === "gameOver") return { ok: true };
            advanceExchangeDecision(state);
            return { ok: true };
          }
          return { ok: false, error: "当前只能更换行动卡或完成决策" };
        }
        if (state.phase !== "alternation") return { ok: false, error: "当前阶段不可操作" };
        if (type === "useHand") return beginHandIntent(state, actor, intent);
        if (type === "useAction") {
          const index = intent.index, actionId = actor.slots[index];
          if (!Number.isInteger(index) || !actionId || !ACTION_DEFS[actionId]) return { ok: false, error: "该行动卡不存在" };
          const troopCost = actionId === "attack" ? attackTroopCost(actor) : 0;
          if (actor.troops < troopCost) return { ok: false, error: `兵力不足 ${troopCost}` };
          const target = actionId === "attack" ? resolveTarget(state, actor, intent.target) : null;
          if (actionId === "attack" && !target) return { ok: false, error: "目标不存在或已被消灭" };
          const defenseAlreadyActive = actionId === "defend" && !!getStatus(actor, "defense");
          doAlternation(state, actor, () => {
            actor.slots.splice(index, 1);
            if (actionId === "attack") { actor.troops -= troopCost; addLog(state, `${playerLabel(actor)} 兵力 -${troopCost}`); }
            triggerCardUse(state, actor, `行动卡【${ACTION_DEFS[actionId].short}】`);
            if (actionId === "attack") performAttackAction(state, actor, target, true);
            if (actionId === "defend") {
              if (addStatus(state, actor, "defense")) addLog(state, `${playerLabel(actor)} 获得 1 层防御`);
              else addLog(state, `${playerLabel(actor)} 的防御已生效，无法叠加；行动卡照常消耗`);
            }
            if (actionId === "draw") {
              if (isTeamState(state)) drawForController(state, controllerIdOf(actor), "行动卡【抽卡】·每存活角色各抽 1 张");
              else drawCards(state, actor, 1, "行动卡【抽卡】");
              /* 触发点 onDraw · draw：抽卡获得的音时等 */
              runAbilities(state, actor, TRIGGERS.ON_DRAW, { phase: "draw" });
            }
          });
          return { ok: true, notice: defenseAlreadyActive ? "防御已生效，无法叠加" : undefined };
        }
        if (type === "unlockExtra") {
          const index = intent.index, cost = costFor(actor, RULES.unlockCost);
          if (!Number.isInteger(index) || index < 0 || index > 3 || actor.unlocked[index]) return { ok: false, error: "额外能力已解锁或不存在" };
          if (actor.cost < cost) return { ok: false, error: `cost 不足，解锁需要 ${cost} cost` };
          doAlternation(state, actor, () => { actor.cost -= cost; actor.unlocked[index] = true; addLog(state, `${playerLabel(actor)} 解锁额${index + 1}【${CHARACTERS[actor.char].extras[index].name}】，花费 ${cost} cost`); });
          return { ok: true };
        }
        if (type === "endTurn") { endTurn(state, actor); return { ok: true }; }
        return { ok: false, error: "未知操作" };
      }
      function forceGameOver(state, loser, reason = "disconnect") {
        if (!state || state.phase === "gameOver") return false;
        state.phase = "gameOver"; state.loser = loser; state.winner = 1 - loser; state.endReason = reason;
        addLog(state, `${controllerLabel(state, loser)} 因断线超时判负，玩家 ${state.winner + 1} 获胜`); return true;
      }
      function projectUnit(unit) { return { ...clone(unit), statuses: clone(unit.statuses || []) }; }
      function projectPlayer(p, includeHand) {
        normalizeStatuses(p);
        return {
          id: p.id, char: p.char, mhp: p.mhp, hp: p.hp, atk: p.atk, sp: p.sp, def: p.def, sdef: p.sdef, sd: p.sd,
          cost: p.cost, baseCost: p.baseCost, troops: p.troops, shield: p.shield, deckCount: p.deck.length, handCount: p.hand.length,
          hand: includeHand ? clone(p.hand) : [], grave: clone(p.grave), slots: clone(p.slots), slotCap: p.slotCap,
          statuses: clone(p.statuses), unlocked: clone(p.unlocked), summons: p.summons.map(projectUnit), endedTurnThisRound: p.endedTurnThisRound,
          troopParticipated: p.troopParticipated, specialDrawUsed: p.specialDrawUsed, attackCount: p.attackCount,
          yinshiCounter: p.yinshiCounter, costDiscount: p.costDiscount, healProgress: p.healProgress, retainedCost: p.retainedCost,
          sdefReduced: p.sdefReduced, pendingDisasterCost: p.pendingDisasterCost || 0
        };
      }
      function projectState(state, seat) {
        const pendingAction = state.pendingAction ? { actorId: state.pendingAction.actorId, priority: state.pendingAction.priority, intent: { action: "useHand" } } : null;
        const fraud = state.fraud ? {
          responderId: state.fraud.responderId, fraudsterId: state.fraud.fraudsterId, ownerId: state.fraud.ownerId,
          targetUnitId: state.fraud.targetUnitId, keyword: state.fraud.keyword, response: state.fraud.response
        } : null;
        return {
          round: state.round, phase: state.phase, players: state.players.map(p => projectPlayer(p, p.id === seat)),
          order: clone(state.order), orderIndex: state.orderIndex, decision: clone(state.decision), talentChoice: clone(state.talentChoice),
          fraud, pendingAction, logs: clone(state.logs), winner: state.winner, loser: state.loser, endReason: state.endReason, nextSummonId: state.nextSummonId
        };
      }
      return {
        KEYWORDS, PRIORITY_NAMES, CARD_DEFS, CARD_IDS, ACTION_DEFS, ACTION_IDS, CHARACTERS, CHARACTER_ABILITIES, CHARACTER_STATS, RULES, STATUS_DEFS,
        createGame, applyIntent, forceGameOver, projectState, validateConfig, validateTeamConfig,
        currentActor, currentDecisionPlayer, currentTalentPlayer, currentResponsePlayer, activePlayer, canAct, clone,
        isTeamState, baseUnits, getUnit, controllerOf, controllerUnits, controllerIdOf, teamIdOf, handOf, cardIdOf, cardSourceId,
        costFor, buyActionCost, attackTroopCost, heal, gainShield, performAttackAction, endRound, handLimitOf,
        runPriorityQueue, addStatus, removeStatus, getStatus, refreshStatus, allUnits, sideUnits, enemyUnits, legalTargets,
        applyDamage, totalDamageAndReductionPercent, canUseHand, canRespondFraud
      };
    })();
module.exports = { LocalEngine };
