import { FineInk } from './fineInk';
import { Ink, mix } from '../spring/pixels';
import { bridge, project, seed, WIDTH } from './relief';
import { GROUND, Scene, SURFACE } from './paint';

const black = 0x201831, red = 0xb32632, fire = 0xf54a2b, yellow = 0xffc558;
export const deckY = (x: number) => project(bridge.axis(x), bridge.deck(x));

export function lantern(p: Ink, x: number, y: number, height = 15) {
  p.rect(x - 2, y - 2, 6, 3, black);
  p.rect(x - 1, y - height, 3, height, 0x432537);
  p.rect(x - 1, y - height, 1, height - 3, 0xa55835);
  p.rect(x - 4, y - height, 9, 3, black);
  p.rect(x - 3, y - height - 6, 7, 7, 0x502134);
  p.rect(x - 2, y - height - 5, 5, 5, 0xff7428);
  p.rect(x - 1, y - height - 5, 3, 4, 0xffffb7);
  p.poly([[x - 6, y - height - 5], [x, y - height - 11], [x + 6, y - height - 5]], black);
  p.line(x - 5, y - height - 6, x, y - height - 11, 0xb47a4c);
  const cap = y - height - 6;
  p.line(x - 6, cap + 0.5, x + 6, cap + 0.5, 0xb15239);
  p.line(x + 1, cap - 4, x + 5, cap - 0.5, 0x736381);
  p.rect(x - 0.5, cap - 1, 1.5, 7, 0xffdf72);
  p.rect(x - 3, cap + 3.5, 7, 0.5, 0xc55c30);
  for (const s of [-1, 1]) {
    p.rect(x + s * 2.5, cap + 1, 0.5, 5, black);
    p.line(x + s * 3, cap, x + s * 6, cap - 1.5, yellow);
    p.dot(x + s * 6, cap - 1.5, fire);
  }
  p.oval(x, cap - 5, 1, 1.5, yellow);
  p.rect(x - 0.5, cap - 6, 0.5, 1, 0xfff5ae);
}

export function torii(scene: Scene, x: number, v: number) {
  const p = new FineInk(85, 70);
  const rand = seed(x);
  for (const side of [-1, 1]) {
    const u = 42 + side * 24;
    p.rect(u - 6, 61, 12, 6, black);
    p.rect(u - 5, 60, 10, 3, 0x80787a);
    for (let y = 10; y < 62; y++) {
      const k = u + side * Math.floor((y - 54) * 0.07);
      p.rect(k - 4, y, 8, 1, black);
      p.rect(k - 3, y, 6, 1, y > 49 ? 0x393041 : 0x922628);
      p.rect(k - 3, y, 4, 1, y > 49 ? 0x514458 : 0xed4521);
      p.dot(k - 3, y, y > 49 ? 0x936851 : 0xff9443);
    }
  }
  p.rect(9, 23, 67, 6, black);
  p.rect(9, 23, 67, 3, red);
  p.rect(9, 22, 67, 1, fire);
  p.rect(39, 12, 7, 15, 0x86212a);
  for (let u = 1; u < 84; u++) {
    const y = 8 - Math.floor(((u - 42) / 41) ** 4 * 6);
    p.rect(u, y, 1, 6, black);
    p.dot(u, y, 0x956561);
    if (u > 4 && u < 80) {
      p.rect(u, y + 6, 1, 4, 0xa12224);
      p.dot(u, y + 6, 0xff792e);
    }
    if (u > 21 && u < 63) {
      const a = 35 - Math.round(((u - 42) / 21) ** 2 * 6);
      p.rect(u, a, 1, 2, rand() < 0.5 ? 0xdfa65b : 0xaa6a3d);
      if (u % 8 === 0) {
        p.rect(u, a + 2, 2, 4, 0xfff2d4);
        p.rect(u + 1, a + 5, 2, 4, 0xfff2d4);
      }
    }
  }
  p.rect(37, 14, 11, 15, 0x872525);
  p.rect(38, 15, 9, 12, yellow);
  p.rect(39, 16, 7, 10, black);
  for (let i = 0; i < 3; i++) p.rect(41, 18 + i * 3, 3, 1, yellow);
  scene.place(p, x, v, 42, 65);
  scene.shade(x, v, 35, 7, 0.36);
}

