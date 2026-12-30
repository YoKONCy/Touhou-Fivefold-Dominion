import { FineInk } from './fineInk';
import { cottages } from '../../strategy/valley';
import { Ink, mix } from '../spring/pixels';
import { lantern, torii } from './bridge';
import { innDoor, lattice, pottery, stoneSteps, storeDoors, vessel } from './street';
import { millRace } from './mill';
import { seed, WIDTH, HEIGHT } from './relief';
import { GROUND, type Scene, SURFACE } from './paint';
import { balcony, bark, blossom, cream, front, gable, glaze, gold, ink, masonry, paperLamp, recess, roof, sacredRope, tileSets, vermilion, wood } from './architecture';

const center = 68, floor = 111;
type Kind = 'farm' | 'shop' | 'kiln' | 'inn' | 'mill' | 'store';
type Light = (x: number, y: number) => void;

function sacks(p: Ink, x: number, y: number) {
  for (const [u, v] of [[x - 4, y], [x + 4, y - 1], [x, y - 6]]) {
    p.oval(u, v - 3, 5, 4, ink);
    p.oval(u, v - 4, 4, 3, 0xb06b35);
    p.rect(u - 3, v - 5, 6, 2, 0xe3a451);
    p.rect(u - 2, v - 6, 3, 1, 0xffdc86);
    for (const i of [-2, 2]) p.rect(u + i, v - 6, 1, 5, 0x61302b);
  }
}

function barrel(p: Ink, x: number, y: number) {
  p.rect(x - 4, y - 8, 9, 8, ink);
  p.rect(x - 3, y - 8, 7, 7, wood);
  p.rect(x - 2, y - 8, 2, 7, 0xc4763a);
  for (const j of [2, 6]) p.rect(x - 4, y - j, 9, 1, 0x392c35);
  p.oval(x, y - 9, 4, 2, 0xe4a65d);
  p.oval(x, y - 9, 3, 1, 0x67352c);
}

function firewood(p: Ink, x: number, y: number) {
  p.rect(x - 8, y - 1, 16, 2, ink);
  for (let row = 0; row < 3; row++) {
    for (let j = 0; j < 4 - row; j++) {
      const u = x - 6 + j * 4 + 2 * row, v = y - 2 - row * 3;
      p.line(u, v - 1, u + 7, v - 4, bark);
      p.line(u, v - 2, u + 7, v - 5, 0xc17d45);
      p.oval(u, v, 2, 2, ink);
      p.oval(u, v, 1, 1, 0xe4a358);
      p.dot(u, v, wood);
    }
  }
}

function chimney(scene: Scene, p: Ink, x: number, v: number, u: number, y: number) {
  p.rect(u - 4, y, 9, 13, ink);
  for (let i = 0; i < 4; i++) {
    p.rect(u - 3, y + 3 * i, 7, 2, 0x78403a);
    p.rect(u - 3, y + 3 * i, i % 2 ? 2 : 4, 2, 0xb86d48);
  }
  p.rect(u - 6, y - 2, 13, 4, ink);
  p.rect(u - 6, y - 2, 12, 1, 0xb9a091);
  p.rect(u - 3, y - 3, 7, 1, recess);
  scene.vents.push({ x: x + u - center, y: v + y - floor - 3, size: 6 });
}

