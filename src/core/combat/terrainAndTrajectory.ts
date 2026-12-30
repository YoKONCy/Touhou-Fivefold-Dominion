/**
 * 地形战术情报、视线阻挡诊断、远程衰减评估、弹道预览与前卫替伤远程反击判定子模块
 */

import {
  evaluateLineOfSight,
  findClosestHexPair,
  hexDistance,
  hexEquals,
  hexKey,
  hexLine,
  minHexSetDistance,
  type HexCoord,
  type HexTile,
  type LandFeature,
  type LineOfSightResult,
} from '../hex';
import { computeUnitStats } from '../modifiers';
import { cannonAimHexes, inCannonBlindZone } from '../spells/sanctuary';
import { CLOSE_DEFENSE_RANGE } from '../spells/orderTech';
import { getAttackStatusRestriction, getRangedSealLabel, isRangedSealed } from './actionRestrictions';
import { getEffectiveSpellRange } from '../spells/helpers';
import type {
  BattleState,
  BattleUnit,
  ProjectileTrajectoryPreview,
  RangedPenaltyTier,
  SideId,
  SpellDef,
  TrajectoryBlockerDetail,
} from '../types';
import {
  buildTileMap,
  findUnitAtHex,
  findVisibleUnitAtHex,
  getOccupiedHexKeys,
  getUnitMinDistance,
  getUnitOccupiedHexes,
  isEngagedInMelee,
} from './spatial';
import type { CombatContentCatalog } from './types';
import { unitVisibleTo } from '../spells/stealth';

/** 筛出既在迎炮面、又有合法弹道的落点。 */
export function legalCannonAimHexes(state: BattleState, cannon: BattleUnit, enemy: BattleUnit | undefined, catalog: CombatContentCatalog) {
  if (!enemy || getAttackStatusRestriction(state, cannon, enemy, catalog)) return [];
  return cannonAimHexes(state, cannon, enemy).filter(cell => checkAreaRangedCapability(state, cannon, cell, catalog).canRanged);
}

const featureNames: Record<LandFeature, string> = {
  oreWagon: '矿车', stoneFence: '院墙', rockFace: '岩壁', rack: '稻架', wood: '林丛',
  ridge: '高地', river: '深水', road: '道路', rail: '矿轨', bridge: '木桥', rope: '索桥',
  ford: '浅滩', field: '稻田', street: '街巷', meadow: '草地',
};

/** 获取地形格的战术中文名称与规则说明（供阻挡诊断与右侧地形情报卡统一复用） */
export function getTerrainTacticalInfo(tile: HexTile): {
  name: string;
  shortLabel: string;
  elevationLabel: string;
  moveDesc: string;
  losDesc: string;
  summary: string;
} {
  const elevLabel =
    tile.elevation >= 3
      ? '高耸 (Lv.3)'
      : tile.elevation === 2
        ? '高地 (Lv.2)'
        : tile.elevation <= 0
          ? '低洼 (Lv.0)'
          : '平地 (Lv.1)';

  const name = tile.feature && !tile.raisedPlatform ? featureNames[tile.feature] : undefined;
  switch (tile.terrain) {
    case 'rock':
      return {
        name: name ?? '高耸玄石碑',
        shortLabel: name ?? '玄石碑',
        elevationLabel: elevLabel,
        moveDesc: '陆空皆不可落足',
        losDesc: '彻底阻挡远程与法术视线',
        summary: name ? name + '挡住射击与施法视线。' : '高耸实体石碑，完全遮断远程射击与定向施法弹道，需绕行或越过其视线阴影。',
      };
    case 'wall':
      return {
        name: '结界城墙',
        shortLabel: '城墙',
        elevationLabel: elevLabel,
        moveDesc: '陆空皆不可通行',
        losDesc: '彻底阻挡远程与法术视线',
        summary: '坚固防壁，阻断常规行军、飞行与远程/法术视线。',
      };
    case 'forest':
      return {
        name: name ?? '灵竹林',
        shortLabel: name ?? '灵竹林',
        elevationLabel: elevLabel,
        moveDesc: `移动消耗 ${tile.moveCost}（飞行无视）`,
        losDesc: '远程衰减降一档 · 不阻挡施法',
        summary: name ? name + '能掩护部队，穿过时额外消耗移动力。' : '茂密竹林掩体，陆行消耗额外移动力；穿透其间的远程射击伤害降一档，施法完全不受阻。',
      };
    case 'highland':
      return {
        name: name ?? '灵脉高台',
        shortLabel: name ?? '高台',
        elevationLabel: elevLabel,
        moveDesc: `移动消耗 ${tile.moveCost}`,
        losDesc: '承受低处远程伤害 -25% · 施法距离 +50%',
        summary: '地势高于平地，驻守其上可使来自低处的远程射击伤害降低 25%，且施法射程 +50%。',
      };
    case 'water':
      return {
        name: name ?? '灵泉水域',
        shortLabel: name ?? '水域',
        elevationLabel: elevLabel,
        moveDesc: '陆地不可通行（飞行可越过）',
        losDesc: '视野完全畅通',
        summary: name ? '地面部队无法涉过深水，飞行单位可通过。' : '清冽灵泉，阻隔陆行部队，但飞行单位可悬停飞越，且绝不阻挡远程与施法视线。',
      };
    case 'tower':
      return {
        name: '守望箭楼',
        shortLabel: '箭楼',
        elevationLabel: elevLabel,
        moveDesc: `移动消耗 ${tile.moveCost}`,
        losDesc: '制高掩护 · 低处远程伤害 -25%',
        summary: '高耸阵地，驻守其上可减免 25% 来自低处的远程射击伤害并享有开阔射界。',
      };
    case 'gate':
      return {
        name: '结界隘门',
        shortLabel: '隘门',
        elevationLabel: elevLabel,
        moveDesc: `移动消耗 ${tile.moveCost}`,
        losDesc: '视野畅通',
        summary: '咽喉通道，可正常通行与施放攻击。',
      };
    case 'shrine_tile':
      return {
        name: '神社石阶',
        shortLabel: '石阶',
        elevationLabel: elevLabel,
        moveDesc: `移动消耗 ${tile.moveCost}`,
        losDesc: '视野畅通',
        summary: '平整神社青石铺地，行军与视野均无额外阻碍。',
      };
    default:
      return {
        name: name ?? '月夜荒原',
        shortLabel: name ?? '平地',
        elevationLabel: elevLabel,
        moveDesc: `移动消耗 ${tile.moveCost}`,
        losDesc: '视野畅通',
        summary: tile.feature === 'ford' ? '地面部队可涉水通过，每格消耗 2 点移动力。' : '开阔平地，无移动惩罚，远程与法术弹道均可自由穿透。',
      };
  }
}

