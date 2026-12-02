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
    description: '寄宿古宅灵脉的招福妖童，自带极高幸运与「影遁潜行」，更能施放「因幡鸿运」将好运洒向友军。',
    flavor: '“只要宅子里还住着她，今天抽签多半就是大吉。”',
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
    description: '出身玄武之泽的豪迈河童众，身板结实且士气高昂，高歌「神乐欢欣」即可令友军斗志倍增！',
    flavor: '“头顶的碟子千万别干——当然，拿黄瓜来慰劳也很管用。”',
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
    description: '由青岚疾风凝结的高速元素精魂，御空「飞行」且具「虚无体质」，刀箭袭来皆如斩入空风、物理防御倍增！',
    flavor: '“抓不住、劈不实，顺便还能帮你吹乱对面整整齐齐的队形。”',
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
    description: '远古山岩凝聚的沉重元素守护者，虽步履缓重，却凭巍峨铁壁护甲与 50% 高额魔抗屹立阵前不动摇。',
    flavor: '“走得慢不是缺点，反正对面撞上来一样得崩掉两颗牙。”',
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
    description: '自地底业焰升腾的飞行元素精魂，天生「炽焰抗性」与「无限弹药」，坐拥「无限远程反击」令敌方射手不敢轻举妄动！',
    flavor: '“谁敢朝它放冷箭，就做好收一串火星回礼的准备吧。”',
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
    description: '深山灵泉化形的施法元素精魂，天生「寒冰抗性」且灵力丰沛，精通极寒冰瀑、时计缓流、幽冥蚀力与泥沼陷地。',
    flavor: '“平时温顺得像一汪山泉，惹急了就能把整条路泡成泥潭。”',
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
    description: '扎根战场的巨型妖植，虽步履难移，却能「无视障碍射击」漫天棘刺，命中活体更必附「虚弱攻击」令敌军战力大减！',
    flavor: '“花田主人嘱咐过：只管远远欣赏，千万别踩进它的射程。”',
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
    description: '执掌妖怪之山疾风威压的巅峰大天狗，兼具极速「飞行」与「先攻」，近战必以「天狗风缚」死死锁住强敌！',
    flavor: '“团扇一挥狂风大作，连逃跑的借口都被吹到山脚下了。”',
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