// 屋面和墙面共用斜向梁柱坐标。正面偏向街道，能看见另一侧的山墙和小气窗。
export function cottage(p: Ink, w: number, tile: number, side: number, kind: Kind, lamp: Light) {
  const palette = tileSets[tile], straw = tile === 3;
  const a = w - 7, h = kind === 'shop' ? 27 : 24, pitch = straw ? 24 : 18;
  const px = (i: number, j: number) => center + side * (i + j);
  const py = (i: number, j: number) => 102 + i * 0.19 - j * 0.5;
  const door = -5;
  const cloth = kind === 'kiln' ? 0xaa2531 : tile === 2 ? 0x118479 : 0x2d4174;
  // 跨过门槛的板廊，向前铺三层石阶。
  for (let i = -a - 2; i <= a + 2; i += 0.5) {
    const x = px(i, -3), y = py(i, -3);
    p.rect(x, y - 1, 0.5, 6, ink);
    p.rect(x, y, 0.5, 2, wood);
    p.rect(x, y, 0.5, 0.5, 0xc9834b);
    if (Math.abs(i - door) <= 7) {
      for (let j = 0; j < 3; j++) {
        p.rect(x - j * side, y + j * 2 + 2, 0.5, 2, 0x6e4241);
        p.rect(x - j * side, y + j * 2 + 2, 0.5, 1, 0xd99e6d);
      }
    }
  }
  for (let d = -a; d <= a + 21; d += 0.5) {
    const i = Math.min(a, d), j = Math.max(0, d - a), u = px(i, j), base = py(i, j), y = base - h;
    const sun = j ? side < 0 : side > 0;
    const bar = (top: number, size: number, c: number) => p.rect(u, top, 0.5, size, c);
    bar(y, h + 4, ink);
    bar(y + 3, h - 5, sun ? 0xffdda4 : 0xc4866a);
    bar(y + 2, 7, sun ? 0xb96648 : 0x66374d);
    bar(base - 5, 5, d % 3 ? wood : bark);
    bar(base - 5, 0.5, 0xe29952);
    const k = (d + 55) % 11;
    if (k < 2 || Math.abs(d - a) < 1 || d === -a) {
      bar(y + 2, h, k < 1 ? bark : ink);
      if (k === 0.5) bar(y + 9, 11, sun ? 0xdc6a34 : wood);
    } else if (k < 10) {
      bar(base - 16, 11, bark);
      if (k % 2.5 >= 0.5) {
        bar(base - 15, 8, sun ? 0xffad44 : 0xd8532c);
        bar(base - 14, 3, sun ? 0xffda7c : 0xf48b38);
        bar(base - 11, 0.5, wood);
      }
    }
    if (!j && Math.abs(i - door) <= 6) {
      bar(base - 17, 17, recess);
      bar(base - 10, 10, (i - door) % 3 ? 0x7c3b2d : ink);
      bar(base - 2, 0.5, bark);
      const fold = (i - door + 6) % 4;
      if (fold > 0) {
        bar(base - 17, 8.5, mix(cloth, recess, fold * 0.093));
        bar(base - 10, 0.5, cream);
        if (fold === 2) bar(base - 14, 1.5, gold);
      }
    }
    if (j) {
      const peak = Math.min(j, 21 - j) * (pitch / 10.5);
      bar(y - peak, peak + 1, sun ? 0xffe3ab : 0xd59263);
      if (j % 5 < 1) bar(y - peak, peak + 2, bark);
      bar(y, 3, bark);
      if (j >= 7 && j <= 14) bar(y - 9, 6, j % 1.5 ? recess : wood);
    }
  }
  // 两坡在屋脊合拢。茅草沿草束分层，瓦垄则按各自的曲面反光。
  for (const back of [true, false]) {
    for (let j = 0; j <= 32; j++) {
      const v = 10 + (back ? j : -j) / 2;
      const t = j / 32, eave = pitch * (1 - t) ** (straw ? 1.12 : 1.5);
      const width = a + 3 + Math.floor(t * 4);
      for (let i = -width; i <= width; i += 0.5) {
        const u = px(i, v), y = py(i, v) - h - eave - (straw ? 1 : 5) * (i / width) ** 8;
        const rib = (2 * i + 160) % 8;
        let color: number;
        if (straw) {
          const edge = j % 11;
          color = mix(0x693136, 0xffcd5e, 0.64 + 0.16 * Math.sin(i * 41 + Math.floor(j / 11) * 55) - edge * 0.033);
          if (edge === 10 || rib === 6) color = mix(color, 0x602938, 0.42);
          if (edge === 0) color = 0xf1ac54;
        } else {
          const light = 0.4 + 0.21 * Math.sin(t * Math.PI) - i * side / w * 0.09;
          color = glaze(palette, rib, j % 8, light);
        }
        p.rect(u, y, 0.5, 3, back ? mix(color, ink, 0.45) : color);
        if (j === 32) {
          p.rect(u, y + 0.5, 0.5, 5, ink);
          p.rect(u, y + 1, 0.5, 1, straw ? 0xc47c3d : palette[2]);
          p.rect(u, y + 3.5, 0.5, 0.5, straw ? wood : vermilion);
          if (rib === 2) p.rect(u, y + 1, 1, 1, straw ? bark : palette[4]);
        }
        if (Math.abs(i) >= width - 1) {
          p.rect(u, y, 0.5, 3.5, bark);
          p.rect(u, y, 0.5, 1.5, straw ? 0xd69d59 : palette[4]);
        }
      }
    }
  }
  for (let i = -a - 5; i <= a + 5; i += 0.5) {
    const u = px(i, 10), y = py(i, 10) - h - pitch - 2.5 * (i / (a + 5)) ** 8;
    p.rect(u, y - 3, 0.5, 6, ink);
    p.rect(u, y - 3, 0.5, 2, straw ? wood : palette[2]);
    p.rect(u, y - 3, 0.5, 0.5, palette[4]);
    if (straw && i % 9 === 0) {
      p.line(u - 3, y - 6, u + 3, y + 2, bark);
      p.line(u + 3, y - 6, u - 3, y + 2, ink);
      p.dot(u, y - 4, 0xf5cb79);
    }
  }
  const l = door + 9;
  lamp(px(l, -4), py(l, -4) - 11);
  if (kind === 'shop') {
    const x = px(-a + 2, -4), y = py(-a + 2, -4) - 12;
    p.rect(x - 1, y - 10, 2, 25, ink);
    p.rect(x - 6, y - 7, 12, 2, ink);
    p.rect(x - 5, y - 6, 10, 15, 0x782335);
    p.rect(x - 4.5, y - 5, 9, 13, 0xd5352f);
    p.rect(x - 4.5, y + 6.5, 9, 0.5, gold);
    blossom(p, x, y, cream);
    barrel(p, px(a + 2, 0), py(a, 0) + 5);
    // 店前竹棚和盛着橘子、柿子的浅筐。
    const stand = px(a - 9, -3), b = py(a - 9, -3);
    for (const s of [-1, 1]) p.rect(stand + s * 8, b - 14, 1, 19, ink);
    for (let i = -10; i <= 10; i++) {
      const top = b - 15 + side * i * 0.19;
      const c = (i + 12) % 6 < 3 ? cloth : 0xffdaa1;
      p.rect(stand + i, top, 1, 5, ink);
      p.rect(stand + i, top, 1, 3, c);
    }
    p.rect(stand - 9, b - 3, 19, 5, bark);
    for (let i = 0; i < 8; i++) {
      p.oval(stand - 7 + i * 2, b - 3 - (i % 3), 1.5, 1, i % 2 ? 0xf87626 : 0xffad31);
      p.dot(stand - 7 + i * 2, b - 4 - (i % 3), 0xa4bd42);
    }
    p.rect(stand - 9, b - 2, 19, 1, 0xffb450);
    for (let d = -8; d <= 8; d += 2) p.rect(stand + d, b - 1.5, 0.5, 3, 0xdf8a45);
    for (const d of [-7, 0, 7]) {
      const h = b - 10 + side * d * 0.19;
      p.rect(stand + d, h, 0.5, 2.5, 0x5a2836);
      p.rect(stand + d - 0.5, h + 2, 1.5, 2, 0xb22634);
      p.rect(stand + d, h + 2, 0.5, 1, gold);
    }
    if (tile === 2) {
      vessel(p, stand + 7, b + 4, 3, 0x36bbbe);
      vessel(p, stand + 3, b + 5, 2, 0xab482d);
    }
  }
  if (kind === 'farm') {
    firewood(p, px(a, 2), py(a, 0) + 6);
    sacks(p, px(-a - 6, -2), py(-a, 0) + 6);
    // 斜屋檐下晾着两排柿子，麻线沿檐口往下垂。
    const end = px(a, 1), top = py(a, 1) - 16;
    p.line(end - 2 * side, top, end + side * 15, top - 8, ink);
    for (let j = 0; j < 5; j++) {
      const u = end + side * (1 + j * 3), v = top - j * 1.5 - 1;
      p.rect(u, v, 0.5, 9, 0x873834);
      for (let n = 0; n < 3; n++) {
        const b = v + n * 3 + 2;
        p.oval(u, b, 1.5, 1.5, bark);
        p.oval(u, b - 0.5, 1, 1, n % 2 ? 0xff7a20 : 0xe84b19);
        p.rect(u - 0.5, b - 1, 0.5, 0.5, 0xffdd66);
      }
    }
  }
  if (kind === 'kiln') {
    const x = center + 24, y = 107;
    masonry(p, x, y, 14, 11);
    pottery(p, x, y);
    firewood(p, x - 15, y + 1);
  }
}

