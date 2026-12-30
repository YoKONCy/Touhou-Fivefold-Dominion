import type { Encounter } from '../../strategy/rehearsal';
import { Ink, clamp, mix, ramp, randomStream, wash } from '../spring/pixels';
import { SUN } from '../spring/ridges';
import { balcony, front, paperLamp, roof, sacredRope } from '../valley/architecture';
import { bluff, dim, lightPool, stamp, tree } from './ink';
import { settlements, skyline, terraces } from './horizon';

const tones = {
  grove: [0x7275a5, 0xc88aa0, 0xffb478, 0xffde92, 0xffeaba],
  ridge: [0x415883, 0x738fc1, 0xbfbdd2, 0xffdbc0, 0xfff0cf],
  marsh: [0x596b93, 0x85a7b6, 0xf1bd99, 0xffe4ac, 0xffeed7],
  bridge: [0x696c9a, 0xb195a7, 0xf4a986, 0xffcd92, 0xffe5b0],
};
const nightSky = [0x0c102b, 0x1a2551, 0x324a7d, 0x697fb6, 0xb897ad];

function firmament(p: Ink, scene: Encounter) {
  const night = scene.phase === 'night', rand = randomStream(scene.seed);
  const radius = night ? 17 : 13;
  for (let y = 0; y < 124; y++) {
    const base = ramp(night ? nightSky : tones[scene.field], y / 106);
    for (let x = 0; x < p.width; x++) {
      const dx = x - SUN.x, dy = y - SUN.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const glow = 0.62 * Math.exp(-d / 95) + 0.35 * Math.exp(-d * d / 1400);
      let c = mix(base, night ? 0xa7e4ed : 0xfff4b7, glow);
      if (d <= radius) {
        const crater = night && wash(x / 4, y / 5) + wash(x / 3, y / 2) > 1.25;
        c = night ? crater ? 0xc2e5f7 : 0xf1fbef : 0xfff9da;
      } else if (night && rand() < 0.003 && y < 70) {
        c = mix(c, 0xeeefff, rand() * 0.77);
      }
      // 顺风拉出云底的细金边，明暗限定在少数几个色阶。
      const vapor = wash(x / 84 + scene.seed, y / 8) * 0.68 + wash(x / 28, y / 4) * 0.23 + wash(x / 8, y / 2) * 0.09;
      if (vapor > 0.61) {
        const edge = vapor < 0.64;
        const cloud = night ? edge ? 0x92b9e2 : 0x27305c : edge ? 0xffedb9 : 0xe59794;
        c = mix(c, cloud, (d < radius ? 0.18 : 0.46) * clamp(1.4 - y / 90));
      }
      p.dot(x, y, c);
    }
  }
  if (!night) {
    for (const [x, y, size] of [[548, 53, 2], [561, 48, 3], [570, 45, 2], [578, 50, 1], [590, 49, 2]]) {
      p.line(x - size, y - 1, x, y + 1, 0x66435f);
      p.line(x, y + 1, x + size, y - 1, 0x66435f);
    }
  }
}

function mountains(p: Ink, scene: Encounter) {
  const { field, seed } = scene;
  const ridge = field === 'ridge', night = scene.phase === 'night';
  const haze = night ? 0x798cbb : ridge ? 0xf5d9c6 : 0xffc798;
  const lit = night ? 0x9abbd9 : 0xffd7b6;
  const shadow = night ? 0x242d58 : ridge ? 0x414e77 : 0x665677;
  const rand = randomStream(31 + seed);
  // 雪岭的山脊逐级推近。沟谷在峰顶汇合，向阳的斜面有更长的积雪。
  if (ridge || field === 'bridge' && scene.survey?.crossing?.kind !== 'ford') {
    const peaks = ridge ? [[288, 26, 1.24], [569, 36, 1.24], [445, 12, 1.54]] : [[508, 44, 1.6]];
    for (const [cx, cy, ratio] of peaks) {
      for (let x = 0; x < p.width; x++) {
        const dx = x - cx;
        const top = Math.round(cy + Math.abs(dx) / ratio * (0.68 + wash(x / 27, 190) * 0.47)
          + (wash(x / 6, 28) - 0.5) * 5);
        for (let y = top; y < 114; y++) {
          const facet = (dx + (wash(x / 6, y / 8) - 0.5) * 6) / (y - cy + 12);
          const plane = wash(facet * 9, 93) * 0.58 + wash(22 * facet, y / 17) * 0.3 + rand() * 0.12;
          const ice = y < cy + 9 + 40 * plane + Math.abs(dx) * 0.12;
          const sun = clamp(plane * 1.3 + dx / 160 - (ice ? 0.04 : 0.42));
          const rock = mix(shadow, ice ? lit : mix(shadow, lit, 0.64), Math.round(sun * 7) / 7);
          p.dot(x, y, mix(rock, haze, 0.12 + 0.72 * clamp((y - cy) / 90)));
        }
      }
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < p.width; x++) {
      const bowl = Math.abs(x - 440) / 440;
      const slope = 0.6 * wash(x / 120, seed + layer) + 0.4 * wash(x / 28, 46 + layer);
      const relief = scene.survey ? scene.survey.cells.reduce((height, cell) => {
        const d = (x - 440 - cell.u * 152) / 128;
        const ridge = cell.terrain === 'cliff' ? 15 : 0;
        return Math.max(height, (cell.rise * 22 + ridge) * Math.max(0, 1 - d * d));
      }, 0) : 0;
      const top = Math.round(99 + layer * 14 - bowl * (field === 'marsh' ? 15 : 42) - slope * 23 - rand() * 3 - relief);
      const hue = mix(shadow, night ? 0x0a1933 : 0x22344b, layer * 0.43);
      for (let y = top; y < p.height; y++) {
        const facet = wash((x - y * 0.24) / 12, y / 18 + layer);
        const fog = 0.34 - layer * 0.13 + (y - top) / 68 + facet * 0.18 + wash(x / 88, y / 4) * 0.18;
        p.dot(x, y, mix(hue, haze, Math.min(0.88, fog)));
      }
    }
  }
}

