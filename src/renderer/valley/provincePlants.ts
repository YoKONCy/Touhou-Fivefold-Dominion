import { mix, wash } from '../spring/pixels';
import { FineInk } from './fineInk';
import type { Stamp } from './landmarks';
import { cedar, maple } from './woods';
import { seed } from './relief';

// 沿每层松枝的上缘铺雪，露出针叶和枝梢。与枝条一起摆动，不在整棵树上套白色描边。
export function canopy(size: number, hue: number, variant: number, tall: boolean, snow: boolean): Stamp {
  const art = tall ? cedar(size * 4, hue, variant * 736, true, 2)
    : maple(size, hue, variant * 783, true, 2);
  const sheet = art.p as FineInk;
  if (snow) {
    const { width } = sheet.paper;
    for (let n = 1; n < art.parts.length; n++) {
      const { colors, offsets } = art.parts[n];
      const top = new Uint16Array(width).fill(65535);
      for (const k of offsets) {
        const x = k % width;
        top[x] = Math.min(top[x], Math.floor(k / width));
      }
      for (let i = 0; i < offsets.length; i++) {
        const k = offsets[i], x = k % width, y = Math.floor(k / width);
        const thickness = wash(x / 11, n * 0.71) * size * 0.42 + wash(x / 3, n) * 2 - 1.4;
        const d = y - top[x];
        if (d > thickness) continue;
        colors[i] = d < thickness * 0.5 ? (x < width / 2 ? 0xfff6da : 0xdde9e9)
          : d < thickness - 1 ? 0xb6ccdc : 0x7087a8;
      }
    }
  }
  return { sheet, branches: art.parts, x: sheet.width >> 1, y: sheet.height - 2 };
}

export function bamboo(variant: number): Stamp {
  const rand = seed(684 + variant), p = new FineInk(68, 98);
  for (let i = 0; i < 8; i++) {
    const base = 19 + rand() * 29, h = 47 + rand() * 39;
    const tilt = (base - 34) * 0.41 + rand() * 9 - 4;
    const x = (j: number) => base + tilt * j / h;
    const light = i > 4 ? 0xa6bb4c : 0x558d48;
    p.line(base - 0.5, 92, x(h) - 0.5, 92 - h, 0x192d3a);
    p.line(base, 92, x(h), 92 - h, light);
    p.line(base + 0.5, 92, x(h) + 0.5, 92 - h, 0x356649);
    p.line(base + 1.5, 92, x(h) + 1.5, 92 - h, 0x154239);
    for (let j = 5 + rand() * 6; j < h; j += 9 + rand() * 4) {
      p.rect(x(j) - 0.5, 92 - j, 3, 1, 0x1c4136);
      p.rect(x(j), 91.5 - j, 1.5, 0.5, 0xadc755);
      if (j < h * 0.32) continue;
      const side = rand() < 0.5 ? 1 : -1, u = x(j) + side * 8, y = 89 - j;
      p.line(x(j), 92 - j, u, y, 0x1e4635);
      const c = j > 0.7 * h ? 0x6aa34e : 0x307757;
      for (let a = -3; a <= 3; a++) {
        const end = u + side * (4 - Math.abs(a)) * (1.8 + rand());
        const rise = y + a * (1.6 + rand()) + 4;
        p.poly([[u, y], [u + a, y + 1], [end + a, rise]], a < 0 ? c : 0x154134);
        p.line(u, y, end + a, rise, a === -2 ? light : 0x42874a);
        if (a === -2) p.line(u + 1, y, (u + end) / 2, (y + rise) / 2, 0xe3dc82);
      }
    }
  }
  return { sheet: p, x: 34, y: 92 };
}

export function rushes(variant: number, wet: boolean): Stamp {
  const p = new FineInk(44, 36), rand = seed(728 + 121 * variant);
  const height = 12 + rand() * 9;
  for (let i = 0; i < 28; i++) {
    const x = 13 + rand() * 16, y = 26 + rand() * 6;
    const lean = (x - 20) * 0.95 + (rand() - 0.46) * 6;
    const h = height * (0.43 + rand() * 0.84);
    const bright = rand();
    p.line(x, y, x + lean * 0.39, y - h * 0.68, 0x273c37);
    p.line(x, y - 1, x + lean * 0.39, y - h * 0.68, mix(0x405744, 0xd2b651, bright));
    const top = x + lean;
    p.line(x + lean * 0.39, y - h * 0.68, top, y - h, bright > 0.6 ? 0xbfc55c : 0x778c43);
    if (i % 3 === 0) {
      p.line(top, y - h, top + 2, y - h - 4, wet ? 0xa47338 : 0xe3bb58);
      p.line(top + 0.5, y - h + 0.5, top + 2.5, y - h - 4, wet ? 0xf8d376 : 0xfff2b3);
      p.rect(top + 1, y - h - 3, 1.5, 0.5, 0xffefb0);
    }
  }
  if (wet) {
    p.rect(9, 31, 19, 0.5, 0x83c8b3);
    p.rect(18, 32, 16, 0.5, 0x357171);
    p.rect(25, 32, 5, 0.5, 0xcce5b7);
  }
  return { sheet: p, x: 21, y: 31 };
}

