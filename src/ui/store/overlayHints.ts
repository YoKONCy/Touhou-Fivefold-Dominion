/**
 * 战斗舞台战术高亮提示（StageOverlayHints）纯函数组装子系统
 */

import { hundredRendHexes } from '@core/spells/sanctuary';
import { getPlatformLiftTiles } from '@core/spells/raisePlatform';
import { blocksLinkedBuff } from '@core/spells/buffSeal';
import {
  AREA_RANGED_RADIUS,
  canPlaceFootprintAt,
  checkSpellLineOfSight,
  getEffectiveSpellRange,
  getUnitMinDistance,
  getUnitOccupiedHexes,
  validateCorpseSpellTarget,
  type getUnitReachableMap,
} from '@core/combatEngine';
import { inBeaconRange, minePlacementError } from '@core/spells/orderTech';
import { legalCannonAimHexes, getDirectSpellOrigin, getRiftMirrorOrigin } from '@core/combat/terrainAndTrajectory';
import { isImmuneToLivingHeal } from '@core/creatureTypes';
import { getStackableSummonUnits } from '@core/spells/helpers';
import { validateSpellUnitTarget } from '@core/h4SpellExecutor';
import { getCastingRestriction, getPeaceRestriction } from '@core/combat/actionRestrictions';
import { getStarfallOuterRadius } from '@core/spells/starfall';
import { getHexRange, hexKey, minHexSetDistance, reconstructHexPath, type HexCoord } from '@core/hex';
import type { AreaRangedPreview, BattleState, BattleUnit, ProjectileTrajectoryPreview } from '@core/types';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import type { StageOverlayHints } from '@renderer/battleStage';
import type { HoverAttackContext, HoverSpellContext } from './types';