// 鸟居、驿楼和临水亭保留河谷同款瓦筒与朱漆，在战场远景按各自的景深缩放。
function gate(p: Ink, x: number, y: number) {
  for (const sign of [-1, 1]) {
    const u = x + sign * 32;
    p.poly([[u - 5,y],[u - 4 - sign * 4,y - 61],[u + 4 - sign * 4,y - 61],[u + 5,y]], 0x4a2033);
    p.line(u - 2 - sign * 4, y - 56, u - 2, y - 3, 0xe8522d);
    p.line(u - 1 - sign * 4, y - 56, u - 1, y - 3, 0xc53828);
    p.line(u - sign * 4, y - 56, u, y - 3, 0xa9262c);
    p.rect(u - 6, y - 7, 13, 8, 0x232139);
    p.rect(u - 6, y - 8, 13, 2, 0xb18458);
    p.rect(u - 8, y - 1, 17, 3, 0x473841);
  }
  p.rect(x - 40, y - 48, 81, 5, 0x702333);
  p.rect(x - 40, y - 48, 81, 2, 0xdb4c2e);
  for (let i = -52; i <= 52; i++) {
    const a = y - 62 - 7 * (i / 52) ** 4;
    p.rect(x + i, a, 1, 8, 0x231c35);
    p.rect(x + i, a + 5, 1, 3, 0xab332b);
    p.dot(x + i, a, 0xf7b258);
  }
  p.rect(x - 6, y - 58, 13, 14, 0xc6904a);
  p.rect(x - 5, y - 57, 11, 12, 0x301f31);
  p.oval(x, y - 51, 2, 3, 0xfccb63);
  sacredRope(p, x, y - 41, 27);
  for (const s of [-1, 1]) paperLamp(p, x + 37 * s, y - 36);
}

