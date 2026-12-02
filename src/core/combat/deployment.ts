/**
 * 联机战前战术布阵核心规则模块（纯确定性校验，零渲染/数据层耦合）
 *
 * 职责：
 * - 定义左右阵营在斜向战场上的屏幕对称布阵区边界（自动剔除岩石/水域等地面阻挡格）；
 * - 提供单单位多格落位校验（1×1 / 1×2 / 2×1 / 2×2）与双友军原子互换校验；
 * - 提供布阵快照提取、英雄配点快照提取与提交数据完整性防篡改校验。
 */

import {
  axialToOffset,
  getFootprintHexes,
  hexKey,
  hexToPixel,
  type FootprintSize,
  type HexCoord,
  type HexProjectionConfig,
  type HexTile,
} from '../hex';
import type { BattleState, BattleUnit, SideId } from '../types';
import { getUnitOccupiedHexes } from './footprints';
import type { ArmyPlacementSlot, CombatContentCatalog, HeroBuildOverride } from './types';

/**
 * 左右阵营在斜向战场（中心 x = 440）上的严格屏幕对称布阵区边界：
 * - 阵营A（left）：屏幕 x ∈ [90, 345]
 * - 阵营B（right）：屏幕 x ∈ [535, 790]
 * 中央保留约 190px（约 13~14 格）交战缓冲区，且 100% 覆盖全部 6 阵营 × A/B/C 预设阵型。
 */
export const DEPLOYMENT_SCREEN_X_BOUNDS: Readonly<Record<SideId, { minX: number; maxX: number }>> = {
  left: { minX: 90, maxX: 345 },
  right: { minX: 535, maxX: 790 },
};

/** 单个编队槽位的战前自定义布阵坐标（轴坐标 q/r） */
export interface DeploymentSlotPlacement {
  slotIndex: number;
  q: number;
  r: number;
}

/** 单个落位校验结果 */
export interface DeploymentPlacementCheck {
  ok: boolean;
  cells: HexCoord[];
  reason?: string;
}

/** 两个己方单位互换站位的校验结果 */
export interface DeploymentSwapCheck {
  ok: boolean;
  cellsA: HexCoord[];
  cellsB: HexCoord[];
  reason?: string;
}

/** 判断单个地格是否位于指定阵营的合法布阵区内（必须非地面阻挡格且位于对应半场宽度内） */
export function isTileInDeploymentZone(
  tile: HexTile,
  side: SideId,
  projection: HexProjectionConfig,
): boolean {
  if (tile.blocksGround) return false;
  const px = hexToPixel({ q: tile.q, r: tile.r }, projection, 1);
  const bounds = DEPLOYMENT_SCREEN_X_BOUNDS[side];
  return px.x >= bounds.minX && px.x <= bounds.maxX;
}

/** 计算指定阵营在当前地图上全部合法布阵格的 hexKey 集合 */
export function getDeploymentZoneHexKeys(
  tiles: Record<string, HexTile>,
  side: SideId,
  projection: HexProjectionConfig,
): Set<string> {
  const keys = new Set<string>();
  for (const [key, tile] of Object.entries(tiles)) {
    if (isTileInDeploymentZone(tile, side, projection)) {
      keys.add(key);
    }
  }
  return keys;
}

/** 校验指定体积单位的锚点是否可合法部署在当前棋盘（支持忽略自身或互换对象） */
export function canDeployFootprintAt(
  state: BattleState,
  anchor: HexCoord,
  footprint: FootprintSize,
  deploymentZoneKeys: ReadonlySet<string>,
  ignoreUnitIds?: ReadonlySet<string>,
): DeploymentPlacementCheck {
  const cells = getFootprintHexes(anchor, footprint);
  for (const cell of cells) {
    const key = hexKey(cell);
    if (!state.tiles[key] || !deploymentZoneKeys.has(key)) {
      return {
        ok: false,
        cells,
        reason: '目标位置超出己方布阵区或包含障碍地形',
      };
    }
  }

  const targetKeySet = new Set(cells.map(hexKey));
  for (const unit of Object.values(state.units)) {
    if (unit.status !== 'alive') continue;
    if (ignoreUnitIds?.has(unit.id)) continue;
    for (const occ of getUnitOccupiedHexes(unit)) {
      if (targetKeySet.has(hexKey(occ))) {
        return {
          ok: false,
          cells,
          reason: `目标格已被友军「${unit.name}」占据`,
        };
      }
    }
  }

  return { ok: true, cells };
}

/** 校验两个同阵营部队能否直接原子互换锚点位置（自动适配 1×1 与 2×2 等不同体型） */
export function canSwapDeployedUnits(
  state: BattleState,
  unitA: BattleUnit,
  unitB: BattleUnit,
  deploymentZoneKeys: ReadonlySet<string>,
): DeploymentSwapCheck {
  if (unitA.id === unitB.id || unitA.side !== unitB.side) {
    return {
      ok: false,
      cellsA: getUnitOccupiedHexes(unitA),
      cellsB: getUnitOccupiedHexes(unitB),
      reason: '仅支持同一阵营的两支部队互换站位',
    };
  }

  const ignore = new Set<string>([unitA.id, unitB.id]);
  const checkA = canDeployFootprintAt(state, unitB.pos, unitA.footprint, deploymentZoneKeys, ignore);
  const checkB = canDeployFootprintAt(state, unitA.pos, unitB.footprint, deploymentZoneKeys, ignore);

  if (!checkA.ok) {
    return {
      ok: false,
      cellsA: checkA.cells,
      cellsB: checkB.cells,
      reason: `「${unitA.name}」互换至目标处空间不足或越界`,
    };
  }
  if (!checkB.ok) {
    return {
      ok: false,
      cellsA: checkA.cells,
      cellsB: checkB.cells,
      reason: `「${unitB.name}」互换至原位空间不足或越界`,
    };
  }

  // 检查双方互换后自身的多格占地是否互相重叠（如紧邻的 2×2 与 1×1 交换）
  const keysA = new Set(checkA.cells.map(hexKey));
  for (const cell of checkB.cells) {
    if (keysA.has(hexKey(cell))) {
      return {
        ok: false,
        cellsA: checkA.cells,
        cellsB: checkB.cells,
        reason: '两支部队体型紧邻，直接互换会发生占位重叠',
      };
    }
  }

  return {
    ok: true,
    cellsA: checkA.cells,
    cellsB: checkB.cells,
  };
}

