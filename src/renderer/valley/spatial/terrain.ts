import { clamp } from '../../../core/terrainNoise';
import { bedGrade, fromTrack, pits, railHead } from './quarry';
import { roadEnd } from '../approaches';
import { bridge, type Valley } from '../relief';
import { cottages, spacing } from '../../../strategy/valley';
import { passages, sites, smooth, southUnit, waterLevel, WORLD } from '../../../strategy/regions';

// x 向东、v 向南，沿用路网量距时南北方向的比例。送入图形管线的坐标为 (x, 海拔, v × SOUTH_UNIT)。
export const SOUTH_UNIT = southUnit;
export const STEP = 4;
export const LEFT = WORLD.west - 128, TOP = -320;
export const SPAN = WORLD.east - LEFT + 128, LENGTH = 1344 - TOP;
export const COLS = SPAN / STEP + 1, ROWS = LENGTH / STEP + 1;

export interface Survey {
  heights: Float32Array;
  banks: Float32Array;
  roads: Float32Array;
  fields: Uint8Array;
}

export function waterAt(x: number, v: number) {
  if (x > 1030 && v < 250) return 194;
  if (x > 975 && v > 807) return 24;
  return waterLevel(v);
}

export const crossings = [
  { kind: 'bridge', x: 629, v: bridge.axis(629), span: (bridge.right - bridge.left) / 2, width: bridge.half },
  ...passages.map(p => ({ ...p, span: p.half * spacing, width: p.kind === 'rope' ? 9 : 10 })),
] as const;
export type Crossing = typeof crossings[number];

export const axis = (p: Crossing, x: number) => p.v + bridge.axis(x) - bridge.axis(p.x);

export interface Approach {
  x: number;
  start: number;
  end: number;
  width: number;
  high: number;
  low: number;
}

export function stairCount(drop: number, length: number) {
  return Math.max(2, Math.ceil(Math.max(drop / 1.95, length / 5.1)));
}

function entry(site: typeof sites[number]) {
  const { x, v, kind, name } = site;
  switch (kind) {
    case 'keep': return { x, v, width: 138, run: roadEnd(site)[1] - v };
    case 'academy': return { x, v, width: 78, run: 21 };
    case 'shrine': return { x, v, width: 64, run: Math.min(30, roadEnd(site)[1] - v) };
    case 'tower': return { x, v, width: 36, run: name === '旧哨楼' ? 23 : 14 };
  }
}

function sampleGrid(grid: Float32Array, x: number, v: number) {
  const u = clamp((x - LEFT) / SPAN) * (COLS - 1), y = clamp((v - TOP) / LENGTH) * (ROWS - 1);
  const a = Math.min(COLS - 2, Math.floor(u)), b = Math.min(ROWS - 2, Math.floor(y));
  const i = a + b * COLS, f = u - a, g = y - b;
  // 与地面三角网共用从东北至西南的对角线，斜坡上不会因双线性插值而悬空。
  if (f + g < 1) return grid[i] * (1 - f - g) + grid[i + 1] * f + grid[i + COLS] * g;
  return grid[i + COLS + 1] * (f + g - 1) + grid[i + 1] * (1 - g) + grid[i + COLS] * (1 - f);
}

export class Highlands implements Survey {
  readonly approaches: Approach[] = [];
  private readonly ridges: { x: number; z: number; rx: number; rz: number; eave: number; rise: number }[] = [];

  registerRoof(x: number, z: number, rx: number, rz: number, eave: number, rise: number) {
    this.ridges.push({ x, z, rx, rz, eave, rise });
  }

  // 保留近处地物的真实遮挡。只在相机即将进入地表或屋顶时给镜头让出空间。
  clearance(x: number, v: number, fraction: number) {
    const ground = this.ground(x, v);
    const lift = smooth(0.34, 0.91, fraction);
    let level = ground + 5 + lift * 32;
    if (fraction <= 0.5) return level;
    for (const roof of this.ridges) {
      const dx = Math.abs(x - roof.x), dz = Math.abs(v * SOUTH_UNIT - roof.z);
      if (dx > roof.rx + 54 || dz > roof.rz + 54) continue;
      const edge = Math.max(dx - roof.rx, dz - roof.rz);
      const top = roof.eave + 24 + roof.rise * smooth(6, -roof.rz, edge);
      const fade = smooth(54, 5, edge) * smooth(0.5, 0.83, fraction);
      level = Math.max(level, ground + (top - ground) * fade);
    }
    return level;
  }
  readonly heights = new Float32Array(COLS * ROWS);
  readonly banks = new Float32Array(COLS * ROWS);
  readonly roads = new Float32Array(COLS * ROWS);
  readonly fields = new Uint8Array(COLS * ROWS);

