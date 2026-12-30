import { FineInk } from './fineInk';
import { SURFACE, type Scene } from './paint';
import { channel, seed, WIDTH } from './relief';

// 岩柱分为向阳的断面、蓝灰背面与潮湿的石根。画在瀑布两侧，主瀑留给水流层。
function ledge(p: FineInk, x: number, y: number, side: number, w: number, h: number, rand: () => number) {
  const u = (t: number) => x + t * side * w;
  const top = y - h;
  p.poly([[u(-0.32), y], [u(-0.36), top + 7], [x, top], [u(0.76), top + 1],
    [u(1), top + 8], [u(0.92), y - 2], [u(0.4), y + 1]], 0x172641);
  p.poly([[u(-0.28), y - 2], [u(-0.32), top + 6], [u(0.28), top + 10],
    [u(0.4), y - 5]], side === 1 ? 0x58617c : 0x343d5c);
  p.poly([[u(0.34), top + 10], [u(0.92), top + 6], [u(0.84), y - 4], [u(0.46), y - 7]],
    side === 1 ? 0x293150 : 0x61667b);
  p.poly([[u(-0.34), top + 6], [x, top], [u(0.73), top + 1], [u(0.99), top + 6], [u(0.31), top + 10]], 0x889393);
  p.line(u(-0.34), top + 6, u(0.3), top + 10, 0xffd899);
  for (let n = 0; n < 13; n++) {
    const a = u(rand() * 1.11 - 0.27), b = top + 11 + rand() * (h - 18);
    p.line(a, b, a + side * 0.6, b + rand() * 6, n % 4 ? 0x293554 : 0x72849a);
    if (n % 3 === 0) p.line(a, b, a - side * 2, b + 2, 0x17253d);
  }
  // 迎光苔毯与挂到岩缝里的蕨。
  for (let n = 0; n < w * 1.4; n++) {
    const t = rand(), a = u(t - 0.2), b = top + 2 + rand() * 4 + t;
    if (n % 4 === 0) {
      const end = 5 + rand() * 19;
      for (let j = 0; j < end; j++) {
        const z = a + Math.sin(j * 0.37 + n);
        p.rect(z, b + j, 0.5, 1, 0x1d3f40);
        if (j % 2 === 0) p.line(z, b + j, z + (j % 4 ? 1 : -1.5), b + j + 1.5, j % 6 ? 0x588043 : 0xa8ba50);
      }
    }
    p.oval(a, b, 2 + rand() * 2, 1.5, 0x27534a);
    p.oval(a - 0.5, b - 1, 2, 1, n % 3 ? 0x76a042 : 0xbac247);
    p.rect(a - 1, b - 2, 2, 0.5, 0xf0da71);
  }
}

// 瀑口的注连绳，两端固定在岩台的朱柱上，纸垂与流下的水帘错开。
function rope(p: FineInk) {
  const y = (a: number) => 19 + 9 * (1 - (a / 52) ** 2);
  for (const x of [24, 128]) {
    p.rect(x - 2, 11, 5, 23, 0x341d36);
    p.rect(x - 1.5, 12, 3, 20, 0xc13329);
    p.rect(x - 1, 12, 0.5, 19, 0xff8d3e);
    p.rect(x - 3, 10, 7, 2, 0x17223a);
    p.rect(x - 2, 9, 5, 1.5, 0x69888d);
    p.oval(x + 0.5, 8, 1, 1, 0xffc55c);
    for (const v of [17, 21, 29]) p.rect(x - 2, v, 5, 1, 0x663137);
  }
  for (let i = -52; i <= 52; i += 0.5) {
    const a = 76 + i, b = y(i);
    p.rect(a, b, 0.5, 2.5, 0x4d2a33);
    p.rect(a, b, 0.5, 1.5, i % 2 ? 0xffcd70 : 0xad5930);
    if (i % 2) p.rect(a, b, 0.5, 0.5, 0xffefaf);
  }
  for (let i = -42; i <= 42; i += 14) {
    const a = 76 + i, b = y(i) + 2;
    p.rect(a - 1, b - 1, 2.5, 3, 0xbb362c);
    for (let n = 0; n < 3; n++) {
      const j = b + 1.5 + n * 2.5;
      p.poly([[a, j], [a + 2, j], [a, j + 3.5], [a - 2, j + 3.5]], 0x56617c);
      p.poly([[a, j], [a + 1.5, j], [a, j + 2.5], [a - 2, j + 2.5]], 0xfff5cb);
    }
  }
}

export function headwaters(scene: Scene) {
  const rand = seed(718);
  const lip = new FineInk(153, 93);
  for (const s of [-1, 1]) {
    ledge(lip, 76 + s * 53, 87, s, 17, 52, rand);
    ledge(lip, 76 + s * 50, 59, s, 14, 32, rand);
    ledge(lip, 76 + s * 41, s < 0 ? 72 : 53, s, 11, s < 0 ? 23 : 18, rand);
  }
  rope(lip);
  scene.place(lip, 577, 300, 76, 87, false, 190);
  for (const s of [-1, 1]) {
    const p = new FineInk(64, 88);
    ledge(p, 32, 80, s, 21, s < 0 ? 73 : 59, rand);
    ledge(p, 32 - s * 11, 82, s, 16, s < 0 ? 39 : 46, rand);
    ledge(p, 32 - s * 21, 84, s, 10, s < 0 ? 19 : 24, rand);
    p.oval(32, 84, 27, 2, 0x193855);
    p.rect(8, 85, 19, 0.5, 0xabedde);
    p.rect(35, 86, 14, 0.5, 0x66c4c3);
    scene.place(p, 577 + s * 61, 315, 32, 84, false, 270);
  }
  // 浅滩的水草沿实际水线生长，避开桥面、落差与水轮。
  for (let v = 177; v < 752; v += 5 + Math.floor(rand() * 10)) {
    if ((v > 271 && v < 327) || (v > 428 && v < 519)) continue;
    const { center, radius, level } = channel[v], y = Math.round(v - level);
    for (const s of [-1, 1]) {
      if (rand() < 0.32 || (s > 0 && v > 545 && v < 617)) continue;
      let x = Math.round(center + s * (radius + 12));
      while (Math.abs(x - center) > radius - 12 && scene.land.bank[scene.land.index(x, v)] > -1.5) x -= s;
      if (scene.material[y * WIDTH + x] !== SURFACE.water) continue;
      const p = new FineInk(27, 22);
      p.oval(13, 18, 9, 1, 0x1a4b54);
      p.rect(6, 19, 7, 0.5, 0x85d6bb);
      for (let j = 0; j < 18; j++) {
        const a = 8 + rand() * 10, b = 17 + rand(), h = 3 + rand() * 9;
        const u = a + (a - 12) * 0.8 + 1;
        p.poly([[a, b], [a + 1, b], [u, b - h]], j % 3 ? 0x316551 : 0x8b9a35);
        p.line(a, b - 2, u, b - h, j % 3 ? 0x85ae40 : 0xe7c753);
        if (h > 10) {
          p.line(u, b - h, u + 1, b - h - 2.5, 0x983e2c);
          p.line(u, b - h - 1, u + 1, b - h - 3, 0xffda79);
        }
      }
      scene.place(p, x, v, 13, 18, false, y);
    }
  }
}
