import { Ink, mix } from '../spring/pixels';
import { WIDTH as W, HEIGHT as H, seed } from './relief';
import { type Branch, Scene, SURFACE } from './paint';

import { FineInk } from './fineInk';

// 一组连续色阶分别给檐下暗部、叶团体积、向阳面和逆光叶尖使用。
const palettes = [
  [0x2a1c3c, 0x4e1b40, 0x872045, 0xb42a40, 0xdd3336, 0xf54f2a, 0xff7b33, 0xffad50, 0xffdd84],
  [0x311d42, 0x682041, 0x9c2b3a, 0xc74328, 0xea5c21, 0xfb8223, 0xffaf24, 0xffd650, 0xffed97],
  [0x3e2942, 0x804033, 0xaa5824, 0xd27d21, 0xec9b1d, 0xffbe20, 0xffdb36, 0xffea72, 0xfffac4],
  [0x152f41, 0x244a44, 0x386347, 0x578238, 0x779a32, 0x9fbc39, 0xc2db49, 0xe5e65c, 0xffef99],
  [0x101b33, 0x17334a, 0x195151, 0x25675a, 0x378559, 0x65a85a, 0x93c760, 0xc6d977, 0xffe394],
  [0x131c34, 0x162e49, 0x183f55, 0x185358, 0x1b6a65, 0x338b6d, 0x5fac7d, 0x9bd488, 0xd2e99c],
];

// 近景留出半格的叶缘。各层叶团单独收笔，风吹开时露出完整的下层枝冠。
function treeLayers(width: number, height: number, live: boolean, density: number) {
  const trunk = density === 2 ? new FineInk(width, height) : new Ink(width, height);
  const sheet = trunk instanceof FineInk ? trunk.paper : trunk;
  const p = live ? new Ink(sheet.width, sheet.height) : sheet;
  const parts: Branch[] = [];
  function save(x: number, y: number) {
    if (!live) return;
    const offsets: number[] = [], colors: number[] = [];
    for (let i = 0; i < p.data.length; i++) {
      const color = p.data[i];
      if (!color) continue;
      sheet.data[i] = color;
      offsets.push(i);
      colors.push(color & 0xffffff);
    }
    parts.push({ offsets: Uint16Array.from(offsets), colors: Uint32Array.from(colors), x: x / density, y: y / density });
    p.data.fill(0);
  }
  return { p, save, art: { p: trunk, parts } };
}

type Random = () => number;

// 枫叶从柄向外挑出三枚尖瓣，叶心留一块与叶缘不同的色面。
function leaf(p: Ink, x: number, y: number, direction: number, size: number, c: number, glint: number) {
  const a = direction * size;
  p.line(x, y, x + a * 1.4, y - size, c);
  p.line(x, y, x + a * 1.6, y, c);
  p.line(x + 0.5 * a, y, x, y - size * 1.4, c);
  p.rect(x, y - size * 0.5, size, 1, glint);
}

// 沿着真实的枝条铺扇状叶层，底部深而薄，叶尖垂落，受光的簇顶连成大片。
function bough(p: Ink, rand: Random, pal: number[], x: number, y: number, r: number, tint: number) {
  const shade = (step: number) => pal[Math.min(8, Math.max(0, Math.round(tint + step)))];
  const slope = rand() * 0.28 - 0.14;
  for (let i = -Math.ceil(r); i <= r; i++) {
    const t = i / r, arch = Math.sqrt(Math.max(0, 1 - t * t));
    const lip = Math.cos(12 * t + x) * 0.07 + Math.cos(21 * t - y) * 0.035;
    const top = y + r * (t * slope - arch * 0.62 + lip);
    const bottom = y + r * (t * slope + arch * 0.44 + lip * 1.4);
    p.rect(x + i, top, 1, bottom - top + 1, shade(-2.6));
    p.rect(x + i, top, 1, (bottom - top) * 0.82, shade(-1 - t * 0.63));
    p.rect(x + i, top, 1, (bottom - top) * (0.52 - t * 0.21), shade(0.45 - t * 0.8));
  }
  // 明暗交界以成束的小枝破开，避免均匀撒点。
  for (let j = 0; j < 19; j++) {
    const t = rand() * 2 - 1, side = t < 0 ? -1 : 1;
    const v = Math.sqrt(1 - t * t) * (0.4 - (j % 3) * 0.44 - rand() * 0.2);
    const u = x + t * r, b = y + (v + t * slope) * r;
    const size = Math.max(1, (0.09 + rand() * 0.09) * r);
    const light = -0.2 - 3.6 * v - t * 1.14 + rand() * 0.82;
    p.line(u, b, u + side * size * 2, b + size, shade(light - 1.8));
    leaf(p, u + side * size, b + size, side, size, shade(light - 0.7), shade(light));
    leaf(p, u, b, side, size, shade(light + 0.2), shade(light + 1.1));
    if (j % 3 === 2) p.rect(u - size, b - size * 1.3, size, 1, shade(light + 1.65));
  }
}