  constructor(land: Valley) {
    const { heights, banks, roads, fields } = this;
    const ford = crossings.find(p => p.kind === 'ford')!;
    for (let j = 0, i = 0; j < ROWS; j++) {
      const v = TOP + STEP * j;
      for (let k = 0; k < COLS; k++, i++) {
        const x = LEFT + STEP * k, sample = land.sample(x, v);
        const { bank, road, field } = sample;
        let h = sample.height;
        // 湖泊水位的局部下限不能延伸到湖外的山坡，消除分区边缘的直角断面。
        if (v > 190 && v < 279 && x > 1030 && bank > 20) {
          const low = land.sample(x, 190).height, high = land.sample(x, 279).height;
          const t = smooth(190, 279, v);
          h += (low + (high - low) * t - h) * smooth(20, 67, bank) * smooth(1030, 1100, x)
            * smooth(190, 239, v) * smooth(279, 258, v) * smooth(11, 35, road);
        }
        heights[i] = bank <= 0 ? waterAt(x, v) : h;
        banks[i] = bank;
        // 浅滩轴线的两端是干岸。车辙顺着岸坡接到第一块踏石，不在路网采样终点突然截断。
        roads[i] = bank > 0 && Math.abs(x - ford.x) <= ford.span
          ? Math.min(road, Math.abs(v - axis(ford, x)) * SOUTH_UNIT) : road;
        fields[i] = +field;
      }
    }

    // 整平院落的基址，门前渐变回原有引道。避开河岸，保留水磨下的落差。
    const bed = (x: number, v: number, w: number, d: number, h = this.ground(x, v)) => {
      const margin = Math.max(14, Math.min(33, w * 0.55));
      for (let j = Math.max(0, Math.floor((v - d - margin - TOP) / STEP)); j < ROWS && TOP + j * STEP < v + margin; j++) {
        for (let k = Math.max(0, Math.floor((x - w - margin - LEFT) / STEP)); k < COLS && LEFT + k * STEP < x + w + margin; k++) {
          const u = LEFT + k * STEP - x, z = TOP + j * STEP - v, i = j * COLS + k;
          const dist = Math.hypot(Math.max(0, Math.abs(u) - w), Math.max(0, -z - d, z));
          const weight = smooth(margin, 0, dist) * smooth(2, 12, banks[i]) * smooth(9, 28, roads[i]);
          heights[i] += (h - heights[i]) * weight;
        }
      }
    };
    for (const s of sites) bed(s.x, s.v, s.w, s.h * 1.5);
    for (const [x, v, w] of cottages) bed(x, v, w, 24);
    bed(914, 366, 112, 87, 111);
    bed(303, 357, 52, 32, 87);

    // 局部削掉高程分区和院落交叠时形成的窄脊。坡面两侧对称取样，不改变水线。
    const previous = new Float32Array(heights.length);
    for (let pass = 0; pass < 5; pass++) {
      previous.set(heights);
      for (let j = 1; j < ROWS - 1; j++) {
        for (let i = j * COLS + 1; i < j * COLS + COLS - 1; i++) {
          if (banks[i] < 5) continue;
          const local = (previous[i - 1] + previous[i + 1] + previous[i - COLS] + previous[i + COLS]) / 4;
          const change = local - previous[i];
          const steep = smooth(0.42, 3.7, Math.abs(change));
          const route = smooth(29, 6, roads[i]);
          heights[i] += change * (0.21 * steep + route * 0.45) * smooth(5, 16, banks[i]);
        }
      }
    }

    this.gradeRoads(previous);
    this.gradeMines();
    this.cutStairs(914, 366, 153, 55);
    for (const site of sites) {
      const p = entry(site);
      if (p) this.cutStairs(p.x, p.v, p.width, p.run);
    }

    // 在两端做短接坡，桥头、石岸和桥面只在这里衔接。
    for (const p of crossings) {
      if (p.kind === 'ford') continue;
      for (const side of [-1, 1]) {
        const end = p.x + p.span * side, grade = p.kind === 'rope' ? 199 : bridge.deck(end);
        for (let j = Math.floor((axis(p, end) - TOP - 36) / STEP); j <= (axis(p, end) - TOP + 36) / STEP; j++) {
          for (let k = Math.floor((end - LEFT - 32) / STEP); k <= (end - LEFT + 32) / STEP; k++) {
            const i = j * COLS + k, x = LEFT + k * STEP, d = (x - end) * side;
            const v = TOP + j * STEP, edge = Math.abs(v - axis(p, x));
            if (banks[i] <= 0) continue;
            const t = smooth(p.width + 15, p.width, edge) * smooth(27, 4, d) * smooth(-17, -3, d);
            heights[i] += (grade + (p.kind === 'rope' ? d : Math.min(0, d)) * 0.41 - heights[i]) * t;
          }
        }
      }
      // 索桥锚桩位于崖后。挖出两侧桥槽，不能让高于桥板的岸石插进悬索与通路之间。
      if (p.kind === 'rope') {
        for (let k = Math.ceil((p.x - p.span - LEFT) / STEP); k <= (p.x + p.span - LEFT) / STEP; k++) {
          const x = LEFT + k * STEP, center = axis(p, x), inward = p.span - Math.abs(x - p.x);
          const ceiling = this.deck(p, x) - Math.min(5.5, inward * 0.32);
          for (let j = Math.floor((center - 34 - TOP) / STEP); j <= (center + 34 - TOP) / STEP; j++) {
            const i = j * COLS + k;
            const weight = smooth(32, p.width + STEP, Math.abs(TOP + j * STEP - center));
            heights[i] -= Math.max(0, heights[i] - ceiling) * weight;
          }
        }
      }
    }
  }

