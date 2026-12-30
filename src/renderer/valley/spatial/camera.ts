import { smooth, WORLD } from '../../../strategy/regions';
import { HEIGHT, WIDTH } from '../relief';
import { Highlands, LEFT, LENGTH, SOUTH_UNIT, SPAN, STEP, TOP } from './terrain';

export const DEGREE = Math.PI / 180;
export const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const middleX = (WORLD.west + WORLD.east) / 2;
const middleV = 528;
// 远景以内的缩放记录为从全图到自由平移的比例，旋转或改变窗口时不挤走原来选定的中心。
const freeZoom = 0.72;

export type Vec = [number, number, number];
export const dot = (p: Vec, q: Vec) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec, b: Vec, n = 1): Vec => [a[0] + b[0] * n, a[1] + b[1] * n, a[2] + b[2] * n];
export const cross = (a: Vec, b: Vec): Vec =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function unit(p: Vec): Vec {
  const t = 1 / (Math.hypot(...p) || 1);
  return [p[0] * t, p[1] * t, p[2] * t];
}

export interface Projected {
  u: number;
  v: number;
  depth: number;
  scale: number;
}

// 透视投影只在这里构造。世界、行军标记和射线共用同一组正交基与焦距。
export class Camera {
  width = 1;
  height = 1;
  scale = 1;
  zoom = 1;
  x = 629;
  v = 478;
  private bearing = 0;
  private fixedPitch?: number;
  private framing = 1;
  private get full() { return this.framing <= 1e-7; }
  private get framedZoom() {
    if (this.framing >= 1) return this.zoom;
    const min = this.minimum;
    return min + (freeZoom - min) * this.framing;
  }
  get yaw() { return this.bearing; }
  get pitch() {
    return this.fixedPitch ?? (45 + 16 * smooth(1.05, 0.55, this.zoom) - this.close * 11) * DEGREE;
  }
  // 正北向量在焦点处的屏幕方向，俯视压缩后与平面上的方位角不同。
  get north() { return Math.atan2(-this.right[2], -this.up[2]); }
  focus: Vec = [0, 0, 0];
  right: Vec = [1, 0, 0];
  up: Vec = [0, 1, 0];
  back: Vec = [0, 0, 1];
  eye: Vec = [0, 0, 0];
  lens = 1;
  distance = 1;
  near = 1;
  far = 10000;
  close = 0;

  constructor(readonly land: Highlands, readonly strategic: boolean) {}

  get baseScale() { return Math.max(this.width / WIDTH, this.height / HEIGHT); }
  get minimum() {
    if (!this.strategic) return 0.88;
    // 把可行军区域的包围盒投到旋转后的相机基底。再为靠近镜头的一排留出透视放大余量。
    const a = Math.abs(Math.cos(this.yaw)), b = Math.abs(Math.sin(this.yaw));
    const angle = this.fixedPitch ?? 61 * DEGREE;
    const x = (WORLD.east - WORLD.west) / 2 + 42, z = 694 * SOUTH_UNIT;
    const across = a * x + b * z, along = a * z + b * x;
    const up = along * Math.sin(angle) + 235 * Math.cos(angle);
    const depth = along * Math.cos(angle) + 235 * Math.sin(angle);
    const inv = Math.max(across * 2 / this.width, up * 2 / this.height);
    return 1 / ((inv + depth / (this.focalBase * 5.93)) * this.baseScale);
  }

