import type { PlayableFactionId } from '../../data/battlePresets';
import { nativeFlight } from '../sprites/flight';
import type { DotId } from '../sprites/dot';
import { HD_RIG_SPECS } from '../sprites/originals';

export const marchFactions = {
  life: '生命', order: '秩序', death: '死亡', chaos: '混沌', nature: '自然', might: '力量',
} as const satisfies Record<PlayableFactionId, string>;

function entry<const Id extends DotId>(id: Id, faction: PlayableFactionId, key: string, name: string, scale: number) {
  const flight = nativeFlight(id);
  return { id, faction, key, name, scale, flight, flying: !!flight, spec: HD_RIG_SPECS[id] };
}

// 桥上演武名册独立于实际编队。比例取旧稿基准，变身和步战共用原兵种的脚底坐标系。
export const marchRoster = [
  entry('creature_exorcist_blade', 'life', 'blade', '退魔剑士', 0.4),
  entry('creature_onbashira_steed', 'life', 'steed', '御柱天马', 0.5),
  entry('creature_omamori_samurai', 'life', 'samurai', '御守武士', 0.4),
  entry('creature_ofuda_archer', 'life', 'archer', '御札弓手', 0.4),
  entry('creature_shide_child', 'life', 'child', '纸垂童子', 0.4),
  entry('creature_kagura_dancer', 'life', 'dancer', '神乐舞者', 0.4),
  entry('creature_hakurei_seraph', 'life', 'seraph', '神使', 0.46),
  entry('creature_kedama', 'life', 'kedama', '博丽毛玉', 0.4),
  entry('creature_komainu', 'life', 'komainu', '镇守狛犬', 0.49),
  entry('creature_yinyang_turret', 'life', 'turret', '阴阳浮游炮', 0.4),
  entry('creature_prayer_maiden', 'life', 'maiden', '净邪巫女', 0.4),
  entry('creature_exorcism_cannon', 'life', 'cannon', '破魔巨炮', 0.49),
  entry('hero_reimu', 'life', 'reimu', '博丽灵梦', 0.42),

  entry('hero_eirin', 'order', 'eirin', '八意永琳', 0.42),
  entry('creature_rabbit', 'order', 'rabbit', '竹林妖怪兔', 0.4),
  entry('creature_rabbit_transformed', 'order', 'rabbit-form', '兔化真身', 0.4),
  entry('creature_lunar_slinger', 'order', 'slinger', '玉兔掷弹兵', 0.4),
  entry('creature_recon_sentry', 'order', 'sentry', '侦查哨兵', 0.4),
  entry('creature_armored_lunar_guard', 'order', 'guard', '重装月兔近卫', 0.4),
  entry('creature_tanuki_illusionist', 'order', 'tanuki', '幻法狸妖', 0.4),
  entry('creature_autonomous_drone', 'order', 'drone', '自律型无人机', 0.4),
  entry('creature_lunar_genie', 'order', 'genie', '幻月妖', 0.4),
  entry('creature_combat_mk2', 'order', 'mk2', '战斗 II 型', 0.48),
  entry('creature_artificer', 'order', 'artificer', '奇械师', 0.4),
  entry('creature_purity_titan', 'order', 'titan', '净秽者', 0.47),
  entry('creature_hisoutensoku', 'order', 'hisoutensoku', '非想天则', 0.49),
  entry('creature_mecha_artificer_master', 'order', 'machinist', '机神匠师', 0.4),

  entry('hero_remilia', 'death', 'remilia', '蕾米莉亚', 0.42),
  entry('creature_corpse_husk', 'death', 'skeleton', '尸壳', 0.4),
  entry('creature_koakuma_imp', 'death', 'koakuma', '小恶魔', 0.4),
  entry('creature_zombie', 'death', 'zombie', '僵尸', 0.4),
  entry('creature_wraith_spirit', 'death', 'wraith', '怨灵', 0.46),
  entry('creature_hell_raven', 'death', 'raven', '地狱鸦', 0.46),
  entry('creature_ferryman', 'death', 'ferryman', '摆渡人', 0.4),
  entry('creature_crimson_vampire', 'death', 'vampire', '血族眷属', 0.4),
  entry('creature_miasma_venom', 'death', 'venom', '毒瘴妖', 0.4),
  entry('creature_yama', 'death', 'yama', '阎魔', 0.4),
  entry('creature_abyss_ice_demon', 'death', 'ice-demon', '深渊冰魔', 0.4),
  entry('creature_bone_dragon', 'death', 'bone-dragon', '骸骨巨龙', 0.5),
  entry('creature_abyss_gap_devil', 'death', 'devil', '深渊隙间恶魔', 0.46),
  entry('creature_headless_knight', 'death', 'knight', '无头骑士', 0.5),
  entry('creature_headless_knight_dismounted', 'death', 'dismounted', '无头骑士 · 步战', 0.46),

  entry('hero_marisa', 'chaos', 'marisa', '雾雨魔理沙', 0.42),
  entry('creature_shadow_imp', 'chaos', 'imp', '夜影使魔', 0.4),
  entry('creature_broom_caster', 'chaos', 'witch', '魔法使', 0.4),
  entry('creature_cinder_mouse', 'chaos', 'mouse', '炉灰火鼠', 0.4),
  entry('creature_hourai_doll', 'chaos', 'doll', '武装人形', 0.4),
  entry('creature_mobile_doll', 'chaos', 'mobile', '机动人形', 0.4),
  entry('creature_grimoire', 'chaos', 'grimoire', '禁忌之书', 0.46),
  entry('creature_nightmare', 'chaos', 'nightmare', '梦境兽', 0.46),
  entry('creature_efreet', 'chaos', 'efreet', '法界之火', 0.46),
  entry('creature_arcane_hexer', 'chaos', 'hexer', '秘法师', 0.4),
  entry('creature_arcane_colossus', 'chaos', 'colossus', '魔导巨像', 0.49),
  entry('creature_crimson_dragon', 'chaos', 'dragon', '红莲魔龙', 0.5),
  entry('creature_puppet_master', 'chaos', 'puppet', '密偶大师', 0.42),

  entry('hero_kasen', 'nature', 'kasen', '茨木华扇', 0.42),
  entry('creature_nature_sprite', 'nature', 'sprite', '小妖精', 0.4),
  entry('creature_nature_white_wolf', 'nature', 'wolf', '白狼哨', 0.4),
  entry('creature_kamaitachi', 'nature', 'weasel', '镰鼬', 0.4),
  entry('creature_nature_tiger_spirit', 'nature', 'tiger', '虎灵兽', 0.46),
  entry('creature_nature_wind_ranger', 'nature', 'ranger', '风神游侠', 0.4),
  entry('creature_kudzu_treant', 'nature', 'treant', '葛藤树精', 0.46),
  entry('creature_nature_sky_eagle', 'nature', 'eagle', '苍岚天鹰', 0.49),
  entry('creature_nature_bai_ze', 'nature', 'baize', '圣林白泽', 0.49),
  entry('creature_nature_phoenix', 'nature', 'phoenix', '炽焰不死鸟', 0.49),
  entry('creature_nature_faerie_spirit', 'nature', 'faerie', '道法灵仙', 0.46),
  entry('creature_spirit_caller', 'nature', 'caller', '唤灵者', 0.4),
  entry('creature_nature_leprechaun', 'nature', 'zashiki', '座敷童子', 0.4),
  entry('creature_nature_satyr', 'nature', 'kappa', '溪谷河童', 0.4),
  entry('creature_nature_waspwort', 'nature', 'waspwort', '荆棘妖花', 0.46),
  entry('creature_nature_tengu', 'nature', 'tengu', '大天狗', 0.46),
  entry('creature_nature_air_elem', 'nature', 'air', '青岚风灵', 0.4),
  entry('creature_nature_fire_elem', 'nature', 'fire', '业火炎灵', 0.46),
  entry('creature_nature_water_elem', 'nature', 'water', '沧澜水灵', 0.46),
  entry('creature_nature_earth_elem', 'nature', 'earth', '磐岳岩灵', 0.49),

  entry('hero_yuugi', 'might', 'yuugi', '星熊勇仪', 0.42),
  entry('creature_might_berserker', 'might', 'berserker', '狂战士', 0.4),
  entry('creature_might_javelineer', 'might', 'javelin', '标枪手', 0.4),
  entry('creature_taiko_drummer', 'might', 'taiko', '太鼓手', 0.4),
  entry('creature_might_oni_vanguard', 'might', 'vanguard', '鬼族先锋', 0.4),
  entry('creature_might_roaming_hound', 'might', 'hound', '巡回猎犬', 0.4),
  entry('creature_mountain_spider', 'might', 'spider', '山蜘蛛', 0.4),
  entry('creature_might_mountain_thrower', 'might', 'thrower', '掷山大力鬼', 0.49),
  entry('creature_might_red_priest', 'might', 'priest', '红祭司', 0.46),
  entry('creature_red_chain_warrior', 'might', 'chain', '赤链武者', 0.43),
  entry('creature_might_crimson_thunderbird', 'might', 'roc', '赤雷巨鹏', 0.49),
  entry('creature_might_lava_behemoth', 'might', 'behemoth', '熔岩巨兽', 0.5),
  entry('creature_four_arm_oni', 'might', 'oni', '四臂鬼王', 0.5),
];

type MarchEntry = (typeof marchRoster)[number];
export type MarchUnit = MarchEntry['id'];
export const models = Object.fromEntries(marchRoster.map(item => [item.id, item])) as Record<MarchUnit, MarchEntry> satisfies Record<DotId, MarchEntry>;
