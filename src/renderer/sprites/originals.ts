import type { SpriteRigSpec } from './voxel/types';
import { HD_CHAOS_FACTION_RIG_SPECS } from '../hdChaosFactionSprites';
import { HD_DEATH_FACTION_RIG_SPECS } from '../hdDeathFactionSprites';
import { HD_HERO_REIMU_SPEC, HD_HERO_REMILIA_SPEC } from '../hdHeroSprites';
import { HD_LIFE_FACTION_RIG_SPECS } from '../hdLifeFactionSprites';
import { HD_MIGHT_FACTION_RIG_SPECS } from '../hdMightFactionSprites';
import { HD_NATURE_FACTION_RIG_SPECS } from '../hdNatureFactionSprites';
import { HD_ORDER_FACTION_RIG_SPECS } from '../hdOrderFactionSprites';

// 地图与战场共用同一批旧稿，供绘谱对照与原始尺寸换算使用。
export const HD_RIG_SPECS: Record<string, SpriteRigSpec> = {
  hero_reimu: HD_HERO_REIMU_SPEC,
  hero_remilia: HD_HERO_REMILIA_SPEC,
  ...HD_LIFE_FACTION_RIG_SPECS,
  ...HD_DEATH_FACTION_RIG_SPECS,
  ...HD_ORDER_FACTION_RIG_SPECS,
  ...HD_CHAOS_FACTION_RIG_SPECS,
  ...HD_MIGHT_FACTION_RIG_SPECS,
  ...HD_NATURE_FACTION_RIG_SPECS,
};
