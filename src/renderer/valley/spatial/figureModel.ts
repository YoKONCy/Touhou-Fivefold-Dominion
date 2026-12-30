import type { RigVolume } from '../../sprites/voxel/types';
import { FIGURE_SCALE, Mesh } from './mesh';
import type { MarchSample } from '../marchSprites';
import { add, DEGREE, dot, type Camera, type Projected, type Vec } from './camera';
import type { Program } from './device';
import { sculpt, type Sculpture } from './figureSurface';
import { contourFromMask, type Contour } from '../marchContour';

export interface FigureModel {
  sculpture: Sculpture;
  origin: Vec;
  right: Vec;
  up: Vec;
  front: Vec;
  alpha: number;
}

// 只缓存实际看见的方向与姿势，左右镜像共用一套网格。按字节回收，避免大幅转镜后常驻全部帧。
export class ModelCache {
  private readonly entries = new Map<string, Sculpture>();
  private bytes = 0;
  private readonly drafts = new Map<number, RigVolume>();
  private readonly mesh = new Mesh();
  private readonly budget: number;

  constructor(private gl: WebGL2RenderingContext, reduced: boolean) {
    this.budget = (reduced ? 30 : 72) * 1024 * 1024;
  }

  // 在下帧开始时回收，确保本帧的投影、倒影、选取和主景都已用完。
  trim() {
    for (const [key, m] of this.entries) {
      if (this.bytes <= this.budget) break;
      this.entries.delete(key);
      this.bytes -= m.bytes;
      m.geometry.dispose();
    }
  }

  get({ spec, pose, angle, id }: MarchSample) {
    if (!spec.volume) return;
    const key = [id, angle, pose.state, pose.frame].join('.');
    let item = this.entries.get(key);
    if (item) this.entries.delete(key);
    else {
      // 长兵和常规画布各复用一份分层底稿，混编军团不必随绘制顺序反复更换缓冲。
      const size = (spec.width ?? 0) * 65536 + (spec.height ?? 0);
      const image = spec.volume(pose, angle, this.drafts.get(size));
      this.drafts.set(size, image);
      item = sculpt(this.gl, image, spec.originX ?? image.width / 2, spec.originY ?? image.height, this.mesh);
      this.bytes += item.bytes;
    }
    this.entries.set(key, item);
    return item;
  }

  dispose() {
    for (const model of this.entries.values()) model.geometry.dispose();
    this.entries.clear();
    this.drafts.clear();
    this.bytes = 0;
  }
}

const vertical: Vec = [0, 1, 0];

// 每张八向稿覆盖一个方位区间，区间内连续绕自身脚点转动。镜头抬高时能看见肩顶和头饰，
// 上身保留部分向镜头的倾斜，防止天顶方向把整张脸压成一条线。
export function stand(sculpture: Sculpture, sample: MarchSample, foot: Vec, lift: number, alpha: number,
  across: Vec, turn: number, camera?: Camera): FigureModel {
  const spacing = sample.spacing;
  const lean = camera ? 32 * DEGREE + (Math.asin(camera.back[1]) - 32 * DEGREE) * 0.42 : 0;
  const sin = Math.sin(lean), cos = Math.cos(lean), a = Math.sin(turn), b = Math.cos(turn);
  const xx = across[0], xz = across[2], dir = sample.flip ? -spacing : spacing;
  const up: Vec = [xz * sin * spacing, cos * spacing, -xx * sin * spacing];
  const right: Vec = [(xx * b + xz * cos * a) * dir, -sin * a * dir, (xz * b - xx * cos * a) * dir];
  const front: Vec = [(xx * a - xz * cos * b) * spacing, sin * b * spacing, (xz * a + xx * cos * b) * spacing];
  return { sculpture, origin: add(foot, camera?.up ?? vertical, lift), right, up, front, alpha };
}

export function drawModel(shader: Program, model: FigureModel) {
  shader.vector('uFigureX', model.right);
  shader.vector('uFigureY', model.up);
  shader.vector('uFigureZ', model.front);
  shader.quad('uFigureAt', ...model.origin, model.alpha);
  model.sculpture.geometry.draw();
}

interface Mask {
  contour: Contour;
  depths: Float32Array;
  border: Uint32Array;
  projection: number[];
}
const masks = new WeakMap<Sculpture, Mask>();

