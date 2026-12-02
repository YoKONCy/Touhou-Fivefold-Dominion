/**
 * 死亡派系法术三段式文案表（26 术）
 */

import type { SpellCopyEntry } from './types';
import { FAREWELL_DAMAGE_MULTIPLIER, FATIGUE_ROUNDS, SACRIFICE_HEALING_MULTIPLIER, UNHOLY_SONG_HEALING_REDUCTION } from '@core/spells/deathMagic';

export const DEATH_SPELL_COPY: Record<string, SpellCopyEntry> = {
  death_universal_silence: {
    summary: '清除敌我全部增益与减益。',
    effect: '从施放起至下一轮结束，全场单位无法施法或宣言符卡。',
  },
  death_break_enchantment: {
    summary: '',
    effect: '对一名敌军造成死亡魔法伤害。本轮及下一轮，目标无法获得新的增益、接受治疗或复活。',
  },
  death_corpse_lantern: {
    summary: '引燃可招魂的尸骸，放出冥蝶。',
    effect: '耗尽一具尸骸的剩余生命池，对其占地周围 2 格内的每支敌军造成死亡魔法伤害。每消耗 1 点残骸生命提供 1 点基础伤害，满额威力等同于同一施法者的「星穹湮灭」。',
  },
  death_farewell: {
    summary: '为一支友军兵队敲响丧钟。',
    effect: `持续 5 轮。若被敌军全灭，以施法时的整队兵力向击杀者还击一次，造成普通攻击 ${FAREWELL_DAMAGE_MULTIPLIER * 100}% 的物理伤害，无视距离。护命或重生成功时保留谢幕。`,
  },
  death_cancellation: {
    summary: '以冥雾侵蚀附魔的消咒术。',
    effect: '剥除一名敌军身上的全部有益法术增益。',
  },
  death_curse: {
    summary: '招致霉运与衰败的厄祟诅咒。',
    effect: '使一名敌军在本场战斗中每次攻击恒定造成最小伤害。',
  },
  death_disrupting_ray: {
    summary: '蚀碎甲胄的幽冥阴线。',
    effect: '使一名敌军防御降低 20%，持续 6 回合，可多次叠加。',
  },
  death_poison: {
    summary: '萃取自无名之丘的铃兰剧毒。',
    effect: '立即对一名活体敌军造成毒伤，每回合按目标当前魔抗结算持续毒伤，直至治愈。',
    flavor: '“无名之丘的花香很淡，察觉时往往已经太迟。”',
  },
  death_raise_skeletons: {
    summary: '唤醒活体亡骸的低阶招魂术。',
    effect: '从敌我活体部队的残骸中唤起尸壳，与已招来的尸壳合队。',
  },
  death_animate_dead: {
    summary: '逆转生死的反魂起尸秘术。',
    effect: '复生己方阵亡士兵并将其转为亡灵，或将敌方活体残骸化为僵尸。机械、元素与幻象无法复生。',
  },
  death_fatigue: {
    summary: '榨干体力的寒冥倦雾。',
    effect: `使一名活体敌军移动力降低 50%、主动性降低 35%，持续 ${FATIGUE_ROUNDS} 回合。`,
  },
  death_life_drain: {
    summary: '汲取生机的西行妖冥樱。',
    effect: '对全场活体敌军造成伤害。施法者从满血到 10% 生命，额外伤害从 0% 线性提高到 50%。敌军实际损失生命的 50% 转为自身治疗。魔王按首兵血量计算增伤，回复超过首兵所缺的生命时，可继续补回本队阵亡的魔王，最多恢复至满编。',
    flavor: '“若西行妖再度满开，今夜的樱色便会更深一分。”',
  },
  death_mire: {
    summary: '拖慢敌军脚步的三途泥沼。',
    effect: '仅限战略大地图使用，使目标军团下回合行军移动力减半。',
  },
  death_sorrow: {
    summary: '令人心神溃散的彼岸悲歌。',
    effect: '使一名活体敌军士气降低 10 点，持续 5 回合。',
  },
  death_unholy_song: {
    summary: '克制神圣之力的幽冥反魂曲。',
    effect: `使敌方全体生命系单位的伤害与防御各降低 20%，受到的治疗降低 ${UNHOLY_SONG_HEALING_REDUCTION * 100}%，持续 5 回合。`,
  },
  death_weakness: {
    summary: '侵蚀筋骨气力的幽冥衰咒。',
    effect: '使一名敌军造成的全部战斗伤害降低 25%，持续 5 回合。',
  },
  death_aura_of_fear: {
    summary: '',
    effect: '赋予友军骨龙般的威慑能力。主动近战压制活体敌人的反击，命中后将其击退最多 2 格，并封射至其下次行动结束。近战反击也能击退敌人，一旦推开便打断其连击。',
  },
  death_magic_leech: {
    summary: '寄生施法者灵脉的噬灵魔蛭。',
    effect: '使一名敌方施法者耗蓝翻倍，并将其消耗的灵力全数虹吸给施法者。',
  },
  death_mass_cancellation: {
    summary: '席卷敌阵的幽冥剥法浪潮。',
    effect: '剥除全体敌军身上的全部有益法术增益。',
  },
  death_mass_curse: {
    summary: '覆盖敌阵的百鬼厄祟。',
    effect: '使全体非魔免敌军每次攻击恒定造成最小伤害。',
  },
  death_plague: {
    summary: '漫延自黄泉比良坂的致命瘴疫。',
    effect: '使施法者以外的所有活体敌我单位染疫，立即造成伤害，此后每回合按各自当前魔抗结算疫伤。',
    flavor: '“黄泉的风从不挑拣吹向谁的衣袖。”',
  },
  death_raise_ghost: {
    summary: '自活体亡骸唤出游魂的中阶招魂术。',
    effect: '从敌我活体部队的残骸中唤起怨灵，与已招来的怨灵合队。怨灵能飞行，具有虚无体质和衰老触碰。',
  },
  death_death_call: {
    summary: '回应黄泉深处低语的召灵术。',
    effect: '复生己方阵亡士兵并将其转为亡灵，或将敌方活体残骸化为怨灵。复生能力强于「反魂起尸」。机械、元素与幻象无法复生。',
  },
  death_mass_sorrow: {
    summary: '响彻暗夜穹顶的冥界挽歌。',
    effect: '使全体活体非魔免敌军士气降低 10 点，持续 5 回合。',
  },
  death_mass_weakness: {
    summary: '令万物生机凋零的枯荣诅咒。',
    effect: '使全体非魔免敌军造成的战斗伤害降低 25%，持续 5 回合。',
  },
  death_vampiric_touch: {
    summary: '赐予嗜血本能的红雾密约。',
    effect: '赋予尚无吸血能力的友军近战吸血。对活体敌军造成伤害时，将伤害的 50% 用于回复自身生命、补回减员。',
    flavor: '“红茶凉了没关系，反正真正解渴的并不是茶。”',
  },
  death_hand_of_death: {
    summary: '直取寿数的冥府勾魂禁咒。',
    effect: '直接抹杀多名敌兵。被抹杀的士兵本场无法复活，留下的残骸仍可用于招魂。对英雄造成巨额幽冥伤害。',
    flavor: '“寿数既尽，再华丽的弹幕也留不住离身的魂魄。”',
  },
  death_raise_vampires: {
    summary: '于暗夜血雾中苏醒的高阶招魂术。',
    effect: '从敌我活体部队的残骸中唤起血族眷属，与已招来的眷属合队。眷属能飞行，近战吸血且不受反击。',
  },
  death_sacrifice: {
    summary: '以命换命的彼岸献祭禁术。',
    effect: `献祭一队友军，将其剩余总生命的 ${SACRIFICE_HEALING_MULTIPLIER * 100}% 用于治疗另一名友军并补回减员。全图施法，无视遮挡。`,
    flavor: '“彼岸的天平一向公平，只是代价总由生者称量。”',
  },
  death_summon_ice_demon: {
    summary: '深渊隙间恶魔召请极寒魔仆的专属术式。',
    effect: '召来抗寒的深渊冰魔，与已召来的冰魔合队。冰魔近战命中时有机会冻结目标。',
    flavor: '“从深渊裂隙里钻出来的可不止红雾，还有冻彻骨髓的寒霜哦。”',
  },
};
