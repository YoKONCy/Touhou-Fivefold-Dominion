import type { Emitter } from './brush';
import { blueFire, glow, goldFire, greenFire, motes, runes } from './marks';

const turn = Math.PI * 2;
const fract = (v: number) => v - Math.floor(v);

// 两道隙间从不同方向吸入红紫色碎片。收缩的最后几格沿眼睑折入，露出竖瞳。
export const rift: Emitter = (b, t, d) => {
  const beat = (1 + Math.sin(t * 2.9 + 1.3 * d)) / 2;
  const count = b.compact ? 2 : 4;
  b.glow(glow.ruby, 0, 0, 1, 10 + 3 * beat, 0.27 + beat * 0.24);
  b.glow(glow.spell, d * 7, -d * 3, -1, 18, 0.39);
  for (let i = 0; i < count; i++) {
    const a = fract(t * 0.76 + i / count + d * 0.2);
    const pull = 1 - a ** 2;
    const bend = (i % 2 ? -1 : 1) * (0.6 + Math.sin(a * 4) * 0.54);
    const x = d * (3 + pull * (13 + 6 * Math.cos(bend)));
    const y = pull * (Math.sin(bend) * 18 - x * 0.32);
    const alpha = Math.sin(a * Math.PI) ** 0.62;
    b.mark(i % 2 ? motes.gem : motes.scarlet, x, y, -0.5, 4.8 - 2 * a, 7 - a * 3, alpha,
      -0.4 + d * a * 1.7);
    if (i === 0) b.glow(glow.ruby, x, y, -1, 7, alpha * 0.58);
  }
};

// 三颗梦珠在蹄边与鬃毛之间错层绕行。最亮的一颗是月牙，短尾变细后才隐入身后。
export const dreamOrbit: Emitter = (b, t, axial) => {
  const rx = axial ? 27 : 38;
  const count = b.compact ? 2 : 3;
  for (let j = 0; j < count; j++) {
    const phase = t * 1.46 + j * turn / count;
    for (let i = b.compact ? 1 : 3; i >= 0; i--) {
      const a = phase - 0.092 * i, z = Math.sin(a);
      const x = Math.cos(a) * rx;
      const y = 3 + z * 10 - 0.17 * x + Math.sin(a * 2 + t) * 2;
      const dz = z * 16 - 3;
      const size = (i === 0 ? 8.5 : 4 - i * 0.63) * (1 + z * 0.16);
      if (!i) b.glow(j ? glow.spell : glow.dream, x, y, dz, 12, 0.57);
      const art = i ? motes.gem : j === 0 ? motes.moon : j === 1 ? motes.dream : motes.pearl;
      b.mark(art, x, y, dz, size, size, (1 - 0.23 * i) * (0.91 + 0.09 * z), j === 0 ? -0.37 : 0);
    }
  }
};

export const dreamDust: Emitter = (b, t, d) => {
  const f = fract(t * 0.71 + d * 0.33);
  b.glow(glow.spell, 0, 0, 3, 9, 0.44);
  if (b.compact) return;
  const size = 2 + 3 * Math.sin(f * Math.PI);
  b.mark(motes.dream, d * f * 8 + Math.sin(f * 6) * 2 - (b.moving ? f * 10 : 0),
    -f * 14, 3, size, size * 1.2, Math.sin(f * Math.PI));
};

// 每块金环各有一枚符印。亮光从背环传至胸前的晶核，再传到拳背。
export const seal: Emitter = (b, t, i) => {
  const phase = t * 0.36 - i / 4;
  const a = (0.5 + 0.5 * Math.cos(phase * turn)) ** 3;
  const d = Math.min(1, a + 0.51 * b.power);
  const angle = b.angle + 2.27 + t * 0.52;
  const x = Math.sin(angle), y = -Math.cos(angle);
  b.glow(glow.spell, x * 31, y * 31, -1, 13, 0.25 + d * 0.61);
  const r = 38.5 + d * 2.5;
  b.mark(runes[i % 3], x * r, y * r, -0.5, 7, 8, 0.31 + d * 0.69, angle);
  if (!b.compact) b.mark(motes.dream, x * 32, y * 32, 1, 6, 8, d, angle);
};

export const crystalPulse: Emitter = (b, t, d) => {
  const a = (0.5 + Math.cos(turn * (t * 1.44 - (d ? 0.43 : 0.19))) * 0.5) ** 2;
  const z = d ? 2.3 : 9;
  b.glow(glow.spell, 0, 0, z, d ? 10 : 16, 0.37 + 0.42 * a + 0.16 * b.power);
  b.mark(motes.dream, 0, 0, z + 0.2, 7, 5 + a * 6, 0.78 * a + 0.15, b.angle);
  if (!d || b.compact) return;
  const age = fract(t * 0.84 + d * 0.23);
  b.mark(runes[d + 1], d * (16 + age * 2), 3 - age * 21, 2, 5, 6, Math.sin(age * Math.PI) * 0.78);
};

