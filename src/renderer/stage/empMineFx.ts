import { Graphics } from 'pixi.js';
import { hexKey, hexToPixel, type HexCoord } from '@core/hex';
import { battlefieldViewer, mineVisibleTo } from '@core/spells/orderTech';
import type { BattleState, EmpMineTrap } from '@core/types';
import { STAGE_PROJECTION, type StageAnimationContext } from './types';

type Point = { x: number; y: number };
type MineMark = Point & { color: number; phase: number };
const CYAN = 0x79e8f3;
const AMBER = 0xffac69;
const WHITE = 0xe5ffff;

function drawMine(g: Graphics, mark: MineMark, time: number) {
  const { x, y, color } = mark;
  const phase = (time * 0.85 + mark.phase) % 1;
  const radius = 6 + 12 * phase;
  g.ellipse(x, y, radius, radius * 0.54).stroke({ width: 1, color, alpha: 0.48 * (1 - phase) });
  g.ellipse(x, y + 1, 8, 3).fill({ color: 0x181d31, alpha: 0.8 });
  g.ellipse(x, y - 1, 6.6, 3.3).fill(0x394b62).stroke({ color: 0x91a8b9, width: 1 });
  g.ellipse(x, y - 2.8, 4, 1.8).fill(0x3c3946).stroke({ color: 0xe6ad6d, width: 1.2 });
  for (const dx of [-4, 4]) {
    g.rect(x + dx - 1, y - 6, 2, 4).fill(0xa48061);
    g.rect(x + dx - 1, y - 7, 2, 1.6).fill(0xe3dec7);
  }
  const charge = Math.sin(phase * Math.PI);
  g.circle(x, y - 5, 1.6 + charge * 0.7).fill(color);
  if (phase > 0.55) {
    const side = phase < 0.78 ? -1 : 1;
    g.moveTo(x + side * 4, y - 7).lineTo(x + side * 2, y - 9 - charge)
      .lineTo(x + side, y - 7).lineTo(x, y - 6).stroke({ width: 1, color: WHITE });
  }
}

/** 布雷、显形及引爆按事件更新，持续动效只绘制当前观察方看得到的雷。 */
export class EmpMineLayer {
  readonly graphic = new Graphics();
  private marks = new Map<string, MineMark>();
  private frame = -1;

  sync(state: BattleState) {
    this.marks.clear();
    this.graphic.clear();
    for (const mine of state.battleSpellFlags.empMines ?? []) {
      if (mineVisibleTo(mine, battlefieldViewer(state))) this.show(state, mine);
    }
  }

  show(state: BattleState, mine: EmpMineTrap) {
    const pos = hexToPixel(mine.center, STAGE_PROJECTION, state.tiles[hexKey(mine.center)]?.elevation ?? 1);
    this.marks.set(mine.casterId + ':' + hexKey(mine.center), {
      ...pos, color: mine.side === battlefieldViewer(state) ? CYAN : AMBER,
      phase: Math.abs(mine.center.q * 0.27 + mine.center.r * 0.63) % 1,
    });
    this.frame = -1;
  }

  remove(casterId: string, center: HexCoord) {
    this.marks.delete(casterId + ':' + hexKey(center));
    this.frame = -1;
    if (!this.marks.size) this.graphic.clear();
  }

  update(time: number) {
    const frame = Math.floor(time * 20);
    if (!this.marks.size || frame === this.frame) return;
    this.frame = frame;
    const g = this.graphic.clear();
    for (const mark of this.marks.values()) drawMine(g, mark, time);
  }
}

/** 引爆时两道脉冲从雷心贴地扩散，分叉电弧接到实际受击部队。 */
export async function animateEmpDischarge(ctx: StageAnimationContext, state: BattleState, center: Point, targets: Point[]) {
  const g = ctx.projectileLayer.addChild(new Graphics());
  g.eventMode = 'none';
  const started = performance.now();
  const radius = 2 * Math.sqrt(3) * STAGE_PROJECTION.radius;
  try {
    while (!g.destroyed && ctx.getCurrentState() === state) {
      const t = (performance.now() - started) / 430;
      if (t >= 1) break;
      g.clear();
      for (const delay of [0, 0.19]) {
        const wave = (t - delay) / (1 - delay);
        if (wave < 0) continue;
        const r = 3 + radius * (1 - (1 - wave) ** 2);
        g.ellipse(center.x, center.y, r, r * STAGE_PROJECTION.ySquash)
          .stroke({ color: delay ? CYAN : WHITE, width: 1 + 2 * (1 - wave), alpha: 1 - wave });
      }
      const flicker = Math.floor(t * 12);
      for (const [i, end] of targets.entries()) {
        const dx = end.x - center.x, dy = end.y - center.y;
        const bend = Math.sin(i * 2.3 + flicker * 1.7) * (1 - t);
        g.moveTo(center.x, center.y - 3)
          .lineTo(center.x + dx * 0.38 - bend * 5, center.y + dy * 0.38 - 5)
          .lineTo(center.x + dx * 0.62 + bend * 5, center.y + dy * 0.62 + 3)
          .lineTo(end.x, end.y).stroke({ color: flicker % 2 ? CYAN : WHITE, width: 1.6, alpha: 1 - t });
      }
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }
  } finally {
    if (!g.destroyed) g.destroy({ context: true });
  }
}