  // 井口短直道和两侧基脚落在同一台地。银矿临崖一侧只挖不填，出矿轨下方保留架空的栈道。
  private gradeMines() {
    for (const pit of pits) {
      const h = this.ground(pit.x, pit.v);
      const end = pit.v + (pit.lead + pit.radius + 26) / SOUTH_UNIT;
      for (let row = Math.floor((pit.v - 44 - TOP) / STEP); row <= (end - TOP) / STEP; row++) {
        const z = (TOP + row * STEP - pit.v) * SOUTH_UNIT;
        for (let col = Math.floor((pit.x - 116 - LEFT) / STEP); col <= (pit.x + 116 - LEFT) / STEP; col++) {
          const i = row * COLS + col, u = LEFT + col * STEP - pit.x;
          if (this.banks[i] < 9) continue;
          const seat = Math.hypot(Math.max(0, -51 - u, u - 21), Math.max(0, -32 - z, z - 9));
          const rail = fromTrack(pit, u, z);
          const bed = smooth(24, 14, rail), apron = smooth(17, 1, seat);
          if (bed + apron === 0) continue;
          const target = h + bedGrade(pit, u, z);
          const grade = pit.snow ? Math.min(target, this.heights[i]) : target;
          const graded = this.heights[i] + (grade - this.heights[i]) * bed;
          this.heights[i] = graded + (target - graded) * apron;
        }
      }
    }
  }

  // 道路经过山脊时，沿路心向两端推算可以连续衔接的上下坡面，取中间高度平衡挖方与填方。
  // 只沿旱地路廊传播，山路不能从隔河的低地取高程。城门石阶和桥头接坡随后单独处理。
  private gradeRoads(low: Float32Array) {
    const { heights, banks, roads } = this;
    const high = new Float32Array(heights.length).fill(-Infinity);
    low.fill(Infinity);
    const path: number[] = [];
    for (let i = COLS + 1; i < heights.length - COLS - 1; i++) {
      if (roads[i] >= 40 || banks[i] <= 6 || i % COLS === 0 || i % COLS === COLS - 1) continue;
      path.push(i);
      if (roads[i] < 6) low[i] = high[i] = heights[i];
    }
    const east = STEP * 0.54, south = east * SOUTH_UNIT, diagonal = Math.hypot(east, south);
    const spread = (i: number, j: number, d: number) => {
      low[i] = Math.min(low[i], low[j] + d);
      high[i] = Math.max(high[i], high[j] - d);
    };
    for (const s of [1, -1, 1, -1]) {
      for (let k = s > 0 ? 0 : path.length - 1; k >= 0 && k < path.length; k += s) {
        const i = path[k], row = i - s * COLS;
        spread(i, i - s, east);
        spread(i, row, south);
        spread(i, row - 1, diagonal);
        spread(i, row + 1, diagonal);
      }
    }
    const landings: { x: number; v: number; width: number; h: number }[] = [];
    for (const p of crossings) {
      if (p.kind === 'bridge') continue;
      for (const side of [-1, 1]) {
        let d = p.span;
        if (p.kind === 'ford') {
          // 从岸上向水面找第一块踏石，岛屿不会被误认为岸线。
          while (d > 0 && this.bank(p.x + d * side, axis(p, p.x + d * side)) > 0) d--;
        }
        const x = p.x + d * side;
        landings.push({ x, v: axis(p, x), width: p.width, h: this.deck(p, x) });
      }
    }
    for (const i of path) {
      if (!Number.isFinite(low[i])) continue;
      const x = LEFT + i % COLS * STEP, v = TOP + Math.floor(i / COLS) * STEP;
      let grade = (low[i] + high[i]) * 0.5;
      // 陆路向索桥锚桩和浅滩石岸收束，不能在接坡之后再形成一道陡坎。
      for (const p of landings) {
        const dx = x - p.x, dz = Math.max(Math.abs(v - p.v) - p.width, 0) * SOUTH_UNIT;
        if (Math.max(Math.abs(dx), dz) * 0.53 + p.h >= grade) continue;
        grade = Math.min(grade, p.h + Math.hypot(dx, dz) * 0.53);
      }
      // 南部的道路距离表只覆盖离路心 24 以内的区域，混合必须在这之前收口。
      const edge = 24 + 16 * smooth(345, 295, v);
      heights[i] += (grade - heights[i]) * smooth(edge, 16, roads[i]) * smooth(6, 16, banks[i]);
    }
    // 斜穿河岸的车道会在低的一侧汇入浅水，横向收坡时保留岸线和踏石的高度。
    for (let pass = 0; pass < 2; pass++) {
      low.set(heights);
      for (const i of path) {
        if (banks[i] > 27 || roads[i] > 24) continue;
        const local = (low[i - 1] + low[i + 1] + low[i - COLS] + low[i + COLS]) * 0.25;
        const weight = smooth(27, 15, banks[i]) * smooth(24, 14, roads[i]);
        heights[i] += (local - heights[i]) * 0.72 * weight;
      }
    }
  }

