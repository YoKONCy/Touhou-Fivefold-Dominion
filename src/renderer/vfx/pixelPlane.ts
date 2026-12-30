import { createFrame, painterFor, type PixelFxFrame, type PixelFxPainter } from 'pixelfx';

// 只标记真正落笔的行。直接写入光缓冲的暗影特效只会减弱已有的光，不会产生新像素。
export class PixelPlane {
  readonly frame: PixelFxFrame;
  readonly left: Int32Array;
  readonly end: Int32Array;

  constructor(width: number, height: number) {
    this.frame = createFrame(width, height);
    this.left = new Int32Array(height).fill(width);
    this.end = new Int32Array(height);
    // pixelfx 按帧对象复用画笔。只接管这张零偏移画布的写入，不改变全局画笔和局部坐标变换。
    const pen = painterFor(this.frame) as StagePen;
    const { put } = pen;
    const plane = this;
    pen.put = function (x, y, c, alpha) {
      if (c && x >= 0 && x < width && y >= 0 && y < height) {
        plane.include(y, x, x + 1);
        put.call(this, x, y, c, alpha);
      }
    };
    pen.add = function (x, y, c, k = 1) {
      const gain = k * this.fade * this.lightK;
      if (gain <= 0.004 || x < 0 || x >= width || y < 0 || y >= height) return;
      plane.include(y, x, x + 1);
      brighten(plane.frame.light, y * width + x, c, gain);
    };
    pen.blendPx = function (x, y, c, alpha) {
      const a = alpha * this.fade;
      if (!c || a <= 0.004 || x < 0 || x >= width || y < 0 || y >= height) return;
      plane.include(y, x, x + 1);
      const i = y * width + x;
      const dst = plane.frame.color[i];
      // 雾气、圣光等大面积透明叠色。空白处直接写入，重叠处保留原先的透明度。
      const out = a + (dst >>> 24) / 255 * (1 - a);
      const rgb = dst ? mixRgb(c, dst, a / out) : c & 0xffffff;
      plane.frame.color[i] = ((out * 255) << 24) | rgb;
    };
    pen.glow = function (x, y, radius, c, intensity = 0.5) {
      plane.radial(this, x, y, 0, radius, c, intensity);
    };
    pen.glowRing = function (x, y, ring, radius, c, intensity = 0.5) {
      plane.radial(this, x, y, ring, radius, c, intensity);
    };
    pen.glowLine = function (x0, y0, x1, y1, radius, c, intensity = 0.5) {
      const peak = intensity * this.fade * this.lightK;
      if (!(radius >= 1 && radius <= 4096 && intensity > 0.004 && peak > 0.004 &&
        Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1)) <= 4096)) return;
      const ax = this.toX(x0, y0) - 0.5, ay = this.toY(x0, y0) - 0.5;
      const bx = this.toX(x1, y1) - 0.5, by = this.toY(x1, y1) - 0.5;
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      if (!len2) return plane.radial(this, x0, y0, 0, radius, c, intensity);
      // 逐行取直线光带与端点包围盒的交集。斜穿战场的细光束只遍历靠近射线的像素。
      const reach = radius * (1 - Math.sqrt(0.004 / peak));
      const left = Math.max(0, Math.ceil(Math.min(ax, bx) - reach));
      const right = Math.min(width - 1, Math.floor(Math.max(ax, bx) + reach));
      const top = Math.max(0, Math.ceil(Math.min(ay, by) - reach));
      const bottom = Math.min(height - 1, Math.floor(Math.max(ay, by) + reach));
      const half = dy ? reach * Math.sqrt(len2) / Math.abs(dy) : Infinity;
      for (let row = top; row <= bottom; row++) {
        const ry = row - ay, cx = dy ? ax + ry * dx / dy : ax;
        const first = Math.max(left, Math.ceil(cx - half));
        const last = Math.min(right, Math.floor(cx + half));
        if (first > last) continue;
        plane.include(row, first, last + 1);
        for (let col = first; col <= last; col++) {
          const rx = col - ax;
          const u = Math.max(0, Math.min(1, (rx * dx + ry * dy) / len2));
          const d2 = (dx * u - rx) ** 2 + (dy * u - ry) ** 2;
          if (d2 >= reach * reach) continue;
          const falloff = 1 - Math.sqrt(d2) / radius;
          brighten(plane.frame.light, row * width + col, c, falloff * falloff * peak);
        }
      }
    };
  }

  private radial(pen: StagePen, x: number, y: number, ring: number, radius: number, c: number, intensity: number) {
    if (!(radius >= 1 && radius <= 4096 && Math.abs(ring) <= 4096 && intensity > 0.004 &&
          Math.abs(x) <= 4096 && Math.abs(y) <= 4096)) return;
    const cx = pen.toX(x, y) - 0.5, cy = pen.toY(x, y) - 0.5;
    const peak = intensity * pen.fade * pen.lightK;
    if (!(peak > 0.004) || !Number.isFinite(cx) || !Number.isFinite(cy)) return;
    // 反推画笔亮度下限对应的内外圆，冲击波只需遍历两侧发光的弧段。
    const reach = radius * (1 - Math.sqrt(0.004 / peak));
    const outer = ring + reach, inner2 = Math.max(0, ring - reach) ** 2;
    const bottom = Math.min(this.frame.h - 1, Math.floor(cy + outer));
    for (let row = Math.max(0, Math.ceil(cy - outer)); row <= bottom; row++) {
      const dy2 = (row - cy) ** 2;
      const half = Math.sqrt(Math.max(0, outer * outer - dy2));
      const start = Math.max(0, Math.ceil(cx - half));
      const end = Math.min(this.frame.w, Math.floor(cx + half) + 1);
      if (start >= end) continue;
      if (dy2 < inner2) {
        const gap = Math.sqrt(inner2 - dy2);
        this.lightSpan(row, start, Math.min(end, Math.ceil(cx - gap)), cx, dy2, ring, radius, c, peak);
        this.lightSpan(row, Math.max(start, Math.floor(cx + gap) + 1), end, cx, dy2, ring, radius, c, peak);
      } else {
        this.lightSpan(row, start, end, cx, dy2, ring, radius, c, peak);
      }
    }
  }

  private lightSpan(row: number, start: number, end: number, cx: number, dy2: number,
    ring: number, radius: number, c: number, peak: number) {
    if (start >= end) return;
    this.include(row, start, end);
    const { light, w } = this.frame;
    for (let col = start, i = row * w + start; col < end; col++, i++) {
      const falloff = 1 - Math.abs(Math.sqrt((col - cx) ** 2 + dy2) - ring) / radius;
      brighten(light, i, c, falloff * falloff * peak);
    }
  }

  include(y: number, start: number, end: number) {
    if (start < this.left[y]) this.left[y] = start;
    if (end > this.end[y]) this.end[y] = end;
  }

  clear() {
    const { w, h, color, light } = this.frame;
    for (let y = 0; y < h; y++) {
      if (!this.end[y]) continue;
      const a = y * w + this.left[y], b = y * w + this.end[y];
      color.fill(0, a, b);
      light.fill(0, a, b);
      this.left[y] = w;
      this.end[y] = 0;
    }
  }
}

interface StagePen extends PixelFxPainter {
  fade: number;
  lightK: number;
  toX(x: number, y: number): number;
  toY(x: number, y: number): number;
  put(x: number, y: number, c: number, alpha?: number): void;
  add(x: number, y: number, c: number, k?: number): void;
  blendPx(x: number, y: number, c: number, alpha: number): void;
}

function brighten(light: Uint32Array, i: number, c: number, gain: number) {
  const before = light[i];
  const r = Math.min(255, (before & 255) + (c & 255) * gain);
  const g = Math.min(255, ((before >>> 8) & 255) + ((c >>> 8) & 255) * gain);
  const b = Math.min(255, ((before >>> 16) & 255) + ((c >>> 16) & 255) * gain);
  light[i] = 0xff000000 | (b << 16) | (g << 8) | r;
}

export function mixRgb(c: number, dst: number, weight: number) {
  const rest = 1 - weight;
  const r = (c & 255) * weight + (dst & 255) * rest;
  const g = ((c >>> 8) & 255) * weight + ((dst >>> 8) & 255) * rest;
  const b = ((c >>> 16) & 255) * weight + ((dst >>> 16) & 255) * rest;
  return (b << 16) | (g << 8) | r;
}
