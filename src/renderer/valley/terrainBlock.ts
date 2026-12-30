import { Ink, clamp, mix } from '../spring/pixels';
import { riverAt, terrainAt, trailDistance } from '../../strategy/regions';
import { brushGround, brushMargin, type GroundSheet } from './groundBrush';
import { paintSurface } from './materials';
import { surfaceBank, surfaceHeight } from './groundProfile';
import { aerialColor, illuminate, SURFACE } from './sunlight';

export interface BlockArea {
  x: number; y: number; w: number; h: number;
}
export interface BlockJob extends BlockArea { id: number }
export interface BlockResult {
  id: number;
  columns: number;
  rows: number;
  pixels: Uint32Array<ArrayBuffer>;
  moon: Uint32Array<ArrayBuffer>;
  water: Uint32Array<ArrayBuffer>;
  grass: Uint32Array<ArrayBuffer>;
}

const previewStep = 5;
const packed = (c: number) => 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16);

// 沿朝南的地表切片投影，计算每个像素实际可见的高程和材质。西侧留出山体投影所需的采样带。
function projectSurface(area: BlockJob, roads: Float32Array, draft: boolean): GroundSheet {
  const step = draft ? previewStep : 1;
  const pad = draft ? 0 : brushMargin;
  const west = area.x - pad, north = area.y - pad, w = area.w + pad * 2, h = area.h + pad * 2;
  const picture = new Ink(Math.ceil(w / step), Math.ceil(h / step)), n = picture.data.length;
  const ground = new Uint8Array(n), materials = new Uint8Array(n);
  const south = new Int16Array(draft ? 0 : n), bank = new Int16Array(south.length), road = new Uint8Array(south.length);
  const shadePad = draft ? 0 : 55;
  const width = Math.ceil(w / step) + shadePad + 2;
  const row = new Float32Array(width), previous = new Float32Array(width);
  const sun = new Float32Array(width);
  const banks = new Float32Array(width), paths = new Float32Array(width), fields = new Uint8Array(width);
  const first = north - (draft ? step : 24);
  // 高山只在北侧，南方地块无需遍历整条山脉的高度。
  const end = Math.max(Math.min(north + h + 520, 386), north + h + 166);
  const surface = { ground: 0, material: 0 };
  let noise = 0;
  const random = () => (noise = (Math.imul(1664525, noise) + 1013904223) >>> 0) / 4294967296;
  for (let v = first; v <= end; v += step) {
    const river = riverAt(v);
    for (let i = 0; i < width; i++) {
      const x = west + (i - 1 - shadePad) * step, d = trailDistance(roads, x, v);
      const sample = terrainAt(x, v, d, river);
      const bank = surfaceBank(x, v, sample.bank);
      row[i] = surfaceHeight(x, v, d, sample.height, bank);
      paths[i] = d;
      fields[i] = +sample.field;
      banks[i] = bank;
    }
    if (v !== first) {
      let last = 0;
      for (let i = 0; i < width - 1; i++) {
        const u = (i - 1 - shadePad) * step, x = west + u;
        const b = row[i], a = previous[i];
        const old = sun[i];
        sun[i] = Math.max(b, (x % 3 === 0 ? last : sun[i - 1] || 0) - 0.86 * step);
        last = old;
        if (u < 0) continue;
        const y0 = Math.round(v - step - a), y1 = Math.round(v - b);
        if (y1 <= y0 || y1 < north || y0 >= north + h - 1) continue;
        const slope = (a - b) / step, dx = (row[i + 1] - row[i - 1]) / step;
        const shade = clamp((sun[i] - b) / 12);
        const begin = north + Math.max(0, Math.ceil((y0 + 1 - north) / step)) * step;
        const stop = Math.min(north + h - 1, y1);
        for (let y = begin; y <= stop; y += step) {
          const s = v - (y1 - y) / (y1 - y0) * step;
          const k = (y - north) / step * picture.width + u / step;
          noise = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
          let color = paintSurface(surface, x, y, v, s - y, b, slope, dx, banks[i], paths[i], !!fields[i],
            true, true, random);
          const m = surface.material;
          if (shade) color = mix(color, 0x222445, shade * (m === SURFACE.solid ? 0.46 : 0.2));
          picture.data[k] = color;
          materials[k] = m;
          if (!draft) {
            ground[k] = surface.ground;
            south[k] = Math.round(s);
            bank[k] = Math.round(banks[i]);
            road[k] = Math.round(paths[i]);
          }
        }
      }
    }
    previous.set(row);
  }
  return { picture, materials, ground, south, bank, road };
}

export function paintBlock(area: BlockJob, roads: Float32Array, draft = false): BlockResult {
  const { id, x, y } = area;
  const pad = draft ? 0 : brushMargin;
  const layer = projectSurface(area, roads, draft);
  const { picture, materials } = layer;
  const { water, grass } = draft ? { water: new Uint32Array(), grass: new Uint32Array() }
    : brushGround(layer, x - pad, y - pad);
  const columns = picture.width - 2 * pad, rows = picture.height - 2 * pad;
  const pixels = new Uint32Array(columns * rows), moon = new Uint32Array(pixels.length);
  const pitch = draft ? previewStep : 1;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const u = x + i * pitch, v = y + j * pitch, k = (j + pad) * picture.width + i + pad;
      const mat = materials[k], color = aerialColor(picture.data[k] & 0xffffff, u, v, true);
      const index = j * columns + i;
      pixels[index] = packed(illuminate(u, v, color, mat, 0, false, true, true));
      moon[index] = packed(illuminate(u, v, color, mat, 0, true, true, true));
    }
  }
  return { id, columns, rows, pixels, moon, water, grass };
}
