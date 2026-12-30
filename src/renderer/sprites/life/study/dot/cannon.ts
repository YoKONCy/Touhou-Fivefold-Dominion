import { type Loom, red as r, silk as w, gold as g, navy as n, rose as a, plum, frost, ink } from '../../../dot/loom';
import { flower, gem, nib } from '../../../dot/brush';
import { orb } from './orbs';
import { scatter, spark } from '../../../dot/glints';

function wheel(p: Loom, x: number, y: number, size: number) {
  const b = nib(p, x, y);
  for (const [i, c] of [ink, g[1], g[4], g[2], r[0], r[2], ink, n[0]].entries()) b.o(c, 0, 0, size - i);
  const len = size - 5;
  b.l(g[3], -size + 2, 0, -size + 4, -6, -6, -size + 4, 0, -size + 2);
  const m = p.motion;
  const turn = m.moving ? m.phase / 4 : m.attack(0, 0, -0.18, -0.33, -0.25, -0.12, -0.04, 0) + m.hit(-0.21, -0.26, -0.11, -0.04);
  for (let k = 0; k < 8; k++) {
    const angle = Math.PI * k / 4 + turn,
      u = Math.round(Math.cos(angle) * len),
      v = Math.round(Math.sin(angle) * len);
    b.l(r[0], 1, 0, u + 1, v);
    b.l(r[1], 0, 0, u, v);
    b.l(r[2], -1, -1, u - 1, v - 1);
    b.d(g[3], u, v);
    b.d(g[5], Math.round((size - 2) * Math.cos(angle)), Math.round((size - 2) * Math.sin(angle)));
  }
  const axle = nib(p.attach('mail', x, y, 2.3), x, y);
  axle.o(g[0], 0, 0, 6);
  axle.o(g[2], 0, 0, 5);
  axle.o(g[4], 0, 0, 4);
  flower(p.attach('headdress', x, y, 3.7), x, y, r);
}

function lantern(p: Loom, x: number, y: number) {
  nib(p, x, y).t(
    -3,
    0,
    [ink, g[1], g[2], g[3], g[4], g[5], r[1], r[3]],
    ['...0...', '.00000.', '.01210.', '0134410', '0235430', '0145410', '0235420', '0144410', '.01210.', '.00000.', '...2...', '..676..', '..606..'],
  );
  if (p.motion.wind > 0.45) {
    p.bar(g[5], x - 1, y + 4, 3, 3);
    p.dot(frost, x, y + 5, x - 1, y + 6);
  }
}

function eaves(p: Loom) {
  p.shape(g[0], r[1], 9, 29, 34, 27, 37, 56, 9, 56);
  p.bar(r[0], 10, 32, 22, 17);
  p.bar(g[2], 11, 34, 18, 14);
  p.bar(g[4], 13, 36, 14, 10);
  for (const x of [11, 16, 20, 24, 28]) p.bar(r[1], x, 33, 2, 15);
  p.bar(r[0], 10, 39, 22, 2);
  p.shape(g[0], g[3], 15, 6, 16, 5, 22, 8, 30, 3, 30, 6, 24, 10, 24, 15, 20, 15, 21, 10);
  p.line(g[5], 17, 6, 21, 9, 29, 4);
  p.shape(n[0], n[2], 3, 24, 9, 25, 15, 23, 21, 12, 25, 12, 32, 23, 41, 25, 43, 23, 41, 29, 36, 32, 10, 32, 4, 29);
  p.fill(n[1], 5, 26, 12, 26, 18, 19, 13, 28, 20, 26, 23, 15, 27, 25, 37, 28, 39, 26, 42, 25, 40, 28, 36, 31, 12, 31, 6, 28);
  p.line(n[4], 8, 26, 14, 25, 20, 16, 23, 14, 26, 16, 31, 25, 37, 27);
  for (let k = 0; k < 5; k++) p.line(n[3], 14 + k * 2, 29, 20 + k, 19);
  p.line(g[2], 4, 27, 10, 30, 17, 29, 23, 25, 30, 29, 39, 30);
  p.line(g[4], 10, 30, 15, 29, 22, 25, 25, 26);
  p.bar(g[0], 8, 31, 31, 3);
  p.bar(g[3], 9, 31, 28);
  p.bar(r[3], 10, 33, 27);
  gem(p, 23, 14, r);
  flower(p, 23, 27, r);
  const sway = Math.round(p.motion.gait * 1.6 + p.motion.attack(0, 0, 1, 2, -1, -2, 0, 0) + p.motion.hit(2, 1, -1, 0));
  lantern(p, 7 + sway, 31);
  lantern(p, 17 + sway, 32);
}

