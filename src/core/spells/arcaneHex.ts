import { FATIGUE_ROUNDS } from './deathMagic';
/** 秘法师射击可附加的负面效果，供命中判定和状态说明共用。 */
export const ARCANE_HEXES = {
  curse: { name: '厄祟缠身', spellId: 'death_curse', description: '每次攻击按单兵伤害区间的最低值结算。' },
  weakness: { name: '幽冥蚀力', spellId: 'death_weakness', description: '造成的战斗伤害降低 25%。' },
  misfortune: { name: '厄运流转', spellId: 'chaos_misfortune', description: '幸运降低 10 点。' },
} as const;

export type ArcaneHex = keyof typeof ARCANE_HEXES;

export const ARCANE_HEX_DURATION_ROUNDS = 3;
export const ARCANE_POISON_ROUNDS = 5;
export const ARCANE_SHOT_DAMAGE_MULTIPLIER = 1.15;

export const ARCANE_SHOT_EFFECTS = {
  ...ARCANE_HEXES,
  ray: { spellId: 'death_disrupting_ray' },
  confusion: { spellId: 'chaos_confusion' },
  sparks: { spellId: 'chaos_sparks' },
  poison: { spellId: 'death_poison' },
  fatigue: { spellId: 'death_fatigue' },
  sorrow: { spellId: 'death_sorrow' },
} as const;

export const ARCANE_SHOT_POOL = Object.keys(ARCANE_SHOT_EFFECTS) as (keyof typeof ARCANE_SHOT_EFFECTS)[];
export const ARCANE_SHOT_DESCRIPTION =
  `射击命中追加本次物伤 25% 的魔法伤害，并等概率触发九种效果之一。厄祟缠身、幽冥蚀力、厄运流转、腐骨阴线和彼岸悲歌持续 ${ARCANE_HEX_DURATION_ROUNDS} 轮，冥雾倦怠持续 ${FATIGUE_ROUNDS} 轮。迷乱魔雾使目标跳过一次行动。星尘迸裂波及受击者及其周围 2 格内的敌军。铃兰剧毒立即造成毒伤，并持续 ${ARCANE_POISON_ROUNDS} 轮。星尘和剧毒威力为同兵力施法的 ${Math.round(ARCANE_SHOT_DAMAGE_MULTIPLIER * 100)}%。`;
