import { depth, fieldPoint, stride, type FieldRelief } from '@data/maps/fieldRelief';
import type { Survey } from '../../strategy/encounterSurvey';
import { Ink, clamp, mix, ramp, randomStream, wash, type Point } from '../spring/pixels';

const straw = [0x584134, 0x8c5635, 0xbb813b, 0xd7a945, 0xf1ca68, 0xffe7a0];
const paving = [0x32283d, 0x58404a, 0x846058, 0xa67e65, 0xc59972, 0xf7c78f];
const mod = (n: number, d: number) => n - d * Math.floor(n / d);

// 田垄沿原来的梯田走向延伸。暖色成熟稻和收割后的田茬在同一条水渠两旁交替。
function grain(survey: Survey, x: number, y: number, light: number, grain: number) {
  const a = x - 440, b = (y - 302) * stride / depth;
  const u = a * survey.cos - b * survey.sin, v = a * survey.sin + b * survey.cos;
  const w = v + u * 0.27 + 6 * Math.sin(u / 83) + 2.5 * wash(u / 21, v / 29);
  const s = u - 0.18 * v + 11 * Math.sin(v / 75);
  const strip = Math.floor(w / 99);
  const plot = s + (strip % 3) * 69;
  const ridge = mod(w, 99), berm = mod(plot, 177);
  const dense = wash(strip * 5.1, Math.floor(plot / 177) * 7.73 + 8);
  if (ridge < 9 || berm < 6) {
    if (ridge > 2 && ridge < 6) return mix(0x374648, 0xc0b780, grain * 0.85);
    return mix(0x433c31, 0xb28c4b, ridge < 2 || berm < 1 ? 0.38 : 0.79);
  }
  const furrow = mod(w + grain * 3.4, 12);
  const glint = 0.31 * grain + (furrow < 4 ? -0.13 : furrow < 6 ? 0.14 : 0);
  const hue = ramp(straw, light * 0.72 + dense * 0.21 + glint - 0.12);
  return dense > 0.25 ? hue : mix(hue, 0x674139, 0.28 + furrow / 40);
}

export function groundUse(land: FieldRelief, survey: Survey, x: number, y: number, c: number,
  light: number, fleck: number, trail: number) {
  const yard = land.yard(x, y);
  if (yard > 0.07) {
    const row = Math.floor(y / 7), r = x + 0.17 * y + row * 8, col = Math.floor(r / 19);
    const seam = mod(r, 19);
    const age = 0.13 * wash(3 * col, row * 12);
    const tone = light + age - (seam < 1 || y % 7 === 0 ? 0.21 : y % 7 === 1 ? 0 : 0.1);
    c = mix(c, ramp(paving, tone), clamp(yard * 2.8 - 0.2) * (1 - trail * 0.68));
  }
  const field = land.crop(x, y);
  if (field > 0.07) {
    const amount = clamp((field - 0.27 + fleck * 0.12) * 5) * (1 - trail);
    c = mix(c, grain(survey, x, y, light, fleck), amount * 0.88);
  }
  const bed = land.rail(x, y);
  if (bed < 18) c = mix(c, mix(0x3e3444, 0xbfa489, light * 0.45 + fleck * 0.49), clamp(2.4 - bed / 7) * 0.85);
  return c;
}

// 只连接连续、已经勘明的轨段。枕木依弧长排布，钢轨按弯道法向偏移后再投影。
export function mineRailway(p: Ink, survey: Survey, seed: number) {
  const points = survey.rail;
  const rand = randomStream(seed ^ 938);
  let last: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const [u, v, d] = points[i];
    const prev = points[i - 1], next = points[i + 1];
    const a = prev && d - prev[2] === 2 ? prev : points[i];
    const b = next && next[2] - d === 2 ? next : points[i];
    if (a === points[i]) last = [];
    const size = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!size) continue;
    const [x, y] = fieldPoint(u, v);
    const dx = (b[0] - a[0]) / size, dy = (b[1] - a[1]) / size;
    const at = (w: number): Point => [x - dy * w, y + dx * w * depth / stride];
    const l = at(-13), r = at(13);
    const color = mix(0x583137, 0x98603c, rand() * 0.72);
    for (let t = 3; t >= 0; t--) {
      p.line(l[0] + dx * t, l[1] + dy * t, r[0] + dx * t, r[1] + dy * t,
        t === 3 ? 0x362638 : t === 0 ? 0xb18053 : color);
    }
    const cur = [at(-8), at(8)];
    for (let k = 0; k < 2 && last.length; k++) {
      const [ox, oy] = last[k], [a, b] = cur[k];
      p.line(ox, oy + 1, a, b + 1, 0x362636);
      p.line(ox + 1, oy, a + 1, b, 0x403039);
      p.line(ox, oy, a, b, 0xd5b38c);
      p.dot(a + 1, b + 1, 0x291f30);
    }
    last = cur;
  }
}

