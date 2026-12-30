import { FineInk } from './fineInk';
import { Ink, mix } from '../spring/pixels';
import { lantern, torii } from './bridge';
import { balcony, bark, blossom, cream, crestRoof, front, gable, gold, ink, masonry, paperLamp, recess, red, roof, sacredRope, tileSets, vermilion, wood } from './architecture';
import { seed } from './relief';
import type { Scene } from './paint';

const cx = 157, left = 914 - cx, top = 360 - 302;
type CastleDetails = Pick<Scene, 'live' | 'lamps' | 'banners'>;

function flag(scene: CastleDetails, p: Ink, x: number, y: number, s: number) {
  p.rect(x - 1, y, 3, 51, ink);
  p.rect(x - 1, y, 1, 50, wood);
  p.oval(x, y - 1, 2, 2, gold);
  p.dot(x - 1, y - 2, cream);
  const u = x + Math.min(1, 13 * s);
  p.rect(u, y + 2, 13, 1, ink);
  const cloth = new Ink(12, 27);
  cloth.rect(0, 0, 12, 24, 0x911528);
  cloth.rect(1, 1, 10, 21, 0xc82024);
  cloth.rect(0, 1, 12, 1, gold);
  cloth.rect(0, 21, 12, 1, gold);
  cloth.rect(0, 2, 1, 19, vermilion);
  for (let i = 0; i < 12; i += 4) cloth.rect(i, 23, 3, 4, red);
  blossom(cloth, 6, 11, cream);
  if (scene.live) scene.banners.push({ x: left + u, y: top + y + 3, cloth });
  else {
    for (let j = 0; j < cloth.height; j++) {
      const slip = Math.round((1 - Math.cos(j * 0.26)) * 0.05 * j);
      for (let i = 0; i < cloth.width; i++) {
        const c = cloth.data[j * cloth.width + i];
        if (c) p.dot(u + slip + i, y + 3 + j, c);
      }
    }
  }
}

function pagoda(p: Ink, x: number) {
  p.rect(x - 1, 13, 3, 131, ink);
  for (let i = 0; i < 9; i++) {
    const r = Math.round(2 + i * 0.36), y = 21 + 3 * i;
    p.rect(x - r, y, 2 * r + 1, 2, 0x79402c);
    p.rect(x - r, y, 2 * r, 1, gold);
    p.dot(x - 1, y, cream);
  }
  p.oval(x, 16, 2, 3, gold);
  p.rect(x - 1, 10, 1, 8, cream);
  for (let i = 4; i >= 0; i--) {
    const base = 79 + i * 21, w = 10 + i * 2;
    front(p, x, base, w, 21, false);
    for (const s of [-1, 1]) {
      p.rect(x + s * w - 2, base - 15, 4, 14, red);
      p.rect(x + s * w - 2, base - 13, 1, 10, vermilion);
    }
    balcony(p, x, base - 1, w + 4);
    roof(p, x, base - 17, w + 13 + i, i ? 12 : 20, 2, true);
  }
}

