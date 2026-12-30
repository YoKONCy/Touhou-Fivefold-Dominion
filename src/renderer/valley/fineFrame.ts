import { aerialColor, GROUND, SURFACE, type Scene } from './paint';
import type { lighting } from './light';
import { WIDTH as W, HEIGHT as H } from './relief';
import { blend, packed } from './weather';

const stride = W * 2;
const address = (k: number) => (k % W) * 2 + Math.floor(k / W) * stride * 2;

// 静态物件逐笔烘焙昼夜色。整块同色的区域由底图承担，只留瓦线、花纹和轮廓。
export function bakeDetails(scene: Scene, tint: ReturnType<typeof lighting>) {
  const rows = new Uint32Array(scene.details.size * 5);
  let cursor = 0;
  for (const [k, colors] of scene.details) {
    const onDeck = scene.ground[k] === GROUND.bridge;
    const x = k % W, y = Math.floor(k / W);
    rows[cursor++] = k;
    for (const color of colors) {
      rows[cursor++] = packed(tint(x, y, onDeck ? color & 0xffffff : aerialColor(color & 0xffffff, x, y, scene.expanded), SURFACE.solid));
    }
  }
  return rows.subarray(0, cursor);
}

// 行军、地形、河流仍在世界坐标上结算。人物与近景在每格的四个子像素上叠画。
// 后续若有格线、马车或标记覆盖同一格，以新写入的颜色为准。
export class FineFrame {
  private image = new ImageData(stride, H * 2);
  private fine = new Uint32Array(this.image.data.buffer);
  private reference = new Uint32Array(W * H);
  readonly pixels = new Uint32Array(W * H);
  private viewport = { x0: 0, x1: W, y0: 0, y1: H };

  bounds = this.viewport;
  distant = false;
  private compactTrees = false;

  view(x: number, y: number, rx: number, ry: number, pixelScale: number) {
    // 缩放过渡带保留上一档，避免在触控缩放边界来回切换。
    this.compactTrees = pixelScale < (this.distant ? 1.55 : 1.4);
    this.viewport = {
      x0: Math.max(0, Math.floor(x - rx) - 2), x1: Math.min(W, Math.ceil(x + rx) + 2),
      y0: Math.max(0, Math.floor(y - ry) - 2), y1: Math.min(H, Math.ceil(y + ry) + 2),
    };
  }

  // 镜头移动时先用预绘的边沿，走出边沿才提前重绘环境。
  needsPaint() {
    const { x0, x1, y0, y1 } = this.viewport, b = this.bounds;
    return this.compactTrees !== this.distant || x0 < b.x0 || x1 > b.x1 || y0 < b.y0 || y1 > b.y1;
  }

  visible(x: number, y: number, w: number, h: number) {
    const { x0, x1, y0, y1 } = this.bounds;
    return x + w >= x0 && x < x1 && y + h >= y0 && y < y1;
  }

  begin(base: Uint32Array, rows: Uint32Array) {
    const { reference, fine, pixels } = this;
    const { x0, x1, y0, y1 } = this.viewport;
    this.distant = this.compactTrees;
    this.bounds = {
      x0: Math.max(0, x0 - 48), x1: Math.min(W, x1 + 48),
      y0: Math.max(0, y0 - 48), y1: Math.min(H, y1 + 48),
    };
    pixels.set(base);
    reference.fill(0);
    for (let i = 0; i < rows.length; i += 5) {
      const k = rows[i];
      if (k < this.bounds.y0 * W || k >= this.bounds.y1 * W || k % W < this.bounds.x0 || k % W >= this.bounds.x1) continue;
      const u = address(k);
      reference[k] = base[k];
      fine[u] = rows[i + 1];
      fine[u + 1] = rows[i + 2];
      fine[u + stride] = rows[i + 3];
      fine[u + stride + 1] = rows[i + 4];
    }
  }

