import { Ink, clamp, mix } from '../spring/pixels';
import type { Point } from '../spring/pixels';
import { FineInk } from './fineInk';
import { orchardFloor } from './understory';
import { WIDTH as W, HEIGHT as H, SOUTH, Valley, project, seed } from './relief';

import { aerialColor, GROUND, SURFACE } from './sunlight';
import { paintSurface } from './materials';
export { aerialColor, GROUND, SURFACE } from './sunlight';

export const shadowRun = 1.12;
export type Branch = { offsets: Uint16Array; colors: Uint32Array; x: number; y: number };
export type Tree = { x: number; y: number; v: number; width: number; height: number; parts: Branch[]; fine: boolean };
export const shadowBits = Math.ceil(Math.log2(W * H));
export type Cast = { samples: Uint32Array; x: number; v: number; height: number; leaf: boolean };

type Stamp = { p: Ink; x: number; y: number; v: number; leaf: boolean };
export type Lamp = { x: number; y: number; size: number };
export type Vent = { x: number; y: number; size: number };

// 场景坐标与深度采样一一对应，地形、桥面、树冠和经过的车队共用遮挡结果。
export class Scene {
  readonly land: Valley;
  picture = new Ink(W, H);
  details = new Map<number, number[]>();
  material = new Uint8Array(W * H);
  ground = new Uint8Array(W * H);
  trees: Tree[] = [];
  casts: Cast[] = [];
  banners: { x: number; y: number; cloth: Ink }[] = [];
  lamps: Lamp[] = [];
  vents: Vent[] = [];
  wheels: Point[] = [];
  private shadows = new Uint8Array(W * H);
  private props: Stamp[] = [];

  constructor(readonly live = false, readonly expanded = false) {
    this.land = new Valley(expanded);
    this.terrain();
    orchardFloor(this);
  }

  private terrain() {
    const { height, depth, light, bank, road, field } = this.land;
    const rand = seed(321), surface = { ground: 0, material: 0 };
    for (let x = 0; x < W; x++) {
      // 正交投影下，同一列的网格顶点落在同一条竖线上。逐段插值并让近坡遮住远坡。
      for (let v = 1, k = W + x; v < SOUTH; v++, k += W) {
        const a = height[k - W], b = height[k];
        const y0 = project(v - 1, a), y1 = project(v, b);
        if (y1 < 0 || y0 >= H || y0 >= y1) continue;
        const slope = a - b;
        const dx = height[k + +(x < W - 1)] - height[k - +(x > 0)];
        const shade = clamp((light[k] - b) / 12);
        for (let y = Math.max(0, y0 + 1); y <= Math.min(y1, H - 1); y++) {
          const i = y * W + x;
          const s = v - (y1 - y) / (y1 - y0);
          const h = s - y;
          const c = paintSurface(surface, x, y, v, h, b, slope, dx, bank[k], road[k],
            !!field[k], this.live, this.expanded, rand);
          this.ground[i] = surface.ground;
          const mat = surface.material;
          depth[i] = s;
          this.material[i] = mat;
          this.picture.data[i] = mix(c, 0x222445, shade * (mat === SURFACE.solid ? 0.46 : 0.2)) | 0xff000000;
        }
      }
    }
  }

  // 将树木、房檐的影子投在地形接收面上；树冠与地面接触影分开计算。
  shade(x: number, v: number, rx: number, ry: number, strength: number) {
    const y = this.land.ground(x, v);
    for (let j = Math.max(0, Math.floor(y - ry)); j <= Math.min(H - 1, y + ry); j++) {
      for (let u = Math.max(0, Math.floor(x - rx)); u <= Math.min(W - 1, x + rx); u++) {
        const i = j * W + u;
        const a = strength * clamp((1 - ((u - x) / rx) ** 2 - ((j - y) / ry) ** 2) * 3);
        this.shadows[i] = Math.max(this.shadows[i], a * 255);
      }
    }
  }

