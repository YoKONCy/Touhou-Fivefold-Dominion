import { clamp, Ink, mix, ramp, randomStream, wash } from './pixels';
import { SUN } from './ridges';
import { FIELD_LANTERNS, hall, lantern, torii } from './shrine';

const meadow = [0x213741, 0x304f4c, 0x456553, 0x60794d, 0x85934f, 0xadb354, 0xe6ca68, 0xffdf8c];
const leaves = [0x1d2939, 0x203c3d, 0x355944, 0x57753d, 0x91a346, 0xd2bb59, 0xfada76];
const flowers = [0x543648, 0x843d5b, 0xae506d, 0xd8667b, 0xf28b92, 0xffb19e, 0xffddc1];
const petals = [0xec9292, 0xf8b6a3, 0xffd5c0, 0xffebc7];

/** 先铺冷暖大色块，再顺着光向铺短草与断续的土路。 */
function drawMeadow(p: Ink) {
  const rand = randomStream(415);
  const path = [0x41444a, 0x746557, 0xa08259, 0xcba367, 0xffda85];
  for (let y = 0; y < p.height; y++) {
    const depth = (y - 124) / 371;
    const trail = 159 + depth * 305 - Math.sin(depth * 7.3) * 63;
    for (let x = 0; x < p.width; x++) {
      const edge = 121 + 5 * Math.sin(x / 82) + 3 * wash(x / 13, 50);
      if (y < edge) continue;
      const u = x + 1.4 * y;
      const body = wash(u / 134, y / 60);
      const leaf = wash(u / 29, y / 12);
      const grain = wash(x / 6, y / 3);
      const broken = grain * 0.36 + leaf * 0.37 + body * 0.27;
      const shade = Math.max(0, (150 - x) / 155, (x - 720) / 185, (depth - 0.63) * 2.4);
      const canopy = clamp((shade + broken * 1.6 - 1.23) * 3.4);
      const light = 0.72 - depth * 0.18 + (x / 880 - 0.5) * 0.085 - shade * 0.2 - canopy * 0.19 +
        (broken - 0.5) * 0.31 + (body - 0.5) * 0.16 + (rand() - 0.5) * 0.031;
      const patches = clamp(1.05 - Math.abs(x - trail + (leaf - 0.5) * 19) / (40 + 73 * depth) +
        (broken - 0.5) * 1.7 - 0.77 * depth);
      const tone = Math.round(light * 42) / 42;
      const grass = ramp(meadow, tone);
      p.dot(x, y, patches > 0 ? mix(grass, ramp(path, light), Math.round(patches * 9) / 9) : grass);
    }
  }
  for (let i = 0; i < 13500; i++) {
    const x = Math.floor(rand() * 878), y = Math.floor(129 + rand() * 365);
    const c = p.at(x, y);
    const bright = rand() > 0.49;
    const tint = mix(c, bright ? 0xffec94 : 0x143c42, rand() * 0.21);
    p.rect(x, y, 1 + rand() * 4, 1, tint);
    if (i % 8 === 0) {
      p.line(x, y, x - 1, y - 2, tint);
      p.line(x + 1, y, x + 2, y - 3, tint);
      p.dot(x + 2, y - 2, mix(c, 0xffdb78, 0.28));
    }
  }
  for (let i = 0; i < 73; i++) {
    const x = rand() * 880, y = 144 + rand() * 345;
    const c = p.at(x, y);
    const w = 2 + Math.floor(rand() * 5);
    p.rect(x - 1, y, w + 1, 1, mix(c, 0x222537, 0.48));
    p.rect(x, y - 1, w, 1, mix(c, 0xae9080, 0.75));
    p.rect(x + 1, y - 2, w - 2, 1, mix(c, 0xffdc97, 0.58));
  }
}

/** 每一簇叶片有自己的背光面，碎边顺枝条方向舒展。 */
function foliage(p: Ink, x: number, y: number, r: number, pal: number[], bias: number, rand: () => number) {
  p.oval(x, y, r * 0.84, r * 0.5, pal[Math.max(0, bias)]);
  for (let i = 0; i < 38; i++) {
    const a = rand() * Math.PI * 2, dist = Math.sqrt(rand());
    const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist;
    const w = (0.1 + rand() * 0.22) * r;
    const u = x + r * dx, v = y + r * dy * 0.62;
    const shade = Math.max(0, Math.min(4, Math.round(bias + (dx * 0.6 - dy + rand()) * 1.5)));
    p.oval(u, v, w, w * 0.68, pal[shade]);
    for (let j = 0; j < w * 3; j++) {
      const edge = j % 2 === 0;
      const px = u + (rand() - 0.4) * 2.65 * w, py = v + (rand() - 0.66) * 1.8 * w;
      const col = pal[shade + (edge ? 1 : rand() < 0.8 ? 0 : 2)];
      p.rect(px, py, 1 + rand() * 2, 1, col);
      if (j % 4 === 0) p.rect(px + 1, py - 1, 2, 1, col);
    }
  }
}

