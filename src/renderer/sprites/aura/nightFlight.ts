import type { Emitter } from './brush';
import { bloodBats, blueFire, glow, motes, violetFire } from './marks';

const turn = Math.PI * 2;

// 红光挂在双翼的腕骨上，振翅时与翼膜一起收放。亮边由绘谱直接描出。
export const wingLight: Emitter = (b, t, press) => {
  b.glow(glow.blood, 0, 0, -4, 26 + press * 5, 0.76 + press * 0.22);
  if (!b.compact) b.glow(glow.ruby, 0, 0, 4, 10, 0.3 + Math.sin(t * 12) * 0.09);
};

// 靠近正面或背面时，小蝠向两侧散开。侧飞时一高一低跟在主蝠后面。
export const bloodSwarm: Emitter = (b, t, axial) => {
  const pulse = Math.sin(t * 12);
  b.glow(glow.blood, 0, 0, -12, 42 + 3 * pulse, 0.96);
  b.glow(glow.ruby, 0, 3, 5, 17, 0.28 + 0.08 * pulse);
  for (let d = -1; d <= 1; d += 2) {
    const phase = t * turn * 2.3 + d * 1.9;
    const x = (axial ? d * 34 : -41 + 4 * d) + 5 * Math.cos(phase);
    const y = (axial ? 28 * axial : 24 * d) + 5 * Math.sin(phase);
    const frame = Math.floor((t * 5.6 + (d < 0 ? 0.5 : 0)) * bloodBats.length) % bloodBats.length;
    if (!b.compact) b.glow(glow.blood, x, y, -5, 11, 0.73);
    b.mark(bloodBats[frame], x, y, -3, 17, 13, 0.98, Math.cos(phase) * 0.22);
  }
};

// 灵核外的两团鬼火在倾斜轨道上相向错开。近侧掠过下缘，远侧绕到火冠后方。
export const soulOrbit: Emitter = (b, t) => {
  const pulse = Math.sin(t * 10);
  b.glow(glow.spell, -4, 0, -15, 46 + 3 * pulse, 0.85);
  b.glow(glow.ice, 1, 0, -14, 36 - 2 * pulse, 0.94);
  for (let d = -1; d <= 1; d += 2) {
    const a = t * turn * 2.25 + (d < 0 ? Math.PI : 0);
    const tint = d < 0 ? glow.spell : glow.ice;
    const fire = d < 0 ? violetFire : blueFire;
    const x = Math.cos(a) * 25, depth = Math.sin(a);
    const y = depth * 17 - x * 0.23, z = depth * 22;
    const i = Math.floor(t * 17 + d * 2 + 8) % fire.length;
    b.glow(tint, x, y, z, 13, 0.95);
    b.mark(fire[i], x, y - 3, z, 11 + depth, 15 + depth * 2, 1, -0.34 * depth);
    b.mark(d < 0 ? motes.dream : motes.bolt, x, y, z, 7, 8, 1);
    if (!b.compact) {
      for (let j = 1; j <= 3; j++) {
        const lag = a - j * 0.15;
        const u = Math.cos(lag) * 25, v = Math.sin(lag);
        b.mark(d < 0 ? motes.gem : motes.crystal, u, v * 17 - u * 0.23, v * 22,
          6 - j, 6 - j, 1 - j * 0.22, lag);
      }
    }
  }
};
