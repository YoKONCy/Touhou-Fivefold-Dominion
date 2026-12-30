import { clamp, mix, wash } from '../spring/pixels';
import { smooth } from '../../strategy/regions';

export const SURFACE = { solid: 0, water: 1, cascade: 2, foliage: 3, foam: 4, unit: 5 };
export const GROUND = { covered: 0, bare: 1, meadow: 2, grain: 3, bridge: 4, stubble: 5, levee: 6, ditch: 7 };

// 在高光端留出色阶，让被夕阳照亮的稻田和车辙仍有纹理。
function highlight(c: number) {
  return c < 211 ? c : 255 - 44 / (1 + (c - 211) / 44);
}

const rgb = (r: number, g: number, b: number) =>
  (Math.min(255, Math.max(0, r)) << 16) | (Math.min(255, Math.max(0, g)) << 8) | Math.min(255, Math.max(0, b));

// 地图扩展后，暗角只应出现在远郊。旧河谷的边界不再影响受光和山岚。
export function aerialColor(c: number, x: number, y: number, expanded = false) {
  const fog = expanded
    ? smooth(250, -420, y) * (0.105 + 0.16 * wash(x / 143, y / 72))
    : smooth(304, 0, y) * (0.14 + 0.17 * wash(x / 143, y / 36));
  const edge = expanded
    ? 0.052 + 0.25 * smooth(0.36, 1.36, ((x - 640) / 1310) ** 2 + ((y - 400) / 863) ** 2)
    : clamp(0.61 * ((x - 615) / 645) ** 2 + 0.6 * ((y - 356) / 440) ** 2 - 0.4) * 0.38;
  const warm = mix(c, 0xffca9d, smooth(650, 54, x + y) * (expanded ? 0.046 : 0.085));
  return mix(mix(warm, 0xb8b4d4, fog), 0x192741, edge);
}

// 斜光束按整个世界的坐标索引，允许河谷西北侧的负坐标。
export const rayOffset = 1280;
export const rayIndex = (x: number, y: number) =>
  rayOffset + Math.round((x - y * 0.77) / (1 + y * 0.00046));

// 从山口穿过的斜光在雾中逐渐散开。较宽的光带决定山坡的受光区，窄缝只照亮浮尘与水汽。
export function rays(expanded: boolean) {
  const values = new Float32Array(4224);
  for (let j = 0; j < values.length; j++) {
    const x = j - rayOffset;
    const gap = (origin: number, width: number) => smooth(width, width * 0.18, Math.abs(origin - x));
    const branches = wash(x / 41, 4.92) * 0.52 + wash(x / 16, 3.4) * 0.32 + wash(x / 7, 5.9) * 0.16;
    const wide = gap(89, 105) * 0.6 + gap(265, 130) + gap(682, 97) * 0.84 + gap(-245, 66) * 0.53;
    const narrow = gap(50, 19) * 0.55 + gap(91, 8) * 0.29 + gap(206, 9) * 0.42 +
      gap(241, 33) * 0.8 + gap(284, 13) * 0.47 + gap(301, 5) * 0.49 + gap(665, 19) * 0.68;
    const hills = expanded ? gap(-815, 122) * 0.76 + gap(-520, 132) * 0.8 + gap(-469, 29) * 0.42
      + gap(1064, 168) * 0.64 + gap(1485, 127) * 0.7 + gap(1950, 201) * 0.6
      + gap(2150, 52) * 0.44 + gap(2450, 144) * 0.48 : 0;
    values[j] = (wide + hills) * (0.19 + branches * 0.89) + narrow * (0.46 + branches);
  }
  return values;
}

// 桥灯和磨坊灯在水面上的倒影由同一条波纹切开。桥墩、岸石与轮架不接收水色。
function riverLight(x: number, y: number, night: boolean, c: number, luminance: number) {
  const wave = wash(x / 10, y / 1.65), ripple = wash(x / 26, y / 4) - 0.5;
  const u = x - 536 - 38 * Math.cos(y / 54) + ripple * 25;
  const sheen = smooth(84, 0, Math.abs(u)) * smooth(0.27, 0.83, wave);
  const flash = smooth(0.64, 0.95, wave + ripple * 0.17);
  if (!night) {
    const gold = sheen * (0.19 + flash * 0.63 + smooth(0.54, 0.88, luminance) * 0.25);
    return mix(c, flash > 0.6 ? 0xfff6ad : 0xffbc64, gold * smooth(0.21, 0.48, luminance));
  }
  let tint = mix(c, 0x82f5ff, sheen * (0.21 + flash * 0.5) * luminance);
  const reflection = (cx: number, cy: number, length: number) => {
    const t = (y - cy) / length;
    return t < 0 || t > 1 ? 0 : smooth(22 + t * 12, 0, Math.abs(x - cx + ripple * 15 + 7 * wave)) * (1 - t);
  };
  const glow = reflection(588, 423, 90) + reflection(668, 399, 79) + reflection(605, 553, 68);
  if (glow) {
    tint = mix(tint, 0xff6627, glow * (0.18 + wave * 0.73));
    tint = mix(tint, 0xffdc76, glow * smooth(0.46, 0.86, wave) * 1.64);
  }
  return tint;
}

