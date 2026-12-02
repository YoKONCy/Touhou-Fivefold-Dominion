import { Graphics } from 'pixi.js';
import type { HexCoord } from '@core/hex';
import { battlefieldViewer, mineVisibleTo } from '@core/spells/orderTech';
import type { BattleState } from '@core/types';
import { projectBoundary } from './ferryBoundary';

type Point = { x: number; y: number };
const WALL_HEIGHT = 36;
const NODE_DELAY_MS = 75;
const RISE_MS = 240;

export function drawDeflectorWall(g: Graphics, points: Point[], elapsed = Infinity) {
  const heights = points.map((_, i) => {
    const t = Math.min(1, Math.max(0, (elapsed - i * NODE_DELAY_MS) / RISE_MS));
    return WALL_HEIGHT * t * (2 - t);
  });
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (heights[i] === 0) continue;
    const topA = a.y - heights[i - 1], topB = b.y - heights[i];
    // 中央保留透光区，折面与双层上缘勾出光幕的厚度。
    g.poly([a.x, a.y, b.x, b.y, b.x, topB, a.x, topA]).fill({ color: 0x619ee2, alpha: 0.21 });
    g.poly([a.x, a.y, b.x, b.y - heights[i] * 0.28, b.x, topB]).fill({ color: 0x87e1ff, alpha: 0.13 });
    g.poly([a.x, topA, b.x, topB, b.x + 2, topB - 2, a.x + 2, topA - 2]).fill({ color: 0xadf4ff, alpha: 0.75 });
    g.moveTo(a.x, topA + 4).lineTo(b.x, topB + 4).stroke({ color: 0x68ccff, width: 1.3, alpha: 0.85 });
    g.moveTo(a.x, a.y - 1).lineTo(b.x, b.y - 1).stroke({ color: 0x74ddff, width: 1, alpha: 0.65 });
  }
  for (const [i, { x, y }] of points.entries()) {
    if (elapsed < i * NODE_DELAY_MS) continue;
    const h = heights[i], top = y - h;
    g.ellipse(x, y + 1, 5, 2.5).fill(0x343c59).stroke({ color: 0x87bacf, width: 1 });
    g.moveTo(x, y).lineTo(x, top).stroke({ color: 0x71caff, width: 3, alpha: 0.42 });
    g.moveTo(x, y).lineTo(x, top).stroke({ color: 0xc7f7ff, width: 1 });
    g.poly([x - 2.5, top, x, top - 3, x + 2.5, top, x, top + 2]).fill(0xe4ffff);
    if (h < WALL_HEIGHT) {
      const rise = h / WALL_HEIGHT;
      g.ellipse(x, y, 4 + rise * 7, 2 + rise * 3).stroke({ color: 0x93edff, width: 1, alpha: 1 - rise });
    }
  }
}

export async function deployDeflectorWall(field: Graphics, state: BattleState, path: HexCoord[], isCurrent: () => boolean) {
  const parent = field.parent;
  if (!parent) return;
  const points = projectBoundary(state, path);
  const duration = (points.length - 1) * NODE_DELAY_MS + RISE_MS;
  const rising = parent.addChildAt(new Graphics(), parent.getChildIndex(field) + 1);
  rising.eventMode = 'none';
  const started = performance.now();
  try {
    while (!rising.destroyed && !field.destroyed && isCurrent()) {
      const elapsed = performance.now() - started;
      if (elapsed >= duration) {
        drawDeflectorWall(field, points);
        break;
      }
      drawDeflectorWall(rising.clear(), points, elapsed);
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }
  } finally {
    if (!rising.destroyed) rising.destroy({ context: true });
  }
}

export function drawOrderTechField(g: Graphics, state: BattleState) {
  g.clear();
  for (const wall of state.battleSpellFlags.deflectorWalls ?? []) {
    if (wall.expiresRound > state.round) drawDeflectorWall(g, projectBoundary(state, wall.keys.map(k => state.tiles[k])));
  }
  const viewer = battlefieldViewer(state);
  for (const mine of state.battleSpellFlags.empMines ?? []) {
    if (!mineVisibleTo(mine, viewer)) continue;
    const [p] = projectBoundary(state, [mine.center]);
    const color = mine.side === viewer ? 0x80e5d8 : 0xff9c68;
    for (let i = 0; i < 6; i++) {
      const t = i * Math.PI / 3;
      g.moveTo(p.x + 11 * Math.cos(t), p.y + 5 * Math.sin(t)).lineTo(p.x + 11 * Math.cos(t + 0.58), p.y + 5 * Math.sin(t + 0.58)).stroke({ width: 1.2, color, alpha: 0.85 });
    }
    g.ellipse(p.x, p.y, 5, 2.8).fill(0x283a4b).stroke({ color, width: 1 });
    g.poly([p.x - 2.5, p.y - 2, p.x, p.y - 6, p.x + 2.5, p.y - 2, p.x, p.y]).fill(color);
  }
}
