/**
 * 翠岚灵境 · 自然召唤专属 8 生物（4 野生 + 4 元素）HD 像素精灵总表
 */

import type { SpriteRigSpec } from '../../../voxelSprites';
import { HD_NATURE_AIR_ELEM_SPEC } from './airElemental';
import { HD_NATURE_EARTH_ELEM_SPEC } from './earthElemental';
import { HD_NATURE_FIRE_ELEM_SPEC } from './fireElemental';
import { HD_NATURE_LEPRECHAUN_SPEC } from './leprechaun';
import { HD_NATURE_SATYR_SPEC } from './satyr';
import { HD_NATURE_TENGU_SPEC } from './tengu';
import { HD_NATURE_WASPWORT_SPEC } from './waspwort';
import { HD_NATURE_WATER_ELEM_SPEC } from './waterElemental';

export const HD_NATURE_SUMMON_RIG_SPECS: Record<string, SpriteRigSpec> = {
  creature_nature_leprechaun: HD_NATURE_LEPRECHAUN_SPEC,
  creature_nature_satyr: HD_NATURE_SATYR_SPEC,
  creature_nature_waspwort: HD_NATURE_WASPWORT_SPEC,
  creature_nature_tengu: HD_NATURE_TENGU_SPEC,
  creature_nature_air_elem: HD_NATURE_AIR_ELEM_SPEC,
  creature_nature_fire_elem: HD_NATURE_FIRE_ELEM_SPEC,
  creature_nature_water_elem: HD_NATURE_WATER_ELEM_SPEC,
  creature_nature_earth_elem: HD_NATURE_EARTH_ELEM_SPEC,
};
