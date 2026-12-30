import { mix, wash } from '../spring/pixels';
import type { Site } from '../../strategy/regions';
import { FineInk } from './fineInk';
import { seed, type Valley } from './relief';
import { blossom, bark, cream, gold, ink, masonry, red, roof, wood } from './architecture';
import { roadEnd } from './approaches';
import { fence, oreTrack } from './provinceCraft';
import { lantern } from './bridge';
import { stoneSteps, vessel } from './street';
import { landmark, type Stamp } from './landmarks';

type Pen = FineInk;
type Random = () => number;

function terrace(p: Pen, x: number, y: number, width: number, rand: Random, stone: boolean) {
  const h = stone ? 11 : 8;
  for (let j = -h; j < h; j++) {
    const span = Math.round(width - Math.abs(j + 1) * 0.74 + rand() * 2);
    for (let d = -span; d < span; d++) {
      const grit = wash((x + d) / 8, (y + j) / 3);
      const c = stone ? mix(0x624950, 0xa48a76, grit) : mix(0x734b3a, 0xc08b57, grit);
      const gap = Math.min(span - Math.abs(d), h - Math.abs(j));
      if (gap < 2 && rand() < 0.32) continue;
      p.dot(x + d, y + j, gap < 2 ? mix(c, 0x454835, 0.66) :
        Math.abs(j) < 3 ? mix(c, 0x211e37, 0.63) : c);
    }
    if (j > 3 && stone && j % 3 === 0) {
      for (let i = -span; i < span - 6; i += 8 + rand() * 4) p.rect(x + i, y + j, 7, 0.5, 0xc2a08a);
    }
  }
  for (let i = 0; i < width; i++) {
    const u = x + (rand() - 0.5) * width * 2.12, v = y + rand() * 5 + h - 2;
    if (Math.abs(u - x) < 20) continue;
    const c = rand() < 0.35 ? 0x978337 : 0x4a5e36;
    p.line(u, v, u + rand() * 4 - 2, v - 1 - rand() * 4, c);
    p.dot(u + 1, v - 2, 0xd1c259);
  }
}

function hay(p: Pen, x: number, y: number, size: number, rand: Random) {
  p.oval(x + 2, y, size, 2.5, 0x493835);
  for (let j = 0; j < 3; j++) {
    const a = size - j * 1.75, b = y - j * size * 0.45;
    p.poly([[x - a, b], [x - a * 0.46, b - size], [x + a * 0.6, b - size], [x + a, b]], 0x92512b);
    for (let u = -a; u <= a; u += 0.5) {
      const color = mix(0xa86026, 0xffdf72, 0.17 + rand() * 0.63 + (u < 0 ? 0.18 : 0));
      p.line(x + u, b - rand(), x + u * 0.48, b - size * 0.84 + rand(), color);
    }
    p.line(x - a * 0.76, b - 3, x + a * 0.83, b - 2, 0x8e4b32);
  }
  p.rect(x - 0.5, y - size * 2.21, 1.5, 4, 0x4b3036);
}

function dryingRack(p: Pen, x: number, y: number, rand: Random) {
  for (const s of [-1, 1]) {
    const u = x + s * 13, v = y + 2 * s;
    p.line(u - 2, v + 1, u + 1, v - 13, 0x432334);
    p.line(u + 3, v, u - 1, v - 13, 0x965933);
    p.rect(u, v - 12, 1.5, 12, 0x714030);
  }
  p.line(x - 17, y - 13, x + 17, y - 9, 0x3f2a38);
  for (let j = -14; j <= 14; j += 4) {
    const v = y - 12 + j * 0.13;
    for (let d = -2.5; d < 2.5; d += 0.5) {
      const a = mix(0x98512a, 0xe9b140, rand() * 0.94);
      p.line(x + j + d, v + 8 + rand(), x + j + d * 0.41, v, a);
      p.line(x + j + d * 0.41, v, x + j + d, v - 2, 0xffd76b);
    }
    p.rect(x + j - 1.5, v + 2, 3, 1, 0x713128);
  }
}

