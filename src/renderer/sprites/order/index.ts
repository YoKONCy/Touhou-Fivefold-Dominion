/**
 * 幻月庭园 · 秩序阵营 64×72 像素绘谱索引。
 *
 * 英雄、变身和各阶兵种共用此注册表。
 * 1. hero_eirin                 — 八意永琳（秩序英雄 · 1×1 远程天弓「天文密葬」）
 * 2. creature_rabbit            — 竹林妖怪兔（秩序 T1-A · 1×1 抗魔施法萌兔）
 * 3. creature_rabbit_transformed— 兔化真身（T1-A「兔化」变身专属 · 四足飞跃月影灵兔）
 * 4. creature_lunar_slinger     — 玉兔掷弹兵（秩序 T1-B · 1×1 远程巨人杀手）
 * 5. creature_tanuki_illusionist— 幻法狸妖（秩序 T2-A · 1×1 绘月折扇远程幻术师）
 * 6. creature_armored_lunar_guard— 重装月兔近卫（秩序 T2-B · 1×1 秘银鸢盾长戟重甲女骑）
 * 7. creature_lunar_genie       — 幻月妖（秩序 T3-A · 1×1 瞬移星纱天女与真·镂空新月星轮）
 * 8. creature_combat_mk2        — 战斗 II 型（秩序 T3-B · 1×2 河童重工六臂阿修罗武士机甲）
 * 9. creature_purity_titan      — 净秽者（秩序 T4-A · 1×2 月都苍雷天神将与真·镂空日晷神轮）
 * 10. creature_hisoutensoku     — 非想天则（秩序 T4-B · 2×2 勇者系蒸汽核动力先攻机神）
 * 天工机阵四阶依次为侦查哨兵、自律型无人机、奇械师、机神匠师。
 */

import type { SpriteRigSpec } from '../../voxelSprites';
import { sentryRig } from './reconSentry';
import { droneRig } from './autonomousDrone';
import { artificerRig } from './artificer';
import { masterRig } from './mechaArtificerMaster';
import { armoredLunarGuardRigSpec } from './armoredLunarGuard';
import { combatMk2RigSpec } from './combatMk2';
import { heroEirinRigSpec } from './heroEirin';
import { hisoutensokuRigSpec } from './hisoutensoku';
import { lunarGenieRigSpec } from './lunarGenie';
import { lunarSlingerRigSpec } from './lunarSlinger';
import { purityTitanRigSpec } from './purityTitan';
import { rabbitRigSpec, rabbitTransformedRigSpec } from './rabbit';
import { tanukiIllusionistRigSpec } from './tanukiIllusionist';

/** 秩序阵营的战场模型与详情立绘共用同一套绘谱。 */
export const HD_ORDER_FACTION_RIG_SPECS: Record<string, SpriteRigSpec> = {
  creature_recon_sentry: sentryRig,
  creature_autonomous_drone: droneRig,
  creature_artificer: artificerRig,
  creature_mecha_artificer_master: masterRig,
  hero_eirin: heroEirinRigSpec,
  creature_rabbit: rabbitRigSpec,
  creature_rabbit_transformed: rabbitTransformedRigSpec,
  creature_lunar_slinger: lunarSlingerRigSpec,
  creature_tanuki_illusionist: tanukiIllusionistRigSpec,
  creature_armored_lunar_guard: armoredLunarGuardRigSpec,
  creature_lunar_genie: lunarGenieRigSpec,
  creature_combat_mk2: combatMk2RigSpec,
  creature_purity_titan: purityTitanRigSpec,
  creature_hisoutensoku: hisoutensokuRigSpec,
};
