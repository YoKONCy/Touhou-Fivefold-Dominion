/**
 * 预设纯阵营 7 vs 7 满编战局工厂：支持「生命·信仰圣域」「混沌·魔导结社」「秩序·幻月庭园」三大完整 8 兵阵营任意两两对弈！
 *
 * 每阵营完整提供 A / B 两套互斥兵营路线：
 * - 信仰圣域（生命 · 博丽灵梦）：
 *   · A 阵：博丽毛玉 + 御札弓手 + 镇守狛犬(2×2) + 退魔剑士 + 净邪巫女 + 御柱天马(2×1)
 *   · B 阵：博丽毛玉 + 御札弓手 + 阴阳浮游炮 + 镇守狛犬(2×2) + 净邪巫女 + 神使(1×2)
 * - 魔导结社（混沌 · 雾雨魔理沙）：
 *   · A 阵：夜影使魔 + 魔法使 + 武装人形 + 禁忌之书(2×1) + 梦境兽(2×1) + 魔导巨像(2×2)
 *   · B 阵：夜影使魔 + 魔法使 + 禁忌之书(2×1) + 武装人形 + 法界之火(1×2) + 红莲魔龙(2×2)
 * - 幻月庭园（秩序 · 八意永琳）：
 *   · A 阵（净秽法阵）：竹林妖怪兔 + 玉兔掷弹兵 + 幻法狸妖 + 重装月兔近卫 + 幻月妖 + 净秽者(1×2)
 *   · B 阵（河童机神）：竹林妖怪兔 + 玉兔掷弹兵 + 重装月兔近卫 + 幻法狸妖 + 战斗 II 型(1×2) + 非想天则(2×2)
 */

import {
  createBattleState,
  type ArmyPlacementSlot,
  type CombatContentCatalog,
} from '@core/combatEngine';
import type { BattleState, CombatEvent, ControllerType, SideId } from '@core/types';
import {
  buildShrineNightBattleMap,
  CREATURE_DEFINITIONS,
  GAME_DATA_REGISTRY,
  HERO_DEFINITIONS,
  POTIONS,
  SPELL_CARDS,
  SPELLS,
} from './definitions';
import { LEGACY_NATURE_SUMMON_IDS } from './spells/summonTemplates';

export const TOUHOU_CATALOG: CombatContentCatalog = {
  ...GAME_DATA_REGISTRY,
  heroes: HERO_DEFINITIONS,
  creatures: CREATURE_DEFINITIONS,
  creatureIdAliases: LEGACY_NATURE_SUMMON_IDS,
  spells: SPELLS,
  spellCards: SPELL_CARDS,
  potions: POTIONS,
};

export type LineupVariant = 'A' | 'B' | 'C';
export type PlayableFactionId = 'life' | 'order' | 'chaos' | 'death' | 'might' | 'nature';

export const PLAYABLE_FACTION_META: Record<
  PlayableFactionId,
  {
    id: PlayableFactionId;
    short: string;
    name: string;
    heroName: string;
    themeColor: string;
    variantAName: string;
    variantBName: string;
    variantCName?: string;
    variantASummary: string;
    variantBSummary: string;
    variantCSummary?: string;
  }