/** 解析视线结果中的具体阻挡体清单（精确识别高耸玄石碑、城墙、灵竹林、敌方单位、友军单位） */
export function diagnoseTrajectoryBlockers(
  state: BattleState,
  los: LineOfSightResult,
  actorSide: SideId,
  excludeUnitIds: ReadonlySet<string>,
): {
  blockers: TrajectoryBlockerDetail[];
  blockingHex: HexCoord | null;
  partialHexes: HexCoord[];
  primaryBlockReason?: string;
} {
  const blockers: TrajectoryBlockerDetail[] = [];
  const partialHexes: HexCoord[] = [];
  let blockingHex: HexCoord | null = null;

  for (const bHex of los.blockingHexes) {
    const key = hexKey(bHex);
    const tile = state.tiles[key];
    if (!tile) {
      if (!blockingHex && los.status === 'blocked') blockingHex = bHex;
      blockers.push({ hex: bHex, kind: 'out_of_bounds', label: '战场边界外' });
      continue;
    }

    const standing = findVisibleUnitAtHex(state, bHex, false, actorSide);
    if (standing && !excludeUnitIds.has(standing.id)) {
      const isAlly = standing.side === actorSide;
      if (!blockingHex && los.status === 'blocked') blockingHex = bHex;
      blockers.push({
        hex: bHex,
        kind: isAlly ? 'ally_unit' : 'enemy_unit',
        label: `${isAlly ? '友军' : '敌军'}【${standing.name}】`,
        unitId: standing.id,
      });
      continue;
    }

    const tInfo = getTerrainTacticalInfo(tile);
    if (los.status === 'blocked' && tile.losObstruction === 'full') {
      if (!blockingHex) blockingHex = bHex;
      blockers.push({
        hex: bHex,
        kind: 'tall_obstacle',
        label: `【${tInfo.name}】`,
      });
    } else {
      partialHexes.push(bHex);
      blockers.push({
        hex: bHex,
        kind: 'partial_obstacle',
        label: `【${tInfo.name}】`,
      });
    }
  }

  let primaryBlockReason: string | undefined;
  if (los.status === 'blocked') {
    const primary = blockers.find((b) => b.kind !== 'partial_obstacle') ?? blockers[0];
    if (primary) {
      primaryBlockReason =
        primary.kind === 'ally_unit'
          ? `视线被${primary.label}遮挡（非相邻友军不可越肩）`
          : `视线被${primary.label}阻挡`;
    } else {
      primaryBlockReason = '视线被障碍物完全阻挡';
    }
  } else if (los.status === 'partial' && blockers.length > 0) {
    primaryBlockReason = `穿过${blockers[0].label}半遮挡（远程伤害降一档）`;
  }

  return { blockers, blockingHex, partialHexes, primaryBlockReason };
}

