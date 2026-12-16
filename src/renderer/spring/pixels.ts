/** 场景底稿用整数像素作画。色值写成 0xRRGGBB，留空位置透明，绘制过程不消耗战斗随机数。 */
export type Point = [number, number];

export const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function mix(a: number, b: number, t: number): number {
  t = clamp(t);
  const s = 1 - t;
  return (((a >> 16) * s + (b >> 16) * t + 0.5) << 16) |
    ((((a >> 8) & 255) * s + ((b >> 8) & 255) * t + 0.5) << 8) |
    ((a & 255) * s + (b & 255) * t + 0.5) | 0;
}

export function ramp(colors: number[], t: number) {
  const value = clamp(t) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(value));
  return mix(colors[i], colors[i + 1], value - i);
}

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** 确定性的连续明暗块，供云层、远山和草被共用。 */
function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function wash(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y);
  const a = x - i, b = y - j;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

export class Ink {
  readonly data: Uint32Array;

  constructor(readonly width: number, readonly height: number) {
    this.data = new Uint32Array(width * height);
  }

  at(x: number, y: number) {
    x = Math.min(this.width - 1, Math.max(0, Math.round(x)));
    y = Math.min(this.height - 1, Math.max(0, Math.round(y)));
    return this.data[y * this.width + x] & 0xffffff;
  }

  dot(x: number, y: number, color: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) this.data[y * this.width + x] = color | 0xff000000;
  }

  /** 独立图层的直通透明度，写入画布时再由渲染器处理预乘。 */
  veil(x: number, y: number, color: number, opacity: number) {
    this.data[y * this.width + x] = (color & 0xffffff) | (Math.round(255 * clamp(opacity)) << 24);
  }

  rect(x: number, y: number, w: number, h: number, color: number) {
    x = Math.round(x);
    y = Math.round(y);
    const x0 = Math.max(x, 0), x1 = Math.min(x + Math.round(w), this.width);
    const bottom = Math.min(y + Math.round(h), this.height);
    if (x0 >= x1) return;
    for (let row = Math.max(y, 0); row < bottom; row++) {
      this.data.fill(color | 0xff000000, row * this.width + x0, row * this.width + x1);
    }
  }

  oval(x: number, y: number, rx: number, ry: number, color: number) {
    for (let j = -Math.floor(ry); j <= ry; j++) {
      const r = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2));
      this.rect(x - r, y + j, r * 2 + 1, 1, color);
    }
  }

  line(x: number, y: number, endX: number, endY: number, c: number) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(endX - x), Math.abs(endY - y))));
    for (let i = 0; i <= n; i++) this.dot(x + (endX - x) * i / n, y + (endY - y) * i / n, c);
  }

  poly(vertices: Point[], color: number) {
    const ys = vertices.map(p => p[1]);
    const end = Math.min(this.height, Math.ceil(Math.max(...ys)));
    for (let y = Math.max(0, Math.ceil(Math.min(...ys))); y < end; y++) {
      const cuts: number[] = [];
      for (let i = 0; i < vertices.length; i++) {
        const [ax, ay] = vertices[i], [bx, by] = vertices[(i + 1) % vertices.length];
        if ((ay <= y && by > y) || (ay > y && by <= y)) cuts.push(ax + (bx - ax) * (y - ay) / (by - ay));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const left = Math.round(cuts[i]);
        this.rect(left, y, Math.round(cuts[i + 1]) - left + 1, 1, color);
      }
    }
  }

  rgba() {
    const pixels = new Uint8ClampedArray(this.data.length * 4);
    for (let i = 0; i < this.data.length; i++) {
      const c = this.data[i];
      pixels[4 * i] = (c >> 16) & 255;
      pixels[4 * i + 1] = (c >> 8) & 255;
      pixels[4 * i + 2] = c & 255;
      pixels[4 * i + 3] = c >>> 24;
    }
    return pixels;
  }
}
