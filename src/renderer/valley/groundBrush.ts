import { Ink, mix, wash } from '../spring/pixels';
import { GROUND, SURFACE } from './sunlight';

// 分块边界共用世界坐标种子。地块多画一圈，跨过边界的草尖和碎石在相邻两块上继续。
export const brushMargin = 10;
export const grassBlade = 0, riceEar = 1, sedge = 2;
export const brook = 0, lake = 1, marsh = 2, ditch = 3;

// 让暗岸、天空和浅水的反光断续相接。所有坐标来自地表投影，同一个水湾跨块取到同一片天光。
function tintWater(p: Ink, u: number, j: number, x: number, y: number, rim: number, kind: number) {
  const fine = wash((x + Math.sin(y * 0.24) * 4) / 7, y / 1.48);
  const sky = wash(x / 53, y / 26);
  const curl = wash((x - 3.6 * fine) / 17, y / 2.6);
  const dark = kind === lake ? 0x103a53 : kind === marsh ? 0x163338 : 0x0d3554;
  const glow = kind === marsh ? 0xb9d3a6 : 0x9be8f3;
  const rimLight = Math.max(0, 1 + rim / 37);
  const reflection = wash(x / 13 + curl * 0.47, y / 48) * rimLight;
  const base = mix(p.at(u, j), dark, reflection * (0.36 + 0.28 * fine));
  const glint = Math.max(0, 0.83 * fine + curl * 0.37 - 0.42);
  const color = mix(base, glow, glint * (sky * 0.52 + 0.11));
  p.dot(u, j, glint > 0.56 ? mix(color, 0xfff4be, 0.55 * sky) : color);
}

function stone(p: Ink, u: number, j: number, c: number, r: number, wet: boolean) {
  const shade = mix(c, wet ? 0x123049 : 0x422f44, 0.51);
  const face = mix(c, wet ? 0x636679 : 0xa18772, 0.61);
  p.rect(u - r, j, r * 2 + 2, 1, shade);
  p.rect(u - r, j - 1, 2 * r, 1, face);
  p.rect(u - r + 1, j - 2, r, 1, mix(face, wet ? 0xbfe6cf : 0xffe3ae, 0.59));
}

function wildflower(p: Ink, x: number, y: number, c: number, red: boolean) {
  const leaf = mix(c, 0x14453f, 0.7);
  for (let j = 0; j < 3; j++) {
    const a = x - 2 + 3 * j, b = y - (j === 1 ? 5 : red ? 4 : 3);
    p.line(a - 1, y, a, b, leaf);
    p.line(a - 1, y - 1, a + 1, y - 2, 0xa5b950);
    if (red) {
      p.line(a, b, a - 2, b - 2, 0xa92c45);
      p.line(a, b, a + 2, b - 2, 0xec4432);
      p.dot(a + 1, b - 2, 0xffb03d);
    } else {
      p.rect(a - 1, b, 3, 1, 0xffebc1);
      p.dot(a, b - 1, 0xfff9df);
      p.dot(a, b, 0xffbc46);
    }
  }
}

export function crop(p: Ink, u: number, j: number, x: number, y: number, kind: number, fleck: number) {
  const cut = kind === GROUND.stubble;
  if (fleck >= (cut ? 0.068 : 0.162)) return;
  const c = p.at(u, j), n = wash(x / 2.1, y / 2);
  const shadow = mix(c, 0x60322b, 0.45);
  const sun = mix(c, 0xffeb8b, 0.4 + n * 0.36);
  if (cut) {
    p.rect(u, j, 3, 1, shadow);
    p.rect(u, j - 1, 2, 1, sun);
    p.dot(u + 1, j - 2, sun);
    return;
  }
  const h = n < 0.3 ? 3 : n > 0.8 ? 6 : 5;
  p.line(u + 1, j, u + 2, j - h + 1, shadow);
  p.line(u, j - 1, u + 1, j - h, mix(c, 0xffbb32, 0.44));
  p.rect(u + 1, j - h, 2, 1, sun);
  p.dot(u + 3, j - h + 1, sun);
  if (n > 0.54) p.dot(u + 1, j - h - 1, 0xffeaa0);
}

export interface GroundSheet {
  picture: Ink;
  materials: Uint8Array;
  ground: Uint8Array;
  south: Int16Array;
  bank: Int16Array;
  road: Uint8Array;
}