/** 施法视线判定（唯一真相源：普通障碍物绝不阻挡施法，仅高耸障碍物与存活单位阻挡） */
export function checkSpellLineOfSight(
  state: BattleState,
  caster: BattleUnit,
  targetHexes: readonly HexCoord[],
  targetUnit?: BattleUnit | null,
): { canCast: boolean; los: LineOfSightResult; fromHex: HexCoord; toHex: HexCoord } {
  const casterHexes = getUnitOccupiedHexes(caster);
  const closestPair = findClosestHexPair(casterHexes, targetHexes.length > 0 ? targetHexes : [caster.pos]);
  const emptyBlocked: LineOfSightResult = {
    canShoot: false,
    status: 'blocked',
    losMultiplier: 0,
    intermediateHexes: [],
    blockingHexes: [],
  };
  if (targetHexes.length === 0) {
    return { canCast: false, los: emptyBlocked, ...closestPair };
  }

  if (targetUnit && targetUnit.id === caster.id) {
    return {
      canCast: true,
      los: { canShoot: true, status: 'clear', losMultiplier: 1, intermediateHexes: [], blockingHexes: [] },
      fromHex: caster.pos,
      toHex: caster.pos,
    };
  }

  const tiles = buildTileMap(state);
  const occupied = getOccupiedHexKeys(state, caster.id);
  for (const ally of Object.values(state.units)) {
    if (ally.side !== caster.side || !ally.statusEffects.rootedGuard || ally.status !== 'alive') continue;
    for (const h of getUnitOccupiedHexes(ally)) occupied.delete(hexKey(h));
  }
  if (targetUnit) {
    for (const h of getUnitOccupiedHexes(targetUnit)) {
      occupied.delete(hexKey(h));
    }
  } else {
    for (const th of targetHexes) {
      occupied.delete(hexKey(th));
      const standing = findUnitAtHex(state, th, false);
      if (standing) {
        for (const h of getUnitOccupiedHexes(standing)) {
          occupied.delete(hexKey(h));
        }
      }
    }
  }

  let bestBlockedLos: LineOfSightResult = emptyBlocked;
  let bestBlockedFrom: HexCoord = closestPair.fromHex;
  let bestBlockedTo: HexCoord = closestPair.toHex;
  let bestBlockedDist = Infinity;

  for (const cHex of casterHexes) {
    for (const tHex of targetHexes) {
      const los = evaluateLineOfSight(cHex, tHex, tiles, occupied);
      if (los.status !== 'blocked') {
        return { canCast: true, los, fromHex: cHex, toHex: tHex };
      }
      const d = hexDistance(cHex, tHex);
      if (d < bestBlockedDist || (d === bestBlockedDist && los.blockingHexes.length > bestBlockedLos.blockingHexes.length)) {
        bestBlockedDist = d;
        bestBlockedLos = los;
        bestBlockedFrom = cHex;
        bestBlockedTo = tHex;
      }
    }
  }
  return { canCast: false, los: bestBlockedLos, fromHex: bestBlockedFrom, toHex: bestBlockedTo };
}

/** 距离和普通障碍合并计算，远程伤害最低为四分之一。 */
function computeRangedPenalty(
  shooter: BattleUnit,
  effectiveRange: number,
  distance: number,
  losStatus: 'clear' | 'partial' | 'blocked',
): { penaltyTier: RangedPenaltyTier; rangePenalty: number } {
  let distSteps = 0;
  if (shooter.abilities.longRange) {
    distSteps = 0;
  } else if (shooter.abilities.shortRange) {
    distSteps = distance <= effectiveRange ? 0 : distance <= Math.ceil(effectiveRange * 1.5) ? 1 : 2;
  } else {
    distSteps = distance <= effectiveRange ? 0 : distance <= effectiveRange * 2 ? 1 : 2;
  }
  const obstacleSteps = losStatus === 'partial' && !shooter.abilities.noObstaclePenalty ? 1 : 0;
  const totalSteps = distSteps + obstacleSteps;
  if (totalSteps === 0) return { penaltyTier: 'full', rangePenalty: 1 };
  if (totalSteps === 1) return { penaltyTier: 'half', rangePenalty: 0.5 };
  return { penaltyTier: 'quarter', rangePenalty: 0.25 };
}

