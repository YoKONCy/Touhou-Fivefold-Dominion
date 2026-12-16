import { Ink, clamp, mix, ramp, randomStream, wash } from './pixels';

export const SUN = { x: 659, y: 44 };

/** 日轮留在天穹层上，云在日轮与雪峰之间通过。 */
export function paintSky(width: number) {
  const p = new Ink(width, 135);
  const sky = [0x867fa8, 0xc699b2, 0xffb699, 0xffda9c, 0xffefc6];
  for (let y = 0; y < p.height; y++) {
    const tone = ramp(sky, y / 75);
    for (let x = 0; x < p.width; x++) {
      const d = Math.hypot(x - SUN.x, y - SUN.y);
      let color = mix(tone, 0xffcc84, 0.57 * Math.exp(-d / 135));
      color = mix(color, 0xffeeab, 0.86 * Math.exp(-d * d / 1900));
      p.dot(x, y, d < 12 ? 0xfff8d2 : color);
    }
  }
  return p;
}

/** 山脊上方保留透明，山脚另铺流动的谷雾。 */
export function paintRidges(width: number) {
  const p = new Ink(width, 135);
  const rand = randomStream(3701);

  // 妖怪之山。按峰顶向外发散的山棱布置岩面，雪沿背阴的沟谷向山脚延伸。
  for (let x = 345; x < 701; x++) {
    const dx = x - 520;
    const crest = 18 + Math.max(0, Math.abs(dx) - 6) * 0.58 - Math.max(0, Math.abs(dx) - 37) * 0.26
      + (wash(x / 7, 17) - 0.5) * 4 + rand() * 1.5;
    for (let y = Math.round(crest); y < 112; y++) {
      const ridge = (dx + 4 * wash(x / 6, y / 9) + 1.5 * wash(x / 1.8, y / 3)) / (y - 8) * 14;
      const facet = wash(ridge, 21) * 0.55 + wash(ridge * 3, y / 11) * 0.25 + wash(x / 5, y / 4) * 0.2;
      const lit = clamp(0.44 + dx / 105 + (facet - 0.5) * 1.9);
      const snow = 37 + (facet - 0.5) * 32 + 9 * wash(ridge * 2, 5) + Math.abs(dx) * 0.22;
      const rock = ramp([0x4e527c, 0x706591, 0xaf7e91, 0xe99885], lit);
      const ice = ramp([0x8586ab, 0xb7aecb, 0xffcab2, 0xffebbd], lit);
      let c = (y < snow && facet > 0.31) || y < 24 ? ice : rock;
      if (y - crest < 1.8 && dx > -4) c = 0xffdf9a;
      p.dot(x, y, mix(c, 0xffc7ad, clamp((y - 38) / 61) * 0.86));
    }
  }

  // 逆光下的三层远岚。每层以不规则的松林轮廓遮住前一层山脚。
  const bands = [
    [71, 19, 0x9984a3, 0xe29794, 0xffc6a2],
    [87, 17, 0x626785, 0xad8294, 0xf3b2a3],
    [112, 13, 0x344e6a, 0x727098, 0xcd9ba2],
  ];
  let pagodaY = 80;
  for (const [i, [base, amplitude, dark, light, haze]] of bands.entries()) {
    for (let x = 0; x < p.width; x++) {
      const slope = Math.sin(x / 66 + 2 * i) * 0.5 + Math.sin(x / 37 - i) * 0.35 + wash(x / 24, i * 7) * 0.45;
      const hill = i === 2 ? Math.max(0, 1 - Math.abs(x - 738) / 138) * 35 : 0;
      const top = Math.round(base - amplitude * slope - hill - wash(x / 5, base) * 3 - rand() * (i + 1)
        + (i === 0 ? 9 * wash(x / 32, 12) : 0));
      for (let y = top; y < 135; y++) {
        const rock = wash((x + y * 0.38) / 17, y / 28) * 0.58 + wash(x / 4, y / 4) * 0.25;
        const lightness = clamp((rock - 0.28) * 1.4 + (i === 2 && y - top < 3 ? 0.16 : 0));
        const c = mix(dark, light, Math.round(lightness * 6) / 6);
        const fog = (y - top) / 65 + wash(x / 80 + i, y / 5) * 0.27;
        p.dot(x, y, mix(c, haze, Math.min(0.88, fog)));
      }
      if (i === 2 && x === 738) pagodaY = top + 2;
    }
  }
  drawPagoda(p, 738, pagodaY);
  // 山涧落瀑与谷底薄雾。
  for (let j = 0; j < 14; j++) {
    const x = 678 + j + (j > 9 ? 3 : 0);
    const start = 94 + Math.round(2 * rand());
    for (let y = start; y < 130; y++) {
      const col = x - Math.round(Math.sqrt(y - start) * 0.85 + (y - start) / 8);
      const c = [0x8794b6, 0xcdc4d0, 0xffdebe, 0xafafc6][j % 4];
      p.dot(col, y, mix(c, 0xffdebc, (y - start) / 37));
    }
  }
  for (let y = 98; y < 135; y++) {
    for (let x = 355; x < 780; x++) {
      const mist = (0.32 + wash(x / 59, y / 6) * 0.68) * clamp((y - 98) / 29);
      p.dot(x, y, mix(p.at(x, y), 0xffd6b7, mist));
    }
  }
  for (const [x, y, size] of [[592, 46, 3], [603, 41, 2], [581, 43, 2], [617, 45, 1]]) {
    p.line(x - size, y - 1, x, y + 1, 0x734d63);
    p.line(x, y + 1, x + size, y - 1, 0x734d63);
  }
  return p;
}

function drawPagoda(p: Ink, x: number, y: number) {
  p.line(x, y, x, y - 36, 0x513a59);
  p.rect(x - 1, y - 32, 3, 4, 0x875468);
  p.dot(x, y - 36, 0xffcb80);
  for (let i = 0; i < 4; i++) {
    const b = y - i * 6;
    const r = 15 - i * 2;
    p.rect(x - r + 6, b - 6, 2 * r - 11, 7, 0x68415c);
    for (let u = x - r + 7; u < x + r - 5; u += 3) p.rect(u, b - 3, 1, 2, 0xffb577);
    p.poly([[x - r, b - 7], [x - r + 4, b - 6], [x, b - 11], [x + r - 4, b - 6], [x + r, b - 7],
      [x + r - 3, b - 4], [x - r + 3, b - 4]], 0x3f3956);
    p.line(x + 2, b - 10, x + r - 4, b - 6, 0xd3957f);
  }
}
