import { bloodSwarm, soulOrbit, wingLight } from '../aura/nightFlight';
import { frost, gold, light, nib, palette, spark, stud, trail, type Art, type Loom, type Ramp } from './ink';

const blood = palette('490e2e 840c32 be1233 ec1b3e ff4858 ff9092 fff1df');
const azure = palette('383294 4751ce 328bee 51d7ff affbff f7ffff');
const amethyst = palette('482586 6e41c9 9258ff c798ff f1d8ff ffffff');

// 朝镜头飞来时尾焰在身后上方，远去时转到下方。斜飞时血尾让开振翅的翼膜。
const bloodPitch = [76, -5, -9, -29, -76] as const;
const spiritPitch = [73, 14, -3, -23, -73] as const;

// 尾根饱满、尾端收尖。越靠后越滞后于身体，侧飞时两条灵焰在空中交错。
function streamer(p: Loom, colors: Ramp, length: number, radius: number, wave: number, phase: number) {
  const top: number[] = [], bottom: number[] = [], core: number[] = [], rim: number[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16, x = -length * u;
    const y = Math.sin(phase - 6.4 * u) * wave * (0.23 + 0.77 * u);
    const h = radius * (1 - u) * (1 + 0.19 * Math.sin(phase - u * 9));
    top.push(x, y - h);
    bottom.unshift(x, y + h);
    core.push(x, y - h * 0.36);
    rim.unshift(x, y + h * 0.54);
  }
  p.shape(colors[1], colors[2], ...top, ...bottom);
  p.fill(colors[3], ...core, ...rim);
  p.line(light(colors[4]), ...core);
  p.line(colors[3], ...top);
}

// 腕骨先发力，指骨与翼尖稍后跟上。每次下拍撑开三段凹弧，回扬时指掌向内折叠。
function bloodWing(bat: Loom, d: number) {
  const m = bat.motion;
  const near = d < 0 || m.axial;
  const span = near ? 1 : m.view === 2 ? 0.56 : 0.85;
  const wrist = m.run(-0.94, -0.31, 0.75, 1, 0.45, 0.16, -0.46, -1);
  const tip = m.run(-0.95, -0.72, 0.21, 1, 0.75, 0.16, -0.16, -0.65);
  const reach = m.run(42, 46, 49, 46, 44, 42, 35, 36) * span;
  const wx = reach * (0.49 + 0.06 * wrist), wy = -13 + wrist * 13;
  const ty = -6 + tip * 24;
  const outer = 14 + ty * 0.69, inner = 15 + ty * 0.31;
  const q = bat.part('plume', m.rear ? 8 : -5, d * (near ? 0.12 : -0.18), 0.05, [0, 0]);
  const a = nib(q, 0, 0, d < 0);
  a.b(blood[0], blood[1], 4, -5, wx, wy, reach, ty,
    reach * 0.89, ty * 0.62 + 2, reach * 0.82, ty * 0.7 + 6, reach * 0.78, outer,
    reach * 0.62, 5 + ty * 0.42, reach * 0.51, 7 + ty * 0.32, reach * 0.42, inner,
    reach * 0.29, 6 + ty * 0.14, 5, 7);
  a.f(blood[2], 5, -3, wx, wy + 2, reach - 3, ty + 1, reach * 0.82, 3 + ty * 0.66,
    reach * 0.76, outer - 4, reach * 0.59, 3 + ty * 0.42, reach * 0.46, 6 + ty * 0.32,
    reach * 0.41, inner - 4, 8, 2);
  a.f(blood[3], wx + 3, wy + 3, reach * 0.89, ty * 0.84, reach * 0.8, ty * 0.67 + 1,
    reach * 0.71, outer - 9);
  a.f(blood[3], wx - 2, wy + 3, reach * 0.47, inner - 9, 9, -1);
  a.l(blood[0], 4, -5, wx, wy - 1, reach, ty);
  a.l(blood[0], reach * 0.42, inner - 1, wx, wy + 1, reach * 0.78, outer);
  a.l(light(blood[3]), 6, -4, wx, wy, reach - 1, ty);
  a.l(light(blood[4]), wx + 1, wy + 1, reach * 0.76, outer - 2);
  a.l(blood[4], wx - 1, wy + 2, reach * 0.42 - 1, inner - 3);
  a.l(light(blood[5]), wx - 4, wy, wx, wy - 2, wx + 5, wy);
  a.b(blood[0], blood[4], wx - 2, wy, wx, wy - 6, wx + 2, wy - 1, wx + 1, wy + 2);
  a.d(light(frost), wx, wy - 3, reach, ty);
  q.aura(d * wx, wy + 3, wingLight, Math.max(0, wrist));
  if (tip > 0.28) {
    const x = d * reach;
    trail(q, [x * 0.94, ty - tip * 21], [x * 1.19, ty - 2], [x * 0.83, ty + tip * 12], 3 * tip, blood);
  }
}