/** 判断攻击者是否能对目标发起远程射击（含射程衰减与紧邻友军越肩射击） */
export function checkRangedCapability(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  catalog: CombatContentCatalog,
): {
  canRanged: boolean;
  los: LineOfSightResult;
  distance: number;
  rangePenalty: number;
  penaltyTier: RangedPenaltyTier;
  fromHex: HexCoord;
  toHex: HexCoord;
  blockedKind?: 'no_ranged' | 'no_ammo' | 'melee_engaged' | 'los_blocked' | 'close_range' | 'blind_zone';
  engagedByUnitName?: string;
} {
  const stats = computeUnitStats(attacker, state, catalog);
  const atkHexes = getUnitOccupiedHexes(attacker);
  const defHexes = getUnitOccupiedHexes(defender);
  const distance = minHexSetDistance(atkHexes, defHexes);
  const closestPair = findClosestHexPair(atkHexes, defHexes);
  const emptyLos: LineOfSightResult = {
    canShoot: false,
    status: 'blocked',
    losMultiplier: 0,
    intermediateHexes: [],
    blockingHexes: [],
  };

  const hasAmmo = Boolean(attacker.abilities.unlimitedShots) || attacker.ammo > 0;
  const canShootWhileEngaged = Boolean(attacker.abilities.noMelee);
  if (!(attacker.abilities.ranged || attacker.abilities.closeDefenseShot) || isRangedSealed(attacker)) {
    return {
      canRanged: false,
      los: emptyLos,
      distance,
      rangePenalty: 0,
      penaltyTier: 'full',
      ...closestPair,
      blockedKind: 'no_ranged',
    };
  }
  if (!hasAmmo) {
    return {
      canRanged: false,
      los: emptyLos,
      distance,
      rangePenalty: 0,
      penaltyTier: 'full',
      ...closestPair,
      blockedKind: 'no_ammo',
    };
  }
  if (inCannonBlindZone(attacker, distance)) {
    return { canRanged: false, los: emptyLos, distance, rangePenalty: 0, penaltyTier: 'full', ...closestPair, blockedKind: 'blind_zone' };
  }
  if (attacker.abilities.closeDefenseShot) {
    const allowed = distance <= CLOSE_DEFENSE_RANGE;
    return { canRanged: allowed, distance, rangePenalty: allowed ? 1 : 0, penaltyTier: 'full', ...closestPair,
      blockedKind: allowed ? undefined : 'close_range', los: allowed ? { canShoot: true, status: 'clear', losMultiplier: 1,
        intermediateHexes: hexLine(closestPair.fromHex, closestPair.toHex).slice(1, -1), blockingHexes: [] } : emptyLos };
  }
  if (!canShootWhileEngaged && (distance <= 1 || isEngagedInMelee(state, attacker))) {
    let engagedName = distance <= 1 ? defender.name : undefined;
    if (!engagedName) {
      for (const other of Object.values(state.units)) {
        if (other.status !== 'alive' || other.side === attacker.side) continue;
        if (minHexSetDistance(atkHexes, getUnitOccupiedHexes(other)) <= 1 && unitVisibleTo(state, other, attacker.side)) {
          engagedName = other.name;
          break;
        }
      }
    }
    return {
      canRanged: false,
      los: emptyLos,
      distance,
      rangePenalty: 0,
      penaltyTier: 'full',
      ...closestPair,
      blockedKind: 'melee_engaged',
      engagedByUnitName: engagedName,
    };
  }

  const tiles = buildTileMap(state);
  const occupied = getOccupiedHexKeys(state);
  for (const h of atkHexes) occupied.delete(hexKey(h));
  for (const h of defHexes) occupied.delete(hexKey(h));
  for (const ally of Object.values(state.units)) {
    if (ally.status !== 'alive' || ally.side !== attacker.side || ally.id === attacker.id) continue;
    const allyHexes = getUnitOccupiedHexes(ally);
    if (ally.statusEffects.rootedGuard || minHexSetDistance(atkHexes, allyHexes) <= 1) {
      for (const h of allyHexes) occupied.delete(hexKey(h));
    }
  }

  let bestLos: LineOfSightResult = emptyLos;
  let bestFrom: HexCoord = closestPair.fromHex;
  let bestTo: HexCoord = closestPair.toHex;
  let bestBlockedDist = Infinity;

  for (const aHex of atkHexes) {
    for (const dHex of defHexes) {
      const los = evaluateLineOfSight(aHex, dHex, tiles, occupied);
      if (los.losMultiplier > bestLos.losMultiplier || (los.canShoot && !bestLos.canShoot)) {
        bestLos = los;
        bestFrom = aHex;
        bestTo = dHex;
      } else if (!bestLos.canShoot && !los.canShoot) {
        const d = hexDistance(aHex, dHex);
        if (d < bestBlockedDist || (d === bestBlockedDist && los.blockingHexes.length > bestLos.blockingHexes.length)) {
          bestBlockedDist = d;
          bestLos = los;
          bestFrom = aHex;
          bestTo = dHex;
        }
      }
      if (bestLos.status === 'clear') break;
    }
    if (bestLos.status === 'clear') break;
  }

  const effectiveRange = Math.max(1, stats.range);
  const { penaltyTier, rangePenalty } = computeRangedPenalty(attacker, effectiveRange, distance, bestLos.status);

  return {
    canRanged: bestLos.canShoot,
    los: bestLos,
    distance,
    rangePenalty,
    penaltyTier,
    fromHex: bestFrom,
    toHex: bestTo,
    blockedKind: bestLos.canShoot ? undefined : 'los_blocked',
  };
}