  dot(x: number, y: number, color: number, opacity = 1) {
    const k = (x >> 1) + (y >> 1) * W;
    const { fine, pixels, reference } = this;
    if (!reference[k] || reference[k] !== pixels[k]) {
      const q = (x & ~1) + (y & ~1) * stride;
      fine[q] = fine[q + 1] = fine[q + stride] = fine[q + stride + 1] = pixels[k];
    }
    const i = x + y * stride;
    const value = opacity >= 1 ? color : blend(fine[i], color, opacity);
    reference[k] = pixels[k] = fine[i] = value;
  }

  private resolve(x0: number, x1: number, y0: number, y1: number) {
    const { fine, pixels, reference } = this;
    for (let y = y0; y < y1; y++) {
      let u = y * stride * 2 + x0 * 2;
      for (let i = y * W + x0, end = y * W + x1; i < end; i++, u += 2) {
        const c = pixels[i];
        if (c !== reference[i]) fine[u] = fine[u + 1] = fine[u + stride] = fine[u + stride + 1] = c;
      }
    }
  }

  // 零散的行军、光标和路径只借用所覆盖的小块。画完还原底稿，下一帧连旧位置一起刷新。
  private readonly patches = new Map<number, Uint32Array>();
  private readonly pending = new Uint8Array(W / 32 * (H / 32));
  private readonly pool: Uint32Array[] = [];

  save(x: number, y: number, w: number, h: number) {
    if (!this.visible(x, y, w, h)) return;
    const { x0, x1, y0, y1 } = this.bounds;
    for (let j = Math.max(y, y0) >> 5; j * 32 < Math.min(y + h, y1); j++) {
      for (let i = Math.max(x, x0) >> 5; i * 32 < Math.min(x + w, x1); i++) {
        const tile = j * (W / 32) + i;
        if (this.patches.has(tile)) continue;
        const buf = this.pool.pop() ?? new Uint32Array(32 * 32 * 6);
        this.patches.set(tile, buf);
        this.pending[tile] = 1;
        this.copy(tile, buf, false);
      }
    }
  }

  private copy(tile: number, buf: Uint32Array, restore: boolean) {
    const x = (tile % (W / 32)) * 32, y = Math.floor(tile / (W / 32)) * 32;
    const { pixels, reference, fine } = this;
    let n = 0;
    for (let j = y; j < y + 32; j++) {
      let u = j * stride * 2 + x * 2;
      for (let k = j * W + x, end = k + 32; k < end; k++, u += 2) {
        if (restore) {
          pixels[k] = buf[n++];
          reference[k] = buf[n++];
          fine[u] = buf[n++];
          fine[u + 1] = buf[n++];
          fine[u + stride] = buf[n++];
          fine[u + stride + 1] = buf[n++];
        } else {
          buf[n++] = pixels[k];
          buf[n++] = reference[k];
          buf[n++] = fine[u];
          buf[n++] = fine[u + 1];
          buf[n++] = fine[u + stride];
          buf[n++] = fine[u + stride + 1];
        }
      }
    }
  }

  present(ctx: CanvasRenderingContext2D, full: boolean) {
    const { x0, x1, y0, y1 } = this.bounds;
    if (full) {
      this.resolve(x0, x1, y0, y1);
      ctx.putImageData(this.image, 0, 0, x0 * 2, y0 * 2, (x1 - x0) * 2, (y1 - y0) * 2);
    } else {
      const cols = W / 32;
      for (let i = 0; i < this.pending.length;) {
        if (!this.pending[i]) { i++; continue; }
        const x = (i % cols) * 32, y = Math.floor(i / cols) * 32;
        let end = i + 1;
        while (end % cols && this.pending[end]) end++;
        const width = (end - i) * 32;
        this.resolve(x, x + width, y, y + 32);
        ctx.putImageData(this.image, 0, 0, x * 2, y * 2, width * 2, 64);
        i = end;
      }
    }
    this.pending.fill(0);
    for (const [tile, buf] of this.patches) {
      this.copy(tile, buf, true);
      this.pending[tile] = 1;
      this.pool.push(buf);
    }
    this.patches.clear();
  }
}
