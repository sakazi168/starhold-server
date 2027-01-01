# 角色属性体系 · 分层化改造（已实施）

> **状态：阶段 0 / 1 / 2 全部完成并已上线。**
> 公网服务端与站点均已更新，行为**零变化**（9 个引擎快照场景逐字段一致）。
> 改造前后的 `CHARACTERS` 文案与数值逐字节一致（见文末"验收证据"）。

## 0. 一句话总结

把"角色能力散落在引擎 32 处按角色 id 的 if 分支"改成
**L1 数值表 → L2 能力表 → L3 触发点 → L4 文案单一来源** 四层结构：
加角色 = 加两条表记录；改技能数值 = 改一个 param；改文案 = 改一条 text，
**引擎主干不再出现任何 `char === "某角色"` 分支**（32 处 → 0 处）。

## 1. 改造前的现状（对照）

| 项 | 改造前 |
| --- | --- |
| 角色数值 | `CHARACTERS` 表（已是数据驱动） |
| 角色能力实现 | 引擎里 **32 处** `unit.char === "今在"/"奏"/"植物"/"重剑"` 分支 |
| 平衡魔数 | 内联在算式里：`.25 / .5 / .05 / .1 / 0.02`、`6% MHP`、`+7 双攻`、`+10 兵力`、`+3 cost` |
| 文案与实现 | **双写**：文案在 `extras[].text`，实现在 if 分支，漏改即"文案 +10 兵力、代码 +8" |
| 状态数值 | 内联在算式里，且与 `STATUS_DEFS.trigger` 文案各写一份 |
| 回归测试 | `test/` 目录为空，`package.json` 声明的 `npm test` **并不存在** |
| 加一个角色 | 要在引擎里新增若干分支 |

## 2. 改造后的四层结构

### L1 数值层

```js
const CHARACTER_STATS = Object.freeze({
  "今在": { mhp: 400, atk: 0, sp: 65, def: .2, sdef: .15, sd: 2 },
  "奏":   { mhp: 400, atk: 3, sp: 110, def: .2, sdef: .15, sd: 2 },
  "植物": { mhp: 400, atk: 4, sp: 62, def: .1, sdef: .3, sd: 7 },
  "重剑": { mhp: 500, atk: 0, sp: 50, def: .25, sdef: .2, sd: 0 }
});

const RULES = Object.freeze({          // 与角色无关的通用常量
  baseCost: 20, initialTroops: 20, actionCost: 5, specialDrawCost: 5,
  attackTroopCost: 10, unlockCost: 10, expandSlotCost: 10, troopAllocationCost: 5,
  slotCapBase: 5, slotCapMax: 7, deckMaxCards: 20,
  troopPoolTeam: 60, troopPoolSolo: 30,
  fraudResponseCost: 3, fraudTroopCost: 5
});
```

### L2 能力层（文案与参数同源）

每个角色 5 条能力；`tier 0` = 基础天赋（始终生效），`tier 1..4` = 额1..额4（对应 `unit.unlocked[0..3]`）。

```js
const CHARACTER_ABILITIES = Object.freeze({
  "奏": Object.freeze([
    { id: "zou-refresh", tier: 0, name: "七攻刷新", triggers: ["onAttack"],
      text: "攻击行动七次后刷新自身状态：……",
      params: { refreshAfterAttacks: 7 } },
    { id: "zou-yinshi", tier: 1, name: "音无绝弦之时", triggers: ["onDraw", "onAttack"],
      text: "主动抽卡行动获得【音时】；……",
      params: { yinshiPerDraw: 1, yinshiPerAttack: 1, zouyinPerAttack: 1 } },
    // ……
  ])
});
```

关键点：**`text`（给玩家看的说明）与 `params`（引擎真正用的数值）写在同一条定义里**，
从结构上消灭"文案写 +10、代码是 +8"这类双写不一致。

### L3 触发点层（引擎只在这一层分派）

10 个触发点，引擎主干不再按角色分支：

| 触发点 | 时机 | 触发方式 |
| --- | --- | --- |
| `onAttack` | 攻击行动 | phase: `pre`（行动开始）/ `hit`（每击开始）/ `afterHit`（每击结束）/ `post`（行动结束） |
| `onDamageDealt` | 造成伤害后 | |
| `onHeal` | 回复后 | |
| `onTurnStart` | 大回合初 | |
| `onTurnEnd` | 大回合末 | |
| `onKill` | 击杀敌方单位时 | |
| `onDraw` | 抽卡时 | |
| `onTalent` | 角色天赋发动 | phase: `activate`（回合初选择）/ `refresh`（七攻刷新） |
| `onDebuff` | 敌方获得 debuff 时 | |
| `onStatus` | 状态结算时 | phase: `tick`（异香扣血）/ `reset`（异香重置） |

分派器与实现注册表：

```js
function runAbilities(state, unit, trigger, ctx = {}) { /* 逐条执行当前生效的、挂在该触发点的能力 */ }
const ABILITY_EFFECTS = Object.create(null);   // ability.id → (state, unit, ability, ctx) => void
```

