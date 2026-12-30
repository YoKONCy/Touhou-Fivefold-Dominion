import type { Branch } from './paint';
import { mix } from '../spring/pixels';
import { type Passage, type Site } from '../../strategy/regions';
import { balcony, bark, blossom, cream, crestRoof, front, gable, gold, ink, masonry, paperLamp, red, roof, sacredRope, wood } from './architecture';
import { FineInk } from './fineInk';
import { seed, type Valley } from './relief';
import { stoneSteps } from './street';
import { cottage, inn, store } from './town';
import { lantern } from './bridge';
import { cobweb, crags, floodedCourt, sealedPath } from './provinceRelics';

export interface Stamp {
  sheet: FineInk;
  branches?: Branch[];
  waterline?: (u: number) => number | undefined;
  x: number;
  y: number;
}

function timber(p: FineInk, x: number, y: number, w: number, h: number) {
  p.rect(x, y, w, h, ink);
  p.rect(x + 1, y + 1, w - 2, h - 2, wood);
  p.rect(x + 1, y + 1, h > w ? 0.5 : w - 2, w > h ? 0.5 : h - 2, 0xe79042);
}

function grotto(p: FineInk, mine: boolean, nest: boolean) {
  crags(p, mine, nest);
  p.oval(108, 130, 24, 23, 0x292137);
  p.rect(84, 130, 48, 17, 0x201d32);
  p.oval(108, 132, 19, 20, 0x10132a);
  if (nest) return cobweb(p);
  if (!mine) return sealedPath(p);
  for (const s of [-1, 1]) {
    const u = 108 + s * 23;
    timber(p, u - 3, 108, 7, 41);
    p.line(u, 125, u - s * 14, 111, 0xdb7134);
    p.line(u, 126, u - s * 14, 112, wood);
    for (const y of [118, 139]) p.rect(u - 3, y, 7, 2, 0x414359);
    lantern(p, u + 10 * s, 151, 11);
    p.line(108 + s * 3, 137, 108 + s * 12, 158, 0xbd774e);
    p.line(109 + s * 3, 137, 109 + s * 12, 158, ink);
  }
  timber(p, 71, 105, 75, 8);
  roof(p, 108, 104, 43, 12, 2);
  for (let i = 0; i < 8; i++) {
    const a = 141 + i * 2, b = 147 - (i % 3) * 4;
    p.poly([[a - 4,b], [a - 1,b - 8], [a + 3,b - 4], [a + 4,b]], 0x274974);
    p.line(a - 3,b - 1,a - 1,b - 8,0x85ffff);
    p.line(a,b - 7,a + 2,b - 3,0x4993ce);
  }
  for (const x of [63, 77]) timber(p,x,68,5,80);
  for (let j = 0; j < 4; j++) {
    const y = 71 + j * 18;
    timber(p,60,y,25,4);
    p.line(66,y + 3,78,y + 18,0xf39344);
    p.line(78,y + 3,66,y + 18,wood);
  }
  timber(p,51,66,54,5);
  p.oval(72,68,9,9,ink);
  for (let i = 0; i < 8; i++) p.line(72,68,72 + Math.cos(i * 0.785) * 8,68 + Math.sin(i * 0.785) * 8,gold);
  p.line(99,71,99,98,ink);
}