function post(p: Pen, x: number, y: number, side: number) {
  p.rect(x - 1, y - 26, 2, 26, ink);
  p.rect(x - 1, y - 26, 0.5, 25, 0xe0914d);
  p.rect(x - 5, y - 25, 11, 1, wood);
  p.rect(x - 3, y - 25, 7, 15, bark);
  for (let i = -3; i <= 3; i++) {
    p.rect(x + i + side, y - 24, 1, 13 - (i % 3), i < 0 ? 0xd6362b : red);
  }
  blossom(p, x + side, y - 19, cream);
  p.dot(x, y - 27, gold);
}

function rampart(p: Pen, x: number, y: number) {
  for (const side of [-1, 1]) {
    const u = x + 77 * side;
    masonry(p, u, y + 6, 34, 14);
    p.rect(u - 29, y - 19, 59, 11, ink);
    p.rect(u - 28, y - 18, 57, 9, 0xdcc79f);
    for (let k = -26; k < 29; k += 7) {
      p.rect(u + k, y - 18, 2, 10, bark);
      p.rect(u + k + 3, y - 15, 2, 3, ink);
    }
    roof(p, u, y - 19, 33, 6, 0);
    const a = x + 103 * side;
    p.rect(a - 10, y - 25, 20, 22, ink);
    p.rect(a - 9, y - 24, 18, 19, 0x7e392b);
    p.rect(a - 6, y - 19, 12, 7, 0xfab960);
    for (let d = -6; d <= 6; d += 3) p.rect(a + d, y - 19, 1, 8, ink);
    roof(p, a, y - 25, 15, 9, 0);
    p.rect(a - 1, y - 6, 2, 10, 0x4b3241);
    post(p, x + 40 * side, y + 11, side);
    lantern(p, x + side * 22, y + 17, 13);
    fence(p, x + side * 23, y + 15, x + side * 74, y + 9, 9, true);
  }
  stoneSteps(p, x, y + 2, 16, 6);
}

function shrineGate(p: Pen, x: number, y: number) {
  for (const s of [-1, 1]) {
    const u = x + s * 13;
    p.rect(u - 2, y - 26, 4, 27, ink);
    p.rect(u - 1.5, y - 23, 3, 18, red);
    p.rect(u - 1.5, y - 24, 1, 18, 0xff7425);
    p.rect(u - 3, y - 2, 6, 3, 0x383649);
    p.rect(u - 2.5, y - 2, 4, 1, 0xbe967c);
  }
  for (let d = -24; d <= 24; d++) {
    const v = y - 27 - (d / 24) ** 4 * 3;
    p.rect(x + d, v, 1, 2, ink);
    p.rect(x + d, v + 2, 1, 2, 0xd6341c);
    p.rect(x + d, v, 1, 0.5, 0x8690a5);
    if (Math.abs(d) < 13) p.dot(x + d, y - 15 - d * d * 0.02, 0xffce64);
    if (Math.abs(d) < 12 && d % 5 === 0) {
      p.rect(x + d, y - 15 - d * d * 0.02, 1.5, 3, 0xfff4da);
      p.rect(x + d + 1, y - 12 - d * d * 0.02, 1.5, 2, 0xffffff);
    }
  }
  p.rect(x - 18, y - 21, 37, 2.5, ink);
  p.rect(x - 18, y - 21, 37, 1, 0xfb4729);
  p.rect(x - 2.5, y - 24, 5, 7, gold);
  p.rect(x - 2, y - 23.5, 4, 6, ink);
  p.dot(x, y - 21, 0xffcc85);
}

