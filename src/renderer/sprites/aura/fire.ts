import type { AuraBrush, Emitter } from './brush';
import { bolts, glow, goldFire, redFire, motes } from './marks';

const turn = Math.PI * 2;
const fract = (v: number) => v - Math.floor(v);

// 从外侧主羽到相邻飞羽。左右翼错开短闪，间歇只留微小的蓄电光点。
export const featherCharge: Emitter = (b, t, feather) => {
  const d = Math.sign(feather), lower = Math.abs(feather) === 2;
  if (b.compact && lower) return;
  const clock = t * (lower ? 0.61 : 0.78) + (d > 0 ? 0.52 : 0.09) + (lower ? 0.31 : 0);
  const cycle = Math.floor(clock), f = fract(clock);
  const pulse = Math.max(0, 1 - Math.abs(f - 0.12) * 12);
  const echo = Math.max(0, 1 - Math.abs(f - 0.26) * 20) * 0.64;
  const flash = Math.max(pulse, echo, b.power * 0.74);
  const spark = (0.5 + 0.5 * Math.sin(turn * clock)) ** 3;
  b.glow(glow.ice, 0, 0, 2, 7 + 3 * flash, 0.19 + 0.55 * flash + 0.18 * spark);
  b.mark(motes.bolt, 0, 0, 2, 4 + 4 * flash, 5 + 5 * flash, 0.24 + 0.5 * spark + flash);
  if (flash < 0.03) return;
  const length = lower ? 21 : 26;
  const angle = b.angle + d * (lower ? 0.51 : 0.075);
  const x = 4 * d, y = length / 2;
  const arc = bolts[(cycle + (echo > pulse ? 1 : 0) + (d > 0 ? 1 : 0)) % bolts.length];
  b.mark(arc, Math.cos(angle) * x - Math.sin(angle) * y, Math.sin(angle) * x + Math.cos(angle) * y,
    2.8, 21 * d, length + 3, 0.94 * Math.sqrt(flash), angle);
};

// 轻的火星上升后散去，熔渣有重量，先蹦出再落回肩甲。所有轨迹只依赖时间与挂点。
function ember(b: AuraBrush, t: number, seed: number, d: number, h: number, drift: number, hot: boolean) {
  const age = fract(t + seed * 0.618);
  const flicker = Math.sin(Math.PI * age);
  const x = d * (drift * age + Math.sin(age * 5 + seed * 3) * 2) - (b.moving ? age * 5 : 0);
  const y = -age * h - 2;
  const width = (1.65 + 1.45 * (1 - age)) * (b.compact ? 1.16 : 1);
  b.mark(hot ? motes.fire : motes.coal, x, y, -2, width, width * 1.52, flicker * 0.94, d * 0.23);
}

// 羽缘的薄焰从羽片背面升起，只有焰根和焰尖的一小段叠到羽面上。
export const phoenixFeather: Emitter = (b, t, feather) => {
  const index = Math.abs(feather), d = Math.sign(feather);
  if (b.compact && index % 2 === 0) return;
  const wave = t * (1.18 + 0.031 * index) + feather * 0.213;
  const h = 9 + 2 * Math.sin(wave * turn) + 3 * b.power + (index === 1 ? 3 : 0);
  const drift = b.moving ? -0.4 : d * 0.28;
  const x = Math.sin(drift) * h * 0.38, y = -Math.cos(drift) * h * 0.38;
  const width = (b.compact ? 12 : 10) * d;
  b.glow(glow.fire, d * 1.4, -1, -2, 10, 0.48);
  b.mark(goldFire[Math.floor(fract(wave) * 8)], x + d * 1.6, y, -1, width, h, 0.91, drift);
  b.mark(goldFire[Math.floor(fract(wave + 0.21) * 8)], x, y + 2, 2, width * 0.69, h * 0.77, 0.57, drift);
  if (!b.compact && (index === 1 || index === 4)) ember(b, t * 1.15, feather, d, 21, 6, true);
};

export const phoenixTail: Emitter = (b, t, j) => {
  if (b.compact && j !== 0) return;
  const f = t * 1.64 + j * 0.37;
  const lean = b.angle + Math.PI - 0.24 * Math.sin(t * 4 + j);
  const h = (j ? 12 : 16) + 2 * Math.sin(f * turn);
  b.glow(glow.sun, 0, 0, 2, 9, 0.52);
  b.mark(goldFire[Math.floor(fract(f) * 8)], Math.sin(lean) * h * 0.3, -Math.cos(lean) * h * 0.3,
    2.2, 10, h, 0.86, lean);
};

export const phoenixMantle: Emitter = (b, t) => {
  // 火衣沿胸腹向外掠，中央留出胸前的金色覆羽。
  b.glow(glow.sun, 0, 0, 4, 21, 0.31 + Math.sin(t * 3.8) * 0.09);
  for (const d of [-1, 1]) {
    const f = fract(t * 1.32 + 0.24 * d);
    b.mark(goldFire[Math.floor(f * 8)], 13 * d, -4, 4, 10 * d, 18, 0.58, 0.43 * d);
    if (!b.compact) ember(b, t * 1.23, d * 7, d, 24, 24, true);
  }
};

