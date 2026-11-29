/**
 * 英雄固有特质徽章与纸娃娃神器装备槽位构造器
 */

import { ALIGNMENT_META } from '@core/alignment';
import { HERO_TRAIT_REGISTRY } from '@core/traits';
import { resolveHeroEquipment, type EquipmentPosition } from '@core/equipment';
import type { BattleUnit } from '@core/types';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { SPEC_BADGE_UTILITY } from './specialties';
import { statKeyLabel } from './spellsAndStats';
import type { HudIconBadge } from './types';

/** 构造英雄固有特质徽章列表 */
export function buildHeroTraitBadges(unit: BattleUnit): HudIconBadge[] {
  const am = ALIGNMENT_META[unit.alignment];
  return unit.innateTraitIds
    .map((id) => HERO_TRAIT_REGISTRY[id])
    .filter(Boolean)
    .map((tr) => ({
      id: `trait_${tr.id}`,
      icon: 'trait',
      polarity: 'positive' as const,
      shortLabel: tr.name.slice(0, 4),
      accent: '#f5df9e',
      bg: 'rgba(60, 20, 30, 0.95)',
      border: '#cfa75b',
      tooltip: {
        title: `固有特质 · ${tr.name}`,
        tag: '英雄专属',
        accent: '#f5df9e',
        badges: [
          { label: `${am.factionName} · ${am.name}`, color: am.textColor, bg: 'rgba(22, 16, 26, 0.92)', border: am.themeColor },
          SPEC_BADGE_UTILITY,
        ],
        lines: [tr.description],
      },
    }));
}

const SLOT_META = {
  head: ['头部', 'art_head', '衣装'],
  neck: ['颈部', 'art_neck', '衣装'],
  shoulders: ['肩部', 'art_cloak', '衣装'],
  armor: ['胸甲', 'art_armor', '衣装'],
  feet: ['足部', 'art_boots', '衣装'],
  weapon: ['右手', 'art_weapon', '武器'],
  offhand: ['左手', 'art_shield', '武器'],
  ranged: ['远程武器', 'ranged', '武器'],
  ring1: ['指环一', 'art_ring', '指环'],
  ring2: ['指环二', 'art_ring', '指环'],
  pocket1: ['杂物一', 'art_accessory', '随身杂物'],
  pocket2: ['杂物二', 'art_accessory', '随身杂物'],
  pocket3: ['杂物三', 'art_accessory', '随身杂物'],
  pocket4: ['杂物四', 'art_accessory', '随身杂物'],
} as const satisfies Record<EquipmentPosition, readonly [string, string, string]>;

const ARTIFACT_ICONS: Record<string, string> = {
  hakurei_gohei: 'art_gohei', yin_yang_orb_charm: 'art_yinyang',
  mini_hakkero: 'art_hakkero', witch_star_hat: 'art_head',
  eirin_celestial_bow: 'ranged', hourai_apothecary_vial: 'art_medicine_case',
  gungnir_spear: 'art_spear', scarlet_tea_cup: 'art_teacup',
  oni_shackle_chains: 'art_chains', hoshiguma_dish: 'art_dish',
  kasen_dragon_arm_bandage: 'art_bandage', kasen_celestial_sake_gourd: 'art_gourd',
};

/** 缩略图与详细配装按相同顺序显示各个实际占位。 */
export function buildHeroEquipmentSlots(unit: BattleUnit) {
  const { bySlot } = resolveHeroEquipment(unit.equippedArtifactIds, TOUHOU_CATALOG.artifacts);
  return (Object.keys(SLOT_META) as EquipmentPosition[]).map((slot) => {
    const [slotName, slotIcon, group] = SLOT_META[slot];
    const artifact = bySlot[slot];
    const icon = (artifact && ARTIFACT_ICONS[artifact.id]) ?? slotIcon;
    const modifiers = artifact?.modifiers.map(({ stat, mode, value }) => {
      const rate = mode === 'percent' || stat === 'magicResistance' || stat === 'grazeChance';
      const amount = rate ? `${Math.round(value * 100)}%` : String(value);
      return `${statKeyLabel(stat)} ${value >= 0 ? '+' : ''}${amount}`;
    }) ?? [];
    return { slot, slotName, icon, group, artifact, modifiers };
  });
}
