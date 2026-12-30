import { gold, pearl, bark, wheat, red, steel, light, frost, nib, gem, hoop, shard, stud, rad, spark, tube, type Ramp, type Loom } from './ink';
import type { Person } from './figure';

// 长柄以手指为原点；正、背面出枪时枪尖分别向镜头和远方伸出。
export function shaft(p: Loom, z: number, angle: number, top = 29, bottom = 13, c: Ramp = bark, metal: Ramp = gold) {
  const m = p.motion;
  const tilt = (m.rear ? 1 : -1) * (m.axial ? 0.22 : 0.064) * (1 + m.swing * 0.42);
  const arm = p.turn(0, 0, angle).part('wood', z, 0, tilt, [0, 0]);
  arm.shape(c[0], c[2], -1, bottom, -1, -top, 1, -top, 1, bottom);
  arm.line(c[4], 0, -top + 1, 0, bottom - 2);
  for (const v of [-top + 1, -5, bottom - 2]) {
    arm.line(metal[0], -2, v + 1, 2, v + 1);
    arm.line(metal[3], -2, v, 2, v);
    arm.dot(metal[4], -1, v);
  }
  return arm;
}

export function sword(p: Loom, z: number, angle: number, length = 32, edge: Ramp = steel, metal: Ramp = gold, curve = 3) {
  const base = shaft(p, z, angle, 7, 8, red, metal);
  const a = base.attach('blade', 0, -5, 0, 0, p.motion.rear ? 0.1 : -0.1);
  const y = -length, mid = Math.round(y * 0.66);
  a.shape(edge[0], edge[2], -3, -6, -3, mid, curve - 2, y + 4, curve + 2, y, curve + 2, y + 8, 3, mid + 4, 3, -6);
  a.fill(edge[3], 0, -6, -1, mid, curve + 1, y + 1, curve + 1, y + 7, 2, mid + 3, 2, -7);
  a.line(frost, 1, -8, 1, mid + 1, curve + 1, y + 2);
  a.line(edge[4], -2, -12, -2, mid);
  a.shape(metal[0], metal[2], -8, -8, -6, -5, -1, -4, 6, -5, 8, -9, 4, -7, 0, -8, -4, -7);
  a.line(metal[4], -6, -7, 0, -6, 5, -7);
  stud(a, 0, -6, red);
  stud(a, 0, 8, metal);
  return a;
}

export function shield(u: Person, c: Ramp, crest: Ramp = red, tall = false, round = false) {
  const { m, left, leftZ } = u;
  const h = tall ? 21 : 14;
  const p = left.turn(0, 0, -10 - m.gait * 9 + m.guard(0, 8, 12, 12, 7, 0) + m.hit(-12, -18, -8, -1))
    .part('mail', m.rear ? leftZ - 3 : leftZ + 3.5, -0.16);
  if (round) {
    p.oval(c[0], 0, 0, 12, 14); p.oval(c[2], 0, 0, 11, 13); hoop(p, 0, 0, 11, 13, gold);
    p.fill(c[3], -7, -4, -2, -10, 4, -8, -2, 1, -6, 4);
  } else {
    p.shape(gold[0], gold[2], -11, 3, -12, -h + 6, 0, -h, 12, -h + 6, 10, 4, 5, h - 6, 0, h, -6, h - 6);
    p.shape(c[0], c[2], -9, 3, -10, -h + 7, 0, -h + 3, 10, -h + 7, 8, 4, 0, h - 3);
    p.fill(c[1], 0, -h + 4, 9, -h + 8, 7, 4, 0, h - 5);
    p.fill(c[3], -9, -h + 8, -1, -h + 5, -1, -1, -6, 6);
    p.line(gold[4], -10, -h + 6, 0, -h + 1, 8, -h + 5);
    p.line(gold[4], -10, 1, -6, h - 7, -2, h - 2);
    p.line(c[4], -8, 1, -8, -h + 9, -3, -h + 6);
  }
  if (m.rear) {
    // 背面只有皮带和铆钉，护手位于带下。
    const straps = p.attach('wood', 0, 0, 0.8);
    for (const d of [-1, 1]) {
      tube(straps, bark, d * 5, -h * 0.46, d * 4, h * 0.43, 2);
      stud(straps, d * 5, -h * 0.46, gold);
      stud(straps, d * 4, h * 0.43, gold);
    }
    tube(straps, steel, -5, 0, 5, 0, 1.8);
    return;
  }
  const boss = p.attach('headdress', 0, 0, 1.7);
  boss.shape(gold[0], gold[3], -8, -2, -2, -4, 0, -h + 5, 2, -4, 8, -1, 2, 1, 0, h - 6, -2, 1);
  gem(boss, 0, -1, crest);
  if (m.guarding) spark(boss, -7, -h + 7, frost, m.guard(0, 1, 3, 3, 1, 0));
}