// 只在选中、悬停或命中候选时需要并集轮廓。按实际网格投影取样，不读回显存。
// 队旗、武器之间的镂空和被树挡住的整个人物都能复用同一份采样结果。
export function outline(model: FigureModel, c: Camera, screen: Projected, lift: number, density: number): Mask {
  const { right, up, front, sculpture } = model;
  const { positions, triangles } = sculpture;
  const cx = (screen.u - c.width / 2) / screen.scale;
  const cy = (screen.v - c.height / 2) / screen.scale - lift;
  const projection = [cx, cy, screen.depth, density];
  for (const a of [c.right, c.up, c.back]) projection.push(dot(a, right), dot(a, up), dot(a, front));
  projection.push(c.up[1], c.back[1], right[1], up[1], front[1]);
  const cached = masks.get(sculpture);
  if (cached && cached.projection.every((p, i) => p === projection[i])) return cached;
  const [, , , , ux, uy, uz, vx, vy, vz, wx, wy, wz] = projection;
  const points = new Float32Array(positions.length);
  let lowX = Infinity, lowY = Infinity, highX = -Infinity, highY = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] / FIGURE_SCALE, y = positions[i + 1] / FIGURE_SCALE, z = positions[i + 2] / FIGURE_SCALE;
    // 和实体顶点同样消除接地处的倾斜，避免旋转镜头后轮廓与脚底分离。
    const t = Math.min(1, Math.max(0, y / 12));
    const liftY = (Math.max(0, -y) * up[1] - x * right[1] - z * front[1]) * (1 - t * t * (3 - 2 * t));
    const dz = wx * x + wy * y + wz * z + liftY * c.back[1];
    const f = dz / screen.depth;
    const u = (ux * x + uy * y + uz * z + cx * f) / (1 - f);
    const v = (cy * f - vx * x - vy * y - vz * z - liftY * c.up[1]) / (1 - f);
    points[i] = u;
    points[i + 1] = v;
    points[i + 2] = dz;
    lowX = Math.min(lowX, u);
    lowY = Math.min(lowY, v);
    highX = Math.max(highX, u);
    highY = Math.max(highY, v);
  }
  const x = Math.floor(lowX) - 4, y = Math.floor(lowY) - 4;
  const width = (Math.ceil(highX) + 4 - x) * density, height = (Math.ceil(highY) + 4 - y) * density;
  const depths = new Float32Array(width * height).fill(-Infinity);
  const mask = new Uint8Array(width * height).fill(12 * density);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = (points[i] - x) * density - 0.5;
    points[i + 1] = (points[i + 1] - y) * density - 0.5;
  }
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i] * 3, b = triangles[i + 1] * 3, d = triangles[i + 2] * 3;
    const ax = points[a], ay = points[a + 1], bx = points[b], by = points[b + 1], dx = points[d], dy = points[d + 1];
    const l = Math.ceil(Math.min(ax, bx, dx)), r = Math.floor(Math.max(ax, bx, dx));
    if (l > r) continue;
    const t = Math.ceil(Math.min(ay, by, dy)), bottom = Math.floor(Math.max(ay, by, dy));
    if (t > bottom) continue;
    const abx = bx - ax, aby = by - ay, adx = dx - ax, ady = dy - ay;
    const det = abx * ady - aby * adx;
    if (Math.abs(det) < 1e-8) continue;
    for (let j = t; j <= bottom; j++) {
      for (let k = l; k <= r; k++) {
        const ub = ((k - ax) * ady - (j - ay) * adx) / det;
        const ud = ((j - ay) * abx - (k - ax) * aby) / det;
        if (ub < -1e-5 || ud < -1e-5 || ub + ud > 1.00001) continue;
        const at = j * width + k;
        mask[at] = 0;
        depths[at] = Math.max(depths[at], points[a + 2] * (1 - ub - ud) + points[b + 2] * ub + points[d + 2] * ud);
      }
    }
  }
  const contour = contourFromMask(x, y, width, height, density, mask);
  const border = [];
  for (let i = 0; i < contour.edge.length; i++) {
    if (contour.edge[i] > 0 && contour.edge[i] < 255) border.push(i);
  }
  const result = { projection, contour, depths, border: Uint32Array.from(border) };
  masks.set(sculpture, result);
  return result;
}
