/**
 * 自然派系常规法术与双修恶魔召唤的文案
 */

import { DEMON_SUMMON_SPELLS } from '../spells/demonSummons';
import type { SpellCopyEntry } from './types';

export const NATURE_SPELL_COPY: Record<string, SpellCopyEntry> = {
  ...Object.fromEntries(DEMON_SUMMON_SPELLS.map((spell) => [
    spell.id, { summary: spell.summary, effect: spell.description },
  ])),
  caller_summon_air: { summary: '', effect: '唤来青岚风灵，与已有同类召唤物合队。' },
  caller_summon_earth: { summary: '', effect: '唤来磐岳岩灵，与已有同类召唤物合队。' },
  caller_summon_water: { summary: '', effect: '唤来沧澜水灵，与已有同类召唤物合队。' },
  caller_summon_fire: { summary: '', effect: '唤来业火炎灵，与已有同类召唤物合队。' },
  caller_summon_treant: { summary: '', effect: '唤来葛藤树精，与已有同类召唤物合队。' },
  caller_summon_waspwort: { summary: '', effect: '唤来荆棘妖花，与已有同类召唤物合队。' },
  spirit_detonation: {
    summary: '令万灵归还地脉，在原地迸发。',
    effect: '消耗一队友军自然召唤物或元素，以其剩余生命震伤两格内的敌人。风灵击退两格，炎灵增伤并留下余烬，水灵缓敌疗友，岩灵使敌人定身。',
  },
  nature_pathfinding: {
    summary: '令军团畅行险峰山林的行军术。',
    effect: '仅限战略大地图使用，消除军团经过崎岖地形时的移动惩罚。',
  },
  nature_speed: {
    summary: '借自妖怪之山的天狗团扇疾风。',
    effect: '使一名友军的移动力与先手主动性各提升 3 点，持续 5 回合。',
    flavor: '“报纸还没印好，天狗已经飞过整座山头了。”',
  },
  nature_stoneskin: {
    summary: '凝聚山岩地脉之气的护体术。',
    effect: '使一名友军的近战与远程防御提升 25%，持续 6 回合。',
  },
  nature_summon_sprite: {
    summary: '自翠岚林间唤来的轻盈小妖精群。',
    effect: '在指定空地召请一队小妖精，具备飞行与不受反击特技。',
  },
  nature_summon_wolf: {
    summary: '巡守妖怪之山的迅猛白狼哨群。',
    effect: '在指定空地召请一队白狼哨，具备双重攻击特技。',
  },
  nature_summon_leprechaun: {
    summary: '寄宿古宅灵脉的招福座敷童子。',
    effect: '在指定空地召请一队座敷童子，具备高幸运、潜行与因幡鸿运施法能力。',
  },
  nature_terrain_walk: {
    summary: '令脚步轻捷如履平地的山林秘法。',
    effect: '使一名友军穿越竹林、泥沼等复杂地形时不再减速。',
  },
  nature_fortune: {
    summary: '来自迷途竹林幸运兔的鸿运加持。',
    effect: '使一名友军幸运提升 10 点，持续 5 回合，提高幸运暴击与幸运护身触发概率。',
    flavor: '“幸运兔的祝福很灵验，前提是别踩进她挖的陷阱。”',
  },
  nature_giant_strength: {
    summary: '灌注鬼王怪力的体魄强化术。',
    effect: '使一名友军的生命上限与攻击伤害各提升 25%。',
  },
  nature_quicksand: {
    summary: '隐伏于战场地面之下的流沙泥沼。',
    effect: '按住并拖动，在射程内绘制一条连续泥沼，松开施放。基础 2 格，英雄每 3 点法强或兵队每 3 名现员增加 1 格。陆行单位踏入即停步，在泥中可继续移动，完全离开后再次进入才会停步。',
  },
  nature_snake_strike: {
    summary: '如守矢白蛇出击般迅猛的先手加护。',
    effect: '赋予一名友军先攻特技直至战斗结束。',
  },
  nature_summon_elf: {
    summary: '御风张弓的翠岚灵境风神游侠。',
    effect: '在指定空地召请一队风神游侠，具备远程双重连射与无视障碍物特技。',
  },
  nature_summon_satyr: {
    summary: '出身玄武之泽的豪迈溪谷河童。',
    effect: '在指定空地召请一队高士气溪谷河童，并可施放神乐欢欣鼓舞友军。',
  },
  nature_summon_white_tiger: {
    summary: '驰骋雪岭的迅捷仙山虎灵兽。',
    effect: '在指定空地召请一队虎灵兽，具备先攻特技。',
  },
  nature_wasp_swarm: {
    summary: '自夜色草丛涌出的暗夜妖虫群。',
    effect: '对一名活体敌军造成伤害，并使其丧失下一次行动回合。',
  },
  nature_anti_magic: {
    summary: '隔绝一切灵力波纹的无魔绝域。',
    effect: '赋予一名友军全魔法免疫直至战斗结束，免疫一切敌我法术。',
    flavor: '“无论诅咒还是祝福，统统挡在结界之外。”',
  },
  nature_mass_speed: {
    summary: '席卷山谷的鸦天狗暴风。',
    effect: '使全队非魔免友军的移动力与先手主动性各提升 3 点，持续 5 回合。',
  },
  nature_necromancy_ward: {
    summary: '生机盎然的净土封冥结界。',
    effect: '本场战斗内全面封印所有招魂与反魂起尸类法术。',
  },
  nature_summon_air_elemental: {
    summary: '由青岚疾风凝结的高速风灵。',
    effect: '在指定空地召请一队青岚风灵元素，具备飞行、元素体质与虚无体质，承受物理攻击时有效防御翻倍。',
  },
  nature_summon_earth_elemental: {
    summary: '由远古巨岩塑形的重装山岳守护者。',
    effect: '在指定空地召请一队磐岳岩灵元素，具备高额防御与 50% 魔法抗性。',
  },
  nature_summon_fire_elemental: {
    summary: '由地底业焰化成的炽烈灵体。',
    effect: '召请一队业火炎灵，拥有飞行、炽焰抗性、无限弹药与无限远程反击。',
  },
  nature_summon_water_elemental: {
    summary: '由深山灵泉凝聚的施法水灵。',
    effect: '在指定空地召请一队沧澜水灵元素，具备寒冰抗性并可施放极寒冰瀑、时计缓流、幽冥蚀力与泥沼陷地。',
  },
  nature_mass_fortune: {
    summary: '遍洒全军的万福瑞气。',
    effect: '使全队非魔免友军幸运提升 10 点，持续 5 回合。',
  },
  nature_mass_snake_strike: {
    summary: '以守矢御蛇灵威加持全阵。',
    effect: '赋予全队非魔免友军先攻特技直至战斗结束。',
  },
  nature_summon_griffin: {
    summary: '翱翔翠岚群峰之巅的神鹰霸主。',
    effect: '在指定空地召请一队苍岚天鹰，具备飞行与无限反击特技。',
  },
  nature_summon_unicorn: {
    summary: '博闻通灵的圣林瑞兽白泽。',
    effect: '在指定空地召请一队圣林白泽，具备 25% 魔法抗性与圣光致盲特技。',
  },
  nature_summon_waspwort: {
    summary: '绽放于山野花田的固定荆棘妖花。',
    effect: '在指定空地召请一队荆棘妖花，可无视障碍物进行远程花刺射击并必定附加 4 回合虚弱使敌军伤害降低 25%。',
    flavor: '“未经允许踏入花田的人，就算逃脱毒刺也会浑身脱力。”',
  },
  nature_dragon_strength: {
    summary: '引动幻想乡古龙伟力的终极强化。',
    effect: '使一名友军的生命上限与攻击伤害同时翻倍。',
    flavor: '“幻想乡的天际偶尔掠过龙影，连群山都会为之屏息。”',
  },
  nature_summon_faerie_dragon: {
    summary: '御风凌空的翠岚道法灵仙。',
    effect: '在指定空地召请道法灵仙，具备飞行、天生折光魔镜与多系高阶施法能力。',
  },
  nature_summon_mantis: {
    summary: '执掌妖怪之山疾风威压的巅峰大天狗。',
    effect: '在指定空地召请大天狗，具备飞行、先攻与命中必触发的天狗风缚定身特技。',
  },
  nature_summon_phoenix: {
    summary: '携不灭烈焰降临战阵的炽焰不死鸟。',
    effect: '在指定空地召请炽焰不死鸟，具备极速飞行、火抗、三格全额穿透火焰吐息与浴火重生。',
    flavor: '“烧尽之后再从余烬里振翅，对不死鸟不过是家常便饭。”',
  },
  nature_haste: {
    summary: '拂过竹林山径的轻灵疾风。',
    effect: '使一名友军的移动力与先手主动性各提升 2 点，持续 2 回合。',
  },
};