export function maple(size: number, variety: number, n: number, live: boolean, density: number) {
  const rand = seed(n + variety * 79), pal = palettes[variety];
  const half = Math.ceil(size * 1.74), height = Math.ceil(size * 3.05);
  const { p, save, art } = treeLayers(half * 2 + 1, height + 2, live, density);
  const r = size * density, x = half * density, y = height * density;
  const lean = (rand() - 0.5) * 0.47, elbow = x + lean * r;
  const limb = (a: number, b: number, u: number, v: number, w: number) => {
    for (let i = Math.ceil(w); i >= -w; i--) {
      const c = i < -w * 0.78 ? 0xa75d39 : i < -0.1 * w ? 0x693342 : i > w * 0.8 ? 0x1b1d36 : 0x362136;
      p.line(a + i, b, u + i * 0.65, v, c);
    }
  };
  for (const s of [-1, 1]) {
    limb(x, y - 0.16 * r, x + s * 0.36 * r, y - 1, r * 0.065);
    limb(elbow, y - 0.56 * r, x + s * r * 0.69, y - 0.92 * r, r * 0.045);
    limb(x + s * r * 0.69, y - 0.92 * r, x + s * r * 0.85, y - 1.55 * r, 1);
  }
  limb(elbow, y - 0.63 * r, x - lean * r / 2, y - r * 1.98, r * 0.076);
  limb(x, y, elbow, y - 0.68 * r, r * 0.115);
  p.line(x - r * 0.11, y, elbow - 1, y - 0.55 * r, 0xde8946);
  save(x, y);
  // 打散左右对称，让不同树龄的重心和枝干留白有变化。
  for (const [dx, h, width, light] of [
    [-0.38, 1.21, 0.63, 0.8], [0.61, 1.32, 0.64, 0.6], [0.03, 1.72, 0.93, 2],
    [-0.9, 1.12, 0.49, 2.4], [0.90, 1.11, 0.52, 1.15], [0.23, 1.01, 0.55, 1.76],
    [-0.78, 1.59, 0.62, 3.3], [0.71, 1.6, 0.63, 2.68], [-0.21, 1.39, 0.61, 3.48],
    [0.48, 2.04, 0.62, 3.31], [-0.54, 2.06, 0.63, 4.5], [0.13, 1.94, 0.54, 4.14],
    [0.01, 2.41, 0.66, 5.04],
  ]) {
    const u = x + (dx + lean * 0.6 + (rand() - 0.5) * 0.19) * r;
    const v = y - (h + (rand() - 0.5) * 0.19) * r;
    bough(p, rand, pal, u, v, r * width * (0.92 + rand() * 0.16), light + rand() * 0.64);
    save(u, v);
  }
  return art;
}

export function cedar(height: number, variant: number, n: number, live: boolean, density: number) {
  const rand = seed(n), half = Math.ceil(height * 0.32), m = half * density, h = height * density;
  const { p, save, art } = treeLayers(half * 2 + 1, height + 2, live, density);
  const pal = palettes[variant], radius = h * (0.16 + rand() * 0.084);
  p.rect(m - density, h * 0.2, 3 * density, h * 0.8, 0x2c2135);
  p.rect(m - density, h * 0.45, density, h * 0.54, 0x92543d);
  save(m, h);
  for (let j = 8; j >= 0; j--) {
    const y = h * (0.075 + j * 0.085), r = radius * (j + 1.4) / 9 * (0.81 + rand() * 0.27);
    for (const sign of [1, -1]) {
      const len = r * (0.89 + rand() * 0.23);
      for (let i = 0; i <= len; i++) {
        const t = i / len, a = m + i * sign;
        const tooth = ((i + j) % (density * 3)) / (density * 3);
        const b = y + h * (0.145 * t - 0.052 * t ** 3);
        const top = b - h * (0.064 * (1 - t) + 0.026 * tooth);
        const index = Math.floor(3.3 - sign * 1.1 + (5 - j) * 0.23 + tooth * 1.42 - t * 0.35);
        p.rect(a, top, 1, b - top + h * 0.07 * (1 - t) + 1, pal[Math.max(0, index - 3)]);
        p.rect(a, top, 1, b - top + 1, pal[index]);
        if (tooth > 0.48) p.dot(a, top, pal[index + 1]);
      }
    }
    save(m, y);
  }
  return art;
}

