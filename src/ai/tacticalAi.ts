/**
 * HoMM4 六边形战术 AI 总调度入口（纯逻辑，零视图依赖，单步耗时 < 15ms）
 *
 * 子系统职责拆分：
 * - `types.ts`：三档难度能力矩阵（寻常 / 精锐 / 宗师）与五系阵营战术性格
 * - `threatMap.ts`：角色威胁画像、英雄战斗/魔法前顶判据与 1 回合危险热力图
 * - `spellEvaluator.ts`：全 150 法术统一效用评估、腰带秘药与专属符卡决策
 * - `combatEvaluator.ts`：切射手/法师优先级、贴脸锁远程、多格全扫/吐息与控场保睡
 * - `planning.ts`：高阶 WAIT 节奏规划、后排安全走位、高台拉扯与卡位 DEFEND
 */

import { isEngagedInMelee, type CombatContentCatalog } from '@core/combatEngine';
import type { BattleState, CombatCommand } from '@core/types';
import { getOniThrowDamage, getThrowLandings } from '@core/combat/displacement';
import { getFootprintHexes, hexDistance, minHexSetDistance, offsetToAxial } from '@core/hex';
import { unitVisibleTo } from '@core/spells/stealth';
import { evaluateBestAttackAction } from './combatEvaluator';
import { evaluateBestMoveOrDefend, evaluateTacticalWait, planOmamoriGuard } from './planning';
import {
  evaluateBestSpellAction,
  evaluateHeroPotionCommand,
  evaluateSpellCardAction,
} from './spellEvaluator';
import { buildBattlefieldIntel } from './threatMap';
import {
  AI_DIFFICULTY_PROFILES,
  type ScoredAiCommand,
  type TacticalAiOptions,
} from './types';

export { isFrontlineCombatHero } from './threatMap';
export {
  AI_DIFFICULTY_META,
  AI_DIFFICULTY_PROFILES,
  FACTION_PERSONALITIES,
  type AiDifficulty,
  type AiDifficultyMeta,
  type AiDifficultyProfile,
  type FactionPersonality,
  type TacticalAiOptions,
} from './types';

/**
 * 为当前活跃单位计算最优战术指令（默认采用最高级宗师档，兼容全部既有调用方）
 */
