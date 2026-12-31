# 角色属性体系 · 分层化改造方案

> 本文是**方案文档**，不含任何行为改动。当前线上版本与本文描述的现状完全一致。
> 状态：待评审。实施顺序为 阶段 0 → 1 → 2，每阶段独立可交付、可回退。

## 1. 现状评估（基于 `src/engine.js` 1249 行实测）

### 1.1 已经是数据表的部分（不必重做）

| 表 | 条目数 | 说明 |
| --- | --- | --- |
| `CARD_DEFS` | 20 | 卡牌，加卡只改表 |
| `ACTION_DEFS` | 3 | 行动卡，加行动只改表 |
| `STATUS_DEFS` | 26 | 状态，加状态只改表 |
| `CHARACTERS` | 4 | 角色数值 + 天赋文案 |

`CHARACTERS` 现有字段：`mhp / atk / sp / def / sdef / sd` + `talent`（基础天赋文本）
+ `extras[]`（4 条，每条 `{name, text}`）。

UI 侧（角色选择页、解锁日志）**直接读这张表**渲染天赋说明：
`src/engine.js:1990` 的解锁日志用 `CHARACTERS[actor.char].extras[index].name`，
客户端 `index.html:3357` 的 `const extras = c.extras.map(...)` 同源。

→ **"数值与文案层"已经是数据驱动的**，"加卡/加状态"不需要改逻辑，这个范式在本项目已被验证。

### 1.2 真正硬编码的部分

**能力实现散落为 32 处按角色 id 的分支**，例如：

```js
const jinRate = attacker.char === "今在" && attacker.unlocked[2] ? .5 : 1;
buyActionCost: (p.char === "重剑" && p.unlocked[0] && actionId === "attack" ? 1 : 0)
(magic && unit.char === "植物" && unit.unlocked[0] ? .25 : 0)
if (attacker.char === "奏" && attacker.unlocked[0] && getStatus(attacker, "yinshi")) { … }
```

由此产生三个成本：

1. **加角色贵**：不是"加一条数据"，而是要在引擎里新增若干分支。
2. **改技能会漏改**：文案在 `CHARACTERS.extras`（表里），实现散落在引擎 if 分支里，
   同一技能**两处独立维护**；漏改即出现"文案写 +10 兵力、代码是 +8"这类不一致。
3. **调平衡要先读代码**：魔数内联在算式中，例：`.25 / .5 / .05 / .1 / 0.02`、
   `6% MHP`、`+7 双攻`、`+10 兵力`、`+3 cost`。改一个数值还要确认它没有别处共用。

### 1.3 缺失的工程前提

`test/` 目录为空 —— `package.json` 声明的 `npm test → node test/engine.test.js` **并不存在**。
在没有任何引擎回归测试的前提下改造 32 个分支，无法证明行为未变。

## 2. 目标：分层数据化（不是"全部配置化"）

> **不做什么**：不把游戏逻辑写成通用配置/DSL。像"第一击击杀后不再结算第二击"、
> "cost 继承至多两层"、"s.def 至多降低 10 个百分点"这类条件，用数据描述会变成
> 难读难调的迷你 DSL，可调试性反而下降。目标是**参数与触发点解耦**，不是逻辑配置化。

| 层 | 内容 | 现状 |
| --- | --- | --- |
| L1 数值层 | `mhp/atk/sp/def/sdef/sd` | ✅ 已是表 |
| L2 能力层 | 每个角色 5 条能力：`{id, name, text, params, trigger, tier}` | ❌ 只有文案 |
| L3 触发点层 | 引擎只保留触发点，按角色查能力表再分发 | ❌ 32 处 `char ===` 分支 |
| L4 文案层 | 单一来源，UI 与日志读同一份 | ⚠️ 文案与实现双写 |

### 2.1 目标结构（示意）

