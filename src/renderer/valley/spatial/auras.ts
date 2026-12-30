import type { Ink } from '../../spring/pixels';
import { AuraBrush, type AuraFrame, type Marks } from '../../sprites/aura/brush';
import { marks } from '../../sprites/aura/marks';
import type { Camera, Vec } from './camera';
import type { FigureModel } from './figureModel';
import { Geometry } from './device';
import { Mesh, surface, type PaintBox, type Patch } from './mesh';

export interface FigureAura {
  frame: AuraFrame;
  foot: Vec;
  spacing: number;
  flip: boolean;
  alpha: number;
}

// 所有可见军团共用一批透明面片。只在主视图绘制，不为每个火星创建点光源或单独投影。
export class FigureAuras {
  readonly geometry: Geometry;
  private readonly atlas = new Map<Ink, Patch>();
  private readonly mesh = new Mesh();
  private readonly brush = new AuraBrush();
  private readonly opacity: Vec = [1, 0, 0];

  constructor(gl: WebGL2RenderingContext, paints: PaintBox) {
    this.geometry = new Geometry(gl, 'stream');
    for (const [i, art] of marks.entries()) this.atlas.set(art, paints.get('军团灵光' + i, () => art));
  }

  begin() { this.mesh.clear(); }
  finish() { this.geometry.set(this.mesh); }

  add(a: FigureAura, camera: Camera, model: FigureModel | undefined, lift: number, pixels: number, time: number) {
    const density = a.spacing * pixels;
    // 战略远眺只保留有辨识度的形状，越远越淡，避免细火星成为跳动的单个亮点。
    if (density < 0.14) return;
    const strength = Math.min(1, (density - 0.14) / 0.3) * a.alpha;
    const brush = this.brush.paint(a.frame, time, !model && a.flip, density < 0.66);
    const { mesh, opacity, atlas } = this;
    const origin = model?.origin ?? a.foot;
    const right = model?.right ?? camera.right, up = model?.up ?? camera.up, front = model?.front ?? camera.back;
    const step = model ? 1 : a.spacing;
    let z = 0;
    const vertex = (x: number, y: number, u: number, v: number) => {
      const t = Math.min(1, Math.max(0, -y / 12));
      const height = model
        ? Math.max(0, -y) * up[1] + (x * right[1] + z * front[1]) * t * t * (3 - 2 * t)
        : (lift - y * step) * up[1] + z * front[1];
      const h = model ? -y : lift - y * step;
      return mesh.vertex(
        origin[0] + x * step * right[0] + h * up[0] + z * front[0],
        origin[1] + height,
        origin[2] + x * step * right[2] + h * up[2] + z * front[2],
        opacity, u, v, 0xffffff, surface.aura);
    };
    function layer(group: Marks, bias: number) {
      for (let i = 0; i < group.count; i++) {
        const m = group.items[i];
        const [u, v, r, b] = atlas.get(m.art)!;
        const c = Math.cos(m.angle) * 0.5, s = Math.sin(m.angle) * 0.5;
        const x = c * m.width, y = s * m.width, dx = -s * m.height, dy = c * m.height;
        opacity[0] = strength * m.alpha;
        z = model ? m.z : bias;
        const first = vertex(m.x - x - dx, m.y - y - dy, u, v);
        vertex(m.x + x - dx, m.y + y - dy, r, v);
        vertex(m.x + x + dx, m.y + y + dy, r, b);
        vertex(m.x - x + dx, m.y - y + dy, u, b);
        mesh.tri(first, first + 3, first + 1);
        mesh.tri(first + 1, first + 3, first + 2);
      }
    }
    layer(brush.back, -0.18);
    layer(brush.front, 0.18);
  }
}
