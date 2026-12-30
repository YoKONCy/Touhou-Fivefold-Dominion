import { Ink, mix, wash } from '../spring/pixels';
import { WIDTH as W, HEIGHT as H, seed } from './relief';
import type { Scene } from './paint';
import { FineInk } from './fineInk';
import { crop } from './groundBrush';
import { GROUND } from './sunlight';

type Random = () => number;

// 蒲穗、野菊和彼岸花都在半格纸面上画。草丛从背光面起笔，叶尖迎向左上方。
export function flowers(r: Random, variety: number) {
  const patch = new FineInk(18, 12), p = patch.paper;
  p.oval(17, 20, 13, 2, 0x466041);
  for (let i = 0; i < 16; i++) {
    const x = 6 + r() * 22, y = 17 + r() * 5;
    const a = x + (r() - 0.45) * 11, b = y - 2 - r() * 6;
    p.poly([[x - 2, y], [a, b], [x + 2, y]], i < 6 ? 0x205047 : 0x498343);
    p.line(x - 1, y - 1, a, b, i % 3 ? 0x97b849 : 0xe0d66c);
  }
  const n = variety === 2 ? 3 : 6;
  for (let j = 0; j < n; j++) {
    const x = 6 + j * 21 / n + r() * 3, base = 18 + r() * 3;
    const height = variety === 0 ? 6 : 12;
    const y = base - height + 1 - r() * 4;
    p.line(x + 2, base, x, y, 0x335949);
    if (variety === 1) {
      p.line(x, y + 3, x - 4, y - 3, 0x936732);
      p.line(x, y + 2, x - 4, y - 4, 0xffdda0);
      p.line(x, y + 1, x - 2, y - 4, 0xfff6c5);
      continue;
    }
    if (variety === 2) {
      for (const d of [-1, 1]) {
        p.line(x, y, x + d * 4, y + 1, 0xa42138);
        p.line(x, y, x + d * 3, y - 3, 0xed3735);
        p.line(x + d, y - 2, x + d * 4, y - 1, 0xff6633);
        p.dot(x + d * 4, y - 3, 0xffce5f);
      }
    } else {
      p.rect(x - 1, y, 3, 3, 0xd68132);
      p.rect(x - 2, y, 5, 1, 0xfff6c5);
      p.rect(x, y - 2, 1, 5, 0xfff5d6);
      p.dot(x, y, 0xffad2f);
    }
  }
  return patch;
}

function steppingStone(p: Ink, x: number, y: number, c: number, w: number) {
  p.rect(x - w, y, 2 * w, 1, mix(c, 0x693945, 0.5));
  p.rect(x - w, y - 1, 2 * w - 1, 1, mix(c, 0xffedbc, 0.48));
  p.rect(x - w + 1, y - 2, w, 1, mix(c, 0xffda99, 0.28));
}

export function orchardFloor(scene: Scene) {
  const { land, picture: p } = scene, r = seed(877);
  // 枫谷北田穿过原河谷西南角，两侧稻穗的落笔密度和朝向均按世界坐标取样。
  if (scene.expanded) {
    for (let y = 640; y < H; y++) {
      for (let x = 0; x < 160; x++) {
        const g = scene.ground[x + y * W];
        if (g === GROUND.grain || g === GROUND.stubble) crop(p, x, y, x, y, g, wash(x, y));
      }
    }
  }
  for (let n = 0; n < 14000; n++) {
    const x = 10 + Math.floor(r() * (W - 20)), y = 12 + Math.floor(r() * (H - 16));
    const i = x + y * W, v = land.depth[i], k = land.index(x, v);
    if (scene.material[i] || land.field[k] || land.bank[k] < 3 || land.height[k] > 210) continue;
    const dist = land.road[k], c = p.at(x, y);
    if (dist < 15) {
      if (dist > 9 && r() < 0.22) steppingStone(p, x, y, c, 1 + Math.ceil(r() * 2));
      else if (r() < 0.15) p.rect(x, y, r() * 3 + 1, 1, mix(c, 0x994535, 0.24));
      continue;
    }
    const patch = wash(x / 23 + 56, v / 13);
    if (patch < 0.5 || Math.abs(land.height[k] - land.height[k - W]) > 0.48) continue;
    if (patch > 0.68 && dist > 18 && !land.occupied[k] && r() < 0.15) {
      const type = land.bank[k] < 24 ? 1 : wash(x / 50, v / 36) > 0.6 ? 2 : 0;
      scene.place(flowers(r, type), x, v, 9, 10, true, y);
    } else {
      const shade = mix(c, 0x23604a, 0.41), sun = mix(c, 0xf6e274, 0.53);
      p.rect(x - 1, y, 3, 1, shade);
      p.line(x, y, x - 1, y - 2, shade);
      p.line(x + 1, y - 1, x + 3, y - 3, sun);
      if (r() > 0.4) p.dot(x - 1, y - 2, sun);
    }
  }
}
