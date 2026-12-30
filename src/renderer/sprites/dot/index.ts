import type { SpriteRigSpec } from '../voxel/types';
import { nativeFlight } from '../flight';
import { lifeDotModels } from '../life/study/dot';
import { token } from './loom';
import { basePoses, bladePoses, casterPoses, hybridPoses, archerPoses, throwPoses } from './motion';
import { marisa, broomCaster, shadowImp, arcaneHexer, puppetMaster } from './witches';
import { houraiDoll, mobileDoll, grimoire } from './clockwork';
import { cinderMouse, rabbitForm, whiteWolf, roamingHound, kamaitachi, tigerSpirit } from './paws';
import { nightmare, baiZe } from './steeds';
import { knightSpec, riderLayers } from './knight';
import { crimsonDragon, boneDragon } from './dragons';
import { skyEagle, thunderbird, phoenix } from './raptors';
import { fireSpirit, efreet, airSpirit, waterSpirit } from './spirits';
import { arcaneColossus, earthSpirit } from './ancients';
import { remilia, koakuma, vampire, hellRaven } from './nightCourt';
import { zombie, ferryman, yama, wraith } from './underworld';
import { corpseHusk, venom, gapDevil, iceDemon } from './abyss';
import { drone, sentry } from './scouts';
import { eirin, rabbit, slinger, lunarGuard, tanuki, lunarGenie } from './moonPalace';
import { artificer, machinist } from './engineers';
import { combatMk2, purityTitan, hisoutensoku } from './warMachines';
import { kasen, sprite, ranger, faerie, caller, zashiki, kappa, tengu } from './grove';
import { treant, waspwort } from './wildwood';
import { yuugi, berserker, javelineer, vanguard, redPriest, drummer, chainFighter } from './foothills';
import { spider } from './mountainSpider';
import { oniKing } from './giants';
import { thrower } from './mountainThrower';
import { behemoth } from './behemoth';