export function lilies(variant: number): Stamp {
  const p = new FineInk(40, 21), rand = seed(187 + variant);
  for (let i = 0; i < 9; i++) {
    const x = 6 + rand() * 27, y = 6 + rand() * 10, r = 1.5 + rand() * 3;
    p.oval(x + 0.5, y + 1, r + 0.5, r * 0.52, 0x103742);
    p.oval(x, y, r, r * 0.49, i % 2 ? 0x457647 : 0x6e8b4a);
    p.line(x - r * 0.79, y - 0.5, x, y - r * 0.45, 0xc6c966);
    p.line(x, y, x + r, y + 0.5, 0x194854);
    if (i === 7 && variant % 2) {
      p.oval(x, y - 1.5, 3, 1, 0xe38289);
      for (const a of [-2, 0, 2]) p.line(x, y - 1, x + a, y - 3 - +(a === 0), 0xffeed3);
      p.rect(x - 1, y - 2, 2, 1, 0xffc744);
    }
  }
  return { sheet: p, x: 20, y: 11 };
}

// 低丛有落地的枝脚与透光的枝隙。田边长芒穗，林下结红果。
export function bramble(variant: number, gold: boolean): Stamp {
  const p = new FineInk(36, 23), rand = seed(257 + variant * 67);
  const shade = gold ? 0x624732 : 0x183b3b;
  const low = gold ? 0x9d6729 : 0x35643a, mid = gold ? 0xc99837 : 0x779539;
  const high = gold ? 0xffdf82 : 0xc2c94f;
  for (let j = 0; j < 32; j++) {
    const x = 4 + rand() * 26;
    p.rect(x, 19.5 + rand() * 2, rand() * 3 + 0.5, 0.5, rand() < 0.65 ? 0x263539 : low);
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let j = 0; j < 10; j++) {
      const a = (j + rand()) / 10 * 2 - 1;
      const x = 18 + a * 8, y = 19 + layer * 0.75 - rand();
      const h = (8 + rand() * 9 - 3 * layer) * (1 - 0.53 * Math.abs(a));
      const bend = a * 6.5 + (rand() - 0.5) * 5;
      const u = x + bend, b = y - h;
      const light = rand() + (1 - Math.abs(a + 0.35)) * 0.4 - layer * 0.17;
      const leaf = mix(low, mid, Math.min(1, 0.18 + light * 0.67));
      p.line(x, y, x + bend * 0.33, y - h * 0.57, shade);
      p.line(x + bend * 0.33, y - h * 0.57, u, b, leaf);
      for (let k = 0; k < 5; k++) {
        const t = 0.24 + 0.14 * k, sign = (j + k) % 2 ? 1 : -1;
        const root = x + bend * t ** 1.57, v = y - t * h;
        const len = 1.5 + (1 - t) * 2.2 + rand();
        const tip = root + sign * len, top = v - (gold ? len : len * 0.62);
        p.line(root, v + 0.5, tip, top + 0.5, shade);
        p.line(root, v, tip, top, leaf);
        if (!gold) p.line(root + sign * 0.5, v - 1, tip, top, k < 3 ? leaf : mid);
        if (k > 2 && light > 0.46) p.line(tip - sign, top, tip, top - 0.5, high);
      }
      if (gold && layer === 0 && j % 3 !== 0) {
        for (let k = 0; k < 5; k++) {
          const d = k * 0.5;
          p.line(u + d, b - d, u + d + 1, b - d + (k % 2 ? 0 : -1), k % 2 ? 0xe2aa42 : 0xffe296);
        }
      } else if (!gold && rand() > 0.65) {
        p.rect(u, b, 1.5, 1.5, 0x942339);
        p.rect(u + 1.5, b + 0.5, 1, 1, 0xe34322);
        p.dot(u, b, 0xff9954);
      }
    }
  }
  return { sheet: p, x: 18, y: 20 };
}
