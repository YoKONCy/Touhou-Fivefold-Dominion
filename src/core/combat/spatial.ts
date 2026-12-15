import { isAnchored } from '../spells/forestSpirits';
import { battlefieldViewer } from '../spells/orderTech';
import { unitVisibleTo } from '../spells/stealth';
/**
 * 战场六边形空间查询、多格占位、贴身交战判定与移动/近战贴脸寻位子模块
 */

import { isSpecialNonLivingUnit } from '../creatureTypes';
import {
  canStepOnTile,
  computeReachableHexes,
  findClosestHexPair,
  getFootprintHexes,
  HEX_DIRECTIONS,
  hexDistance,
  hexRay,
  hexEquals,
  hexKey,
  minHexSetDistance,
  type HexCoord,
  type HexTile,
} from '../hex';
import { computeUnitStats } from '../modifiers';
import { validateCorpseSpellTarget } from '../spells/helpers';
import { hasIgnoreTerrainPenaltyTrait } from '../traits';
import { getUnitMovementDomain, type BattleState, type BattleUnit, type DragonBreathPath, type SpellDef } from '../types';
import type { CombatContentCatalog } from './types';
import { getUnitMinDistance, getUnitOccupiedHexes } from './footprints';

export { getUnitMinDistance, getUnitOccupiedHexes, isEngagedInMelee } from './footprints';

const tileMapCache = new WeakMap<Record<string, HexTile>, { size: number; map: Map<string, HexTile> }>();

export function buildTileMap(state: BattleState): Map<string, HexTile> {
  const keys = Object.keys(state.tiles);
  const cached = tileMapCache.get(state.tiles);
  if (cached && cached.size === keys.length) {
    return cached.map;
  }
  const map = new Map<string, HexTile>();
  for (const k of keys) {
    map.set(k, state.tiles[k]);
  }
  tileMapCache.set(state.tiles, { size: keys.length, map });
  return map;
}

/** 逐格检查受击部队的前缘，供战斗结算、悬停预览和 AI 共用。 */
export function traceKnockback(state: BattleState, target: BattleUnit, from: HexCoord, contact = target.pos) {
  const distance = hexDistance(from, contact);
  const ray = hexRay(from, contact, distance + 2, () => true).slice(distance);
  const path = [target.pos];
  let destination = target.pos;
  let collision: 'wall' | 'edge' | 'unit' | undefined;
  let bystander: BattleUnit | undefined;
  if (isAnchored(target)) return { path, destination, collision, bystander };
  for (const step of ray) {
    const next = { q: target.pos.q + step.q - contact.q, r: target.pos.r + step.r - contact.r };
    const currentCells = new Set(getFootprintHexes(destination, target.footprint).map(hexKey));
    const front = getFootprintHexes(next, target.footprint).filter(cell => !currentCells.has(hexKey(cell)));
    const tiles = front.map(cell => state.tiles[hexKey(cell)]);
    if (tiles.some(tile => !tile)) {
      collision = 'edge';
      break;
    }
    if (tiles.some(tile => tile.terrain === 'wall' || tile.terrain === 'rock' ||
        (tile.elevation >= 3 && (tile.blocksGround || tile.losObstruction === 'full')))) {
      collision = 'wall';
      break;
    }
    for (const cell of front) {
      const occupant = findUnitAtHex(state, cell);
      if (occupant && occupant.id !== target.id) {
        bystander = occupant;
        break;
      }
    }
    if (bystander) {
      collision = 'unit';
      break;
    }
    if (tiles.some(tile => !canStepOnTile(tile, getUnitMovementDomain(target), false))) break;
    destination = next;
    path.push(next);
  }
  return { path, destination, collision, bystander };
}

/** 从双方最近的占地格确定死灵恐惧的击退方向。 */
export function getFearKnockbackPath(state: BattleState, dragon: BattleUnit, victim: BattleUnit): HexCoord[] {
  const { fromHex, toHex } = findClosestHexPair(getUnitOccupiedHexes(dragon), getUnitOccupiedHexes(victim));
  return traceKnockback(state, victim, fromHex, toHex).path;
}

