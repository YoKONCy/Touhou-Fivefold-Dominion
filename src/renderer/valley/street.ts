import { type Ink, mix } from '../spring/pixels';
import { bark, blossom, cream, gold, ink, recess, red, vermilion, wood } from './architecture';

// 铺面上的器物在街道朝向的一侧留出一道釉光，器口压暗，沿口露胎。
export function vessel(p: Ink, x: number, y: number, r: number, glaze: number) {
  const lip = y - 2.12 * r;
  p.oval(x + 1, y, r * 1.27, r * 0.34, 0x382438);
  p.oval(x, y - r, r, r, ink);
  p.oval(x - 0.25, y - r * 1.14, r - 0.5, r - 0.5, mix(glaze, ink, 0.32));
  p.oval(x - r * 0.25, y - r * 1.35, r * 0.53, r * 0.48, glaze);
  p.rect(x - r * 0.42, lip, r * 0.84, r * 0.57, glaze);
  p.oval(x, lip, r * 0.62, 1, 0xd6ae76);
  p.oval(x, lip, r * 0.48, 0.5, recess);
  p.rect(x - r * 0.59, y - r * 1.45, 0.5, r * 0.62, 0xffeeb9);
  p.rect(x - 0.5 * r, y - r * 1.53, 1, 0.5, 0xffffee);
}

// 砖窑外圈的楔砖顺着拱顶排，膛口下半部留出灰床与熏黑的门槛。
export function pottery(p: Ink, x: number, y: number) {
  p.oval(x, y - 9, 13, 12, ink);
  for (let r = 12; r >= 6; r -= 0.5) {
    for (let i = 0; i <= 80; i++) {
      const angle = Math.PI * i / 80, j = (i + Math.floor(r / 3) * 4) % 9;
      const tint = (j === 0 || r % 3 === 0) ? 0x61323a : mix(0x7b322b, 0xffb44c, 0.23 + i / 145 + j / 92);
      p.dot(x + r * Math.cos(angle), y - 8 - r * Math.sin(angle), tint);
    }
  }
  p.rect(x - 12, y - 8, 24, 8, 0x673034);
  for (let j = 0; j < 3; j++) {
    for (const s of [-1, 1]) {
      p.rect(x + s * 9 - 2.5, y - 8 + j * 2.5, 5, 2, s < 0 ? 0xb55730 : 0x803729);
      p.rect(x + s * 9 - 2.5, y - 8 + j * 2.5, 5, 0.5, 0xd3753d);
    }
  }
  p.oval(x, y - 8, 6.5, 6.5, 0x371a29);
  p.rect(x - 6.5, y - 8, 13.5, 7, recess);
  p.oval(x, y - 5, 5, 3.5, 0xb92419);
  for (const [d, h] of [[-3, 5], [0, 8], [3, 4]]) {
    p.poly([[x + d - 2, y - 3], [x + d + 0.5, y - h - 3], [x + d + 2, y - 3]], 0xff771e);
    p.oval(x + d, y - 4, 1.5, 1.5, gold);
    p.rect(x + d, y - 6, 0.5, 2.5, cream);
  }
  p.rect(x - 8, y - 2, 16, 3, ink);
  p.rect(x - 7, y - 2, 14, 0.5, 0xe95a28);
  p.rect(x - 2, y - 2, 5, 0.5, 0xffdc69);
  vessel(p, x + 14, y + 4, 4, 0x19aca8);
  vessel(p, x + 8, y + 6, 3, 0x5084cd);
  vessel(p, x + 19, y + 5, 2.5, 0xca6b42);
}

