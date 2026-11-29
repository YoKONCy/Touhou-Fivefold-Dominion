/**
 * 《Touhou-H4》扩充自研东方纯净像素特效模块库聚合转发入口（59 种高辨识度双缓冲特效）
 *
 * 具体实现已按派系与类型拆分至 `src/renderer/vfx/custom/`：
 * - `deathAndCrimson.ts`：英雄符卡与幽冥公馆死亡/红雾/深渊系核心招牌 7 术
 * - `summons.ts`：9 种差异化生灵/元素/亡灵召请大阵
 * - `sealsAndWards.ts`：11 种东方专属结界、符箓、星盘、棱镜、弹幕、音律与影蔓特效
 * - `lifeAndOrder.ts`：10 种生命圣域/御币/六翼/莲台与秩序天眼/幻身特效
 * - `orderAndDeath.ts`：10 种秩序六角镜壁/剥符/红瞳与死亡冥蝶/血祭/蝠群/黄泉门特效
 * - `chaosAndNature.ts`：12 种混沌魔导反咒/厄星/屠龙与自然派系全套神兽专属召请阵
 */

export {
  fxTouhouAbyssGapRift,
  fxTouhouCrimsonMist,
  fxTouhouFrostPrison,
  fxTouhouGungnirLance,
  fxTouhouManaSiphon,
  fxTouhouVampiricClawBurst,
  fxTouhouWitherHourglass,
} from './vfx/custom/deathAndCrimson';

export {
  fxTouhouSummonBeastTotem,
  fxTouhouSummonCrypt,
  fxTouhouSummonEarth,
  fxTouhouSummonFairyRing,
  fxTouhouSummonFlora,
  fxTouhouSummonIceAbyss,
  fxTouhouSummonPhoenix,
  fxTouhouSummonWater,
  fxTouhouSummonWind,
} from './vfx/custom/summons';

export {
  fxTouhouCrimsonShackle,
  fxTouhouLunarAstrolabe,
  fxTouhouLunarHareBloom,
  fxTouhouMirrorPrism,
  fxTouhouOfudaSealRing,
  fxTouhouSakuraVortex,
  fxTouhouShadowTendrils,
  fxTouhouShrineBellRipple,
  fxTouhouStarDanmaku,
  fxTouhouWardDomePrism,
  fxTouhouYinYangDream,
} from './vfx/custom/sealsAndWards';

export {
  fxTouhouAngelicHaloDescent,
  fxTouhouCelestialAegis,
  fxTouhouFourSeasonsLotus,
  fxTouhouGoheiPurify,
  fxTouhouKarmaScales,
  fxTouhouLunarSightReticle,
  fxTouhouMartyrTether,
  fxTouhouMirageCloneSplit,
  fxTouhouPeaceLullaby,
  fxTouhouToriiSanctuary,
} from './vfx/custom/lifeAndOrder';

export {
  fxTouhouBloodAltarSigil,
  fxTouhouCowardiceDreadEye,
  fxTouhouCrimsonBatSwarm,
  fxTouhouEnchantStripRibbons,
  fxTouhouInkSealNullify,
  fxTouhouNetherButterflyFlock,
  fxTouhouPainMirrorHexwall,
  fxTouhouVoidManaDrain,
  fxTouhouWitherPetalDecay,
  fxTouhouYomiGateArch,
} from './vfx/custom/orderAndDeath';

export {
  fxTouhouArcanePrismReflector,
  fxTouhouCalamityBlackStar,
  fxTouhouDragonSlayerCrest,
  fxTouhouHellfireRuneCollar,
  fxTouhouSparkBurstFan,
  fxTouhouSummonBaizeSacredJade,
  fxTouhouSummonFaerieImmortal,
  fxTouhouSummonFortuneMallet,
  fxTouhouSummonKappaHydro,
  fxTouhouSummonPhoenixRebirth,
  fxTouhouSummonTenguGaleFan,
  fxTouhouSummonWhiteTigerRoar,
} from './vfx/custom/chaosAndNature';

/** 导出全部 59 个扩充自研东方特效键位清单 */
export const TOUHOU_EXTRA_CUSTOM_FX_IDS = [
  'gungnir_lance',
  'crimson_mist',
  'abyss_gap_rift',
  'vampiric_claw_burst',
  'frost_prison_shatter',
  'wither_hourglass',
  'mana_siphon_vortex',
  'summon_fairy_ring',
  'summon_beast_totem',
  'summon_elemental_wind',
  'summon_elemental_earth',
  'summon_elemental_fire',
  'summon_elemental_water',
  'summon_flora_bloom',
  'summon_undead_crypt',
  'summon_ice_abyss',
  'ofuda_seal_ring',
  'ward_dome_prism',
  'yin_yang_dream',
  'lunar_astrolabe_fx',
  'lunar_hare_bloom',
  'crimson_shackle_chains',
  'mirror_prism_shatter',
  'star_danmaku_spiral',
  'sakura_spirit_vortex',
  'shrine_bell_ripple',
  'shadow_tendrils',
  // v2 大幅降重扩充 32 款局域东方像素特效
  'torii_sanctuary_gate',
  'gohei_purify_sweep',
  'martyr_soul_tether',
  'retribution_karma_scales',
  'peace_lullaby_notes',
  'angelic_halo_descent',
  'four_seasons_ward_lotus',
  'celestial_aegis_pillars',
  'lunar_sight_reticle',
  'mirage_clone_split',
  'pain_mirror_hexwall',
  'enchant_strip_ribbons',
  'cowardice_dread_eye',
  'void_mana_drain_spiral',
  'nether_butterfly_flock',
  'ink_seal_nullify',
  'blood_altar_sigil',
  'crimson_bat_swarm',
  'yomi_gate_arch',
  'wither_petal_decay',
  'arcane_prism_reflector',
  'calamity_black_star',
  'hellfire_rune_collar',
  'dragon_slayer_crest',
  'spark_burst_fan',
  'summon_fortune_mallet',
  'summon_kappa_hydro',
  'summon_white_tiger_roar',
  'summon_tengu_gale_fan',
  'summon_baize_sacred_jade',
  'summon_faerie_immortal_lotus',
  'summon_phoenix_rebirth',
] as const;