/** 魔龙可能同时以多格贴住目标。只选一条直线，优先贯穿可见敌军，同等条件下优先穿过双方占地较深的路线。 */
export function getDragonBreathPath(
  state: BattleState,
  attacker: BattleUnit,
  attackerHexes: readonly HexCoord[],
  targetHexes: readonly HexCoord[],
): DragonBreathPath | undefined {
  let best: DragonBreathPath | undefined;
  let bestHitsEnemy = false;
  let bestDepth = 0;
  for (const from of attackerHexes) {
    for (const contact of targetHexes) {
      if (hexDistance(from, contact) !== 1) continue;
      const dq = contact.q - from.q;
      const dr = contact.r - from.r;
      const advance = (h: HexCoord) => ({ q: h.q + dq, r: h.r + dr });
      let next = advance(contact);
      // 反向再穿过一格龙身的射线，比仅擦过边角的射线更贴近进攻方向。
      let depth = attackerHexes.some(h => h.q === from.q - dq && h.r === from.r - dr) ? 2 : 1;
      while (targetHexes.some(h => hexEquals(h, next))) {
        next = advance(next);
        depth++;
      }
      const behind = state.tiles[hexKey(next)] ? next : undefined;
      const victim = behind && findVisibleUnitAtHex(state, behind, false, attacker.side);
      const hitsEnemy = !!victim && victim.side !== attacker.side;
      if ((hitsEnemy && !bestHitsEnemy) || (hitsEnemy === bestHitsEnemy && depth > bestDepth)) {
        best = { contact, behind };
        bestHitsEnemy = hitsEnemy;
        bestDepth = depth;
      }
    }
  }
  return best;
}

/** 从双方最近的接触格向前扫出扁弧，近排 3 格、外沿 5 格。 */
export function getThreeWingArcHexes(
  tiles: BattleState['tiles'],
  attackerHexes: readonly HexCoord[],
  targetHexes: readonly HexCoord[],
): HexCoord[] {
  const { fromHex, toHex } = findClosestHexPair(attackerHexes, targetHexes);
  const facing = HEX_DIRECTIONS.findIndex(d => fromHex.q + d.q === toHex.q && fromHex.r + d.r === toHex.r);
  if (facing < 0) return [];

  const forward = HEX_DIRECTIONS[facing];
  const left = HEX_DIRECTIONS[(facing + 1) % 6];
  const right = HEX_DIRECTIONS[(facing + 5) % 6];
  const step = (hex: HexCoord, dir: HexCoord) => ({ q: hex.q + dir.q, r: hex.r + dir.r });
  const leftWing = step(fromHex, left);
  const rightWing = step(fromHex, right);
  return [
    leftWing, toHex, rightWing,
    step(leftWing, left), step(toHex, left), step(toHex, forward), step(toHex, right), step(rightWing, right),
  ].filter(h => tiles[hexKey(h)] && !attackerHexes.some(a => hexEquals(a, h)));
}

/** 按单位筛选顺劈副目标，多格敌军只计一次。 */
export function getMeleeCleaveTargets(
  state: BattleState,
  attacker: BattleUnit,
  attackerHexes: readonly HexCoord[],
  primaryTarget: BattleUnit,
): BattleUnit[] {
  if (!attacker.abilities.multipleAttack && !attacker.abilities.threeHeadedAttack) return [];
  const arc = attacker.abilities.multipleAttack
    ? null
    : new Set(getThreeWingArcHexes(state.tiles, attackerHexes, getUnitOccupiedHexes(primaryTarget)).map(hexKey));
  return Object.values(state.units).filter(unit => {
    if (unit.status !== 'alive' || unit.side === attacker.side || unit.id === primaryTarget.id) return false;
    const occupied = getUnitOccupiedHexes(unit);
    return arc ? occupied.some(h => arc.has(hexKey(h))) : minHexSetDistance(attackerHexes, occupied) <= 1;
  });
}

/** 根据指定六边形格反查站在该格上的单位（优先返回存活单位，仅在允许时返回倒地英雄） */
export function findUnitAtHex(
  state: BattleState,
  hex: HexCoord,
  includeKnockedOut = false,
): BattleUnit | null {
  let knockedOutFallback: BattleUnit | null = null;
  for (const unit of Object.values(state.units)) {
    if (unit.status === 'dead') continue;
    const occupied = getUnitOccupiedHexes(unit);
    if (!occupied.some((h) => hexEquals(h, hex))) continue;
    if (unit.status === 'alive') {
      return unit;
    }
    if (includeKnockedOut && !knockedOutFallback) {
      knockedOutFallback = unit;
    }
  }
  return knockedOutFallback;
}

/** 交互使用观察方所见的单位，实际伤害、占地和碰撞仍使用完整战场。 */
export function findVisibleUnitAtHex(state: BattleState, hex: HexCoord, includeKnockedOut = false, viewer = battlefieldViewer(state)) {
  const unit = findUnitAtHex(state, hex, includeKnockedOut);
  return unit && unitVisibleTo(state, unit, viewer) ? unit : null;
}