export const bloodBat: Art = root => {
  const m = root.motion;
  const bat = root.offset(48 + (m.axial ? 0 : 2), 46 + m.run(2, 3, 2, -1, -4, -3, -1, 1));
  const tail = bat.part('trail').offset(0, 5).turn(0, 0, bloodPitch[m.view]);
  streamer(tail, blood, m.axial ? 30 : 51, 6, 4, m.phase);
  bloodWing(bat, 1);
  bloodWing(bat, -1);

  const body = bat.part('mane', 5);
  body.shape(blood[0], blood[1], -8, -6, 8, -5, 9, 5, 3, 13, -5, 18, -3, 11, -8, 7);
  body.oval(blood[2], 0, 2, 7, 8);
  body.oval(blood[3], 1, 2, 5, 6);
  body.line(light(blood[4]), -6, 3, -3, 8, 0, 10, 4, 7);
  body.aura(0, 0, bloodSwarm, m.axial ? (m.rear ? 1 : -1) : 0);

  const head = bat.part('head', m.rear ? 3 : 9).offset(m.axial ? 0 : m.view === 2 ? 6 : 2, -8);
  for (const d of [-1, 1]) {
    const ear = nib(head, 6 * d, -5, d < 0);
    ear.b(blood[0], blood[2], -5, 0, 5, -10, 4, -2, 2, 5);
    ear.f(blood[4], -2, 0, 3, -6, 2, 1);
    ear.d(light(blood[5]), 4, -8);
  }
  head.oval(blood[0], 0, 0, 10, 9);
  head.oval(blood[1], 0, -1, 9, 7);
  head.oval(blood[2], -1, -3, 8, 5);
  head.line(light(blood[3]), -6, -5, -2, -7, 3, -7, 6, -5);
  if (m.rear) return;
  const x = m.axial ? 0 : m.view === 2 ? 6 : 1;
  for (const d of [-1, 1]) {
    if (d > 0 && m.view === 2) continue;
    const eye = nib(head, x + d * 4, -1, d < 0);
    eye.t(-2, -2, [blood[0], blood[2], light(blood[3]), light(blood[5]), light(frost)],
      ['.0000', '01420', '02220', '.330.', '..0..']);
  }
  head.stamp(x - 3, 3, [blood[0], frost, blood[4]], ['0000000', '.12221.', '.1...1.']);
  stud(body, m.axial ? 0 : 2, 4, gold, 2);
};

export const spiritComet: Art = root => {
  const m = root.motion, wave = Math.sin(m.phase);
  const p = root.offset(m.axial ? 48 : 54, 43 + wave * 3);
  const tail = p.part('trail', -5).turn(0, 0, spiritPitch[m.view] + 6 * Math.sin(m.phase - 0.7));
  const length = m.axial ? 42 : 59;
  streamer(tail, azure, length, 13, 7, m.phase);
  streamer(tail.offset(-2, 2), amethyst, length - 5, 6, 9, m.phase + Math.PI);
  spark(tail, -length * 0.74, -11 + wave * 3, azure[4], 2);
  spark(tail, -length * 0.9, 9 - wave * 3, amethyst[4], 1);

  // 火冠从蓝紫外焰卷入白色灵核，暗瞳、额纸和腮红不叠加自发光。
  const q = p.part('sphere', 6);
  const flick = 4 * Math.sin(m.phase - 1);
  q.shape(amethyst[1], amethyst[3], -17, 1, -19, -12, -14, -8, -14 + flick, -26,
    -6, -15, 1 + flick, -29, 5, -16, 12, -21, 11, -13, 15, -10, 17, 0);
  q.fill(light(azure[2]), -14, -6, -13 + flick, -20, -7, -11, 0 + flick, -24, 4, -14, 10, -15, 13, -4);
  q.oval(azure[0], 0, 0, 19, 16);
  q.oval(azure[2], 0, -1, 18, 15);
  q.oval(light(azure[3]), 1, -1, 15, 13);
  q.oval(azure[4], 2, -2, 13, 11);
  q.oval(light(azure[5]), 3, -3, 10, 9);
  q.line(light(amethyst[3]), -17, 3, -14, 8, -10, 11, -4, 13, 4, 13, 12, 10);
  q.line(light(azure[4]), 11, -11, 15, -8, 17, -4);
  q.aura(0, 0, soulOrbit);
  if (m.rear) return;
  const x = m.axial ? 0 : m.view === 2 ? 8 : 3;
  for (const d of [-1, 1]) {
    if (d === 1 && m.view === 2) continue;
    const u = x + d * 5;
    q.stamp(u - 1, -2, [amethyst[0], azure[0], amethyst[3], light(frost)],
      ['.00.', '0310', '0110', '0110', '.22.']);
    q.bar(amethyst[3], u + d * 2 - 1, 4, 3);
  }
  q.shape(amethyst[2], frost, x - 7, -7, x, -17, x + 7, -7);
  q.line(amethyst[4], x - 4, -9, x, -15, x + 4, -9);
};