function band(p: Loom, x: number, y: number) {
  const a = nib(p, x, y);
  a.b(g[0], g[2], -7, -11, -3, -13, -1, -8, 3, -2, 7, 4, 12, 8, 7, 10, 1, 4, -4, -4);
  a.l(g[4], -5, -11, -2, -5, 3, 3, 7, 7, 9, 7);
  a.l(g[0], 0, -7, 4, -1);
  a.l(g[5], -4, -8, -3, -6);
  a.d(g[1], 2, 1, 5, 5);
}

function muzzle(p: Loom) {
  p = p.part('flame', p.motion.rear ? -5 : 13);
  const m = p.motion;
  p.release(80,15);
  const size = m.attack(3, 5, 9, 6, 3, 1, 0, 0);
  if (!m.striking) {
    if (m.idle && m.frame !== 0) spark(p, 77, 17, a[4], Math.round(2 + 2 * m.breath));
    return;
  }
  if (m.frame >= 2 && m.frame <= 4) {
    // 出膛瞬间的焰心贴着铜箍。炮弹之后的轨迹与落点仍由战场绘制。
    p.fill(r[2], 71, 10, 73, 1, 81, 5, 96, -2, 92, 6, 105, 9, 91, 14, 99, 20, 85, 19, 82, 26, 73, 20);
    p.fill(g[3], 72, 14, 77, 6, 80, 9, 96, 0, 88, 9, 99, 9, 86, 14, 92, 19, 81, 18, 78, 24);
    p.fill(g[5], 75, 14, 84, 9, 83, 13, 95, 9, 84, 16, 77, 20);
  }
  spark(p, 77, 17, g[4], size);
  scatter(p, 82, 13, g, m.attack(12, 8, 5, 14, 17, 20, 0, 0), 7, m.frame * 0.16);
  if (m.frame >= 4 && m.frame <= 6) {
    const rise = (m.frame - 4) * 3;
    for (const [x, y, radius] of [[82, 11, 3], [87, 5, 4], [91, 7, 2], [93, 0, 3], [96, 4, 2]]) {
      const u = x + rise, v = y - rise;
      const size = Math.max(1, radius - (m.frame - 4));
      p.oval(w[2], u, v, size);
      p.oval(w[4], u, v - 1, size - 1);
    }
  }
}

