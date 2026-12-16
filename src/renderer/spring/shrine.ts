import { Ink, mix, randomStream } from './pixels';

const ink = 0x302538;
const timber = 0x64343a;
const red = 0xc24331;
const vermilion = 0xfc7840;
const gold = 0xfac078;
const slate = 0x373850;
export const FIELD_LANTERNS = [[40,158],[830,159],[16,364],[866,394]] as const;
export const GATE_LANTERNS = [[114,122],[234,122]] as const;

/** 瓦屋的起翘、屋脊和檐椽。 */
function roof(p: Ink, cx: number, y: number, span: number, rise: number) {
  for (let u = -span; u <= span; u++) {
    const k = Math.abs(u) / span;
    const x = cx + u;
    const top = y - rise + Math.round((rise - 7) * Math.max(0, (k - 0.54) / 0.46) ** 0.7);
    const bottom = y - Math.round(7 * k ** 6);
    p.rect(x, bottom, 1, 5, ink);
    p.dot(x, bottom + 3, u % 4 === 0 ? gold : 0x99543b);
    p.dot(x, bottom, 0x151f35);
    p.dot(x, bottom - 1, u % 7 ? 0xffb761 : 0xe78548);
    p.dot(x, bottom - 2, 0x814538);
    for (let j = top; j < bottom - 2; j++) {
      const tile = Math.round(u / (1 + (j - y) / (rise * 3)));
      const c = [0x25304a, 0x4b5671, 0x758197, 0x42435d][(tile + 500) % 4];
      p.dot(x, j, j === top ? 0xd7ac82 : mix(c, slate, (bottom - j) / rise * 0.5));
    }
    if (k > 0.52) {
      const edge = y - rise + Math.round((rise - 7) * ((k - 0.52) / 0.48) ** 0.7);
      p.rect(x, edge - 2, 1, 3, ink);
      p.dot(x, edge - 2, 0x99868b);
    }
  }
  const r = Math.round(span * 0.56);
  p.rect(cx - r, y - rise - 4, r * 2, 5, ink);
  p.rect(cx - r, y - rise - 4, r * 2, 1, 0x908196);
  for (const side of [-1, 1]) {
    p.line(cx + side * r, y - rise, cx + side * (r + 6), y - rise - 8, ink);
    p.line(cx + side * r, y - rise - 3, cx + side * (r + 5), y - rise - 9, gold);
    p.rect(cx + side * r - 2, y - rise - 5, 5, 5, slate);
    p.rect(cx + side * r, y - rise - 5, 2, 2, gold);
  }
}

/** 拜殿、格子门、栏杆与折向参道的石阶。 */
export function hall(p: Ink) {
  const rand = randomStream(8127);
  p.rect(40, 45, 153, 55, ink);
  for (let x = 46; x <= 179; x += 19) {
    p.rect(x, 58, 15, 31, 0x713831);
    p.rect(x + 1, 60, 13, 18, x === 103 || x === 122 ? 0x392b3b : 0xe68144);
    for (let k = 0; k < 4; k++) {
      p.rect(x + 2 + k * 3, 60, 1, 18, timber);
      p.rect(x, 60 + 5 * k, 15, 1, ink);
    }
    p.rect(x - 3, 54, 4, 39, 0x8e352c);
    p.rect(x, 56, 1, 36, vermilion);
    p.rect(x - 5, 52, 8, 4, 0x833833);
    p.rect(x - 4, 55, 6, 1, gold);
    p.rect(x - 5, 49, 9, 2, vermilion);
    p.rect(x - 4, 82, 5, 3, ink);
  }
  roof(p, 116, 48, 94, 28);
  p.poly([[72, 58], [115, 22], [161, 58]], ink);
  p.poly([[83, 55], [115, 27], [150, 55]], 0x9e4331);
  for (let i = -24; i <= 24; i += 4) {
    const top = 32 + Math.abs(i) * 0.8;
    p.rect(115 + i, top, 2, 55 - top, timber);
  }
  for (const side of [-1, 1]) {
    for (let x = 0; x < 45; x++) {
      const h = Math.round(22 + 0.96 * x - 0.007 * x * x);
      const px = 115 + side * x;
      p.rect(px, h - 3, 1, 9, ink);
      p.dot(px, h - 3, 0x9492a2);
      p.dot(px, h + 1, 0xa95a3c);
      p.dot(px, h + 2, gold);
    }
  }
  p.rect(109, 44, 13, 16, 0xbf7840);
  p.rect(110, 45, 11, 14, ink);
  p.oval(115, 52, 3, 4, gold);
  p.rect(115, 50, 2, 3, red);
  for (const y of [87, 94, 97]) {
    p.rect(31, y, 167, 2, timber);
    p.rect(31, y, 167, 1, y === 87 ? vermilion : 0xd58a5d);
  }
  for (let x = 36; x < 197; x += 13) {
    if (x > 89 && x < 137) continue;
    p.rect(x, 84, 3, 11, red);
    p.rect(x, 83, 3, 2, gold);
  }
  for (let i = 0; i < 14; i++) {
    const cx = 116 + 4 * i, y = 95 + 3 * i, r = 24 + i * 1.7;
    p.rect(cx - r, y, 2 * r, 3, i < 5 ? 0x554353 : i < 11 ? 0x746264 : 0x998067);
    p.rect(cx - r, y, 2 * r, 1, i < 4 ? 0x92808b : 0xe5bb89);
    for (let j = 0; j < 9; j++) p.rect(cx + (rand() - 0.5) * r * 2, y, 2, 2, rand() > 0.6 ? 0xae9981 : 0x655762);
  }
}

