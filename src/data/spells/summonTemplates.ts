/**
 * 自然召请共可唤来 8 种城镇兵种、4 种山林生物与 4 种元素。
 */

import type { CreatureDefinition } from '@core/types';
import { NATURE_CREATURES } from '../factions/nature/creatures';

/** 旧编队使用的召唤编号对应的正式城镇兵种。 */
export const LEGACY_NATURE_SUMMON_IDS = {
  summon_sprite: 'nature_sprite',
  summon_wolf: 'nature_white_wolf',
  summon_elf: 'nature_wind_ranger',
  summon_white_tiger: 'nature_tiger_spirit',
  summon_griffin: 'nature_sky_eagle',
  summon_unicorn: 'nature_bai_ze',
  summon_faerie_dragon: 'nature_faerie_spirit',
  summon_phoenix: 'nature_phoenix',
} as const;

/** 自然召请专属的 4 种山林生物与 4 种元素，也供战场预设编队使用。 */
export const NATURE_SUMMON_ONLY_CREATURES: Record<string, CreatureDefinition> = {
  summon_leprechaun: {
    id: 'summon_leprechaun',
    name: '座敷童子',
    tier: 1,
    alignment: 'nature',
    footprint: '1x1',
    description: '自然 1 阶召请福童：寄宿古宅灵脉的招福妖童，自带极高幸运、影遁潜行并可施放「因幡鸿运」。',
    baseStats: {
      attack: 11, defense: 11, minDamage: 2, maxDamage: 4, maxHp: 13,
      speed: 6, initiative: 10, range: 1, ammo: 0, morale: 2, luck: 5, magicResistance: 0.05, grazeChance: 0.05,
      spellPower: 2, maxMana: 8,
    },
    abilities: { stealth: true, spellcaster: true },
    knownSpellIds: ['nature_fortune'],
    voxelBlueprintId: 'creature_nature_leprechaun',
    themeColor: '#8ae89c',
    accentColor: '#ffe466',
  },
  summon_satyr: {
    id: 'summon_satyr',
    name: '溪谷河童',
    tier: 2,
    alignment: 'nature',
    footprint: '1x1',
    description: '自然 2 阶召请妖怪：玄武之泽的豪迈河童众，身板结实且可施放「神乐欢欣」振奋友军士气。',
    baseStats: {
      attack: 14, defense: 14, minDamage: 6, maxDamage: 10, maxHp: 38,
      speed: 6, initiative: 10, range: 1, ammo: 0, morale: 3, luck: 1, magicResistance: 0.05, grazeChance: 0.05,
      spellPower: 2, maxMana: 8,
    },
    abilities: { spellcaster: true },
    knownSpellIds: ['life_mirth'],
    voxelBlueprintId: 'creature_nature_satyr',
    themeColor: '#7be098',
    accentColor: '#f5d273',
  },
  summon_air_elemental: {
    id: 'summon_air_elemental',
    name: '青岚风灵',
    tier: 3,
    alignment: 'nature',
    footprint: '1x1',
    description: '自然 3 阶元素精魂：由青岚疾风凝结的高速风灵，具备飞行、元素体质与「虚无体质」（物防 +100%）。',
    baseStats: {
      attack: 16, defense: 20, minDamage: 15, maxDamage: 20, maxHp: 70,
      speed: 10, initiative: 14, range: 1, ammo: 0, morale: 0, luck: 1, magicResistance: 0.05, grazeChance: 0.05,
    },
    abilities: { flying: true, elemental: true, insubstantial: true },
    voxelBlueprintId: 'creature_nature_air_elem',
    themeColor: '#9cecff',
    accentColor: '#ffffff',
  },
  summon_earth_elemental: {
    id: 'summon_earth_elemental',
    name: '磐岳岩灵',
    tier: 3,
    alignment: 'nature',
    footprint: '2x2',
    description: '自然 3 阶元素精魂：远古山岩凝聚的沉重守护者，坐拥高额护甲与 50% 魔法抗性。',
    baseStats: {
      attack: 20, defense: 23, minDamage: 16, maxDamage: 22, maxHp: 105,
      speed: 3, initiative: 6, range: 1, ammo: 0, morale: 0, luck: 0, magicResistance: 0.5, grazeChance: 0.05,
    },
    abilities: { elemental: true },
    voxelBlueprintId: 'creature_nature_earth_elem',
    themeColor: '#9e9072',
    accentColor: '#7be8a8',
  },
  summon_fire_elemental: {
    id: 'summon_fire_elemental',
    name: '业火炎灵',
    tier: 3,
    alignment: 'nature',
    footprint: '1x2',
    description: '地底业焰化成的飞行元素，身具炽焰抗性，以无限弹药的烈焰弹幕攻击，擅长无限远程反击。',
    baseStats: {
      attack: 17, defense: 16, minDamage: 16, maxDamage: 21, maxHp: 66,
      speed: 5, initiative: 11, range: 11, ammo: 0, morale: 0, luck: 1, magicResistance: 0.05, grazeChance: 0.05,
    },
    abilities: { ranged: true, flying: true, unlimitedShots: true, unlimitedRangedRetaliation: true, fireResistant: true, elemental: true },
    voxelBlueprintId: 'creature_nature_fire_elem',
    themeColor: '#ff7033',
    accentColor: '#ffe066',
  },
  summon_water_elemental: {
    id: 'summon_water_elemental',
    name: '沧澜水灵',
    tier: 3,
    alignment: 'nature',
    footprint: '1x2',
    description: '自然 3 阶元素精魂：深山灵泉化成的近战施法精魂，拥有 26 MP、寒冰抗性与元素体质，精通极寒冰瀑、时计缓流、幽冥蚀力与泥沼陷地。',
    baseStats: {
      attack: 11, defense: 15, minDamage: 9, maxDamage: 11, maxHp: 55,
      speed: 6, initiative: 10, range: 1, ammo: 0, morale: 0, luck: 1, magicResistance: 0.05, grazeChance: 0.05,
      spellPower: 7, maxMana: 26,
    },
    abilities: { coldResistant: true, elemental: true, spellcaster: true },
    knownSpellIds: ['order_ice_bolt', 'order_slow', 'death_weakness', 'nature_quicksand'],
    voxelBlueprintId: 'creature_nature_water_elem',
    themeColor: '#52b8ff',
    accentColor: '#c2f0ff',
  },
  summon_waspwort: {
    id: 'summon_waspwort',
    name: '荆棘妖花',
    tier: 3,
    alignment: 'nature',
    footprint: '1x2',
    description: '自然 3 阶召请妖植：扎根战场的固定妖花（移动力 1），可无视障碍物发射远程荆棘花刺，命中活体必触发「虚弱攻击」（4 回合伤害 -25%）。',
    baseStats: {
      attack: 19, defense: 17, minDamage: 17, maxDamage: 23, maxHp: 65,
      speed: 1, initiative: 10, range: 15, ammo: 18, morale: 0, luck: 1, magicResistance: 0.05, grazeChance: 0.05,
    },
    abilities: { ranged: true, noObstaclePenalty: true, weaknessOnHit: true },
    voxelBlueprintId: 'creature_nature_waspwort',
    themeColor: '#78e652',
    accentColor: '#ffeb66',
  },
  summon_mantis: {
    id: 'summon_mantis',
    name: '大天狗',
    tier: 4,
    alignment: 'nature',
    footprint: '1x2',
    description: '自然 4 阶终极召请：1×2 妖怪之山巅峰大天狗，兼具 12 速「飞行」、「先攻」与近战必触发的「天狗风缚」定身压制！',
    baseStats: {
      attack: 28, defense: 25, minDamage: 34, maxDamage: 55, maxHp: 215,
      speed: 12, initiative: 15, range: 1, ammo: 0, morale: 2, luck: 2, magicResistance: 0.05, grazeChance: 0.05,
    },
    abilities: { flying: true, firstStrike: true, bindOnHit: true },
    voxelBlueprintId: 'creature_nature_tengu',
    themeColor: '#36465c',
    accentColor: '#ff6e66',
  },
};

/** 兼容旧模板编号的查询入口，城镇生物直接引用正式定义。 */
export const H4_SUMMON_TEMPLATES: Record<string, CreatureDefinition> = {
  ...NATURE_SUMMON_ONLY_CREATURES,
  ...Object.fromEntries(Object.entries(LEGACY_NATURE_SUMMON_IDS).map(
    ([oldId, townId]) => [oldId, NATURE_CREATURES[townId]],
  )),
};
