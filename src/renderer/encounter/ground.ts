import { track } from '@data/maps/valleyEncounter';
import { fieldRelief } from '@data/maps/fieldRelief';
import type { Encounter } from '../../strategy/rehearsal';
import { Ink, clamp, mix, ramp, randomStream, wash, type Point } from '../spring/pixels';
import { rock } from '../valley/woods';
import { tree, stamp, dim, lightPool } from './ink';
import { paintCrossing } from './crossing';
import { skyline } from './horizon';
import { groundUse, mineRailway, structures } from './landUse';

const grass = {
  grove: [0x20253a, 0x364643, 0x626b3e, 0x95913e, 0xc9ad51, 0xedc65a, 0xffea9d],
  bridge: [0x212943, 0x334d48, 0x586a45, 0x838b43, 0xaaa84f, 0xdfbe67, 0xffde8d],
  ridge: [0x23253e, 0x3a415e, 0x5a6372, 0x85827b, 0xa9ab9c, 0xc9cfcd, 0xffebd3],
  marsh: [0x1f2a45, 0x255052, 0x426851, 0x778c52, 0x9da55b, 0xc3ba76, 0xf5d883],
};
const dust = [0x3f3344, 0x795143, 0x9e6d50, 0xd29c65, 0xe6bf82, 0xffde96];
const gravel = [0x3c344b, 0x594a5b, 0x8b7673, 0xb69c88, 0xd8bca0, 0xf6d4ae];
const litter = [0xf6a222, 0xd34322, 0xab3728, 0xfdcb50, 0xb66831];

function meadow(scene: Encounter) {
  const p = new Ink(880, 495);
  const { seed, field, survey } = scene;
  const land = survey && fieldRelief(survey);
  const leaf = grass[field];
  const cold = field === 'ridge' || survey?.crossing?.kind === 'rope';
  const rand = randomStream(seed * 13 + 97);
  const roadWidth = field === 'bridge' ? 26 : !land && field === 'marsh' ? 13 : 19;
  for (let x = 0; x < p.width; x++) {
    const road = track(x, scene);
    const width = roadWidth + wash(x / 32, 132) * 6;
    const horizon = 154 + Math.round(6 * Math.sin(x / 64) + wash(x / 6, seed) * 5);
    for (let y = horizon; y < p.height; y++) {
      const d = (y - 154) / 341;
      const u = x + y * 1.48;
      const sun = wash(u / 137, y / 67 + seed);
      const leafShade = wash(u / 30, y / 13 + seed) * 0.6 + wash(x / 8, y / 5) * 0.4;
      const grain = wash(x / 4, y / 2);
      const verge = Math.max(0, Math.abs(x - 440) / 195 - 1.52, d * 3.7 - 2.8, (0.12 - d) * 3);
      const canopy = clamp((verge + leafShade * 0.7 + sun * 0.52 - 1.06) * 3.8);
      const light = 0.62 + (sun - 0.5) * 0.23 + (leafShade - 0.5) * 0.24 + (grain - 0.5) * 0.1
        - verge * 0.28 - canopy * 0.21 + rand() * 0.038;
      const dusting = cold && grain * 0.25 + leafShade * 0.35 + sun * 0.4 > 0.62;
      const shade = land ? land.forest(x, y) * 0.13 + land.cliff(x, y) * 0.09 - land.hill(x, y) * 0.04 : 0;
      const tone = Math.round((light - shade + (dusting ? 0.18 : 0)) * 46) / 46;
      const gap = land ? Math.max(0, land.road(x, y) + (leafShade - 0.5) * 8)
        : Math.abs(y - road + (leafShade - 0.5) * 11);
      const branch = !land && field === 'grove' && y < road ? Math.abs(x - 562 + (y - 154) * 0.59) : 200;
      const trail = Math.min(gap / width, branch / (13 + d * 33));
      const path = clamp(1.96 - trail * 1.7 + (grain - 0.5) * 0.6 - leafShade * 0.3);
      const rut = Math.abs(gap - width * 0.44) < 1.35 && wash(x / 14, y / 5) > 0.34;
      const c = mix(ramp(leaf, tone), ramp(cold ? gravel : dust, tone + (rut ? -0.07 : 0.02)), path * 0.89);
      p.dot(x, y, land && survey ? groundUse(land, survey, x, y, c, tone, grain, path) : c);
    }
  }
  // 画短草、碎石和被风卷到路边的落叶。主通道与部队展开区压低纹理对比。
  for (let i = 0; i < 11900; i++) {
    const x = Math.floor(rand() * 880), y = Math.floor(166 + rand() * 329);
    const c = p.at(x, y);
    const bright = rand() > 0.5 ? 0xffe59b : 0x242541;
    const tint = mix(c, bright, rand() * 0.19);
    const h = land ? land.road(x, y) : Math.abs(y - track(x, scene));
    p.rect(x, y, 1 + 3 * rand(), 1, tint);
    if (i % 10 === 0 && h > 21) {
      const dy = rand() * 3 + 1;
      p.line(x, y, x - 2, y - dy, mix(c, 0x192438, 0.3));
      p.line(x + 1, y, x + 2, y - dy - 1, mix(c, 0xf0d877, 0.31));
      p.rect(x + 2, y - 1, 2, 1, tint);
    }
    if (i % 31 === 0 && h < 30) {
      const w = 1 + rand() * 4;
      p.rect(x, y + 1, w, 1, mix(c, 0x2b2438, 0.4));
      p.rect(x, y, w, 1, mix(c, 0xf7d9a2, 0.47));
    }
    if (i % 8 === 0 && h > 9 && wash(x / 45, y / 24) > 0.55) {
      const hue = cold ? 0xf6f1ef : litter[i % 5];
      p.rect(x, y, 2, 1, mix(c, hue, 0.83));
      if (rand() < 0.4) p.dot(x + 2, y - 1, mix(c, hue, 0.69));
    }
  }
  if (survey?.rail.length) mineRailway(p, survey, seed);
  return p;
}

