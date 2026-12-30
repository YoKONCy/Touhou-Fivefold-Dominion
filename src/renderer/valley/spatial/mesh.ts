import { Ink } from '../../spring/pixels';
import { add, cross, sub, unit, type Vec } from './camera';

export const PAGE = 1024;
export type Patch = [number, number, number, number];
export type Finish = number | Patch;
export const WHITE = 0xffffff;
export const STRIDE = 12;
// 人物坐标以脚点为原点，定点精度为原画的 1/128 格，单个顶点占 16 字节。
export const FIGURE_SCALE = 128;
export const FIGURE_STRIDE = 16;
export const surface = {
  ground: 0, solid: 1, leaves: 2, grass: 3, glow: 4, water: 5, actor: 6, fabric: 7, foam: 8, glass: 9, path: 10, contact: 11,
  figure: 12, crag: 13, crown: 14, silhouette: 15, aura: 16,
} as const;

// 图集按行装箱，横坐标的整数部分是纹理数组层。留出缩小滤波的边距，不让相邻屋瓦渗到树叶上。
export class PaintBox {
  readonly pages: Uint8Array[] = [];
  private readonly rows: { page: number; y: number; height: number; end: number }[] = [];
  private readonly entries = new Map<string, Patch>();
  private floor = PAGE;

  get(key: string, draw: () => Ink): Patch {
    const known = this.entries.get(key);
    if (known) return known;
    const image = draw(), pad = 4, w = image.width, h = image.height;
    if (w + 2 * pad > PAGE || h + 2 * pad > PAGE) throw new Error('地物纹样超出单页尺寸');
    const height = Math.ceil((h + 2 * pad) / 16) * 16;
    let row = this.rows.find(s => s.height === height && s.end + w + 2 * pad <= PAGE);
    if (!row) {
      if (this.floor + height > PAGE) {
        this.pages.push(new Uint8Array(PAGE * PAGE * 4));
        this.floor = 0;
      }
      row = { page: this.pages.length - 1, y: this.floor, height, end: 0 };
      this.floor += height;
      this.rows.push(row);
    }
    const x = row.end + pad, y = row.y + pad, pixels = this.pages[row.page];
    row.end += w + 2 * pad;
    for (let v = -pad; v < h + pad; v++) {
      const j = Math.max(0, Math.min(h - 1, v)) * w;
      for (let u = -pad; u < w + pad; u++) {
        const i = ((v + y) * PAGE + u + x) * 4;
        const c = image.data[j + Math.max(0, Math.min(w - 1, u))];
        pixels[i] = c >> 16;
        pixels[i + 1] = c >> 8;
        pixels[i + 2] = c;
        pixels[i + 3] = c >>> 24;
      }
    }
    const patch: Patch = [row.page + (x + 0.25) / PAGE, (y + 0.25) / PAGE,
      row.page + (x + w - 0.25) / PAGE, (y + h - 0.25) / PAGE];
    this.entries.set(key, patch);
    return patch;
  }
}

export function slice(p: Patch, u: number, v: number, r: number, b: number): Patch {
  const w = p[2] - p[0], h = p[3] - p[1];
  return [p[0] + u * w, p[1] + v * h, p[0] + r * w, p[1] + b * h];
}

export interface Bounds { low: Vec; high: Vec }
const clear: Patch = [-1, 0, -1, 1];
const up: Vec = [0, 1, 0], front: Vec = [0, 0, 1];

// 每个分块用连续的顶点、索引缓冲。地面共享格点，屋檐和枝叶仅在硬边处拆点。
export class Mesh implements Bounds {
  data = new Float32Array(STRIDE * 128);
  faces = new Uint32Array(192);
  count = 0;
  size = 0;
  coarse = 0;
  low: Vec = [Infinity, Infinity, Infinity];
  high: Vec = [-Infinity, -Infinity, -Infinity];