/** 判断区域飞石轰击单位（areaRanged）能否向任意指定六边形（含空地）投掷 1 环 AOE 巨岩 */
export function checkAreaRangedCapability(
  state: BattleState,
  attacker: BattleUnit,
  targetHex: HexCoord,
  catalog: CombatContentCatalog,
): {
  canRanged: boolean;
  los: LineOfSightResult;
  distance: number;
  rangePenalty: number;
  penaltyTier: RangedPenaltyTier;
  fromHex: HexCoord;
  toHex: HexCoord;
  blockedKind?: 'no_ranged' | 'no_ammo' | 'melee_engaged' | 'invalid_hex' | 'los_blocked';
  engagedByUnitName?: string;
} {
  const stats = computeUnitStats(attacker, state, catalog);
  const atkHexes = getUnitOccupiedHexes(attacker);
  const distance = minHexSetDistance(atkHexes, [targetHex]);
  const closestPair = findClosestHexPair(atkHexes, [targetHex]);
  const emptyLos: LineOfSightResult = {
    canShoot: false,
    status: 'blocked',
    losMultiplier: 0,
    intermediateHexes: [],
    blockingHexes: [],
  };

  if (!attacker.abilities.ranged || !attacker.abilities.areaRanged || isRangedSealed(attacker)) {
    return {
      canRanged: false,
      los: emptyLos,
      distance,
      rangePenalty: 0,
      penaltyTier: 'full',
      ...closestPair,
      blockedKind: 'no_ranged',
    };
  }
  const hasAmmo = Boolean(attacker.abilities.unlimitedShots) || attacker.ammo > 0;
  if (!hasAmmo) {
    return {
      canRanged: false,
      los: emptyLos,
      distance,
      rangePenalty: 0,
      penaltyTier: 'full',
      ...closestPair,
      blockedKind: 'no_ammo',
    };
  }
  if (!state.tiles[hexKey(targetHex)] || distance === 0 || inCannonBlindZone(attacker, distance)) {
    return {
      canRanged: false,
      los: emptyLos,
      distance,
      rangePenalty: 0,
      penaltyTier: 'full',
      ...closestPair,
      blockedKind: 'invalid_hex',
    };
  }
  const canShootWhileEngaged = Boolean(attacker.abilities.noMelee);
  if (!canShootWhileEngaged && (distance <= 1 || isEngagedInMelee(state, attacker))) {
    let engagedName: string | undefined;
    for (const other of Object.values(state.units)) {
      if (other.status !== 'alive' || other.side === attacker.side) continue;
      if (minHexSetDistance(atkHexes, getUnitOccupiedHexes(other)) <= 1 && unitVisibleTo(state, other, attacker.side)) {
        engagedName = other.name;
        break;
      }
    }
    return {
      canRanged: false,
      los: emptyLos,
      distance,
      rangePenalty: 0,
      penaltyTier: 'full',
      ...closestPair,
      blockedKind: 'melee_engaged',
      engagedByUnitName: engagedName,
    };
  }

  const tiles = buildTileMap(state);
  const occupied = getOccupiedHexKeys(state);
  for (const h of atkHexes) occupied.delete(hexKey(h));
  occupied.delete(hexKey(targetHex));
  const standingAtTarget = findUnitAtHex(state, targetHex, false);
  if (standingAtTarget) {
    for (const h of getUnitOccupiedHexes(standingAtTarget)) {
      occupied.delete(hexKey(h));
    }
  }
  for (const ally of Object.values(state.units)) {
    if (ally.status !== 'alive' || ally.side !== attacker.side || ally.id === attacker.id) continue;
    const allyHexes = getUnitOccupiedHexes(ally);
    if (ally.statusEffects.rootedGuard || minHexSetDistance(atkHexes, allyHexes) <= 1) {
      for (const h of allyHexes) occupied.delete(hexKey(h));
    }
  }

  let bestLos: LineOfSightResult = emptyLos;
  let bestFrom: HexCoord = closestPair.fromHex;
  const bestTo: HexCoord = targetHex;
  let bestBlockedDist = Infinity;

  for (const aHex of atkHexes) {
    const los = evaluateLineOfSight(aHex, targetHex, tiles, occupied);
    if (los.losMultiplier > bestLos.losMultiplier || (los.canShoot && !bestLos.canShoot)) {
      bestLos = los;
      bestFrom = aHex;
    } else if (!bestLos.canShoot && !los.canShoot) {
      const d = hexDistance(aHex, targetHex);
      if (d < bestBlockedDist || (d === bestBlockedDist && los.blockingHexes.length > bestLos.blockingHexes.length)) {
        bestBlockedDist = d;
        bestLos = los;
        bestFrom = aHex;
      }
    }
    if (bestLos.status === 'clear') break;
  }

  const effectiveRange = Math.max(1, stats.range);
  const { penaltyTier, rangePenalty } = computeRangedPenalty(attacker, effectiveRange, distance, bestLos.status);

  return {
    canRanged: bestLos.canShoot,
    los: bestLos,
    distance,
    rangePenalty,
    penaltyTier,
    fromHex: bestFrom,
    toHex: bestTo,
    blockedKind: bestLos.canShoot ? undefined : 'los_blocked',
  };
}

/** 构建区域飞石轰击（areaRanged）的可视化飞行路径与阻挡诊断 */
export function buildAreaRangedTrajectoryPreview(
  state: BattleState,
  attacker: BattleUnit,
  targetHex: HexCoord,
  rangedCheck: ReturnType<typeof checkAreaRangedCapability>,
): ProjectileTrajectoryPreview {
  const standing = findVisibleUnitAtHex(state, targetHex, false, attacker.side);
  const excludeIds = new Set<string>([attacker.id]);
  if (standing) excludeIds.add(standing.id);

  if (rangedCheck.blockedKind === 'no_ranged') {
    return {
      kind: 'ranged',
      fromHex: rangedCheck.fromHex,
      toHex: rangedCheck.toHex,
      blocked: true,
      reason: isRangedSealed(attacker) ? `「${getRangedSealLabel(attacker)}」封锁远程轰击` : '该单位无区域轰击能力',
      losStatus: 'blocked',
      intermediateHexes: hexLine(rangedCheck.fromHex, rangedCheck.toHex).slice(1, -1),
      blockingHex: null,
      partialHexes: [],
      blockers: [],
    };
  }
  if (rangedCheck.blockedKind === 'no_ammo') {
    return {
      kind: 'ranged',
      fromHex: rangedCheck.fromHex,
      toHex: rangedCheck.toHex,
      blocked: true,
      reason: '弹药已耗尽，无法发起远程轰击',
      losStatus: 'blocked',
      intermediateHexes: hexLine(rangedCheck.fromHex, rangedCheck.toHex).slice(1, -1),
      blockingHex: null,
      partialHexes: [],
      blockers: [],
    };
  }
  if (rangedCheck.blockedKind === 'invalid_hex') {
    return {
      kind: 'ranged',
      fromHex: rangedCheck.fromHex,
      toHex: rangedCheck.toHex,
      blocked: true,
      reason: attacker.abilities.cannonMinRange ? `落点须在战场内且距炮身至少 ${attacker.abilities.cannonMinRange + 1} 格` : '无法向自身脚下或战场外投掷巨岩',
      losStatus: 'blocked',
      intermediateHexes: [],
      blockingHex: null,
      partialHexes: [],
      blockers: [],
    };
  }
  if (rangedCheck.blockedKind === 'melee_engaged') {
    const reason = rangedCheck.engagedByUnitName
      ? `被敌军【${rangedCheck.engagedByUnitName}】贴身交战，无法远程轰击`
      : '与敌军贴身交战中，无法远程轰击';
    return {
      kind: 'ranged',
      fromHex: rangedCheck.fromHex,
      toHex: rangedCheck.toHex,
      blocked: true,
      reason,
      losStatus: 'blocked',
      intermediateHexes: hexLine(rangedCheck.fromHex, rangedCheck.toHex).slice(1, -1),
      blockingHex: null,
      partialHexes: [],
      blockers: [],
    };
  }

  const diag = diagnoseTrajectoryBlockers(state, rangedCheck.los, attacker.side, excludeIds);
  const blocked = !rangedCheck.canRanged;

  return {
    kind: 'ranged',
    fromHex: rangedCheck.fromHex,
    toHex: rangedCheck.toHex,
    blocked,
    reason: diag.primaryBlockReason,
    losStatus: rangedCheck.los.status,
    rangedPenaltyTier: rangedCheck.penaltyTier,
    intermediateHexes: rangedCheck.los.intermediateHexes,
    blockingHex: blocked ? diag.blockingHex : null,
    partialHexes: diag.partialHexes,
    blockers: diag.blockers,
  };
}