export function lattice(p: Ink, x: number, y: number, wide: number, tall: number) {
  p.rect(x - wide - 1, y - 1, 2 * wide + 2, tall + 3, ink);
  p.rect(x - wide, y, 2 * wide, tall, 0xcf5029);
  p.rect(x - wide, y + 1.5, 2 * wide, tall - 2.5, 0xffad44);
  p.rect(x - wide, y + 2, 2 * wide - 1, tall * 0.3, 0xffda89);
  for (let d = -wide; d <= wide; d += 2.5) {
    p.rect(x + d, y, 1, tall, bark);
    p.rect(x + d, y + 0.5, 0.5, tall - 1, wood);
  }
  for (const j of [2, tall - 2]) p.rect(x - wide, y + j, wide * 2, 0.5, bark);
  p.rect(x - wide - 2, y + tall, 2 * wide + 4, 2, 0x74323b);
  p.rect(x - wide - 2, y + tall, 2 * wide + 4, 0.5, 0xffb666);
}

export function innDoor(p: Ink, x: number, y: number) {
  p.rect(x - 12, y, 24, 19, recess);
  // 开了一半的移门里露出屏风与走廊。
  p.rect(x - 5, y + 8, 10, 8, 0x793232);
  p.rect(x - 4, y + 9, 7, 6, 0xec6a23);
  p.poly([[x - 5, y + 15], [x + 3, y + 15], [x + 8, y + 18], [x - 8, y + 18]], 0xf8a150);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) p.rect(x + s * (6 + i * 1.5), y + 4, 1, 13, i % 2 ? 0xa55538 : wood);
    p.rect(x + s * 11, y, 1, 18, vermilion);
    p.rect(x + s * 8 - 2.5, y + 15.5, 6, 1, bark);
  }
  for (let panel = -1; panel <= 1; panel++) {
    const u = x + panel * 7;
    for (let j = -3; j <= 3; j += 0.5) {
      const end = y + 10.5 - Math.abs(panel) + Math.sin(j * 1.1) * 0.48;
      p.rect(u + j, y, 0.5, end - y + 0.5, 0x572038);
      p.rect(u + j, y, 0.5, end - y, mix(0x841832, 0xef3030, 0.5 + 0.44 * Math.cos(j * 1.12)));
      p.rect(u + j, end - 1, 0.5, 0.5, gold);
    }
    if (!panel) blossom(p, u, y + 5, cream);
    else for (const d of [-1, 1]) p.line(u - 1.5, y + 5, u, y + 5 + d * 1.5, cream);
  }
}

// 三扇厚板门以熟铁包边，中扇的锁鼻与铜钉在火光下略亮。
export function storeDoors(p: Ink, x: number, y: number) {
  p.rect(x - 12, y, 25, 23, recess);
  for (let s = -1; s <= 1; s++) {
    const u = x + s * 7;
    for (let i = 0; i < 6; i++) {
      p.rect(u - 3 + i, y + 3, 1, 18, [0x1b203c, 0x354d6a, 0x445a74][i % 3]);
      p.rect(u - 3 + i, y + 5, 0.5, 14, i % 3 ? 0x43617b : 0x19213c);
    }
    for (const j of [6, 14, 18]) {
      p.rect(u - 3.5, y + j, 7, 1.5, ink);
      p.rect(u - 3, y + j, 6, 0.5, 0x65758a);
      for (const n of [-2, 2]) p.rect(u + n, y + j + 0.5, 0.5, 0.5, gold);
    }
  }
  p.rect(x - 1, y + 9, 2, 6, red);
  p.rect(x - 0.5, y + 10, 1, 1.5, cream);
  p.rect(x - 3, y + 13, 6, 2, ink);
  p.oval(x, y + 14, 1.5, 1.5, gold);
  p.oval(x, y + 14, 0.5, 0.5, bark);
}

export function stoneSteps(p: Ink, x: number, y: number, radius: number, count: number) {
  for (let j = 0; j < count; j++) {
    const w = radius + j, v = y + 3 * j;
    p.rect(x - w, v, w * 2 + 1, 3, 0x423143);
    p.rect(x - w, v, w * 2, 2, 0x886558);
    p.rect(x - w, v, w * 2, 1.5, 0xcea07a);
    p.rect(x - w + 0.5, v + 1, w * 1.44, 0.5, 0xffdd9d);
    for (let n = -w + 5 + (j % 2) * 4; n < w; n += 10) p.rect(x + n, v, 0.5, 2, 0x7b5855);
  }
}