// 新聚落沿用旧桥两岸的瓦、木、金具和石垣，轮廓及门前用途分别绘制。
export function landmark(site: Site): Stamp {
  const p = new FineInk(218,166), x = 108;
  const kind = site.kind;
  if (kind === 'mine' || kind === 'cave' || kind === 'nest') grotto(p,kind === 'mine',kind === 'nest');
  else if (kind === 'farm' || kind === 'lodge') {
    const lamp = (u: number, y: number) => paperLamp(p, u, y);
    if (site.name === '枫谷粮仓') store(p, lamp);
    else if (site.name === '山口驿') inn(p, lamp);
    else if (kind === 'farm') cottage(p, 28, 3, 1, 'farm', lamp);
    else cottage(p, 27, 2, -1, 'shop', lamp);
    return { sheet: p, x: 68, y: 111 };
  } else if (kind === 'ruins') {
    floodedCourt(p, x);
  } else {
    const fort = kind === 'keep', school = kind === 'academy', shrine = kind === 'shrine';
    const w = fort ? 47 : school ? 40 : shrine ? 31 : 18;
    const tile = school ? 2 : shrine ? 1 : 0;
    if (fort || school) for (const s of [-1,1]) {
      const u = x + s * (w + 19);
      masonry(p,u,144,27,17);
      front(p,u,129,20,25,true);
      roof(p,u,105,29,17,tile);
      if (fort) {
        front(p,u,89,13,14,false);
        roof(p,u,76,22,14);
        gable(p,u,76,9);
      }
    }
    masonry(p,x,150,w + 9,15);
    front(p,x,136,w,29,!shrine);
    p.rect(x - 10,115,21,21,ink);
    for (let j = -9; j <= 9; j++) p.rect(x + j,116,1,19,j % 3 ? red : bark);
    for (const j of [118,128,133]) p.rect(x - 9,j,19,1.5,ink);
    paperLamp(p,x - 14,125);
    paperLamp(p,x + 14,125);
    roof(p,x,110,w + 10,19,tile,fort || shrine);
    gable(p,x,110,16,shrine);
    if (shrine) sacredRope(p,x,114,14);
    stoneSteps(p,x,135,12,6);
    const floors = fort || kind === 'tower' ? 2 : 1;
    for (let j = 0; j < floors; j++) {
      const y = 91 - j * 35, a = Math.max(11, w - 8 - 9 * j);
      front(p,x,y,a,21,fort || school);
      balcony(p,x,y,a + 4);
      if (fort && j === 1) crestRoof(p,x,y - 19,a + 10,18);
      else roof(p,x,y - 19,a + 10,15,tile,true);
      gable(p,x,y - 19,Math.min(14,a),true);
    }
    if (school) {
      p.oval(x,86,6,6,ink);
      p.oval(x,85,4,4,0x68edcb);
      p.oval(x + 1,84,3,3,0x144774);
    } else blossom(p,x,124,cream);
    if (fort) for (const s of [-1,1]) {
      const a = x + s * 51;
      timber(p,a,61,2,83);
      p.rect(a - 6,63,14,31,ink);
      p.rect(a - 5,64,12,29,red);
      blossom(p,a + 1,77,cream);
      p.rect(a - 5,90,12,1,gold);
    }
  }
  return { sheet: p, x, y: 150 };
}

function shallow(p: FineInk, x: number, y: number, pass: Passage, land: Valley) {
  const rand = seed(9172);
  const shore = (d: number) => {
    const ground = land.sample(pass.x + d, pass.v - d * 0.18);
    return y - 0.18 * d - ground.height;
  };
  for (const sign of [-1, 1]) {
    const span = sign < 0 ? 147 : 134;
    // 碎石河床分成透水的深色底层、泡沫带和露出水面的主石。
    for (let j = 0; j < 410; j++) {
      const d = sign * (55 + (span - 55) * rand());
      const u = x + d, v = y + 2 - 0.18 * d + (rand() - 0.5) * (11 + 24 * rand()) + 2.7 * Math.sin(d / 12);
      const r = 0.8 + rand() * 4;
      p.oval(u, v, r, r * 0.29, mix(0x186578, 0x85cbb1, rand() * 0.87));
      if (rand() < 0.42) p.rect(u - r, v - 0.5, r, 0.5, 0x9fe4c9);
    }
    for (let d = 43; d < span + 19; d += 6 + rand() * 5) {
      const r = 3 + rand() * 5;
      const a = d * sign, u = x + a, v = shore(a) + Math.sin(d * 0.16) * 2 + rand() * 3 - 1;
      const wet = d >= 54 && d <= span;
      if (wet) {
        p.oval(u + 1, v + 2, r * 1.26, r * 0.38, 0x286372);
        p.line(u - r, v + 1, u + r * 0.29, v + 3, 0xd0f4df);
        p.rect(u + r * 0.6, v + 3, r, 0.5, 0xa2e7e1);
      }
      p.poly([[u - r, v], [u - r * 0.5, v - 2], [u + r, v - 2], [u + r * 0.81, v + 2],
        [u - r * 0.72, v + 2.5]], wet ? 0x334759 : 0x534848);
      p.poly([[u - r, v], [u - r * 0.47, v - 2.5], [u + r * 0.55, v - 3], [u + r, v - 1],
        [u + 1, v + 0.5]], mix(0x697480, 0xd4bc8f, rand() * 0.74));
      p.line(u - r, v, u - 1, v - 2.5, 0xffe1a4);
    }
    for (let d = 5; d < 204; d += 1 + rand() * 2) {
      if (d > 53 && d < span) continue;
      const a = d * sign, u = x + a, v = shore(a);
      p.oval(u, v, 4, 2 + rand() * 3, mix(0xa77244, 0xe2b368, rand() * 0.79));
      if (rand() < 0.5) p.rect(u - 1, v + rand() * 5 - 2, 2.5, 0.5, 0xf8d39b);
    }
    for (const d of [42, span + 17]) {
      const u = x + sign * d, v = shore(sign * d) - 5;
      p.rect(u - 3, v, 8, 1.5, 0x574541);
      timber(p, u, v - 21, 2.5, 22);
      p.rect(u, v - 22, 2.5, 1.5, gold);
      p.poly([[u + 2, v - 20], [u + 13, v - 18], [u + 7, v - 16], [u + 12, v - 14],
        [u + 2, v - 13]], 0xc5422d);
      p.line(u + 3, v - 19, u + 9, v - 18, cream);
      p.rect(u - 0.5, v - 5, 3.5, 1, 0xb39254);
      for (let n = 0; n < 12; n++) {
        const a = (rand() - 0.5) * 14;
        p.line(u + a, v + 1, u + a + rand() * 5 - 2.5, v - 3 - rand() * 5, n % 2 ? 0xadbe56 : 0x346542);
      }
    }
  }
}