function waymark(p: Ink, lamps: Point[], x: number, y: number, banner: boolean) {
  lightPool(p, x - 13, y + 2, 23, 4, 0x211b31, 0.52);
  p.rect(x - 6, y - 5, 13, 6, 0x322438);
  p.rect(x - 5, y - 5, 9, 3, 0x755854);
  p.rect(x - 6, y - 6, 13, 2, 0xa58769);
  p.rect(x - 2, y - 35, 5, 30, 0x45243a);
  p.rect(x + 1, y - 35, 2, 29, 0xb66d3c);
  p.rect(x - 9, y - 34, 19, 3, 0x332136);
  p.rect(x - 8, y - 34, 17, 1, 0xdf9345);
  p.poly([[x - 11,y - 34],[x - 3,y - 40],[x + 3,y - 40],[x + 11,y - 34]], 0x23253f);
  p.line(x, y - 39, x + 8, y - 35, 0x907f8f);
  p.rect(x - 1, y - 42, 3, 3, 0x4e3241);
  p.dot(x, y - 42, 0xffdd82);
  lamps.push([x, y - 24]);
  if (!banner) return;
  p.rect(x - 16, y - 55, 2, 56, 0x312432);
  p.rect(x - 32, y - 53, 20, 2, 0x753531);
  p.rect(x - 30, y - 51, 12, 32, 0x791832);
  p.rect(x - 29, y - 50, 9, 29, 0xba3331);
  p.rect(x - 30, y - 47, 12, 1, 0xf79842);
  p.poly([[x - 24,y - 46],[x - 20,y - 37],[x - 24,y - 30],[x - 28,y - 37]], 0xffdf88);
  p.rect(x - 26, y - 39, 4, 4, 0x992732);
  p.rect(x - 30, y - 23, 12, 1, 0xf4a949);
}