// 水边工坊下层架在石座上。二层的木板仓、吊梁和麻袋对应一楼的装卸廊。
function mill(p: Ink, lamp: Light) {
  const u = center;
  masonry(p, u, floor, 40, 11);
  p.rect(u - 30, 50, 59, 51, recess);
  for (let i = -29; i < 29; i++) {
    const c = [0x432432, 0xa4542e, 0x85402b, 0x75342a][(i + 32) % 4];
    p.rect(u + i, 56, 1, 42, c);
    if (i % 13 === 0) p.rect(u + i - 1, 54, 3, 45, ink);
  }
  for (const x of [u - 20, u + 16]) lattice(p, x, 62, 6, 8);
  p.rect(u - 7, 58, 13, 17, recess);
  p.rect(u - 6, 69, 11, 5, wood);
  for (const s of [-1, 1]) p.line(u + 5 * s, 69, u - 5 * s, 73, gold);
  roof(p, u - 1, 56, 39, 21, 2);
  gable(p, u - 1, 55, 14);
  // 磨坊以三枚麦穗为屋纹。
  for (let j = -1; j <= 1; j++) {
    p.line(u - 1, 56, u - 1 + j * 3, 49, gold);
    p.oval(u - 1 + j * 3, 49, 1, 2, j ? 0xffba45 : cream);
  }
  p.rect(u - 2, 48, 3, 13, bark);
  p.rect(u - 6, 57, 11, 3, ink);
  p.rect(u - 6, 57, 10, 1, 0xe59243);
  p.line(u + 3, 59, u + 3, 67, 0xb27a48);
  roof(p, u, 78, 40, 7, 2);
  p.rect(u - 10, 84, 19, 15, recess);
  p.rect(u - 9, 85, 6, 13, wood);
  p.rect(u - 9, 86, 5, 1, 0xe99349);
  p.rect(u - 9, 95, 5, 1, ink);
  p.line(u - 9, 95, u - 4, 87, 0xb36635);
  p.rect(u - 36, 99, 73, 5, ink);
  p.rect(u - 36, 99, 73, 2, 0xc5743e);
  stoneSteps(p, u - 1, 101, 9, 4);
  // 加固水车一侧的木框架，传动窗里露出半个铜齿盘。
  p.oval(u - 23, 91, 6, 6, ink);
  p.oval(u - 23, 91, 4.5, 4.5, 0xc27939);
  p.oval(u - 23, 91, 3.5, 3.5, recess);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6;
    p.rect(u - 24 + Math.cos(a) * 5, 90.5 + Math.sin(a) * 5, 1.5, 1, 0xf89938);
    if (i % 2 === 0) p.line(u - 23, 91, u - 23 + Math.cos(a) * 4, 91 + Math.sin(a) * 4, gold);
  }
  p.oval(u - 23, 91, 1.5, 1.5, ink);
  p.dot(u - 23.5, 90.5, gold);
  for (let i = -32; i <= 32; i += 16) {
    if (!i) continue;
    p.rect(u + i - 2, 82, 4, 18, ink);
    p.rect(u + i - 1, 84, 2, 15, wood);
    p.line(u + i, 88, u + i - Math.sign(i) * 6, 82, bark);
  }
  lamp(u + 10, 89);
  sacks(p, u + 21, 99);
  barrel(p, u + 32, 109);
}