// 沿炮轴观察时，车轮只露滚面，金箍和漆木横梁分别接在炮口、车尾的两层。
function endOn(p: Loom, chassis: Loom) {
  const m = p.motion, skew = m.view === 3 ? 1 : 0;
  const focus = m.attack(0, -2, 4, 6, 3, 1, 0, 0) + m.guard(1, 4, 8, 7, 3, 0);
  const rear = p.part('wood', m.rear ? 6 : -6, -skew * 0.16).offset(-skew * 11, 0);
  const nose = p.part('mail', -6, -0.18).offset(29 * skew, focus);
  for (const s of [-1, 1]) {
    const x = 48 + s * 22;
    const frame = chassis.part('wood', -5);
    frame.bar(ink, x - 4 + 17 * skew, 52, 9, 23);
    frame.bar(r[1], x - 3 + 17 * skew, 54, 7, 19);
    frame.bar(g[3], x - 2 + 17 * skew, 54, 1, 18);
  }
  p.shape(n[0], r[0], 22,52, 28+skew*14,45, 74+skew*14,45, 74,71, 22,71);
  p.bar(r[1], 23, 55, 49, 11);
  p.bar(g[3], 23, 58, 50, 2);
  p.bar(ink, 20, 66, 56, 6);
  p.bar(g[2], 21, 67, 54, 2);
  if (m.rear) {
    // 后方只能看到炮管上沿。炮焰先画，交给小社的瓦檐遮住根部。
    p.shape(n[0], n[1], 34,53, 43+26*skew,12+focus, 57+25*skew,13+focus, 64,56);
    p.line(n[3], 42,44, 46+26*skew,15+focus);
    for (const d of [0, 9, 18]) {
      const band = nose.part('headdress', -6 + d * 0.16).offset(-skew * d * 0.74, d);
      band.shape(g[0], g[2], 39,11, 45,8, 56,9, 61,13, 61,17, 50,14, 39,15);
      band.line(g[5], 40,12, 47,9, 55,10);
    }
    muzzle(nose.offset(-27, -11));
  }
  eaves(rear.offset(25, 0));
  rear.bar(r[0], 28, 49, 41, 10);
  rear.bar(r[2], 29, 50, 39, 6);
  rear.bar(g[3], 28, 50, 40);
  for (const x of [30, 64]) {
    rear.bar(g[0], x, 34, 4, 21);
    rear.bar(g[3], x + 1, 34, 2, 19);
  }
  for (const s of [-1, 1]) {
    const a = nib(chassis.part('wood', 7.5), 48 - skew * 9 + s * 21, 71, s < 0);
    if (skew) {
      wheel(chassis.part('wood', 10), s < 0 ? 19 : 60, 70, 15);
      if (s > 0) wheel(chassis.part('wood', 5), 78, 62, 12);
      continue;
    }
    a.b(ink, g[1], -5,-14, -3,-17, 4,-17, 6,-13, 6,11, 4,15, -4,15, -5,11);
    a.f(r[1], -3,-15, 2,-15, 3,-11, 3,12, -3,14);
    a.l(g[4], 4,-14, 4,9, 2,13);
    for (let i = -13 + (m.moving ? m.frame * 2 % 4 : 0); i <= 12; i += 4) {
      a.l(g[0], -4,i, 2,i-1);
      a.l(g[3], -4,i+1, 2,i);
    }
  }
  const bob = Math.round(2 * m.gait + m.wind);
  if (m.rear) {
    rear.bar(n[0], 34, 33, 29, 21);
    rear.bar(n[2], 35, 34, 27, 18);
    for (const x of [36, 59]) rear.bar(g[4], x, 34, 2, 19);
    orb(rear.part('mail', 10.5), 49, 43, 9);
    for (const x of [36, 60]) {
      const sx = x === 36 ? -1 : 1;
      rear.line(g[3], x, 49, x + sx * 2, 63);
      rear.line(w[4], x + sx * 2, 59, x + sx * 3 + bob, 67);
    }
    lantern(rear, 66 + bob, 31);
  } else {
    const ring = p.part('bore', 11 - focus * 0.48).offset(0, -focus);
    for (const [i,c] of [ink, g[1], g[4], g[2], r[0], n[1], n[3], g[1], g[4], n[0], ink].entries()) {
      ring.oval(c, 48, 41, 21-i, 20-i);
    }
    for (let i = 0; i < 8; i++) {
      const x = 48 + Math.round(18 * Math.sin(i * Math.PI / 4)), y = 41 + Math.round(17 * Math.cos(i * Math.PI / 4));
      ring.oval(g[0], x, y, 2);
      ring.oval(g[3], x, y, 1);
      ring.dot(g[5], x - 1, y);
    }
    ring.line(frost, 32,32, 37,27, 43,24);
    for (const x of [23, 73]) lantern(p.part('wood', 6.7), x + bob, 35);
    const flare = m.attack(4, 7, 18, 21, 14, 8, 4, 0);
    const flash = ring.part('flame', 13.5);
    if (flare) {
      flash.oval(a[1], 48, 41, flare);
      flash.oval(r[3], 48, 41, flare * 0.73);
      flash.oval(g[4], 48, 41, flare * 0.52);
      scatter(flash, 48, 41, g, flare + 7, 9, m.frame * 0.4);
    }
    spark(flash, 48, 41, frost, flare || Math.round(2 + 2 * m.breath));
  }
  flower(p.part('headdress', 9.5), 48 - skew * 9, 65, r);
}

