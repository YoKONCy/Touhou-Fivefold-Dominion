/**
 * 阵营/生物类型语义着色器 + 法术极性分类系统（单一事实来源）
 *
 * 1. 法术极性五分法：伤害 (damage) / 治愈 (heal) / 增益 (buff) / 减益 (debuff) / 战术 (utility)
 * 2. 特殊生物类型与暗系视觉微标字典（机械 / 不死 / 元素 / 幻象 / 暗系）
 * 3. 纯安全 Token 语义分词器（零 v-html 风险），自动为详述文案中的五大阵营、
 *    东方势力、生物类型、战斗属性、状态、触发条件和数值分词。
 */

import { ALIGNMENT_META, type Alignment } from '@core/alignment';
import { hasPhysicalShot } from '@core/spells/orderTech';
import { isRangedSealed } from '@core/combat/actionRestrictions';
import {
  resolveUnitSummonKind,
  type BattleUnit,
  type SpellCardDef,
  type SpellDef,
  type SpellSpecialEffect,
  type SummonKind,
} from '@core/types';

export type SpellPolarityKind = 'damage' | 'heal' | 'buff' | 'debuff' | 'utility';

export function formatUnitRange(unit: BattleUnit, range: number, meleeLabel: string): string {
  if (!hasPhysicalShot(unit) || isRangedSealed(unit)) return meleeLabel;
  if (unit.abilities.closeDefenseShot) return '4';
  if (unit.abilities.longRange || (unit.statusEffects.precisionRounds ?? 0) > 0) return '无限∞';
  return String(range);
}

export interface SpellPolarityMeta {
  id: SpellPolarityKind;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  bg: string;
  border: string;
  barColor: string;
}

export const ALL_SPELL_POLARITIES: readonly SpellPolarityKind[] = [
  'damage',
  'heal',
  'buff',
  'debuff',
  'utility',
] as const;

export const SPELL_POLARITY_META: Record<SpellPolarityKind, SpellPolarityMeta> = {
  damage: {
    id: 'damage',
    label: '伤害',
    shortLabel: '伤',
    icon: 'polarity_damage',
    color: '#ff8291',
    bg: 'rgba(64, 18, 28, 0.92)',
    border: '#d9485e',
    barColor: '#f2556d',
  },
  heal: {
    id: 'heal',
    label: '治愈',
    shortLabel: '愈',
    icon: 'polarity_heal',
    color: '#7ef5b5',
    bg: 'rgba(14, 50, 38, 0.92)',
    border: '#3ec787',
    barColor: '#4be39c',
  },
  buff: {
    id: 'buff',
    label: '增益',
    shortLabel: '益',
    icon: 'polarity_buff',
    color: '#88e8dc',
    bg: 'rgba(16, 46, 48, 0.92)',
    border: '#45b8ad',
    barColor: '#54d6c8',
  },
  debuff: {
    id: 'debuff',
    label: '减益',
    shortLabel: '衰',
    icon: 'polarity_debuff',
    color: '#eb96f5',
    bg: 'rgba(54, 18, 56, 0.92)',
    border: '#c252cc',
    barColor: '#d966e6',
  },
  utility: {
    id: 'utility',
    label: '战术',
    shortLabel: '术',
    icon: 'polarity_utility',
    color: '#f5d98a',
    bg: 'rgba(54, 40, 16, 0.92)',
    border: '#cfa34a',
    barColor: '#e6ba5c',
  },
};