export function folio(p: Loom, z: number, cover: Ramp, pages: Ramp = pearl) {
  const m = p.motion;
  const book = p.offset(-2, -4).turn(0, 0, m.breath * 5 - m.gait * 10 - m.swing * 9).part('wood', z, 0.1);
  for (const d of [-1, 1]) {
    const page = nib(book.attach('ribbon', 0, 0, 1.6, d * 0.1), 0, 0, d < 0);
    page.b(cover[0], cover[2], -1, -6, 11, -10, 13, 0, 1, 5, -1, 4);
    page.b(pages[0], pages[3], 0, -6, 5, -9, 10, -9, 11, -2, 5, 0, 0, 3);
    page.l(pages[4], 1, -6, 5, -8, 9, -8);
    page.l(cover[1], 2, -4, 5, -6, 8, -6);
    page.l(cover[1], 3, -2, 7, -4);
    page.d(gold[4], 11, 0, 12, -1);
  }
  book.line(gold[0], 0, -5, 0, 5);
  book.line(red[3], 2, 3, 4, 9, 6, 6);
}

export function fan(p: Loom, z: number, c: Ramp, ribs: Ramp = gold) {
  const m = p.motion, spread = 0.9 + 0.25 * m.swing - 0.13 * m.gait;
  const a = p.turn(0, 0, -15 + 16 * m.gait + 42 * m.swing).part('ribbon', z, -0.085, -0.05, [0, 0]);
  for (let i = -4; i < 4; i++) {
    const s = i * 16 * rad * spread, t = (i + 1) * 16 * rad * spread;
    const x = Math.sin(s), y = -Math.cos(s), u = Math.sin(t), v = -Math.cos(t);
    a.shape(c[0], c[Math.abs(i) % 2 ? 2 : 3], x * 18, y * 18, u * 18, v * 18, u * 7, v * 7, x * 7, y * 7);
    a.line(ribs[2], 0, 0, x * 16, y * 16);
    a.line(ribs[4], x * 17, y * 17, u * 17, v * 17);
    a.dot(c[4], x * 13, y * 13);
  }
  a.line(ribs[1], 0, 0, Math.sin(64 * rad * spread) * 17, -Math.cos(64 * rad * spread) * 17);
  stud(a, 0, 0, ribs);
}

export function ears(head: Loom, fur: Ramp, style: 'rabbit' | 'cat' | 'round' | 'fox', inside: Ramp = red) {
  const m = head.motion;
  for (const d of [-1, 1]) {
    const x = d * (m.view === 2 ? 6 : 10);
    const turn = d * (4 * m.breath + 11 * m.gait + m.hit(10, 30, 20, 5)) - 14 * m.travel;
    const p = head.turn(x, -10, turn).part('mane', m.rear ? 8 : d > 0 ? 2 : 7.8, 0, 0.08);
    const a = nib(p, x, -10, d < 0);
    if (style === 'round') {
      a.o(fur[0], 1, 0, 6); a.o(fur[2], 1, -1, 5);
      a.l(fur[4], -3, -3, 0, -5, 3, -4);
      if (!m.rear) a.o(inside[2], 1, 0, 3);
    } else if (style === 'rabbit') {
      const curve = (d > 0 ? 5 : 1) + m.wind;
      a.b(fur[0], fur[3], -3, 3, -5, -6, -3, -15, curve, -21, curve + 3, -18, 5, -10, 3, -1, 2, 3);
      a.l(fur[4], -3, -5, -2, -13, curve, -19);
      if (!m.rear) a.f(inside[3], -1, 1, -2, -9, curve, -18, 3, -8, 2, -3);
      a.l(fur[1], -3, 1, 1, 3, 4, -1);
    } else {
      const y = style === 'fox' ? -14 : -10;
      a.b(fur[0], fur[2], -6, -1, 4, y, 7, -7, 5, 4, 1, 7);
      a.l(fur[4], -4, -2, 3, y + 2, 5, y + 6);
      if (!m.rear) a.f(inside[3], -1, -2, 3, y + 5, 4, 0, 2, -1, 2, 3);
      a.l(fur[1], 3, 4, 5, 0, 4, 4);
    }
  }
}

export function horns(head: Loom, c: Ramp = wheat, count: 1 | 2 = 2, long = false) {
  const m = head.motion;
  for (const d of (count === 1 ? [0] : [-1, 1])) {
    const x = d ? d * (m.view === 2 ? 7 : 10) : (m.axial ? 0 : 3);
    const p = head.part('headdress', m.rear ? 4 : 10, d ? 0.06 * d : 0, -0.08, [x, -9]);
    const a = nib(p, x, -9, d < 0);
    const width = d ? 9 : 4, top = long ? -19 : -13;
    a.b(c[0], c[2], -4, 1, 0, -6, width, top, width - 2, -6, 4, 1, 0, 3);
    a.f(c[3], -2, 0, 1, -6, width - 1, top + 3, 3, -3, 2, 1);
    a.l(c[4], -1, -1, 3, -7, width - 1, top + 2);
    a.l(gold[1], -3, 0, 0, 2, 4, 0); a.l(gold[4], -2, -1, 0, 0, 3, -1);
  }
}