// 外郭转角随石垣后退，瓦墙、铳眼与角石用同一条折线定位。
function walls(scene: CastleDetails, p: Ink) {
  const rand = seed(937);
  for (let u = 24; u < 291; u++) {
    const turn = Math.max(0, Math.abs(u - cx) - 62);
    const y = Math.round(219 - turn * 0.27), h = 29 - Math.round(turn * 0.2);
    const corner = Math.abs(u - cx) - 62;
    const cool = u > cx + 62;
    p.rect(u, y - 20, 1, h + 20, ink);
    p.rect(u, y - 16, 1, 15, cool ? 0xc38e6b : 0xffdea4);
    p.rect(u, y - 16, 1, 4, cool ? 0x734953 : 0xcc8655);
    p.rect(u, y - 24, 1, 8, tileSets[0][[0, 3, 2, 1][u % 4]]);
    p.dot(u, y - 25, cool ? 0x665978 : 0xb19a82);
    p.rect(u, y - 17, 1, 2, bark);
    p.rect(u, y - 2, 1, 2, wood);
    // 墙檐下的瓦当、椽头、外窄内宽的铳眼。
    if (u % 4 === 2) {
      p.oval(u - 0.5, y - 18.5, 1, 1, ink);
      p.rect(u - 1, y - 19.5, 1, 0.5, cool ? 0x637197 : 0xa9acc1);
      p.rect(u - 1, y - 16.5, 1, 1, 0xef9f4e);
    }
    if (u % 13 < 4) {
      const cut = u % 13 === 0 || u % 13 === 3;
      p.rect(u, y - 10, 1, 5, cut ? 0x915748 : recess);
      p.rect(u, y - 10, 1, 0.5, 0x522d3a);
      p.rect(u, y - 5.5, 1, 1, 0xe29c61);
      p.rect(u, y - 5, 1, 0.5, 0xffefa7);
    }
    if (u % 26 === 6) p.rect(u, y - 16, 1, 16, 0xc89069);
    for (let j = 1; j < h; j++) {
      const row = Math.floor(j / 6), joint = (u + row * 5) % 12;
      const bevel = Math.abs(corner - j * 0.2) < 6;
      const texture = Math.abs(Math.sin((u - joint) * 82 + row * 31)) * 0.39 + rand() * 0.09;
      const c = mix(0x373348, 0xb49678, texture + (cool ? 0.02 : 0.19) + (bevel ? 0.22 : 0) - j * 0.008);
      if (j % 6 !== 5 && joint > 0 && (joint !== 1 || j % 6)) {
        p.dot(u, y + j, c);
        if (j % 6 === 0) p.rect(u, y + j, 1, 0.5, mix(c, 0xffda96, 0.47));
        if (joint === 1) p.rect(u, y + j, 0.5, 1, mix(c, 0xd7af8a, 0.31));
        if (joint === 11 || j % 6 === 4) p.rect(u + 0.5, y + j + 0.5, 0.5, 0.5, mix(c, ink, 0.54));
      }
      if (j > h - 5 && rand() > 0.69) p.dot(u, y + j, rand() < 0.36 ? 0x84802e : 0x4d492c);
    }
  }
  for (const s of [-1, 1]) {
    const u = cx + s * 105;
    masonry(p, u, 228, 32, 30);
    front(p, u, 200, 21, 21, true);
    roof(p, u, 182, 32, 15);
    front(p, u, 169, 13, 13, true);
    roof(p, u, 157, 23, 13);
    gable(p, u, 157, 10);
    // 角石下压几团爬藤，背光的根部沿石缝垂落。
    for (let j = 0; j < 23; j++) {
      const dx = rand() * 15, a = u + s * (27 - dx), b = 201 + rand() * 4 + (16 - dx) * rand();
      p.rect(a, b, 3, 3, 0x34342c);
      p.rect(a, b, 2, 1, rand() < 0.45 ? 0xb99632 : 0x73803b);
      if (rand() < 0.3) p.dot(a, b - 1, 0xe59d26);
    }
    flag(scene, p, u + s * 27, 151, s);
  }
}

function approach(scene: CastleDetails, p: Ink) {
  const rand = seed(692);
  const step = [0xe6b37b, 0xb98e68, 0x776060, 0x453544];
  for (let j = 0; j < 84; j++) {
    const w = Math.round(21 + j * 0.14), y = 220 + j;
    const landing = j % 28 >= 23;
    for (let u = -w - 4; u <= w + 4; u++) {
      const edge = Math.abs(u) - w;
      let c = landing ? [0xb48668, 0xc4956d, 0xbf946f, 0xc69972, 0x584146][j % 28 - 23] : step[j % 4];
      if ((u + (j >> 2) * 4) % 15 === 0) c = mix(c, ink, 0.25);
      if (edge > -3) c = [0x372a38, 0x7b6669, 0xddaa76, 0xd6a773, 0x946e5c, 0x514052, ink][edge + 2];
      const shade = Math.max(0, (j < 16 ? (16 - j) / 26 : 0), (9 - Math.abs(u + w)) / 17);
      p.dot(cx + u, y, mix(c, 0x251e38, shade + rand() * 0.08));
    }
    if (j % 7 === 1) {
      for (const s of [-1, 1]) {
        const u = cx + s * (w - 4 - rand() * 3);
        p.rect(u, y, 2, 1, rand() < 0.5 ? 0xcd5226 : 0xffb734);
      }
    }
  }
  for (const s of [-1, 1]) {
    // 顺台阶放坡的朱栏，以半层错开亮漆和栏下阴影。
    for (let j = 0; j < 77; j++) {
      const u = cx + s * (22 + j * 0.14), y = 224 + j;
      p.rect(u - 1.5, y - 7, 3, 1, ink);
      p.rect(u - 1, y - 7, 1.5, 1, vermilion);
      p.rect(u - 1, y - 7, 0.5, 1, 0xffbb64);
      p.rect(u - 1, y - 3, 2, 1, bark);
    }
    for (let j = 0; j <= 77; j += 11) {
      const u = cx + s * (22 + j * 0.14), y = 224 + j;
      p.rect(u - 2, y - 11, 4, 12, ink);
      p.rect(u - 1.5, y - 10, 2.5, 10, red);
      p.rect(u - 1.5, y - 10, 0.5, 9, 0xff8441);
      p.rect(u - 2, y - 2, 4, 0.5, gold);
      p.oval(u, y - 11, 2, 1.5, 0x321f35);
      p.oval(u, y - 12, 1.5, 1.5, 0xc57b36);
      p.dot(u - 1, y - 13, cream);
    }
    for (let j = 0; j < 4; j++) {
      const u = cx + s * (29 + j * 3), y = 236 + j * 21;
      p.rect(u - 5, y - 2, 11, 5, ink);
      p.rect(u - 5, y - 2, 10, 2, 0xb19173);
      lantern(p, u, y - 2, 9);
      scene.lamps.push({ x: left + u, y: top + y - 14, size: 15 });
    }
  }
}