function overlook(p: Ink, scene: Encounter) {
  const { field, seed } = scene;
  const night = scene.phase === 'night';
  const rand = randomStream(seed * 3 + 19);
  const haze = night ? 0x242f59 : field === 'ridge' ? 0xbbacba : 0xd19886;
  // 一层遥远的杉林，树冠被雾埋住一小段。
  for (let x = 0; x < p.width; x += 2 + rand() * 6) {
    const base = 125 - 11 * Math.sin(x / 73 + seed);
    const h = 3 + 10 * rand();
    const c = mix(0x20233d, haze, 0.35 + rand() * 0.25);
    p.poly([[x - h * 0.4, base + 6], [x, base - h], [x + h * 0.43, base + 6]], c);
  }
  const near = new Ink(p.width, p.height);
  const homes = scene.survey ? skyline(scene.survey, field === 'bridge') : [];
  const ford = scene.survey?.crossing?.kind === 'ford';
  if (scene.survey?.fields && field !== 'bridge' && field !== 'marsh') terraces(near, seed);
  if (field === 'bridge' && !ford) {
    bluff(near, 0, 422, 129, 165, 33, false);
    bluff(near, 481, 879, 127, 165, 16, false);
    for (let x = 416; x < 487; x++) {
      const c = mix(0x406386, 0xffefc6, 0.22 + wash(x * 1.6, 7) * 0.7);
      near.rect(x, 113 + rand() * 4, 1, 44, c);
      near.rect(x, 117 + rand() * 15, 1, rand() * 21, mix(c, 0xe2f7d4, 0.53));
    }
    for (let j = 0; j < 68; j++) near.oval(415 + rand() * 73, 148 + rand() * 10, rand() * 8, 1 + rand() * 3, 0xc3e8da);
  } else if (field === 'ridge') {
    bluff(near, 0, 248, 109, 172, 14, true);
    bluff(near, 708, 879, 112, 172, 58, true);
    for (let j = 0; !scene.survey && j < 204; j++) {
      const x = j + 223, t = j / 204;
      const y = 96 + Math.sin(t * Math.PI) * 18 + t * 24;
      near.rect(x, y, 1, 4, 0x3e2935);
      near.dot(x, y, 0xe2bc91);
      near.dot(x, y - 8, 0x613639);
      if (j % 13 === 0) near.rect(x, y - 10, 2, 13, 0x572e34);
    }
  }
  if (field === 'marsh' || ford) {
    for (let y = 121; y < p.height; y++) {
      for (let x = 0; x < p.width; x++) {
        const a = wash(x / 21, y * 0.65) * 0.37 + Math.max(0, 0.46 - Math.abs(x - 630) / 280);
        near.dot(x, y, mix(0x2d5476, 0xffdb91, a));
      }
    }
    for (const [x, y] of [[428, 137], [394, 145]]) {
      near.poly([[x - 17,y - 2],[x + 16,y - 2],[x + 11,y + 2],[x - 12,y + 2]], 0x392c43);
      near.rect(x - 2, y - 22, 1, 20, 0x402940);
      near.poly([[x - 1,y - 22],[x + 9,y - 6],[x - 1,y - 6]], 0xffd49c);
      near.poly([[x - 4,y - 17],[x - 11,y - 7],[x - 4,y - 7]], 0xc78062);
    }
    if (!scene.survey || homes.some(h => h.place.name === '苇洲渡口')) {
      for (let i = 0; i < 12; i++) near.rect(575 + i * 18, 132, 3, 19, 0x40263b);
      near.rect(570, 130, 235, 5, 0x6a3843);
      near.rect(570, 129, 235, 2, 0xe69554);
      for (let i = 0; i < 30; i++) {
        near.rect(577 + 7 * i, 124, 1, 8, 0xb84230);
        near.rect(577 + 7 * i, 125, 8, 1, 0xdb5d31);
      }
    }
  }
  const count = scene.survey ? Math.round(24 + 61 * scene.woods) : 66;
  for (let i = 0; i < count; i++) {
    const x = rand() * 915 - 18;
    if (field === 'marsh' && x > 248 && x < 745 || field === 'bridge' && x > 396 && x < 512) continue;
    if (homes.some(a => Math.abs(a.x - x) < a.radius * 0.65)) continue;
    const conifer = field === 'ridge' || rand() > 0.58;
    tree(near, x, 140 + rand() * 18, conifer ? 22 + rand() * 27 : 8 + rand() * 9,
      conifer ? 5 : i % 3, i * 731 + seed, haze, 0.3 + rand() * 0.27);
  }
  if (scene.survey) {
    const glow = settlements(near, homes, night);
    if (night) dim(near);
    stamp(p, near, 0, 0, haze, field === 'marsh' ? 0.13 : 0.16);
    glow(p);
    return;
  }
  const x = field === 'marsh' ? 696 : field === 'ridge' ? 193 : field === 'bridge' ? 721 : 330;
  const base = field === 'ridge' ? 98 : field === 'marsh' ? 126 : 140;
  const levels = field === 'ridge' ? 1 : field === 'grove' ? 3 : 2;
  for (let i = 0; i < levels; i++) {
    const y = base - i * 21, w = 32 - i * 6;
    front(near, x, y, w - 9, 21, i === 0 && field !== 'marsh');
    balcony(near, x, y - 2, w - 7);
    roof(near, x, y - 21, w, 12, field === 'marsh' ? 2 : 0, i === levels - 1);
  }
  if (field === 'grove') gate(near, 562, 154);
  if (night) dim(near);
  stamp(p, near, 0, 0, haze, field === 'marsh' ? 0.13 : 0.18);
  for (let floor = 0; floor < levels; floor++) {
    for (const d of [-1, 1]) {
      const u = x + d * (15 - floor * 4), v = base - floor * 21 - 8;
      lightPool(p, u, v, 12, 11, 0xff8739, night ? 0.58 : 0.19);
      p.rect(u, v - 1, 2, 3, 0xffdb85);
    }
  }
  if (field === 'grove') for (const u of [525, 599]) {
    lightPool(p, u, 118, 17, 17, 0xff9627, night ? 0.68 : 0.24);
    paperLamp(p, u, 118);
  }
}

// 战书与战斗背景共用同一张地貌远景，绘制只依赖地点种子和时段。
export function paintVista(scene: Encounter) {
  const p = new Ink(880, 174);
  firmament(p, scene);
  mountains(p, scene);
  overlook(p, scene);
  return p;
}