export function paintGround(scene: Encounter) {
  const p = meadow(scene);
  const cold = scene.field === 'ridge' || scene.survey?.crossing?.kind === 'rope';
  const homes = scene.survey ? skyline(scene.survey, scene.field === 'bridge') : [];
  const land = scene.survey && fieldRelief(scene.survey);
  const rand = randomStream(scene.seed + 747);
  const count = land ? Math.round(14 + scene.woods * 38) : 49;
  for (let i = 0; i < count; i++) {
    const x = rand() * 880, y = 156 + rand() * 15;
    if (homes.some(h => Math.abs(x - h.x) < h.radius + 16)) continue;
    if (land && (land.road(x, y) < 39 || land.crop(x, y) > 0.26 || land.rail(x, y) < 25)) continue;
    if ((!land || scene.field === 'bridge') && x > 394 && x < 625 || scene.field === 'marsh' && x > 236 && x < 760) continue;
    if (x > 662 && x < 770 && scene.field === 'bridge') continue;
    const pine = cold || rand() > 0.65;
    lightPool(p, x - 10, y + 2, 23, 7, 0x211934, 0.38);
    tree(p, x, y, pine ? 29 + rand() * 58 : 8 + rand() * 16,
      pine ? 4 + i % 2 : i % 3, i * 719, cold ? 0x77829e : 0x664052, 0.23);
  }
  const details = paintCrossing(p, scene);
  // 两侧的近景错开留出车道。树根以外的草丛只承担框景，不改变地形。
  for (const side of [1, -1]) {
    const edge = (d: number) => side === 1 ? d : 880 - d;
    for (const [pos, y, size, variety] of [[69,186,34,1], [24,221,50,0], [41,250,26,2],
      [6,351,31,3], [18,422,36,0], [77,468,30,1], [15,507,57,0]]) {
      const pine = cold && variety !== 2;
      const x = edge(pos);
      if (land && (land.road(x, y) < 40 || land.rail(x, y) < 28 || land.crop(x, y) > 0.45)) continue;
      lightPool(p, x - 29, y + 5, 70, 14, 0x141733, 0.55);
      tree(p, x, y, pine ? size * 3.3 : size, pine ? 5 : (variety + (side === 1 ? 0 : 1)) % 4,
        scene.seed + pos * 81, 0x29213b, y > 354 ? 0.31 : 0.09);
    }
    if (scene.field !== 'marsh' || scene.bank > 0) waymark(p, details.lamps, edge(108), 226, side === 1);
    if (scene.field !== 'marsh' || scene.bank < 0) waymark(p, details.lamps, edge(81), 377, false);
  }
  for (let i = 0; i < 90; i++) {
    const x = rand() * 890 - 5, y = 469 + rand() * 39;
    if (scene.field === 'bridge' && x > 343 && x < 562 || scene.field === 'marsh' && scene.bank > 0) continue;
    if (i % 6 === 0) {
      const boulder = rock(8 + i % 11, i * 937, !cold);
      boulder.resolve();
      stamp(p, boulder, x, y - 16);
    }
    for (let k = 0; k < 18; k++) {
      const u = x + rand() * 42 - 21, h = rand() * 16;
      const c = ramp(grass[scene.field], rand() * 0.49 + 0.1);
      p.line(u, y, u + 6, y - h, c);
      if (k % 5 === 0) p.line(u + 4, y - h + 3, u + 8, y - h - 3, mix(c, 0xffda87, 0.75));
    }
  }
  return { ground: p, ...details };
}

// 保持战斗层的根部锚点不变。林地只用低矮树丛，以免把可通过的地块画成树林墙。
export function obstacle(scene: Encounter, kind: 'forest' | 'rock', variant: number, special?: keyof typeof structures) {
  if (special) {
    const p = new Ink(30, 34);
    structures[special](p, variant);
    return scene.phase === 'night' ? dim(p) : p;
  }
  const p = new Ink(30, 34);
  if (kind === 'forest') {
    const pine = scene.field === 'ridge' || scene.survey?.crossing?.kind === 'rope';
    tree(p, 12, 28, pine ? 25 : 8, pine ? 5 : variant, scene.seed + variant * 44);
    tree(p, 21, 30, pine ? 16 : 5, pine ? 4 : (variant + 1) % 4, 451 + variant);
  } else {
    const cold = scene.field === 'ridge' || scene.survey?.crossing?.kind === 'rope';
    const outcrop = rock(14, scene.seed + variant * 989, !cold);
    stamp(p, outcrop.resolve(), 0, 2);
    if (cold) {
      // 沿石顶实际轮廓落几道积雪，留出露岩段。
      for (let x = 4; x < 27; x++) {
        for (let y = 0; y < 22; y++) if (p.data[y * p.width + x]) {
          if (wash(x / 6, variant) > 0.24) p.rect(x, y, 1, 1 + wash(x / 4, y) * 2, 0xc6d2de);
          break;
        }
      }
    }
  }
  return scene.phase === 'night' ? dim(p) : p;
}
