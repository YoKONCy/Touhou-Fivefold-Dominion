import { clearBindingsFromSource } from '../combat/damage';
import { findUnitAtHex } from '../combat/spatial';
import { canStepOnTile, getFootprintHexes, hexDistance, hexEquals, hexKey, hexRay } from '../hex';
import { getUnitMovementDomain, type BattleState, type BattleUnit } from '../types';
import type { SpellCastContext } from './context';
import { computeAndApplySpellDamage } from './helpers';

export const RED_STAR_POWER = { impact: 0.8, collision: 0.5, bystander: 1.2 } as const;

/** 逐格检查受击部队的前缘，供战斗结算、悬停预览和 AI 共用。 */
export function traceRedStarPush(state: BattleState, origin: BattleUnit, target: BattleUnit) {
  const distance = hexDistance(origin.pos, target.pos);
  const ray = hexRay(origin.pos, target.pos, distance + 2, () => true).slice(distance);
  let destination = target.pos;
  let collision: 'wall' | 'edge' | 'unit' | undefined;
  let bystander: BattleUnit | undefined;
  for (const next of ray) {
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
  }
  return { destination, collision, bystander };
}

export function applyRedStarRam(ctx: SpellCastContext, target: BattleUnit, boltPower: number): number {
  const { state, unit, spell, catalog, events, deps } = ctx;
  const hit = (victim: BattleUnit, factor: number) =>
    computeAndApplySpellDamage(state, unit, victim, spell, boltPower * factor, catalog, events, deps);
  const primary = hit(target, RED_STAR_POWER.impact);
  ctx.damageMap[target.id] = primary;
  let reflectedBase = boltPower * RED_STAR_POWER.impact;
  if (target.status === 'alive') {
    const { destination, collision, bystander } = traceRedStarPush(state, ctx.castOrigin, target);
    if (!hexEquals(target.pos, destination)) {
      target.pos = { ...destination };
      clearBindingsFromSource(state, target.id);
      ctx.displacedUnits.push({ unitId: target.id, to: target.pos });
    }
    if (collision) {
      const extra = hit(target, RED_STAR_POWER.collision);
      primary.damage += extra.damage;
      primary.kills += extra.kills;
      primary.grazed ||= extra.grazed;
      reflectedBase += boltPower * RED_STAR_POWER.collision;
      ctx.noteText = bystander ? `撞上${bystander.name}` : collision === 'edge' ? '撞到场边' : '撞墙';
      if (bystander?.status === 'alive') {
        const splash = hit(bystander, RED_STAR_POWER.bystander);
        ctx.affectedUnitIds.push(bystander.id);
        ctx.damageMap[bystander.id] = splash;
        state.actionLog.push(`${bystander.name}被撞，承受 ${splash.damage} 点火伤。`);
      }
    }
  }
  state.actionLog.push(`${unit.name}施放「赤星叩关」，${target.name}${ctx.noteText ?? '受到炮击'}，共承受 ${primary.damage} 点火伤。`);
  return reflectedBase;
}
