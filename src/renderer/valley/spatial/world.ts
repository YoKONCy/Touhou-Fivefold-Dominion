import { smooth } from '../../../strategy/regions';
import type { GroundMark } from './soil';
import { unit, type Vec } from './camera';
import { Mesh, PaintBox, STRIDE, surface, WHITE } from './mesh';
import { COLS, LEFT, LENGTH, ROWS, SOUTH_UNIT, SPAN, STEP, TOP, Highlands, waterAt } from './terrain';

export type Category = 'earth' | 'water' | 'grove' | 'model' | 'detail';
export type Submit = (mesh: Mesh, group: Category) => void;

export type Lamp = { at: Vec; radius: number } & (
  | { kind?: 'hearth' | 'spirit' }
  | { kind: 'torch'; handle: Vec; seed: number; size: number }
);

export class Landscape {
  readonly paints = new PaintBox();
  readonly lights: Lamp[] = [];
  readonly marks: GroundMark[] = [];
  readonly chimneys: Vec[] = [];
  readonly maples: Vec[] = [];
  readonly wheels: Vec[] = [];
  readonly batches = new Map<Category, Map<number, Mesh>>();

  constructor(readonly heights: Highlands) {}

  // 贴地暗部只烘焙一次，树和楼阁转动的日影仍由光源深度决定。
  root(x: number, v: number, rx: number, rv: number, strength: number, litter = 0, square = false) {
    this.marks.push({ x, v, rx, rv, strength, litter, square });
  }

  block(x: number, v: number, group: Category = 'model') {
    let layer = this.batches.get(group);
    if (!layer) this.batches.set(group, layer = new Map());
    const key = Math.floor(x / 192) + 64 * Math.floor(v / 144);
    let mesh = layer.get(key);
    if (!mesh) layer.set(key, mesh = new Mesh());
    return mesh;
  }

  flush(submit: Submit, finish?: (mesh: Mesh) => void) {
    for (const [category, layer] of this.batches) {
      for (const [key, mesh] of layer) {
        finish?.(mesh);
        if (mesh.size) submit(mesh, category);
        // 上传后即释放分块引用，避免在内存中同时展开全图的树冠。
        layer.delete(key);
      }
    }
    this.batches.clear();
  }
}

// 全图索引共用同一批顶点。两块地的公共边是否保留中点仅由边上三个高度决定，
// 不会因相邻分块的坡度和细节不同而开缝。过岸处保留原始细分。
function distant(mesh: Mesh, land: Highlands, left: number, top: number, width: number, height: number) {
  if (width % 2 || height % 2) return;
  mesh.coarse = mesh.size;
  const stride = width + 1;
  const split = (a: number, b: number) => {
    const mid = (a + b) / 2;
    const x = left + mid % stride, y = top + Math.floor(mid / stride);
    return land.banks[y * COLS + x] < 9 ||
      Math.abs(mesh.data[mid * STRIDE + 1] - (mesh.data[a * STRIDE + 1] + mesh.data[b * STRIDE + 1]) / 2) > 0.82;
  };
  for (let row = 0; row < height; row += 2) {
    for (let col = 0; col < width; col += 2) {
      const a = row * stride + col, b = a + stride * 2, c = b + 2, d = a + 2, m = a + stride + 1;
      const ab = split(a, b), bc = split(b, c), cd = split(c, d), da = split(d, a);
      if (ab && bc && cd && da) {
        for (let j = 0; j < 4; j++) {
          const i = a + (j % 2) + (j >> 1) * stride;
          mesh.tri(i, i + stride, i + 1);
          mesh.tri(i + 1, i + stride, i + stride + 1);
        }
        continue;
      }
      if (!ab && !bc && !cd && !da && !split(b, d)) {
        mesh.tri(a, b, d);
        mesh.tri(b, c, d);
        continue;
      }
      for (let side = 0; side < 4; side++) {
        const i = side === 0 ? a : side === 1 ? b : side === 2 ? c : d;
        const j = side === 0 ? b : side === 1 ? c : side === 2 ? d : a;
        if (side === 0 ? ab : side === 1 ? bc : side === 2 ? cd : da) {
          mesh.tri(i, (i + j) / 2, m);
          mesh.tri((i + j) / 2, j, m);
        } else mesh.tri(i, j, m);
      }
    }
  }
}

// 山体与水底连续。水只在穿过岸线的格子上另铺一层，透明度由水底到水面的真实间距决定。
export function relief(land: Highlands, submit: Submit) {
  const size = 32, { heights, banks } = land;
  const stone = new Mesh(), river = new Mesh();
  const waterIndices = new Int32Array((size + 1) ** 2);
  const floor = (i: number) => heights[i] - smooth(1, -22, banks[i]) * 8;
  for (let top = 0; top < ROWS - 1; top += size) {
    for (let left = 0; left < COLS - 1; left += size) {
      const width = Math.min(size, COLS - 1 - left), height = Math.min(size, ROWS - 1 - top);
      stone.clear();
      river.clear();
      waterIndices.fill(-1);
      for (let j = top; j <= top + height; j++) {
        for (let k = left; k <= left + width; k++) {
          const i = j * COLS + k;
          const west = floor(i - +(k > 0)), east = floor(i + +(k < COLS - 1));
          const north = floor(i - COLS * +(j > 0)), south = floor(i + COLS * +(j < ROWS - 1));
          const n = unit([west - east, 2 * STEP, (north - south) / SOUTH_UNIT]);
          const h = floor(i), x = LEFT + k * STEP, v = TOP + j * STEP;
          const ao = Math.round(255 - 69 * smooth(0.4, 13, (west + east + north + south) / 4 - h));
          // 红通道保存凹处遮蔽，绿通道留出车辙和路肩，陡峭山道仍能看清路面。
          const stoneWeight = Math.round(255 * smooth(10, 18, land.roads[i]));
          stone.vertex(x, h, v * SOUTH_UNIT, n, (x - LEFT + 0.5) / SPAN, (v - TOP + 0.5) / LENGTH,
            (ao << 16) | (stoneWeight << 8), surface.ground);
        }
      }
      // 只为触及水域的三角形分配顶点。远处旱地的水位分区不会影响可见河段的反射平面。
      const waterPoint = (slot: number, i: number) => {
        if (waterIndices[slot] >= 0) return waterIndices[slot];
        const x = LEFT + (i % COLS) * STEP, v = TOP + Math.floor(i / COLS) * STEP;
        const h = waterAt(x, v);
        const n = unit([0, STEP * 2 * SOUTH_UNIT, waterAt(x, v - STEP) - waterAt(x, v + STEP)]);
        return waterIndices[slot] = river.vertex(x, h + 0.16, v * SOUTH_UNIT, n, banks[i], h, WHITE, surface.water);
      };
      for (let j = 0; j < height; j++) {
        for (let k = 0; k < width; k++) {
          const a = j * (width + 1) + k, c = a + width + 1;
          stone.tri(a, c, a + 1);
          stone.tri(a + 1, c, c + 1);
          const i = (top + j) * COLS + left + k;
          if (Math.min(banks[i], banks[i + 1], banks[i + COLS], banks[i + COLS + 1]) > 1) continue;
          const ne = waterPoint(a + 1, i + 1), sw = waterPoint(c, i + COLS);
          river.tri(waterPoint(a, i), sw, ne);
          river.tri(ne, sw, waterPoint(c + 1, i + COLS + 1));
        }
      }
      distant(stone, land, left, top, width, height);
      submit(stone, 'earth');
      if (river.size) submit(river, 'water');
    }
  }
}
