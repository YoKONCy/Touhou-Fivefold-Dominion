import { Ink, mix, ramp } from '../spring/pixels';
import { seed } from './relief';

export const ink = 0x211d38, recess = 0x171832, bark = 0x59263b, wood = 0x984531;
export const red = 0xb92331, vermilion = 0xf4522d, gold = 0xffbb45, cream = 0xfff4b6;
export const tileSets = [
  [0x141832, 0x232447, 0x384873, 0x657fa9, 0xb5ccea],
  [0x381c34, 0x66223b, 0xac3830, 0xe86637, 0xffb960],
  [0x102037, 0x143650, 0x146877, 0x2a9da1, 0x86dbcd],
  [0x3e2135, 0x783e32, 0xad6331, 0xe5a444, 0xffdc72],
];

// 梅纹在门牌、破风与暖帘上重复出现。
export function blossom(p: Ink, x: number, y: number, c = gold) {
  for (let n = 0; n < 5; n++) {
    const a = n * 2 * Math.PI / 5;
    p.oval(x + 2.1 * Math.sin(a), y - 2.1 * Math.cos(a), 1.25, 1.25, c);
  }
  p.oval(x, y, 1, 1, bark);
  p.dot(x, y, cream);
}

export function paperLamp(p: Ink, x: number, y: number) {
  p.rect(x, y - 8, 0.5, 16, ink);
  p.oval(x, y, 4, 5.5, 0x622136);
  p.oval(x, y, 3.5, 5, 0xf63522);
  p.oval(x - 0.5, y, 2.5, 4.5, 0xff8c28);
  p.oval(x - 1, y, 1.5, 4, cream);
  for (let d = -3; d <= 3; d += 2) {
    p.rect(x - 3, y + d, 1.5, 0.5, 0xe76121);
    p.rect(x + 1, y + d, 2.5, 0.5, 0xb32726);
  }
  for (const d of [-5.5, 4]) {
    p.rect(x - 2.5, y + d, 5.5, 1.5, ink);
    p.rect(x - 2, y + d, 2, 0.5, gold);
  }
  p.rect(x - 0.5, y + 6, 1.5, 3, red);
  p.dot(x - 0.5, y + 5.5, gold);
}

// 大脊两端的金鯱。尾鳍向上翻起，腹部露出一线背光的铜绿。
function shachi(p: Ink, x: number, y: number, s: number) {
  for (const [j, a, b] of [[0,-5,4], [1,-4,5], [2,-2,5], [3,-1,5], [4,1,6], [5,2,6],
    [6,2,5], [7,1,4], [8,0,4], [9,-1,2], [10,-2,0]]) {
    const u = x + (s < 0 ? -b : a);
    p.rect(u - 1, y - j, b - a + 3, 1, ink);
    p.rect(u, y - j, b - a + 1, 1, j % 3 ? 0xc2782f : 0x965036);
    p.rect(u, y - j, 2, 1, gold);
    if (j % 3) p.dot(u, y - j, cream);
  }
  p.line(x + s * 3, y - 7, x + s * 6, y - 10, gold);
  p.rect(x - 1, y - 2, 2, 2, ink);
  p.dot(x, y - 2, cream);
}

// 瓦片的釉面沿瓦筒起伏。高光只落在迎光的半边，瓦缝按坡度收窄。
export function glaze(tile: number[], rib: number, row: number, light: number) {
  const relief = [-0.12, 0.08, 0.32, 0.19, 0.02, 0, -0.04, -0.1][rib];
  const joint = row === 0 ? -0.13 : row === 1 ? 0.07 : 0;
  return ramp(tile, light + relief + joint);
}

