import type { SpellDef } from '../types';

type SpellTitle = Pick<SpellDef, 'name' | 'spellCardPrefix'>;

export const CREATURE_SPELL_NAMES = {
  caller_summon_air: { spellCardPrefix: '灵符', name: '唤风灵' },
  caller_summon_fire: { spellCardPrefix: '灵符', name: '唤炎灵' },
  caller_summon_water: { spellCardPrefix: '灵符', name: '唤水灵' },
  caller_summon_earth: { spellCardPrefix: '灵符', name: '唤岩灵' },
  caller_summon_treant: { spellCardPrefix: '灵符', name: '唤古树' },
  caller_summon_waspwort: { spellCardPrefix: '灵符', name: '唤妖花' },
  spirit_detonation: { spellCardPrefix: '归符', name: '归灵爆裂' },
  field_repair: { spellCardPrefix: '缮械', name: '战地整备' },
  emp_mine: { spellCardPrefix: '雷符', name: '磁暴绊雷' },
  deflector_wall: { spellCardPrefix: '壁符', name: '偏置力场' },
  heavy_industry_link: { spellCardPrefix: '联符', name: '重工联网' },
  module_overclock: { spellCardPrefix: '核符', name: '模块超频' },
  orbital_laser: { spellCardPrefix: '轨符', name: '轨道聚能炮' },
  shide_ward: { spellCardPrefix: '垂符', name: '纸垂净祓' },
  hundred_rend_slash: { spellCardPrefix: '刀符', name: '百裂斩' },
  kagura_wind_dance: { spellCardPrefix: '舞符', name: '神乐·疾风之舞' },
  kagura_encore_dance: { spellCardPrefix: '舞符', name: '神乐·再起之舞' },
  ferry_boundary: { spellCardPrefix: '渡符', name: '阴阳两隔' },
  raise_steeds: { spellCardPrefix: '冥骑', name: '白骨嘶风' },
  spider_web: { spellCardPrefix: '蛛符', name: '山路千丝结' },
  puppet_control: { spellCardPrefix: '操符', name: '提线独舞' },
  puppet_recall: { spellCardPrefix: '引符', name: '一线归幕' },
  puppet_swap: { spellCardPrefix: '替符', name: '人偶错身' },
  puppet_repair: { spellCardPrefix: '缮符', name: '银针续断丝' },
  puppet_recycle: { spellCardPrefix: '解偶', name: '拆线还生' },
  puppet_summon: { spellCardPrefix: '偶阵', name: '机动前锋' },
  puppet_summon_armed: { spellCardPrefix: '偶阵', name: '武装近卫' },
} as const satisfies Record<string, SpellTitle>;

export const ONI_THROW_TITLE = '怪力「四腕掼地」';
export const BOULDER_THROW_TITLE = '投岩「一掷山倾」';

export function formatSpellCardTitle(spell: SpellTitle): string {
  return spell.spellCardPrefix ? `${spell.spellCardPrefix}「${spell.name}」` : spell.name;
}

export function creatureSpellTitle(id: keyof typeof CREATURE_SPELL_NAMES): string {
  return formatSpellCardTitle(CREATURE_SPELL_NAMES[id]);
}

/** 卡面和战场提示只显示招式名。英雄符卡、领域等旧数据将前缀和招式名存在同一字符串中。 */
export function formatBattleSpellTitle(spell: Pick<SpellDef, 'name'> | string): string {
  const name = typeof spell === 'string' ? spell : spell.name;
  return name.replace(/^[^「」]+「([^「」]+)」$/u, '$1');
}
