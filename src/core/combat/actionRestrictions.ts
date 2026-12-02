import { computeUnitStats } from '../modifiers';
import { unitVisibleTo } from '../spells/stealth';
import type { BattleState, BattleUnit } from '../types';
import type { CombatContentCatalog } from './types';

interface ActionRestriction {
  label: string;
  reason: string;
}

export function getPeaceRestriction(unit: BattleUnit): ActionRestriction | null {
  const rounds = unit.statusEffects?.songOfPeaceRounds ?? 0;
  if (rounds <= 0) return null;
  return {
    label: '镇魂神乐',
    reason: `「镇魂神乐」剩余 ${rounds} 回合，无法主动攻击、施法或宣言符卡，受伤即解除。`,
  };
}

export function getSilenceRounds(state: BattleState): number {
  return Math.max(0, (state.battleSpellFlags.silenceEndsAtRound ?? 0) - state.round);
}

export function getCastingRestriction(state: BattleState, unit: BattleUnit): ActionRestriction | null {
  if (getSilenceRounds(state)) {
    return { label: '万法归一', reason: `全场禁法，第 ${state.battleSpellFlags.silenceEndsAtRound} 轮开始时恢复施法与符卡宣言。` };
  }
  return getPeaceRestriction(unit);
}

/** 针对指定敌军的主动攻击限制，近战与远程共用。 */
export function getAttackStatusRestriction(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  catalog: CombatContentCatalog,
): ActionRestriction | null {
  const peace = getPeaceRestriction(attacker);
  if (peace) return peace;
  if (!unitVisibleTo(state, defender, attacker.side)) return { label: '目标不可见', reason: '无法指定潜行中的敌军。' };
  if (defender.statusEffects?.sanctuary) {
    return { label: '目标受净域保护', reason: '目标隐于「常世净域」，不可被攻击。' };
  }
  const rounds = attacker.statusEffects?.cowardiceRounds ?? 0;
  if (rounds <= 0) return null;
  const totalHp = (unit: BattleUnit) =>
    (unit.count - 1) * computeUnitStats(unit, state, catalog).maxHp + unit.currentHp;
  const ownHp = totalHp(attacker);
  const targetHp = totalHp(defender);
  if (targetHp <= ownHp) return null;
  return {
    label: '畏惧之瞳',
    reason: `「畏惧之瞳」剩余 ${rounds} 回合。目标总生命 ${targetHp} 高于自身 ${ownHp}，只能攻击总生命不高于自身的敌军。`,
  };
}

export function isRangedSealed(unit: BattleUnit): boolean {
  return Boolean(unit.abilities.noRanged || unit.statusEffects?.fearShotSeal);
}

export function getRangedSealLabel(unit: BattleUnit): string {
  if (unit.statusEffects?.fearShotSeal && !unit.abilities.noRanged) return '死灵恐惧';
  return unit.statusEffects?.grantedAbilities?.includes('noRanged') ? '忘却弹幕' : '射击封印';
}