- **有副作用的能力**（异香附加、拟态生成、生机护盾、音时消耗、攻击补给计数、
  七攻刷新、击杀返还、回合初发卡、天赋扣血…）→ 在 `ABILITY_EFFECTS` 里注册实现。
- **纯数值型能力**（倍率、兵力消耗、扣血比例、双攻加成…）→ 直接 `abilityParam(unit, tier, key)` 取表，
  无需注册实现，**任何新角色都自动生效**。

多能力协作时的日志先后顺序由 `ctx.deferredLogs` 统一收敛（例如"消耗音时"与"攻击补给计数"）。

### L4 文案层（单一来源）

```js
const CHARACTERS = Object.freeze({
  "今在": buildCharacter("今在"),   // talent / extras 全部由能力表派生
  …
});
```

界面、解锁日志、引擎提示语全部读同一份 `text`，客户端零改动。
状态数值同理：`STATUS_DEFS[kind].params` 同时驱动战斗公式与界面描述文案。

## 3. 现在改东西要动哪里

| 想做什么 | 改动位置 | 是否碰引擎主干 |
| --- | --- | --- |
| 改某个角色的 HP / atk / sp / 双防 / 速度 | `CHARACTER_STATS` | ❌ |
| 改某个技能的数值（倍率、层数、消耗、比例） | `CHARACTER_ABILITIES[角色][n].params` | ❌ |
| 改技能说明文字 | `CHARACTER_ABILITIES[角色][n].text` | ❌ |
| 改全局规则（基础 cost、行动卡价格、卡槽上限、卡组上限） | `RULES` | ❌ |
| 改状态数值（伤害加成、受伤减免、施威双攻…） | `STATUS_DEFS[kind].params` | ❌ |
| **加一个新角色** | `CHARACTER_STATS` + `CHARACTER_ABILITIES`（+ 必要的 `ABILITY_EFFECTS` 实现） | ❌ |
| 加一张卡 / 一个状态 | `CARD_DEFS` / `STATUS_DEFS` | ❌ |
| 改结算/流程规则 | 引擎主干（确实该动的地方） | ✅ |

## 4. 刻意**没有**做的事

- **不把游戏逻辑写成通用配置/DSL。** 像"第一击击杀后不再结算第二击"、
  "cost 继承至多两层"、"s.def 至多降低 10 个百分点"这类条件，
  用数据描述会变成难读难调的迷你 DSL，可调试性反而下降。
  目标是**参数与触发点解耦**，不是逻辑配置化。
- **不改任何数值。** 本次改造只改变"参数放在哪里"，不改变"参数是多少"。
- **不改客户端交互。** 界面仍然显示同样的文字、同样的数字。

## 5. 验收证据

| 验收项 | 结果 |
| --- | --- |
| 引擎行为快照 | 9 个场景（5 个通用对局 + 4 个能力专项）**逐字段一致**，3114 步、0 无效动作、全部跑到 gameOver |
| 能力覆盖度 | 20 条能力分支（4 角色 × 基础天赋 + 4 条额能力）**全部被触发**，覆盖度断言在测试里强制 |
| （2026-01-01 补充） | 覆盖度断言已改为**唯一证据**正则，另加 32 条数值探针与 2 个专项场景，详见 `docs/ability-verification.md` |
| 文案一致性 | 改造前后 `CHARACTERS` JSON **逐字节一致** |
| 硬编码 | 引擎内 `char === "某角色"` 从 **32 处降到 0 处** |
| 端到端 | `tests/test-online-2v2.py` 本地 + **公网** 双端完整对局通过（投影校验、共享手牌隐私、观战隔离全绿） |
| 界面 | 角色详情面板的天赋文案与 "/ 7、/ 3、/ 2、/ 10、/ 3" 计数改为读表，渲染结果与改造前一致 |

## 6. 工程保障

- **引擎仍由 `scripts/extract-engine.js` 从 `index.html` 自动抽取**，客户端与服务端共用同一份规则代码。
- **新增 `scripts/check-engine-drift.js`**：逐字节校验 `src/engine.js` 与 `web/index.html` 内嵌引擎一致，
  防止"客户端改了一边、服务端还是另一边"。
- **部署链路自带卡口**：Railway / Render / Docker 的构建阶段都会先跑
  `npm run verify`（漂移校验 + 11 场景快照 + 21 条覆盖度 + 32 条数值探针），**不通过就不会发布新版本**。
- `npm test` → `node test/engine.test.js`；`npm run verify` → 漂移校验 + 快照测试。
- GitHub Actions 模板见 `docs/ci/engine-snapshot.yml`
  （当前 PAT 无 `workflow` scope，GitHub 拒绝创建该路径文件，故模板暂存 docs）。

## 7. 影响面

| 文件 | 说明 |
| --- | --- |
| `index.html`（引擎源：`CHARACTER_STATS` / `RULES` / `CHARACTER_ABILITIES` / `ABILITY_EFFECTS` / 触发点） | 主要改动面 |
| `src/engine.js` | 由抽取脚本生成，**不得手工改** |
| `src/rooms.js` / `src/project.js` / `src/server.js` | 未受影响 |
| 客户端 UI | 只改为读表，交互与显示不变 |
| `test/engine.test.js` + `test/baseline/` | 新增（阶段 0 的安全网） |
