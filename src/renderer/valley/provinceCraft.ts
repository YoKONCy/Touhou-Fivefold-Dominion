import { mix } from '../spring/pixels';
import { FineInk } from './fineInk';
import { seed, type Valley } from './relief';
import { bark, cream, gold, ink, wood } from './architecture';
import { lantern } from './bridge';
import { vessel } from './street';
import type { Stamp } from './landmarks';
import type { Feature } from './provinceShade';

export function fence(p: FineInk, x: number, y: number, u: number, v: number, high = 10, stone = false) {
  const count = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 11));
  for (let i = 0; i <= count; i++) {
    const a = x + (u - x) * i / count, b = y + (v - y) * i / count;
    const h = high + (stone ? 0 : Math.sin(a * 3.2) * 0.94);
    p.rect(a - 2, b, 5, 1.5, 0x3f3a39);
    p.rect(a - 1.5, b - h, 3, h + 1, ink);
    p.rect(a - 1, b - h, 2, h, stone ? 0x797883 : bark);
    p.rect(a - 1, b - h, 0.5, h, stone ? 0xa49a8b : 0xd68747);
    p.rect(a - 1, b - h, 2, 1, stone ? 0xd0c1a1 : 0xffc068);
    if (i % 2 === 1) {
      p.line(a - 2, b + 1, a - 4, b - 2, 0x9ba045);
      p.line(a + 2, b + 1, a + 4, b - 3, 0x788441);
    }
  }
  for (const j of [3, high - 2.5]) {
    p.line(x, y - j + 1, u, v - j + 1, ink);
    p.line(x, y - j, u, v - j, stone ? 0x695969 : 0x784032);
    p.line(x, y - j - 0.5, u, v - j - 0.5, stone ? 0xc5b59a : 0xf6ae63);
  }
}

function wheel(p: FineInk, x: number, y: number, r: number) {
  p.oval(x, y, r + 0.5, r, ink);
  p.oval(x, y - 0.5, r - 0.5, r - 1, 0xbc7133);
  p.oval(x, y, r - 1.5, r - 1.5, 0x352336);
  for (let d = 0; d < 6.2; d += Math.PI / 4) p.line(x, y,
    x + (r - 1) * Math.cos(d), y + (r - 1.5) * Math.sin(d), wood);
  p.oval(x - 0.5, y, 2, 2, ink);
  p.rect(x - 1.5, y - 1, 2, 1.5, gold);
}

export function oreTrack(p: FineInk, x: number, y: number, end: number, drop: number) {
  const pos = (t: number) => x + end * t;
  const count = Math.max(2, Math.round(drop / 5));
  for (let i = 0; i <= count; i++) {
    const t = i / count, u = pos(t), v = y + t * drop, r = 8 + t * 3;
    p.rect(u - r, v, r * 2, 3, ink);
    p.rect(u - r, v, r * 2, 1.5, wood);
    p.rect(u - r, v, r * 1.4, 0.5, 0xffb65b);
    for (const sign of [-1, 1]) {
      p.rect(u + sign * (r - 3), v, 1, 1, 0xf9cb7d);
      if (i < 1) continue;
      const a = pos((i - 1) / count) + sign * (r - 2), b = u + sign * (r - 2);
      p.line(a, v - drop / count, b, v, 0x23314c);
      p.line(a + 1, v - drop / count, b + 1, v, 0xb3c9d2);
    }
  }
  const u = pos(0.58), v = y + 0.58 * drop;
  for (const a of [-6, 6]) wheel(p, u + a, v, 3.5);
  p.poly([[u - 11, v - 12], [u + 11, v - 12], [u + 8, v - 2], [u - 7, v - 2]], ink);
  p.rect(u - 8, v - 10, 16, 7, 0x334465);
  for (const a of [-7, -1, 6]) p.rect(u + a, v - 10, 1.5, 7, 0x72859a);
  p.rect(u - 11, v - 12, 22, 1, 0xd9e7dc);
  for (let i = -8; i < 9; i += 3) {
    const h = 4 + 3 * Math.cos(i * 0.46);
    p.poly([[u + i - 2, v - 12], [u + i + 0.5, v - 12 - h], [u + i + 2, v - 12]], 0x3788ac);
    p.line(u + i - 2, v - 12, u + i + 0.5, v - 12 - h, 0x92ffff);
  }
}

