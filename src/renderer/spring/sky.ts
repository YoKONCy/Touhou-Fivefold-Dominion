import { Ink, clamp, ramp, wash } from './pixels';
import { SUN } from './ridges';

/** 云纹只在卷轴末端过渡到下一幅的起点，过接缝时仍然保留完整的云头。 */
function rollingNoise(x: number, y: number, width: number, size: number) {
  const t = clamp(1 - (width - x) / (size * 2));
  const fade = t * t * (3 - 2 * t);
  return (1 - fade) * wash(x / size, y) + fade * wash((x - width) / size, y);
}

/** 高空绢云细而亮，低云的迎光边缘有一两像素的金线。 */
export function paintClouds(width: number, low: boolean) {
  const p = new Ink(width, 80);
  const palette = low ? [0xffedb1, 0xffb089, 0xde8791, 0xa36a8b] : [0xffeac0, 0xffbea4, 0xd98fa4];
  for (let y = 0; y < p.height; y++) {
    const v = low ? y : y * 2.2 + 125;
    for (let x = 0; x < width; x++) {
      const mass = rollingNoise(x, v / 12, width, 64) * 0.61 +
        rollingNoise(x, v / 5, width, 18) * 0.27 + rollingNoise(x, v / 2, width, 5) * 0.12;
      const density = clamp((mass - (low ? 0.52 : 0.48)) * 3.55);
      const edge = Math.round(density * 10) / 10;
      const col = ramp(palette, edge);
      const alpha = (low ? 0.83 : 0.53) * clamp(density * 5) * clamp((78 - y) / 18);
      p.veil(x, y, col, alpha);
    }
  }
  return p;
}

/** 从云层的不透明度取样。水平循环、纵向不重复，避免地面尽头出现接缝。 */
export function cover(map: Ink, x: number, y: number) {
  const row = Math.round(y);
  if (row < 0 || row >= map.height) return 0;
  const col = (Math.round(x) % map.width + map.width) % map.width;
  return (map.data[row * map.width + col] >>> 24) / 255;
}

/** 日面有面积。云掩住日轮的一部分时，阴影和光束随遮光比例一起变淡。 */
export function sunlight(high: Ink, low: Ink, highX: number, lowX: number) {
  let light = 0, samples = 0;
  for (let y = -10; y <= 10; y += 2) {
    for (let x = -10; x <= 10; x += 2) {
      if (x * x + y * y > 121) continue;
      samples++;
      light += (1 - cover(high, SUN.x + x - highX, SUN.y + y)) *
        (1 - cover(low, SUN.x + x - lowX, SUN.y + y));
    }
  }
  return light / samples;
}

export const GROUND_Y = 115;

/** 低云沿夕阳斜向投到地面，离山越远，云影越往左偏。九点半影只在制图时计算。 */
export function paintCloudShadow(low: Ink, height: number) {
  const shadow = new Ink(low.width / 2, (height - GROUND_Y) / 2);
  for (let y = 0; y < shadow.height; y++) {
    const v = y / shadow.height;
    for (let x = 0; x < shadow.width; x++) {
      const sx = x * 2 + v * 388, sy = v * low.height;
      let density = 0;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) density += cover(low, sx + i * 6, sy + j * 1.5);
      }
      shadow.veil(x, y, 0x161e46, density / 9 * clamp(v * 9));
    }
  }
  return shadow;
}

export function paintMist(width: number) {
  const mist = new Ink(width, 46);
  for (let y = 0; y < mist.height; y++) {
    for (let x = 0; x < width; x++) {
      const wisp = rollingNoise(x, y / 4 + 53, width, 52) * 0.76 +
        rollingNoise(x, y / 2, width, 23) * 0.24;
      mist.veil(x, y, 0xffdbb9, (wisp - 0.35) * Math.sin(y / 46 * Math.PI) * 0.77);
    }
  }
  return mist;
}

/** 用相对太阳的方向绘制渐扩的光柱，窄亮边夹在较宽的暖色散射带中。 */
export function paintSunbeams() {
  const p = new Ink(424, 248);
  for (let y = 0; y < p.height; y++) {
    const fade = clamp(y / 38) * (1 - y / p.height) ** 1.6;
    for (let x = 0; x < p.width; x++) {
      const slope = (x - 304) / (y + 1);
      const band = wash(slope * 5, 87) * 0.72 + wash(slope * 31, 13) * 0.28;
      const cone = clamp(1 - Math.abs(slope + 0.65) / 1.35);
      const edge = clamp(Math.min(x, p.width - 1 - x) / 44);
      p.veil(x, y, 0xffce79, (band - 0.36) * cone * edge * fade * 0.72);
    }
  }
  return p;
}
