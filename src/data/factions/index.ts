/**
 * 六个阵营的正式兵种和召唤专属兵种。
 */

import type { CreatureDefinition } from '@core/types';
import { NATURE_SUMMON_ONLY_CREATURES } from '../spells/summonTemplates';
import { CHAOS_CREATURES } from './chaos/creatures';
import { DEATH_CREATURES } from './death/creatures';
import { LIFE_CREATURES } from './life/creatures';
import { MIGHT_CREATURES } from './might/creatures';
import { NATURE_CREATURES } from './nature/creatures';
import { ORDER_CREATURES } from './order/creatures';

export { CHAOS_CREATURES } from './chaos/creatures';
export { DEATH_CREATURES } from './death/creatures';
export { LIFE_CREATURES } from './life/creatures';
export { MIGHT_CREATURES } from './might/creatures';
export { NATURE_CREATURES } from './nature/creatures';
export { ORDER_CREATURES } from './order/creatures';

/** 全量量产兵种静态定义总表 */
export const CREATURE_DEFINITIONS: Record<string, CreatureDefinition> = {
  ...LIFE_CREATURES,
  ...CHAOS_CREATURES,
  ...NATURE_SUMMON_ONLY_CREATURES,
  ...ORDER_CREATURES,
  ...DEATH_CREATURES,
  ...MIGHT_CREATURES,
  ...NATURE_CREATURES,
};