// 双角从鬓侧上弯。转到正侧时只留近角，斜后方从头发内侧起笔。
export function crescentHorns(head: Loom, c: Ramp, style: 'oni' | 'crystal' | 'abyss') {
  const m = head.motion;
  for (const d of [-1, 1]) {
    if (m.view === 2 && d > 0) continue;
    const x = m.view === 2 ? 1 : (m.axial ? 0 : 1) + d * (style === 'oni' ? 8 : 10);
    const y = m.rear ? -12 : -10;
    const p = head.part('headdress', m.rear ? 7 : d > 0 && !m.axial ? 9 : 11, d * 0.04, -0.09, [x, y]);
    const a = nib(p, x, y, d < 0);
    if (style === 'oni') {
      a.b(c[0], c[1], -3, 1, -2, -4, 3, -11, 5, -18, 7, -13, 6, -8, 3, -2, 3, 2);
      a.f(c[2], -2, 0, 0, -4, 4, -10, 5, -15, 5, -10, 1, -2);
      a.l(c[3], -1, -3, 3, -9, 5, -15);
      a.l(c[4], 1, -5, 4, -11);
      a.l(gold[1], -4, 0, 0, 1, 3, 2);
      a.l(gold[4], -3, -1, 1, 0, 3, 1);
      continue;
    }
    a.b(c[0], c[1], -3, 2, -4, -2, 2, -6, 5, -12, 3, -19, 8, -14, 9, -9, 8, -4, 4, 0, 1, 3);
    a.f(c[2], -2, -1, 3, -5, 6, -11, 7, -7, 5, -3, 1, 1);
    a.f(c[3], -1, -3, 3, -6, 5, -11, 6, -8, 4, -5, -1, 0);
    if (style === 'crystal') {
      a.f(c[3], 3, -19, 7, -13, 5, -9);
      a.l(c[4], -2, 1, 2, -3, 6, -10, 4, -16);
      a.l(c[4], -2, -3, 4, 0);
      a.l(c[4], 3, -7, 8, -5);
      a.l(frost, 8, -6, 8, -12, 5, -16);
      a.l(c[2], -4, -1, -1, 3, 3, 1);
    } else {
      a.f(gold[2], 3, -19, 8, -14, 8, -11, 6, -10);
      a.l(gold[4], 3, -19, 7, -14, 7, -12);
      a.l(gold[2], 1, -5, 4, -5, 7, -2);
      a.l(gold[4], 1, -6, 5, -5, 7, -3);
      a.l(gold[2], -4, -2, -2, 4, 0, 5, 4, 2);
      a.l(gold[4], -3, -1, -1, 3);
      a.d(c[4], 4, -7, 1, -2);
    }
  }
}

export function bow(u: Person, c: Ramp, metal: Ramp, ice: Ramp) {
  const { m, right, rightZ, lx, ly, rx, ry } = u;
  const angle = -6 + 10 * m.gait + m.melee(0, 25, 65, 104, 123, 68, 28, 5);
  const bow = right.turn(0, 0, angle).part('wood', rightZ);
  const held = !(m.striking && m.frame > 1 && m.frame < 6) && !m.close && !m.hurt && !m.guarding && !m.casting;
  const cs = Math.cos(angle * rad), sn = Math.sin(angle * rad);
  const nock = held ? (lx - rx) * cs + (ly - ry) * sn : m.attack(0, 0, -2, -5, -3, -10, -13, -16) || -6;
  const notch = held ? (ly - ry) * cs - (lx - rx) * sn : 0;
  bow.shape(c[0], c[2], -7, -31, 0, -29, 6, -20, 5, -10, 2, -4, 2, 5, 6, 15, 5, 24, -5, 32, -3, 26, 2, 22, 2, 15, -2, 4, -2, -6, 2, -18, -2, -26);
  bow.line(c[4], -4, -29, 1, -26, 4, -19, 3, -10, 0, -5);
  bow.line(metal[3], 0, 4, 4, 15, 4, 22, -3, 29);
  for (const y of [-20, 19]) stud(bow, 4, y, metal);
  bow.release(5, 0);
  const string = bow.attach('ribbon', 0, 0, -0.55);
  string.line(pearl[4], -5, -29, nock, notch, -3, 29);
  if (held) {
    const arrow = bow.attach('blade', nock, notch, 0.6, 0.08).turn(0, 0, Math.atan2(-notch, -nock) / rad);
    const end = -Math.hypot(nock, notch);
    arrow.line(metal[0], end - 5, 1, 18, 1);
    arrow.line(metal[4], end, 0, 18, 0);
    shard(arrow, ice, 16, 0, 9, 0, 3);
    arrow.fill(c[3], end, 0, end - 6, -4, end - 4, 0, end - 6, 3);
  }
  if (m.striking && m.frame === 2) {
    bow.line(light(ice[4]), 4, -1, 35, 0);
    spark(bow, 29, 0, ice[4], 3);
  }
}
