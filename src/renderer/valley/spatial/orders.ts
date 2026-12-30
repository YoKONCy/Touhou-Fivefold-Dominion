import { getProjectedHexPolygon, hexToPixel, type HexCoord } from '../../../core/hex';
import { sameTurn, type Turn } from '../../../strategy/expedition';
import { projection } from '../../../strategy/valley';
import { banners, insignia } from '../campaignMap';
import { position, route as marchRoute } from '../march';
import { sub, type Camera, type Vec } from './camera';
import { flagPosition, projectSignal, type Figure, type Orders } from './company';
import { firelight, signalsOf } from '../marchLight';
import { Geometry } from './device';
import { Mesh } from './mesh';
import { SOUTH_UNIT } from './terrain';

const gold = 0xffdd80, ivory = 0xfff6d3, teal = 0x88ffe3, later = 0xc9bbff;

export class Routes {
  readonly geometry: Geometry;
  private readonly mesh = new Mesh();
  private previous?: Turn[];
  private index = -1;
  private parts = 0;
  opacity = 1;

  constructor(gl: WebGL2RenderingContext, private lens: Camera) {
    this.geometry = new Geometry(gl, 'stream');
  }

  private point(x: number, v: number): Vec {
    return [x, this.lens.land.walk(x, v) + 0.75, v * SOUTH_UNIT];
  }

  // 线段的两个端点共享切向量。路标以一个地表锚点展开，用形状编号区分方点、菱形和回合停步点。
  private strip(a: Vec, b: Vec, color: number, shape = 0) {
    const m = this.mesh, dir = sub(b, a);
    const i = m.vertex(...a, dir, -1, 1, color, shape);
    m.vertex(...b, dir, 1, 1, color, shape);
    m.vertex(...b, dir, 1, -1, color, shape);
    m.vertex(...a, dir, -1, -1, color, shape);
    m.tri(i, i + 3, i + 1);
    m.tri(i + 1, i + 3, i + 2);
  }

  private edge(t: HexCoord, color: number) {
    const pts = getProjectedHexPolygon(t, projection, 1, 0.81);
    let from = this.point(pts[0].x, pts[0].y);
    for (let j = 0; j < 6; j++) {
      const a = pts[j], b = pts[(j + 1) % 6];
      for (let i = 1; i <= 7; i++) {
        const to = this.point(a.x + (b.x - a.x) * i / 7, a.y + (b.y - a.y) * i / 7);
        this.strip(from, to, color);
        from = to;
      }
    }
  }

  private segment(a: HexCoord, b: HexCoord, color: number, stop: boolean) {
    const start = hexToPixel(a, projection), end = hexToPixel(b, projection);
    for (let j = 1; j <= this.parts; j++) {
      const f = j / this.parts, endPoint = j === this.parts;
      const p = this.point(start.x + (end.x - start.x) * f, start.y + (end.y - start.y) * f);
      this.strip(p, p, endPoint && stop ? gold : color, !endPoint ? 1 : stop ? 3 : 2);
    }
    if (stop) this.edge(b, color);
  }

  prepare(orders?: Orders, march?: number) {
    const pose = march === undefined ? undefined : position(march);
    this.opacity = pose ? pose.alpha * 0.89 : 1;
    const parts = this.lens.scale < 0.82 ? 3 : 6;
    // 昼夜行军计划由战役在指令或悬停变化时重新生成。平移、转镜时只更新投影，无需重传路径。
    const index = pose?.index ?? -1;
    if (this.parts === parts && this.previous === orders?.view.turns && this.index === index) return;
    this.previous = orders?.view.turns;
    this.index = index;
    this.parts = parts;
    this.mesh.clear();
    if (orders) {
      const { world, view } = orders;
      const { active, turns, target, hover, route } = view;
      let from = world.tiles.get(active.tile)!;
      this.edge(from, gold);
      for (let i = 0; i < route.length; i++) {
        const to = world.tiles.get(route[i])!;
        this.segment(from, to, sameTurn(turns[i], world) ? teal : later, i + 1 === route.length || !sameTurn(turns[i], turns[i + 1]));
        from = to;
      }
      if (target && !view.sight.signals.has(target.key) && view.sight.tiles.has(target.key) && !route.length && target.key !== active.tile) this.edge(target, 0xff7555);
      if (hover && !view.sight.signals.has(hover.key) && view.sight.tiles.has(hover.key) && hover.key !== target?.key) this.edge(hover, ivory);
    } else if (pose) {
      this.edge(marchRoute[index], gold);
      for (let j = index + 1; j < marchRoute.length; j++) {
        this.segment(marchRoute[j - 1], marchRoute[j], teal, j === marchRoute.length - 1);
      }
    }
    this.geometry.set(this.mesh);
  }

  dispose() { this.geometry.dispose(); }
}

// 队旗属于指令层，穿过建筑后依旧可读。
export function badges(ctx: CanvasRenderingContext2D, lens: Camera, figures: Figure[], time: number, orders?: Orders) {
  const { width, height } = lens;
  ctx.setTransform(ctx.canvas.width / width, 0, 0, ctx.canvas.height / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  if (!orders) return;
  const { active, sight, hover } = orders.view;
  for (const fire of signalsOf(sight)) {
    const p = projectSignal(lens, fire);
    if (p) firelight(ctx, p.u, p.v, p.scale, time, fire.x * 0.13, false, fire.cell.key === hover?.key);
  }
  for (const p of figures) {
    if (!p.army) continue;
    const { u, v, factor } = flagPosition(p);
    ctx.save();
    ctx.translate(u, v);
    ctx.scale(factor, factor);
    insignia(ctx, 0, 0, banners[p.army.faction], p.slot, p.army === active);
    if (p.army === active) {
      const top = Math.floor((p.top - p.v) / factor) - 14;
      for (let i = -5; i <= 5; i++) {
        const b = top + 2 - Math.abs(i);
        ctx.fillStyle = '#24192c'; ctx.fillRect(i, b - 1, 1, 4);
        ctx.fillStyle = '#fff6d3'; ctx.fillRect(i, b, 1, 1);
        ctx.fillStyle = '#ffdd80'; ctx.fillRect(i, b + 1, 1, 1);
      }
    }
    ctx.restore();
  }
}
