/**
 * 自然派系常规法术与双修恶魔召唤的特效编排
 */

import { DEATH_SPELL_VFX_CATALOG } from './death';
import type { SpellVfxChoreography } from './types';

export const NATURE_SPELL_VFX_CATALOG: Record<string, SpellVfxChoreography> = {
  nature_summon_imp: {
    casterFx: 'spawn_portal', casterPalette: 'scarlet_moon',
    impactFx: 'mana_siphon_vortex', impactPalette: 'death_nether',
    sound: 'spell_buff', shake: 2,
  },
  nature_summon_cerberus: {
    casterFx: 'spawn_portal', casterPalette: 'hell_inferno',
    impactFx: 'shadow_flames', impactPalette: 'hell_inferno',
    secondaryFx: 'feather_burst', secondaryPalette: 'black_void',
    sound: 'move_fly_whoosh', shake: 3,
  },
  nature_summon_ice_demon: DEATH_SPELL_VFX_CATALOG.death_summon_ice_demon,
  nature_summon_venom_spawn: {
    casterFx: 'spawn_portal', casterPalette: 'death_nether',
    impactFx: 'poison_cloud', impactPalette: 'yomi_plague',
    sound: 'spell_debuff', shake: 3,
  },
  nature_summon_devil: {
    casterFx: 'spawn_portal', casterPalette: 'black_void',
    travel: 'teleport_rift',
    impactFx: 'abyss_gap_rift', impactPalette: 'scarlet_moon',
    sound: 'spell_aoe', shake: 5,
  },
  nature_pathfinding: {
    casterFx: 'summon_flora_bloom', casterPalette: 'nature_emerald',
    impactFx: 'spore_burst', impactPalette: 'nature_emerald',
    secondaryFx: 'leaf_storm', secondaryPalette: 'spring_dew',
    sound: 'spell_buff', shake: 1.5, light: 1.25,
  },
  nature_speed: {
    casterFx: 'summon_elemental_wind', casterPalette: 'nature_emerald',
    impactFx: 'tornado', impactPalette: 'nature_emerald',
    secondaryFx: 'status_haste', secondaryPalette: 'spring_dew',
    sound: 'move_fly_whoosh', shake: 2.5, light: 1.35,
  },
  nature_stoneskin: {
    casterFx: 'summon_elemental_earth', casterPalette: 'earth_amber',
    impactFx: 'earth_spike', impactPalette: 'earth_amber',
    secondaryFx: 'shield_block', secondaryPalette: 'earth_amber',
    sound: 'stance_defend', shake: 3.2, light: 1.35,
  },
  nature_summon_sprite: {
    casterFx: 'summon_fairy_ring', casterPalette: 'celestial_jade',
    impactFx: 'summon_fairy_ring', impactPalette: 'spring_dew',
    secondaryFx: 'butterfly', secondaryPalette: 'frost_cyan',
    sound: 'spell_heal', shake: 2.4, light: 1.42,
  },
  nature_summon_wolf: {
    casterFx: 'claw_swipe', casterPalette: 'pure_white',
    impactFx: 'summon_beast_totem', impactPalette: 'pure_white',
    secondaryFx: 'claw_swipe', secondaryPalette: 'frost_cyan',
    sound: 'spell_buff', shake: 3.0, light: 1.42,
  },
  nature_summon_leprechaun: {
    casterFx: 'shrine_bell_ripple', casterPalette: 'shrine_gold',
    impactFx: 'summon_fortune_mallet', impactPalette: 'shrine_gold',
    secondaryFx: 'firework_burst', secondaryPalette: 'nature_emerald',
    sound: 'spell_buff', shake: 2.6, light: 1.48,
  },
  nature_terrain_walk: {
    casterFx: 'summon_flora_bloom', casterPalette: 'nature_emerald',
    impactFx: 'leaf_storm', impactPalette: 'spring_dew',
    secondaryFx: 'status_haste', secondaryPalette: 'nature_emerald',
    sound: 'spell_buff', shake: 2.0, light: 1.3,
  },
  nature_fortune: {
    casterFx: 'shrine_bell_ripple', casterPalette: 'shrine_gold',
    impactFx: 'shrine_bell_ripple', impactPalette: 'nature_emerald',
    secondaryFx: 'firework_burst', secondaryPalette: 'shrine_gold',
    sound: 'spell_buff', shake: 2.5, light: 1.45,
  },
  nature_giant_strength: {
    casterFx: 'summon_elemental_earth', casterPalette: 'earth_amber',
    impactFx: 'quake', impactPalette: 'earth_amber',
    secondaryFx: 'status_rage', secondaryPalette: 'nature_emerald',
    sound: 'attack_melee_heavy', shake: 4.0, light: 1.45,
  },
  nature_quicksand: {
    casterFx: 'quake', casterPalette: 'earth_amber',
    travel: 'ofuda_arc', travelColor: 0xe6bd6b,
    impactFx: 'whirlpool', impactPalette: 'earth_amber',
    secondaryFx: 'quake', secondaryPalette: 'earth_amber',
    sound: 'spell_debuff', shake: 4.0, light: 1.35,
  },
  nature_snake_strike: {
    casterFx: 'healing_bloom', casterPalette: 'celestial_jade',
    impactFx: 'snake', impactPalette: 'pure_white',
    secondaryFx: 'thrust', secondaryPalette: 'spring_dew',
    sound: 'attack_melee_slash', shake: 2.8, light: 1.4,
  },
  nature_summon_elf: {
    casterFx: 'leaf_storm', casterPalette: 'nature_emerald',
    impactFx: 'summon_flora_bloom', impactPalette: 'nature_emerald',
    secondaryFx: 'leaf_storm', secondaryPalette: 'spring_dew',
    sound: 'spell_buff', shake: 2.8, light: 1.42,
  },
  nature_summon_satyr: {
    casterFx: 'water_orb', casterPalette: 'celestial_jade',
    impactFx: 'summon_kappa_hydro', impactPalette: 'celestial_jade',
    secondaryFx: 'geyser', secondaryPalette: 'frost_cyan',
    sound: 'spell_buff', shake: 3.0, light: 1.45,
  },
  nature_summon_white_tiger: {
    casterFx: 'snowflake_burst', casterPalette: 'pure_white',
    impactFx: 'summon_white_tiger_roar', impactPalette: 'frost_cyan',
    secondaryFx: 'frost_prison_shatter', secondaryPalette: 'pure_white',
    sound: 'attack_melee_slash', shake: 3.6, light: 1.5,
  },
  nature_wasp_swarm: {
    casterFx: 'spore_burst', casterPalette: 'marisa_starlight',
    travel: 'bolt', travelColor: 0xffe047,
    impactFx: 'butterfly', impactPalette: 'marisa_starlight',
    secondaryFx: 'spore_burst', secondaryPalette: 'nature_emerald',
    sound: 'spell_debuff', shake: 3.0, light: 1.4,
  },
  nature_anti_magic: {
    casterFx: 'ward_dome_prism', casterPalette: 'black_void',
    impactFx: 'force_field', impactPalette: 'nature_emerald',
    secondaryFx: 'arcane_prism_reflector', secondaryPalette: 'black_void',
    sound: 'spell_buff', shake: 3.8, light: 1.55,
  },
  nature_mass_speed: {
    casterFx: 'summon_elemental_wind', casterPalette: 'nature_emerald',
    travel: 'screen_weather',
    impactFx: 'blizzard_vortex', impactPalette: 'nature_emerald',
    perTargetFx: 'status_haste', perTargetPalette: 'spring_dew',
    weatherFx: 'emerald_wind_canopy', weatherPalette: 'nature_emerald',
    sound: 'move_fly_whoosh', shake: 4.0, light: 1.52,
  },
  nature_necromancy_ward: {
    casterFx: 'four_seasons_ward_lotus', casterPalette: 'spring_dew',
    travel: 'screen_weather',
    impactFx: 'root_snare', impactPalette: 'nature_emerald',
    perTargetFx: 'four_seasons_ward_lotus', perTargetPalette: 'celestial_jade',
    weatherFx: 'aurora', weatherPalette: 'celestial_jade',
    sound: 'spell_heal', shake: 3.8, light: 1.55,
  },
  caller_summon_treant: {
    casterFx: 'magic_circle_cast', casterPalette: 'earth_amber',
    impactFx: 'thorns', impactPalette: 'nature_emerald', secondaryFx: 'summon_flora_bloom', secondaryPalette: 'spring_dew',
    sound: 'spell_buff', shake: 3.5, light: 1.45,
  },
  spirit_detonation: {
    casterFx: 'magic_circle_cast', casterPalette: 'celestial_jade', impactFx: 'plasma_explosion', impactPalette: 'nature_emerald',
    secondaryFx: 'earth_spike', secondaryPalette: 'shrine_gold', perTargetFx: 'shrine_bell_ripple', perTargetPalette: 'spring_dew',
    sound: 'spell_aoe', shake: 6.2, hitStop: 0.07, light: 1.7,
  },
  nature_summon_air_elemental: {
    casterFx: 'tornado', casterPalette: 'frost_cyan',
    impactFx: 'summon_elemental_wind', impactPalette: 'frost_cyan',
    secondaryFx: 'blizzard_vortex', secondaryPalette: 'pure_white',
    sound: 'move_fly_whoosh', shake: 3.8, light: 1.52,
  },
  nature_summon_earth_elemental: {
    casterFx: 'quake', casterPalette: 'earth_amber',
    impactFx: 'summon_elemental_earth', impactPalette: 'earth_amber',
    secondaryFx: 'earth_spike', secondaryPalette: 'earth_amber',
    sound: 'attack_melee_heavy', shake: 5.0, light: 1.48,
  },
  nature_summon_fire_elemental: {
    casterFx: 'flame_pillar', casterPalette: 'hell_inferno',
    impactFx: 'summon_elemental_fire', impactPalette: 'hell_inferno',
    secondaryFx: 'fire_tornado', secondaryPalette: 'phoenix_flame',
    sound: 'spell_aoe', shake: 4.5, light: 1.62,
  },
  nature_summon_water_elemental: {
    casterFx: 'geyser', casterPalette: 'frost_cyan',
    impactFx: 'summon_elemental_water', impactPalette: 'order_lunar',
    secondaryFx: 'water_orb', secondaryPalette: 'frost_cyan',
    sound: 'spell_heal', shake: 4.0, light: 1.52,
  },
  nature_mass_fortune: {
    casterFx: 'summon_fortune_mallet', casterPalette: 'shrine_gold',
    travel: 'screen_weather',
    impactFx: 'plasma_explosion', impactPalette: 'shrine_gold',
    perTargetFx: 'shrine_bell_ripple', perTargetPalette: 'nature_emerald',
    weatherFx: 'golden_petals_rain', weatherPalette: 'shrine_gold',
    sound: 'spell_buff', shake: 3.8, light: 1.55,
  },
  nature_mass_snake_strike: {
    casterFx: 'snake', casterPalette: 'celestial_jade',
    travel: 'screen_weather',
    impactFx: 'thunderclap', impactPalette: 'celestial_jade',
    perTargetFx: 'snake', perTargetPalette: 'spring_dew',
    weatherFx: 'emerald_wind_canopy', weatherPalette: 'celestial_jade',
    sound: 'spell_buff', shake: 3.8, light: 1.5,
  },
  nature_summon_griffin: {
    casterFx: 'summon_elemental_wind', casterPalette: 'shrine_gold',
    impactFx: 'bird', impactPalette: 'reimu_crimson',
    secondaryFx: 'summon_tengu_gale_fan', secondaryPalette: 'frost_cyan',
    sound: 'move_fly_whoosh', shake: 4.2, light: 1.55,
  },
  nature_summon_unicorn: {
    casterFx: 'sunburst', casterPalette: 'spring_dew',
    impactFx: 'summon_baize_sacred_jade', impactPalette: 'pure_white',
    secondaryFx: 'holy_pillar', secondaryPalette: 'celestial_jade',
    sound: 'spell_heal', shake: 4.5, light: 1.65,
  },
  nature_summon_waspwort: {
    casterFx: 'thorns', casterPalette: 'nature_emerald',
    impactFx: 'thorns', impactPalette: 'nature_emerald',
    secondaryFx: 'summon_flora_bloom', secondaryPalette: 'shrine_gold',
    sound: 'spell_buff', shake: 4.0, light: 1.5,
  },
  nature_dragon_strength: {
    casterFx: 'magic_circle_cast', casterPalette: 'nature_emerald',
    impactFx: 'fire_breath', impactPalette: 'nature_emerald',
    secondaryFx: 'holy_pillar', secondaryPalette: 'shrine_gold',
    weatherFx: 'emerald_wind_canopy', weatherPalette: 'shrine_gold',
    sound: 'spellcard_declare', shake: 6.2, hitStop: 0.08, light: 1.7,
  },
  nature_summon_faerie_dragon: {
    casterFx: 'star_danmaku_spiral', casterPalette: 'gap_violet',
    impactFx: 'summon_faerie_immortal_lotus', impactPalette: 'gap_violet',
    secondaryFx: 'star_fall', secondaryPalette: 'spring_dew',
    sound: 'spellcard_declare', shake: 5.5, light: 1.68,
  },
  nature_summon_mantis: {
    casterFx: 'leaf_storm', casterPalette: 'nature_emerald',
    impactFx: 'summon_tengu_gale_fan', impactPalette: 'nature_emerald',
    secondaryFx: 'double_slash', secondaryPalette: 'spring_dew',
    sound: 'attack_melee_slash', shake: 5.5, light: 1.65,
  },
  nature_summon_phoenix: {
    casterFx: 'fire_ring', casterPalette: 'phoenix_flame',
    impactFx: 'summon_phoenix_rebirth', impactPalette: 'phoenix_flame',
    secondaryFx: 'feather_burst', secondaryPalette: 'hell_inferno',
    weatherFx: 'phoenix_ember_sky', weatherPalette: 'phoenix_flame',
    sound: 'spellcard_declare', shake: 6.8, hitStop: 0.08, light: 1.78,
  },
  nature_haste: {
    casterFx: 'leaf_storm', casterPalette: 'nature_emerald',
    impactFx: 'ball_lightning', impactPalette: 'spring_dew',
    secondaryFx: 'status_haste', secondaryPalette: 'nature_emerald',
    sound: 'spell_buff', shake: 2.2, light: 1.38,
  },
};

for (const key of ['air', 'earth', 'fire', 'water', 'waspwort']) {
  const source = key === 'waspwort' ? 'nature_summon_waspwort' : 'nature_summon_' + key + '_elemental';
  NATURE_SPELL_VFX_CATALOG['caller_summon_' + key] = NATURE_SPELL_VFX_CATALOG[source];
}