export function rock(r: number, n: number, moss: boolean) {
  const p = new FineInk(2 * r + 3, 2 * r + 3), rand = seed(n);
  const lit = moss ? 0x9a963f : 0xac9890;
  for (let i = 0; i < 4; i++) {
    const w = (i === 0 ? 0.79 : 0.25 + rand() * 0.2) * r;
    const x = r + 1 + (i === 0 ? 0 : (rand() - 0.5) * 1.4 * r), y = 1.66 * r + rand() * 0.2 * r;
    const h = w * (0.62 + rand() * 0.99);
    p.poly([[x - w, y], [x - w * 0.67, y - h], [x + w * 0.24, y - h * 0.94],
      [x + w, y - h * 0.48], [x + w, y], [x, y + 0.12 * w]], 0x2f3241);
    p.poly([[x - w, y - 1], [x - w * 0.72, y - h], [x, y - h * 0.8], [x + w * 0.36, y - 1]], 0x5a5660);
    p.poly([[x - w, y - 1], [x - w * 0.75, y - h], [x - w * 0.39, y - h], [x - w * 0.62, y - h * 0.35]], 0x827476);
    p.poly([[x - w * 0.69, y - h], [x + w * 0.22, y - h], [x + w * 0.68, y - h * 0.66],
      [x - w * 0.15, y - h * 0.67]], lit);
    p.line(x - 0.7 * w, y - h, x, y - h, 0xeaca94);
    if (w < 2) continue;
    p.line(x - 0.18 * w, y - h * 0.64, x + 0.07 * w, y - h * 0.36, 0x383349);
    p.line(x + 0.05 * w, y - h * 0.36, x - 0.19 * w, y - h * 0.24, 0x39374a);
    p.line(x - w * 0.66, y - h + 0.5, x - 0.16 * w, y - h * 0.71, 0xd3ab82);
    p.line(x - w * 0.98, y - 0.5, x + 0.65 * w, y, 0x222941);
    if (moss) {
      p.oval(x - w * 0.27, y - h * 0.89, w * 0.53, 1, 0x46633f);
      p.rect(x - w * 0.65, y - h - 0.5, w * 0.72, 1, 0xa8bd43);
    } else if (i === 0) {
      p.rect(x - w * 0.74, y + 0.5, w, 0.5, 0x6b9eab);
    }
  }
  return p;
}

// 跨过旧画幅的树木只在世界图层绘制一次，树冠、树根和投影不会被分界线截断。
export function borderTree(x: number, y: number, size: number, tall: boolean) {
  const width = size * (tall ? 1.12 : 1.66);
  return x - width < 44 || x + width > W - 44 || y - size * (tall ? 4 : 3.05) < 44 || y > H - 44;
}

export function woods(scene: Scene) {
  const land = scene.land, rand = land.forest.rockRandom;
  const decals = new Map<string, ReturnType<typeof maple>>();
  for (const { x, v, size, hue, tall, index, litter } of land.forest.sites) {
    const y = land.ground(x, v);
    if (scene.expanded && borderTree(x, y, size, tall)) continue;
    const density = y >= 150 && y < H + 35 && size >= (tall ? 16 : 12) ? 2 : 1;
    const key = [size, hue, index, tall, density].join('.');
    let art = decals.get(key);
    if (!art) {
      art = tall ? cedar(size * 4, hue, index * 736, scene.live, density)
        : maple(size, hue, index * 783, scene.live, density);
      decals.set(key, art);
    }
    const { p, parts } = art;
    scene.shade(x, v, size * 1.3, size * 0.52, 0.58);
    scene.place(p, x, v, p.width >> 1, p.height - 2, true, land.ground(x, v), parts);
    if (hue <= 2) {
      for (let k = 0; k < litter.length; k += 8) {
        const a = x + (litter[k] - 0.45) * size * 3, b = y + (litter[k + 1] - 0.3) * size * 0.99;
        scene.picture.rect(a, b, 1 + litter[k + 2], 1, mix(scene.picture.at(a, b), mix(palettes[hue][3], 0xffcf44, litter[k + 3]), 0.69));
      }
    }
  }

  for (let j = 0; j < 6200; j++) {
    const x = Math.floor(rand() * W), v = 190 + Math.floor(rand() * 707);
    const i = land.index(x, v), rim = land.bank[i];
    const y = land.ground(x, v);
    if (y < 2 || y > H - 3 || land.road[i] < 16 || land.field[i]) continue;
    const river = rim < 1;
    if (river && scene.material[y * W + x] !== SURFACE.water) continue;
    if (river ? rim < -18 : Math.abs(land.height[i] - land.height[i - W]) > 1 || rand() < 0.9) continue;
    const r = Math.floor(2 + Math.pow(rand(), 2) * (river ? 10 : 8));
    if (river) {
      scene.picture.oval(x, y + 1, r * 1.6, r * 0.32, 0x86c6bb);
      scene.picture.oval(x + 2, y + 1, r, r * 0.25, 0x24606c);
    }
    scene.shade(x, v, r * 1.4, r * 0.43, 0.5);
    scene.place(rock(r, j, !river && rand() < 0.6), x, v, r + 1, r * 1.86);
  }
}