  vertex(x: number, y: number, z: number, normal: Vec, u: number, v: number, color: number, kind: number) {
    const index = this.count++;
    let k = index * STRIDE;
    if (k >= this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    const d = this.data;
    d[k++] = x; d[k++] = y; d[k++] = z;
    d[k++] = normal[0]; d[k++] = normal[1]; d[k++] = normal[2];
    d[k++] = u; d[k++] = v;
    d[k++] = ((color >> 16) & 255) / 255;
    d[k++] = ((color >> 8) & 255) / 255;
    d[k++] = (color & 255) / 255;
    d[k] = kind;
    this.low[0] = Math.min(this.low[0], x);
    this.low[1] = Math.min(this.low[1], y);
    this.low[2] = Math.min(this.low[2], z);
    this.high[0] = Math.max(this.high[0], x);
    this.high[1] = Math.max(this.high[1], y);
    this.high[2] = Math.max(this.high[2], z);
    return index;
  }

  tri(a: number, b: number, c: number) {
    if (this.size + 3 > this.faces.length) {
      const next = new Uint32Array(this.faces.length * 2);
      next.set(this.faces);
      this.faces = next;
    }
    this.faces[this.size++] = a;
    this.faces[this.size++] = b;
    this.faces[this.size++] = c;
  }

  // 四角顺序为左上、右上、右下、左下。材质的小数部分只承载局部的摆动权重。
  quad(a: Vec, b: Vec, c: Vec, d: Vec, paint: Finish, normal?: Vec, kind: number = surface.solid, tint = WHITE, sway = 0) {
    const rgb = typeof paint === 'number' ? paint : tint;
    const [u, v, r, t] = typeof paint === 'number' ? clear : paint;
    // 歇山顶端左右两点可以合并成一个脊端，法线由未退化的另一个三角形给出。
    const n = normal ?? unit(cross(sub(d, b), sub(c, a)));
    const i = this.vertex(...a, n, u, v, rgb, kind + sway);
    this.vertex(...b, n, r, v, rgb, kind + sway);
    this.vertex(...c, n, r, t, rgb, kind);
    this.vertex(...d, n, u, t, rgb, kind);
    this.tri(i, i + 3, i + 1);
    this.tri(i + 1, i + 3, i + 2);
  }

  // 箱体的参照点在底面中心。后墙默认沿用侧板，宽面建筑可单独指定。
  box(x: number, y: number, z: number, width: number, height: number, depth: number,
      face: Finish, side = face, cap = side, kind: number = surface.solid, underside = false, rear = side) {
    const l = x - width / 2, r = x + width / 2, back = z - depth / 2, f = z + depth / 2, t = y + height;
    const a: Vec = [l, t, f], b: Vec = [r, t, f], c: Vec = [r, y, f], d: Vec = [l, y, f];
    const e: Vec = [l, t, back], g: Vec = [r, t, back], j: Vec = [r, y, back], k: Vec = [l, y, back];
    this.quad(a, b, c, d, face, front, kind);
    this.quad(g, e, k, j, rear, [0, 0, -1], kind);
    this.quad(e, a, d, k, side, [-1, 0, 0], kind);
    this.quad(b, g, j, c, side, [1, 0, 0], kind);
    this.quad(e, g, b, a, cap, up, kind);
    if (underside) this.quad(d, c, j, k, side, [0, -1, 0], kind);
  }

  // 任意方向的方梁，可用于桥拱、椽子、斜撑和栏杆。
  beam(a: Vec, b: Vec, width: number, depth: number, paint: Finish, top = paint) {
    const dir = unit(sub(b, a)), side = unit(cross(dir, Math.abs(dir[1]) > 0.94 ? front : up));
    const n = cross(side, dir);
    const edge = (p: Vec, s: number, t: number) => add(add(p, side, s * width * 0.5), n, t * depth * 0.5);
    const p = edge(a, 1, 1), q = edge(b, 1, 1), r = edge(b, -1, 1), s = edge(a, -1, 1);
    const t = edge(a, 1, -1), u = edge(b, 1, -1), v = edge(b, -1, -1), w = edge(a, -1, -1);
    this.quad(s, r, q, p, top, n);
    this.quad(p, q, u, t, paint, side);
    this.quad(r, s, w, v, paint, [-side[0], -side[1], -side[2]]);
    this.quad(t, u, v, w, paint, [-n[0], -n[1], -n[2]]);
    this.quad(s, p, t, w, paint, [-dir[0], -dir[1], -dir[2]]);
    this.quad(q, r, v, u, paint, dir);
  }

  clear() {
    this.count = this.size = this.coarse = 0;
    this.low.fill(Infinity);
    this.high.fill(-Infinity);
  }
}