// 在船舷内侧留出暗水线，沿篷条画竹骨与草苫，船桨向外探入水中。
function skiff(shelter: boolean): Stamp {
  const p = new FineInk(83, 58), x = 41, y = 39;
  for (let i = -34; i <= 34; i++) {
    const t = i / 34, u = x + i, v = y + 4 * t - 8 * t ** 4;
    const run = 1 - t * t;
    p.rect(u + 1, v - 2, 1, 2 + 5 * run, ink);
    p.rect(u, v + 1, 1, 2 + 1.5 * run, 0x392032);
    p.rect(u, v - 4, 1, 5 + run, bark);
    p.rect(u, v - 2, 1, 2, wood);
    p.rect(u, v - 5 - run * 5, 1, 6 + run * 3, ink);
    p.rect(u, v - 6 - run * 5, 1, 1, 0xcb7236);
    p.rect(u, v - 4 - run * 5, 1, 2.5 * run, 0x613439);
    p.rect(u, v - 4, 1, 1, 0xf0a64b);
    if (i % 4 !== 0) p.rect(u + 2, v + 4, 1, 0.5, 0x56b1b0);
  }
  if (shelter) {
    for (let i = -12; i <= 12; i++) {
      const u = x - 3 + i, b = y - 5 + i * 0.13;
      const h = 7 + 7 * Math.sqrt(1 - (i / 12) ** 2);
      p.rect(u, b - h, 1, h, ink);
      p.rect(u, b - h, 1, h - 3, i % 4 === 0 ? 0x603234 : mix(0x985232, 0xfbbd50, h / 11 - 0.6));
      p.dot(u, b - h, 0xffd169);
    }
    p.oval(x + 9, y - 8, 4, 6, ink);
    p.oval(x + 9, y - 9, 3, 5, 0x542d38);
  } else {
    for (let j = 0; j < 3; j++) vessel(p, x - 10 + j * 9, y - 5 + j, 3, 0x938251);
  }
  p.line(x - 21, y - 9, x - 19, y - 29, 0x533439);
  p.line(x - 20, y - 9, x - 18, y - 29, 0xe7a054);
  p.line(x - 19, y - 27, x - 26, y - 27, ink);
  p.rect(x - 27, y - 26, 4, 6, 0x9c3031);
  p.rect(x - 26, y - 25, 2, 4, 0xffb939);
  p.line(x + 8, y - 6, x + 31, y + 10, ink);
  p.line(x + 8, y - 7, x + 31, y + 9, 0xcd7a36);
  p.line(x + 25, y + 6, x + 31, y + 10, wood);
  p.rect(x + 28, y + 11, 8, 0.5, 0x8bd6ba);
  return { sheet: p, x, y, waterline(u) {
    const t = (u - x) / 34;
    if (Math.abs(t) <= 1) return y + 4 * t - 8 * t ** 4 + 4;
  } };
}

function wharf(): Stamp {
  const p = new FineInk(132, 96), rand = seed(3342);
  for (let u = 5; u < 119; u++) {
    const y = 40 + u * 0.16;
    const step = Math.floor((u - 5) / 5), panel = u % 5;
    const height = u > 86 ? 23 : 13;
    p.rect(u, y, 1, height + 4, ink);
    p.rect(u, y, 1, height + 1, panel === 0 ? 0x4a2a32 :
      panel === 1 ? 0xd18a4e : mix(0x593033, 0xb36534, 0.55 + 0.12 * (step % 3)));
    if (panel === 2) {
      p.rect(u, y + 2, 1, 1, 0x4b3442);
      p.rect(u, y + height - 2, 1, 1, 0xffc760);
    }
    p.rect(u, y + 2 + rand() * 3, 0.5, rand() * 5, 0x6e3d36);
  }
  for (let i = 0; i < 7; i++) {
    const x = 10 + 17 * i, y = 40 + x * 0.16;
    for (const side of [0, 1]) {
      const v = y + (side ? (x > 86 ? 23 : 13) : 0);
      p.rect(x - 2, v - 5, 4, 15, 0x332435);
      p.rect(x - 2, v - 4, 2, 9, 0x8d4f35);
      p.rect(x - 2, v - 5, 4, 1, 0xfcbd68);
      p.rect(x - 3, v - 3, 6, 1, 0xe99b46);
      p.rect(x - 3, v + 9, 10, 0.5, 0x83beb5);
    }
  }
  lantern(p, 79, 50);
  vessel(p, 98, 64, 4.5, 0x567c7f);
  return { sheet: p, x: 50, y: 68, waterline(u) {
    if (u >= 5 && u < 119) return 40 + u * 0.16 + (u > 86 ? 31 : 21);
  } };
}

function fieldCart(sheaves: boolean): Stamp {
  const p = new FineInk(71, 43);
  p.line(37, 26, 67, 33, ink);
  p.line(37, 25, 67, 32, 0xcf8245);
  p.line(37, 20, 66, 24, ink);
  p.line(37, 19, 66, 23, 0xcf8245);
  if (sheaves) {
    const rand = seed(154);
    for (let j = 0; j < 3; j++) {
      const u = 14 + 5 * j, y = 18 - j * 4;
      for (let i = -3; i <= 3; i += 0.5) {
        const c = mix(0x9d5524, 0xffdd68, rand());
        p.line(u - 9 - rand() * 4, y + i - 1, u + 26 + 4 * rand(), y + i + 2, c);
        p.line(u - 9, y + i - 1, u - 12, y + i * 1.45, gold);
      }
      for (const n of [0, 19]) p.rect(u + n, y - 3 + n / 12, 1.5, 7, 0x623335);
    }
  } else {
    for (let c = 0; c < 4; c++) {
      const u = 17 + 7 * c;
      p.oval(u, 18 + c, 6, 8, 0x724131);
      p.oval(u, 16 + c, 5, 6, 0xd78c38);
      p.line(u - 3, 13 + c, u - 1, 20 + c, cream);
      p.rect(u - 5, 14 + c, 10, 1.5, 0x775036);
    }
  }
  p.rect(7, 19, 39, 8, ink);
  for (let n = 0; n < 2; n++) p.rect(8, 20 + n * 3, 37, 2, wood);
  for (let n = 0; n < 5; n++) p.rect(10 + n * 8, 16, 1.5, 10, 0xdc9744);
  wheel(p, 22, 31, 7);
  return { sheet: p, x: 29, y: 38 };
}