  private get focalBase() { return Math.max(this.width * 0.81, this.height * 1.42); }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.set(this.x, this.v, this.framedZoom);
  }

  // 缩放与方位彼此独立。未手调俯仰时保留远眺俯视、近景低机位的自动取景。
  orient(yaw: number, pitch = this.fixedPitch) {
    this.bearing = wrapAngle(yaw);
    this.fixedPitch = pitch === undefined ? undefined : Math.max(30 * DEGREE, Math.min(75 * DEGREE, pitch));
    this.set(this.x, this.v, this.framedZoom);
  }

  resetOrientation() {
    this.fixedPitch = undefined;
    this.orient(0);
  }

  set(x: number, v: number, zoom: number) {
    const minimum = this.minimum;
    this.zoom = Math.min(4.6, Math.max(minimum, zoom));
    this.framing = this.strategic && this.zoom < freeZoom
      ? (this.zoom - minimum) / (freeZoom - minimum) : 1;
    this.scale = this.zoom * this.baseScale;
    const far = smooth(1.05, 0.55, this.zoom);
    this.close = smooth(0.76, 3.35, this.zoom);
    // 限位约束焦点而非贴着屏幕四角推地图。边缘环视时，焦点不会随相机转动而绕圈。
    if (this.strategic) {
      const freedom = smooth(0, 1, this.framing);
      const rx = (middleX - WORLD.west) * freedom, rz = 698 * freedom;
      this.x = Math.max(middleX - rx, Math.min(middleX + rx, x));
      this.v = Math.max(middleV - rz, Math.min(middleV + rz, v));
    } else {
      this.x = Math.max(0, Math.min(WIDTH, x));
      this.v = Math.max(140, Math.min(912, v));
    }
    // 高空平移不随每块岩石起伏。近景跟随时在焦点周围取地形均值，避免经过河岸时镜头急降。
    const r = 33 / this.zoom;
    let h = this.land.walk(this.x, this.v) * 0.48;
    for (const d of [-r, r]) h += (this.land.walk(this.x + d, this.v) + this.land.walk(this.x, this.v + d / SOUTH_UNIT)) * 0.13;
    this.focus = [this.x, h + (179 - h) * far + (10 + 8 * this.close) * (1 - far), this.v * SOUTH_UNIT];

    const a = Math.cos(this.yaw), b = Math.sin(this.yaw);
    const distance = this.focalBase * (1.73 - 0.73 * this.close + far * 4.2) / this.scale;
    const run = distance * Math.cos(this.pitch);
    let rise = distance * Math.sin(this.pitch);
    // 低机位绕到悬崖或屋脊后面时，抬高机位并补偿焦距，保持焦点和格子大小。
    // 最近的采样点在视线的三分之一处，整段高过地形与屋脊上界时才略过。
    if (this.focus[1] + rise / 3 < 640) {
      for (let i = 4; i <= 12; i++) {
        const f = i / 12;
        const u = this.x + b * run * f, z = this.v + a * run * f / SOUTH_UNIT;
        if (u < LEFT || u > LEFT + SPAN || z < TOP || z > TOP + LENGTH) continue;
        const top = this.land.clearance(u, z, f);
        rise = Math.max(rise, (top - this.focus[1]) / f);
      }
      rise = Math.min(run * Math.tan(75 * DEGREE), rise);
    }
    this.distance = Math.hypot(run, rise);
    this.lens = this.distance * this.scale;
    this.near = Math.max(1, this.distance * 0.045);
    this.far = this.distance + 5500;
    const c = run / this.distance, s = rise / this.distance;
    this.right = [a, 0, -b];
    this.up = [-b * s, c, -a * s];
    this.back = [b * c, s, a * c];
    this.eye = add(this.focus, this.back, this.distance);
  }

  // 特效只需知道一小片空间是否入镜。用镜头基向量筛掉背后和屏幕外的树，避免逐树创建投影对象。
  sees(x: number, y: number, z: number, radius: number) {
    const dx = x - this.eye[0], dy = y - this.eye[1], dz = z - this.eye[2];
    const depth = -(this.back[0] * dx + this.back[1] * dy + this.back[2] * dz);
    if (depth + radius < this.near || depth - radius > this.far) return false;
    const f = (depth + radius) * 0.5 / this.lens;
    return Math.abs(dx * this.right[0] + dz * this.right[2]) <= this.width * f + radius
      && Math.abs(dx * this.up[0] + dy * this.up[1] + dz * this.up[2]) <= this.height * f + radius;
  }

  project(p: Vec): Projected {
    const offset = sub(p, this.eye), depth = -dot(offset, this.back), scale = this.lens / Math.max(0.01, depth);
    return { u: this.width / 2 + dot(offset, this.right) * scale, v: this.height / 2 - dot(offset, this.up) * scale, depth, scale };
  }

  at(x: number, v: number, offset = 0) {
    return this.project([x, this.land.walk(x, v) + offset, v * SOUTH_UNIT]);
  }

  private ray(u: number, v: number) {
    return sub(add([0, 0, 0], this.right, (u - this.width / 2) / this.lens),
      add(this.back, this.up, (v - this.height / 2) / this.lens));
  }

  // 雾里只允许按方位探路。用已知参考高度求方向，不能把实际山体高度写进预览落点。
  onPlane(u: number, v: number, h: number) {
    const ray = this.ray(u, v);
    return add(this.eye, ray, (h - this.eye[1]) / ray[1]);
  }

  // 从近裁面向远处寻找第一个可抵达的表面。只取地表和桥面，不让树冠或屋檐拦住操作。
  hit(u: number, v: number): Vec | undefined {
    const dir = this.ray(u, v);
    if (dir[1] >= -0.001) return;
    const start = Math.max(this.near, (this.eye[1] - 510) / -dir[1]);
    const end = Math.min(this.far, (this.eye[1] + 12) / -dir[1]);
    const interval = STEP * 0.44 / Math.max(0.1, Math.abs(dir[0]), Math.abs(dir[2]) / SOUTH_UNIT);
    const gap = (d: number) => {
      const x = this.eye[0] + dir[0] * d, z = (this.eye[2] + dir[2] * d) / SOUTH_UNIT;
      if (x < LEFT || x > LEFT + SPAN || z < TOP || z > TOP + LENGTH) return Infinity;
      return this.eye[1] + d * dir[1] - this.land.walk(x, z);
    };
    for (let d = start; d < end + interval; d += interval) {
      if (gap(d) > 0) continue;
      let a = Math.max(start, d - interval), b = d;
      for (let j = 0; j < 12; j++) {
        const t = (a + b) * 0.5;
        if (gap(t) > 0) a = t;
        else b = t;
      }
      return add(this.eye, dir, b);
    }
  }

  anchor(point: Vec | undefined, u: number, v: number, zoom: number) {
    this.set(this.x, this.v, zoom);
    if (!point || this.full) return;
    // 山崖两侧的焦点高度相差很大。误差反向时缩小步长，保留最接近锚点的位置。
    let x = this.x, z = this.v, best = Infinity, lastX = 0, lastZ = 0, factor = 1;
    for (let i = 0; i < 6; i++) {
      const aimed = this.onPlane(u, v, point[1]);
      const dx = point[0] - aimed[0], dz = (point[2] - aimed[2]) / SOUTH_UNIT;
      const error = Math.abs(dx) + Math.abs(dz);
      if (error < 0.02) return;
      if (error < best) { x = this.x; z = this.v; best = error; }
      if (lastX * dx + lastZ * dz < 0) factor *= 0.5;
      lastX = dx;
      lastZ = dz;
      const previousX = this.x, previousV = this.v;
      this.set(this.x + dx * factor, this.v + dz * factor, zoom);
      if (this.x === previousX && this.v === previousV) break;
    }
    const end = this.onPlane(u, v, point[1]);
    if (Math.abs(point[0] - end[0]) + Math.abs((point[2] - end[2]) / SOUTH_UNIT) > best) this.set(x, z, zoom);
  }

  pan(du: number, dv: number) {
    const coast = 1 / Math.max(0.2, this.back[1]);
    this.set(this.x + (du * this.right[0] - dv * this.right[2] * coast) / this.scale,
      this.v + (du * this.right[2] + dv * this.right[0] * coast) / (this.scale * SOUTH_UNIT), this.zoom);
  }
}
