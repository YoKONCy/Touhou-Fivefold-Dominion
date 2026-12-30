import type { Survey } from '../../strategy/encounterSurvey';
import type { Point } from '../../strategy/regions';
import { wash } from '../../core/terrainNoise';

// 战略格沿战术纵深展开。地面横纵比例兼顾双方布阵区和像素场景的斜俯视角。
export const stride = 157, depth = 79;
export const fieldPoint = (u: number, v: number): Point => [440 + u * stride, 302 + v * depth];

const step = 4, columns = 221, rows = 125;
const length = columns * rows;
const memo = new WeakMap<Survey, FieldRelief>();

// 战略地图上的长桥可能占满两圈。展开到两岸时，桥头接最近的实测道路；
// 两圈内没有岸上路段时，只沿过河方向延伸引道，不补造岔口。
function approachRoads({ road, crossing }: Survey) {
  if (!crossing) return road;
  const points = road.slice();
  const start = crossing.half / stride;
  for (const side of [-1, 1]) {
    let end = 2.5, turn = 0, best = Infinity;
    for (const [u, v] of road) {
      if (u * side < start + 0.1 || Math.abs(v) > 1.25) continue;
      const distance = (u * side - start) ** 2 + v * v;
      if (distance < best) {
        best = distance;
        end = u * side;
        turn = v;
      }
    }
    const n = Math.ceil(Math.hypot(end, turn) * stride / step);
    for (let i = 0; i <= n; i++) {
      const u = end * i / n, t = Math.max(0, u - start) / (end - start);
      points.push([side * u, turn * t * t * (2 - t)]);
    }
  }
  return points;
}

function lane(points: readonly (readonly number[])[]) {
  // 用原始样条上的密集点还原道路，岔路直接汇合，不把不连续路段首尾相接。
  const dist = new Float32Array(length).fill(45 * 45);
  for (const [u, v] of points) {
    const [x, y] = fieldPoint(u, v);
    const a = Math.max(0, Math.ceil((x - 45) / step)), b = Math.min(columns - 1, Math.floor((x + 45) / step));
    const c = Math.max(0, Math.ceil((y - 25) / step)), d = Math.min(rows - 1, Math.floor((y + 25) / step));
    for (let j = c; j <= d; j++) {
      const dy = ((y - j * step) * stride / depth) ** 2;
      for (let i = a; i <= b; i++) {
        const k = j * columns + i;
        dist[k] = Math.min(dist[k], (x - i * step) ** 2 + dy);
      }
    }
  }
  for (let k = 0; k < length; k++) dist[k] = Math.sqrt(dist[k]);
  return dist;
}

function sample(values: Float32Array, x: number, y: number) {
  const a = Math.min(columns - 1.001, Math.max(0, x / step));
  const b = Math.min(rows - 1.001, Math.max(0, y / step));
  const i = Math.floor(a), j = Math.floor(b), k = j * columns + i;
  const du = a - i, dv = b - j;
  return (values[k] * (1 - du) + values[k + 1] * du) * (1 - dv)
    + (values[k + columns] * (1 - du) + values[k + columns + 1] * du) * dv;
}

export class FieldRelief {
  private readonly paths: Float32Array;
  private readonly tracks: Float32Array;
  private readonly fields = new Float32Array(length);
  private readonly canopy = new Float32Array(length);
  private readonly slope = new Float32Array(length);
  private readonly scarps = new Float32Array(length);
  private readonly yards = new Float32Array(length);

  constructor(private readonly survey: Survey) {
    this.paths = lane(approachRoads(survey));
    this.tracks = lane(survey.rail);
    // 内圈主导近处的地貌，未揭露的外沿逐渐回到普通地表。
    const weights = new Float32Array(length);
    for (const cell of survey.cells) {
      const [x, y] = fieldPoint(cell.u, cell.v);
      const right = Math.min(columns - 1, (x + stride) / step);
      const last = Math.min(rows - 1, (y + depth) / step);
      for (let j = Math.max(0, Math.ceil((y - depth) / step)); j <= last; j++) {
        const dy = ((j * step - y) / depth) ** 2;
        for (let i = Math.max(0, Math.ceil((x - stride) / step)); i <= right; i++) {
          const r = 1 - dy - ((i * step - x) / stride) ** 2;
          if (r <= 0) continue;
          const k = j * columns + i, w = r * r;
          weights[k] += w;
          if (cell.crop) this.fields[k] += w;
          if (cell.terrain === 'forest') this.canopy[k] += w;
          if (cell.terrain === 'cliff') this.scarps[k] += w;
          if (cell.terrain === 'building') this.yards[k] += w;
          this.slope[k] += w * (cell.terrain === 'slope' ? Math.max(0.5, cell.rise) : cell.rise);
        }
      }
    }
    for (let k = 0; k < length; k++) {
      const weight = Math.max(0.85, weights[k]);
      this.fields[k] /= weight;
      this.canopy[k] /= weight;
      this.slope[k] /= weight;
      this.scarps[k] /= weight;
      this.yards[k] /= weight;
    }
  }

  road(x: number, y: number) { return sample(this.paths, x, y); }
  rail(x: number, y: number) { return sample(this.tracks, x, y); }
  crop(x: number, y: number) { return sample(this.fields, x, y); }
  forest(x: number, y: number) { return sample(this.canopy, x, y); }
  hill(x: number, y: number) { return sample(this.slope, x, y); }
  cliff(x: number, y: number) { return sample(this.scarps, x, y); }
  yard(x: number, y: number) { return sample(this.yards, x, y); }

  // 噪声先转回大地图坐标系，反向进攻时同一片林、同一条山脊一起转向。
  noise(x: number, y: number, size: number, seed: number) {
    const { cos, sin } = this.survey;
    const a = (x - 440) / size, b = (y - 302) * stride / (depth * size);
    return wash(a * cos - b * sin + seed + 0.38, a * sin + b * cos + 0.64);
  }
}

// 纯地貌缓存只跟随本次侦察快照存活，重开不重建，也不把体积较大的中间网格带进战局。
export function fieldRelief(survey: Survey) {
  let result = memo.get(survey);
  if (!result) {
    result = new FieldRelief(survey);
    memo.set(survey, result);
  }
  return result;
}