export function cannon(root: Loom) {
  const m = root.motion;
  const chassis = root.part('wood', -5).offset(m.attack(0, 0, -2, -4, -3, -2, -1, 0) + m.hit(-3, -4, -2, -1), 0);
  const p = chassis.part('wood', 1).offset(0, m.run(0, -1, 0, 1, 0, 0, -1, 1) + m.attack(0, -1, 1, 2, 1, -1, 0, 0) + m.hit(1, 2, 1, 0) + m.guard(0, 1, 2, 2, 1, 0));
  if (m.axial || m.rear) return endOn(p, chassis);
  const cant = m.view === 2 ? 0.02 : 0.092;
  const barrel = p.offset(m.attack(0, 2, -6, -9, -6, -3, 0, 1), m.attack(0, -1, 3, 5, 3, 2, 0, 0))
    .offset(m.guard(0, -3, -6, -6, -2, 0), 0)
    .turn(32, 45, (m.view === 2 ? 9 : 0) + m.guard(2, 8, 15, 13, 7, 1) + m.run(0, 1, 2, 1, -1, -2, -1, 0) + m.attack(-3, -6, -7, -4, 1, 3, 1, 0) + m.hit(-5, 4, 2, 1))
    .part('mail', 3.5, cant, -0.04, [32, 45]);
  // 朱漆车架、侧面小社和厚实的承重横木。
  p.shape(n[0], r[0], 6, 61, 12, 54, 75, 52, 88, 60, 89, 73, 82, 76, 18, 75, 6, 70);
  p.bar(g[1], 12, 61, 68, 11);
  p.bar(n[0], 13, 66, 70, 4);
  p.bar(r[2], 13, 64, 69, 2);
  p.bar(g[4], 16, 63, 64);
  eaves(p.part('wood', 3.5));
  // 炮身沿左下到右上的轴线收束，炮口有内外两圈铜箍。
  barrel.shape(ink, r[1], 19, 44, 24, 32, 51, 21, 73, 8, 86, 28, 59, 46, 48, 61, 34, 61, 21, 56);
  barrel.fill(r[2], 23, 38, 39, 27, 72, 10, 83, 26, 52, 45, 41, 53, 32, 56);
  barrel.fill(r[3], 28, 37, 46, 26, 72, 12, 75, 17, 55, 26, 40, 33);
  barrel.fill(r[0], 40, 53, 63, 38, 82, 23, 84, 29, 59, 45, 49, 59);
  barrel.line(r[4], 33, 31, 50, 23, 70, 13);
  barrel.line(a[4], 47, 26, 63, 18);
  barrel.line(r[1], 47, 41, 75, 22);
  const straps = barrel.attach('headdress', 44, 39, 2, cant, -0.04);
  band(straps, 44, 39);
  band(straps, 60, 28);
  band(straps, 70, 21);
  const rim = barrel.attach('mail', 73, 20, 1, -0.18, 0.07);
  rim.shape(g[0], g[2], 60, 11, 65, 8, 70, 5, 77, 8, 87, 21, 85, 29, 77, 34, 71, 31, 64, 23);
  rim.fill(g[4], 61, 12, 69, 7, 67, 11, 63, 17);
  rim.line(g[0], 63, 17, 67, 13);
  rim.line(g[1], 67, 24, 73, 31, 79, 32);
  rim.line(g[5], 70, 26, 74, 29);
  const opening = barrel.attach('bore', 77, 17, 2.5, -0.34, 0.18);
  opening.shape(g[0], g[3], 65, 9, 69, 5, 74, 4, 79, 6, 85, 12, 88, 18, 88, 25, 83, 30, 78, 30, 73, 27, 67, 20, 64, 13);
  opening.fill(g[4], 66, 9, 73, 5, 78, 7, 83, 11, 78, 9, 70, 9, 66, 14);
  opening.line(g[5], 67, 9, 72, 6, 76, 6);
  opening.line(g[1], 69, 22, 74, 27, 80, 29, 86, 26);
  opening.shape(r[0], a[1], 68, 10, 72, 8, 77, 9, 83, 14, 85, 18, 85, 23, 82, 26, 76, 25, 71, 20, 68, 15);
  opening.fill(a[0], 70, 11, 74, 10, 79, 12, 83, 17, 83, 22, 79, 24, 73, 19);
  opening.fill(a[2], 71, 12, 77, 16, 82, 12, 80, 17, 84, 21, 78, 19, 76, 23, 75, 18, 70, 17, 75, 16);
  opening.fill(a[4], 70, 12, 77, 16, 80, 10, 79, 16, 85, 17, 79, 18, 83, 24, 78, 19, 75, 22, 76, 18, 71, 19, 76, 16);
  opening.line(frost, 75, 11, 79, 22);
  opening.line(frost, 72, 18, 83, 16);
  opening.oval(frost, 77, 17, 2);
  // 编绳绕过炮管，纸垂只到平台为止。
  for (let i = 0; i < 6; i++) {
    const a = nib(straps, 46 + 2 * i, 23 + 3 * i);
    a.b(n[0], plum[1], -3, 0, -1, -3, 3, -3, 4, 0, 2, 2, -2, 3);
    a.l(plum[3], -2, 1, 0, -1, 3, -2);
    a.d(plum[4], 0, -1, 1, -1);
  }
  muzzle(barrel);
  for (const [x, y] of [
    [46, 32],
    [62, 35],
    [75, 36],
  ]) {
    const swing = (m.wind * 8 + m.gait * 12 + m.attack(0, 0, -21, -36, -9, 12, 6, 0)) * x / 65;
    const t = nib(straps.attach('ribbon', x, y, 0.7, -0.07, 0.08).turn(x, y, swing), x, y);
    t.b(w[0], w[4], -1, 0, 2, 0, 2, 3, -1, 6, 3, 9, -1, 12, 2, 15, 0, 16, -4, 12, 0, 9, -4, 6, 0, 3);
    t.l(w[2], -2, 7, 1, 8);
    t.l(w[2], -2, 13, 1, 14);
  }
  // 侧面太极纹章、金边幕布与两只车轮。
  const crest = p.part('mail', 8.4);
  crest.oval(g[0], 32, 45, 14);
  crest.oval(g[3], 32, 45, 13);
  crest.oval(g[1], 32, 45, 12);
  orb(crest, 32, 45, 10);
  crest.line(g[5], 21, 40, 26, 35, 30, 33);
  const beam = p.part('wood', 6.8);
  beam.bar(r[0], 6, 54, 76, 9);
  beam.bar(r[2], 8, 55, 72, 6);
  beam.bar(g[4], 8, 55, 72);
  beam.bar(g[2], 8, 61, 75);
  for (const x of [10, 19, 43, 54, 68, 81]) {
    beam.bar(r[0], x - 2, 51, 5, 10);
    beam.bar(r[3], x - 1, 52, 3, 8);
    beam.bar(g[2], x - 2, 50, 5, 3);
    beam.bar(g[4], x - 2, 50, 4);
  }
  const cloth = p.part('skirt', 8);
  cloth.shape(w[0], w[3], 31, 61, 69, 61, 69, 71, 61, 73, 55, 71, 47, 74, 42, 71, 35, 73);
  cloth.fill(frost, 37, 62, 67, 62, 64, 69, 58, 68, 55, 70, 47, 72, 41, 69);
  flower(cloth, 49, 66, r);
  wheel(chassis.part('wood', 10.4).offset(0, m.run(0, 0, 0, 0, 0, -1, -1, 0)), 72, 73, 14);
  wheel(chassis.part('wood', 11.2).offset(0, m.run(0, -1, -1, 0, 0, 0, 0, 0)), 24, 71, 16);
  if (m.striking && m.frame >= 2 && m.frame <= 5) {
    const d = (m.frame - 2) * 3;
    chassis.line(g[2], 8 - d, 86, 5 - d, 84, 3 - d, 84);
    chassis.dot(g[4], 5 - d, 81, 2 - d, 86, 58 - d, 85);
  }
}