const CHERRIES = [[293, 123, 1], [25, 129, -1], [865, 128, -1]] as const;

function blossomTree(p: Ink, x: number, ground: number, side: number, rand: () => number) {
  const point = (u: number, v: number): [number, number] => [x + side * u, ground - v];
  const bark = 0x30263b;
  p.poly([[ -20,0], [-9,10], [1,44], [-11,80], [2,78], [13,52], [39,76], [48,73],
    [19,40], [11,13], [25,0], [7,4], [3,-1], [-6,3]].map(([u,v]) => point(u,v)), bark);
  for (const [u, v, tipX, tipY] of [[4,39,-50,68],[6,41,72,64],[-1,70,43,107],[24,60,76,96],[-26,53,-55,90]]) {
    p.poly([point(u,v), point(u,v+8), point(tipX,tipY+2), point(tipX,tipY-2)], bark);
    p.line(...point(u, v + 7), ...point(tipX, tipY + 1), 0x805058);
  }
  for (let i = 0; i < 26; i++) {
    const v = rand() * 39 + 5, u = v * 0.25 + rand() * 10 - 3;
    p.line(...point(u,v), ...point(u+2,v+7), i % 3 ? 0x533342 : 0x9d6559);
  }
  for (const [u, v, r] of [[-62,78,24],[-39,85,32],[-19,76,22],[45,69,25],[71,72,19],[92,73,13],
    [8,101,37],[56,98,33],[88,98,24],[115,102,16],[-41,114,38],[32,123,35],[76,125,41],[123,123,26]]) {
    foliage(p, ...point(u, v), r, flowers, v > 85 ? 2 : 1, rand);
  }
  for (let i = 0; i < 310; i++) {
    const u = rand() * 210 - 68, v = rand() * 66 + 48;
    p.rect(...point(u, v), i % 3 ? 1 : 2, 1, petals[i % 4]);
  }
}

function framing(p: Ink, front: Ink, rand: () => number) {
  for (const side of [0, 1]) {
    const sx = (dx: number) => side ? p.width - 1 - dx : dx;
    for (let i = 0; i < 14; i++) {
      foliage(front, sx(i * 9), 7 - i * 3 + (i % 3) * 4, 16 + rand() * 12, leaves, 0, rand);
      foliage(p, sx(i * 9), 494 + i * 1.5 - (i % 4) * 4, 13 + rand() * 11, leaves, 0, rand);
      if (i < 6) foliage(p, sx(0), 479 - i * 10, 14, leaves, 1, rand);
    }
    for (let i = 0; i < 105; i++) {
      const u = rand() * 170, y = 491 - 44 * Math.exp(-u / 40) + rand() * 13;
      const x = sx(u), h = rand() * 14;
      p.line(x, y, x + h / 3, y - h, leaves[1 + i % 4]);
      if (i % 3 === 0) p.rect(x + h / 3, y - h, 2, 2, petals[i % 4]);
    }
  }
}