/** 汇总当前回合与悬停交互态，生成供 PixiJS 舞台直接消费的战术高亮模型 */
export function buildBattleOverlayHints(params: {
  state: BattleState;
  activeUnit: BattleUnit | null;
  inspectedUnitId: string | null;
  hoveredHex: HexCoord | null;
  hoveredUnitId: string | null;
  isHumanTurn: boolean;
  isAnimating: boolean;
  deploymentSide?: 'left' | 'right' | null;
  deploymentLocked?: boolean;
  deploymentZoneHexKeys?: ReadonlySet<string>;
  deploymentSelectedUnitId?: string | null;
  deploymentPreview?: {
    cells: HexCoord[];
    swapCells?: HexCoord[];
    valid: boolean;
    isSwap: boolean;
  } | null;
  declaringSpellCard: boolean;
  cannonTargetId?: string;
  areaRangedAimMode?: boolean;
  hoverAreaRangedPreview?: AreaRangedPreview | null;
  selectedSpellId: string | null;
  pendingSpellFirstUnitId: string | null;
  quicksandPath?: HexCoord[];
  hoverSpellContext: HoverSpellContext | null;
  hoverAttackContext: HoverAttackContext | null;
  activeReachableMap: ReturnType<typeof getUnitReachableMap> | null;
  activeReachableHexKeys: ReadonlySet<string>;
  activeAttackableUnitIds: ReadonlySet<string>;
}): StageOverlayHints {
  const {
    state: st,
    activeUnit: act,
    inspectedUnitId,
    hoveredHex,
    hoveredUnitId,
    isHumanTurn,
    isAnimating,
    deploymentSide,
    deploymentLocked,
    deploymentZoneHexKeys,
    deploymentSelectedUnitId,
    deploymentPreview,
    declaringSpellCard,
    areaRangedAimMode,
    hoverAreaRangedPreview,
    selectedSpellId,
    pendingSpellFirstUnitId,
    hoverSpellContext,
    hoverAttackContext,
    activeReachableMap,
    activeReachableHexKeys,
    activeAttackableUnitIds,
  } = params;

  const emptySet = new Set<string>();
  const baseEmpty: StageOverlayHints = {
    activeUnitId: act?.id ?? null,
    selectedUnitId: inspectedUnitId,
    hoveredHex,
    hoveredUnitId,
    reachableHexKeys: emptySet,
    attackableUnitIds: emptySet,
    attackPreview: null,
    trajectoryPreview: null,
    movePathPreview: null,
    meleeCandidateHexes: [],
    meleeApproachHex: null,
    meleeTargetHex: null,
    targetingMode: 'normal',
    spellRange: 0,
    spellIgnoreLos: false,
    aoeRadius: 0,
    lineLength: 0,
    validSpellUnitIds: emptySet,
  };

  // 布阵时高亮当前阵营的部署区和所选部队的落位。
  if (deploymentSide && deploymentZoneHexKeys) {
    return {
      ...baseEmpty,
      activeUnitId: null,
      targetingMode: 'deploy',
      deploymentZoneHexKeys,
      deploymentSide,
      deploymentLocked: Boolean(deploymentLocked),
      deploymentSelectedUnitId: deploymentSelectedUnitId ?? null,
      deploymentPreview: deploymentPreview ?? null,
    };
  }

  if (!act || !isHumanTurn || isAnimating || st.phase !== 'active') {
    return baseEmpty;
  }
  if (((selectedSpellId || declaringSpellCard) && getCastingRestriction(st, act)) ||
      (areaRangedAimMode && getPeaceRestriction(act))) {
    return baseEmpty;
  }

  if (declaringSpellCard && act.signatureSpellCardId) {
    const card = TOUHOU_CATALOG.spellCards[act.signatureSpellCardId];
    if (card?.targetType === 'hex_line') {
      return {
        ...baseEmpty,
        targetingMode: 'spell_card_line',
        lineLength: card.lineLength ?? 14,
        lineWidth: card.lineWidth,
      };
    }
  }

  // 掷山大力鬼「飞石轰击」瞄空投岩模式：复用 2 环 AOE 落点高亮与精准弹道诊断（支持超射程任意空地）
  if (areaRangedAimMode && act.abilities.areaRanged) {
    if (act.abilities.cannonMinRange && !params.cannonTargetId) {
      const targets = Object.values(st.units).filter(u => legalCannonAimHexes(st, act, u, TOUHOU_CATALOG).length);
      return { ...baseEmpty, targetingMode: 'spell_unit', validSpellUnitIds: new Set(targets.map(u => u.id)) };
    }
    return {
      ...baseEmpty,
      targetingMode: 'spell_aoe',
      spellRange: 99,
      validEmptyHexKeys: act.abilities.cannonMinRange ? new Set(legalCannonAimHexes(st, act, st.units[params.cannonTargetId ?? ''], TOUHOU_CATALOG).map(hexKey)) : undefined,
      cannonTargetId: params.cannonTargetId,
      spellIgnoreLos: false,
      aoeRadius: AREA_RANGED_RADIUS,
      trajectoryPreview: hoverAreaRangedPreview?.trajectory ?? null,
      areaRangedPreview: hoverAreaRangedPreview
        ? {
            centerHex: hoverAreaRangedPreview.targetHex,
            radius: AREA_RANGED_RADIUS,
            valid: hoverAreaRangedPreview.valid,
          }
        : null,
    };
  }

  if (selectedSpellId) {
    const spell = TOUHOU_CATALOG.spells[selectedSpellId];
    if (spell) {
      const effRange = getEffectiveSpellRange(st, act, spell);
      const spellTraj = hoverSpellContext?.trajectory ?? null;
      if (spell.targetType === 'hex_path') {
        return { ...baseEmpty, targetingMode: 'spell_path', deflectorStroke: spell.specialEffect === 'deflector_wall', spellRange: effRange, spellIgnoreLos: true,
          quicksandPath: params.quicksandPath ?? [] };
      }
      if (spell.targetType === 'hex_aoe') {
        const radius = spell.aoeRadius ?? 1;
        const coreRadius = spell.specialEffect === 'starfall' ? radius : undefined;
        return {
          ...baseEmpty,
          targetingMode: 'spell_aoe',
          spellRange: effRange,
          spellIgnoreLos: Boolean(spell.ignoreLos),
          aoeRadius: coreRadius === undefined ? radius : getStarfallOuterRadius(coreRadius),
          validEmptyHexKeys: spell.specialEffect === 'orbital_laser' ? new Set(Object.values(st.tiles).filter(t => inBeaconRange(st, act.side, t)).map(hexKey)) : undefined,
          directionalCells: spell.specialEffect === 'hundred_rend_slash' ? (hoveredHex ? hundredRendHexes(st, act.pos, hoveredHex) : []) : undefined,
          aoeCoreRadius: coreRadius,
          platformCells: spell.specialEffect === 'raise_platform'
            ? (hoveredHex ? getPlatformLiftTiles(st, hoveredHex, radius) : []) : undefined,
          aoeRingOnly: spell.specialEffect === 'hell_windmill' || spell.specialEffect === 'fire_ring',
          quicksandPath: spell.specialEffect === 'quicksand' ? params.quicksandPath ?? [] : undefined,
          trajectoryPreview: spellTraj,
        };
      }
      if (spell.targetType === 'hex_trap') {
        const casterHexes = getUnitOccupiedHexes(act);
        const tiles = Object.values(st.tiles).filter(tile =>
          (effRange <= 0 || minHexSetDistance(casterHexes, [tile]) <= effRange) && !minePlacementError(st, act.side, tile));
        return { ...baseEmpty, targetingMode: 'spell_empty_hex', spellRange: effRange, spellIgnoreLos: true,
          validEmptyHexKeys: new Set(tiles.map(hexKey)), trajectoryPreview: spellTraj };
      }
      if (spell.targetType === 'hex_empty') {
        const tmpl = spell.summonTemplateId ? TOUHOU_CATALOG.creatures[spell.summonTemplateId] : undefined;
        const casterHexes = getUnitOccupiedHexes(act);
        const emptyKeys = new Set<string>();
        const validIds = new Set<string>();
        const stacks = tmpl ? getStackableSummonUnits(st, act.side, tmpl.id, 'summoned') : [];
        for (const existingSummon of stacks) {
          if (effRange > 0 && getUnitMinDistance(act, existingSummon) > effRange) continue;
          validIds.add(existingSummon.id);
          for (const h of getUnitOccupiedHexes(existingSummon)) {
            emptyKeys.add(hexKey(h));
          }
        }
        for (const tile of Object.values(st.tiles)) {
          if (
            (effRange <= 0 || minHexSetDistance(casterHexes, [tile]) <= effRange) &&
            (stacks.length > 0 ||
              canPlaceFootprintAt(st, tile, tmpl?.footprint ?? '1x1', undefined, Boolean(tmpl?.abilities.flying)))
          ) {
            emptyKeys.add(hexKey(tile));
          }
        }
        return {
          ...baseEmpty,
          targetingMode: 'spell_empty_hex',
          spellRange: effRange,
          spellIgnoreLos: true,
          validEmptyHexKeys: emptyKeys,
          validSpellUnitIds: validIds,
          trajectoryPreview: spellTraj,
        };
      }
      if (spell.targetType === 'unit_to_hex' && pendingSpellFirstUnitId) {
        const firstUnit = st.units[pendingSpellFirstUnitId];
        const emptyKeys = new Set<string>();
        if (firstUnit) {
          for (const tile of Object.values(st.tiles)) {
            if (canPlaceFootprintAt(st, tile, firstUnit.footprint, firstUnit.id, Boolean(firstUnit.abilities.flying))) {
              emptyKeys.add(hexKey(tile));
            }
          }
        }
        return {
          ...baseEmpty,
          targetingMode: 'spell_empty_hex',
          spellRange: 99,
          spellIgnoreLos: true,
          validEmptyHexKeys: emptyKeys,
          trajectoryPreview: spellTraj,
        };
      }
      if (spell.targetType === 'corpse_unit') {
        const validIds = new Set<string>();
        if (!st.battleSpellFlags?.necromancyWardActive) {
          for (const u of Object.values(st.units)) {
            if (effRange > 0 && getUnitMinDistance(act, u) > effRange) continue;
            if (validateCorpseSpellTarget(spell, act, u, st, TOUHOU_CATALOG).ok) {
              validIds.add(u.id);
            }
          }
        }
        return {
          ...baseEmpty,
          targetingMode: 'spell_unit',
          spellRange: effRange,
          spellIgnoreLos: true,
          validSpellUnitIds: validIds,
          trajectoryPreview: spellTraj,
        };
      }

      const validIds = new Set<string>();
      for (const u of Object.values(st.units)) {
        if (u.status !== 'alive') continue;
        if (spell.targetType === 'unit_to_hex') {
          if (
            u.side === act.side &&
            !u.abilities.magicImmune &&
            !u.statusEffects?.sanctuary &&
            (effRange <= 0 || getUnitMinDistance(act, u) <= effRange)
          ) {
            validIds.add(u.id);
          }
          continue;
        }
        if (spell.targetType === 'ally_to_ally') {
          if (blocksLinkedBuff(spell.specialEffect, u, !pendingSpellFirstUnitId)) continue;
          if (u.side !== act.side || u.abilities.magicImmune || u.statusEffects?.sanctuary) continue;
          if (effRange > 0 && getUnitMinDistance(act, u) > effRange) continue;
          if (!pendingSpellFirstUnitId && spell.specialEffect === 'sacrifice' && u.kind === 'hero') continue;
          if (spell.specialEffect === 'bell_bond' && isImmuneToLivingHeal(u)) continue;
          if (pendingSpellFirstUnitId && u.id === pendingSpellFirstUnitId) continue;
          validIds.add(u.id);
          continue;
        }
        if (!validateSpellUnitTarget(spell, act, u, st, TOUHOU_CATALOG, false).ok) continue;
        const origin = getDirectSpellOrigin(st, act, spell, u);
        const range = origin === act ? effRange : getEffectiveSpellRange(st, origin, spell);
        if (
          (range <= 0 || getUnitMinDistance(origin, u) <= range) &&
          (spell.ignoreLos || checkSpellLineOfSight(st, origin, getUnitOccupiedHexes(u), u).canCast)
        ) {
          validIds.add(u.id);
        }
      }
      const blastTarget = spell.specialEffect === 'spirit_detonation' && hoveredUnitId && validIds.has(hoveredUnitId)
        ? st.units[hoveredUnitId] : undefined;
      const mirror = getRiftMirrorOrigin(st, act, spell);
      return {
        ...baseEmpty,
        targetingMode: 'spell_unit',
        spellRange: effRange,
        directionalCells: blastTarget ? getHexRange(blastTarget.pos, spell.aoeRadius ?? 2).filter(h => st.tiles[hexKey(h)]) : undefined,
        mirrorRange: mirror && { origin: mirror, range: getEffectiveSpellRange(st, mirror, spell) },
        spellIgnoreLos: Boolean(spell.ignoreLos || spell.targetType === 'unit_to_hex' || spell.targetType === 'ally_to_ally'),
        validSpellUnitIds: validIds,
        trajectoryPreview: spellTraj,
      };
    }
  }

  // 常规模式下掷山大力鬼自动悬停敌军或敌人附近空地（含超射程）时，同步绘制 2 环轰击范围与飞行弹道
  if (hoverAreaRangedPreview && act.abilities.areaRanged) {
    return {
      ...baseEmpty,
      reachableHexKeys: activeReachableHexKeys,
      attackableUnitIds: activeAttackableUnitIds,
      aoeRadius: AREA_RANGED_RADIUS,
      trajectoryPreview: hoverAreaRangedPreview.trajectory ?? null,
      areaRangedPreview: {
        centerHex: hoverAreaRangedPreview.targetHex,
        radius: AREA_RANGED_RADIUS,
        valid: hoverAreaRangedPreview.valid,
      },
    };
  }

  const hoverCtx = hoverAttackContext;
  const isActAttacking = Boolean(hoverCtx && hoverCtx.isCurrentTurnAttacker && hoverCtx.preview.valid);

  // 远程射击畅通/半遮挡时绘制命中弹道；远程受阻且近战不可达时，依然强制绘制红色拦截轨迹以说明原因！
  let rangedTrajectory: ProjectileTrajectoryPreview | null = null;
  if (hoverCtx && hoverCtx.isCurrentTurnAttacker) {
    if (hoverCtx.preview.valid && hoverCtx.preview.isRanged) {
      rangedTrajectory = hoverCtx.preview.trajectory ?? null;
    } else if (!hoverCtx.preview.valid && hoverCtx.preview.trajectory) {
      rangedTrajectory = hoverCtx.preview.trajectory;
    }
  }

  let movePathPreview: HexCoord[] | null = null;
  if (!hoverCtx && hoveredHex && activeReachableMap && activeReachableMap.costs.has(hexKey(hoveredHex))) {
    movePathPreview = reconstructHexPath(activeReachableMap, hoveredHex);
  }

  return {
    ...baseEmpty,
    reachableHexKeys: activeReachableHexKeys,
    attackableUnitIds: activeAttackableUnitIds,
    attackPreview: isActAttacking ? hoverCtx!.preview : null,
    blockedAttackTargetId: hoverCtx?.isCurrentTurnAttacker && hoverCtx.preview.blockedLabel ? hoverCtx.defender.id : undefined,
    trajectoryPreview: rangedTrajectory,
    movePathPreview,
    meleeCandidateHexes: isActAttacking ? hoverCtx!.candidateApproachHexes : [],
    meleeApproachHex: isActAttacking ? hoverCtx!.chosenApproachHex : null,
    meleeTargetHex: isActAttacking && hoverCtx!.chosenApproachHex ? hoverCtx!.defender.pos : null,
  };
}
