/** 幽冥公馆的战场像素模型，包含无头骑士的骑乘与徒步形态。 */

import type { SpriteRigSpec } from '../../voxelSprites';
import { zombieSpec } from './zombie';
import { ferrymanSpec } from './ferryman';
import { yamaSpec } from './yama';
import { mountedKnightSpec, dismountedKnightSpec } from './headlessKnight';
import { abyssGapDevilSpec } from './abyssGapDevil';
import { abyssIceDemonSpec } from './abyssIceDemon';
import { boneDragonSpec } from './boneDragon';
import { corpseHuskSpec } from './corpseHusk';
import { crimsonVampireSpec } from './crimsonVampire';
import { hellRavenSpec } from './hellRaven';
import { koakumaImpSpec } from './koakumaImp';
import { miasmaVenomSpec } from './miasmaVenom';
import { wraithSpiritSpec } from './wraithSpirit';

export const HD_DEATH_FACTION_RIG_SPECS: Record<string, SpriteRigSpec> = {
  creature_zombie: zombieSpec,
  creature_ferryman: ferrymanSpec,
  creature_yama: yamaSpec,
  creature_headless_knight: mountedKnightSpec,
  creature_headless_knight_dismounted: dismountedKnightSpec,
  creature_corpse_husk: corpseHuskSpec,
  creature_koakuma_imp: koakumaImpSpec,
  creature_wraith_spirit: wraithSpiritSpec,
  creature_hell_raven: hellRavenSpec,
  creature_crimson_vampire: crimsonVampireSpec,
  creature_miasma_venom: miasmaVenomSpec,
  creature_bone_dragon: boneDragonSpec,
  creature_abyss_gap_devil: abyssGapDevilSpec,
  creature_abyss_ice_demon: abyssIceDemonSpec,
};
