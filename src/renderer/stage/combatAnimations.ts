/**
 * 近战与远程交锋、同时反击、连击、格挡与异常命中反馈演出子系统
 */

import { soundEngine } from '@audio/index';
import { BOULDER_THROW_TITLE, formatBattleSpellTitle } from '@core/spells/titles';
import { hexKey, hexToPixel } from '@core/hex';
import type { CombatEvent } from '@core/types';
import { rangedFlightSeconds, resolveUnitRangedProjectile } from '../rangedProjectileFx';
import { animateDragonBreath } from './dragonBreathFx';
import { StrikeMotion } from './actionMotion';
import { STAGE_PROJECTION, VIRTUAL_WIDTH, type StageAnimationContext, type UnitVisualNode } from './types';
import { playUnitReaction, releasePoint, setNodeAnim } from './unitNodeRenderer';

/** 播放 COMBAT_EXCHANGE 战斗交锋演出（支持 H4 同时反击、先攻顺序结算、双重追击与全兵种专属打击特效） */
export async function animateCombatExchange(
  ctx: StageAnimationContext,
  ev: Extract<CombatEvent, { type: 'COMBAT_EXCHANGE' }>,
  pullsTarget = false,
): Promise<void> {
  const state = ctx.getCurrentState();
  const atkNode = ctx.unitNodes.get(ev.attackerId);
  const defNode = ctx.unitNodes.get(ev.defenderId);
  if (!atkNode || !defNode) return;
  const holdFirstShot = pullsTarget && (!ev.attackerStrike?.followUpStrike || ev.attackerStrike.followUpStrike.blocked);
  // 若触发远程反击前卫替伤，反击弹道与受击反馈均指向实际替伤前卫单位
  const retTargetNode =
    (ev.retaliationTargetId ? ctx.unitNodes.get(ev.retaliationTargetId) : undefined) ?? atkNode;

  const dx = defNode.baseX - atkNode.baseX;
  // 交锋双方正面对峙朝向
  atkNode.facing = dx >= 0 ? 'right' : 'left';
  defNode.facing = dx >= 0 ? 'left' : 'right';

  const triggerPrimaryHitFeedback = (
    targetNode: UnitVisualNode,
    strike: NonNullable<typeof ev.attackerStrike>,
    fromNode: UnitVisualNode,
  ) => {
    // shield-block 穹顶默认朝右（+X），需迎向来袭攻击者方向：攻击方位于受击者左侧时水平翻转朝左
    const shieldFlip =
      fromNode.baseX !== targetNode.baseX
        ? fromNode.baseX < targetNode.baseX
        : targetNode.facing === 'left';

    // 远程反击被前卫挡箭替伤时，在替伤友军头顶呈现清晰的挡箭光环与飘字
    if (strike.interceptedByUnitId) {
      if (!strike.blocked) {
        ctx.fxBridge.spawn('graze_shield', targetNode.baseX, targetNode.baseY - 12, { flip: shieldFlip });
      }
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 44 * targetNode.spriteScale,
        '前卫替伤!',
        '#7ef0d4',
      );
    }

    // H4 绝对格挡（Block）：铁盾抵御零伤演出！
    if (strike.blocked) {
      playUnitReaction(targetNode, 'guard', 32);
      soundEngine.playAtStageX('stance_defend', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.05 });
      ctx.fxBridge.spawn('graze_shield', targetNode.baseX, targetNode.baseY - 12, { flip: shieldFlip });
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 30 * targetNode.spriteScale,
        '绝对格挡!',
        '#ffe680',
      );
      return;
    }

    targetNode.flashTimer = 0.22;
    setNodeAnim(targetNode, 'hit', 9, false);
    const angle = Math.atan2(targetNode.baseY - fromNode.baseY, targetNode.baseX - fromNode.baseX);
    if (strike.grazed) {
      soundEngine.playAtStageX('graze_tick', targetNode.baseX, VIRTUAL_WIDTH);
      ctx.fxBridge.spawn('graze_shield', targetNode.baseX, targetNode.baseY - 12, { flip: shieldFlip });
      ctx.spawnFloatingText(targetNode.baseX, targetNode.baseY - 34, `GRAZE! +${strike.grazeManaGain}MP`, '#7ae8ff');
    } else if (strike.luckyCrit) {
      soundEngine.playAtStageX('hit_crit', targetNode.baseX, VIRTUAL_WIDTH);
      ctx.fxBridge.spawn('crit_hit', targetNode.baseX, targetNode.baseY - 12);
      ctx.spawnFloatingText(targetNode.baseX, targetNode.baseY - 36 * targetNode.spriteScale, '幸运暴击!', '#ffe45e');
    } else if (strike.unluckyHit) {
      soundEngine.playAtStageX('spell_debuff', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.7 });
      ctx.fxBridge.spawn('hit_spark', targetNode.baseX, targetNode.baseY - 12, { angle });
      ctx.spawnFloatingText(targetNode.baseX, targetNode.baseY - 36 * targetNode.spriteScale, '厄运 ×0.5', '#c299ff');
    } else if (strike.isRanged) {
      const fromUnit = ctx.getCurrentState()?.units[fromNode.unitId];
      const proj = resolveUnitRangedProjectile(fromUnit?.defId, fromNode.blueprintId, strike.closeMissile);
      soundEngine.playAtStageX(
        proj.kind === 'explosive_shell' ? 'spell_aoe' : 'hit_impact',
        targetNode.baseX,
        VIRTUAL_WIDTH,
        { volume: proj.kind === 'explosive_shell' ? 0.95 : 0.88 },
      );
      ctx.fxBridge.spawnEffect(proj.impactFx, targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: proj.impactPalette,
        angle,
        flip: fromNode.baseX > targetNode.baseX,
        light: proj.impactLight,
        speedScale: proj.kind === 'arrow' ? 1.55 : 1.4,
        maxDuration: proj.kind === 'explosive_shell' ? 0.95 : 0.8,
      });
      if (proj.kind === 'explosive_shell') {
        ctx.triggerImpactJuice(3.8, 0.04);
      }
    } else if (strike.dragonBreath) {
      ctx.fxBridge.spawnEffect('hit_spark', targetNode.baseX, targetNode.baseY - 12, { paletteKey: 'hell_inferno', angle });
    } else if (fromNode.blueprintId === 'creature_komainu') {
      // 镇守狛犬专属破魔神爪撕裂特效（三道翠金爪痕！）
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.08 });
      ctx.fxBridge.spawnEffect('claw_swipe', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'spring_dew',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.55,
        speedScale: 1.35,
        maxDuration: 0.9,
      });
    } else if (fromNode.blueprintId === 'creature_nature_phoenix') {
      // 炽焰不死鸟专属涅槃烈焰贯穿爆裂特效
      soundEngine.playAtStageX('spell_aoe', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.88 });
      ctx.fxBridge.spawnEffect('spirit_flame', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'hell_inferno',
        light: 1.65,
        speedScale: 1.4,
        maxDuration: 0.95,
      });
    } else if (
      fromNode.blueprintId === 'creature_nature_tiger_spirit' ||
      fromNode.blueprintId === 'creature_nature_white_wolf' ||
      fromNode.blueprintId === 'creature_nature_sky_eagle'
    ) {
      // 虎灵兽 / 白狼哨 / 苍岚天鹰专属翠岚利爪疾袭特效
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.02 });
      ctx.fxBridge.spawnEffect('claw_swipe', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'nature_emerald',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.5,
        speedScale: 1.4,
        maxDuration: 0.85,
      });
    } else if (fromNode.blueprintId === 'creature_nature_tengu') {
      // 大天狗专属疾风团扇双斩特效
      soundEngine.playAtStageX('attack_melee_heavy', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.04 });
      ctx.fxBridge.spawnEffect('double_slash', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'nature_emerald',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.55,
        speedScale: 1.45,
        maxDuration: 0.9,
      });
    } else if (fromNode.blueprintId === 'creature_efreet') {
      // 法界之火专属魔界紫金灵火爆裂特效
      soundEngine.playAtStageX('spell_aoe', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.8 });
      ctx.fxBridge.spawnEffect('spirit_flame', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'calamity_rose',
        light: 1.55,
        speedScale: 1.4,
        maxDuration: 0.9,
      });
    } else if (fromNode.blueprintId === 'creature_nightmare') {
      // 梦境兽专属幻梦紫红震慑涟漪特效
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.0 });
      ctx.fxBridge.spawnEffect('dark_explosion', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'gap_violet',
        light: 1.45,
        speedScale: 1.45,
        maxDuration: 0.9,
      });
    } else if (fromNode.blueprintId === 'hero_remilia') {
      // 蕾米莉亚近战专属绯红冈格尼尔血芒穿刺
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.05 });
      ctx.fxBridge.spawnEffect('vampiric_claw_burst', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'scarlet_moon',
        light: 1.55,
        speedScale: 1.4,
        maxDuration: 0.9,
      });
    } else if (fromNode.blueprintId === 'creature_crimson_vampire') {
      // 血族眷属专属徒手猩红血爪撕裂 + 血蝠群汲取特效！
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.0 });
      ctx.fxBridge.spawnEffect('vampiric_claw_burst', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'crimson_blood',
        light: 1.55,
        speedScale: 1.35,
        maxDuration: 1.0,
      });
    } else if (fromNode.blueprintId === 'creature_abyss_gap_devil') {
      // 深渊隙间恶魔专属绯金月镰空间斩裂！
      soundEngine.playAtStageX('attack_melee_heavy', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.05 });
      ctx.fxBridge.spawnEffect('scythe_reap', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'scarlet_moon',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.6,
        speedScale: 1.35,
        maxDuration: 0.95,
      });
    } else if (fromNode.blueprintId === 'creature_bone_dragon') {
      // 骸骨巨龙专属冥界亡灵骨焰咆哮！
      soundEngine.playAtStageX('attack_melee_heavy', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.08 });
      ctx.fxBridge.spawnEffect('necro_skulls', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'death_nether',
        light: 1.55,
        speedScale: 1.35,
        maxDuration: 0.95,
      });
    } else if (fromNode.blueprintId === 'creature_abyss_ice_demon') {
      // 深渊冰魔专属冰晶棱刺寒霜爆裂
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.95 });
      ctx.fxBridge.spawnEffect('ice_shatter', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'abyss_frost',
        light: 1.5,
        speedScale: 1.4,
        maxDuration: 0.9,
      });
    } else if (fromNode.blueprintId === 'creature_hell_raven') {
      // 地狱鸦专属炽红炎羽三爪撕裂
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.98 });
      ctx.fxBridge.spawnEffect('claw_swipe', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'hell_inferno',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.5,
        speedScale: 1.4,
        maxDuration: 0.85,
      });
    } else if (fromNode.blueprintId === 'creature_wraith_spirit') {
      // 怨灵专属苍紫幽魂噬心
      soundEngine.playAtStageX('spell_debuff', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.9 });
      ctx.fxBridge.spawnEffect('soul_drain', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'death_nether',
        light: 1.45,
        speedScale: 1.45,
        maxDuration: 0.9,
      });
    } else if (fromNode.blueprintId === 'creature_corpse_husk') {
      // 尸壳专属幽青冥铁骨刃斩击
    } else if (fromNode.blueprintId === 'hero_yuugi' || fromNode.blueprintId === 'creature_might_lava_behemoth') {
      // 星熊勇仪 & 熔岩巨兽专属地底震裂碎甲爆击！
      soundEngine.playAtStageX('attack_melee_heavy', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.12 });
      ctx.fxBridge.spawnEffect('big_explosion', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'hell_inferno',
        light: 1.62,
        speedScale: 1.4,
        maxDuration: 0.9,
      });
      ctx.triggerImpactJuice(4.2, 0.05);
    } else if (fromNode.blueprintId === 'creature_might_crimson_thunderbird') {
      // 赤雷巨鹏专属赤电翼爪俯冲
      soundEngine.playAtStageX('attack_melee_heavy', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.04 });
      ctx.fxBridge.spawnEffect('claw_swipe', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'phoenix_flame',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.55,
        speedScale: 1.45,
        maxDuration: 0.85,
      });
    } else if (
      fromNode.blueprintId === 'creature_might_berserker' ||
      fromNode.blueprintId === 'creature_might_oni_vanguard' ||
      fromNode.blueprintId === 'creature_might_roaming_hound'
    ) {
      // 狂战士 / 鬼族先锋 / 巡回猎犬专属赤焰重斩/利爪撕裂
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.0 });
      ctx.fxBridge.spawnEffect(
        fromNode.blueprintId === 'creature_might_roaming_hound' ? 'claw_swipe' : 'double_slash',
        targetNode.baseX,
        targetNode.baseY - 12,
        {
          paletteKey: 'hell_inferno',
          flip: fromNode.baseX > targetNode.baseX,
          light: 1.48,
          speedScale: 1.45,
          maxDuration: 0.82,
        },
      );
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.95 });
      ctx.fxBridge.spawnEffect('sword_slash', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: 'death_nether',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.4,
        speedScale: 1.4,
        maxDuration: 0.85,
      });
    } else if (fromNode.blueprintId === 'creature_exorcist_blade' || fromNode.blueprintId === 'creature_combat_mk2') {
      // 退魔剑士 / 河童战斗 II 型专属连刃十字双斩
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH, { volume: 1.0 });
      ctx.fxBridge.spawnEffect('double_slash', targetNode.baseX, targetNode.baseY - 12, {
        paletteKey: fromNode.blueprintId === 'creature_combat_mk2' ? 'celestial_jade' : 'order_lunar',
        flip: fromNode.baseX > targetNode.baseX,
        light: 1.5,
        speedScale: 1.4,
        maxDuration: 0.9,
      });
    } else {
      soundEngine.playAtStageX('hit_impact', targetNode.baseX, VIRTUAL_WIDTH);
      ctx.fxBridge.spawn('melee_slash', targetNode.baseX, targetNode.baseY - 12, {
        flip: fromNode.baseX > targetNode.baseX,
      });
    }

    // 防守方幸运护身 / 厄运破防独立光环反馈
    if (strike.defenderLucky) {
      ctx.fxBridge.spawnEffect('halo', targetNode.baseX, targetNode.baseY - 14, {
        paletteKey: 'spring_dew',
        light: 1.35,
        speedScale: 1.5,
        maxDuration: 0.8,
      });
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 46 * targetNode.spriteScale,
        '幸运护身!',
        '#8cf5b4',
      );
    } else if (strike.defenderUnlucky) {
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 46 * targetNode.spriteScale,
        '厄运破防!',
        '#ff8099',
      );
    }

    // 原版 HoMM4 双行图标受击飘字：-XX ♥（伤害） + -N ☠（兵力折损）
    const dmgColor = strike.grazed
      ? '#9ae8ff'
      : strike.defenderLucky
        ? '#8cf5b4'
        : strike.luckyCrit
          ? '#ffe45e'
          : strike.unluckyHit
            ? '#c299ff'
            : '#ff6b7a';
    const prefix = strike.grazed
      ? '擦弹 '
      : strike.luckyCrit
        ? '暴击 '
        : strike.unluckyHit
          ? '厄运 '
          : '';
    ctx.spawnFloatingText(
      targetNode.baseX,
      targetNode.baseY - 30 * targetNode.spriteScale,
      `${prefix}-${strike.damage} ♥`,
      dmgColor,
    );
    if (!targetNode.isHero) {
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 18 * targetNode.spriteScale,
        `-${strike.kills} ☠`,
        strike.kills > 0 ? '#ffd875' : '#9fb0d4',
      );
    }

    // 魔眼石化 / 定身 / 震慑附加特效反馈
    if (strike.petrifyKills && strike.petrifyKills > 0) {
      soundEngine.playAtStageX('spell_debuff', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.85 });
      ctx.fxBridge.spawnEffect('eyeball', targetNode.baseX, targetNode.baseY - 16, {
        paletteKey: 'madness_eye',
        light: 1.5,
        speedScale: 1.4,
        maxDuration: 0.95,
      });
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 42 * targetNode.spriteScale,
        `魔眼石化 -${strike.petrifyKills}☠!`,
        '#d999ff',
      );
    } else if (strike.petrifyDamage && strike.petrifyDamage > 0) {
      soundEngine.playAtStageX('spell_debuff', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.85 });
      ctx.fxBridge.spawnEffect('eyeball', targetNode.baseX, targetNode.baseY - 16, {
        paletteKey: 'madness_eye',
        light: 1.5,
        speedScale: 1.4,
        maxDuration: 0.95,
      });
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 42 * targetNode.spriteScale,
        `魔眼石化 -${strike.petrifyDamage}♥!`,
        '#d999ff',
      );
    }
    if (strike.appliedStatus) {
      // 为五类命中附带异常状态触发各自专属的精致视觉特效！
      if (strike.appliedStatus === 'frozen') {
        ctx.fxBridge.spawnEffect('frost_prison_shatter', targetNode.baseX, targetNode.baseY - 10, {
          paletteKey: 'abyss_frost',
          light: 1.55,
          speedScale: 1.35,
          maxDuration: 1.15,
        });
      } else if (strike.appliedStatus === 'aged') {
        ctx.fxBridge.spawnEffect('wither_hourglass', targetNode.baseX, targetNode.baseY - 12, {
          paletteKey: 'death_nether',
          light: 1.45,
          speedScale: 1.35,
          maxDuration: 1.1,
        });
      } else if (strike.appliedStatus === 'poisoned') {
        if (strike.poisonInstantDamage && strike.poisonInstantDamage > 0) {
          soundEngine.playAtStageX('spell_debuff', targetNode.baseX, VIRTUAL_WIDTH, { volume: 0.55 });
        }
        ctx.fxBridge.spawnEffect('status_poisoned', targetNode.baseX, targetNode.baseY - 10, {
          paletteKey: 'suzuran_venom',
          light: 1.5,
          speedScale: 1.4,
          maxDuration: 1.1,
        });
      } else if (strike.appliedStatus === 'terrified') {
        ctx.fxBridge.spawnEffect('eyeball', targetNode.baseX, targetNode.baseY - 16, {
          paletteKey: 'madness_eye',
          light: 1.45,
          speedScale: 1.4,
          maxDuration: 0.95,
        });
      } else if (strike.appliedStatus === 'blinded') {
        ctx.fxBridge.spawnEffect('halo', targetNode.baseX, targetNode.baseY - 14, {
          paletteKey: 'shrine_gold',
          light: 1.65,
          speedScale: 1.4,
          maxDuration: 0.95,
        });
      } else if (strike.appliedStatus === 'bound') {
        ctx.fxBridge.spawnEffect('ofuda_seal_ring', targetNode.baseX, targetNode.baseY - 12, {
          paletteKey: 'nature_emerald',
          light: 1.55,
          speedScale: 1.4,
          maxDuration: 1.05,
        });
      } else if (strike.appliedStatus === 'weakened') {
        ctx.fxBridge.spawnEffect('wither_hourglass', targetNode.baseX, targetNode.baseY - 12, {
          paletteKey: 'death_nether',
          light: 1.45,
          speedScale: 1.4,
          maxDuration: 1.05,
        });
      } else {
        ctx.fxBridge.spawnEffect('ofuda_seal_ring', targetNode.baseX, targetNode.baseY - 12, {
          paletteKey: 'shrine_gold',
          light: 1.45,
          speedScale: 1.45,
          maxDuration: 1.0,
        });
      }
      const stLabel =
        strike.appliedStatus === 'terrified'
          ? '噩梦震慑!'
          : strike.appliedStatus === 'frozen'
            ? '寒霜冰封!'
            : strike.appliedStatus === 'aged'
              ? '衰老凋零!'
              : strike.appliedStatus === 'blinded'
                ? '圣光致盲!'
                : strike.appliedStatus === 'bound'
                  ? '天狗风缚!'
                  : strike.appliedStatus === 'weakened'
                    ? '虚弱 -25%!'
                    : strike.appliedStatus === 'poisoned'
                      ? strike.poisonInstantDamage && strike.poisonInstantDamage > 0
                        ? `剧毒 -${strike.poisonInstantDamage}♥${!targetNode.isHero && (strike.poisonInstantKills ?? 0) > 0 ? ` (-${strike.poisonInstantKills}☠)` : ''}`
                        : '剧毒侵蚀!'
                      : '符箓定身!';
      const stColor =
        strike.appliedStatus === 'terrified'
          ? '#ff6699'
          : strike.appliedStatus === 'frozen'
            ? '#80ebff'
            : strike.appliedStatus === 'aged'
              ? '#c89eff'
              : strike.appliedStatus === 'blinded'
                ? '#fff3a6'
                : strike.appliedStatus === 'bound'
                  ? '#7cf0c2'
                  : strike.appliedStatus === 'weakened'
                    ? '#d99eff'
                    : strike.appliedStatus === 'poisoned'
                      ? '#82ff78'
                      : '#ffe680';
      ctx.spawnFloatingText(
        targetNode.baseX,
        targetNode.baseY - 42 * targetNode.spriteScale,
        stLabel,
        stColor,
      );
    }
  };

  const triggerHitFeedback = (
    targetNode: UnitVisualNode,
    strike: NonNullable<typeof ev.attackerStrike>,
    fromNode: UnitVisualNode,
  ) => {
    // 主目标格挡不影响喷吐，也不应吞掉独立结算的次级命中。
    const breath = strike.dragonBreath && animateDragonBreath(ctx, fromNode, strike.dragonBreath);
    triggerPrimaryHitFeedback(targetNode, strike, fromNode);
    if (strike.secondaryHits && strike.secondaryHits.length > 0) {
      for (const sub of strike.secondaryHits) {
        const subNode = ctx.unitNodes.get(sub.targetId);
        if (!subNode?.container.visible) continue;
        if (sub.blocked) {
          playUnitReaction(subNode, 'guard', 32);
          const subShieldFlip =
            fromNode.baseX !== subNode.baseX
              ? fromNode.baseX < subNode.baseX
              : subNode.facing === 'left';
          soundEngine.playAtStageX('stance_defend', subNode.baseX, VIRTUAL_WIDTH, { volume: 0.85 });
          ctx.fxBridge.spawn('graze_shield', subNode.baseX, subNode.baseY - 12, { flip: subShieldFlip });
          ctx.spawnFloatingText(subNode.baseX, subNode.baseY - 28 * subNode.spriteScale, '格挡!', '#ffe680');
          continue;
        }
        subNode.flashTimer = 0.2;
        playUnitReaction(subNode, 'hit');
        if (sub.kind === 'lightning') {
          soundEngine.playAtStageX('spell_lightning', subNode.baseX, VIRTUAL_WIDTH, { volume: 0.95 });
          ctx.fxBridge.spawnEffect('lightning_strike', subNode.baseX, subNode.baseY - 16, {
            paletteKey: 'thunder_violet',
            light: 1.65,
            speedScale: 1.5,
            maxDuration: 0.9,
          });
          ctx.spawnFloatingText(
            subNode.baseX,
            subNode.baseY - 40 * subNode.spriteScale,
            `⚡ 赤雷 -${sub.damage}${!subNode.isHero && sub.kills > 0 ? ` (-${sub.kills}☠)` : ''}`,
            '#7be8ff',
          );
        } else if (sub.kind === 'missile') {
          ctx.fxBridge.spawnEffect('spark_arc', subNode.baseX, subNode.baseY - 10, { paletteKey: 'shrine_gold' });
          ctx.spawnFloatingText(subNode.baseX, subNode.baseY - 32, '导弹溅射 −' + sub.damage, '#ffcb8f');
        } else if (sub.kind === 'arcane_shot') {
          ctx.spawnFloatingText(subNode.baseX, subNode.baseY - 36 * subNode.spriteScale, `秘法 -${sub.damage}`, '#ddbdff');
        } else if (sub.kind === 'sparks' || sub.kind === 'poison') {
          const sparks = sub.kind === 'sparks';
          ctx.fxBridge.spawnEffect(sparks ? 'spark_burst_fan' : 'status_poisoned', subNode.baseX, subNode.baseY - 12, {
            paletteKey: sparks ? 'marisa_starlight' : 'suzuran_venom',
          });
          ctx.spawnFloatingText(subNode.baseX, subNode.baseY - 47 * subNode.spriteScale,
            `${sparks ? '星尘迸裂' : '铃兰剧毒'} -${sub.damage}`, sparks ? '#ffe685' : '#a4ef87');
        } else if (sub.kind === 'soul_slash') {
          ctx.fxBridge.spawnEffect('sword_slash', subNode.baseX, subNode.baseY - 12, { paletteKey: 'shrine_gold' });
          ctx.spawnFloatingText(subNode.baseX, subNode.baseY - 36 * subNode.spriteScale, `斩魂 -${sub.damage}`, '#ffe990');
        } else if (sub.kind === 'fire_shield') {
          soundEngine.playAtStageX('spell_aoe', subNode.baseX, VIRTUAL_WIDTH, { volume: 0.65 });
          ctx.fxBridge.spawnEffect('fire_ring', subNode.baseX, subNode.baseY - 10, {
            paletteKey: 'hell_inferno',
            light: 1.5,
            speedScale: 1.5,
            maxDuration: 0.85,
          });
          ctx.spawnFloatingText(
            subNode.baseX,
            subNode.baseY - 34 * subNode.spriteScale,
            `烈焰反伤 -${sub.damage}`,
            '#ff884d',
          );
        } else if (sub.kind === 'breath') {
          if (strike.dragonBreath) {
            ctx.fxBridge.spawnEffect('hit_spark', subNode.baseX, subNode.baseY - 10, { paletteKey: 'hell_inferno' });
          } else {
            soundEngine.playAtStageX('spell_aoe', subNode.baseX, VIRTUAL_WIDTH, { volume: 0.85 });
            ctx.fxBridge.spawnEffect('fire_breath', subNode.baseX, subNode.baseY - 10, {
              paletteKey: 'phoenix_flame',
              light: 1.55,
              speedScale: 1.45,
              maxDuration: 0.9,
            });
          }
          ctx.spawnFloatingText(
            subNode.baseX,
            subNode.baseY - 34 * subNode.spriteScale,
            `龙息贯穿 -${sub.damage}`,
            '#ff6633',
          );
        } else {
          ctx.fxBridge.spawnEffect(
            fromNode.blueprintId === 'creature_hell_raven' ? 'claw_swipe' : 'double_slash',
            subNode.baseX,
            subNode.baseY - 12,
            {
              paletteKey: fromNode.blueprintId === 'creature_hell_raven' ? 'hell_inferno' : 'reimu_crimson',
              light: 1.4,
              speedScale: 1.5,
              maxDuration: 0.8,
            },
          );
          ctx.spawnFloatingText(
            subNode.baseX,
            subNode.baseY - 32 * subNode.spriteScale,
            `横扫 -${sub.damage}`,
            '#ff9f5a',
          );
        }
        if (!subNode.isHero && sub.kills > 0) {
          ctx.spawnFloatingText(
            subNode.baseX,
            subNode.baseY - 20 * subNode.spriteScale,
            `-${sub.kills} ☠`,
            '#ffd875',
          );
        }
      }
    }
    return breath;
  };

  /** 若攻击方触发了「双重攻击」，衔接第二段追击动作（同时支持远程连射与近战连斩！）与飘字！ */
  const playDoubleStrikeFollowUp = async () => {
    const follow = ev.attackerStrike?.followUpStrike;
    if (!follow) return;
    const followRanged = Boolean(ev.attackerStrike?.isRanged);
    const motion = new StrikeMotion(atkNode, defNode.baseX, defNode.baseY, followRanged ? 'attack' : 'followup', true);
    if (!await motion.drawBack(ctx)) return;
    if (followRanged) {
      soundEngine.playAtStageX(ctx.getUnitRangedShotSound(atkNode, ev.attackerStrike?.closeMissile), atkNode.baseX, VIRTUAL_WIDTH, { volume: 1.0 });
      const dur = ctx.spawnUnitRangedShot(atkNode, defNode, pullsTarget && !follow.blocked, ev.attackerStrike?.closeMissile);
      if (!await motion.fire(ctx, dur)) return;
    } else {
      soundEngine.playAtStageX('attack_melee_slash', atkNode.baseX, VIRTUAL_WIDTH, { volume: 1.05 });
      if (!await ctx.timeline.play(motion.swingMs, t => motion.swing(t))) return;
    }
    ctx.triggerImpactJuice(follow.blocked ? 1.4 : 3.5, follow.blocked ? 0.025 : 0.055);
    if (follow.blocked) {
      playUnitReaction(defNode, 'guard', 32);
      const followShieldFlip =
        atkNode.baseX !== defNode.baseX
          ? atkNode.baseX < defNode.baseX
          : defNode.facing === 'left';
      soundEngine.playAtStageX('stance_defend', defNode.baseX, VIRTUAL_WIDTH);
      ctx.fxBridge.spawn('graze_shield', defNode.baseX, defNode.baseY - 12, { flip: followShieldFlip });
      ctx.spawnFloatingText(defNode.baseX, defNode.baseY - 34 * defNode.spriteScale, '二段格挡!', '#ffe680');
    } else {
      defNode.flashTimer = 0.22;
      setNodeAnim(defNode, 'hit', 9, false);
      if (followRanged) {
        const atkUnit = ctx.getCurrentState()?.units[atkNode.unitId];
        const proj = resolveUnitRangedProjectile(atkUnit?.defId, atkNode.blueprintId, ev.attackerStrike?.closeMissile);
        const fAngle = Math.atan2(defNode.baseY - atkNode.baseY, defNode.baseX - atkNode.baseX);
        soundEngine.playAtStageX(proj.kind === 'explosive_shell' ? 'spell_aoe' : 'hit_impact', defNode.baseX, VIRTUAL_WIDTH, { volume: 1.0 });
        ctx.fxBridge.spawnEffect(proj.impactFx, defNode.baseX, defNode.baseY - 12, {
          paletteKey: proj.impactPalette,
          angle: fAngle,
          flip: atkNode.baseX > defNode.baseX,
          light: proj.impactLight,
          speedScale: 1.5,
          maxDuration: 0.8,
        });
      } else {
        soundEngine.playAtStageX('hit_impact', defNode.baseX, VIRTUAL_WIDTH, { volume: 1.08 });
        ctx.fxBridge.spawn('melee_slash', defNode.baseX, defNode.baseY - 12, { flip: atkNode.baseX <= defNode.baseX });
      }
      ctx.spawnFloatingText(
        defNode.baseX,
        defNode.baseY - 34 * defNode.spriteScale,
        `连击 -${follow.damage} ♥`,
        '#ffe478',
      );
      if (!defNode.isHero) {
        ctx.spawnFloatingText(
          defNode.baseX,
          defNode.baseY - 20 * defNode.spriteScale,
          `-${follow.kills} ☠`,
          follow.kills > 0 ? '#ffd875' : '#9fb0d4',
        );
      }
    }
    const [done] = await Promise.all([motion.settle(ctx, false, 188), motion.struck(ctx, defNode, 188)]);
    if (!done) return;
    setNodeAnim(atkNode, 'idle', 6.5, true);
    setNodeAnim(defNode, 'idle', 6.5, true);
  };

  const isRanged = Boolean(ev.attackerStrike?.isRanged || ev.defenderStrike?.isRanged);

  if (ev.mode === 'simultaneous') {
    const attack = new StrikeMotion(atkNode, defNode.baseX, defNode.baseY, isRanged ? 'attack' : 'melee');
    const counter = new StrikeMotion(defNode, retTargetNode.baseX, retTargetNode.baseY, isRanged ? 'attack' : 'melee');
    if (isRanged) {
      // 倒推各自松手的时刻。快弹多蓄一瞬，避免先到的箭凭空消失后还要等另一支箭命中。
      const shots = [
        { motion: attack, to: defNode, hold: holdFirstShot, missile: ev.attackerStrike?.closeMissile },
        { motion: counter, to: retTargetNode, hold: false, missile: ev.defenderStrike?.closeMissile },
      ].map(shot => {
        const from = shot.motion.node;
        const profile = resolveUnitRangedProjectile(state?.units[from.unitId]?.defId, from.blueprintId, shot.missile);
        const flight = rangedFlightSeconds(profile, Math.hypot(shot.to.baseX - from.baseX, shot.to.baseY - from.baseY));
        return { ...shot, from, flightMs: flight * 1000 };
      });
      const impact = Math.max(...shots.map(s => s.motion.drawMs + s.flightMs));
      const completed = await Promise.all(shots.map(async ({ motion, from, to, hold, missile, flightMs }) => {
        if (!await motion.drawBack(ctx, impact - flightMs)) return false;
        if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return false;
        soundEngine.playAtStageX(ctx.getUnitRangedShotSound(from, missile), from.baseX, VIRTUAL_WIDTH);
        return motion.fire(ctx, ctx.spawnUnitRangedShot(from, to, hold, missile));
      }));
      if (!completed.every(Boolean) || ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    } else {
      if (!await ctx.timeline.play(Math.max(attack.drawMs, counter.drawMs), t => {
        attack.draw(t);
        counter.draw(t);
      })) return;
      const atkHeavy = atkNode.footprint === '2x2';
      soundEngine.playAtStageX(
        atkHeavy ? 'attack_melee_heavy' : 'attack_melee_slash',
        (atkNode.baseX + defNode.baseX) / 2,
        VIRTUAL_WIDTH,
      );
      if (!await ctx.timeline.play(Math.max(attack.swingMs, counter.swingMs), t => {
        attack.swing(t, true);
        counter.swing(t, true);
      })) return;
    }

    ctx.triggerImpactJuice(4.5, isRanged ? 0.046 : 0.065);
    soundEngine.playAtStageX('hit_simultaneous', (atkNode.baseX + defNode.baseX) / 2, VIRTUAL_WIDTH);
    const attackFx = ev.attackerStrike && triggerHitFeedback(defNode, ev.attackerStrike, atkNode);
    const counterFx = ev.defenderStrike && triggerHitFeedback(retTargetNode, ev.defenderStrike, defNode);
    ctx.spawnFloatingText(
      (atkNode.baseX + defNode.baseX) / 2,
      Math.min(atkNode.baseY, defNode.baseY) - 44,
      '同时反击!',
      '#f6d88b',
    );
    const [done] = await Promise.all([
      attack.settle(ctx, retTargetNode === atkNode && !!ev.defenderStrike, 215),
      counter.settle(ctx, !!ev.attackerStrike, 215),
      retTargetNode === atkNode ? undefined : counter.struck(ctx, retTargetNode, 215),
      attackFx, counterFx,
    ]);
    if (!done || ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    setNodeAnim(atkNode, 'idle', 6.5, true);
    setNodeAnim(defNode, 'idle', 6.5, true);
    if (retTargetNode !== atkNode) {
      setNodeAnim(retTargetNode, 'idle', 6.5, true);
    }
    await playDoubleStrikeFollowUp();
    await ctx.timeline.play(64);
    return;
  }

  // 顺序结算：先攻或单向打击（清晰展现蓄力抬手 → 挥击/射击 → 对方受击后仰！）
  const ordered: Array<{
    from: UnitVisualNode;
    to: UnitVisualNode;
    strike: NonNullable<typeof ev.attackerStrike>;
  }> = [];
  if (ev.mode === 'defender_first') {
    if (ev.defenderStrike) ordered.push({ from: defNode, to: retTargetNode, strike: ev.defenderStrike });
    if (ev.attackerStrike) ordered.push({ from: atkNode, to: defNode, strike: ev.attackerStrike });
  } else {
    if (ev.attackerStrike) ordered.push({ from: atkNode, to: defNode, strike: ev.attackerStrike });
    if (ev.defenderStrike) ordered.push({ from: defNode, to: retTargetNode, strike: ev.defenderStrike });
  }

  for (const step of ordered) {
    step.from.facing = step.to.baseX >= step.from.baseX ? 'right' : 'left';
    const motion = new StrikeMotion(step.from, step.to.baseX, step.to.baseY, step.strike.isRanged ? 'attack' : 'melee');
    if (!await motion.drawBack(ctx)) return;

    if (step.strike.isRanged) {
      soundEngine.playAtStageX(ctx.getUnitRangedShotSound(step.from, step.strike.closeMissile), step.from.baseX, VIRTUAL_WIDTH);
      const shotDur = ctx.spawnUnitRangedShot(step.from, step.to, holdFirstShot && step.from === atkNode, step.strike.closeMissile);
      if (!await motion.fire(ctx, shotDur)) return;
    } else {
      const heavy = step.from.footprint === '2x2';
      soundEngine.playAtStageX(heavy ? 'attack_melee_heavy' : 'attack_melee_slash', step.from.baseX, VIRTUAL_WIDTH);
      if (motion.long) {
        if (motion.pounce) {
          ctx.fxBridge.spawnEffect('claw_swipe', (step.from.baseX + step.to.baseX) / 2, (step.from.baseY + step.to.baseY) / 2 - 14, {
            paletteKey: 'shrine_gold',
            flip: step.from.baseX > step.to.baseX,
            light: 1.45,
            speedScale: 1.4,
            maxDuration: 0.75,
          });
          ctx.spawnFloatingText(
            (step.from.baseX + step.to.baseX) / 2,
            Math.min(step.from.baseY, step.to.baseY) - 34,
            '神爪飞扑!',
            '#9effdf',
          );
        } else {
          ctx.spawnProjectile(step.from.baseX, step.from.baseY - 14, step.to.baseX, step.to.baseY - 14, 0x7ff2c9,
            { duration: motion.swingMs / 1000 });
          ctx.spawnFloatingText(
            (step.from.baseX + step.to.baseX) / 2,
            Math.min(step.from.baseY, step.to.baseY) - 34,
            '长手突刺!',
            '#9effdf',
          );
        }
      }
      if (!await ctx.timeline.play(motion.swingMs, t => motion.swing(t))) return;
    }

    const nextHit = step.from === atkNode && step === ordered[ordered.length - 1] && !!ev.attackerStrike?.followUpStrike;
    const chain = nextHit && !step.strike.isRanged;
    const glance = step.strike.blocked || step.strike.grazed;
    const weight = step.from.footprint === '2x2' || step.strike.luckyCrit;
    if (glance) ctx.triggerImpactJuice(1.3, 0.023);
    else if (weight) ctx.triggerImpactJuice(4.6, 0.068);
    else ctx.triggerImpactJuice(3.2, nextHit ? 0.03 : step.strike.isRanged ? 0.036 : 0.046);
    const breath = triggerHitFeedback(step.to, step.strike, step.from);
    const recovery = nextHit ? 118 : step.from.footprint === '2x2' ? 227 : 202;
    const [done] = await Promise.all([motion.settle(ctx, false, recovery, chain), motion.struck(ctx, step.to, recovery), breath]);
    if (!done || ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    if (!nextHit) setNodeAnim(step.from, 'idle');
    if (nextHit && step.to.animState === 'hit') step.to.autoIdleAt = 2 / step.to.animFps;
    else setNodeAnim(step.to, 'idle');
    if (!nextHit && !await ctx.timeline.play(55)) return;
  }
  await playDoubleStrikeFollowUp();
}

/** 播放 AREA_RANGED_ATTACK 掷山大力鬼飞石轰击演出（支持瞄准空地，2 环全员敌我不分巨岩震爆！） */
export async function animateAreaRangedAttack(
  ctx: StageAnimationContext,
  ev: Extract<CombatEvent, { type: 'AREA_RANGED_ATTACK' }>,
): Promise<void> {
  const atkNode = ctx.unitNodes.get(ev.attackerId);
  if (!atkNode) return;

  const state = ctx.getCurrentState();
  const elev = state?.tiles[hexKey(ev.targetHex)]?.elevation ?? 1;
  const targetPt = hexToPixel(ev.targetHex, STAGE_PROJECTION, elev);
  const cannon = state?.units[ev.attackerId]?.abilities.exorcismBonusMagic;
  ctx.spawnFloatingText(atkNode.baseX, atkNode.baseY - 39, cannon ? '破魔炮击' : formatBattleSpellTitle(BOULDER_THROW_TITLE), '#ffe885');
  atkNode.facing = targetPt.x >= atkNode.baseX ? 'right' : 'left';

  const motion = new StrikeMotion(atkNode, targetPt.x, targetPt.y, 'attack');
  if (!await motion.drawBack(ctx)) return;
  const origin = releasePoint(atkNode);

  soundEngine.playAtStageX('attack_melee_heavy', atkNode.baseX, VIRTUAL_WIDTH, { volume: 1.05 });
  ctx.spawnProjectile(origin?.x ?? atkNode.baseX, origin?.y ?? atkNode.baseY - 22, targetPt.x, targetPt.y - 8, cannon ? 0xffda99 : 0xd96b2b, {
    kind: 'explosive_shell',
    accentColor: 0xffe082,
    arcHeight: 34,
    duration: 0.3,
  });
  if (!await motion.fire(ctx, 0.3)) return;

  if (cannon) ctx.fxBridge.spawnEffect('ofuda_seal_ring', targetPt.x, targetPt.y - 5, { paletteKey: 'shrine_gold', light: 1.5 });
  // 巨岩落地：强力震屏 + 2 环震爆烟尘特效
  ctx.triggerImpactJuice(6.8, 0.08);
  soundEngine.playAtStageX('spell_aoe', targetPt.x, VIRTUAL_WIDTH, { volume: 1.12 });
  ctx.fxBridge.spawnEffect('big_explosion', targetPt.x, targetPt.y - 8, {
    paletteKey: 'hell_inferno',
    light: 1.84,
    speedScale: 1.2,
    maxDuration: 1.1,
  });

  if (ev.hits.length === 0) {
    ctx.spawnFloatingText(targetPt.x, targetPt.y - 26, cannon ? '破魔炮击' : '巨岩砸地!', '#f2b866');
  } else {
    for (const h of ev.hits) {
      const victimNode = ctx.unitNodes.get(h.targetId);
      if (!victimNode?.container.visible) continue;
      if (h.strike.blocked) {
        ctx.spawnFloatingText(victimNode.baseX, victimNode.baseY - 30, '格挡!', '#ffe680');
        continue;
      }
      victimNode.flashTimer = 0.22;
      setNodeAnim(victimNode, 'hit', 9, false);
      ctx.fxBridge.spawnEffect('hit_spark', victimNode.baseX, victimNode.baseY - 12, {
        paletteKey: h.isFriendly ? 'calamity_rose' : 'phoenix_flame',
        light: 1.45,
        speedScale: 1.4,
        maxDuration: 0.75,
      });
      const killTxt = !victimNode.isHero && h.strike.kills > 0 ? ` (-${h.strike.kills}☠)` : '';
      const bonus = h.strike.secondaryHits?.find(hit => hit.kind === 'exorcism');
      if (bonus) ctx.spawnFloatingText(victimNode.baseX, victimNode.baseY - 48 * victimNode.spriteScale, '破魔 −' + bonus.damage, '#ffeab1');
      const prefix = h.isFriendly ? '误伤 ' : '';
      ctx.spawnFloatingText(
        victimNode.baseX,
        victimNode.baseY - 34 * victimNode.spriteScale,
        `${prefix}-${h.strike.damage}${killTxt}`,
        h.isFriendly ? '#ff7096' : '#ffcf70',
      );
    }
  }

  if (!await motion.settle(ctx, false, 240)) return;
  setNodeAnim(atkNode, 'idle', 6.5, true);
  for (const h of ev.hits) {
    const victimNode = ctx.unitNodes.get(h.targetId);
    if (victimNode) setNodeAnim(victimNode, 'idle', 6.5, true);
  }
}