> = {
  life: {
    id: 'life',
    short: '生命',
    name: '信仰圣域',
    heroName: '博丽灵梦',
    themeColor: '#e04f5f',
    variantCName: '破魔神阵',
    variantCSummary: '御守武士护阵，神乐舞者与破魔巨炮协同轰击',
    variantAName: '铁壁退魔',
    variantBName: '神使苏生',
    variantASummary: '博丽灵梦率镇守狛犬 / 退魔剑士 / 御柱天马正面对决',
    variantBSummary: '博丽灵梦率神使苏生 / 阴阳浮游炮无视障碍立体压制',
  },
  order: {
    id: 'order',
    short: '秩序',
    name: '幻月庭园',
    heroName: '八意永琳',
    themeColor: '#6699ff',
    variantAName: '净秽法阵',
    variantCName: '天工机阵',
    variantCSummary: '八意永琳以哨兵反隐、无人机前出定位，奇械师与机神匠师架设阵地。',
    variantBName: '河童机神',
    variantASummary: '八意永琳率净秽者 / 幻月妖 / 幻法狸妖与重装月兔近卫控场轰杀',
    variantBSummary: '八意永琳率 2×2 巨神非想天则 / 1×2 六臂战斗 II 型铁壁先攻推进',
  },
  chaos: {
    id: 'chaos',
    short: '混沌',
    name: '魔导结社',
    heroName: '雾雨魔理沙',
    themeColor: '#f6c945',
    variantCName: '丝偶工坊',
    variantCSummary: '魔理沙率炉灰火鼠、机动人形、秘法师和密偶大师出战，武装人形协同冲阵。',
    variantAName: '魔导巨像',
    variantBName: '法界魔龙',
    variantASummary: '雾雨魔理沙率魔导巨像全扫 / 梦境兽震慑 / 武装人形格挡强突',
    variantBSummary: '雾雨魔理沙率红莲魔龙全魔免吐息 / 法界之火烈焰护盾狂轰',
  },
  death: {
    id: 'death',
    short: '死亡',
    name: '幽冥公馆',
    heroName: '蕾米莉亚',
    themeColor: '#b556e8',
    variantCName: '彼岸行军',
    variantCSummary: '僵尸、摆渡人、阎魔与无头骑士率队渡过彼岸。',
    variantAName: '红魔亡灵',
    variantBName: '深渊瘴毒',
    variantASummary: '蕾米莉亚率骸骨巨龙 / 血族眷属吸血 / 怨灵衰老与小恶魔吸蓝强袭',
    variantBSummary: '蕾米莉亚率深渊隙间恶魔全图瞬移召冰魔 / 毒瘴妖剧毒 / 地狱鸦三翼裂袭',
  },
  might: {
    id: 'might',
    short: '力量',
    name: '武艺旧都',
    heroName: '星熊勇仪',
    themeColor: '#e87a3e',
    variantCName: '鬼王鼓阵',
    variantCSummary: '勇仪率太鼓手、山蜘蛛、赤链武者和四臂鬼王出战，以蛛丝、链钩与投掷控制阵形。',
    variantAName: '鬼阵轰雷',
    variantBName: '血祭熔岩',
    variantASummary: '星熊勇仪率掷山大力鬼全环投岩 / 赤雷巨鹏稳定天罚 / 狂战士死斗与巡回猎犬折返强袭',
    variantBSummary: '星熊勇仪率熔岩巨兽碎甲抗火 / 红祭司战争血祭护盾 / 鬼族先锋先攻正面碾压',
  },
  nature: {
    id: 'nature',
    short: '自然',
    name: '翠岚灵境',
    heroName: '茨木华扇',
    themeColor: '#48c78e',
    variantAName: '仙山苍岚',
    variantBName: '灵仙风律',
    variantCName: '万象式神',
    variantASummary: '茨木华扇率炽焰不死鸟三格火息浴火重生 / 苍岚天鹰无限反击 / 虎灵兽先攻突阵',
    variantBSummary: '茨木华扇率道法灵仙天生魔镜五系施法 / 圣林白泽致盲抗魔 / 风神游侠穿障连射',
    variantCSummary: '茨木华扇率座敷童子 / 溪谷河童 / 四大元素灵 / 荆棘妖花 / 大天狗（八大专属召唤测试满编）',
  },
};

export const LINEUP_VARIANT_META: Record<
  LineupVariant,
  { short: string; title: string; summary: string }
> = {
  A: {
    short: '阵A',
    title: 'A 阵 · 主战路线 A',
    summary: '生命（御柱天马）· 秩序（净秽者）· 混沌（魔导巨像）· 死亡（骸骨巨龙）· 力量（赤雷巨鹏）· 自然（炽焰不死鸟/苍岚天鹰）',
  },
  B: {
    short: '阵B',
    title: 'B 阵 · 主战路线 B',
    summary: '生命（神使）· 秩序（非想天则）· 混沌（红莲魔龙）· 死亡（深渊隙间恶魔）· 力量（熔岩巨兽）· 自然（道法灵仙/圣林白泽）',
  },
  C: {
    short: '阵C',
    title: 'C 阵 · 阵营特色编队',
    summary: '秩序天工机阵、混沌丝偶工坊、力量鬼王鼓阵、死亡彼岸行军、自然万象式神，其余阵营使用 B 阵。',
  },
};