// 城门下的石墩随坡落脚，踏步本身直接铺在地表，避免门楼的立面投影覆盖道路。
function gatePiers(p: Pen, x: number, y: number, site: Site, land: Valley) {
  const base = site.v - land.sample(site.x, site.v).height;
  for (const side of [-1, 1]) {
    for (const [run, width] of [[21, 19], [36, 17]]) {
      const u = x + width * side, v = site.v + run;
      const b = Math.round(y + v - land.sample(site.x + width * side, v).height - base);
      p.rect(u - 3, b - 1, 7, 2, 0x443345);
      p.rect(u - 2, b - 7, 5, 6, ink);
      p.rect(u - 1.5, b - 6, 4, 5, 0x64576a);
      p.rect(u - 1.5, b - 6, 1, 5, 0xb99f8b);
      p.rect(u - 3, b - 8, 7, 2, 0x392a3f);
      p.rect(u - 3, b - 8, 6.5, 1, 0xc3a486);
      p.rect(u - 2, b - 8, 3.5, 0.5, 0xffdf97);
      p.dot(u, b - 5, gold);
    }
  }
}

export function estate(site: Site, land: Valley): Stamp {
  const house = landmark(site), x = 129, y = 154;
  const [ex, ev] = roadEnd(site);
  const dx = ex - site.x, dy = Math.max(9, ev - land.sample(ex, ev).height - site.v + land.sample(site.x, site.v).height);
  const p = new FineInk(259, y + Math.ceil(dy) + 33), rand = seed(site.v * 474 + site.x);
  const { kind } = site;
  const stone = kind === 'keep' || kind === 'shrine' || kind === 'academy' || kind === 'tower';
  const width = kind === 'keep' ? 108 : kind === 'academy' ? 86 : Math.max(32, site.w + 10);
  terrace(p, x, y, width, rand, stone);
  if (kind === 'farm' || kind === 'lodge') {
    fence(p, x - 47, y + 2, x - 12, y + 10);
    fence(p, x + 16, y + 9, x + 43, y + 2);
  }
  // 原有木构的半格线条按原密度嵌入，庭院延伸在门槛以外。
  const source = house.sheet.paper, target = p.paper;
  for (let i = 0; i < source.data.length; i++) {
    if (!source.data[i]) continue;
    const u = (x - house.x) * 2 + i % source.width, v = (y - house.y) * 2 + Math.floor(i / source.width);
    if (u >= 0 && u < target.width && v >= 0 && v < target.height) target.data[v * target.width + u] = source.data[i];
  }
  if (kind === 'mine') oreTrack(p, x, y - 3, dx * 0.82, dy * 0.82 + 3);
  if (kind === 'keep') {
    rampart(p, x, y);
    gatePiers(p, x, y, site, land);
  }
  if (kind === 'shrine') {
    for (const s of [-1, 1]) {
      fence(p, x + s * 19, y + 12, x + s * 48, y + 4, 8, true);
      lantern(p, x + s * 25, y + 9);
    }
    const gateX = site.x + dx * 0.72, gateV = site.v + (ev - site.v) * 0.72;
    const offset = gateV - land.sample(gateX, gateV).height - site.v + land.sample(site.x, site.v).height;
    shrineGate(p, x + gateX - site.x, y + offset);
  }
  if (kind === 'farm' || site.name === '枫谷粮仓') {
    dryingRack(p, x - 42, y + 13, rand);
    hay(p, x + 39, y + 6, 8, rand);
    hay(p, x + 27, y + 12, 6, rand);
    vessel(p, x + 14, y + 8, 3.5, 0x2a9794);
  }
  if (kind === 'tower' || site.name === '苇洲渡口') {
    post(p, x + 27, y + 5, 1);
    lantern(p, x - 18, y + 3);
    vessel(p, x - 25, y + 4, 4, 0x498e8d);
  }
  if (kind === 'academy') {
    for (const sign of [-1, 1]) {
      fence(p, x + sign * 21, y + 12, x + sign * 84, y + 3, 8, true);
      lantern(p, x + sign * 23, y + 11);
    }
  }
  return { sheet: p, x, y };
}