function pendant(p: Ink, x: number, y: number, long: boolean) {
  p.rect(x, y, 0.5, 5, bark);
  p.oval(x, y + 5, 1.5, 2, ink);
  p.oval(x, y + 5, 1, 1.5, 0xd27838);
  p.rect(x - 2, y + 6, 4.5, 1, gold);
  p.dot(x - 0.5, y + 4.5, cream);
  if (long) {
    p.line(x, y + 7, x, y + 9, ink);
    p.poly([[x - 0.5, y + 8], [x + 1, y + 8], [x + 2, y + 14], [x, y + 13]], 0x38a799);
    p.line(x, y + 8, x + 0.5, y + 12, 0xb3f1cc);
  }
}

// 歇山顶的翼角先下弯再挑起，正脊、垂脊与飞檐各有独立的包金和阴面。
export function roof(p: Ink, x: number, y: number, r: number, rise: number, kind = 0, ornate = false) {
  const tile = tileSets[kind];
  const w = Math.round(r * (ornate ? 0.41 : 0.55));
  const lift = Math.min(r * 0.31, rise * 0.72);
  const edge = (d: number) => y - lift * (Math.abs(d) / r) ** 4.3;
  const ridge = y - rise;
  for (let d = -r; d <= r; d += 0.5) {
    const u = x + d, side = Math.abs(d) / r, base = Math.round(edge(d) * 2) / 2;
    const hip = Math.max(0, (Math.abs(d) - w) / (r - w));
    const top = Math.round((ridge + (rise - lift) * hip ** 0.74) * 2) / 2;
    const rib = (Math.round(d * 2) + 1600) % 8;
    const thickness = 3 + (1 - side) * 3;
    p.rect(u, base, 0.5, thickness, recess);
    p.rect(u, base + 1.5, 0.5, 1.5, ornate ? red : wood);
    if (rib === 2 || rib === 3) p.rect(u, base + 2.5, 0.5, thickness - 2.5, bark);
    for (let j = top; j < base; j += 0.5) {
      const t = (base - j) / rise, q = Math.round(2 * d * (1 + t * 0.47));
      const flute = (q + 1600) % 8;
      const row = (2 * (base - j) + (flute < 3 ? 1 : 0)) % 9;
      const flare = Math.max(0, 1 - Math.abs(t - 0.69 + d / r * 0.17) * 5.3);
      const light = 0.47 - 0.11 * d / r + flare * 0.15 - hip * 0.13
        + 0.028 * Math.sin(Math.floor(q / 8) * 94 + Math.floor(j / 4.5) * 56);
      p.rect(u, j, 0.5, 0.5, glaze(tile, flute, row, light));
    }
    p.rect(u, base - 1, 0.5, 2.5, tile[0]);
    p.rect(u, base, 0.5, 0.5, ornate || side > 0.84 ? gold : tile[3]);
    if (rib >= 1 && rib < 5) {
      p.rect(u, base - 1.5, 0.5, 2.5, tile[1]);
      p.rect(u, base - 1.5, 0.5, 0.5, tile[4]);
      if (rib === 2) p.rect(u, base - 0.5, 1, 1, ornate ? cream : tile[3]);
    }
    if (hip > 0) {
      p.rect(u, top - 2, 0.5, 3, tile[0]);
      p.rect(u, top - 2, 0.5, 1, ornate ? gold : tile[d < 0 ? 4 : 3]);
      p.rect(u, top - 1, 0.5, 1, ornate ? 0x9b4c31 : tile[2]);
    }
  }
  for (let d = -Math.floor(r / 10) * 9; d < r - 2; d += 9) {
    const u = x + d, v = edge(d) + 3;
    p.rect(u - 2.5, v, 5, 2, bark);
    p.rect(u - 2, v, 4, 1, vermilion);
    p.rect(u - 1.5, v + 1, 3, 2.5, red);
    p.rect(u - 1, v + 1.5, 2, 1, ornate ? gold : 0xed8540);
  }
  for (let d = -w; d <= w; d += 0.5) {
    const v = ridge - 4 - 1.8 * (d / w) ** 6;
    p.rect(x + d, v, 0.5, 6, tile[0]);
    p.rect(x + d, v, 0.5, 1, ornate ? gold : tile[4]);
    p.rect(x + d, v + 1, 0.5, 1, tile[2]);
    if (d % 4) p.rect(x + d, v + 3, 0.5, 1, tile[2]);
  }
  for (const s of [-1, 1]) {
    for (const [u, v] of [[x + s * w, ridge - 4], [x + s * r, edge(r)]]) {
      p.poly([[u - s * 4, v], [u + s * 2, v - 5], [u + s, v + 1], [u - s, v + 2]], tile[0]);
      p.line(u - s * 3, v, u + s * 2, v - 5, ornate ? cream : tile[4]);
      p.line(u - s * 3, v + 1, u + s * 2, v - 4, ornate ? gold : tile[2]);
      p.dot(u, v, gold);
    }
    if (r > 24) pendant(p, x + s * (r - 3), edge(r - 3) + 2, ornate && r >= 39);
  }
}

