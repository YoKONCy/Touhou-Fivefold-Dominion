import { clamp, wash } from '../spring/pixels';
import { rayIndex, rayOffset, valleyRays, worldRays } from './sunlight';
import { WORLD } from '../../strategy/regions';
import { WIDTH as W, HEIGHT as H, smooth } from './relief';

// 实时画布使用与 ImageData 字节顺序相同的颜色，底稿的颜色仍按 RGB 书写。
export const packed = (rgb: number) => 0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255);

export function blend(a: number, b: number, opacity: number) {
  const n = (clamp(opacity) * 256) | 0, m = 256 - n;
  return 0xff000000 | ((((a & 0xff00ff) * m + (b & 0xff00ff) * n) >>> 8) & 0xff00ff) |
    ((((a & 0xff00) * m + (b & 0xff00) * n) >>> 8) & 0xff00);
}

// 阵风前沿自西向东越过山谷，地势错落的两岸有少许迟滞。
export function wind(x: number, v: number, t: number) {
  const a = t - x * 0.009 - v * 0.0023;
  const gust = smooth(-0.42, 1.1, Math.sin(a * 0.91) + 0.49 * Math.sin(a * 1.67 + v * 0.017));
  return 0.21 + gust * 0.82 + (0.32 + gust * 0.32) * Math.sin(a * 3.15 + v * 0.027)
    + 0.23 * Math.sin(4.6 * a + x * 0.023);
}

// 低分辨率雾层只计算光色和透光率，像素画、枝叶与水面保留各自的原始分辨率。
export function skyLight(expanded = false) {
  const step = 8;
  const { west, north, east, south } = expanded ? WORLD : { west: 0, north: 0, east: W, south: H };
  const w = (east - west) / step, h = (south - north) / step;
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  const ctx = layer.getContext('2d')!;
  const buffer = new ImageData(w, h), pixels = new Uint32Array(buffer.data.buffer);
  const gaps = expanded ? worldRays : valleyRays, intensity = new Float32Array(gaps.length);
  const path = new Uint16Array(w * h), vapor = new Float32Array(w * h);
  const exposure = new Float32Array(w * h);
  for (let i = 0; i < path.length; i++) {
    const x = west + (i % w) * step, y = north + (i / w | 0) * step;
    path[i] = rayIndex(x, y);
    const spray = clamp(1 - ((x - 576) / 135) ** 2 - ((y - 257) / 103) ** 2);
    vapor[i] = (expanded ? 0.1 + smooth(845, -90, y) * 0.68 : smooth(660, 0, y) * 0.88) + spray * spray * 0.66;
  }

  let last = -1, dark = false;
  function update(t: number, night: boolean) {
    const tick = Math.floor(t * 14);
    if (last === tick && dark === night) return;
    last = tick;
    dark = night;
    // 山口限定光束的大方向，云隙和枝叶的开合只让局部光束偏转。
    for (let j = 0; j < gaps.length; j++) {
      const axis = j - rayOffset + H;
      const offset = 12 * Math.sin(t * 0.22) + 5 * Math.sin(t * 0.42 + axis * 0.016);
      const q = Math.min(gaps.length - 2, Math.max(0, j - offset)), k = Math.floor(q);
      const slit = gaps[k] + (gaps[k + 1] - gaps[k]) * (q - k);
      const passing = wash(axis / 67 - t * 0.29, 1.8 + t * 0.051);
      intensity[j] = slit * (0.34 + passing * 0.96 + 0.18 * wash(axis / 8, t * 0.48));
    }
    for (let i = 0; i < path.length; i++) {
      const x = west / 4 + (i % w) * 2, y = north / 4 + (i / w | 0) * 2;
      const cloud = 0.72 * wash(x / 48 - t * 0.104, y / 37 - t * 0.023)
        + 0.28 * wash(x / 18 - t * 0.26, y / 13 + t * 0.043);
      const sun = smooth(0.23, 0.74, cloud);
      const beam = intensity[path[i]] * (0.52 + 0.56 * sun);
      exposure[i] = clamp(0.35 + 0.65 * sun + 0.31 * beam);
      const mist = beam * (vapor[i] + 0.1);
      const direct = night ? mist * 0.24 + sun * 0.043 : mist * 0.29 + sun * 0.045;
      const shade = (night ? 0.19 : 0.22) * (1 - sun) * (1 - Math.min(1, beam));
      // 先叠冷色云影，再叠暖光。合并为一次透明度合成，避免明暗互相裁掉。
      const alpha = Math.min(0.62, direct) + shade * (1 - Math.min(0.62, direct));
      const color = blend(packed(night ? 0x080c29 : 0x1a2452), packed(night ? 0x75bcff : 0xffe6ad), direct / Math.max(0.001, alpha));
      pixels[i] = (color & 0xffffff) | ((alpha * 255 + 0.5) << 24);
    }
    ctx.putImageData(buffer, 0, 0);
  }

  function draw(out: CanvasRenderingContext2D) {
    const smoothing = out.imageSmoothingEnabled;
    out.imageSmoothingEnabled = true;
    out.drawImage(layer, west, north, east - west, south - north);
    out.imageSmoothingEnabled = smoothing;
  }
  function lightAt(x: number, y: number) {
    if (x < west || x >= east || y < north || y >= south) return 0.6;
    return exposure[((y - north) >> 3) * w + ((x - west) >> 3)];
  }
  return { update, draw, lightAt };
}

export type Sky = ReturnType<typeof skyLight>;