// 军团领队、桥上演武与战场从同一份绘谱取姿势、方向和头部锚点。
const models = {
  ...lifeDotModels,

  hero_eirin: token(eirin, 21, -5, 50, hybridPoses, 'reach'),
  creature_rabbit: token(rabbit, 22, -4, 48, casterPoses),
  creature_rabbit_transformed: token(rabbitForm, 32, 7, 54),
  creature_lunar_slinger: token(slinger, 22, -4, 48, archerPoses, 'reach'),
  creature_recon_sentry: token(sentry, 16, 15, 58),
  creature_armored_lunar_guard: token(lunarGuard, 22, -6, 48, basePoses, 'reach'),
  creature_tanuki_illusionist: token(tanuki, 21, 2, 48, hybridPoses),
  creature_autonomous_drone: token(drone, 15, 22, 68, archerPoses),
  creature_lunar_genie: token(lunarGenie, 22, -4, 48, casterPoses),
  creature_combat_mk2: token(combatMk2, 26, -5, 47, basePoses, 'reach'),
  creature_artificer: token(artificer, 20, 1, 49, casterPoses),
  creature_purity_titan: token(purityTitan, 22, -3, 52, archerPoses, 'reach'),
  creature_hisoutensoku: token(hisoutensoku, 19, -4, 56, basePoses, 'reach'),
  creature_mecha_artificer_master: token(machinist, 22, -2, 48, hybridPoses, 'reach'),

  hero_remilia: token(remilia, 21, -4, 52, hybridPoses, 'reach'),
  creature_corpse_husk: token(corpseHusk, 23, 4, 45),
  creature_koakuma_imp: token(koakuma, 22, 5, 46, casterPoses),
  creature_zombie: token(zombie, 22, 3, 46),
  creature_wraith_spirit: token(wraith, 23, -3, 48),
  creature_hell_raven: token(hellRaven, 20, -1, 51),
  creature_ferryman: token(ferryman, 24, 0, 46, casterPoses, 'reach'),
  creature_crimson_vampire: token(vampire, 23, 0, 48, bladePoses, 'reach'),
  creature_miasma_venom: token(venom, 21, -1, 48, archerPoses),
  creature_yama: token(yama, 21, -3, 47, basePoses, 'reach'),
  creature_abyss_ice_demon: token(iceDemon, 22, -5, 52, basePoses, 'reach'),
  creature_bone_dragon: token(boneDragon, 33, 1, 62, basePoses, 'reach'),
  creature_abyss_gap_devil: token(gapDevil, 21, -5, 51, casterPoses, 'reach'),
  creature_headless_knight: knightSpec,
  creature_headless_knight_dismounted: riderLayers.standing,

  hero_marisa: token(marisa, 21, -5, 52, hybridPoses, 'reach'),
  creature_shadow_imp: token(shadowImp, 24, -1, 48),
  creature_broom_caster: token(broomCaster, 24, -2, 44, hybridPoses, 'reach'),
  creature_cinder_mouse: token(cinderMouse, 32, 33, 54),
  creature_hourai_doll: token(houraiDoll, 24, 5, 46, basePoses, 'reach'),
  creature_mobile_doll: token(mobileDoll, 25, 3, 46, basePoses, 'reach'),
  creature_grimoire: token(grimoire, 17, 12, 62, hybridPoses),
  creature_nightmare: token(nightmare, 40, 3, 49, basePoses, 'reach'),
  creature_efreet: token(efreet, 21, -1, 54),
  creature_arcane_hexer: token(arcaneHexer, 23, 0, 46, archerPoses),
  creature_arcane_colossus: token(arcaneColossus, 19, -3, 56, basePoses, 'reach'),
  creature_crimson_dragon: token(crimsonDragon, 33, 1, 62, basePoses, 'reach'),
  creature_puppet_master: token(puppetMaster, 22, -2, 45, casterPoses),

  hero_kasen: token(kasen, 23, -3, 48, hybridPoses),
  creature_nature_sprite: token(sprite, 22, 0, 48),
  creature_nature_white_wolf: token(whiteWolf, 40, 18, 50, bladePoses),
  creature_kamaitachi: token(kamaitachi, 36, 23, 52),
  creature_nature_tiger_spirit: token(tigerSpirit, 42, 17, 52),
  creature_nature_wind_ranger: token(ranger, 21, -4, 49, archerPoses, 'reach'),
  creature_kudzu_treant: token(treant, 15, 3, 63, basePoses, 'reach'),
  creature_nature_sky_eagle: token(skyEagle, 26, 9, 54, basePoses, 'reach'),
  creature_nature_bai_ze: token(baiZe, 39, -2, 52, basePoses, 'reach'),
  creature_nature_phoenix: token(phoenix, 24, -5, 55, basePoses, 'reach'),
  creature_nature_faerie_spirit: token(faerie, 21, -4, 48, casterPoses, 'reach'),
  creature_spirit_caller: token(caller, 21, -4, 48, hybridPoses, 'reach'),
  creature_nature_leprechaun: token(zashiki, 23, 1, 47, casterPoses),
  creature_nature_satyr: token(kappa, 22, 1, 47, casterPoses),
  creature_nature_waspwort: token(waspwort, 18, 0, 60, archerPoses, 'reach'),
  creature_nature_tengu: token(tengu, 20, -4, 51, basePoses, 'reach'),
  creature_nature_air_elem: token(airSpirit, 22, 0, 46),
  creature_nature_fire_elem: token(fireSpirit, 23, 0, 50, archerPoses),
  creature_nature_water_elem: token(waterSpirit, 24, 0, 46, casterPoses),
  creature_nature_earth_elem: token(earthSpirit, 18, 0, 56, basePoses, 'reach'),

  hero_yuugi: token(yuugi, 21, -5, 50, hybridPoses, 'reach'),
  creature_might_berserker: token(berserker, 24, 0, 48, bladePoses),
  creature_might_javelineer: token(javelineer, 21, -4, 50, archerPoses, 'reach'),
  creature_taiko_drummer: token(drummer, 24, 0, 46),
  creature_might_oni_vanguard: token(vanguard, 25, 0, 49, basePoses, 'reach'),
  creature_might_roaming_hound: token(roamingHound, 42, 20, 48),
  creature_mountain_spider: token(spider, 24, 4, 46, casterPoses),
  creature_might_mountain_thrower: token(thrower, 26, -1, 56, archerPoses, 'reach'),
  creature_might_red_priest: token(redPriest, 22, -5, 48, casterPoses, 'reach'),
  creature_red_chain_warrior: token(chainFighter, 22, -5, 50, archerPoses, 'reach'),
  creature_might_crimson_thunderbird: token(thunderbird, 23, 5, 58, basePoses, 'reach'),
  creature_might_lava_behemoth: token(behemoth, 22, 3, 57, basePoses, 'reach'),
  creature_four_arm_oni: token(oniKing, 21, -3, 56, throwPoses, 'reach'),
} satisfies Record<string, SpriteRigSpec>;

export type DotId = keyof typeof models;
export const dotModels: ReadonlyMap<string, SpriteRigSpec> = new Map(Object.entries(models));

// 只分出飞行动作，其他姿势继续共用。地图的各个朝向和战场取到相同的骨骼相位。
for (const [id, model] of dotModels) {
  const flight = nativeFlight(id);
  if (!flight || !model.poses?.move) continue;
  model.poses = {
    ...model.poses,
    move: model.poses.move.map(pose => {
      const a = pose.phase * Math.PI * 2;
      return {
        ...pose, flight: flight.kind,
        leanX: flight.pitch * 0.42 + Math.sin(a) * 0.8,
        breathY: Math.cos(a - 0.45) * flight.stroke * 0.55,
        stride: Math.sin(a - 0.3) * 0.68,
        stepLift: 0, armAction: Math.sin(a - 1.2) * 0.28,
        flutter: 0.66 + Math.sin(a - 1.8) * 0.43,
      };
    }),
  };
}