function suspension(p: FineInk, x: number, y: number, r: number) {
  const deck = (d: number) => y - 0.18 * d - 12 * Math.abs(d) / r;
  const rand = seed(692);
  for (const side of [-1, 1]) {
    for (let d = -r; d <= r; d += 0.5) {
      const u = x + d, v = deck(d);
      if (side === 1) {
        const seam = (d + r) % 5;
        p.rect(u, v - 7, 0.5, 17.5, ink);
        p.rect(u, v + 8, 0.5, 1.5, seam < 1 ? ink : bark);
        p.rect(u, v - 7, 0.5, 14, seam ? seam < 1.5 ? 0xc9874f : 0x925231 : bark);
        if (seam === 0.5) p.rect(u, v - 7, 0.5, 13, 0xf6c26e);
        if (seam === 2.5) for (const a of [-5, 4]) p.rect(u, v + a, 1, 1, ink);
        p.rect(u, v + rand() * 7 - 5, 0.5, rand() * 3, seam < 1 ? 0xe8a257 : 0x7e4229);
        p.rect(u, v + 6, 0.5, 0.5, 0xe99045);
      }
      const h = v + side * 6 - 10 - 7 * (d / r) ** 2;
      if (!(d % 9)) {
        p.line(u, h + 1, u, v + side * 6, ink);
        p.line(u + 0.5, h + 1, u + 0.5, v + side * 6, 0xe5ae59);
        p.rect(u - 1, h + 1, 3, 1, 0x623c36);
      }
      p.rect(u, h, 0.5, 2, ink);
      p.rect(u, h, 0.5, 0.5, d % 3 ? 0xf4cb77 : 0xae7142);
      if (side === 1 && d % 18 === 0) {
        p.rect(u - 2, h + 2, 4, 1.5, red);
        p.line(u, h + 3, u + 0.5, h + 7, 0xd6ece8);
      }
    }
    for (const a of [-r + 4, r - 4]) {
      const u = x + a, v = deck(a) + side * 6;
      p.rect(u - 4, v - 2, 10, 5, 0x433a48);
      p.rect(u - 4, v - 2, 9, 1.5, 0xb5ae9e);
      timber(p, u - 2, v - 26, 5, 26);
      for (const h of [23, 20, 16, 5]) p.rect(u - 2, v - h, 5, 1, 0xffc164);
      if (side === -1) lantern(p, u, v - 17, 9);
    }
  }
}

export function crossing(pass: Passage, land: Valley): Stamp {
  const r = pass.half * 41;
  const sheet = new FineInk(2 * r + 54, 155), x = r + 27, y = 84;
  if (pass.kind === 'rope') suspension(sheet, x, y, r);
  else shallow(sheet, x, y, pass, land);
  return { sheet, x, y };
}