function gate(scene: CastleDetails, p: Ink) {
  p.rect(cx - 34, 187, 69, 41, ink);
  // 门洞中的青石路向上收窄，门扇藏在两侧的暗处。
  p.rect(cx - 14, 205, 29, 22, 0x141322);
  for (let i = 0; i < 11; i++) {
    p.rect(cx - 6 - i, 217 + i, 13 + 2 * i, 1, mix(0x332638, 0xbd8351, i / 14));
    p.dot(cx - 1 + (i % 3) * 4, 217 + i, bark);
  }
  // 门内第二道檐架与反光，沿纵深逐层收窄。
  p.rect(cx - 6, 210, 13, 7, 0x492639);
  p.rect(cx - 4, 212, 9, 5, 0xa34531);
  p.rect(cx - 2, 213, 5, 4, 0xf1933f);
  p.rect(cx - 7, 211, 14, 1, ink);
  for (const s of [-1, 1]) {
    for (const d of [6, 9, 12]) {
      p.rect(cx + d * s - 1, 207, 2, 6 + d, 0x4c2130);
      p.rect(cx + d * s - 0.5, 208, 0.5, 4 + d, 0xac4231);
      p.line(cx + d * s, 209, cx + (d - 3) * s, 207, 0xdf7642);
    }
    const mid = cx + s * 26, door = cx + s * 13;
    p.rect(mid - 9, 206, 19, 21, 0x651c28);
    for (let d = -8; d <= 8; d += 4) p.rect(mid + d, 210, 2, 15, red);
    for (const y of [209, 219, 224]) {
      p.rect(mid - 9, y, 19, 2, ink);
      for (const d of [-6, 0, 6]) p.dot(mid + d, y, 0xce8540);
    }
    p.rect(door - 2, 207, 5, 16, 0x50202c);
    p.rect(door - 1, 209, 1, 11, 0x8e3c2b);
    for (const d of [16, 35]) {
      const x = cx + s * d;
      p.rect(x - 3, 205, 7, 23, bark);
      p.rect(x - 2, 206, 4, 20, red);
      p.rect(x - 2, 208, 1, 18, vermilion);
      p.rect(x - 3, 223, 7, 5, recess);
      p.rect(x - 3, 223, 7, 1, gold);
    }
    paperLamp(p, mid, 213);
    scene.lamps.push({ x: left + mid, y: top + 213, size: 13 });
  }
  front(p, cx, 205, 35, 19, false);
  balcony(p, cx, 205, 39);
  roof(p, cx, 187, 51, 19, 0, true);
  gable(p, cx, 187, 24, true);
  p.rect(cx - 10, 199, 21, 10, ink);
  p.rect(cx - 9, 200, 19, 1, gold);
  p.rect(cx - 9, 207, 19, 1, gold);
  for (const s of [-1, 1]) {
    p.rect(cx + s * 9, 200, 0.5, 8, gold);
    p.line(cx + s * 8, 202, cx + s * 5, 204, gold);
    p.line(cx + s * 8, 206, cx + s * 5, 204, gold);
    p.dot(cx + s * 8, 204, cream);
  }
  blossom(p, cx, 204);
  sacredRope(p, cx, 207, 15);
}

/** 朱门、白壁和五重塔共用城台；由内院向外郭逐层覆盖。 */
export function castleArt(scene: CastleDetails = { live: false, lamps: [], banners: [] }) {
  const p = new FineInk(324, 310);
  pagoda(p, 257);
  for (const [u, v, w] of [[77, 161, 29], [218, 172, 36], [49, 186, 31], [267, 193, 26]]) {
    front(p, u, v, w, 22, true);
    roof(p, u, v - 19, w + 11, 20);
  }
  masonry(p, cx, 198, 78, 33);
  front(p, cx, 169, 59, 34, true);
  balcony(p, cx, 166, 62);
  roof(p, cx, 137, 78, 27, 0, true);
  for (const s of [-1, 1]) gable(p, cx + s * 36, 137, 22);
  front(p, cx, 113, 43, 26, true);
  roof(p, cx, 91, 59, 21, 0, true);
  gable(p, cx, 91, 22, true);
  front(p, cx, 74, 29, 27, false);
  balcony(p, cx, 74, 33);
  crestRoof(p, cx, 51, 44, 23);
  gable(p, cx, 51, 16);
  flag(scene, p, cx - 71, 79, -1);
  flag(scene, p, cx + 62, 93, 1);
  walls(scene, p);
  approach(scene, p);
  gate(scene, p);
  return p;
}

export function castle(scene: Scene) {
  const p = castleArt(scene);
  scene.place(p, 914, 443, cx, 302, false, 360);
  scene.shade(909, 407, 125, 26, 0.42);
  torii(scene, 909, 444);
}