// 粮仓北田留一架旧蓑衣。竹竿、束草和斗笠都从同一条田埂上立起。
function scarecrow(): Stamp {
  const p = new FineInk(40, 39);
  p.line(20, 35, 18, 10, ink);
  p.line(21, 35, 19, 10, wood);
  p.line(4, 13, 34, 17, ink);
  p.line(4, 12.5, 34, 16.5, 0xf9b85a);
  p.poly([[7, 12], [32, 15], [31, 21], [24, 19], [25, 28], [13, 26], [15, 18], [6, 18]], ink);
  p.poly([[9, 13], [31, 16], [30, 20], [23, 18], [24, 25], [14, 25], [16, 17], [8, 17]], 0x416782);
  p.line(13, 13, 21, 22, cream);
  p.line(22, 15, 17, 21, 0xb0cee1);
  p.rect(15, 21, 9, 2, 0x742938);
  p.oval(18, 10, 4.5, 5, bark);
  p.oval(18, 10, 4, 4, 0xd99752);
  p.line(15, 12, 29, 10, 0xc33032);
  p.rect(15, 12, 7, 2, 0xa21e2c);
  p.poly([[8, 9], [18, 2], [27, 10], [19, 10]], ink);
  for (let i = -9; i <= 9; i++) {
    p.line(18, 3, 18 + i, 8.5 + i * 0.08, i % 3 === 0 ? 0x994127 : i < 0 ? 0xffdd6c : 0xd48531);
  }
  for (let i = 0; i < 9; i++) {
    p.line(14 + i, 24, 12 + i * 1.5, 27 + (i % 3), i % 2 ? 0xc37c2d : 0xeab84b);
  }
  p.rect(16, 35, 9, 1, 0x5e482f);
  return { sheet: p, x: 20, y: 35 };
}

function rail(land: Valley, x: number, v: number, u: number, z: number, high: number): Feature {
  const y = Math.round(v - land.sample(x, v).height);
  const end = Math.round(z - land.sample(u, z).height);
  const dx = u - x, dy = end - y;
  const anchor = 20 + Math.max(0, -dy);
  return { x, y, v, size: dx + 12, type: 'prop', key: 'rail.' + x + '.' + v, make() {
    const sheet = new FineInk(dx + 12, 30 + Math.abs(dy));
    fence(sheet, 5, anchor, dx + 5, anchor + dy, high);
    return { sheet, x: 5, y: anchor };
  } };
}

export const fieldFences = [
  [-515, 884, -465, 875], [-465, 875, -397, 865], [-346, 869, -326, 868],
  [-278, 865, -245, 862], [-179, 884, -123, 849], [-123, 849, -52, 828],
  [-52, 828, 5, 819], [4, 968, 68, 948], [68, 948, 93, 931],
  [211, 949, 267, 923], [267, 923, 337, 909], [337, 909, 411, 918],
  [370, 1062, 419, 1051], [419, 1051, 464, 1016],
  [1543, 157, 1583, 144], [1659, 141, 1724, 128],
] as const;

export function crafts(land: Valley): Feature[] {
  const result: Feature[] = [];
  const prop = (x: number, v: number, key: string, size: number, make: Feature['make']) => {
    result.push({ x, v, y: Math.round(v - land.sample(x, v).height), size, type: 'prop', key, make });
  };
  prop(-393, 864, 'harvest', 32, () => fieldCart(true));
  prop(-21, 1026, 'grain', 32, () => fieldCart(false));
  prop(-93, 927, 'scarecrow', 16, scarecrow);
  // 筏岸和船身分开，船底按水位定位。
  result.push({ x: 1167, y: 145 - 194, v: 145, type: 'prop', size: 61, key: 'jetty',
    lamps: [[29, -36, 19]], make: wharf });
  result.push({ x: 1238, y: 172 - 194, v: 172, type: 'pond', size: 40, key: 'awning',
    lamps: [[-25, -23, 10]], make: () => skiff(true) });
  result.push({ x: 804, y: 1094 + 2, v: 1094, type: 'pond', size: 40, key: 'ferry',
    lamps: [[-25, -23, 10]], make: () => skiff(false) });

  for (const [x, v, u, z] of fieldFences) result.push(rail(land, x, v, u, z, 9));
  return result;
}