  place(p: Ink, x: number, v: number, anchorX: number, anchorY: number, leaf = false, baseY = this.land.ground(x, v), parts?: Branch[]) {
    if (p instanceof FineInk) p.resolve();
    const left = Math.round(x - anchorX), top = Math.round(baseY - anchorY);
    if (this.live && parts) {
      this.trees.push({ x: left, y: top, v, width: p.width, height: p.height, parts, fine: p instanceof FineInk });
    } else this.props.push({ p, x: left, y: top, v, leaf });
    const samples: number[] = [];
    const rand = seed(Math.floor(x * 63 + v * 74));
    const height = this.land.height[this.land.index(x, v)];
    for (let i = 0; i < p.data.length; i++) {
      if (!(p.data[i] >>> 24) || rand() > 0.55) continue;
      const h = anchorY - (i / p.width | 0);
      if (h < 0) continue;
      // 取物体投影方向上的地面高差，再校正落影位置。
      const u = x + i % p.width - anchorX, run = h * shadowRun;
      const delta = height - this.land.height[this.land.index(u + run, v + run / 3)];
      const length = Math.max(0, run + delta * 0.8);
      const sx = Math.round(u + length), sv = v + length / 3;
      const sy = this.land.ground(sx, sv);
      if (sx < 0 || sx >= W - 1 || sy < 0 || sy >= H - 1) continue;
      const k = sy * W + sx;
      if (Math.abs(this.land.depth[k] - sv) > 3) continue;
      if (this.live) {
        // 低位为接收面索引，高位保留离地高度，光向改变时绕根部移动。
        samples.push(k | (h << shadowBits));
        continue;
      }
      const opacity = leaf ? 120 : 145;
      for (let q = 0; q < 2; q++) {
        const z = k + q * W;
        this.shadows[z] = Math.max(this.shadows[z], opacity);
        this.shadows[z + 1] = Math.max(this.shadows[z + 1], opacity);
      }
    }
    if (samples.length) this.casts.push({ samples: Uint32Array.from(samples), x, v, height: p.height, leaf });
  }

  // 轮廓边缘有透明角时，保留下层瓦片或地表在相同位置的颜色。
  inlay(sheet: Ink, x: number, y: number, k: number) {
    const { data, width } = sheet;
    const at = (y * width + x) * 2;
    const a = data[at], b = data[at + 1], c = data[at + width], d = data[at + width + 1];
    if (a === b && a === c && a === d) {
      this.details.delete(k);
      return;
    }
    const under = this.details.get(k);
    this.details.set(k, [a, b, c, d].map((color, n) => color || under?.[n] || this.picture.data[k]));
  }

  compose() {
    const img = this.picture.data, depth = this.land.depth;
    for (let i = 0; i < img.length; i++) {
      if (this.shadows[i]) img[i] = mix(img[i] & 0xffffff, 0x1e2447, this.shadows[i] / 255) | 0xff000000;
    }
    for (const { p, x, y, v, leaf } of this.props.sort((a, b) => a.v - b.v)) {
      const sheet = this.live && p instanceof FineInk ? p.paper : undefined;
      for (let j = Math.max(-y, 0); j < p.height && y + j < H; j++) {
        for (let u = Math.max(-x, 0); u < p.width && x + u < W; u++) {
          const c = p.data[j * p.width + u];
          if (!(c >>> 24)) continue;
          const k = (j + y) * W + x + u;
          if (depth[k] > v + 4 && j < p.height - 2) continue;
          if (sheet) this.inlay(sheet, u, j, k);
          else this.details.delete(k);
          this.ground[k] = GROUND.covered;
          img[k] = c;
          depth[k] = v;
          this.material[k] = leaf && j < p.height * 0.72 ? SURFACE.foliage : SURFACE.solid;
        }
      }
    }
    this.props.length = 0;
    // 山岚的浓淡随景深变化，远景减弱对比，谷底保留暖色。
    for (let i = 0; i < img.length; i++) {
      const x = i % W, y = Math.floor(i / W);
      img[i] = aerialColor(img[i] & 0xffffff, x, y, this.expanded) | 0xff000000;
    }
  }
}
