/**
 * 武艺旧都 · 星熊勇仪与力量阵营十二种城镇兵的像素绘谱。
 */

import type { SpriteRigSpec } from '../../voxelSprites';
import { fourArmOni } from './fourArmOni';
import { mountainSpider } from './mountainSpider';
import { redChainWarrior } from './redChainWarrior';
import { taikoDrummer } from './taikoDrummer';
import { berserkerSpec } from './berserker';
import { crimsonThunderbirdSpec } from './crimsonThunderbird';
import { HERO_YUUGI_RIG_SPEC } from './heroYuugi';
import { javelineerSpec } from './javelineer';
import { lavaBehemothSpec } from './lavaBehemoth';
import { mountainThrowerSpec } from './mountainThrower';
import { oniVanguardSpec } from './oniVanguard';
import { redPriestSpec } from './redPriest';
import { roamingHoundSpec } from './roamingHound';

export const HD_MIGHT_FACTION_RIG_SPECS: Record<string, SpriteRigSpec> = {
  creature_taiko_drummer: taikoDrummer,
  creature_mountain_spider: mountainSpider,
  creature_red_chain_warrior: redChainWarrior,
  creature_four_arm_oni: fourArmOni,
  hero_yuugi: HERO_YUUGI_RIG_SPEC,
  creature_might_berserker: berserkerSpec,
  creature_might_javelineer: javelineerSpec,
  creature_might_oni_vanguard: oniVanguardSpec,
  creature_might_roaming_hound: roamingHoundSpec,
  creature_might_mountain_thrower: mountainThrowerSpec,
  creature_might_red_priest: redPriestSpec,
  creature_might_crimson_thunderbird: crimsonThunderbirdSpec,
  creature_might_lava_behemoth: lavaBehemothSpec,
};
