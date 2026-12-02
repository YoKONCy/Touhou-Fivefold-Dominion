/**
 * 翠岚灵境 · 自然派系 战场单位64×72 像素绘谱总表
 */

import type { SpriteRigSpec } from '../../voxelSprites';
import { kamaitachiRig } from './kamaitachi';
import { kudzuTreantRig } from './kudzuTreant';
import { spiritCallerRig } from './spiritCaller';
import { HD_NATURE_BAI_ZE_SPEC } from './baiZe';
import { HD_NATURE_FAERIE_SPIRIT_SPEC } from './faerieSpirit';
import { HD_HERO_KASEN_SPEC } from './heroKasen';
import { HD_NATURE_PHOENIX_SPEC } from './phoenix';
import { HD_NATURE_SKY_EAGLE_SPEC } from './skyEagle';
import { HD_NATURE_SPRITE_SPEC } from './sprite';
import { HD_NATURE_SUMMON_RIG_SPECS } from './summons';
import { HD_NATURE_TIGER_SPIRIT_SPEC } from './tigerSpirit';
import { HD_NATURE_WHITE_WOLF_SPEC } from './whiteWolf';
import { HD_NATURE_WIND_RANGER_SPEC } from './windRanger';

export const HD_NATURE_FACTION_RIG_SPECS: Record<string, SpriteRigSpec> = {
  creature_kamaitachi: kamaitachiRig,
  creature_kudzu_treant: kudzuTreantRig,
  creature_spirit_caller: spiritCallerRig,
  hero_kasen: HD_HERO_KASEN_SPEC,
  creature_nature_sprite: HD_NATURE_SPRITE_SPEC,
  creature_nature_white_wolf: HD_NATURE_WHITE_WOLF_SPEC,
  creature_nature_tiger_spirit: HD_NATURE_TIGER_SPIRIT_SPEC,
  creature_nature_wind_ranger: HD_NATURE_WIND_RANGER_SPEC,
  creature_nature_sky_eagle: HD_NATURE_SKY_EAGLE_SPEC,
  creature_nature_bai_ze: HD_NATURE_BAI_ZE_SPEC,
  creature_nature_phoenix: HD_NATURE_PHOENIX_SPEC,
  creature_nature_faerie_spirit: HD_NATURE_FAERIE_SPIRIT_SPEC,
  ...HD_NATURE_SUMMON_RIG_SPECS,
};