// 麻绳分股着色，垂下的纸垂在檐下阴影中留有一条暖色反光。
export function sacredRope(p: Ink, x: number, y: number, radius: number) {
  const drop = (t: number) => y + 3 * (1 - (t / radius) ** 2);
  for (let i = -radius; i <= radius; i += 0.5) {
    const v = drop(i);
    p.rect(x + i, v, 0.5, 2, bark);
    p.rect(x + i, v, 0.5, 1, (2 * i + 100) % 4 < 2 ? 0xbe7136 : 0xffdb83);
  }
  for (const t of [-0.76, -0.36, 0.36, 0.76]) {
    const u = x + radius * t, v = drop(radius * t) + 1;
    p.poly([[u - 1, v], [u + 1, v], [u, v + 2], [u + 2, v + 2], [u, v + 5], [u - 1, v + 5],
      [u, v + 3], [u - 2, v + 3]], 0xfff2d6);
    p.line(u - 1, v + 3, u + 1, v + 2, 0xe4ae74);
  }
  p.oval(x, y + 5, 1.5, 1.5, gold);
  p.dot(x - 0.5, y + 4.5, cream);
}

export function crestRoof(p: Ink, x: number, y: number, r: number, rise: number) {
  roof(p, x, y, r, rise, 0, true);
  for (const s of [-1, 1]) shachi(p, x + s * Math.round(r * 0.41), y - rise - 4, s);
}

export function gable(p: Ink, x: number, y: number, r: number, round = false) {
  const h = Math.round(r * (round ? 0.52 : 0.82));
  for (let a = -r; a <= r; a += 0.5) {
    const f = Math.abs(a) / r;
    const height = round ? Math.cos(f * Math.PI / 2) ** 2 : (1 - f) ** 1.36;
    const top = y - Math.round(h * height * 2) / 2, u = x + a;
    p.rect(u, top, 1, y - top + 3, ink);
    p.rect(u, top + 4, 1, y - top - 4, round ? 0x802523 : 0xffdc9f);
    if (!round && Math.abs(a) < 4) p.rect(u, top + 4, 1, y - top - 4, a % 2 ? bark : 0x9a5937);
    p.rect(u, top - 5, 1, 6, ink);
    p.rect(u, top - 4, 1, 2, a < 0 ? 0x76809d : 0x4b4a69);
    p.dot(u, top, round ? gold : 0xffe5a2);
    p.dot(u, top + 2, wood);
    if (Math.abs(a) < r * 0.55) p.dot(u, y, red);
  }
  if (round && h > 8) blossom(p, x, y - 4);
  p.rect(x - 2, y - h - 7, 5, 4, ink);
  p.rect(x - 1, y - h - 7, 3, 3, gold);
  p.dot(x, y - h - 7, cream);
}