export function brushGround(layer: GroundSheet, left: number, top: number) {
  const { picture: p, ground, materials, bank, road, south } = layer;
  const grass: number[] = [], water: number[] = [];
  const margin = brushMargin, w = p.width - margin * 2, h = p.height - margin * 2;
  for (let j = 0; j < p.height; j++) {
    const y = j + top;
    for (let u = 0; u < p.width; u++) {
      const x = left + u, k = u + j * p.width;
      const n = wash(x, y);
      const inside = u >= margin && u < w + margin && j >= margin && j < h + margin;
      const local = (j - margin) * w + u - margin;
      const g = ground[k], mat = materials[k];
      if (mat === SURFACE.water || g === GROUND.ditch) {
        if (g === GROUND.ditch) {
          if (inside && n < 0.051) water.push(local * 4 + ditch);
          continue;
        }
        const kind = x < 973 ? brook : y < 275 ? lake : marsh;
        const rim = bank[k];
        tintWater(p, u, j, x, y, rim, kind);
        if (inside && n < (rim > -9 ? 0.012 : 0.018)) water.push(local * 4 + kind);
        if (n > 0.013) continue;
        if (rim >= -3 && n > 0.007) {
          p.rect(u - 1, j, n * 340, 1, mix(p.at(u, j), 0xd2f4ce, 0.67));
        } else if (rim > -19 && n < 0.005) {
          const r = 1 + Math.round(n * 428);
          p.rect(u - r - 2, j + 1, 2 * r + 3, 1, 0x71baba);
          stone(p, u, j, p.at(u, j), r, true);
        } else if (n < 0.002 && rim < -9) {
          const long = 3 + n * 2000;
          p.rect(u - 1, j, long, 1, mix(p.at(u, j), 0xc0ecdd, 0.26));
        }
        continue;
      }
      if (mat !== SURFACE.solid) continue;
      if (g === GROUND.grain || g === GROUND.stubble) {
        crop(p, u, j, x, y, g, n);
        if (inside && n < 0.021 && g === GROUND.grain) grass.push(local * 4 + riceEar);
        continue;
      }
      if (n > 0.065) continue;
      const v = south[k], rim = bank[k], d = road[k], c = p.at(u, j);
      if (d < 15) {
        if (d > 9 && n < 0.009) stone(p, u, j, c, 1 + +(n < 0.003), false);
        else if (n < 0.015) {
          p.rect(u - 1, j, 1 + n * 171, 1, mix(c, 0x71352f, 0.23));
          if (n > 0.011) p.dot(u - 1, j - 1, mix(c, 0xffebc2, 0.51));
        }
        continue;
      }
      if (g === GROUND.bare && v - y > 250 && x < 440 && rim > 20) {
        if (n < 0.008) {
          p.rect(u, j, 1 + n * 464, 1, mix(c, 0xe2f1ff, 0.48));
          p.dot(u + 1, j + 1, mix(c, 0x557198, 0.36));
        }
        continue;
      }
      if (g === GROUND.bare && rim > 16 || rim < 1) continue;
      const patch = wash(x / 22 + 56, v / 14);
      const wet = rim < 18;
      if (patch < 0.35 && !wet) {
        if (n < 0.002) stone(p, u, j, c, 1 + +(n > 0.0014), false);
        continue;
      }
      if (!wet && patch > 0.69 && n < 0.0028 && d > 19) {
        wildflower(p, u, j, c, wash(x / 61, v / 40) > 0.64);
        continue;
      }
      if (n > (wet ? 0.056 : 0.041 * patch)) continue;
      const ht = wet ? 4 + n * 70 : 2 + 4 * (patch - 0.26);
      const dark = mix(c, wet ? 0x163a46 : 0x144337, 0.53);
      const light = mix(c, wet ? 0xe5cf81 : 0xfde574, wet ? 0.56 : 0.43);
      p.rect(u - 2, j, 5, 1, dark);
      p.line(u - 1, j, u - 2, j - ht * 0.8, dark);
      p.line(u, j - 1, u + 1, j - ht, light);
      p.line(u + 1, j - 1, u + 3, j - ht * 0.59, light);
      if (inside && n < 0.009 && patch > 0.53) grass.push(local * 4 + (wet ? sedge : grassBlade));
    }
  }
  return { water: Uint32Array.from(water), grass: Uint32Array.from(grass) };
}
