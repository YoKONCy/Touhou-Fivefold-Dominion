import type { PlayableFactionId } from '@data/battlePresets';

/** 首页与战中规仪共用同一组主将肖像。 */
export const FACTION_HERO_BLUEPRINT: Record<PlayableFactionId, string> = {
  life: 'hero_reimu',
  order: 'hero_eirin',
  chaos: 'hero_marisa',
  death: 'hero_remilia',
  might: 'hero_yuugi',
  nature: 'hero_kasen',
};