/** 查询某个编队槽位对应的多格占地体积 */
function resolveSlotFootprint(slot: ArmyPlacementSlot, catalog: CombatContentCatalog): FootprintSize {
  if (slot.kind === 'hero') {
    return catalog.heroes[slot.defId]?.footprint ?? '1x1';
  }
  const resolvedId = catalog.creatureIdAliases?.[slot.defId] ?? slot.defId;
  return catalog.creatures[resolvedId]?.footprint ?? '1x1';
}

/**
 * 校验并应用玩家提交的战前布阵坐标列表，生成可直接传给 `createBattleState` 的槽位数组。
 * 若未传入自定义布阵，则原样返回默认预设槽位。
 */
export function validateAndApplyDeploymentSlots(params: {
  tiles: Record<string, HexTile>;
  defaultSlots: readonly ArmyPlacementSlot[];
  placements?: readonly DeploymentSlotPlacement[];
  side: SideId;
  catalog: CombatContentCatalog;
  projection: HexProjectionConfig;
}): { ok: boolean; slots: ArmyPlacementSlot[]; reason?: string } {
  const { tiles, defaultSlots, placements, side, catalog, projection } = params;
  const fallbackSlots = defaultSlots.map((slot) => ({ ...slot }));

  if (!placements || placements.length === 0) {
    return { ok: true, slots: fallbackSlots };
  }

  if (placements.length !== defaultSlots.length) {
    return {
      ok: false,
      slots: fallbackSlots,
      reason: `布阵部队数量异常（期望 ${defaultSlots.length} 支，收到 ${placements.length} 支）`,
    };
  }

  const zoneKeys = getDeploymentZoneHexKeys(tiles, side, projection);
  const seenIndices = new Set<number>();
  const occupiedKeys = new Set<string>();
  const nextSlots = defaultSlots.map((slot) => ({ ...slot }));

  for (const entry of placements) {
    const idx = entry.slotIndex;
    if (!Number.isInteger(idx) || idx < 0 || idx >= defaultSlots.length) {
      return { ok: false, slots: fallbackSlots, reason: `非法的编队槽位序号：${idx}` };
    }
    if (seenIndices.has(idx)) {
      return { ok: false, slots: fallbackSlots, reason: `编队槽位 #${idx} 重复提交` };
    }
    if (!Number.isInteger(entry.q) || !Number.isInteger(entry.r)) {
      return { ok: false, slots: fallbackSlots, reason: `编队槽位 #${idx} 坐标不是有效整数` };
    }
    seenIndices.add(idx);

    const slot = defaultSlots[idx];
    const footprint = resolveSlotFootprint(slot, catalog);
    const cells = getFootprintHexes({ q: entry.q, r: entry.r }, footprint);

    for (const cell of cells) {
      const key = hexKey(cell);
      if (!tiles[key] || !zoneKeys.has(key)) {
        return {
          ok: false,
          slots: fallbackSlots,
          reason: `编队槽位 #${idx}（${slot.defId}）超出己方布阵区或落入障碍格`,
        };
      }
      if (occupiedKeys.has(key)) {
        return {
          ok: false,
          slots: fallbackSlots,
          reason: `编队槽位 #${idx}（${slot.defId}）与其他友军站位重叠`,
        };
      }
      occupiedKeys.add(key);
    }

    const offset = axialToOffset({ q: entry.q, r: entry.r });
    nextSlots[idx] = {
      ...slot,
      col: offset.col,
      row: offset.row,
    };
  }

  return { ok: true, slots: nextSlots };
}

/** 从布阵预览状态中按槽位索引顺序提取指定阵营的全部布阵坐标 */
export function extractDeploymentPlacementsFromState(
  state: BattleState,
  side: SideId,
): DeploymentSlotPlacement[] {
  const prefix = `${side}_`;
  const results: DeploymentSlotPlacement[] = [];
  for (const unit of Object.values(state.units)) {
    if (unit.side !== side || unit.status !== 'alive') continue;
    if (!unit.id.startsWith(prefix)) continue;
    const rest = unit.id.slice(prefix.length);
    const sepIdx = rest.indexOf('_');
    const slotIndex = Number.parseInt(sepIdx >= 0 ? rest.slice(0, sepIdx) : rest, 10);
    if (!Number.isInteger(slotIndex)) continue;
    results.push({
      slotIndex,
      q: unit.pos.q,
      r: unit.pos.r,
    });
  }
  results.sort((a, b) => a.slotIndex - b.slotIndex);
  return results;
}

/** 从当前战局中提取指定阵营英雄的技能树与进阶职业快照 */
export function extractHeroBuildFromState(
  state: BattleState,
  side: SideId,
): HeroBuildOverride | undefined {
  const hero = Object.values(state.units).find((u) => u.side === side && u.kind === 'hero');
  if (!hero) return undefined;
  return {
    skills: { ...hero.skills },
    subSkills: { ...(hero.subSkills ?? {}) },
    selectedAdvancedClassId: hero.selectedAdvancedClassId ?? null,
  };
}