// 粉壁的上部藏入檐影，腰墙施朱漆，窗格以开间为单位排列。
export function front(p: Ink, x: number, base: number, r: number, h: number, white: boolean) {
  const y = base - h, bays = Math.max(1, Math.round(r * 2 / 15));
  p.rect(x - r, y, 2 * r + 1, h, ink);
  for (let j = 1; j < h - 1; j++) {
    const c = white ? mix(0x765563, 0xffe4ac, (j - 2) / 8) : mix(0x3c2334, 0xac3826, j / 12);
    p.rect(x - r + 2, y + j, r * 2 - 3, 1, c);
    p.rect(x + r - 5, y + j, 4, 1, mix(c, 0x482538, 0.42));
  }
  for (let n = 0; n < bays; n++) {
    const u = x - r + Math.round(n * 2 * r / bays), span = Math.round(2 * r / bays);
    const a = u + (white ? 4 : 3), w = span - (white ? 8 : 5);
    const top = y + Math.max(6, Math.round(h * 0.31)), size = Math.max(4, h - (top - y) - 6);
    p.rect(a - 1, top - 1, w + 2, size + 2, bark);
    p.rect(a, top, w, size, recess);
    const lit = !white || (n + x + base) % 3 === 0;
    if (lit) {
      p.rect(a, top + 2, w, size - 2, 0xe47527);
      p.rect(a, top + 2, w, Math.max(1, size / 2 - 1), 0xffbe51);
    }
    for (let k = 1; k < w; k += 3) p.rect(a + k, top, 1, size, lit ? 0x6c2c27 : 0x674248);
    p.rect(a - 1, top + size, w + 2, 1, white ? 0xc48151 : gold);
    if (size > 7) {
      p.rect(a, top + 4, w, 0.5, bark);
      p.rect(a, top + size - 2, w, 0.5, bark);
      if (lit) p.rect(a, top + 2, w, 0.5, 0xffdf83);
    }
    if (white && n > 0) p.rect(u, y + 4, 1, h - 4, 0xc18764);
    else {
      p.rect(u - 1, y + 2, 3, h - 2, bark);
      p.rect(u, y + 5, 1, h - 6, vermilion);
    }
  }
  p.rect(x - r, base - 3, r * 2 + 1, 4, ink);
  p.rect(x - r, base - 3, r * 2, 1, wood);
  for (const s of [-1, 1]) {
    const u = x + r * s;
    p.rect(u - 2, y, 5, h, bark);
    p.rect(u - 2, y + 4, 3, h - 5, red);
    p.rect(u - 2, y + 5, 1, h - 7, vermilion);
    p.rect(u - 2, base - 4, 4, 2, ink);
    p.dot(u, base - 4, gold);
  }
}

export function balcony(p: Ink, x: number, y: number, w: number) {
  p.rect(x - w - 2, y, w * 2 + 5, 4, recess);
  p.rect(x - w, y, 2 * w + 1, 2, red);
  p.rect(x - w - 1, y - 4, 2 * w + 3, 1, bark);
  for (let d = -w; d <= w; d += 5) {
    p.rect(x + d - 1, y - 7, 3, 8, bark);
    p.rect(x + d, y - 7, 1, 8, vermilion);
    if ((d + w) % 15 === 0) p.dot(x + d, y - 8, gold);
  }
  p.rect(x - w - 2, y - 7, 2 * w + 5, 2, red);
  p.rect(x - w - 2, y - 7, 2 * w + 5, 1, 0xff9451);
}

export function masonry(p: Ink, x: number, base: number, w: number, h: number) {
  const rand = seed(x * 101 + base);
  p.poly([[x - w + 6, base - h], [x + w - 6, base - h], [x + w, base], [x - w, base]], 0x30293c);
  for (let j = 0; j < h; j += 5) {
    const span = w - Math.round((h - j) / h * 6);
    for (let u = -span; u < span;) {
      const width = Math.min(span - u, Math.floor(7 + rand() * 7));
      const c = mix(0x363348, 0x9c816c, rand() * 0.45 + (u < 0 ? 0.21 : 0.06));
      p.rect(x + u + 1, base - h + j, width - 1, Math.min(h - j, 4), c);
      p.rect(x + u + 1, base - h + j, width - 2, 1, mix(c, 0xf4c389, 0.26));
      if (width > 5) p.dot(x + u + 1, base - h + j, ink);
      u += width;
    }
  }
}
