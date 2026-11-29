/** 秘法师射击可附加的负面效果，供命中判定和状态说明共用。 */
export const ARCANE_HEXES = {
  curse: { name: '厄祟缠身', spellId: 'death_curse', description: '每次攻击按单兵伤害区间的最低值结算。' },
  weakness: { name: '幽冥蚀力', spellId: 'death_weakness', description: '造成的战斗伤害降低 25%。' },
  misfortune: { name: '厄运流转', spellId: 'chaos_misfortune', description: '幸运降低 10 点。' },
} as const;

export type ArcaneHex = keyof typeof ARCANE_HEXES;

export const ARCANE_HEX_DURATION_ROUNDS = 3;