// 桥的前栏单独留出一层，车辆从后栏与前栏之间穿过。
export const bridgeBox = { x: bridge.left - 12, y: 303, w: 271, h: 196 };
export function rail(side: 'near' | 'far', scene?: Scene) {
  const { x, y, w, h } = bridgeBox;
  const p = new FineInk(w, h);
  const offset = side === 'near' ? bridge.half : -bridge.half;
  for (let u = bridge.left; u <= bridge.right; u += 0.5) {
    const i = u - x, j = bridge.axis(u) - bridge.deck(u) - y + offset;
    p.rect(i, j - 1, 1, 4, black);
    p.rect(i, j - 6, 1, 2, 0x832433);
    if (u % 6 === 0) {
      p.rect(i - 1, j - 9, 3, 11, black);
      p.rect(i, j - 9, 1, 10, fire);
    }
    p.rect(i, j - 11, 1, 4, black);
    p.rect(i, j - 11, 1, 3, red);
    p.rect(i, j - 11, 0.5, 0.5, 0xffb049);
    p.rect(i, j - 8, 0.5, 0.5, 0x641f38);
    p.rect(i, j - 6, 0.5, 0.5, fire);
  }
  for (let k = 0; k <= 12; k++) {
    const a = Math.round(bridge.left + (bridge.right - bridge.left) * k / 12);
    const i = a - x, j = deckY(a) - y + offset;
    p.rect(i - 3, j - 14, 7, 19, black);
    p.rect(i - 2, j - 13, 4, 15, 0x9d2525);
    p.rect(i - 2, j - 13, 1, 15, fire);
    p.rect(i - 3, j - 15, 7, 3, 0x392a36);
    p.rect(i - 2, j - 16, 5, 2, yellow);
    p.rect(i - 3, j - 2, 7, 1, 0x52233b);
    p.rect(i - 2, j - 1, 5, 0.5, yellow);
    p.oval(i, j - 8, 1.5, 1.5, black);
    p.dot(i - 0.5, j - 8.5, yellow);
    if (k % 4) {
      p.oval(i, j - 17, 1.5, 2, 0xac5934);
      p.oval(i - 0.5, j - 17, 1, 1.5, yellow);
      p.dot(i - 1, j - 18, 0xffecac);
      p.line(i, j - 19, i, j - 20, black);
    }
    if (k % 4 === 0) {
      lantern(p, i, j - 1, 21);
      scene?.lamps.push({ x: a, y: y + j - 25, size: 21 });
    }
  }
  if (side === 'far') {
    p.paper.data.forEach((c, i) => {
      if (c && (c & 0xffffff) !== yellow) p.paper.data[i] = mix(c & 0xffffff, 0x30243b, 0.34) | 0xff000000;
    });
  }
  return p.resolve();
}

