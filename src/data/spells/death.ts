/**
 * 死亡派系法术数据表（25 术：24 战斗 + 1 大地图）
 * 主题：白玉楼幽冥 · 彼岸黄泉 · 绯红夜
 */

import { LONG_SPELL_RANGE, STANDARD_SPELL_RANGE } from './ranges';
import type { SpellDef } from '@core/types';
import { FATIGUE_ROUNDS, LIFE_DRAIN_BASE_DAMAGE } from '@core/spells/deathMagic';
import { DEATH_SPELL_COPY } from '../spellCopy/death';

export const DEATH_H4_SPELLS: Record<string, SpellDef> = {
  death_cancellation: {
    id: 'death_cancellation', name: '蚀灵消咒', spellCardPrefix: '蚀符', enName: 'Cancellation',
    alignment: 'death', level: 1, manaCost: 2, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    vfxKey: 'death_curse', specialEffect: 'cancellation',
    description: '死亡 1 级：以冥界蚀灵雾气剥除一名敌军身上的全部有益增益法术。',
  },
  death_curse: {
    id: 'death_curse', name: '厄祟缠身', spellCardPrefix: '祟符', enName: 'Curse',
    alignment: 'death', level: 1, manaCost: 2, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    vfxKey: 'death_curse', specialEffect: 'curse',
    description: '死亡 1 级：降下不祥厄祟诅咒，令一名敌军每次攻击恒定只能打出最小伤害！',
  },
  death_disrupting_ray: {
    id: 'death_disrupting_ray', name: '腐骨阴线', spellCardPrefix: '骨符', enName: 'Disrupting Ray',
    alignment: 'death', level: 1, manaCost: 2, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    debuffDuration: 6,
    debuffModifiers: [{ stat: 'defense', mode: 'percent', value: -0.2, sourceName: '骨符·腐骨阴线', spellPolarity: 'negative' }],
    vfxKey: 'death_curse', specialEffect: 'standard',
    description: '死亡 1 级：射出幽冥阴线蚀碎敌军甲胄，令其防御下滑 -20%（可多次叠加！）。',
  },
  death_poison: {
    id: 'death_poison', name: '铃兰剧毒', spellCardPrefix: '毒符', enName: 'Poison',
    alignment: 'death', level: 1, manaCost: 2, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    damageBase: 15, livingOnly: true, vfxKey: 'death_curse', specialEffect: 'poison',
    description: '死亡 1 级：释放无名之丘的铃兰猛毒，立即毒伤活体敌军且每回合按当前魔抗结算持续毒伤直至治愈！',
  },
  death_raise_skeletons: {
    id: 'death_raise_skeletons', name: '招魂·尸壳', spellCardPrefix: '骨符', enName: 'Raise Skeletons',
    alignment: 'death', level: 1, manaCost: 2, targetType: 'corpse_unit', range: STANDARD_SPELL_RANGE, ignoreLos: true,
    summonTemplateId: 'corpse_husk', vfxKey: 'soul_rise', specialEffect: 'raise_undead',
    description: DEATH_SPELL_COPY.death_raise_skeletons.effect,
  },
  death_animate_dead: {
    id: 'death_animate_dead', name: '反魂起尸', spellCardPrefix: '返魂', enName: 'Animate Dead',
    alignment: 'death', level: 2, manaCost: 3, targetType: 'corpse_unit', range: STANDARD_SPELL_RANGE, ignoreLos: true,
    reviveBase: 41, vfxKey: 'soul_rise', specialEffect: 'animate_dead',
    description: DEATH_SPELL_COPY.death_animate_dead.effect,
  },
  death_fatigue: {
    id: 'death_fatigue', name: '冥雾倦怠', spellCardPrefix: '倦符', enName: 'Fatigue',
    alignment: 'death', level: 2, manaCost: 3, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    livingOnly: true, debuffDuration: FATIGUE_ROUNDS,
    debuffModifiers: [
      { stat: 'speed', mode: 'percent', value: -0.5, sourceName: '倦符·冥雾倦怠', spellPolarity: 'negative' },
      { stat: 'initiative', mode: 'percent', value: -0.35, sourceName: '倦符·冥雾倦怠', spellPolarity: 'negative' },
    ],
    vfxKey: 'death_curse', specialEffect: 'standard',
    description: DEATH_SPELL_COPY.death_fatigue.effect,
  },
  death_life_drain: {
    id: 'death_life_drain', name: '冥樱吸魂', spellCardPrefix: '樱符', enName: 'Life Drain',
    alignment: 'death', level: 4, manaCost: 8, targetType: 'self', range: 0, ignoreLos: true,
    damageBase: LIFE_DRAIN_BASE_DAMAGE, vfxKey: 'death_curse', specialEffect: 'life_drain',
    description: '死亡 4 级。对全场活体敌军造成伤害，施法者满血时造成基础伤害，生命越低伤害越高，在 10% 生命时达到额外 50% 的上限。吸取敌军实际损失生命的 50% 治疗自身。魔王按首兵血量计算增伤，治疗溢出首兵后可补回本队减员。',
  },
  death_mire: {
    id: 'death_mire', name: '三途泥沼', spellCardPrefix: '途符', enName: 'Mire',
    alignment: 'death', level: 2, manaCost: 3, targetType: 'adventure', range: 0,
    isAdventureOnly: true, vfxKey: 'death_curse', specialEffect: 'adventure_only',
    description: '死亡 2 级（大地图术式）：令冒险大地图目标军团如陷三途河泥沼、下回合行军减半，战斗中不可施放。',
  },
  death_sorrow: {
    id: 'death_sorrow', name: '彼岸悲歌', spellCardPrefix: '哀符', enName: 'Sorrow',
    alignment: 'death', level: 2, manaCost: 3, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    debuffDuration: 5,
    debuffModifiers: [{ stat: 'morale', mode: 'flat', value: -10, sourceName: '哀符·彼岸悲歌', spellPolarity: 'negative' }],
    vfxKey: 'death_curse', specialEffect: 'standard',
    description: '死亡 2 级：低吟彼岸幽咽悲歌，使一名活体敌军士气瞬间坠至谷底（士气 -10）。',
  },
  death_unholy_song: {
    id: 'death_unholy_song', name: '反魂幽曲', spellCardPrefix: '幽曲', enName: 'Unholy Song',
    alignment: 'death', level: 3, manaCost: 5, targetType: 'self', range: 0, ignoreLos: true, debuffDuration: 5,
    vfxKey: 'death_curse', specialEffect: 'unholy_song',
    description: DEATH_SPELL_COPY.death_unholy_song.effect,
  },
  death_weakness: {
    id: 'death_weakness', name: '幽冥蚀力', spellCardPrefix: '衰符', enName: 'Weakness',
    alignment: 'death', level: 2, manaCost: 3, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    debuffDuration: 5,
    debuffModifiers: [
      { stat: 'minDamage', mode: 'percent', value: -0.25, sourceName: '衰符·幽冥蚀力', spellPolarity: 'negative' },
      { stat: 'maxDamage', mode: 'percent', value: -0.25, sourceName: '衰符·幽冥蚀力', spellPolarity: 'negative' },
    ],
    vfxKey: 'death_curse', specialEffect: 'standard',
    description: '死亡 2 级：幽冥死气侵蚀敌军筋骨，使其造成的全部战斗伤害降低 -25%。',
  },
  death_aura_of_fear: {
    id: 'death_aura_of_fear', name: '幽冥威慑', spellCardPrefix: '怖符', enName: 'Aura of Fear',
    alignment: 'death', level: 3, manaCost: 5, targetType: 'ally_unit', range: STANDARD_SPELL_RANGE,
    vfxKey: 'death_curse', specialEffect: 'aura_of_fear',
    description: DEATH_SPELL_COPY.death_aura_of_fear.effect,
  },
  death_magic_leech: {
    id: 'death_magic_leech', name: '噬灵魔蛭', spellCardPrefix: '噬符', enName: 'Magic Leech',
    alignment: 'death', level: 3, manaCost: 5, targetType: 'enemy_unit', range: STANDARD_SPELL_RANGE,
    vfxKey: 'death_curse', specialEffect: 'magic_leech',
    description: '死亡 3 级：寄生敌方施法者灵脉，使其每次施法耗蓝翻倍并将耗费灵力全数虹吸给己方！',
  },
  death_mass_cancellation: {
    id: 'death_mass_cancellation', name: '幽冥剥法', spellCardPrefix: '绝法', enName: 'Mass Cancellation',
    alignment: 'death', level: 3, manaCost: 5, targetType: 'self', range: 0, ignoreLos: true,
    vfxKey: 'death_curse', specialEffect: 'mass_cancellation',
    description: '死亡 3 级（全敌）：幽冥浪潮席卷敌阵，瞬间剥除全体敌军身上的全部有益增益！',
  },
  death_mass_curse: {
    id: 'death_mass_curse', name: '百鬼厄祟', spellCardPrefix: '百鬼', enName: 'Mass Curse',
    alignment: 'death', level: 3, manaCost: 5, targetType: 'self', range: 0, ignoreLos: true,
    vfxKey: 'death_curse', specialEffect: 'mass_curse',
    description: '死亡 3 级（全敌）：百鬼厄祟齐降敌阵，令全体非魔免敌军每次攻击恒定只打出最小伤害！',
  },
  death_plague: {
    id: 'death_plague', name: '黄泉瘴疫', spellCardPrefix: '瘴符', enName: 'Plague',
    alignment: 'death', level: 3, manaCost: 5, targetType: 'self', range: 0, ignoreLos: true,
    damageBase: 14, livingOnly: true, vfxKey: 'death_curse', specialEffect: 'plague',
    description: DEATH_SPELL_COPY.death_plague.effect,
  },
  death_raise_ghost: {
    id: 'death_raise_ghost', name: '招魂·怨灵', spellCardPrefix: '亡灵', enName: 'Raise Ghost',
    alignment: 'death', level: 3, manaCost: 5, targetType: 'corpse_unit', range: STANDARD_SPELL_RANGE, ignoreLos: true,
    summonTemplateId: 'wraith_spirit', vfxKey: 'soul_rise', specialEffect: 'raise_undead',
    description: DEATH_SPELL_COPY.death_raise_ghost.effect,
  },
  death_death_call: {
    id: 'death_death_call', name: '黄泉呼唤', spellCardPrefix: '冥唤', enName: 'Death Call',
    alignment: 'death', level: 4, manaCost: 8, targetType: 'corpse_unit', range: LONG_SPELL_RANGE, ignoreLos: true,
    reviveBase: 59, vfxKey: 'soul_rise', specialEffect: 'death_call',
    description: DEATH_SPELL_COPY.death_death_call.effect,
  },
  death_mass_sorrow: {
    id: 'death_mass_sorrow', name: '万灵悲恸', spellCardPrefix: '冥哀', enName: 'Mass Sorrow',
    alignment: 'death', level: 4, manaCost: 8, targetType: 'self', range: 0, ignoreLos: true,
    massScope: 'all_enemies', debuffDuration: 5,
    debuffModifiers: [{ stat: 'morale', mode: 'flat', value: -10, sourceName: '冥哀·万灵悲恸', spellPolarity: 'negative' }],
    vfxKey: 'death_curse', specialEffect: 'standard',
    description: '死亡 4 级（全敌）：冥界挽歌响彻苍穹，令全体活体非魔免敌军陷入绝望（士气 -10）。',
  },
  death_mass_weakness: {
    id: 'death_mass_weakness', name: '枯荣凋零', spellCardPrefix: '枯荣', enName: 'Mass Weakness',
    alignment: 'death', level: 4, manaCost: 8, targetType: 'self', range: 0, ignoreLos: true,
    massScope: 'all_enemies', debuffDuration: 5,
    debuffModifiers: [
      { stat: 'minDamage', mode: 'percent', value: -0.25, sourceName: '枯荣·枯荣凋零', spellPolarity: 'negative' },
      { stat: 'maxDamage', mode: 'percent', value: -0.25, sourceName: '枯荣·枯荣凋零', spellPolarity: 'negative' },
    ],
    vfxKey: 'death_curse', specialEffect: 'standard',
    description: '死亡 4 级（全敌）：令万物生机枯竭凋零，全体非魔免敌军造成的战斗伤害统一降低 -25%！',
  },
  death_vampiric_touch: {
    id: 'death_vampiric_touch', name: '绯红吸血', spellCardPrefix: '红符', enName: 'Vampiric Touch',
    alignment: 'death', level: 4, manaCost: 8, targetType: 'ally_unit', range: STANDARD_SPELL_RANGE,
    vfxKey: 'death_curse', specialEffect: 'vampiric_touch',
    description: DEATH_SPELL_COPY.death_vampiric_touch.effect,
  },
  death_hand_of_death: {
    id: 'death_hand_of_death', name: '冥府勾魂', spellCardPrefix: '死符', enName: 'Hand of Death',
    alignment: 'death', level: 5, manaCost: 12, targetType: 'enemy_unit', range: LONG_SPELL_RANGE,
    damageBase: 82, vfxKey: 'death_curse', specialEffect: 'hand_of_death',
    description: '直接抹杀多名敌兵。被抹杀的士兵本场无法复活，留下的残骸仍可用于招魂。对英雄造成巨额幽冥伤害。',
  },
  death_raise_vampires: {
    id: 'death_raise_vampires', name: '招魂·血族', spellCardPrefix: '红夜', enName: 'Raise Vampires',
    alignment: 'death', level: 5, manaCost: 12, targetType: 'corpse_unit', range: LONG_SPELL_RANGE, ignoreLos: true,
    summonTemplateId: 'crimson_vampire', vfxKey: 'soul_rise', specialEffect: 'raise_undead',
    description: DEATH_SPELL_COPY.death_raise_vampires.effect,
  },
  death_sacrifice: {
    id: 'death_sacrifice', name: '彼岸献祭', spellCardPrefix: '祭符', enName: 'Sacrifice',
    alignment: 'death', level: 5, manaCost: 12, targetType: 'ally_to_ally', range: 0, ignoreLos: true,
    vfxKey: 'soul_rise', specialEffect: 'sacrifice',
    description: DEATH_SPELL_COPY.death_sacrifice.effect,
  },
};