export const scripture: Emitter = (b, t) => {
  for (const d of [-1, 1]) {
    const a = fract(t * 0.49 + d * 0.23);
    const x = d * (21 + 13 * Math.sin(a * 3)), y = 9 - a * 51;
    const strength = Math.sin(a * Math.PI);
    b.glow(glow.spell, x, y, -3, 9, strength * 0.57);
    b.mark(runes[d + 1], x, y, 1.4, 6, 8, strength, d * a * 0.5);
  }
};

// 冰晶从翼缘缓慢飘落，晶面转到光源方向时才闪一次。
export const frostFall: Emitter = (b, t, d) => {
  b.glow(glow.ice, 0, 0, 1, 12, 0.33 + 0.08 * Math.sin(t * 3 + d));
  const count = b.compact ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const age = fract(t * 0.52 + d * 0.22 + i / count);
    const x = d * (i * 3 + 3 * Math.sin(age * 7) - 1), y = age * 48;
    const a = Math.sin(age * Math.PI), w = 1.6 + Math.abs(Math.cos(age * 7)) * 2.5;
    b.mark(motes.crystal, x, y, -1, w, 6, a, age * 3.14);
    b.mark(motes.bolt, x, y, 1, 8, 9, Math.max(0, 1 - Math.abs(age - 0.42) * 12));
  }
};

export const soulFire: Emitter = (b, t, d) => {
  const f = fract(t * 0.62 + d * 0.27);
  const x = d * (3 + 5 * f) + 2.5 * Math.sin(turn * f);
  const y = -3 - f * 19;
  const a = Math.sin(f * Math.PI);
  const ghost = Math.abs(d) === 1;
  const art = ghost ? blueFire : greenFire;
  const tint = ghost ? glow.ice : glow.ghost;
  b.glow(tint, 0, -1, 2, 13, 0.44 + 0.12 * Math.sin(t * 5 + d));
  b.glow(tint, x, y, 1.8, 8, a * 0.51);
  b.mark(art[Math.floor(fract(t * 1.14 + d * 0.28) * 8)], x, y, 2, 8, 11 - 4 * f, a * 0.87, 0.25 * Math.sin(f * turn));
};

export const solarOrbit: Emitter = (b, t) => {
  for (let j = 0; j < 3; j++) {
    const angle = t * 1.95 + j * turn / 3;
    const depth = Math.sin(angle);
    const x = Math.cos(angle) * 35, y = 7 + depth * 11, z = depth * 17 - 4;
    b.glow(glow.fire, x, y, z, 10, 0.58);
    b.mark(goldFire[Math.floor(fract(t * 1.7 + j / 3) * 8)], x, y, z, 10, 14, 1, depth * 0.58);
  }
};

export const airCurrent: Emitter = (b, t) => {
  for (let i = 0; i < 3; i++) {
    const a = i * turn / 3 + t * 2.2;
    const z = Math.sin(a), x = Math.cos(a) * 37;
    const y = 8 * z + 8 * Math.sin(i + t * 1.6) - x * 0.11;
    b.mark(motes.leaf, x, y, 16 * z - 4, 6, 6, 0.97, a * 1.4);
    if (!b.compact) {
      b.mark(motes.spirit, x + z * 5, y, 16 * z - 4, 2, 5, 0.81, 1.5);
      b.mark(motes.spirit, x + z * 9, y - 1, 16 * z - 4, 1.8, 3, 0.59, 1.5);
    }
  }
};

export const splash: Emitter = (b, t, d) => {
  for (let i = 0; i < (b.compact ? 1 : 3); i++) {
    const f = fract(t * (i ? 0.73 : 0.48) + 0.19 * d + i / 3);
    const x = d * (i ? 11 * f : 4 * Math.sin(f * 6));
    const y = i ? -f * (1 - f) * (i === 1 ? 61 : 36) : -f * 39;
    b.mark(i ? motes.water : motes.bubble, x, y, i === 1 ? 1 : -2,
      i ? 3.4 : 6, i ? 4.2 : 6, Math.sin(f * Math.PI), i ? d * (0.5 - f) : 0);
  }
};

export const stoneChips: Emitter = (b, t, d) => {
  for (let i = 0; i < (b.compact ? 1 : 2); i++) {
    const f = t * 2.1 + d * 1.7 + i * 2;
    const x = (15 + i * 3 + 1.5 * Math.sin(f)) * d, y = 6 - i * 14 + Math.sin(f) * 3;
    const size = 7 - i * 3;
    b.mark(motes.stone, x, y, 1, size, size * 0.83, 0.91, Math.sin(f * 0.6) * 0.5);
    b.glow(glow.ghost, x, y + 2, 2, 5, 0.42);
  }
};

export const blessing: Emitter = (b, t, d) => {
  const f = fract(t * 0.52 + d * 0.2);
  const x = 7 * d * Math.sin(Math.PI * f), y = -f * 16;
  const a = Math.sin(Math.PI * f) ** 2;
  b.glow(glow.ghost, 0, 0, 1, 11, 0.31 + a * 0.21);
  b.mark(motes.sun, x, y, 1, 7, 9, a);
};