/** 反查站在目标六边形上可用于招魂/操纵死尸的兵种单位（优先返回对当前法术合法的残骸，可选回退无效残骸供 UI 精准提示原因） */
export function findCorpseTargetAtHex(
  state: BattleState,
  hex: HexCoord,
  catalog?: CombatContentCatalog,
  opts?: {
    spell?: SpellDef;
    caster?: BattleUnit;
    includeInvalidFallback?: boolean;
  },
): BattleUnit | null {
  let validAlive: BattleUnit | null = null;
  let validDead: BattleUnit | null = null;
  let invalidFallback: BattleUnit | null = null;

  for (const unit of Object.values(state.units)) {
    if (unit.kind !== 'creature') continue;
    if (opts?.caster && !unitVisibleTo(state, unit, opts.caster.side)) continue;
    const occupied = getUnitOccupiedHexes(unit);
    if (!occupied.some((h) => hexEquals(h, hex))) continue;

    const lostModels = unit.status === 'dead' ? unit.maxCount : Math.max(0, unit.maxCount - unit.count);

    // 传入施法者与法术定义时，统一按 validateCorpseSpellTarget 校验（区分纯招魂与友方反魂起尸）
    if (opts?.spell && opts?.caster && catalog) {
      if (validateCorpseSpellTarget(opts.spell, opts.caster, unit, state, catalog).ok) {
        if (unit.status === 'alive' && unit.count < unit.maxCount) {
          validAlive ??= unit;
        } else if (unit.status === 'dead') {
          validDead ??= unit;
        }
      } else if (
        opts.includeInvalidFallback &&
        !invalidFallback &&
        (lostModels > 0 || Boolean(unit.statusEffects?.disintegrated))
      ) {
        invalidFallback = unit;
      }
      continue;
    }

    // 缺省模式仅匹配可供纯招魂提取的活体残骸（严禁机械、亡灵、元素、幻象）
    if (unit.statusEffects?.disintegrated) continue;
    if (isSpecialNonLivingUnit(unit)) continue;
    if (lostModels <= 0) continue;
    const maxHp = catalog
      ? Math.max(1, computeUnitStats(unit, state, catalog).maxHp)
      : Math.max(1, unit.baseStats.maxHp);
    const remainingCorpseHp = lostModels * maxHp - (unit.statusEffects?.consumedCorpseHp ?? 0);
    if (remainingCorpseHp <= 0) continue;
    if (unit.status === 'alive' && unit.count < unit.maxCount) {
      return unit;
    }
    if (unit.status === 'dead' && !validDead) {
      validDead = unit;
    }
  }

  return validAlive ?? validDead ?? (opts?.includeInvalidFallback ? invalidFallback : null);
}

export function getOccupiedHexKeys(state: BattleState, excludeUnitId?: string): Set<string> {
  const set = new Set<string>();
  for (const unit of Object.values(state.units)) {
    if (unit.status !== 'alive') continue;
    if (unit.id === excludeUnitId) continue;
    for (const h of getUnitOccupiedHexes(unit)) {
      set.add(hexKey(h));
    }
  }
  return set;
}