export function drawBridge(scene: Scene) {
  const { x, y, w } = bridgeBox;
  const p = rail('far', scene), rand = seed(176);
  // 投影随拱面升高而向东南延伸，水下的暗部与桥墩附近的白沫留在河面上。
  for (let u = bridge.left; u < bridge.right; u++) {
    const offset = (bridge.deck(u) - 42) * 0.84;
    for (let j = -19; j <= 19; j++) {
      const sx = Math.round(u + offset), sy = Math.round(bridge.axis(u) + offset * 0.35) - 42 + j;
      if (scene.material[sx + sy * WIDTH] === SURFACE.water) {
        for (let q = 0; q <= 1; q++) {
          const ink = scene.picture.at(sx + q, sy);
          if ((ink & 255) > 80) scene.picture.dot(sx + q, sy, mix(ink, 0x171d38, Math.abs(j) < 16 ? 0.5 : 0.33));
        }
      }
    }
  }
  for (const u of [555, 616, 677]) {
    const i = u - x, j = deckY(u) - y + 10, base = Math.round(bridge.axis(u)) - y - 30;
    // 墩身斜收，交错的砌缝在常水线以下没入青苔。外侧亮边断开，留给回水纹。
    p.oval(i + 1, base + 1, 13, 2, 0x20405b);
    p.poly([[i - 10, base - 14], [i + 9, base - 14], [i + 12, base], [i + 6, base + 2],
      [i - 9, base + 1], [i - 12, base - 1]], black);
    for (let row = 0; row < 4; row++) {
      const r = 11 - row * 0.5, v = base - 2.5 - 3.5 * row;
      for (let d = -r; d < r; d += 0.5) {
        const joint = (d + 24 + row * 3.5) % 7.5;
        if (!joint) continue;
        const c = [0x295065, 0x575269, 0x685566, 0x463f57][row];
        const stone = mix(c, d < 0 ? 0xb49079 : 0x242741, Math.abs(d) / 17);
        p.rect(i + d, v, 0.5, 3, stone);
        p.rect(i + d, v, 0.5, 0.5, mix(stone, 0xffd998, 0.34));
        if (joint === 0.5) p.rect(i + d, v, 0.5, 3, 0x343245);
      }
    }
    for (const s of [-1, 1]) {
      p.line(i + 13 * s, base - 1.5, i + 10 * s, base + 2, 0x91ddce);
      p.line(i + 10 * s, base + 2, i + 5 * s, base + 2.5, 0xd8ffdc);
      p.rect(i + s * 10, base + 3.5, 4, 0.5, 0x51a4ae);
      p.rect(i + s * 4, base, 2.5, 0.5, 0x67998a);
    }
    for (const d of [-5, 5]) {
      p.rect(i + d - 3, j, 7, base - j - 12, black);
      p.rect(i + d - 2, j, 3, base - j - 13, 0x742832);
      p.rect(i + d - 2, j, 1, base - j - 13, 0xca5430);
      for (let m = -2; m <= 2; m += 0.5) {
        const c = m === -1.5 ? 0xea733f : Math.abs(m) < 1.5 ? 0x8b3030 : black;
        p.line(i + d + m, base - 22, i + 27 * Math.sign(d) + m, j + 2, c);
      }
      for (const v of [base - 21, base - 17]) {
        p.rect(i + d - 3, v, 7, 1.5, black);
        p.rect(i + d - 2.5, v, 4, 0.5, 0x777390);
        p.rect(i + d - 1, v + 0.5, 1, 0.5, yellow);
      }
    }
    p.rect(i - 14, base - 15, 29, 3, 0x342739);
    p.rect(i - 14, base - 15, 29, 1, 0x927466);
  }
  for (let u = bridge.left; u <= bridge.right; u++) {
    const i = u - x, j = deckY(u) - y;
    const board = mix(0xb15d39, 0xffca75, 0.54 + Math.sin(34 * Math.floor(u / 6)) * 0.17);
    for (let k = -14; k < 16; k++) {
      const seam = (u + Math.round(k / 8)) % 6;
      let c = mix(board, 0xffdfa2, rand() * 0.17);
      if (seam === 0) c = 0x985235;
      if (seam === 1) c = 0xffd78d;
      if (k < -10 || k > 12 || (k < -5 && (u - k) % 6 < 2)) c = mix(c, 0x662d34, 0.43);
      p.dot(i, j + k, c);
      if (seam === 1) p.rect(i + 0.5, j + k, 0.5, 1, board);
      if (seam === 2 && Math.abs(k) === 9) {
        p.dot(i, j + k, black);
        p.rect(i, j + k, 0.5, 0.5, yellow);
      }
    }
    p.rect(i, j + 16, 1, 10, black);
    p.rect(i, j + 17, 1, 4, 0x90242b);
    p.dot(i, j + 22, 0xe75a2c);
    if (u % 5 === 0) {
      p.rect(i, j + 18, 2, 4, 0x522133);
      p.rect(i, j + 18, 0.5, 3, fire);
      p.rect(i + 1, j + 18, 1, 1, yellow);
    }
    p.rect(i, j + 24, 1, 0.5, 0xb55537);
  }
  // 按列放入深度缓冲，桥下河岸与桥头保持各自的遮挡次序。
  const front = rail('near', scene);
  for (let i = 0; i < p.paper.data.length; i++) {
    if (front.paper.data[i]) p.paper.data[i] = front.paper.data[i];
  }
  p.resolve();
  for (let i = 0; i < p.data.length; i++) {
    const c = p.data[i];
    if (!c) continue;
    const sx = x + i % w, sy = y + Math.floor(i / w), k = sy * WIDTH + sx;
    if (scene.live) scene.inlay(p.paper, sx - x, sy - y, k);
    scene.picture.data[k] = c;
    scene.material[k] = SURFACE.solid;
    scene.ground[k] = GROUND.bridge;
    scene.land.depth[k] = bridge.axis(sx) + 16;
  }
}
