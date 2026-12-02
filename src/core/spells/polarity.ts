import type { SpellCardDef, SpellDef, SpellSpecialEffect } from '../types';

export type SpellPolarityKind = 'damage' | 'heal' | 'buff' | 'debuff' | 'utility';

/** 专项术式按主要玩法归类。法强计算可能借用伤害或治疗基数，选格也可能影响敌军。 */
const EFFECT_POLARITY = {
  // 直接、延迟或持续削减生命
  holy_word: 'damage',
  holy_shout: 'damage',
  banish: 'damage',
  life_drain: 'damage',
  hand_of_death: 'damage',
  buff_seal: 'damage',
  poison: 'damage',
  plague: 'damage',
  sparks: 'damage',
  fire_ring: 'damage',
  armageddon: 'damage',
  chain_lightning: 'damage',
  disintegrate: 'damage',
  wasp_swarm: 'damage',
  starfall: 'damage',
  red_star_ram: 'damage',
  corpse_lantern: 'damage',
  orbital_laser: 'damage',
  hundred_rend_slash: 'damage',
  spirit_detonation: 'damage',

  // 治疗、修缮与补员
  regeneration: 'heal',
  divine_intervention: 'heal',
  sacrifice: 'heal',
  field_repair: 'heal',
  puppet_repair: 'heal',
  puppet_recycle: 'heal',

  // 强化、庇护与友军触发型附魔
  bless: 'buff',
  mass_bless: 'buff',
  defender: 'buff',
  heavenly_shield: 'buff',
  martyr: 'buff',
  retribution: 'buff',
  prayer: 'buff',
  guardian_angel: 'buff',
  sanctuary: 'buff',
  ward_single: 'buff',
  ward_mass: 'buff',
  blur: 'buff',
  mass_blur: 'buff',
  precision: 'buff',
  mass_precision: 'buff',
  flight: 'buff',
  pain_mirror: 'buff',
  aura_of_fear: 'buff',
  vampiric_touch: 'buff',
  bloodlust: 'buff',
  mass_bloodlust: 'buff',
  fire_aura: 'buff',
  slayer: 'buff',
  mass_slayer: 'buff',
  first_strike: 'buff',
  mass_first_strike: 'buff',
  mana_flare: 'buff',
  magic_mirror: 'buff',
  cat_reflexes: 'buff',
  mana_overload: 'buff',
  shadow_veil: 'buff',
  graze_ember: 'buff',
  soul_slash: 'buff',
  war_blood_sacrifice: 'buff',
  terrain_walk: 'buff',
  giant_strength: 'buff',
  dragon_strength: 'buff',
  anti_magic: 'buff',
  rabbit_transform: 'buff',
  shide_ward: 'buff',
  kagura_wind_dance: 'buff',
  heavy_industry_link: 'buff',
  module_overclock: 'buff',
  bell_bond: 'buff',
  farewell: 'buff',

  // 削弱、控制与敌方触发型诅咒
  curse: 'debuff',
  mass_curse: 'debuff',
  song_of_peace: 'debuff',
  cowardice: 'debuff',
  power_drain: 'debuff',
  forgetfulness: 'debuff',
  berserk: 'debuff',
  blind: 'debuff',
  hypnotize: 'debuff',
  unholy_song: 'debuff',
  magic_leech: 'debuff',
  confusion: 'debuff',
  cloud_of_confusion: 'debuff',
  spell_shackle: 'debuff',
  spider_web: 'debuff',

  // 操纵位置和行动、驱散、造物与战场布置
  exorcism: 'utility',
  mass_exorcism: 'utility',
  cancellation: 'utility',
  mass_cancellation: 'utility',
  dispel: 'utility',
  mass_dispel: 'utility',
  universal_silence: 'utility',
  steal_enchantment: 'utility',
  steal_all_enchantments: 'utility',
  displacement: 'utility',
  teleport: 'utility',
  create_illusion: 'utility',
  phantom_image: 'utility',
  raise_undead: 'utility',
  animate_dead: 'utility',
  death_call: 'utility',
  summon_creature: 'utility',
  hell_windmill: 'utility',
  quicksand: 'utility',
  necromancy_ward: 'utility',
  yesterday_anchor: 'utility',
  rift_mirror: 'utility',
  raise_platform: 'utility',
  kagura_encore_dance: 'utility',
  emp_mine: 'utility',
  deflector_wall: 'utility',
  ferry_boundary: 'utility',
  raise_steeds: 'utility',
  puppet_control: 'utility',
  puppet_recall: 'utility',
  puppet_swap: 'utility',
  adventure_only: 'utility',
} satisfies Record<Exclude<SpellSpecialEffect, 'standard'>, SpellPolarityKind>;

/** 标准术式直接读取它在战斗中施加的效果。 */
export function classifySpellPolarity(spell: SpellDef): SpellPolarityKind {
  if (spell.isAdventureOnly || spell.targetType === 'adventure') return 'utility';
  if (spell.specialEffect && spell.specialEffect !== 'standard') return EFFECT_POLARITY[spell.specialEffect];
  if (spell.damageBase) return 'damage';
  if (spell.healBase || spell.reviveBase) return 'heal';
  if (spell.debuffModifiers?.length) return 'debuff';
  if (spell.buffModifiers?.length) return 'buff';
  return 'utility';
}

/** 专属符卡优先按主攻效果分类，再区分领域强化与压制。 */
export function classifySpellCardPolarity(card: SpellCardDef): SpellPolarityKind {
  if (card.damageBase) return 'damage';
  if (card.fieldAura?.allyModifiers.length) return 'buff';
  if (card.fieldAura?.enemyModifiers.length) return 'debuff';
  return 'utility';
}
