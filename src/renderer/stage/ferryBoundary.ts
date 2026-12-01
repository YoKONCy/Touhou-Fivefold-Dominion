import { Graphics } from 'pixi.js';
import { hexKey, hexToPixel, type HexCoord } from '@core/hex';
import { FERRY_BOUNDARY_ROUNDS } from '@core/spells/ferryBoundary';
import type { BattleState } from '@core/types';
import { STAGE_PROJECTION } from './types';

type Point = { x: number; y: number };
type RiverLine = { points: Point[]; expiresRound: number; started?: number };
const CELL_SECONDS = 0.13;
const JADE = 0x77efd6;
const PEARL = 0xfff0cc;
const INK = 0x282139;

/** 两端各压一枚阴阳印，黑白鱼眼在暗色地形上也能辨认。 */
function drawSeal(g: Graphics, p: Point, r: number) {
  const { x, y } = p;
  g.ellipse(x, y + 1, r + 1.8, r * 0.63).fill({ color: INK, alpha: 0.82 });
  g.circle(x, y, r).fill(INK).stroke({ color: JADE, width: 0.8 });
  g.moveTo(x, y - r).arc(x, y, r, -Math.PI / 2, Math.PI / 2)
    .arc(x, y + r / 2, r / 2, Math.PI / 2, -Math.PI / 2)
    .arc(x, y - r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true).closePath().fill(PEARL);
  g.circle(x, y - r / 2, r * 0.14).fill(PEARL);
  g.circle(x, y + r / 2, r * 0.14).fill(INK);
}

export function projectBoundary(state: BattleState, path: readonly HexCoord[]): Point[] {
  return path.map(hex => hexToPixel(hex, STAGE_PROJECTION, state.tiles[hexKey(hex)]?.elevation ?? 1));
}

/** 河心为墨色，冷光沿两岸反向流动，所有折点都取实际格心。 */
export function drawFerryLine(g: Graphics, points: Point[], time: number) {
  if (!points.length) return;
  const first = points[0];
  const last = points[points.length - 1];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.1) continue;
    const nx = -dy / length, ny = dx / length;
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 8, color: JADE, alpha: 0.16, cap: 'round' });
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 5.4, color: INK, cap: 'round' });
    for (const bank of [-1, 1]) {
      g.moveTo(a.x, a.y);
      for (let j = 1; j <= 8; j++) {
        const t = j / 8;
        const ripple = bank * Math.sin(Math.PI * t) * (2.1 + 0.55 * Math.sin(time * 3 * bank + i + t * 8));
        g.lineTo(a.x + dx * t + nx * ripple, a.y + dy * t + ny * ripple);
      }
      g.stroke({ width: 1.25, color: bank > 0 ? JADE : PEARL, alpha: 0.9 });
    }
    const drift = (time * 0.46 + i * 0.37) % 1;
    const x = a.x + dx * drift, y = a.y + dy * drift;
    const lift = Math.sin(drift * Math.PI);
    g.ellipse(x, y - lift * 4 - 1, 1.45, 2.3).fill({ color: JADE, alpha: lift * 0.75 });
    g.circle(x, y - lift * 4, 0.8).fill({ color: PEARL, alpha: lift });
  }
  drawSeal(g, first, 3.6);
  if (points.length > 1) drawSeal(g, last, 3.6);
}

/** 同一地面层逐格显出新画的河界，成形后继续流动，换战场时从战斗状态还原。 */
export class FerryBoundaryLayer {
  readonly graphic = new Graphics();
  private lines: RiverLine[] = [];
  private frame = -1;

  sync(state: BattleState) {
    this.lines = (state.battleSpellFlags.ferryBoundaries ?? [])
      .filter(line => line.expiresRound > state.round && state.phase !== 'finished')
      .map(line => ({ points: projectBoundary(state, line.keys.map(key => state.tiles[key]).filter(Boolean)), expiresRound: line.expiresRound }));
    this.graphic.clear();
    this.frame = -1;
    this.update();
  }

  inscribe(state: BattleState, path: HexCoord[]) {
    this.lines.push({ points: projectBoundary(state, path), expiresRound: state.round + FERRY_BOUNDARY_ROUNDS, started: performance.now() / 1000 });
    return ((path.length - 1) * CELL_SECONDS + 0.32) * 1000;
  }

  expire(round: number) {
    this.lines = this.lines.filter(line => line.expiresRound > round);
    this.graphic.clear();
    this.frame = -1;
  }

  update() {
    if (!this.lines.length) return;
    const now = performance.now() / 1000;
    const frame = Math.floor(now * 30);
    if (frame === this.frame) return;
    this.frame = frame;
    const g = this.graphic.clear();
    for (const { points, started } of this.lines) {
      const age = started === undefined ? Infinity : now - started;
      const progress = age / CELL_SECONDS;
      const index = Math.floor(progress);
      if (index < points.length - 1) {
        const a = points[index], b = points[index + 1], t = progress - index;
        const tip = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        drawFerryLine(g, [...points.slice(0, index + 1), tip], now);
        g.poly([tip.x - 3, tip.y, tip.x, tip.y - 10, tip.x + 2, tip.y - 2, tip.x, tip.y + 2], true).fill(PEARL);
      } else {
        drawFerryLine(g, points, now);
      }
      for (const [i, p] of points.entries()) {
        const wave = (age - i * CELL_SECONDS) / 0.32;
        if (wave < 0 || wave >= 1) continue;
        g.ellipse(p.x, p.y, 3 + wave * 9, 1.5 + wave * 4).stroke({ color: JADE, alpha: 1 - wave, width: 1.4 });
      }
    }
  }
}
