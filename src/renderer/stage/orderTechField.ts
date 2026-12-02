import { Graphics } from 'pixi.js';
import { battlefieldViewer, mineVisibleTo } from '@core/spells/orderTech';
import type { BattleState } from '@core/types';
import { projectBoundary } from './ferryBoundary';

export function drawDeflectorWall(g: Graphics, points: { x: number; y: number }[]) {
  for (const [i, p] of points.entries()) {
    const prev = points[i - 1];
    if (prev) {
      g.poly([prev.x, prev.y, p.x, p.y, p.x, p.y - 18, prev.x, prev.y - 18]).fill({ color: 0x79d9ff, alpha: 0.22 });
      for (const lift of [2, 9, 18]) g.moveTo(prev.x, prev.y - lift).lineTo(p.x, p.y - lift).stroke({ color: 0xb0f1ff, width: lift === 18 ? 1.8 : 0.7, alpha: 0.8 });
    }
    g.ellipse(p.x, p.y + 1, 4, 2).fill(0x455677).stroke({ color: 0xa4dbed, width: 1 });
    g.moveTo(p.x, p.y).lineTo(p.x, p.y - 19).stroke({ color: 0x71bbdc, width: 2 });
    g.circle(p.x, p.y - 19, 1.8).fill(0xe4ffff);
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
