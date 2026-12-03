/**
 * 东方专属兵种术式、招牌兼容法术与英雄专属符卡宣言数据表
 */

import { LONG_SPELL_RANGE, STANDARD_SPELL_RANGE } from './ranges';
import { PUPPET_SWAP_ARMOR_PIERCE_PERCENT, PUPPET_SWAP_REDUCTION_PERCENT } from '@core/modifiers';
import { PUPPET_RECYCLE_PERCENT } from '@core/spells/puppets';
import { FERRY_LINE_LIMIT, FERRY_LINE_MIN } from '@core/spells/ferryBoundary';
import { NATURE_SPELL_COPY } from '../spellCopy/nature';
import { CREATURE_SPELL_NAMES } from '@core/spells/titles';
import type { SpellCardDef, SpellDef } from '@core/types';
import { CHAOS_SPELL_COPY } from '../spellCopy/chaos';
import { ORDER_SPELL_COPY } from '../spellCopy/order';
import { DEATH_SPELL_COPY } from '../spellCopy/death';
import { LIFE_SPELL_COPY } from '../spellCopy/life';
import { DISINTEGRATE_POWER, FIRE_BOLT_BASE } from './chaos';

/** 东方专属兵种术式与经典兼容法术 */
export const TOUHOU_EXTRA_SPELLS: Record<string, SpellDef> = {
  caller_summon_air: {
    id: 'caller_summon_air', ...CREATURE_SPELL_NAMES.caller_summon_air, alignment: 'nature', level: 3, manaCost: 6,
    range: 10, fixedRange: true, ignoreLos: true, targetType: 'hex_empty', isCreatureOnly: true,
    specialEffect: 'summon_creature', summonTemplateId: 'summon_air_elemental', vfxKey: 'caller_summon_air', description: NATURE_SPELL_COPY.caller_summon_air.effect,
  },
  caller_summon_fire: {
    id: 'caller_summon_fire', ...CREATURE_SPELL_NAMES.caller_summon_fire, alignment: 'nature', level: 3, manaCost: 6,
    range: 10, fixedRange: true, ignoreLos: true, targetType: 'hex_empty', isCreatureOnly: true,
    specialEffect: 'summon_creature', summonTemplateId: 'summon_fire_elemental', vfxKey: 'caller_summon_fire', description: NATURE_SPELL_COPY.caller_summon_fire.effect,
  },
  caller_summon_water: {
    id: 'caller_summon_water', ...CREATURE_SPELL_NAMES.caller_summon_water, alignment: 'nature', level: 3, manaCost: 6,
    range: 10, fixedRange: true, ignoreLos: true, targetType: 'hex_empty', isCreatureOnly: true,
    specialEffect: 'summon_creature', summonTemplateId: 'summon_water_elemental', vfxKey: 'caller_summon_water', description: NATURE_SPELL_COPY.caller_summon_water.effect,
  },
  caller_summon_earth: {
    id: 'caller_summon_earth', ...CREATURE_SPELL_NAMES.caller_summon_earth, alignment: 'nature', level: 3, manaCost: 7,
    range: 10, fixedRange: true, ignoreLos: true, targetType: 'hex_empty', isCreatureOnly: true,
    specialEffect: 'summon_creature', summonTemplateId: 'summon_earth_elemental', vfxKey: 'caller_summon_earth', description: NATURE_SPELL_COPY.caller_summon_earth.effect,
  },
  caller_summon_treant: {
    id: 'caller_summon_treant', ...CREATURE_SPELL_NAMES.caller_summon_treant, alignment: 'nature', level: 3, manaCost: 6,
    range: 10, fixedRange: true, ignoreLos: true, targetType: 'hex_empty', isCreatureOnly: true,
    specialEffect: 'summon_creature', summonTemplateId: 'kudzu_treant', vfxKey: 'caller_summon_treant', description: NATURE_SPELL_COPY.caller_summon_treant.effect,
  },
  caller_summon_waspwort: {
    id: 'caller_summon_waspwort', ...CREATURE_SPELL_NAMES.caller_summon_waspwort, alignment: 'nature', level: 3, manaCost: 6,
    range: 10, fixedRange: true, ignoreLos: true, targetType: 'hex_empty', isCreatureOnly: true,
    specialEffect: 'summon_creature', summonTemplateId: 'summon_waspwort', vfxKey: 'caller_summon_waspwort', description: NATURE_SPELL_COPY.caller_summon_waspwort.effect,
  },
  spirit_detonation: {
    id: 'spirit_detonation', ...CREATURE_SPELL_NAMES.spirit_detonation, alignment: 'nature', level: 4, manaCost: 5,
    range: 12, fixedRange: true, ignoreLos: true, targetType: 'ally_unit', aoeRadius: 2, isCreatureOnly: true,
    specialEffect: 'spirit_detonation', vfxKey: 'spirit_detonation', description: NATURE_SPELL_COPY.spirit_detonation.effect,
  },
  shide_ward: {
    id: 'shide_ward', ...CREATURE_SPELL_NAMES.shide_ward, alignment: 'life', level: 1, manaCost: 3,
    range: 5, fixedRange: true, targetType: 'ally_unit', specialEffect: 'shide_ward', isCreatureOnly: true, ignoreLos: true,
    buffDuration: 2, vfxKey: 'shide_ward', description: LIFE_SPELL_COPY.shide_ward.effect,
  },
  hundred_rend_slash: {
    id: 'hundred_rend_slash', ...CREATURE_SPELL_NAMES.hundred_rend_slash, alignment: 'life', level: 2, manaCost: 3,
    range: 1, fixedRange: true, targetType: 'hex_aoe', specialEffect: 'hundred_rend_slash', isCreatureOnly: true, ignoreLos: true,
    vfxKey: 'hundred_rend_slash', description: LIFE_SPELL_COPY.hundred_rend_slash.effect,
  },
  kagura_wind_dance: {
    id: 'kagura_wind_dance', ...CREATURE_SPELL_NAMES.kagura_wind_dance, alignment: 'life', level: 3, manaCost: 4,
    range: 0, fixedRange: true, targetType: 'self', specialEffect: 'kagura_wind_dance', isCreatureOnly: true, ignoreLos: true,
    aoeRadius: 2, buffDuration: 2, vfxKey: 'kagura_wind_dance', description: LIFE_SPELL_COPY.kagura_wind_dance.effect,
  },
  kagura_encore_dance: {
    id: 'kagura_encore_dance', ...CREATURE_SPELL_NAMES.kagura_encore_dance, alignment: 'life', level: 3, manaCost: 6,
    range: 8, fixedRange: true, targetType: 'ally_unit', specialEffect: 'kagura_encore_dance', isCreatureOnly: true, ignoreLos: true,
    vfxKey: 'kagura_encore_dance', description: LIFE_SPELL_COPY.kagura_encore_dance.effect,
  },
  field_repair: {
    id: 'field_repair', ...CREATURE_SPELL_NAMES.field_repair, alignment: 'order', level: 3, manaCost: 4,
    range: 4, fixedRange: true, targetType: 'ally_unit', specialEffect: 'field_repair', isCreatureOnly: true, ignoreLos: true,
    vfxKey: 'field_repair', description: ORDER_SPELL_COPY.field_repair.effect,
  },
  emp_mine: {
    id: 'emp_mine', ...CREATURE_SPELL_NAMES.emp_mine, alignment: 'order', level: 3, manaCost: 5,
    range: 8, fixedRange: true, targetType: 'hex_trap', specialEffect: 'emp_mine', isCreatureOnly: true, ignoreLos: true,
    isLightningSpell: true, vfxKey: 'emp_mine', description: ORDER_SPELL_COPY.emp_mine.effect,
  },
  deflector_wall: {
    id: 'deflector_wall', ...CREATURE_SPELL_NAMES.deflector_wall, alignment: 'order', level: 3, manaCost: 4,
    range: 10, fixedRange: true, targetType: 'hex_path', specialEffect: 'deflector_wall', isCreatureOnly: true, ignoreLos: true,
    vfxKey: 'deflector_wall', description: ORDER_SPELL_COPY.deflector_wall.effect,
  },
  heavy_industry_link: {
    id: 'heavy_industry_link', ...CREATURE_SPELL_NAMES.heavy_industry_link, alignment: 'order', level: 3, manaCost: 6,
    range: 0, fixedRange: true, targetType: 'self', specialEffect: 'heavy_industry_link', isCreatureOnly: true, ignoreLos: true, massScope: 'all_allies', buffDuration: 3,
    vfxKey: 'heavy_industry_link', description: ORDER_SPELL_COPY.heavy_industry_link.effect,
  },
  module_overclock: {
    id: 'module_overclock', ...CREATURE_SPELL_NAMES.module_overclock, alignment: 'order', level: 4, manaCost: 5,
    range: 0, fixedRange: true, targetType: 'ally_unit', specialEffect: 'module_overclock', isCreatureOnly: true, ignoreLos: true, buffDuration: 3,
    vfxKey: 'module_overclock', description: ORDER_SPELL_COPY.module_overclock.effect,
  },
  orbital_laser: {
    id: 'orbital_laser', ...CREATURE_SPELL_NAMES.orbital_laser, alignment: 'order', level: 4, manaCost: 10,
    range: 0, fixedRange: true, targetType: 'hex_aoe', specialEffect: 'orbital_laser', isCreatureOnly: true, ignoreLos: true, aoeRadius: 1, damageBase: 96, damageSpellPowerFactor: 1,
    vfxKey: 'orbital_laser', description: ORDER_SPELL_COPY.orbital_laser.effect,
  },
  ferry_boundary: {
    id: 'ferry_boundary', ...CREATURE_SPELL_NAMES.ferry_boundary, alignment: 'death', level: 2, manaCost: 4,
    range: 11, fixedRange: true, targetType: 'hex_path', specialEffect: 'ferry_boundary', isCreatureOnly: true,
    ignoreLos: true, vfxKey: 'ferry_boundary', description: `连续划过 ${FERRY_LINE_MIN} 至 ${FERRY_LINE_LIMIT} 格，留下持续两轮的界限。非死亡系部队越界后，防御与魔抗减半，布界者对其增伤 50%，直至该部队下次行动结束。飞行和强制位移都会触发越界，瞬移可避开界限。`,
  },
  raise_steeds: {
    id: 'raise_steeds', ...CREATURE_SPELL_NAMES.raise_steeds, alignment: 'death', level: 4, manaCost: 12,
    range: 2, fixedRange: true, targetType: 'corpse_unit', specialEffect: 'raise_steeds', isCreatureOnly: true,
    ignoreLos: true, vfxKey: 'soul_rise', description: '落马后消耗附近一处有效残骸的生命，等量恢复整队马血，重新获得骑乘移速与冲锋。',
  },
  spider_web: {
    id: 'spider_web', ...CREATURE_SPELL_NAMES.spider_web, alignment: 'might', level: 2, manaCost: 3,
    range: 5, fixedRange: true, targetType: 'enemy_unit', specialEffect: 'spider_web', isCreatureOnly: true,
    vfxKey: 'death_curse', description: '束缚 5 格内的敌军，直到其下次行动结束。目标无法移动，可以射击和施法，射击伤害降低 35%。',
  },
  puppet_control: {
    id: 'puppet_control', ...CREATURE_SPELL_NAMES.puppet_control, alignment: 'chaos', level: 3, manaCost: 0,
    range: 0, targetType: 'ally_unit', specialEffect: 'puppet_control', ignoreLos: true, isCreatureOnly: true,
    vfxKey: 'order_bless', description: '让一队友军人形代大师行动。此次行动伤害与防御提高 50%，无视目标 30% 防御，主动近战时敌方无法反击。每队人形每轮限一次。',
  },
  puppet_recall: {
    id: 'puppet_recall', ...CREATURE_SPELL_NAMES.puppet_recall, alignment: 'chaos', level: 2, manaCost: 0,
    range: 0, targetType: 'ally_unit', specialEffect: 'puppet_recall', ignoreLos: true, isCreatureOnly: true,
    vfxKey: 'order_bless', description: '从全图召回一队友军人形至大师身后，正后方受阻时落在侧后方。人形保留自己的行动。',
  },
  puppet_swap: {
    id: 'puppet_swap', ...CREATURE_SPELL_NAMES.puppet_swap, alignment: 'chaos', level: 2, manaCost: 4,
    range: 0, targetType: 'ally_unit', specialEffect: 'puppet_swap', ignoreLos: true, isCreatureOnly: true,
    vfxKey: 'order_bless', description: `与全图任意一队友军人形换位，随后仅可移动或攻击一次。至大师下次常规行动开始，受到的伤害降低 ${PUPPET_SWAP_REDUCTION_PERCENT}%，攻击和反击均无视 ${PUPPET_SWAP_ARMOR_PIERCE_PERCENT}% 防御。`,
  },
  puppet_repair: {
    id: 'puppet_repair', ...CREATURE_SPELL_NAMES.puppet_repair, alignment: 'chaos', level: 2, manaCost: 4,
    range: 0, ignoreLos: true, targetType: 'ally_unit', specialEffect: 'puppet_repair', isCreatureOnly: true,
    vfxKey: 'life_heal', description: '无视距离与遮挡，修复一队存活的友军人形，并补回损毁的人形。',
  },
  puppet_recycle: {
    id: 'puppet_recycle', ...CREATURE_SPELL_NAMES.puppet_recycle, alignment: 'chaos', level: 2, manaCost: 4,
    range: 0, ignoreLos: true, targetType: 'ally_unit', specialEffect: 'puppet_recycle', isCreatureOnly: true,
    vfxKey: 'life_heal', description: `无视距离与遮挡，回收一整队友军人形，以其剩余总生命的 ${PUPPET_RECYCLE_PERCENT}% 治疗大师，可补回减员。随后仅可移动或攻击一次。`,
  },
  puppet_summon: {
    id: 'puppet_summon', ...CREATURE_SPELL_NAMES.puppet_summon, alignment: 'chaos', level: 3, manaCost: 6,
    range: 10, targetType: 'hex_empty', specialEffect: 'summon_creature', summonTemplateId: 'mobile_doll',
    ignoreLos: true, isCreatureOnly: true, vfxKey: 'star_burst', description: '召来数只机动人形，受丝线加护，并与同类召唤人形合队。',
  },
  puppet_summon_armed: {
    id: 'puppet_summon_armed', ...CREATURE_SPELL_NAMES.puppet_summon_armed, alignment: 'chaos', level: 3, manaCost: 6,
    range: 10, targetType: 'hex_empty', specialEffect: 'summon_creature', summonTemplateId: 'hourai_doll',
    ignoreLos: true, isCreatureOnly: true, vfxKey: 'star_burst', description: '召来数只武装人形，受丝线加护，并与同类召唤人形合队。',
  },
  life_soul_slash: {
    id: 'life_soul_slash', name: '封魔斩魂', spellCardPrefix: '斩符', alignment: 'life', level: 4, manaCost: 8,
    targetType: 'self', range: 0, ignoreLos: true, massScope: 'all_allies', buffDuration: 5,
    specialEffect: 'soul_slash', vfxKey: 'holy_ward',
    summary: LIFE_SPELL_COPY.life_soul_slash.summary, description: LIFE_SPELL_COPY.life_soul_slash.effect,
  },
  chaos_red_star_ram: {
    id: 'chaos_red_star_ram', name: '赤星叩关', spellCardPrefix: '炮符', alignment: 'chaos', level: 3, manaCost: 5,
    targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE, damageBase: FIRE_BOLT_BASE, isFireSpell: true, specialEffect: 'red_star_ram', vfxKey: 'marisa_bolt',
    summary: CHAOS_SPELL_COPY.chaos_red_star_ram.summary, description: CHAOS_SPELL_COPY.chaos_red_star_ram.effect,
  },
  life_bell_bond: {
    id: 'life_bell_bond', name: '缘结双铃', spellCardPrefix: '缘符', alignment: 'life', level: 2, manaCost: 3,
    targetType: 'ally_to_ally', range: STANDARD_SPELL_RANGE, ignoreLos: true, specialEffect: 'bell_bond', vfxKey: 'holy_heal',
    buffDuration: 4, healBase: 18, summary: LIFE_SPELL_COPY.life_bell_bond.summary,
    description: LIFE_SPELL_COPY.life_bell_bond.effect,
  },
  death_corpse_lantern: {
    id: 'death_corpse_lantern', name: '尸灯·蝶葬', spellCardPrefix: '蝶符', alignment: 'death', level: 3, manaCost: 5,
    targetType: 'corpse_unit', range: STANDARD_SPELL_RANGE, ignoreLos: true, aoeRadius: 2, ...DISINTEGRATE_POWER,
    specialEffect: 'corpse_lantern', vfxKey: 'soul_rise', summary: DEATH_SPELL_COPY.death_corpse_lantern.summary,
    description: DEATH_SPELL_COPY.death_corpse_lantern.effect,
  },
  death_universal_silence: {
    id: 'death_universal_silence', name: '万法归一', spellCardPrefix: '寂符', alignment: 'death', level: 5, manaCost: 12,
    targetType: 'self', range: 0, ignoreLos: true, debuffDuration: 2, specialEffect: 'universal_silence', vfxKey: 'death_curse',
    summary: DEATH_SPELL_COPY.death_universal_silence.summary, description: DEATH_SPELL_COPY.death_universal_silence.effect,
  },
  death_break_enchantment: {
    id: 'death_break_enchantment', name: '破万法', spellCardPrefix: '断符', alignment: 'death', level: 4, manaCost: 8,
    targetType: 'enemy_unit', range: 8, fixedRange: true, damageBase: 45, damageSpellPowerFactor: 0.6,
    debuffDuration: 2, specialEffect: 'buff_seal', vfxKey: 'death_curse',
    description: DEATH_SPELL_COPY.death_break_enchantment.effect,
  },
  death_farewell: {
    id: 'death_farewell', name: '亡者谢幕', spellCardPrefix: '丧符', alignment: 'death', level: 3, manaCost: 5,
    targetType: 'ally_unit', range: STANDARD_SPELL_RANGE, buffDuration: 5, specialEffect: 'farewell', vfxKey: 'soul_rise',
    summary: DEATH_SPELL_COPY.death_farewell.summary,
    description: DEATH_SPELL_COPY.death_farewell.effect,
  },
  order_yesterday_anchor: {
    id: 'order_yesterday_anchor', name: '昨日坐标', spellCardPrefix: '刻符', alignment: 'order', level: 3, manaCost: 5,
    targetType: 'ally_unit', range: STANDARD_SPELL_RANGE, specialEffect: 'yesterday_anchor', vfxKey: 'order_slow',
    summary: ORDER_SPELL_COPY.order_yesterday_anchor.summary,
    description: ORDER_SPELL_COPY.order_yesterday_anchor.effect,
  },
  order_raise_platform: {
    id: 'order_raise_platform', name: '高台平起', spellCardPrefix: '筑符', alignment: 'order', level: 2, manaCost: 3,
    targetType: 'hex_aoe', range: 10, fixedRange: true, ignoreLos: true, aoeRadius: 1, specialEffect: 'raise_platform', vfxKey: 'quake',
    summary: ORDER_SPELL_COPY.order_raise_platform.summary, description: ORDER_SPELL_COPY.order_raise_platform.effect,
  },
  order_absolute_zero: {
    id: 'order_absolute_zero', name: '绝对零度', spellCardPrefix: '冻符', alignment: 'order', level: 4, manaCost: 8,
    targetType: 'hex_aoe', range: STANDARD_SPELL_RANGE, aoeRadius: 2, damageBase: 36, damageSpellPowerFactor: 0.57,
    isColdSpell: true, freezeChance: 0.45, debuffDuration: 1, specialEffect: 'standard', vfxKey: 'frost_nova',
    summary: ORDER_SPELL_COPY.order_absolute_zero.summary, description: ORDER_SPELL_COPY.order_absolute_zero.effect,
  },
  order_rift_mirror: {
    id: 'order_rift_mirror', name: '隙间折镜', spellCardPrefix: '镜符', alignment: 'order', level: 3, manaCost: 5,
    targetType: 'hex_empty', range: 12, ignoreLos: true, buffDuration: 2, specialEffect: 'rift_mirror', vfxKey: 'order_slow',
    summary: ORDER_SPELL_COPY.order_rift_mirror.summary,
    description: ORDER_SPELL_COPY.order_rift_mirror.effect,
  },
  life_ward: {
    id: 'life_ward',
    name: '博丽护身结界',
    spellCardPrefix: '结界',
    alignment: 'life',
    level: 2,
    manaCost: 8,
    targetType: 'ally_unit',
    range: STANDARD_SPELL_RANGE,
    buffDuration: 3,
    buffModifiers: [
      { stat: 'defense', mode: 'percent', value: 0.3, sourceName: '结界·博丽护身结界', spellPolarity: 'positive' },
      { stat: 'grazeChance', mode: 'flat', value: 0.18, sourceName: '结界·博丽护身结界', spellPolarity: 'positive' },
    ],
    vfxKey: 'holy_ward',
    description: '生命系 2 级术式：赋予友方单位 3 回合护甲 +30% 与擦弹 +18%。',
  },
  life_exorcism_orb: {
    id: 'life_exorcism_orb',
    name: '阴阳封魔弹',
    spellCardPrefix: '灵符',
    alignment: 'life',
    level: 2,
    manaCost: 7,
    targetType: 'enemy_unit',
    range: STANDARD_SPELL_RANGE,
    damageBase: 26,
    vfxKey: 'reimu_orb',
    description: '生命系 2 级术式：发射追踪封魔灵弹，对暗系、不死、死亡系与混沌系目标伤害额外 +35%。',
  },
  life_resurrection: {
    id: 'life_resurrection',
    name: '博丽返魂苏生',
    spellCardPrefix: '苏生',
    alignment: 'life',
    level: 4,
    manaCost: 10,
    targetType: 'ally_unit',
    range: LONG_SPELL_RANGE,
    reviveBase: 90,
    vfxKey: 'holy_heal',
    description: '生命系 4 级神术：令已减员的活体友军重新苏生阵亡兵力（上限为初始满编人数），满员时转为强力治疗。',
  },
  chaos_star_bolt: {
    id: 'chaos_star_bolt',
    name: '星屑魔矢',
    spellCardPrefix: '星符',
    alignment: 'chaos',
    level: 1,
    manaCost: 6,
    targetType: 'enemy_unit',
    range: STANDARD_SPELL_RANGE,
    damageBase: 28,
    vfxKey: 'marisa_bolt',
    description: '混沌系 1 级术式：轰出高爆发星光射线，精准打击单个目标。',
  },
  chaos_hell_windmill: {
    id: 'chaos_hell_windmill', name: '地狱风车', spellCardPrefix: '轮符', alignment: 'chaos', level: 3, manaCost: 5,
    targetType: 'hex_aoe', range: 0, ignoreLos: true, aoeRadius: 2, specialEffect: 'hell_windmill', vfxKey: 'star_burst',
    summary: CHAOS_SPELL_COPY.chaos_hell_windmill.summary, description: CHAOS_SPELL_COPY.chaos_hell_windmill.effect,
  },
  chaos_shadow_veil: {
    id: 'chaos_shadow_veil', name: '影遁潜行', spellCardPrefix: '影符', alignment: 'chaos', level: 3, manaCost: 5,
    targetType: 'ally_unit', range: 17, fixedRange: true, buffDuration: 5, specialEffect: 'shadow_veil', vfxKey: 'star_burst',
    summary: CHAOS_SPELL_COPY.chaos_shadow_veil.summary, description: CHAOS_SPELL_COPY.chaos_shadow_veil.effect,
  },
  chaos_mana_overload: {
    id: 'chaos_mana_overload', name: '魔力过载', spellCardPrefix: '炉符', alignment: 'chaos', level: 3, manaCost: 5,
    targetType: 'ally_unit', range: STANDARD_SPELL_RANGE, ignoreLos: true, buffDuration: 3, specialEffect: 'mana_overload', vfxKey: 'star_burst',
    summary: CHAOS_SPELL_COPY.chaos_mana_overload.summary, description: CHAOS_SPELL_COPY.chaos_mana_overload.effect,
  },
  chaos_graze_ember: {
    id: 'chaos_graze_ember', name: '擦火还礼', spellCardPrefix: '火鼠', alignment: 'chaos', level: 2, manaCost: 3,
    targetType: 'ally_unit', range: STANDARD_SPELL_RANGE, ignoreLos: true, buffDuration: 3, specialEffect: 'graze_ember', vfxKey: 'marisa_bolt',
    summary: CHAOS_SPELL_COPY.chaos_graze_ember.summary, description: CHAOS_SPELL_COPY.chaos_graze_ember.effect,
  },
  chaos_starfall: {
    id: 'chaos_starfall', name: '灭世天罚', spellCardPrefix: '终符', enName: 'Doomfall',
    alignment: 'chaos', level: 5, manaCost: 12, targetType: 'hex_aoe', range: 22, fixedRange: true, ignoreLos: true,
    aoeRadius: 4, damageBase: 94, damageSpellPowerFactor: 1.1, vfxKey: 'star_burst', specialEffect: 'starfall',
    summary: CHAOS_SPELL_COPY.chaos_starfall.summary, description: CHAOS_SPELL_COPY.chaos_starfall.effect,
  },
  chaos_meteor_burst: {
    id: 'chaos_meteor_burst',
    name: '星火连弹',
    spellCardPrefix: '恋符',
    alignment: 'chaos',
    level: 3,
    manaCost: 11,
    targetType: 'hex_aoe',
    range: STANDARD_SPELL_RANGE,
    aoeRadius: 1,
    damageBase: 26,
    rearSplashFactor: 0.5,
    isFireSpell: true,
    vfxKey: 'star_burst',
    description: '轰击目标格及周围 1 格内的敌军。主爆炸击中敌军后，沿来弹方向在爆区后方 2×2 格内向一支额外敌军弹射一次，造成 50% 火焰伤害。',
  },
  nature_haste: {
    id: 'nature_haste',
    name: '妖怪山疾风',
    spellCardPrefix: '风符',
    alignment: 'nature',
    level: 1,
    manaCost: 5,
    targetType: 'ally_unit',
    range: STANDARD_SPELL_RANGE,
    buffDuration: 2,
    buffModifiers: [
      { stat: 'speed', mode: 'flat', value: 2, sourceName: '风符·妖怪山疾风', spellPolarity: 'positive' },
      { stat: 'initiative', mode: 'flat', value: 2, sourceName: '风符·妖怪山疾风', spellPolarity: 'positive' },
    ],
    vfxKey: 'nature_haste',
    description: '自然系 1 级术式：赋予友军疾风加护，移动力与先手主动性 +2。',
  },
  order_rabbit_transform: {
    id: 'order_rabbit_transform',
    name: '兔化',
    spellCardPrefix: '兔符',
    enName: 'Lunar Hare Form',
    alignment: 'order',
    level: 1,
    manaCost: 99,
    targetType: 'self',
    range: 0,
    ignoreLos: true,
    isCreatureOnly: true,
    specialEffect: 'rabbit_transform',
    vfxKey: 'order_rabbit_transform',
    description: '竹林妖怪兔专属自用变身术：消耗 99 MP 化作月光白兔真身，获得「先攻」且自身位移距离、先手主动与擦弹率各提升 50%，持续 2 回合（含施法本回合共 3 回合）。',
  },
  death_summon_ice_demon: {
    id: 'death_summon_ice_demon',
    name: '深渊冰魔召唤',
    spellCardPrefix: '魔召',
    enName: 'Summon Ice Demons',
    alignment: 'death',
    level: 3,
    manaCost: 8,
    targetType: 'hex_empty',
    range: 12,
    ignoreLos: true,
    isCreatureOnly: true,
    summonTemplateId: 'abyss_ice_demon',
    specialEffect: 'summon_creature',
    vfxKey: 'death_curse',
    description: DEATH_SPELL_COPY.death_summon_ice_demon.effect,
  },
};

