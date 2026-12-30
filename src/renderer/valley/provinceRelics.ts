import { mix, wash } from '../spring/pixels';
import { bark, cream, gold, ink, masonry, red, sacredRope } from './architecture';
import type { FineInk } from './fineInk';
import { seed } from './relief';

// 依附石缝的藤蔓。藤茎落在阴面，叶片朝光的一边挑出浅色叶尖。
function vine(p: FineInk, x: number, y: number, length: number) {
  const rand = seed(33 * x + 61 * y);
  let a = x;
  for (let i = 0; i < length; i += 2) {
    const u = x + Math.sin(x + i / 4) * 1.7, v = y + i;
    p.line(a, v, u, v + 2, 0x253033);
    if (rand() < 0.88) {
      const dx = (rand() < 0.5 ? 1 : -1) * (2 + rand() * 2);
      p.poly([[u, v], [u + dx, v - 1], [u + dx * 0.66, v + 2.5], [u, v + 1]], 0x254638);
      p.line(u, v, u + dx, v - 1, dx < 0 ? 0xb2b45e : 0x5d894f);
      if (rand() > 0.84) p.dot(u + dx, v, 0xe7653d);
    }
    a = u;
  }
}

// 三处山口共用岩性，矿口露出开凿断面，古道积雪，蛛巢改由树根与苔藓覆盖。
export function crags(p: FineInk, mine: boolean, nest: boolean) {
  const rand = seed(mine ? 561 : nest ? 313 : 217);
  for (let layer = 0; layer < 3; layer++) {
    for (let n = -4; n <= 4; n++) {
      const x = 108 + 12 * n + 8 * (rand() - 0.5), w = 8 + rand() * 9;
      const y = 130 + 10 * layer, h = (nest ? 41 : mine ? 52 : 69) - Math.abs(n) * 8
        + rand() * 17 - layer * 10;
      if (h < 4) continue;
      const top = y - h, left = x - w * (0.27 + rand() * 0.35);
      const c = mix(nest ? 0x274051 : 0x3e4c6a, 0x848096, rand() * 0.51);
      p.poly([[x - w, y], [left - 2, top + 6], [x, top - 2], [x + w, top + 6],
        [x + w + 3, y - 1]], 0x23233e);
      p.poly([[x - w + 2, y - 1], [left, top + 5], [x, top + 1], [x + 3, y - 1]], c);
      p.poly([[x + 3, y - 1], [x, top + 2], [x + w - 1, top + 7], [x + w, y - 2]], 0x39405e);
      p.line(left, top + 4, x - w + 2, y - 3, mix(c, 0xe6c9b5, 0.43));
      for (let j = 6; j < h - 2; j += rand() * 6 + 6) {
        const a = left - j * 0.06 + rand() * 3, b = top + j;
        p.line(a, b, a + w * 0.67, b + 2, 0x303550);
        p.line(a, b + 0.5, a + 3, b + 1, 0x9394a0);
        p.line(a + 3, b + 1, a + 2, b + 4, 0x36425d);
      }
      for (let d = left - 1; d < x + w; d += 0.5) {
        const edge = top + Math.abs(d - x) * 0.69 + 1.2 * Math.sin(d);
        const m = wash(d / 4, y / 9);
        const depth = nest ? 3 + 9 * m : 2 + 5 * m;
        p.rect(d, edge, 0.5, depth, nest ? 0x334637 : 0x7585ae);
        p.rect(d, edge, 0.5, depth * 0.66, nest ? 0x618438 : 0xd2e4f1);
        p.rect(d, edge, 0.5, 1.5, nest ? 0xb6ba4e : 0xfff5db);
      }
      if (nest && Math.abs(n) > 1) vine(p, x, top + 2, h * 0.82);
    }
  }
}

export function sealedPath(p: FineInk) {
  for (const side of [-1, 1]) {
    const u = 108 + side * 22;
    p.rect(u - 4, 102, 8, 45, ink);
    p.rect(u - 3, 103, 6, 42, 0x67516a);
    p.rect(u - 3, 103, 2, 41, 0xa99182);
    p.rect(u - 6, 138, 12, 10, 0x313551);
    p.rect(u - 7, 137, 14, 2, 0xbacacf);
    p.rect(u - 7, 136, 12, 1, 0xfffaeb);
    p.rect(u - 2, 109, 4, 13, cream);
    for (let j = 0; j < 3; j++) p.rect(u - 1, 111 + j * 3, 2, 1, red);
    p.rect(u - 0.5, 110, 0.5, 11, bark);
  }
  p.rect(77, 98, 62, 8, ink);
  p.rect(78, 99, 60, 5, 0x716579);
  p.rect(78, 98, 47, 1, 0xb4947d);
  for (let j = -32; j <= 32; j++) {
    const h = wash(j / 9, 2) * 3 + 1, y = 99 - h;
    p.rect(108 + j, y, 1, h + 1, 0xbdcce5);
    p.rect(108 + j, y, 1, 1.5, 0xfff2ce);
    if (j % 9 === 0) p.line(108 + j, 99, 108 + j, 102 + h, 0xa6d7e8);
  }
  for (let i = 0; i < 6; i++) {
    p.rect(99 - i * 1.8, 131 + i * 4, 19 + i * 3.6, 4, ink);
    p.rect(99 - i * 1.8, 131 + i * 4, 18 + i * 3.6, 2, mix(0x393853, 0xa6a7b2, i / 5));
  }
  sacredRope(p, 108, 116, 22);
  p.rect(104, 103, 8, 12, gold);
  p.rect(105, 104, 6, 10, 0x572439);
  p.line(108, 106, 108, 112, cream);
  p.line(106, 109, 110, 109, cream);
}