// 魔龙呼吸时积聚热光，然后从鼻端呼出细小的火屑。吐息本身仍由攻击演出绘制。
export const dragonBreath: Emitter = (b, t, d) => {
  const age = fract(t * 0.53 + 0.24);
  const exhale = Math.max(0, Math.sin(age * turn));
  b.glow(glow.fire, 0, 0, 2.9, 9 + 4 * exhale, 0.29 + 0.46 * exhale);
  if (age > 0.65 || b.power > 0.35) return;
  for (let i = 0; i < (b.compact ? 1 : 3); i++) {
    const a = age * 2.25 - 0.15 * i;
    if (a < 0 || a >= 1) continue;
    const x = (13 + 3 * i) * d * a;
    const y = a * (6 - 14 * a) + i - 1;
    const strength = Math.sin(Math.PI * a);
    if (!i) b.glow(glow.fire, x, y, 3, 5, strength * 0.5);
    b.mark(motes.scale, x, y, 3.2, 3 * d, i === 0 ? 8 : 5, strength, d * (0.94 - 1.3 * a));
  }
};

export const dragonWing: Emitter = (b, t, d) => {
  const pulse = 0.5 + Math.sin(t * 3.3 + d) * 0.5;
  b.glow(glow.ruby, 0, 0, 3, 11, 0.29 + 0.35 * pulse);
  ember(b, t * 0.89, d + 3, d, 16, 7, false);
  if (!b.compact) ember(b, t * 1.15, 6 + d, d, 13, 1, true);
};

export const dragonTail: Emitter = (b, t) => {
  const h = 17 + 3 * Math.cos(t * 8) + 5 * b.power;
  const tilt = (b.moving ? -0.63 : -0.25) + 0.2 * Math.sin(t * 5);
  b.glow(glow.ruby, 0, -1, 3, 15, 0.55);
  b.mark(redFire[Math.floor(fract(t * 1.63) * 8)], Math.sin(tilt) * 6, -h * 0.29, 3, -15, h, 0.96, tilt);
  b.mark(goldFire[Math.floor(fract(t * 1.42) * 8)], -1, -2, 3.1, 8, 11, 0.89, tilt);
  if (!b.compact) ember(b, t * 1.32, 1, -1, 23, 13, false);
};

export const lavaVent: Emitter = (b, t, d) => {
  const f = fract(t * 0.57 + 0.31 * d);
  const heat = Math.max(0, Math.sin(turn * f));
  b.glow(glow.fire, d, 2, 2, 13, 0.28 + 0.51 * heat + 0.14 * b.power);
  const smoke = fract(f * 2 + 0.1);
  if (!b.compact) b.glow(glow.ash, d * (2 + smoke * 8), -smoke * 23, -3,
    5 + 9 * smoke, Math.sin(smoke * Math.PI) * 0.39);
  for (let i = 0; i < (b.compact ? 1 : 3); i++) {
    const age = (f - i * 0.078) * 1.83;
    if (age <= 0 || age >= 1) continue;
    const x = age * (11 + i * 2.5) * d;
    const y = age * (age * 65 - 59 + 7 * i);
    const a = Math.sin(Math.PI * age);
    if (i === 0) b.glow(glow.fire, x, y, 2, 7, a * 0.66);
    b.mark(i === 0 ? motes.cinder : motes.fire, x, y, 3, i ? 2.8 : 5, i ? 4 : 5, a, age * d * 4);
  }
};

export const lavaCrack: Emitter = (b, t, d) => {
  const heat = 0.46 + 0.23 * Math.sin(t * 3.58 + d) + 0.26 * b.power;
  b.glow(glow.fire, 0, 0, 3, 13, heat);
  if (d && !b.compact) ember(b, t * 0.92, d, d, 17, 13, false);
};

// 两座烟囱交替排汽。汽团沿管口升起，在空中散开，行走和出拳时向后拖长。
export const steamVent: Emitter = (b, t, d) => {
  const pressure = b.moving ? 0.68 : b.power;
  const clock = t * 0.84 + d * 0.21;
  for (let i = 0; i < (b.compact ? 1 : 3); i++) {
    const f = fract(clock - i * 0.17);
    const x = d * f * (3 + 4 * f) + 1.6 * Math.sin(6 * f + d) - f * pressure * 11;
    const y = -1.5 - f * (17 + pressure * 6);
    const width = 4 + 10 * f;
    b.mark(motes.steam, x, y, -0.5, width * d, 4 + 6 * f, Math.sin(f * Math.PI) * (0.52 + 0.23 * pressure), -d * f * 0.48);
  }
};

// 炉火、掌焰和鼠尾只带少量飘星，不与留在地面的余烬混淆。
export const fireSeed: Emitter = (b, t, d) => {
  const wave = t * 1.62 + d * 0.3;
  b.glow(glow.fire, 0, 0, 2, 10, 0.48 + 0.14 * Math.sin(wave * turn));
  ember(b, t * 1.21, d, d, 18, 7, true);
  if (!b.compact) {
    b.mark(goldFire[Math.floor(fract(wave) * 8)], 0, -2, 2.5, 7 * d, 11, 0.7, d * 0.1);
    ember(b, t * 1.46, 4 - d, d, 14, 2, false);
  }
};