/** 构建远程攻击可视化飞行路径与阻挡原因诊断 */
export function buildRangedTrajectoryPreview(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  rangedCheck: ReturnType<typeof checkRangedCapability>,
): ProjectileTrajectoryPreview {
  const excludeIds = new Set<string>([attacker.id, defender.id]);
  if (rangedCheck.blockedKind === 'blind_zone') return { kind: 'ranged', fromHex: rangedCheck.fromHex, toHex: rangedCheck.toHex,
    blocked: true, reason: `炮身周围 ${attacker.abilities.cannonMinRange} 格内为盲区`, losStatus: 'blocked', intermediateHexes: [], partialHexes: [], blockers: [], blockingHex: null };
  if (rangedCheck.blockedKind === 'close_range') return { kind: 'ranged', fromHex: rangedCheck.fromHex, toHex: rangedCheck.toHex,
    blocked: true, reason: `近防射击最远 ${CLOSE_DEFENSE_RANGE} 格`, outOfRange: { distance: rangedCheck.distance, maxRange: CLOSE_DEFENSE_RANGE }, losStatus: 'clear', intermediateHexes: [], partialHexes: [], blockers: [], blockingHex: null };

  if (rangedCheck.blockedKind === 'no_ranged') {
    return {
      kind: 'ranged',
      fromHex: rangedCheck.fromHex,
      toHex: rangedCheck.toHex,
      blocked: true,
      reason: isRangedSealed(attacker) ? `「${getRangedSealLabel(attacker)}」封锁远程射击` : '该单位无远程射击能力',
      losStatus: 'blocked',
      intermediateHexes: hexLine(rangedCheck.fromHex, rangedCheck.toHex).slice(1, -1),
      blockingHex: null,
      partialHexes: [],
      blockers: [],
    };
  }

  if (rangedCheck.blockedKind === 'no_ammo') {
    return {
      kind: 'ranged',
      fromHex: rangedCheck.fromHex,
      toHex: rangedCheck.toHex,
      blocked: true,
      reason: '弹药已耗尽，无法发起远程射击',
      losStatus: 'blocked',
      intermediateHexes: hexLine(rangedCheck.fromHex, rangedCheck.toHex).slice(1, -1),
      blockingHex: null,
      partialHexes: [],
      blockers: [],
    };
  }

  if (rangedCheck.blockedKind === 'melee_engaged') {
    const reason = rangedCheck.engagedByUnitName
      ? `被敌军【${rangedCheck.engagedByUnitName}】贴身交战，无法远程射击`
      : '与敌军贴身交战中，无法远程射击';
    return {
      kind: 'ranged',
      fromHex: rangedCheck.fromHex,
      toHex: rangedCheck.toHex,
      blocked: true,
      reason,
      losStatus: 'blocked',
      intermediateHexes: hexLine(rangedCheck.fromHex, rangedCheck.toHex).slice(1, -1),
      blockingHex: null,
      partialHexes: [],
      blockers: [],
    };
  }

  const diag = diagnoseTrajectoryBlockers(state, rangedCheck.los, attacker.side, excludeIds);
  const blocked = !rangedCheck.canRanged;

  return {
    kind: 'ranged',
    fromHex: rangedCheck.fromHex,
    toHex: rangedCheck.toHex,
    blocked,
    reason: diag.primaryBlockReason,
    losStatus: rangedCheck.los.status,
    rangedPenaltyTier: rangedCheck.penaltyTier,
    intermediateHexes: rangedCheck.los.intermediateHexes,
    blockingHex: blocked ? diag.blockingHex : null,
    partialHexes: diag.partialHexes,
    blockers: diag.blockers,
  };
}

/** 仅允许借镜施放直接命中单体敌军的伤害术。 */
export function canUseRiftMirror(spell: SpellDef): boolean {
  if (spell.targetType !== 'enemy_unit' || !spell.damageBase) return false;
  return ['standard', 'holy_word', 'banish', 'disintegrate'].includes(spell.specialEffect ?? 'standard');
}