/** 东方英雄专属符卡宣言 */
export const SPELL_CARDS: Record<string, SpellCardDef> = {
  reimu_fantasy_nature: {
    id: 'reimu_fantasy_nature',
    name: '灵符「梦想天生」',
    subtitle: 'Dream Seal · 博丽大结界展开',
    ownerHeroDefId: 'hero_reimu',
    alignment: 'life',
    manaCost: 12,
    chargeCost: 100,
    targetType: 'field_self',
    fieldAura: {
      id: 'aura_fantasy_nature',
      name: '结界领域「梦想天生」',
      durationRounds: 3,
      themeColor: '#e64c65',
      accentColor: '#ffe08a',
      pattern: 'yin_yang',
      allyModifiers: [
        { stat: 'grazeChance', mode: 'flat', value: 0.25, sourceName: '符卡领域·梦想天生' },
        { stat: 'defense', mode: 'percent', value: 0.25, sourceName: '符卡领域·梦想天生' },
        { stat: 'luck', mode: 'flat', value: 2, sourceName: '符卡领域·梦想天生' },
      ],
      enemyModifiers: [
        { stat: 'attack', mode: 'percent', value: -0.15, sourceName: '符卡威压·梦想天生' },
      ],
    },
    vfxKey: 'spellcard_reimu',
    description:
      '宣言专属符卡！盘面展开朱金阴阳大结界（持续 3 回合）：全队擦弹 +25%、护甲 +25%、幸运 +2，压制敌方攻击 -15%，并为全队小幅恢复生命。',
  },

  marisa_master_spark: {
    id: 'marisa_master_spark',
    name: '恋符「极限火花」',
    subtitle: 'Master Spark · 八卦魔炮贯通',
    ownerHeroDefId: 'hero_marisa',
    alignment: 'chaos',
    manaCost: 14,
    chargeCost: 100,
    targetType: 'hex_line',
    lineLength: 21,
    lineWidth: 2,
    damageBase: 96,
    fieldAura: {
      id: 'aura_master_spark',
      name: '星尘余晖「极彩魔域」',
      durationRounds: 2,
      themeColor: '#f6c945',
      accentColor: '#ff6d4d',
      pattern: 'hakke_star',
      allyModifiers: [
        { stat: 'attack', mode: 'percent', value: 0.2, sourceName: '符卡领域·极彩魔域' },
        { stat: 'spellPower', mode: 'flat', value: 4, sourceName: '符卡领域·极彩魔域' },
      ],
      enemyModifiers: [
        { stat: 'defense', mode: 'percent', value: -0.15, sourceName: '符卡焦灼·极彩魔域' },
      ],
    },
    vfxKey: 'spellcard_marisa',
    description:
      '宣言专属符卡！沿指定方向发射宽 2 格、长 21 格的极彩魔炮，轰击路径上的全部敌军，并在盘面留下 2 回合八卦星辉领域（我方攻击 +20%、法强 +4）。',
  },

  eirin_astronomical_entombing: {
    id: 'eirin_astronomical_entombing',
    name: '秘术「天文密葬法」',
    subtitle: 'Astronomical Entombing · 月都伪月星阵展开',
    ownerHeroDefId: 'hero_eirin',
    alignment: 'order',
    manaCost: 13,
    chargeCost: 100,
    targetType: 'field_self',
    fieldAura: {
      id: 'aura_astronomical_entombing',
      name: '伪月领域「天文密葬法」',
      durationRounds: 3,
      themeColor: '#5c8cff',
      accentColor: '#e6f0ff',
      pattern: 'lunar_astrolabe',
      allyModifiers: [
        { stat: 'spellPower', mode: 'flat', value: 3, sourceName: '符卡领域·天文密葬法' },
        { stat: 'defense', mode: 'percent', value: 0.18, sourceName: '符卡领域·天文密葬法' },
        { stat: 'magicResistance', mode: 'flat', value: 0.12, sourceName: '符卡领域·天文密葬法' },
      ],
      enemyModifiers: [
        { stat: 'initiative', mode: 'flat', value: -2, sourceName: '符卡星滞·天文密葬法' },
        { stat: 'speed', mode: 'flat', value: -1, sourceName: '符卡星滞·天文密葬法' },
      ],
    },
    vfxKey: 'spellcard_reimu',
    description:
      '宣言专属符卡！于战场天穹铺展月都星轨密葬大阵（持续 3 回合）：我方全军法强 +3、护甲 +18%、魔抗 +12%，敌军主动性 -2、移速 -1，并同时回复全队活体生命与施法单位 4 点灵力。',
  },

  remilia_gungnir: {
    id: 'remilia_gungnir',
    name: '神枪「冈格尼尔之枪」',
    subtitle: 'Spear the Gungnir · 鲜红幼月贯通',
    ownerHeroDefId: 'hero_remilia',
    alignment: 'death',
    manaCost: 13,
    chargeCost: 100,
    targetType: 'hex_line',
    lineLength: 14,
    damageBase: 92,
    fieldAura: {
      id: 'aura_scarlet_moon',
      name: '红雾领域「鲜红不夜城」',
      durationRounds: 3,
      themeColor: '#d92659',
      accentColor: '#ff9eb8',
      pattern: 'scarlet_moon',
      allyModifiers: [
        { stat: 'attack', mode: 'percent', value: 0.15, sourceName: '符卡领域·鲜红不夜城' },
        { stat: 'grazeChance', mode: 'flat', value: 0.12, sourceName: '符卡领域·鲜红不夜城' },
        { stat: 'luck', mode: 'flat', value: 2, sourceName: '符卡领域·鲜红不夜城' },
      ],
      enemyModifiers: [
        { stat: 'defense', mode: 'percent', value: -0.15, sourceName: '符卡红雾·鲜红不夜城' },
      ],
    },
    vfxKey: 'spellcard_marisa',
    description:
      '宣言专属符卡！投掷必中鲜红神枪贯穿 14 格六边形敌军并按总伤 30%（上限 75）汲取自身生命，同时展开 3 回合红雾领域（我方攻击 +15%、擦弹 +12%、幸运 +2，敌方防御 -15%）。',
  },

  yuugi_big_four_step: {
    id: 'yuugi_big_four_step',
    name: '怪力乱神「三步必杀」',
    subtitle: 'Three Steps of Destruction · 旧都鬼王震地贯通',
    ownerHeroDefId: 'hero_yuugi',
    alignment: 'might',
    manaCost: 0,
    chargeCost: 100,
    targetType: 'hex_line',
    lineLength: 10,
    damageBase: 108,
    fieldAura: {
      id: 'aura_oni_banquet',
      name: '武艺领域「大江山豪宴」',
      durationRounds: 3,
      themeColor: '#e87a3e',
      accentColor: '#ffd95a',
      pattern: 'hakke_star',
      allyModifiers: [
        { stat: 'attack', mode: 'percent', value: 0.2, sourceName: '符卡领域·大江山豪宴' },
        { stat: 'defense', mode: 'percent', value: 0.1, sourceName: '符卡领域·大江山豪宴' },
        { stat: 'morale', mode: 'flat', value: 2, sourceName: '符卡领域·大江山豪宴' },
      ],
      enemyModifiers: [
        { stat: 'defense', mode: 'percent', value: -0.15, sourceName: '符卡震慑·大江山豪宴' },
      ],
    },
    vfxKey: 'spellcard_marisa',
    description:
      '零灵力消耗宣言专属体术符卡！沿指定方向轰出贯穿 10 格的鬼神震地物理冲击，无视魔法免疫与魔抗，并在盘面展开 3 回合大江山豪宴领域，令我方攻击 +20%、防御 +10%、士气 +2 且敌方防御 -15%。',
  },

  kasen_dragon_roar: {
    id: 'kasen_dragon_roar',
    name: '龙符「龙神之怒」',
    subtitle: 'Dragon Roar · 翠岚仙龙呼啸贯通',
    ownerHeroDefId: 'hero_kasen',
    alignment: 'nature',
    manaCost: 13,
    chargeCost: 100,
    targetType: 'hex_line',
    lineLength: 12,
    damageBase: 94,
    fieldAura: {
      id: 'aura_emerald_hermitage',
      name: '仙境领域「翠岚灵境」',
      durationRounds: 3,
      themeColor: '#48c78e',
      accentColor: '#ffe082',
      pattern: 'yin_yang',
      allyModifiers: [
        { stat: 'defense', mode: 'percent', value: 0.18, sourceName: '符卡领域·翠岚灵境' },
        { stat: 'speed', mode: 'flat', value: 1, sourceName: '符卡领域·翠岚灵境' },
        { stat: 'initiative', mode: 'flat', value: 2, sourceName: '符卡领域·翠岚灵境' },
        { stat: 'luck', mode: 'flat', value: 2, sourceName: '符卡领域·翠岚灵境' },
      ],
      enemyModifiers: [
        { stat: 'initiative', mode: 'flat', value: -2, sourceName: '符卡岚压·翠岚灵境' },
      ],
    },
    vfxKey: 'spellcard_marisa',
    description:
      '宣言专属符卡！呼唤仙界青龙沿指定方向贯穿 12 格冲击路径全部敌军，并在盘面展开 3 回合翠岚灵境领域，令我方全军防御 +18%、移动 +1、先手 +2、幸运 +2，压制敌方先手 -2。',
  },
};
