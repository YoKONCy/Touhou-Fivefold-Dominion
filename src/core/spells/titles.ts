import type { SpellDef } from '../types';

type SpellTitle = Pick<SpellDef, 'name' | 'spellCardPrefix'>;

export const CREATURE_SPELL_NAMES = {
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

/** 战斗指令与法术列表使用专属招式全称，其余沿用原有简名。 */
export function formatBattleSpellTitle(spell: SpellDef): string {
  return Object.hasOwn(CREATURE_SPELL_NAMES, spell.id) ? formatSpellCardTitle(spell) : spell.name;
}