export function getRiftMirrorOrigin(state: BattleState, caster: BattleUnit, spell: SpellDef): BattleUnit | undefined {
  const mirror = state.battleSpellFlags.riftMirrors?.[caster.side];
  if (!mirror || mirror.expiresRound <= state.round || !canUseRiftMirror(spell)) return;
  return { ...caster, id: `rift:${caster.side}`, pos: mirror.pos, footprint: '1x1' };
}

export function canReachDirectSpellTarget(state: BattleState, origin: BattleUnit, spell: SpellDef, target: BattleUnit): boolean {
  const cells = getUnitOccupiedHexes(target);
  const range = getEffectiveSpellRange(state, origin, spell);
  return (range <= 0 || minHexSetDistance(getUnitOccupiedHexes(origin), cells) <= range) &&
    Boolean(spell.ignoreLos || checkSpellLineOfSight(state, origin, cells, target).canCast);
}

/** 镜面能直击目标时优先借镜，无法命中时保留施法者自身的弹道。 */
export function getDirectSpellOrigin(state: BattleState, caster: BattleUnit, spell: SpellDef, target: BattleUnit): BattleUnit {
  const origin = getRiftMirrorOrigin(state, caster, spell);
  return origin && canReachDirectSpellTarget(state, origin, spell, target) ? origin : caster;
}

/** 构建施法瞄准路径与阻挡、超射程诊断。 */
export function buildSpellTrajectoryPreview(
  state: BattleState,
  caster: BattleUnit,
  spell: SpellDef,
  targetHex: HexCoord,
  targetUnit: BattleUnit | null,
  effRange: number,
  overrideBlockedReason?: string,
): ProjectileTrajectoryPreview | null {
  if (targetUnit && targetUnit.id === caster.id) return null;
  if (hexEquals(caster.pos, targetHex)) return null;

  const targetHexes = targetUnit ? getUnitOccupiedHexes(targetUnit) : [targetHex];
  const casterHexes = getUnitOccupiedHexes(caster);
  const distance = minHexSetDistance(casterHexes, targetHexes);
  const losRes = checkSpellLineOfSight(state, caster, targetHexes, targetUnit);

  const isOutOfRange = effRange > 0 && distance > effRange;
  const isLosBlocked = !spell.ignoreLos && !losRes.canCast;

  const excludeIds = new Set<string>([caster.id]);
  if (targetUnit) excludeIds.add(targetUnit.id);
  const diag = diagnoseTrajectoryBlockers(state, losRes.los, caster.side, excludeIds);

  const blocked = Boolean(overrideBlockedReason) || isOutOfRange || isLosBlocked;
  let reason = overrideBlockedReason;
  if (!reason) {
    if (isOutOfRange) {
      reason = `超出施法射程（当前距离 ${distance} 格 / 上限 ${effRange} 格）`;
    } else if (isLosBlocked) {
      reason = diag.primaryBlockReason
        ? diag.primaryBlockReason.replace('视线被', '施法视线被')
        : '施法视线被高耸障碍或单位阻挡';
    }
  }

  return {
    kind: 'spell',
    fromHex: losRes.fromHex,
    toHex: losRes.toHex,
    blocked,
    reason,
    losStatus: spell.ignoreLos ? 'clear' : isLosBlocked ? 'blocked' : 'clear',
    outOfRange: isOutOfRange ? { distance, maxRange: effRange } : undefined,
    intermediateHexes: losRes.los.intermediateHexes,
    blockingHex: isLosBlocked ? diag.blockingHex : null,
    partialHexes: [],
    blockers: isLosBlocked ? diag.blockers : [],
  };
}

