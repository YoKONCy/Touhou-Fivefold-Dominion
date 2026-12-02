import { Graphics } from 'pixi.js';
import { hexKey, hexToPixel, type HexCoord } from '@core/hex';
import { FERRY_BOUNDARY_ROUNDS } from '@core/spells/ferryBoundary';
import type { BattleState } from '@core/types';
import { STAGE_PROJECTION } from './types';

type Point = { x: number; y: number };
type RiverLine = { points: Point[]; expiresRound: number; started?: number };
const CELL_SECONDS = 0.13;
const RISE_SECONDS = 0.36;
const JADE = 0x77efd6;
const PEARL = 0xfff0cc;
const INK = 0x282139;
const MIST = 0xbfc4f3;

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

type VeilSample = { foot: Point; middle: Point; crest: Point; farLip: Point; haze: Point };

function sampleVeil(a: Point, b: Point, segment: number, t: number, time: number, age: number): VeilSample {
  const along = segment + t;
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const growth = Math.min(1, Math.max(0, (age - along * CELL_SECONDS) / RISE_SECONDS));
  const rise = growth * growth * (3 - 2 * growth);
  const swell = Math.sin(along * 3.7 - time * 1.6);
  const height = (12 + 2.5 * swell + 1.2 * Math.sin(along * 7 + time)) * rise;
  const lean = (1.4 + 1.6 * Math.sin(along * 2.3 + time * 0.85)) * rise;
  const crest = { x: x + lean, y: y - height };
  return {
    foot: { x, y },
    middle: { x: x + lean * 0.4, y: y - height * (0.4 + 0.12 * Math.sin(along * 4.6 + time)) },
    crest,
    farLip: { x: crest.x - 1.5 * rise, y: crest.y - 1.8 * rise },
    haze: { x: crest.x + lean, y: crest.y - (3 + 2 * swell) * rise },
  };
}

/** 两条连续轮廓围成一层薄雾，端点按整条路径的相位采样，转角处自然衔接。 */
function drawVeilBand(g: Graphics, samples: VeilSample[], upper: keyof VeilSample, lower: keyof VeilSample, color: number, alpha: number) {
  g.moveTo(samples[0][upper].x, samples[0][upper].y);
  for (const sample of samples.slice(1)) g.lineTo(sample[upper].x, sample[upper].y);
  for (let i = samples.length - 1; i >= 0; i--) g.lineTo(samples[i][lower].x, samples[i][lower].y);
  g.closePath().fill({ color, alpha });
}

/** 贴地河影托起半透雾帘，施法笔锋经过后，各格依次升起。 */
export function drawFerryLine(g: Graphics, points: Point[], time: number, age = Infinity) {
  if (!points.length) return;
  const spans = [];
  let tip = points[0];
  for (let i = 0; i < points.length - 1; i++) {
    const visible = Math.min(1, age / CELL_SECONDS - i);
    if (visible <= 0) break;
    const a = points[i], b = points[i + 1];
    const samples = Array.from({ length: 9 }, (_, j) => sampleVeil(a, b, i, visible * j / 8, time, age));
    tip = samples[8].foot;
    g.moveTo(a.x, a.y + 1).lineTo(tip.x, tip.y + 1).stroke({ width: 6, color: INK, alpha: 0.45, cap: 'round' });
    g.moveTo(a.x, a.y).lineTo(tip.x, tip.y).stroke({ width: 3.4, color: JADE, alpha: 0.24, cap: 'round' });
    spans.push({ samples, depth: (a.y + tip.y) / 2, segment: i });
  }
  for (const { samples, segment } of spans.sort((a, b) => a.depth - b.depth)) {
    drawVeilBand(g, samples, 'haze', 'farLip', MIST, 0.08);
    drawVeilBand(g, samples, 'farLip', 'crest', PEARL, 0.27);
    drawVeilBand(g, samples, 'crest', 'middle', MIST, 0.22);
    drawVeilBand(g, samples, 'middle', 'foot', JADE, 0.31);

    // 雾顶的光随河面流动，时隐时现；游魂从帘内浮起，在越过帘顶时淡去。
    g.moveTo(samples[0].crest.x, samples[0].crest.y);
    for (let j = 1; j < samples.length; j++) g.lineTo(samples[j].crest.x, samples[j].crest.y);
    g.stroke({ width: 0.85, color: PEARL, alpha: 0.36 + 0.15 * Math.sin(time + segment) });
    const phase = (time * 0.34 + segment * 0.618) % 1;
    const { foot, haze } = samples[4];
    const height = foot.y - haze.y;
    if (height < 1) continue;
    const glow = Math.sin(Math.PI * phase);
    const x = foot.x + (haze.x - foot.x) * phase + Math.sin(phase * 6 + segment) * 1.5;
    const y = foot.y - height * phase;
    g.moveTo(x - 0.7, y + 3.5).quadraticCurveTo(x + 1.6, y + 2, x, y)
      .stroke({ color: JADE, width: 0.8, alpha: glow * 0.65 });
    g.circle(x, y, 0.85).fill({ color: PEARL, alpha: glow * 0.9 });
  }
  drawSeal(g, points[0], 3.6);
  if (age < (points.length - 1) * CELL_SECONDS) {
    g.poly([tip.x - 2.6, tip.y, tip.x, tip.y - 8, tip.x + 1.7, tip.y - 1, tip.x, tip.y + 2], true).fill(PEARL);
  } else if (points.length > 1) {
    drawSeal(g, tip, 3.6);
  }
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
    return ((path.length - 1) * CELL_SECONDS + RISE_SECONDS) * 1000;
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
      drawFerryLine(g, points, now, age);
      for (const [i, p] of points.entries()) {
        const wave = (age - i * CELL_SECONDS) / 0.32;
        if (wave < 0 || wave >= 1) continue;
        g.ellipse(p.x, p.y, 3 + wave * 9, 1.5 + wave * 4).stroke({ color: JADE, alpha: 1 - wave, width: 1.4 });
      }
    }
  }
}