  private cutStairs(x: number, v: number, w: number, run: number) {
    const high = this.ground(x, v) + (w > 80 ? 11 : 5) + 0.1;
    const low = Math.min(high - 1.5, this.ground(x, v + run) + 0.22);
    const width = Math.min(w * 0.49, 38), start = v + 4 / SOUTH_UNIT, end = v + run;
    this.approaches.push({ x, start, end, width, high, low });
    // 路基略低于每级踏面，两侧回填成坡，台顶和尽头的原始高程留作锚点。
    for (let j = Math.ceil((start - TOP) / STEP); j <= (end + 9 - TOP) / STEP; j++) {
      const z = TOP + j * STEP;
      const f = clamp((z - start) / (end - start));
      const grade = high + (low - high) * f - 0.84;
      for (let k = Math.floor((x - 56 - LEFT) / STEP); k <= (x + 56 - LEFT) / STEP; k++) {
        const i = j * COLS + k;
        const weight = smooth(24, 4, Math.abs(LEFT + k * STEP - x) - width / 2)
          * smooth(v + 4, start + 8, z) * smooth(end + 9, end - 3, z);
        this.heights[i] += (grade - this.heights[i]) * weight;
      }
    }
  }

  ground(x: number, v: number) { return sampleGrid(this.heights, x, v); }
  bank(x: number, v: number) { return sampleGrid(this.banks, x, v); }
  road(x: number, v: number) { return sampleGrid(this.roads, x, v); }

  deck(p: Crossing, x: number) {
    if (p.kind === 'bridge') return bridge.deck(x);
    const f = Math.abs(x - p.x) / p.span;
    if (p.kind === 'rope') return 190 + 9 * f;
    return Math.max(0.6, this.ground(x, axis(p, x))) + 0.3;
  }

  walk(x: number, v: number) {
    const h = this.ground(x, v);
    for (const p of crossings) {
      if (Math.abs(x - p.x) <= p.span && Math.abs(v - axis(p, x)) <= p.width) {
        return Math.max(h, this.deck(p, x));
      }
    }
    // 部队横过窄轨时脚底沿道床抬起，在银矿架空段取栈台高度。
    for (const pit of pits) {
      const dx = x - pit.x, z = (v - pit.v) * SOUTH_UNIT;
      if (Math.abs(dx) > 100 || z < 0 || z > pit.lead + pit.radius + 11) continue;
      const d = fromTrack(pit, dx, z);
      if (d < 10) {
        const rail = this.ground(pit.x, pit.v) + bedGrade(pit, dx, z) + railHead;
        return h + Math.max(0, rail - h) * smooth(10, 6, d);
      }
    }
    for (const a of this.approaches) {
      if (v < a.start || v >= a.end || Math.abs(x - a.x) > a.width / 2) continue;
      const count = stairCount(a.high - a.low, (a.end - a.start) * SOUTH_UNIT);
      const step = Math.floor((v - a.start) * count / (a.end - a.start));
      return a.high + (a.low - a.high) * step / count;
    }
    return h;
  }
}