// 街口客栈留出廊下座席，两侧灯笼夹着绛红的暖帘。
export function inn(p: Ink, lamp: Light) {
  const u = center;
  masonry(p, u, floor, 36, 9);
  front(p, u, 103, 28, 24, false);
  front(p, u, 74, 25, 24, true);
  roof(p, u, 55, 38, 19, 0, true);
  gable(p, u, 54, 15, true);
  balcony(p, u, 74, 28);
  roof(p, u, 80, 40, 7, 1);
  innDoor(p, u, 85);
  for (const s of [-1, 1]) {
    const x = u + 21 * s;
    lattice(p, x, 87, 5, 8);
    p.rect(x - 6, 96, 13, 3, 0x502739);
    for (let n = -5; n <= 5; n += 2) p.rect(x + n, 96, 0.5, 3, 0xd87646);
  }
  // 客栈门廊外的朱伞和两只茶盏。
  const shade = u - 29;
  p.rect(shade, 81, 1, 24, ink);
  for (let a = -14; a <= 14; a += 0.5) {
    const q = Math.abs(a) / 14, y = 86 + 7 * q ** 1.26;
    const end = 95 - q * q * 1.5;
    p.rect(shade + a, y, 0.5, end - y + 1.5, bark);
    p.rect(shade + a, y, 0.5, end - y, a < 0 ? 0xfa4633 : 0xbe2034);
    p.rect(shade + a, end - 1, 0.5, 0.5, 0xffcb7c);
  }
  for (const a of [-12, -8, -3, 3, 8, 12]) p.line(shade, 86, shade + a, 95 - Math.abs(a) * 0.1, 0x922035);
  p.rect(shade - 1, 84, 2, 3, gold);
  for (const s of [-1, 1]) {
    lamp(u + 15 * s, 90);
    p.rect(u + s * 24 - 7, 100, 15, 6, ink);
    p.rect(u + s * 24 - 7, 100, 15, 2, wood);
    p.rect(u + s * 24 - 6, 103, 13, 4, 0xb27856);
  }
  p.rect(shade + 2, 99, 3, 1.5, cream);
  p.rect(shade + 6, 99, 2.5, 1.5, 0xbff9dc);
  stoneSteps(p, u, 103, 11, 3);
  vessel(p, u + 31, 109, 3.5, 0x288f9d);
  vessel(p, u + 26, 110, 2, 0xa7502d);
  p.rect(u + 24, 65, 18, 3, bark);
  p.rect(u + 31, 67, 11, 24, ink);
  p.rect(u + 32, 68, 9, 22, 0x99262a);
  blossom(p, u + 36, 75);
  for (let j = 0; j < 3; j++) p.rect(u + 33 + j, 84 + j, 7 - j * 2, 1, cream);
  barrel(p, u - 35, 108);
}