/** 计算单位在当前状态下的全部可移动六边形（严格校验多格碰撞体积与天狗风缚定身） */
export function getUnitReachableMap(
  state: BattleState,
  unit: BattleUnit,
  catalog: CombatContentCatalog,
) {
  // 大天狗「天狗风缚」（螳螂定身）：持续期间无法移动（若施缚者已阵亡或不再相邻则即时解缚）
  if (unit.statusEffects.spiderWeb || unit.statusEffects.rockBind) {
    return { costs: new Map([[hexKey(unit.pos), 0]]), cameFrom: new Map<string, HexCoord | null>([[hexKey(unit.pos), null]]) };
  }
  if ((unit.statusEffects?.boundRounds ?? 0) > 0) {
    const binderId = unit.statusEffects.boundByUnitId;
    let stillBound = true;
    if (binderId) {
      const binder = state.units[binderId];
      if (!binder || binder.status !== 'alive' || getUnitMinDistance(unit, binder) > 1) {
        unit.statusEffects.boundRounds = 0;
        unit.statusEffects.boundByUnitId = undefined;
        unit.modifiers = unit.modifiers.filter((m) => m.spellId !== 'ability:binding');
        stillBound = false;
      }
    }
    if (stillBound) {
      return {
        costs: new Map<string, number>([[hexKey(unit.pos), 0]]),
        cameFrom: new Map<string, HexCoord | null>([[hexKey(unit.pos), null]]),
      };
    }
  }

  const stats = computeUnitStats(unit, state, catalog);
  const tiles = buildTileMap(state);
  const occupied = getOccupiedHexKeys(state, unit.id);
  const domain = getUnitMovementDomain(unit);
  const allyPathfindingWalk = Object.values(state.units).some(
    (u) => u.side === unit.side && u.status === 'alive' && u.kind === 'hero' && (u.subSkills?.pathfinding ?? 0) >= 4,
  );
  const ignoreTerrain =
    hasIgnoreTerrainPenaltyTrait(unit) || Boolean(unit.statusEffects?.terrainWalk) || allyPathfindingWalk;

  // H4 自然法术「流沙陷阱 (Quicksand)」：非飞行且无地形通行的陆地单位踩入流沙格立即耗尽剩余移动力停步
  const qsKeys = state.battleSpellFlags?.quicksandHexKeys ?? [];
  const quicksand = qsKeys.length && domain === 'ground' && !ignoreTerrain ? new Set(qsKeys) : undefined;

  return computeReachableHexes(
    unit.pos,
    stats.speed,
    tiles,
    occupied,
    domain,
    ignoreTerrain,
    unit.footprint,
    quicksand,
  );
}

/** 按本次交锋的目标判断长手，越界印记对所有敌方摆渡人生效。 */
export function getMeleeReachAgainst(attacker: BattleUnit, defender: BattleUnit): number {
  const boundaryReach = attacker.abilities.boundaryReach && attacker.side !== defender.side && defender.statusEffects.boundaryMark;
  return attacker.abilities.longWeapon || boundaryReach ? 2 : 1;
}

/** 获取攻击者近战攻击目标时的全部合法可达落脚锚点（原生支持 1x1~2x2 多格体积与 H4 长武器隔格攻击） */
export function getValidMeleeApproachAnchors(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  catalog: CombatContentCatalog,
): HexCoord[] {
  const reachable = getUnitReachableMap(state, attacker, catalog);
  const defHexes = getUnitOccupiedHexes(defender);
  const maxReach = getMeleeReachAgainst(attacker, defender);
  const result: HexCoord[] = [];

  for (const key of reachable.costs.keys()) {
    const tile = state.tiles[key];
    if (!tile) continue;
    const anchor: HexCoord = { q: tile.q, r: tile.r };
    const candidateHexes = getFootprintHexes(anchor, attacker.footprint);
    const dist = minHexSetDistance(candidateHexes, defHexes);
    if (dist >= 1 && dist <= maxReach) {
      result.push(anchor);
    }
  }
  return result;
}

/** 寻找攻击者近战攻击目标时战术最优的可落脚锚格（长武器单位优先停在隔 1 格免反击位） */
export function findBestMeleeApproachHex(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  catalog: CombatContentCatalog,
  preferredHex?: HexCoord,
): HexCoord | null {
  const candidates = getValidMeleeApproachAnchors(state, attacker, defender, catalog);
  if (candidates.length === 0) return null;

  if (preferredHex) {
    const matched = candidates.find((c) => hexEquals(c, preferredHex));
    if (matched) return matched;
  }

  // 若攻击者已在合法近战位且未指定改换方位，优先原地直接出手
  const stayHere = candidates.find((c) => hexEquals(c, attacker.pos));
  if (stayHere && (!preferredHex || hexEquals(preferredHex, attacker.pos))) {
    return stayHere;
  }

  const reachable = getUnitReachableMap(state, attacker, catalog);
  const defHexes = getUnitOccupiedHexes(defender);
  const preferSafePoke = getMeleeReachAgainst(attacker, defender) > getMeleeReachAgainst(defender, attacker);

  let best: HexCoord | null = null;
  let bestScore = Infinity;
  for (const cand of candidates) {
    const k = hexKey(cand);
    const cost = reachable.costs.get(k) ?? 99;
    const candHexes = getFootprintHexes(cand, attacker.footprint);
    const elev = Math.max(...candHexes.map((h) => state.tiles[hexKey(h)]?.elevation ?? 1));
    const distToDef = minHexSetDistance(candHexes, defHexes);
    const safePokeBonus = preferSafePoke && distToDef === 2 ? 45 : 0;
    const score = cost * 10 - elev * 4 - safePokeBonus;
    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}