/** 专项术式按主要玩法归类。法强计算可能借用伤害或治疗基数，选格也可能影响敌军。 */
const EFFECT_POLARITY = {
  // 直接、延迟或持续削减生命
  holy_word: 'damage',
  holy_shout: 'damage',
  banish: 'damage',
  life_drain: 'damage',
  hand_of_death: 'damage',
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

export type SpecialCreatureTagId =
  | 'mechanical'
  | 'undead'
  | 'elemental'
  | 'illusion'
  | 'summoned'
  | 'raised'
  | 'darkNature';

export interface SpecialCreatureTagMeta {
  id: SpecialCreatureTagId;
  label: string;
  icon: string;
  color: string;
  bg: string;
  border: string;
}

/** 三类召唤物（幻象 / 召唤 / 复生）UI 血条渐变与标签视觉配色（与战场血条色 100% 同源） */
export const SUMMON_KIND_HP_THEME: Record<
  SummonKind,
  { label: string; hpGradient: string; hpTextColor: string; borderColor: string }
> = {
  illusion: {
    label: '幻象',
    hpGradient: 'linear-gradient(90deg, #18c5e8 0%, #78ffff 100%)',
    hpTextColor: '#b8fcff',
    borderColor: '#5ceeff',
  },
  summoned: {
    label: '召唤',
    hpGradient: 'linear-gradient(90deg, #e8841a 0%, #ffd45e 100%)',
    hpTextColor: '#ffebc2',
    borderColor: '#ffca5c',
  },
  raised: {
    label: '复生',
    hpGradient: 'linear-gradient(90deg, #9836e8 0%, #df9eff 100%)',
    hpTextColor: '#ecd4ff',
    borderColor: '#d68aff',
  },
};

export const SPECIAL_CREATURE_TAG_META: Record<SpecialCreatureTagId, SpecialCreatureTagMeta> = {
  mechanical: {
    id: 'mechanical',
    label: '机械',
    icon: 'mechanical',
    color: '#d4dfed',
    bg: 'rgba(26, 32, 46, 0.94)',
    border: '#7d8eab',
  },
  undead: {
    id: 'undead',
    label: '不死',
    icon: 'undead',
    color: '#d9c2ff',
    bg: 'rgba(34, 18, 52, 0.94)',
    border: '#9266cc',
  },
  elemental: {
    id: 'elemental',
    label: '元素',
    icon: 'elemental',
    color: '#8cf5eb',
    bg: 'rgba(14, 44, 48, 0.94)',
    border: '#42bfb5',
  },
  illusion: {
    id: 'illusion',
    label: '幻象',
    icon: 'illusion',
    color: '#a8f0ff',
    bg: 'rgba(16, 40, 56, 0.94)',
    border: '#5ec8eb',
  },
  summoned: {
    id: 'summoned',
    label: '召唤',
    icon: 'nature_magic',
    color: '#ffe29e',
    bg: 'rgba(48, 30, 12, 0.94)',
    border: '#f0a83c',
  },
  raised: {
    id: 'raised',
    label: '复生',
    icon: 'death_magic',
    color: '#ebd1ff',
    bg: 'rgba(42, 16, 58, 0.94)',
    border: '#c26eff',
  },
  darkNature: {
    id: 'darkNature',
    label: '暗系',
    icon: 'darkNature',
    color: '#cbb8ff',
    bg: 'rgba(28, 18, 52, 0.94)',
    border: '#8266d6',
  },
};

/** 提取单位当前需要展示在抬头名牌上的特殊生物类型 + 召唤来源 + 暗系微标（默认活体返回空数组） */
export function getUnitHeaderCreatureTags(
  unit: Pick<BattleUnit, 'abilities' | 'isIllusion' | 'isSummoned' | 'summonKind'>,
): SpecialCreatureTagMeta[] {
  const tags: SpecialCreatureTagMeta[] = [];
  if (unit.abilities.mechanical) tags.push(SPECIAL_CREATURE_TAG_META.mechanical);
  if (unit.abilities.undead) tags.push(SPECIAL_CREATURE_TAG_META.undead);
  if (unit.abilities.elemental) tags.push(SPECIAL_CREATURE_TAG_META.elemental);
  const sKind = resolveUnitSummonKind(unit);
  if (sKind === 'illusion') tags.push(SPECIAL_CREATURE_TAG_META.illusion);
  else if (sKind === 'summoned') tags.push(SPECIAL_CREATURE_TAG_META.summoned);
  else if (sKind === 'raised') tags.push(SPECIAL_CREATURE_TAG_META.raised);
  if (unit.abilities.darkNature) tags.push(SPECIAL_CREATURE_TAG_META.darkNature);
  return tags;
}

export interface SemanticTextToken {
  kind: 'plain' | 'alignment' | 'creatureType' | 'stat' | 'status' | 'trigger' | 'target' | 'quantity' | 'deltaPos' | 'deltaNeg';
  text: string;
  color?: string;
  icon?: string;
}

const ALIGNMENT_TERM_TO_ID: Record<string, Alignment> = {
  '生命': 'life',
  '混沌': 'chaos',
  '自然': 'nature',
  '力量': 'might',
  '生命·信仰': 'life',
  '信仰圣域': 'life',
  '生命阵营': 'life',
  '生命派系': 'life',
  '生命魔法': 'life',
  '生命法术': 'life',
  '生命结界': 'life',
  '生命灵光': 'life',
  '生命系': 'life',
  '秩序·幻月': 'order',
  '幻月庭园': 'order',
  '秩序阵营': 'order',
  '秩序派系': 'order',
  '秩序魔法': 'order',
  '秩序法术': 'order',
  '秩序幻象': 'order',
  '秩序律法': 'order',
  '秩序系': 'order',
  '秩序': 'order',
  '死亡·幽冥': 'death',
  '幽冥公馆': 'death',
  '幽冥楼府': 'death',
  '死亡阵营': 'death',
  '死亡派系': 'death',
  '死亡魔法': 'death',
  '死亡法术': 'death',
  '幽冥诅咒': 'death',
  '死亡系': 'death',
  '死亡': 'death',
  '混沌·魔导': 'chaos',
  '魔导结社': 'chaos',
  '混沌阵营': 'chaos',
  '混沌派系': 'chaos',
  '混沌魔法': 'chaos',
  '混沌法术': 'chaos',
  '混沌专属符卡': 'chaos',
  '混沌符卡': 'chaos',
  '混沌星火': 'chaos',
  '混沌星炮': 'chaos',
  '混沌咒文': 'chaos',
  '混沌终末': 'chaos',
  '混沌系': 'chaos',
  '自然·灵森': 'nature',
  '自然森境': 'nature',
  '自然阵营': 'nature',
  '自然派系': 'nature',
  '自然魔法': 'nature',
  '自然法术': 'nature',
  '自然强化': 'nature',
  '自然护佑': 'nature',
  '自然系': 'nature',
  '力量·武艺': 'might',
  '武艺旧都': 'might',
  '力量阵营': 'might',
  '力量派系': 'might',
  '反魔体术': 'might',
  '力量系': 'might',
};

const CREATURE_TERM_TO_TAG: Record<string, SpecialCreatureTagId> = {
  '器灵构造体': 'mechanical',
  '机械': 'mechanical',
  '不死': 'undead',
  '亡灵': 'undead',
  '元素': 'elemental',
  '幻象': 'illusion',
  '暗系': 'darkNature',
};

type TermStyle = Pick<SemanticTextToken, 'kind' | 'color' | 'icon'>;
const termStyles = new Map<string, TermStyle>();

for (const [term, id] of Object.entries(ALIGNMENT_TERM_TO_ID)) {
  termStyles.set(term, { kind: 'alignment', color: ALIGNMENT_META[id].textColor });
}
for (const [term, id] of Object.entries(CREATURE_TERM_TO_TAG)) {
  const { color, icon } = SPECIAL_CREATURE_TAG_META[id];
  termStyles.set(term, { kind: 'creatureType', color, icon });
}

function registerTerms(terms: string[], style: TermStyle): void {
  for (const term of terms) termStyles.set(term, style);
}

registerTerms([
  '攻击力', '防御力', '护甲', '移动力', '移动速度', '移速', '射程', '弹药',
  '先手主动性', '先手主动', '主动性', '单兵伤害', '单兵基础伤害', '伤害倍率', '最大伤害', '最小伤害',
  '物理伤害', '法术伤害', '生命值', '生命上限', '灵力上限',
  '法术强度', '法强', '魔法抗性', '魔抗', '擦弹闪避率', '擦弹率', '擦弹', '士气', '幸运',
], { kind: 'stat', color: '#9ed8ee' });

registerTerms([
  '衰老', '定身', '震慑', '石化', '致盲', '失明', '冻结', '冰封', '风缚',
  '中毒', '剧毒', '瘴疫', '诅咒', '虚弱', '眩晕', '混乱', '跳过行动', '镇魂神乐', '畏惧之瞳', '忘却弹幕',
], { kind: 'status', color: SPELL_POLARITY_META.debuff.color });

registerTerms([
  '潜行', '隐身', '护盾', '再生', '复活', '治疗', '先攻', '无限反击', '无限远程反击', '精准射击',
], { kind: 'status', color: SPELL_POLARITY_META.buff.color });

registerTerms([
  '每回合开始', '每回合结束', '每回合', '近战命中', '远程命中', '命中时',
  '击杀时', '阵亡时', '受击时', '受到伤害时', '主动攻击时', '每次攻击', '反击时', '必定触发', '必触发',
], { kind: 'trigger', color: '#efc48e' });

registerTerms([
  '全体友军', '全体敌军', '活体友军', '活体目标', '一名友军', '一名敌军', '单个目标', '施法者自身',
], { kind: 'target', color: '#c9c4ee' });

// 裸阵营名只在明确的派系语境匹配，避免把生命值、死亡之手或不死鸟误标为阵营或生物类型。
const schoolLevel = /(?=[ \t]*\d+[ \t]*[阶级])/.source;
const contextualTerms: Record<string, string> = {
  生命: schoolLevel,
  混沌: schoolLevel,
  自然: schoolLevel,
  力量: schoolLevel,
  秩序: /(?=与死亡|治世|[ \t]*\d+[ \t]*[阶级])/.source,
  死亡: /(?=与混沌|[ \t]*\d+[ \t]*[阶级])/.source,
  不死: /(?!鸟|炽焰)/.source,
};
const termsPattern = [...termStyles.keys()]
  .sort((a, b) => b.length - a.length)
  .map((term) => term + (contextualTerms[term] ?? ''))
  .join('|');

// 先读完整区间、倍率或连续阶位数值，再读单位，避免把 17-23 的后半段算作减益。
const quantityPattern = /(?:[+＋−-]|[×≥≤][ \t]*|\b)\d+(?:\.\d+)?[%％]?(?:[ \t]*[-–—~～至×x/][ \t]*\d+(?:\.\d+)?[%％]?)*(?:[ \t]*(?:个百分点|回合|移动点|点|次|格|环|阶|级|层|倍|巡|MP\b|HP\b))?/;
const semanticPattern = new RegExp(termsPattern + '|' + quantityPattern.source, 'g');

/** 将描述切分为语义片段，保留原文的符号、单位与空白。 */
export function tokenizeSemanticText(text: string): SemanticTextToken[] {
  const tokens: SemanticTextToken[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(semanticPattern)) {
    const start = match.index;
    const raw = match[0];
    if (start > lastIndex) {
      tokens.push({ kind: 'plain', text: text.slice(lastIndex, start) });
    }

    const term = termStyles.get(raw);
    if (term) {
      tokens.push({ ...term, text: raw });
    } else if (/^[+＋]/.test(raw)) {
      tokens.push({ kind: 'deltaPos', text: raw, color: '#84f0b8' });
    } else if (/^[-−]/.test(raw)) {
      tokens.push({ kind: 'deltaNeg', text: raw, color: '#ff8c9e' });
    } else {
      tokens.push({ kind: 'quantity', text: raw, color: '#f5d98a' });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ kind: 'plain', text: text.slice(lastIndex) });
  }
  return tokens;
}