function rack(p: Ink, variant: number) {
  for (const x of [5, 24]) {
    p.line(x - 3, 29, x, 11, 0x482735);
    p.line(x + 4, 29, x, 12, 0x7e4431);
    p.rect(x, 13, 2, 16, 0x62302a);
    p.dot(x, 13, 0xfbb95a);
  }
  p.rect(1, 14, 28, 3, 0x462836);
  for (let n = 0; n < 5; n++) {
    const mid = 5 + n * 5, y = 11 + (n + variant) % 3;
    p.poly([[mid - 1,y], [mid + 2,y], [mid + 4,y + 11], [mid - 4,y + 11]], 0x7a4233);
    for (let j = -2; j <= 2; j++) p.line(mid, y + 2, mid + j, y + 10 + (n + j) % 2, straw[j + 3]);
    p.rect(mid - 1, y + 3, 3, 1, 0x903123);
    p.rect(mid, y, 3, 1, 0xffda7f);
  }
}

function stoneFence(p: Ink, variant: number) {
  for (let row = 0; row < 4; row++) {
    const y = 25 - row * 4;
    p.rect(2, y, 26, 5, 0x2b2235);
    for (let x = 3 - row % 2 * 3; x < 27; x += 8) {
      const left = Math.max(3, x);
      p.rect(left, y, Math.min(27, x + 7) - left, 3, mix(0x50405a, 0xa58069, wash(x, row + variant)));
    }
  }
  p.rect(1, 10, 28, 5, 0x32213a);
  for (let x = 2; x < 28; x += 3) {
    p.rect(x, 10, 2, 4, 0x535575);
    p.dot(x, 10, 0xe3ae71);
    p.dot(x, 13, 0x93a6c7);
  }
  if (variant !== 1) {
    p.rect(15, 8, 7, 17, 0x5e2232);
    p.rect(16, 8, 5, 15, 0xb7332a);
    p.oval(18, 15, 2, 3, 0xfbd674);
    p.dot(18, 15, 0xb2342a);
  }
}

function oreWagon(p: Ink, variant: number) {
  for (const x of [8, 22]) {
    p.oval(x, 26, 4, 4, 0x241e32);
    p.oval(x, 25, 3, 3, 0x68617a);
    p.oval(x, 25, 2, 2, 0x322134);
    p.dot(x, 25, 0xffb958);
  }
  p.poly([[2, 12], [27, 12], [24, 25], [6, 25]], 0x342136);
  for (let i = 0; i < 8; i++) {
    const x = 6 + i * 2.5, y = 9 + (i * 7 + variant) % 5;
    p.oval(x, y, 3, 4, 0x3d3754);
    p.line(x - 2, y, x, y - 3, 0x838696);
    if (i % 3 === 0) p.line(x, y, x + 2, y - 2, 0x88e8ed);
  }
  for (let y = 14; y < 24; y += 4) {
    const d = (y - 14) / 4;
    p.rect(4 + d, y, 22 - 2 * d, 3, 0x724138);
    p.rect(5 + d, y, 20 - 2 * d, 1, 0xc07643);
  }
  p.rect(1, 12, 28, 2, 0x423044);
  for (const x of [8, 21]) {
    p.rect(x - 1, 12, 3, 12, 0x2d2031);
    p.rect(x, 12, 1, 11, 0x736075);
    for (const y of [14, 21]) p.dot(x, y, 0xffc067);
  }
}

export const structures = { rack, stoneFence, oreWagon };