export function chooseTacticalAiCommand(
  state: BattleState,
  catalog: CombatContentCatalog,
  options?: TacticalAiOptions,
): CombatCommand | null {
  if (state.phase !== 'active' || !state.activeUnitId) return null;
  const unit = state.units[state.activeUnitId];
  if (!unit || unit.status !== 'alive') return null;

  if (state.pendingOniThrow) {
    const target = state.units[state.pendingOniThrow.targetId];
    const impactDamage = getOniThrowDamage(state.pendingOniThrow.damage);
    let best: Extract<CombatCommand, { type: 'THROW' }> = { type: 'THROW', unitId: unit.id };
    let highest = 0;
    for (const pos of getThrowLandings(state, unit, target)) {
      let score = 0;
      for (const other of Object.values(state.units)) {
        if (other.id === unit.id || other.status !== 'alive' || other.statusEffects.sanctuary || !unitVisibleTo(state, other, unit.side)) continue;
        if (other !== target && minHexSetDistance([pos], getFootprintHexes(other.pos, other.footprint)) > 1) continue;
        score += (other.side === unit.side ? -1 : 1) * Math.min(impactDamage,
          (other.count - 1) * other.baseStats.maxHp + other.currentHp);
      }
      if (score > highest) { highest = score; best = { type: 'THROW', unitId: unit.id, to: pos }; }
    }
    return best;
  }
  const profile = AI_DIFFICULTY_PROFILES[options?.difficulty ?? 'master'];
  const intel = buildBattlefieldIntel(state, unit, catalog, profile);
  if (!intel.enemies.length) {
    if (!Object.values(state.units).some(enemy => enemy.side !== unit.side && enemy.status === 'alive')) return null;
    // 整个敌阵隐蔽时朝战场中部巡查，搜索方向只取决于轮次与己方阵营。
    const lane = [0.5, 0.25, 0.75][Math.floor((state.round - 1) / 3) % 3];
    const goal = offsetToAxial(Math.floor(state.mapWidth * (unit.side === 'left' ? 0.65 : 0.35)), Math.floor(state.mapHeight * lane));
    let best = unit.pos;
    for (const key of intel.getActiveReachable().costs.keys()) {
      const tile = state.tiles[key];
      if (tile && hexDistance(tile, goal) < hexDistance(best, goal)) best = tile;
    }
    return best === unit.pos ? { type: 'DEFEND', unitId: unit.id } : { type: 'MOVE', unitId: unit.id, to: { q: best.q, r: best.r } };
  }

  // 1. 英雄腰带秘药免费动作（不消耗本回合行动权，每名英雄每回合限用 1 次）
  const potionCmd = evaluateHeroPotionCommand(state, unit, intel, catalog);
  if (potionCmd) {
    return potionCmd;
  }

  // 2. 在同一把效用标尺上横评：专属符卡 / 全 150 战斗法术 / 直接攻击 / 战术等待
  const guard = planOmamoriGuard(state, unit, intel, catalog);
  const attackAction = evaluateBestAttackAction(state, unit, intel, catalog, guard);
  if (intel.starfall?.mustLeave || state.pendingPostSpellActionUnitId === unit.id) {
    // 需要躲避落星或在施法后继续行动时，优先从可用落点攻击，否则选择走位或结束行动。
    if (attackAction && attackAction.score > 0) return attackAction.command;
    return evaluateBestMoveOrDefend(state, unit, intel, catalog);
  }
  const spellCardAction = evaluateSpellCardAction(state, unit, intel, catalog);
  const spellAction = !guard || guard.canActFrom(unit.pos) ? evaluateBestSpellAction(state, unit, intel, catalog) : null;
  if (guard) {
    if (spellAction && spellAction.score > Math.max(0, attackAction?.score ?? 0)) return spellAction.command;
    return attackAction && attackAction.score > 0 ? attackAction.command : guard.command;
  }
  // 孤军英雄双方都无法射击时，优先用已有的攻击机会决斗。
  const duelOpponent = intel.enemies.length === 1 ? intel.enemies[0] : undefined;
  if (unit.kind === 'hero' && intel.allies.length === 1 && duelOpponent?.kind === 'hero' &&
      !intel.activeProfile.isUnpinnedRanged && !intel.getProfile(duelOpponent.id)?.isUnpinnedRanged && attackAction) {
    const spellCmd = spellAction?.command;
    if (spellAction && spellCmd?.type === 'CAST_SPELL' && catalog.spells[spellCmd.spellId]?.damageBase && spellAction.score > attackAction.score) return spellCmd;
    if (spellCardAction?.command.type === 'DECLARE_SPELL_CARD' && spellCardAction.command.targetHex && spellCardAction.score > attackAction.score) return spellCardAction.command;
    return attackAction.command;
  }
  const waitAction = evaluateTacticalWait(
    state,
    unit,
    intel,
    spellAction,
    attackAction,
    spellCardAction,
  );

  const candidates: ScoredAiCommand[] = [];
  if (spellCardAction) candidates.push(spellCardAction);
  if (spellAction) candidates.push(spellAction);
  // 攻击只有在净收益不是灾难性送头时才进入直选池（残局已贴身僵持的近战兵种主动搏命，避免无限对峙）
  const attackFloor = unit.kind === 'creature' && isEngagedInMelee(state, unit) && state.round >= 8 ? -95 : -20;
  if (attackAction && attackAction.score > attackFloor) candidates.push(attackAction);
  if (waitAction && state.controlledPuppetId !== unit.id) candidates.push(waitAction);

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].command;
  }

  // 3. 当前无高价值出手时，执行智能走位（后排保命高台 / 射手拉扯 / 突击切后排）或卡位防御
  return evaluateBestMoveOrDefend(state, unit, intel, catalog);
}