```js
// L2：能力表（与 CHARACTERS 同级，可独立导出）
const CHARACTER_ABILITIES = {
  "植物": [
    { id: "plant-magic", tier: 0, trigger: "onAttack", name: "法术转化",
      text: "攻击伤害转变为法伤，使用 sp 与目标 s.def 结算。", params: {} },
    { id: "plant-lifesteal", tier: 1, trigger: "onDamageDealt", name: "法术汲取",
      text: "法伤 +25%，获得 40% 吸血。", params: { magicBonus: .25, lifesteal: .40 } },
    { id: "plant-shield", tier: 2, trigger: "onHeal", name: "生机护盾",
      text: "实际回复量每累计满 10 HP，获得 10 盾。",
      params: { healPerShield: 10, shieldAmount: 10, sdefCut: .02, sdefCutMax: .10 } }
  ],
  "今在": [ /* … */ ], "奏": [ /* … */ ], "重剑": [ /* … */ ]
};

// L3：触发点（引擎里只剩这一层）
function runTrigger(state, trigger, ctx) {
  const owner = ctx.unit;
  const list = CHARACTER_ABILITIES[owner.char] || [];
  for (const ab of list) {
    if (ab.trigger !== trigger) continue;
    if (ab.tier > 0 && !owner.unlocked[ab.tier - 1]) continue;
    const p = ab.params || {};
    if (ab.id === "plant-lifesteal") { ctx.magicBonus += p.magicBonus; ctx.lifesteal = p.lifesteal; }
    // …其余能力各自一个 handler
  }
}
```

要点：
- **文案与参数同源**：`text` 与 `params` 写在同一条能力定义里，杜绝双写。
- **数值全部可调**：改 `.25`、`40%`、`6%` 这类平衡参数只改表。
- **加角色**：新增一条 `CHARACTER_ABILITIES[新角色]` + `CHARACTERS[新角色]` 数值，逻辑零改动。
- **触发点集合保持小而稳**：`onAttack / onDamageDealt / onDamaged / onTurnStart / onTurnEnd /
  onKill / onUnlock / onExchange / onSpend` 等，数量控制在 10 个以内。

## 3. 实施顺序（每阶段独立可交付、可回退）

### 阶段 0：补引擎行为快照测试（前置，不可跳过）

- 新建 `test/engine.test.js`（补上 `package.json` 已声明但缺失的文件）
- 手段：固定随机源 → 跑若干条脚本化对局（各角色组合、各阶段覆盖）→
  导出每一步的完整状态快照（JSON）
- 验收：快照文件入库，作为**行为基线**

### 阶段 1：参数收口 + 文案合并（收益最大，风险最低）

- 把散落的魔数上提到 `CHARACTERS` / 能力表，**逻辑分支一行不改**
- 把 `extras[].text` 与能力定义合并为单一来源
- 验收：**快照逐字段一致** + `tests/test-online-2v2.py` 双端完整对局通过

### 阶段 2：触发点重构（结构手术）

- 把 32 处 `char ===` 分支收敛为"触发点 + 能力 handler"
- 验收：**快照逐字段一致** + 端到端回归 + 人工对局复核

## 4. 工程保障

- 引擎由 `scripts/extract-engine.js` 从 `index.html` 自动抽取，
  客户端与服务端**共用同一份** `src/engine.js`，天然不存在两边漂移
- 改客户端后必须执行 `node scripts/sync-client.js`（同步 `web/` + 重抽引擎）
- 端到端回归：`tests/test-online-2v2.py`（双浏览器完整对局 + 投影校验 + 结算落库）、
  `tests/verify-package.sh`（解压即跑）、`tests/verify-stats-modes.sh`

## 5. 影响面

| 文件 | 阶段 1 | 阶段 2 |
| --- | --- | --- |
| `index.html`（引擎源，`CHARACTERS` 与引擎逻辑区） | ✅ 主要改动面 | ✅ 主要改动面 |
| `src/engine.js` | 由抽取脚本生成 | 同左 |
| `src/rooms.js` / `src/project.js` / `src/server.js` | ❌ 不受影响 | ❌ 不受影响 |
| 客户端 UI | 仅文案来源跟随 | 同左 |
| `test/engine.test.js` | ✅ 新增 | ✅ 扩展 |