export interface PresetBattleOptions {
  mode: 'vs_ai' | 'hotseat';
  balancePreset?: 'classic_h4' | 'equilibris_tuned';
  lineupVariant?: LineupVariant;
  leftFaction?: PlayableFactionId;
  rightFaction?: PlayableFactionId;
  seed?: number;
}

/**
 * 为指定阵营与左右战线生成 7 格满编合法落位（严格避开全部岩石、水域与高耸障碍，支持 1×1~2×2 任意多格体积！）
 */
export function buildFactionArmySlots(
  faction: PlayableFactionId,
  side: SideId,
  variant: LineupVariant,
): ArmyPlacementSlot[] {
  if (variant === 'C' && faction === 'life') {
    const newTroops: Record<string, string> = { kedama: 'shide_child', yinyang_turret: 'omamori_samurai',
      prayer_maiden: 'kagura_dancer', hakurei_seraph: 'exorcism_cannon' };
    return buildFactionArmySlots(faction, side, 'B').map(slot => ({ ...slot, defId: newTroops[slot.defId] ?? slot.defId }));
  }
  if (variant === 'C' && (faction === 'chaos' || faction === 'might' || faction === 'death' || faction === 'order')) {
    const replacements: Record<string, string> = faction === 'chaos'
      ? { forest_shadow_imp: 'cinder_mouse', grimoire_familiar: 'mobile_doll', miasma_nightmare: 'arcane_hexer', arcane_colossus: 'puppet_master' }
      : faction === 'order' ? { youkai_rabbit: 'recon_sentry', tanuki_illusionist: 'autonomous_drone', lunar_genie: 'artificer', purity_titan: 'mecha_artificer_master' }
      : faction === 'death' ? { corpse_husk: 'zombie', wraith_spirit: 'ferryman', crimson_vampire: 'yama', bone_dragon: 'headless_knight' }
      : { might_berserker: 'taiko_drummer', might_roaming_hound: 'mountain_spider', might_mountain_thrower: 'red_chain_warrior', might_crimson_thunderbird: 'four_arm_oni' };
    return buildFactionArmySlots(faction, side, 'A').map(slot => {
      const defId = replacements[slot.defId] ?? slot.defId;
      // 左阵无人机停在匠师侧翼，相隔两格，开局即可提供点防御。
      const row = side === 'left' && defId === 'autonomous_drone' ? 10 : slot.row;
      return { ...slot, defId, row };
    });
  }
  if (faction === 'life') {
    if (side === 'left') {
      return variant === 'A'
        ? [
            { kind: 'hero', defId: 'hero_reimu', col: -2, row: 7 },
            { kind: 'creature', defId: 'kedama', count: 20, col: 1, row: 14 },
            { kind: 'creature', defId: 'ofuda_archer', count: 16, col: -1, row: 3 },
            { kind: 'creature', defId: 'shrine_komainu', count: 8, col: 2, row: 6 },
            { kind: 'creature', defId: 'exorcist_blade', count: 5, col: 2, row: 2 },
            { kind: 'creature', defId: 'prayer_maiden', count: 5, col: -2, row: 11 },
            { kind: 'creature', defId: 'onbashira_steed', count: 3, col: 0, row: 11 },
          ]
        : [
            { kind: 'hero', defId: 'hero_reimu', col: -2, row: 7 },
            { kind: 'creature', defId: 'kedama', count: 20, col: 1, row: 14 },
            { kind: 'creature', defId: 'ofuda_archer', count: 16, col: -1, row: 3 },
            { kind: 'creature', defId: 'yinyang_turret', count: 8, col: 2, row: 2 },
            { kind: 'creature', defId: 'shrine_komainu', count: 7, col: 2, row: 6 },
            { kind: 'creature', defId: 'prayer_maiden', count: 5, col: -2, row: 11 },
            { kind: 'creature', defId: 'hakurei_seraph', count: 2, col: 0, row: 10 },
          ];
    }
    return variant === 'A'
      ? [
          { kind: 'hero', defId: 'hero_reimu', col: 22, row: 13 },
          { kind: 'creature', defId: 'kedama', count: 20, col: 18, row: 19 },
          { kind: 'creature', defId: 'ofuda_archer', count: 16, col: 21, row: 8 },
          { kind: 'creature', defId: 'shrine_komainu', count: 8, col: 18, row: 13 },
          { kind: 'creature', defId: 'exorcist_blade', count: 5, col: 19, row: 5 },
          { kind: 'creature', defId: 'prayer_maiden', count: 5, col: 21, row: 16 },
          { kind: 'creature', defId: 'onbashira_steed', count: 3, col: 18, row: 10 },
        ]
      : [
          { kind: 'hero', defId: 'hero_reimu', col: 22, row: 13 },
          { kind: 'creature', defId: 'kedama', count: 20, col: 18, row: 19 },
          { kind: 'creature', defId: 'ofuda_archer', count: 16, col: 21, row: 8 },
          { kind: 'creature', defId: 'yinyang_turret', count: 8, col: 19, row: 5 },
          { kind: 'creature', defId: 'shrine_komainu', count: 7, col: 18, row: 13 },
          { kind: 'creature', defId: 'prayer_maiden', count: 5, col: 21, row: 16 },
          { kind: 'creature', defId: 'hakurei_seraph', count: 2, col: 19, row: 10 },
        ];
  }

  if (faction === 'chaos') {
    if (side === 'right') {
      return variant === 'A'
        ? [
            { kind: 'hero', defId: 'hero_marisa', col: 22, row: 13 },
            { kind: 'creature', defId: 'forest_shadow_imp', count: 22, col: 18, row: 19 },
            { kind: 'creature', defId: 'broom_caster', count: 16, col: 21, row: 8 },
            { kind: 'creature', defId: 'hourai_doll', count: 8, col: 18, row: 14 },
            { kind: 'creature', defId: 'grimoire_familiar', count: 8, col: 20, row: 16 },
            { kind: 'creature', defId: 'miasma_nightmare', count: 4, col: 18, row: 5 },
            { kind: 'creature', defId: 'arcane_colossus', count: 2, col: 18, row: 10 },
          ]
        : [
            { kind: 'hero', defId: 'hero_marisa', col: 22, row: 13 },
            { kind: 'creature', defId: 'forest_shadow_imp', count: 22, col: 18, row: 19 },
            { kind: 'creature', defId: 'broom_caster', count: 16, col: 21, row: 8 },
            { kind: 'creature', defId: 'grimoire_familiar', count: 7, col: 20, row: 16 },
            { kind: 'creature', defId: 'hourai_doll', count: 7, col: 18, row: 14 },
            { kind: 'creature', defId: 'starfire_efreet', count: 4, col: 19, row: 4 },
            { kind: 'creature', defId: 'crimson_star_dragon', count: 1, col: 18, row: 10 },
          ];
    }
    return variant === 'A'
      ? [
          { kind: 'hero', defId: 'hero_marisa', col: -2, row: 7 },
          { kind: 'creature', defId: 'forest_shadow_imp', count: 22, col: 1, row: 14 },
          { kind: 'creature', defId: 'broom_caster', count: 16, col: -1, row: 3 },
          { kind: 'creature', defId: 'hourai_doll', count: 8, col: 3, row: 6 },
          { kind: 'creature', defId: 'grimoire_familiar', count: 8, col: -2, row: 11 },
          { kind: 'creature', defId: 'miasma_nightmare', count: 4, col: 2, row: 2 },
          { kind: 'creature', defId: 'arcane_colossus', count: 2, col: 1, row: 9 },
        ]
      : [
          { kind: 'hero', defId: 'hero_marisa', col: -2, row: 7 },
          { kind: 'creature', defId: 'forest_shadow_imp', count: 22, col: 1, row: 14 },
          { kind: 'creature', defId: 'broom_caster', count: 16, col: -1, row: 3 },
          { kind: 'creature', defId: 'grimoire_familiar', count: 7, col: -2, row: 11 },
          { kind: 'creature', defId: 'hourai_doll', count: 7, col: 3, row: 6 },
          { kind: 'creature', defId: 'starfire_efreet', count: 4, col: 2, row: 2 },
          { kind: 'creature', defId: 'crimson_star_dragon', count: 1, col: 1, row: 10 },
        ];
  }

  // 幻月庭园 · 秩序系（八意永琳率 8 兵种 A/B 双路线满编）
  if (faction === 'order') {
    if (side === 'left') {
    return variant === 'A'
      ? [
          { kind: 'hero', defId: 'hero_eirin', col: -2, row: 7 },
          { kind: 'creature', defId: 'youkai_rabbit', count: 19, col: 1, row: 14 },
          { kind: 'creature', defId: 'lunar_slinger', count: 19, col: -1, row: 3 },
          { kind: 'creature', defId: 'armored_lunar_guard', count: 8, col: 2, row: 6 },
          { kind: 'creature', defId: 'tanuki_illusionist', count: 8, col: -2, row: 11 },
          { kind: 'creature', defId: 'lunar_genie', count: 5, col: 2, row: 2 },
          { kind: 'creature', defId: 'purity_titan', count: 2, col: 0, row: 10 },
        ]
      : [
          { kind: 'hero', defId: 'hero_eirin', col: -2, row: 7 },
          { kind: 'creature', defId: 'youkai_rabbit', count: 19, col: 1, row: 14 },
          { kind: 'creature', defId: 'lunar_slinger', count: 19, col: -1, row: 3 },
          { kind: 'creature', defId: 'armored_lunar_guard', count: 8, col: 3, row: 6 },
          { kind: 'creature', defId: 'tanuki_illusionist', count: 7, col: -2, row: 11 },
          { kind: 'creature', defId: 'combat_mk2', count: 4, col: 2, row: 2 },
          { kind: 'creature', defId: 'hisoutensoku', count: 2, col: 0, row: 10 },
        ];
  }
  return variant === 'A'
    ? [
        { kind: 'hero', defId: 'hero_eirin', col: 22, row: 13 },
        { kind: 'creature', defId: 'youkai_rabbit', count: 19, col: 18, row: 19 },
        { kind: 'creature', defId: 'lunar_slinger', count: 19, col: 21, row: 8 },
        { kind: 'creature', defId: 'armored_lunar_guard', count: 8, col: 18, row: 14 },
        { kind: 'creature', defId: 'tanuki_illusionist', count: 8, col: 21, row: 16 },
        { kind: 'creature', defId: 'lunar_genie', count: 5, col: 19, row: 5 },
        { kind: 'creature', defId: 'purity_titan', count: 2, col: 19, row: 10 },
      ]
    : [
        { kind: 'hero', defId: 'hero_eirin', col: 22, row: 13 },
        { kind: 'creature', defId: 'youkai_rabbit', count: 19, col: 18, row: 19 },
        { kind: 'creature', defId: 'lunar_slinger', count: 19, col: 21, row: 8 },
        { kind: 'creature', defId: 'armored_lunar_guard', count: 8, col: 18, row: 14 },
        { kind: 'creature', defId: 'tanuki_illusionist', count: 7, col: 21, row: 16 },
        { kind: 'creature', defId: 'combat_mk2', count: 4, col: 18, row: 5 },
        { kind: 'creature', defId: 'hisoutensoku', count: 2, col: 17, row: 10 },
      ];
  }

  // 武艺旧都 · 星熊勇仪领队，C 阵沿用 A 阵的部署格。
  if (faction === 'might') {
    if (side === 'left') {
      return variant === 'A'
        ? [
            { kind: 'hero', defId: 'hero_yuugi', col: -2, row: 7 },
            { kind: 'creature', defId: 'might_berserker', count: 16, col: 1, row: 14 },
            { kind: 'creature', defId: 'might_javelineer', count: 16, col: -1, row: 3 },
            { kind: 'creature', defId: 'might_oni_vanguard', count: 8, col: 2, row: 2 },
            { kind: 'creature', defId: 'might_roaming_hound', count: 8, col: -2, row: 11 },
            { kind: 'creature', defId: 'might_mountain_thrower', count: 4, col: 2, row: 6 },
            { kind: 'creature', defId: 'might_crimson_thunderbird', count: 2, col: 0, row: 10 },
          ]
        : [
            { kind: 'hero', defId: 'hero_yuugi', col: -2, row: 7 },
            { kind: 'creature', defId: 'might_berserker', count: 16, col: 1, row: 14 },
            { kind: 'creature', defId: 'might_javelineer', count: 16, col: -1, row: 3 },
            { kind: 'creature', defId: 'might_roaming_hound', count: 8, col: 2, row: 2 },
            { kind: 'creature', defId: 'might_oni_vanguard', count: 8, col: 2, row: 6 },
            { kind: 'creature', defId: 'might_red_priest', count: 4, col: -2, row: 11 },
            { kind: 'creature', defId: 'might_lava_behemoth', count: 2, col: 0, row: 10 },
          ];
    }
    return variant === 'A'
      ? [
          { kind: 'hero', defId: 'hero_yuugi', col: 22, row: 13 },
          { kind: 'creature', defId: 'might_berserker', count: 16, col: 18, row: 19 },
          { kind: 'creature', defId: 'might_javelineer', count: 16, col: 21, row: 8 },
          { kind: 'creature', defId: 'might_oni_vanguard', count: 8, col: 19, row: 5 },
          { kind: 'creature', defId: 'might_roaming_hound', count: 8, col: 21, row: 16 },
          { kind: 'creature', defId: 'might_mountain_thrower', count: 4, col: 18, row: 13 },
          { kind: 'creature', defId: 'might_crimson_thunderbird', count: 2, col: 17, row: 10 },
        ]
      : [
          { kind: 'hero', defId: 'hero_yuugi', col: 22, row: 13 },
          { kind: 'creature', defId: 'might_berserker', count: 16, col: 18, row: 19 },
          { kind: 'creature', defId: 'might_javelineer', count: 16, col: 21, row: 8 },
          { kind: 'creature', defId: 'might_roaming_hound', count: 8, col: 19, row: 5 },
          { kind: 'creature', defId: 'might_oni_vanguard', count: 8, col: 18, row: 14 },
          { kind: 'creature', defId: 'might_red_priest', count: 4, col: 21, row: 16 },
          { kind: 'creature', defId: 'might_lava_behemoth', count: 2, col: 17, row: 10 },
        ];
  }

  // 翠岚灵境 · 自然系（茨木华扇率 A/B 双主战路线 + C 阵八大召唤测试满编）
  if (faction === 'nature') {
    if (side === 'left') {
      if (variant === 'C') {
        return [
          { kind: 'hero', defId: 'hero_kasen', col: -2, row: 7 },
          { kind: 'creature', defId: 'summon_leprechaun', count: 22, col: -1, row: 3 },
          { kind: 'creature', defId: 'summon_satyr', count: 10, col: 1, row: 14 },
          { kind: 'creature', defId: 'summon_air_elemental', count: 6, col: 0, row: 4 },
          { kind: 'creature', defId: 'summon_fire_elemental', count: 5, col: 2, row: 2 },
          { kind: 'creature', defId: 'summon_earth_elemental', count: 4, col: 2, row: 6 },
          { kind: 'creature', defId: 'summon_water_elemental', count: 5, col: -2, row: 10 },
          { kind: 'creature', defId: 'summon_waspwort', count: 5, col: 2, row: 12 },
          { kind: 'creature', defId: 'summon_mantis', count: 2, col: 0, row: 9 },
        ];
      }
      return variant === 'A'
        ? [
            { kind: 'hero', defId: 'hero_kasen', col: -2, row: 7 },
            { kind: 'creature', defId: 'nature_sprite', count: 26, col: 1, row: 14 },
            { kind: 'creature', defId: 'nature_white_wolf', count: 18, col: -1, row: 3 },
            { kind: 'creature', defId: 'nature_tiger_spirit', count: 8, col: 2, row: 2 },
            { kind: 'creature', defId: 'nature_wind_ranger', count: 10, col: -2, row: 11 },
            { kind: 'creature', defId: 'nature_sky_eagle', count: 4, col: 2, row: 6 },
            { kind: 'creature', defId: 'nature_phoenix', count: 2, col: 0, row: 10 },
          ]
        : [
            { kind: 'hero', defId: 'hero_kasen', col: -2, row: 7 },
            { kind: 'creature', defId: 'nature_sprite', count: 26, col: 1, row: 14 },
            { kind: 'creature', defId: 'nature_white_wolf', count: 18, col: -1, row: 3 },
            { kind: 'creature', defId: 'nature_wind_ranger', count: 12, col: -2, row: 11 },
            { kind: 'creature', defId: 'nature_tiger_spirit', count: 7, col: 2, row: 2 },
            { kind: 'creature', defId: 'nature_bai_ze', count: 4, col: 2, row: 6 },
            { kind: 'creature', defId: 'nature_faerie_spirit', count: 2, col: 0, row: 10 },
          ];
    }
    if (variant === 'C') {
      return [
        { kind: 'hero', defId: 'hero_kasen', col: 22, row: 13 },
        { kind: 'creature', defId: 'summon_leprechaun', count: 22, col: 18, row: 19 },
        { kind: 'creature', defId: 'summon_satyr', count: 10, col: 21, row: 8 },
        { kind: 'creature', defId: 'summon_air_elemental', count: 6, col: 20, row: 11 },
        { kind: 'creature', defId: 'summon_fire_elemental', count: 5, col: 19, row: 4 },
        { kind: 'creature', defId: 'summon_earth_elemental', count: 4, col: 18, row: 13 },
        { kind: 'creature', defId: 'summon_water_elemental', count: 5, col: 21, row: 16 },
        { kind: 'creature', defId: 'summon_waspwort', count: 5, col: 17, row: 6 },
        { kind: 'creature', defId: 'summon_mantis', count: 2, col: 17, row: 10 },
      ];
    }
    return variant === 'A'
      ? [
          { kind: 'hero', defId: 'hero_kasen', col: 22, row: 13 },
          { kind: 'creature', defId: 'nature_sprite', count: 26, col: 18, row: 19 },
          { kind: 'creature', defId: 'nature_white_wolf', count: 18, col: 21, row: 8 },
          { kind: 'creature', defId: 'nature_tiger_spirit', count: 8, col: 18, row: 5 },
          { kind: 'creature', defId: 'nature_wind_ranger', count: 10, col: 21, row: 16 },
          { kind: 'creature', defId: 'nature_sky_eagle', count: 4, col: 18, row: 13 },
          { kind: 'creature', defId: 'nature_phoenix', count: 2, col: 17, row: 10 },
        ]
      : [
          { kind: 'hero', defId: 'hero_kasen', col: 22, row: 13 },
          { kind: 'creature', defId: 'nature_sprite', count: 26, col: 18, row: 19 },
          { kind: 'creature', defId: 'nature_white_wolf', count: 18, col: 21, row: 8 },
          { kind: 'creature', defId: 'nature_wind_ranger', count: 12, col: 21, row: 16 },
          { kind: 'creature', defId: 'nature_tiger_spirit', count: 7, col: 18, row: 5 },
          { kind: 'creature', defId: 'nature_bai_ze', count: 4, col: 18, row: 13 },
          { kind: 'creature', defId: 'nature_faerie_spirit', count: 2, col: 19, row: 10 },
        ];
  }

  // 幽冥公馆 · 死亡系（蕾米莉亚率 8 兵种 A/B 双路线满编）
  if (side === 'left') {
    return variant === 'A'
      ? [
          { kind: 'hero', defId: 'hero_remilia', col: -2, row: 7 },
          { kind: 'creature', defId: 'corpse_husk', count: 21, col: 1, row: 14 },
          { kind: 'creature', defId: 'koakuma_imp', count: 20, col: -1, row: 3 },
          { kind: 'creature', defId: 'wraith_spirit', count: 8, col: 2, row: 6 },
          { kind: 'creature', defId: 'hell_raven', count: 7, col: 2, row: 2 },
          { kind: 'creature', defId: 'crimson_vampire', count: 4, col: -2, row: 11 },
          { kind: 'creature', defId: 'bone_dragon', count: 2, col: 1, row: 10 },
        ]
      : [
          { kind: 'hero', defId: 'hero_remilia', col: -2, row: 7 },
          { kind: 'creature', defId: 'corpse_husk', count: 21, col: 1, row: 14 },
          { kind: 'creature', defId: 'koakuma_imp', count: 20, col: -1, row: 3 },
          { kind: 'creature', defId: 'hell_raven', count: 8, col: 2, row: 2 },
          { kind: 'creature', defId: 'wraith_spirit', count: 7, col: 2, row: 6 },
          { kind: 'creature', defId: 'miasma_venom_youkai', count: 4, col: -2, row: 11 },
          { kind: 'creature', defId: 'abyss_gap_devil', count: 2, col: 0, row: 10 },
        ];
  }
  return variant === 'A'
    ? [
        { kind: 'hero', defId: 'hero_remilia', col: 22, row: 13 },
        { kind: 'creature', defId: 'corpse_husk', count: 21, col: 18, row: 19 },
        { kind: 'creature', defId: 'koakuma_imp', count: 20, col: 21, row: 8 },
        { kind: 'creature', defId: 'wraith_spirit', count: 8, col: 18, row: 13 },
        { kind: 'creature', defId: 'hell_raven', count: 7, col: 18, row: 5 },
        { kind: 'creature', defId: 'crimson_vampire', count: 4, col: 21, row: 16 },
        { kind: 'creature', defId: 'bone_dragon', count: 2, col: 18, row: 10 },
      ]
    : [
        { kind: 'hero', defId: 'hero_remilia', col: 22, row: 13 },
        { kind: 'creature', defId: 'corpse_husk', count: 21, col: 18, row: 19 },
        { kind: 'creature', defId: 'koakuma_imp', count: 20, col: 21, row: 8 },
        { kind: 'creature', defId: 'hell_raven', count: 8, col: 18, row: 5 },
        { kind: 'creature', defId: 'wraith_spirit', count: 7, col: 18, row: 13 },
        { kind: 'creature', defId: 'miasma_venom_youkai', count: 4, col: 21, row: 16 },
        { kind: 'creature', defId: 'abyss_gap_devil', count: 2, col: 19, row: 10 },
      ];
}

export function createReimuVsMarisaBattle(
  options: PresetBattleOptions = { mode: 'vs_ai' },
): { state: BattleState; events: CombatEvent[] } {
  const map = buildShrineNightBattleMap();
  const variant: LineupVariant = options.lineupVariant ?? 'A';
  const leftFaction: PlayableFactionId = options.leftFaction ?? 'life';
  const rightFaction: PlayableFactionId = options.rightFaction ?? 'chaos';

  const leftSlots = buildFactionArmySlots(leftFaction, 'left', variant);
  const rightSlots = buildFactionArmySlots(rightFaction, 'right', variant);

  const controllers: Record<SideId, ControllerType> =
    options.mode === 'hotseat'
      ? { left: 'human', right: 'human' }
      : { left: 'human', right: 'ai' };

  return createBattleState(
    {
      battleId: `shrine_night_${leftFaction}_vs_${rightFaction}_${variant.toLowerCase()}`,
      seed: options.seed ?? 20261125,
      mapWidth: map.width,
      mapHeight: map.height,
      tiles: map.tiles,
      leftSlots,
      rightSlots,
      controllers,
      balancePreset: options.balancePreset ?? 'equilibris_tuned',
    },
    TOUHOU_CATALOG,
  );
}