export function lantern(p: Ink, x: number, y: number) {
  for (let j = -1; j <= 3; j++) {
    for (let i = -20; i < 0; i++) {
      if (!p.data[(y + j) * p.width + x + i]) continue;
      p.dot(x + i, y + j, mix(p.at(x+i,y+j), ink, (i + 20) / 45));
    }
  }
  p.oval(x - 2, y, 10, 2, 0x354139);
  p.rect(x - 6, y - 3, 13, 4, 0x4a4352);
  p.rect(x - 5, y - 4, 11, 2, 0xb69476);
  p.rect(x - 3, y - 15, 7, 12, 0x4a4150);
  p.rect(x + 1, y - 15, 3, 11, 0x947568);
  p.rect(x + 3, y - 13, 1, 9, 0xffc781);
  p.rect(x - 5, y - 25, 11, 12, ink);
  p.rect(x - 4, y - 23, 9, 8, 0xff9641);
  p.rect(x - 3, y - 22, 7, 6, 0xffdd7e);
  p.rect(x, y - 24, 1, 10, timber);
  p.rect(x - 6, y - 15, 13, 1, 0xffb456);
  p.rect(x - 7, y - 14, 15, 2, ink);
  p.poly([[x - 10,y - 24],[x,y - 31],[x + 10,y - 24],[x + 8,y - 23],[x - 8,y - 23]], slate);
  p.line(x, y - 30, x + 8, y - 25, 0xffbc71);
  p.rect(x - 1, y - 32, 3, 3, 0x776365);
  p.dot(x + 1, y - 32, gold);
  for (let i = -11; i <= 11; i++) {
    for (let j = -10; j <= 10; j++) {
      if (!p.data[(y - 19 + j) * p.width + x + i]) continue;
      const c = p.at(x + i, y - 19 + j);
      p.dot(x + i, y - 19 + j, mix(c, 0xff9d38, 0.32 * (1 - Math.hypot(i, j) / 11)));
    }
    if (Math.abs(i) > 4) {
      const grass = i % 3 === 0 ? 0x839345 : 0x4e673e;
      p.line(x+i, y+2, x+i+1, y-1-Math.abs(i%4), grass);
    }
  }
}

/** 朱漆明神鸟居，草绳和纸垂用不等长的折线绘制。 */
export function torii(p: Ink) {
  const cx = 174, y = 123;
  for (const side of [-1, 1]) {
    const x = cx + side * 37;
    for (let i = 0; i < 65; i++) {
      const left = x - 5 - Math.round(side * i / 22);
      p.rect(left, y - i, 11, 1, ink);
      p.rect(left + 1, y - i, 9, 1, i > 58 ? timber : 0x863032);
      p.rect(left + 4, y - i, 6, 1, i > 58 ? 0x9d3429 : red);
      p.rect(left + 8, y - i, 2, 1, i > 58 ? red : vermilion);
    }
    p.rect(x - 6, y - 14, 13, 14, ink);
    p.rect(x + 2, y - 14, 4, 13, 0x59414b);
    p.rect(x - 7, y - 4, 15, 5, 0x575568);
    p.rect(x - 7, y - 4, 15, 1, 0xc8ae90);
    p.rect(x - 8, y, 17, 2, 0x3d3745);
  }
  for (const [x, base] of GATE_LANTERNS) lantern(p, x, base);
  p.rect(cx - 50, 68, 101, 7, ink);
  p.rect(cx - 49, 68, 99, 5, red);
  p.rect(cx - 49, 68, 99, 1, vermilion);
  for (let i = -62; i <= 62; i++) {
    const top = 49 - Math.round(9 * (i / 62) ** 4);
    p.rect(cx + i, top, 1, 7, ink);
    p.dot(cx + i, top, 0xcb937a);
    if (Math.abs(i) < 59) {
      p.rect(cx + i, top + 6, 1, 5, 0x852c2d);
      p.rect(cx + i, top + 6, 1, 2, 0xf15b30);
      p.dot(cx + i, top + 9, 0xad3528);
    }
  }
  p.rect(cx - 6, 56, 13, 17, 0x722d2c);
  p.rect(cx - 5, 56, 11, 15, 0xe89a45);
  p.rect(cx - 4, 57, 9, 13, 0x2d2838);
  for (const dy of [60, 64, 67]) p.rect(cx - 1, dy, dy === 64 ? 4 : 2, 2, gold);
  for (let i = -32; i <= 32; i++) {
    const top = 83 - Math.round(8 * (i / 32) ** 2);
    p.rect(cx + i, top, 1, 4, 0x552f32);
    p.rect(cx + i, top, 1, 2, i % 3 ? 0xc88a4c : 0xfcda89);
    if (i % 12 === 0) {
      for (let j = 0; j < 3; j++) p.rect(cx + i - (j % 2) * 2, top + 3 + j * 3, 3, 4, j % 2 ? 0xe8d5ca : 0xfff8de);
    } else if (i % 6 === 0) p.rect(cx + i - 1, top + 3, 3, 5, 0xe4aa54);
  }
}