export function cobweb(p: FineInk) {
  const rand = seed(7420);
  for (const s of [-1, 1]) {
    for (let d = 0; d < 6; d++) {
      const a = 108 + s * (19 + rand() * 17), b = 104 + rand() * 6;
      const u = a + s * (4 + rand() * 12), v = 147 + rand() * 7;
      p.poly([[a - 3, b], [a + 2, b], [u + 1, v], [u - 3, v - 2]], 0x342638);
      p.line(a - 2, b, u - 2, v - 2, 0x905744);
      if (d % 2) vine(p, a, b, 24);
    }
  }
  const rays = Array.from({length: 11}, (_, i) => {
    const a = i * Math.PI * 2 / 11;
    return [Math.cos(a) * (26 + rand() * 8), Math.sin(a) * (19 + rand() * 7)];
  });
  for (let i = 0; i < rays.length; i++) {
    const [a, b] = rays[i], [d, e] = rays[(i + 1) % rays.length];
    p.line(105, 125, 105 + a, 125 + b, 0x83a0b5);
    for (const r of [0.32, 0.56, 0.79]) {
      const m = 105 + (a + d) * r * 0.448, n = 126 + (b + e) * r * 0.448;
      p.line(105 + a * r, 125 + b * r, m, n, 0x7186a7);
      p.line(m, n, 105 + d * r, 125 + e * r, 0xb3cfda);
      if (rand() < 0.32) p.dot(m, n, 0xecffff);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 105 + side * (8 + Math.sin(i) * 5), y = 114 + i * 6;
      p.line(105, 126, x, y, ink);
      p.line(x, y, x + side * 4, y + 7, 0x1a1732);
      p.dot(x, y, 0xb95a5f);
    }
  }
  p.oval(105, 122, 6, 7, ink);
  p.oval(105, 121, 4, 4, 0x631f53);
  p.oval(105, 129, 4, 3, 0x171629);
  for (const d of [-2, 2]) {
    p.rect(104 + d, 128, 2.5, 1.5, 0xff4825);
    p.dot(104 + d, 128, 0xffd589);
  }
}

export function floodedCourt(p: FineInk, x: number) {
  const rand = seed(2667);
  masonry(p, x, 149, 48, 10);
  for (let j = -10; j <= 10; j++) {
    const width = 49 * Math.sqrt(1 - (j / 11) ** 2) + rand() * 4;
    p.rect(x - width, 143 + j, width * 2, 1, mix(0x183543, 0x347578, rand() * 0.62));
    for (let i = 0; i < 4; i++) {
      p.rect(x - width + (width * 2 - 8) * rand(), 143 + j, 2 + rand() * 6, 0.5, 0x679e8c);
    }
  }
  for (const [u, h] of [[69, 32], [85, 53], [127, 28], [144, 49]]) {
    for (let j = 0; j < h; j += 7) {
      const a = 132 - j;
      p.rect(u - 5, a, 11, 7, ink);
      p.rect(u - 4.5, a, 9, 6, 0x526378);
      p.rect(u - 4, a, 3, 6, 0x829492);
      p.rect(u - 4, a, 7, 1, 0xc7c786);
      p.rect(u + 1, a + 1, 1, 5, 0x334253);
      if (rand() > 0.54) p.line(u + 2, a, u - 2, a + 5, 0x334052);
    }
    p.rect(u - 7, 134, 15, 6, 0x333a54);
    p.rect(u - 7, 134, 12, 1.5, 0x989b80);
    p.rect(u - 6, 141, 12, 1, 0x193240);
    p.rect(u - 7, 142, 9, 0.5, 0x98d6bc);
    vine(p, u - 2, 135 - h, h * 0.55);
  }
  for (const [u, v, r] of [[83, 83, 18], [145, 89, 10], [127, 108, 8], [67, 103, 9]]) {
    p.poly([[u - r, v], [u, v - 5], [u + r + 5, v - 3], [u + r, v + 2], [u - r, v + 6]], 0x333a57);
    p.line(u - r, v, u, v - 5, 0x9caf97);
    for (let j = -r; j <= r; j++) {
      const b = v - 3 + Math.abs(j) * 0.15 + rand();
      p.rect(u + j, b, 1, 2 + rand() * 2, 0x44633d);
      p.rect(u + j, b, 1, 1, 0xa7be64);
    }
    vine(p, u + r - 2, v, 8 + rand() * 13);
  }
  p.oval(x, 136, 15, 5, 0x173250);
  p.oval(x, 135, 12, 3, 0x46d8bf);
  for (let i = 0; i < 9; i++) p.rect(x - 7 + rand() * 9, 139 + i * 1.5, 2 + rand() * 6, 0.5, 0x66e5cf);
  p.poly([[x, 106], [x + 6, 120], [x, 131], [x - 6, 120]], 0x25749c);
  p.poly([[x, 106], [x + 6, 120], [x, 118], [x - 6, 120]], 0x54bcdf);
  p.poly([[x, 106], [x - 6, 120], [x, 118]], 0xd7fffe);
  p.line(x, 106, x, 130, 0x87f7ed);
}