export function store(p: Ink, lamp: Light) {
  const u = center;
  masonry(p, u, floor, 38, 12);
  p.rect(u - 30, 63, 61, 39, ink);
  for (let j = 0; j < 34; j++) {
    const c = mix(0x81586a, 0xfbe8bf, Math.min(1, j / 11));
    p.rect(u - 28, 66 + j, 57, 1, c);
    p.rect(u + 23, 66 + j, 6, 1, mix(c, 0x6b4560, 0.43));
  }
  // 白灰勾缝的海鼠壁，外侧转角压一道深色。
  for (let j = 0; j < 22; j++) {
    for (let i = -56; i <= 56; i++) {
      const a = Math.abs(i + j) % 13, b = Math.abs(i - j) % 13;
      const tile = (i > 45 ? 0x29243b : 0x373953);
      p.rect(u + i / 2, 89 + j / 2, 0.5, 0.5, !a || !b ? 0xffe0a7 : a === 1 || b === 1 ? 0x9d847d : tile);
    }
  }
  p.rect(u - 28, 88, 57, 1.5, bark);
  p.rect(u - 28, 88, 57, 0.5, gold);
  for (const s of [-1, 1]) lattice(p, u + s * 19, 73, 5, 9);
  roof(p, u, 65, 39, 22);
  gable(p, u, 65, 15);
  storeDoors(p, u, 81);
  roof(p, u, 80, 18, 7);
  sacredRope(p, u, 84, 12);
  stoneSteps(p, u, 103, 11, 3);
  lamp(u - 14, 89);
  barrel(p, u + 23, 108);
  barrel(p, u + 30, 111);
  sacks(p, u - 26, 109);
}