export const valleyRays = rays(false);
export const worldRays = rays(true);

// 坡面、建筑、树冠各自保留固有色，再按同一处的天空、日照和灯火计算最终色。
export function illuminate(x: number, y: number, c: number, mat: number, light: number,
  night: boolean, live: boolean, expanded: boolean) {
  const mist = smooth(660, 0, y);
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  const l = (0.26 * r + g * 0.58 + 0.16 * b) / 255;
  const water = mat === SURFACE.water || mat === SURFACE.cascade || mat === SURFACE.foam;
  const index = rayIndex(x, y), ray = index - rayOffset;
  const beam = (live ? 0.42 : 1) * ((expanded ? worldRays : valleyRays)[index] ?? 0);
  const cloud = wash(x / 189, y / 138);
  const spray = clamp(1 - ((x - 576) / 135) ** 2 - ((y - 257) / 103) ** 2) ** 2;
  const edge = expanded
    ? 0.09 + 0.63 * smooth(0.3, 1.27, ((x - 640) / 1400) ** 2 + ((y - 400) / 902) ** 2)
    : smooth(0.42, 1.22, ((x - 621) / 711) ** 2 + ((y - 370) / 491) ** 2);
  let result: number;
  if (!night) {
    // 金黄侧光与冷紫天光交界处保留像素块，暗面不吃整片橙色。
    const sun = smooth(0.28, 0.85, cloud * 0.53 + wash(ray / 140, 4.1) * 0.38 + beam * 0.52);
    const shade = clamp((1 - sun) * 0.46 + edge * 0.46 + (1 - l) * 0.21);
    const high = smooth(0.42, 0.91, l) * (sun + 0.42);
    const warmth = water ? 0.18 : mat === SURFACE.foliage ? 0.74 : 0.86;
    const haze = live ? 0 : beam * (mist * 0.83 + spray * 0.6 + 0.05) * (0.64 + cloud * 0.59);
    const direct = (sun * l * 14 + high * 29) * warmth;
    const a = r * (1.12 - shade * 0.61) + direct + shade * 9;
    const m = g * (1.13 - shade * 0.54) + direct * 0.69 + shade * 12;
    const d = b * (1.1 - shade * 0.27) + direct * 0.38 + shade * 34;
    result = rgb(highlight(a) + haze * 59, highlight(m) + haze * 41, highlight(d) + haze * 19);
    result = mix(result, 0xffcb84, Math.min(0.11, light * 0.067));
    if (spray) result = mix(result, 0xf3ffdc, spray * 0.21);
  } else {
    const moon = (0.43 + cloud * 0.44 + beam * 0.42) * (1 - edge * 0.58);
    const rim = smooth(0.42, 0.98, l) * moon;
    const vapor = (live ? 0 : beam * mist * 0.77) + spray * 1.17;
    result = rgb(10 + r * 0.16 + rim * 31 + vapor * 14,
      8 + l * 29 + g * 0.14 + rim * 76 + vapor * 36,
      30 + l * 84 + b * 0.19 + rim * 62 + vapor * 56);
    if (water) {
      const glint = mat === SURFACE.water ? 0.32 : 0.79;
      result = mix(result, 0x20ccd6, glint * l * 0.82);
      result = mix(result, 0xbbfff6, smooth(0.54, 0.97, l) * glint * (moon + 0.24));
    }
    if (light > 0) {
      const window = r > 226 && g > 139 && b < 128 && mat === SURFACE.solid;
      result = mix(result, c, Math.min(0.93, light * (window ? 2.6 : 0.79)));
      const heat = (1 - 1 / (1 + light * light * 2.6)) * (0.42 + l * 0.58);
      result = rgb((result >> 16) + heat * 172, ((result >> 8) & 255) + heat * 48, (result & 255) * (1 - heat * 0.48));
      if (window) result = mix(result, 0xffec95, smooth(0.25, 1.16, light));
      if (mat === SURFACE.foliage) result = mix(result, 0x24214b, 0.38);
    }
  }
  if (!live && mat === SURFACE.water) result = riverLight(x, y, night, result, l);
  return result;
}

export function outdoorColor(x: number, y: number, c: number, mat: number, night: boolean, light = 0) {
  return illuminate(x, y, aerialColor(c, x, y, true), mat, light, night, true, true);
}