/** 草地与神社在山前单独成层，天空、山谷从屋脊与树冠的间隙透出。 */
export function paintSpringField() {
  const p = new Ink(880, 495);
  const rand = randomStream(4813);
  drawMeadow(p);
  for (let x = 0; x < 900; x += 6) {
    const depth = Math.max(0, (440 - x) / 300, (x - 752) / 140);
    const h = 6 + rand() * 16 + depth * 31, y = 122 + Math.sin(x / 82) * 6;
    if (x < 356 || x > 790) {
      p.rect(x, y - h, 2, h, 0x333043);
      for (let j = 0; j < h * 0.8; j++) {
        const w = rand() * (2 + j * 0.23);
        p.rect(x - w, y - h + j, 2 * w + 1, 1, j % 4 ? 0x273944 : 0x3f5145);
      }
    }
    foliage(p, x, y - depth * 3, 5 + rand() * 9, leaves, x > 370 && x < 785 ? 2 : 1, rand);
  }
  hall(p);
  const trees = new Ink(p.width, 132);
  const front = new Ink(p.width, 146);
  for (const [x, y, side] of CHERRIES) blossomTree(trees, x, y, side, rand);
  for (let x = 1; x <= 880; x += 7) {
    if (x > 88 && x < 222) continue;
    const deep = x < 90 || x > 805 || x > 221 && x < 338;
    if (deep || rand() < 0.44) foliage(front, x, 122 + Math.sin(x / 82) * 5, (deep ? 9 : 4) + rand() * 6, leaves, 2, rand);
  }
  const gate = new Ink(p.width, 126);
  torii(gate);
  for (let i = 0; i < gate.data.length; i++) {
    if (gate.data[i]) front.data[i] = gate.data[i];
  }
  for (const [x,y] of FIELD_LANTERNS) lantern(p,x,y);
  // 林缘投下参差的叶影。远离交战中心的草地保留疏密不同的花簇。
  const shadow = randomStream(541);
  for (let i = 0; i < 135; i++) {
    const side = i % 2;
    const dist = shadow() ** 2 * 90;
    const x = side ? 879 - dist : dist;
    const y = 160 + shadow() * 320;
    for (let k = 0; k < 16; k++) {
      const u = Math.round(x + shadow() * 48 - 24), v = Math.round(y + shadow() * 14 - 7);
      const c = mix(p.at(u, v), 0x162f42, 0.12 + shadow() * 0.19);
      p.oval(u, v, 2 + shadow() * 6, 1 + shadow() * 1.3, c);
    }
  }
  for (let i = 0; i < 85; i++) {
    const x = rand() * p.width, y = 154 + rand() * 329;
    if (x > 135 && x < 745 && y < 438 && i % 5) continue;
    for (let j = 0; j < 15; j++) {
      const u = x + rand() * 23, v = y + rand() * 6;
      const h = rand() * 5;
      p.line(u, v, u + 1, v - h, mix(p.at(u,v), 0x244638, 0.4));
      p.line(u, v, u - 2, v - h + 1, mix(p.at(u,v), 0xbee04d, 0.54));
      if (j % 3 === 0) p.rect(u, v - h, 2, 1, i % 3 === 0 ? 0xffada9 : 0xffda71);
    }
  }
  for (let i = 0; i < 1650; i++) {
    const x = Math.floor(rand() * 879);
    const drift = Math.pow(rand(), 3) * 355;
    const y = 130 + drift + Math.sin(x / 50 + drift / 30) * 9;
    const c = mix(p.at(x, y), petals[i % 4], rand() * 0.58 + 0.27);
    p.rect(x, y, i % 3 === 0 ? 2 : 1, 1, c);
  }
  framing(p, front, rand);
  return {
    field: warmHorizon(p), trees: warmHorizon(trees), front: warmHorizon(front),
    groveShadow: projectHorizon(trees), gateShadow: projectHorizon(gate),
  };
}

/** 从树冠和鸟居的实体像素取得影形，保留枝间空隙和参道上的透光。 */
function projectHorizon(outline: Ink) {
  const width = outline.width;
  const shadow = new Ink(width, 64);
  for (let x = 0; x < width; x++) {
    const ground = x < 75 || x > 700 ? 129 : 123;
    for (let y = 0; y < Math.min(ground, outline.height); y++) {
      if (!outline.data[y * width + x]) continue;
      const h = ground - y;
      const px = x - h * (0.5 + (SUN.x - x) * 0.00065);
      const py = ground - 123 + h * 0.4;
      shadow.rect(px, py, 2, 1, 0x191d3c);
    }
  }
  return shadow;
}

/** 金色侧光只染已有像素，空隙留给后方的山岚和彩云。 */
export function warmHorizon(p: Ink) {
  for (let y = 0; y < Math.min(154, p.height); y++) {
    for (let x = 0; x < p.width; x++) {
      if (!p.data[y * p.width + x]) continue;
      const ray = wash((x + y * 1.35) / 29, 81);
      const glow = Math.max(0, 1 - Math.hypot((x - SUN.x) / 260, (y - SUN.y) / 119));
      const strength = (0.055 + 0.12 * ray ** 3) * (1 - y / 154) + 0.27 * glow ** 2;
      p.dot(x, y, mix(p.at(x, y), 0xffbd7b, strength));
    }
  }
  return p;
}