/** 原版 HoMM4 远程反击与「前卫替伤」统一判定器 */
export function evaluateRangedRetaliation(
  state: BattleState,
  defender: BattleUnit,
  attacker: BattleUnit,
  catalog: CombatContentCatalog,
): {
  ray?: { fromHex: HexCoord; toHex: HexCoord };
  canRetaliate: boolean;
  actualTarget: BattleUnit;
  interceptedBy: BattleUnit | null;
  los: LineOfSightResult;
  distance: number;
  rangePenalty: number;
  penaltyTier: RangedPenaltyTier;
} {
  const stats = computeUnitStats(defender, state, catalog);
  const defHexes = getUnitOccupiedHexes(defender);
  const atkHexes = getUnitOccupiedHexes(attacker);
  const directDistance = minHexSetDistance(defHexes, atkHexes);
  const emptyLos: LineOfSightResult = {
    canShoot: false,
    status: 'blocked',
    losMultiplier: 0,
    intermediateHexes: [],
    blockingHexes: [],
  };

  if (defender.abilities.closeDefenseShot) {
    const shot = checkRangedCapability(state, defender, attacker, catalog);
    return { canRetaliate: shot.canRanged && !attacker.abilities.preventReturnFire, actualTarget: attacker, interceptedBy: null,
      ray: { fromHex: shot.fromHex, toHex: shot.toHex }, los: shot.los, distance: directDistance, rangePenalty: shot.rangePenalty, penaltyTier: shot.penaltyTier };
  }
  const hasAmmo = Boolean(defender.abilities.unlimitedShots) || defender.ammo > 0;
  const canShootWhileEngaged = Boolean(defender.abilities.noMelee);
  if (attacker.abilities.preventReturnFire || !defender.abilities.ranged || isRangedSealed(defender) || !hasAmmo) {
    return {
      canRetaliate: false,
      actualTarget: attacker,
      interceptedBy: null,
      los: emptyLos,
      distance: directDistance,
      rangePenalty: 0,
      penaltyTier: 'full',
    };
  }
  if (inCannonBlindZone(defender, directDistance) || (!canShootWhileEngaged && (directDistance <= 1 || isEngagedInMelee(state, defender)))) {
    return {
      canRetaliate: false,
      actualTarget: attacker,
      interceptedBy: null,
      los: emptyLos,
      distance: directDistance,
      rangePenalty: 0,
      penaltyTier: 'full',
    };
  }

  const tiles = buildTileMap(state);
  const hardUnitBlockerKeys = new Set<string>();
  const attackerAllyHexMap = new Map<string, BattleUnit>();

  for (const u of Object.values(state.units)) {
    if (u.status !== 'alive' || u.id === defender.id || u.id === attacker.id) continue;
    const uHexes = getUnitOccupiedHexes(u);
    if (u.side === defender.side) {
      if (minHexSetDistance(defHexes, uHexes) > 1) {
        for (const h of uHexes) hardUnitBlockerKeys.add(hexKey(h));
      }
    } else if (u.side === attacker.side) {
      if (u.statusEffects?.sanctuary) {
        for (const h of uHexes) hardUnitBlockerKeys.add(hexKey(h));
      } else {
        for (const h of uHexes) attackerAllyHexMap.set(hexKey(h), u);
      }
    }
  }

  interface RetaliationRayCandidate {
    ray: { fromHex: HexCoord; toHex: HexCoord };
    interceptedBy: BattleUnit | null;
    interceptStep: number;
    los: LineOfSightResult;
  }

  let bestDirect: RetaliationRayCandidate | null = null;
  let bestIntercept: RetaliationRayCandidate | null = null;

  for (const dHex of defHexes) {
    const dElev = tiles.get(hexKey(dHex))?.elevation ?? 1;
    for (const aHex of atkHexes) {
      const aElev = tiles.get(hexKey(aHex))?.elevation ?? 1;
      const maxEndElev = Math.max(dElev, aElev);
      const path = hexLine(dHex, aHex);
      const intermediate = path.slice(1, -1);

      let blocked = false;
      let partialCount = 0;
      const blockingHexes: HexCoord[] = [];
      let hitAlly: BattleUnit | null = null;
      let hitStep = Infinity;

      for (let i = 0; i < intermediate.length; i += 1) {
        const hex = intermediate[i];
        const key = hexKey(hex);
        const tile = tiles.get(key);
        if (!tile) {
          blocked = true;
          break;
        }
        if (hardUnitBlockerKeys.has(key) && tile.elevation + 2 >= maxEndElev) {
          blocked = true;
          break;
        }
        if (tile.losObstruction === 'full' && tile.elevation >= maxEndElev) {
          blocked = true;
          break;
        }
        const ally = attackerAllyHexMap.get(key);
        if (ally && tile.elevation + 2 >= maxEndElev) {
          hitAlly = ally;
          hitStep = i + 1;
          break;
        }
        if (tile.losObstruction === 'partial' || tile.losObstruction === 'full') {
          partialCount += 1;
          blockingHexes.push(hex);
        }
      }

      if (blocked || (hitAlly && defender.abilities.cannonMinRange && inCannonBlindZone(defender, getUnitMinDistance(defender, hitAlly)))) continue;

      const los: LineOfSightResult =
        partialCount > 0
          ? {
              canShoot: true,
              status: 'partial',
              losMultiplier: 0.5,
              intermediateHexes: hitAlly ? intermediate.slice(0, hitStep - 1) : intermediate,
              blockingHexes,
            }
          : {
              canShoot: true,
              status: 'clear',
              losMultiplier: 1,
              intermediateHexes: hitAlly ? intermediate.slice(0, hitStep - 1) : intermediate,
              blockingHexes: [],
            };

      if (!hitAlly) {
        if (!bestDirect || los.losMultiplier > bestDirect.los.losMultiplier) {
          bestDirect = { ray: { fromHex: dHex, toHex: aHex }, interceptedBy: null, interceptStep: Infinity, los };
        }
      } else if (
        !bestIntercept ||
        los.losMultiplier > bestIntercept.los.losMultiplier ||
        (los.losMultiplier === bestIntercept.los.losMultiplier && hitStep < bestIntercept.interceptStep)
      ) {
        bestIntercept = { ray: { fromHex: dHex, toHex: path[hitStep] }, interceptedBy: hitAlly, interceptStep: hitStep, los };
      }
    }
  }

  const chosen = bestDirect ?? bestIntercept;
  if (!chosen) {
    return {
      canRetaliate: false,
      actualTarget: attacker,
      interceptedBy: null,
      los: emptyLos,
      distance: directDistance,
      rangePenalty: 0,
      penaltyTier: 'full',
    };
  }

  const actualTarget = chosen.interceptedBy ?? attacker;
  const actualDistance = minHexSetDistance(defHexes, getUnitOccupiedHexes(actualTarget));
  const effectiveRange = Math.max(1, stats.range);
  const { penaltyTier, rangePenalty } = computeRangedPenalty(
    defender,
    effectiveRange,
    actualDistance,
    chosen.los.status,
  );

  return {
    canRetaliate: true,
    actualTarget,
    interceptedBy: chosen.interceptedBy,
    ray: chosen.ray,
    los: chosen.los,
    distance: actualDistance,
    rangePenalty,
    penaltyTier,
  };
}
