import { Ink, mix, randomStream } from '../../spring/pixels';
import { brushGround, brushMargin } from '../groundBrush';
import { paintSurface } from '../materials';
import { COLS, LEFT, LENGTH, ROWS, SPAN, STEP, TOP, type Survey } from './terrain';

export interface GroundMark {
  x: number;
  v: number;
  rx: number;
  rv: number;
  strength: number;
  litter: number;
  square: boolean;
}

export interface SoilJob {
  soil: Survey;
  stride: number;
  marks: GroundMark[];
}

// 贴图在水平面展开。近处保留细草和车辙，远处用同一份底稿的缩小层级。
// 以条带为单位生成，画笔跨过接缝时取两侧同一份高度、土地用途和随机数。
export function soilStrip({ soil, stride, marks }: SoilJob, row: number, rows: number, out: Uint8Array) {
  const pad = stride === 1 ? brushMargin : 0;
  const width = SPAN / stride + pad * 2, height = rows + 2 * pad, count = width * height;
  const picture = new Ink(width, height);
  const ground = new Uint8Array(count), materials = new Uint8Array(count);
  const south = new Int16Array(count), bank = new Int16Array(count), road = new Uint8Array(count);
  const { heights, banks, roads, fields } = soil;
  const tone = { ground: 0, material: 0 };
  const left = LEFT - pad * stride, top = TOP + (row - pad) * stride;
  for (let y = 0, k = 0; y < height; y++) {
    const v = top + stride * y;
    const sy = Math.max(0, Math.min(ROWS - 1, (v - TOP) / STEP)), j = Math.min(ROWS - 2, Math.floor(sy));
    const b = sy - j;
    const rand = randomStream(v * 7977 + 453221);
    for (let u = 0; u < width; u++, k++) {
      const x = left + u * stride;
      const sx = Math.max(0, Math.min(COLS - 1, (x - LEFT) / STEP)), i = Math.min(COLS - 2, Math.floor(sx));
      const a = sx - i, index = i + j * COLS;
      const lerp = (values: Float32Array) => (1 - b) * ((1 - a) * values[index] + a * values[index + 1])
        + b * ((1 - a) * values[index + COLS] + a * values[index + COLS + 1]);
      const h = lerp(heights), rim = lerp(banks), path = lerp(roads);
      const dx = ((1 - b) * (heights[index + 1] - heights[index]) + b * (heights[index + COLS + 1] - heights[index + COLS])) / STEP;
      const dz = ((1 - a) * (heights[index] - heights[index + COLS]) + a * (heights[index + 1] - heights[index + COLS + 1])) / STEP;
      const grade = rim <= 0 ? dz : Math.max(Math.abs(dz), Math.abs(dx) * 0.86);
      const c = paintSurface(tone, x, v - h, v, h, h, grade, dx, rim, path,
        !!fields[index + +(a >= 0.5) + COLS * +(b >= 0.5)], true, true, rand);
      picture.data[k] = c | 0xff000000;
      ground[k] = tone.ground;
      materials[k] = tone.material;
      south[k] = v;
      bank[k] = Math.round(rim);
      road[k] = Math.round(path);
    }
  }
  if (pad) brushGround({ picture, ground, materials, south, bank, road }, left, top);
  for (const mark of marks) {
    const { x, v, rx, rv, litter, square } = mark;
    if (v + rv < top || v - rv >= top + height * stride) continue;
    const x0 = Math.max(pad, Math.ceil((x - rx - left) / stride)), x1 = Math.min(width - pad - 1, Math.floor((x + rx - left) / stride));
    const y0 = Math.max(pad, Math.ceil((v - rv - top) / stride)), y1 = Math.min(height - pad - 1, Math.floor((v + rv - top) / stride));
    for (let j = y0; j <= y1; j++) {
      const b = (top + j * stride - v) / rv;
      for (let i = x0; i <= x1; i++) {
        const a = (left + i * stride - x) / rx;
        const d = square ? Math.max(a * a, b * b) : a * a + b * b;
        if (d > 1) continue;
        const index = j * width + i;
        const value = picture.data[index], weight = (1 - d) * (square ? 1 : 1 - d);
        const shade = Math.max(112, Math.round((value >>> 24) * (1 - mark.strength * weight)));
        let color = value & 0xffffff;
        if (litter && bank[index] > 4 && road[index] > 11) {
          const t = Math.imul(left + i * stride, 16523471) ^ Math.imul(top + j * stride, 96174317);
          const seed = (Math.imul(t ^ (t >>> 11), 1442695041) >>> 0) / 4294967296;
          color = mix(color, litter, seed < 0.14 * (1.0 - d) ? 0.86 : weight * 0.14);
        }
        picture.data[index] = (shade << 24) | color;
      }
    }
  }
  for (let y = 0, offset = row * (width - 2 * pad) * 4; y < rows; y++) {
    for (let i = pad + (y + pad) * width, end = i + width - 2 * pad; i < end; i++) {
      const c = picture.data[i];
      out[offset++] = c >> 16;
      out[offset++] = c >> 8;
      out[offset++] = c;
      out[offset++] = c >>> 24;
    }
  }
}

export function soilBytes(stride: number) {
  return new Uint8Array(SPAN * LENGTH * 4 / (stride * stride));
}

export function bakeSoil(job: SoilJob) {
  const bytes = soilBytes(job.stride);
  const height = LENGTH / job.stride;
  for (let row = 0; row < height; row += 128) soilStrip(job, row, Math.min(128, height - row), bytes);
  return bytes;
}