// 把院内的夯土和踏石直接铺在地表，门下保留一圈接触影，枝叶仍可在石面上投影。
function courtyard(scene: Scene, x: number, v: number, w: number, kind: Kind) {
  const { land, picture, material, ground } = scene, rand = seed(x * 91 + v);
  const width = Math.round(w * 1.31);
  for (let j = -8; j < 14; j++) {
    for (let i = -width; i <= width; i++) {
      const u = x + i, y = land.ground(u, v + j), k = u + y * WIDTH;
      if (y < 0 || y >= HEIGHT || material[k] !== SURFACE.solid || ground[k] === GROUND.grain) continue;
      const fade = 1 - (i / width) ** 2 - ((j - 1) / 14) ** 2 + rand() * 0.24;
      if (fade <= 0) continue;
      const tint = rand() > 0.92 ? 0xe9b777 : 0xa17454;
      picture.dot(u, y, mix(picture.at(u, y), tint, Math.min(0.68, fade)));
      if (fade > 0.32) ground[k] = GROUND.bare;
    }
  }
  const here = x + (kind === 'farm' || kind === 'shop' || kind === 'kiln' ? (x % 2 || x < 980 ? -10 : 10) : 0);
  const heading = kind === 'inn' || kind === 'mill' ? 0.48 : x < 300 ? 1 : -0.5;
  const stones = kind === 'inn' ? 6 : 4;
  for (let i = 0; i < stones; i++) {
    const u = here + Math.round(i * 4 * heading + rand() * 2), y = land.ground(u, v + i * 4 + 3);
    const r = Math.round((kind === 'inn' ? 9 : 5) + rand() * 2 - i * 0.42);
    for (let j = -1; j <= 2; j++) {
      for (let a = -r + Math.abs(j); a < r - Math.abs(j); a++) {
        const k = (y + j) * WIDTH + u + a;
        if (material[k] !== SURFACE.solid || ground[k] === GROUND.grain) continue;
        const c = [0xe5b787, 0xac8667, 0x987562, 0x533b40][j + 1];
        picture.dot(u + a, y + j, mix(picture.at(u + a, y + j), c, 0.5 + rand() * 0.4));
        ground[k] = GROUND.bare;
      }
    }
  }
}

function riceRack(scene: Scene, x: number, v: number) {
  const p = new FineInk(48, 32), rand = seed(1443);
  for (const u of [5, 40]) {
    p.rect(u - 1, 3, 3, 27, ink);
    p.rect(u - 1, 3, 1, 26, wood);
    p.line(u, 9, u + 5, 28, bark);
    p.dot(u, 3, gold);
  }
  p.rect(1, 7, 44, 3, ink);
  p.rect(1, 7, 44, 1, 0xdfab5a);
  for (let i = 0; i < 5; i++) {
    const u = 9 + i * 7, length = 21 + Math.round(rand() * 3);
    for (let d = -3; d <= 3; d++) {
      p.line(u + d * 0.52, 7, u + d, length + rand() * 2, [bark, 0xb87933, 0xfab847, 0xe29432, 0xfac04c, 0xb46a27, wood][d + 3]);
    }
    p.rect(u - 2, 10, 5, 2, wood);
    p.rect(u - 1, 7, 2, 2, cream);
  }
  scene.shade(x, v, 22, 4, 0.47);
  scene.place(p, x, v, 23, 30);
}

export function houseArt(x: number, w: number, kind: Kind, tile = 0, onLamp?: Light) {
  const p = new FineInk(141, 128);
  const lamp: Light = (u, y) => {
    paperLamp(p, u, y);
    onLamp?.(u, y);
  };
  if (kind === 'inn') inn(p, lamp);
  else if (kind === 'mill') mill(p, lamp);
  else if (kind === 'store') store(p, lamp);
  else cottage(p, w, tile, x % 2 || x < 980 ? 1 : -1, kind, lamp);
  return p;
}

function house(scene: Scene, x: number, v: number, w: number, kind: Kind, tile = 0, smoke = false) {
  courtyard(scene, x, v, w, kind);
  const base = scene.land.ground(x, v);
  const p = houseArt(x, w, kind, tile, (u, y) => {
    scene.lamps.push({ x: x + u - center, y: base - floor + y, size: 17 });
  });
  if (kind === 'kiln') {
    chimney(scene, p, x, base, center + 25, 78);
    scene.lamps.push({ x: x + 24, y: base - 10, size: 16 });
  } else if (smoke) {
    const tall = kind === 'mill' || kind === 'store';
    chimney(scene, p, x, base, center + (tall ? 18 : 8), tall ? 31 : 44);
  }
  scene.shade(x, v, w * 1.4, 12, 0.52);
  scene.place(p, x, v + 4, center, floor, false, base);
}

export function village(scene: Scene) {
  for (const site of cottages) house(scene, ...site);
  riceRack(scene, 153, 608);
  riceRack(scene, 1014, 661);
  millRace(scene);
  for (const [x, v] of [[412, 456], [330, 513], [297, 679], [832, 456], [861, 604], [1001, 593],
    [305, 589], [373, 584], [786, 569], [1146, 625], [271, 543], [959, 651], [487, 490]]) {
    const p = new FineInk(17, 35);
    lantern(p, 8, 34, 13);
    scene.lamps.push({ x, y: scene.land.ground(x, v) - 16, size: 15 });
    scene.place(p, x, v, 8, 34);
  }
  torii(scene, 341, 596);
}
