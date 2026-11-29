/**
 * 《Touhou-H4》生命与秩序派系扩充专属像素特效模块（10 款）
 *
 * 彻底消除生命系结界/护佑与秩序系天眼/分身的高频复用：
 * 1. `fxTouhouToriiSanctuary`（朱红鸟居御门阵 — 圣域结界/灵力护甲）
 * 2. `fxTouhouGoheiPurify`（博丽御币祓魔弧 — 净邪驱魔/群体驱魔）
 * 3. `fxTouhouMartyrTether`（殉道连命金锁丝 — 殉道替伤）
 * 4. `fxTouhouKarmaScales`（因果天平裁决剑 — 天罚反噬）
 * 5. `fxTouhouPeaceLullaby`（镇魂神乐音符涟 — 镇魂安宁曲/喜乐）
 * 6. `fxTouhouAngelicHaloDescent`（大天使六翼光轮降 — 守护天使/神圣干预）
 * 7. `fxTouhouFourSeasonsLotus`（四季结界莲台阵 — 自然守护/生生不息）
 * 8. `fxTouhouCelestialAegis`（天穹四柱圣盾壁 — 天界护甲/死亡守护）
 * 9. `fxTouhouLunarSightReticle`（月都天眼瞄准仪 — 精准/洞悉/群体精准）
 * 10. `fxTouhouMirageCloneSplit`（月影重光幻身裂 — 幻象分身/折射/群体折射）
 */

import { clamp, rand, smooth, TAU, WHITE, type PixelFxModule } from 'pixelfx';
import { drawPerspectiveRing, drawTinyStar, lifeEnvelope, resolveRamp } from './helpers';

/**
 * 1. 朱红鸟居御门阵（拔地而起的神圣像素鸟居 + 随风摇曳的四垂纸垂与金光门槛）
 */
export const fxTouhouToriiSanctuary: PixelFxModule = {
  meta: {
    name: 'Touhou Torii Sanctuary',
    desc: '发光朱红像素鸟居拔地而起，悬挂摇曳纸垂与结界光帘',
    size: [120, 128],
    origin: [60, 96],
    duration: 1.65,
    loop: false,
    fps: 30,
    options: {
      palette: ['#260916', '#7d1831', '#d93855', '#ff7a8a', '#ffe3a8', '#ffffff'],
      seed: 301,
    },
  },
  draw(p, t, o) {
    const D = 1.65;
    const env = lifeEnvelope(t, D, 0.14, 0.42);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const rise = smooth(0, 0.34, t);
    const h = 44 * rise;
    const halfW = 19;

    // 地面神圣结界椭圆环
    drawPerspectiveRing(p, 0, 2, 26 * rise, 9 * rise, 32, t * 1.6, C[3], C[4], env * 0.82, 4);

    // 鸟居左右主柱（双像素立体高光）
    for (const sx of [-1, 1]) {
      const px = sx * (halfW - 4);
      p.line(px, 2, px, 2 - h, C[2], env);
      p.line(px + sx, 2, px + sx, 2 - h, C[3], env * 0.9);
      p.glowLine(px, 2, px, 2 - h, 5, C[3], 0.25 * env);
    }

    // 顶笠木（微翘飞檐双横梁）与贯木
    if (rise > 0.35) {
      const beamA = smooth(0.35, 0.65, rise) * env;
      const topY = 2 - h;
      // 上檐微弯笠木
      for (let x = -halfW - 5; x <= halfW + 5; x++) {
        const lift = Math.pow(Math.abs(x) / (halfW + 5), 2) * 3.2;
        p.dot(x, topY - lift, C[2], beamA);
        p.dot(x, topY - lift - 1, C[4], beamA * 0.95);
        if (Math.abs(x) < halfW + 3) p.dot(x, topY - lift + 1, C[3], beamA * 0.85);
      }
      // 下贯木
      p.line(-halfW - 1, topY + 8, halfW + 1, topY + 8, C[3], beamA);
      p.line(-halfW, topY + 9, halfW, topY + 9, C[4], beamA * 0.85);
      // 中央匾额金印
      p.line(-2, topY + 1, 2, topY + 1, C[4], beamA);
      p.line(-2, topY + 2, 2, topY + 2, WHITE, beamA);
      p.line(-2, topY + 3, 2, topY + 3, C[4], beamA);
      p.glow(0, topY + 2, 10, C[4], 0.45 * beamA);

      // 四枚随清风轻晃的纯白「纸垂」zigzag 挂饰
      for (let i = 0; i < 4; i++) {
        const sx = -10 + i * 6.6;
        const sway = Math.sin(t * 5.2 + i * 1.1) * 1.6;
        const y0 = topY + 10;
        p.line(sx, y0, sx + sway * 0.5, y0 + 3, WHITE, beamA);
        p.line(sx + sway * 0.5, y0 + 3, sx - sway * 0.4, y0 + 6, C[4], beamA);
        p.dot(sx + sway * 0.3, y0 + 8, WHITE, beamA * 0.9);
      }

      // 门内柔和圣光珠帘
      for (let i = 0; i < 12; i++) {
        const lx = -12 + ((i * 2.3 + t * 5) % 24);
        const ly = 2 - ((t * 26 + i * 7) % Math.max(8, h - 10));
        p.dot(lx, ly, i % 3 === 0 ? WHITE : C[4], beamA * 0.65);
      }
    }
    p.glow(0, -18, 28, C[3], 0.34 * env);
  },
};

/**
 * 2. 博丽御币祓魔弧（左右挥洒净邪光弧 + 锯齿闪电纸垂光带 + 净化白羽星尘）
 */
export const fxTouhouGoheiPurify: PixelFxModule = {
  meta: {
    name: 'Touhou Gohei Purify',
    desc: '巫女御币左右双扫净邪圣弧，迸发锯齿纸垂净光与净化星尘',
    size: [120, 116],
    origin: [60, 74],
    duration: 1.4,
    loop: false,
    fps: 30,
    options: {
      palette: ['#1b1e2e', '#596a8c', '#9eb8db', '#d9ecff', '#f5faff', '#ffffff'],
      seed: 307,
    },
  },
  draw(p, t, o) {
    const D = 1.4;
    const env = lifeEnvelope(t, D, 0.08, 0.35);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 307);
    const cy = -18;

    // 两道交错挥扫的加粗净化光弧（先左后右，呈「祓」字清晰轨迹）
    for (let s = 0; s < 2; s++) {
      const u = clamp((t - s * 0.22) / 0.62);
      if (u <= 0 || u >= 1) continue;
      const aSweep = Math.sin(u * Math.PI) * env;
      const dir = s === 0 ? 1 : -1;
      const headAng = (-0.85 + u * 1.75) * dir - Math.PI * 0.5;
      const rx = 31;
      const ry = 21;
      let prevX = 0;
      let prevY = 0;
      for (let k = 0; k <= 16; k++) {
        const trail = k / 16;
        const a = headAng - trail * 1.25 * dir;
        const x = Math.cos(a) * rx;
        const y = cy + Math.sin(a) * ry + s * 7 - 4;
        const alpha = (1 - trail * 0.85) * aSweep;
        if (k > 0) {
          p.line(prevX, prevY, x, y, k < 5 ? WHITE : C[4], alpha);
          p.line(prevX, prevY + 1, x, y + 1, C[3], alpha * 0.9);
          p.glowLine(prevX, prevY, x, y, 5, C[3], 0.28 * alpha);
        }
        // 清晰大号「纸垂」锯齿净符垂饰
        if (k % 4 === 1) {
          const zig = (k % 8 === 1 ? 1 : -1) * 4;
          p.line(x, y, x + zig, y + 4, WHITE, alpha);
          p.line(x + zig, y + 4, x - zig * 0.5, y + 7, C[4], alpha * 0.9);
        }
        prevX = x;
        prevY = y;
      }
      const hx = Math.cos(headAng) * rx;
      const hy = cy + Math.sin(headAng) * ry + s * 7 - 4;
      drawTinyStar(p, hx, hy, 6.5, t * 7, C[4], WHITE, aSweep);
    }

    // 向上飘散的净化清辉星点
    for (let i = 0; i < 20; i++) {
      const ang = rand(S, i, 1) * TAU;
      const rad = 6 + rand(S, i, 2) * 20 + t * 10;
      const x = Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad * 0.55 - t * 22;
      const tw = 0.5 + 0.5 * Math.sin(t * 9 + i);
      p.dot(x, y, tw > 0.7 ? WHITE : C[4], env * tw * 0.85);
    }
    p.glow(0, cy, 26, C[4], 0.36 * env);
  },
};

/**
 * 3. 殉道连命金锁丝（双股赤金命线螺旋交织 + 心脉冲护盾波纹）
 */
export const fxTouhouMartyrTether: PixelFxModule = {
  meta: {
    name: 'Touhou Martyr Tether',
    desc: '赤金双股命丝交织缠绕目标并绽放护体心脉圣环',
    size: [110, 124],
    origin: [55, 88],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#260916', '#7d1831', '#d93855', '#ff7a8a', '#ffe3a8', '#ffffff'],
      seed: 311,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.12, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const rise = smooth(0, 0.32, t);
    const maxH = 54 * rise;

    // 两条逆向旋转交织的赤金双螺旋命线
    for (let strand = 0; strand < 2; strand++) {
      const ph0 = strand * Math.PI;
      let px = 0;
      let py = 0;
      for (let step = 0; step <= 24; step++) {
        const f = step / 24;
        const y = 2 - f * maxH;
        const r = (14 + 4 * Math.sin(f * Math.PI)) * (1 - 0.35 * f);
        const a = f * TAU * 1.8 - t * 4.8 + ph0;
        const x = Math.cos(a) * r;
        const zFront = Math.sin(a) >= 0;
        const col = strand === 0 ? (zFront ? C[4] : C[2]) : zFront ? WHITE : C[3];
        if (step > 0) {
          p.line(px, py, x, y, col, (zFront ? 0.95 : 0.55) * env);
        }
        px = x;
        py = y;
      }
    }

    // 胸口位置跳动的赤红护心菱星与双波纹
    const pulse = 0.75 + 0.25 * Math.sin(t * 10);
    const cy = -22;
    for (let ring = 0; ring < 2; ring++) {
      const u = (t * 1.15 + ring * 0.5) % 1;
      const rr = 6 + u * 22;
      const ra = (1 - u) * env * 0.9;
      drawPerspectiveRing(p, 0, cy, rr, rr * 0.55, 24, t * 2, C[3], WHITE, ra, 6);
    }
    drawTinyStar(p, 0, cy, 6 * pulse, t * 2.5, C[3], WHITE, env);
    p.glow(0, cy, 24 * pulse, C[3], 0.42 * env);
  },
};

/**
 * 4. 因果天平裁决剑（金色天平光盘展开 + 炽圣双刃裁决光剑自天垂落）
 */
export const fxTouhouKarmaScales: PixelFxModule = {
  meta: {
    name: 'Touhou Karma Scales',
    desc: '因果天平金盘左右平衡震荡，圣光裁决剑垂直贯下炽烈反噬波',
    size: [120, 140],
    origin: [60, 102],
    duration: 1.5,
    loop: false,
    fps: 30,
    options: {
      palette: ['#291a08', '#8a5c14', '#d9a42e', '#ffe066', '#fff5b8', '#ffffff'],
      seed: 317,
    },
  },
  draw(p, t, o) {
    const D = 1.5;
    const env = lifeEnvelope(t, D, 0.1, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const tilt = Math.sin(t * 6.5) * 3.5 * (1 - smooth(0.6, 1.3, t));

    // 天平横梁与左右托盘
    const barY = -42;
    p.line(-22, barY + tilt, 22, barY - tilt, C[4], env);
    p.line(-22, barY + tilt - 1, 22, barY - tilt - 1, WHITE, env * 0.85);
    for (const sx of [-1, 1]) {
      const bx = sx * 20;
      const by = barY - sx * tilt;
      const py = by + 13;
      p.line(bx, by, bx - 5, py, C[3], env * 0.85);
      p.line(bx, by, bx + 5, py, C[3], env * 0.85);
      p.line(bx - 6, py, bx + 6, py, C[4], env);
      p.line(bx - 4, py + 1, bx + 4, py + 1, WHITE, env * 0.9);
      p.glow(bx, py, 8, C[4], 0.32 * env);
    }

    // 垂直落下的裁决圣剑（宽刃 + 十字护手 + 落地波纹）
    const drop = smooth(0.06, 0.36, t);
    const tipY = -58 + drop * 60;
    const hiltY = tipY - 32;
    p.line(0, hiltY, 0, tipY, WHITE, env);
    p.line(-1, hiltY + 6, -1, tipY - 2, C[4], env * 0.9);
    p.line(1, hiltY + 6, 1, tipY - 2, C[3], env * 0.9);
    p.line(-8, hiltY + 6, 8, hiltY + 6, C[4], env);
    p.line(-6, hiltY + 5, 6, hiltY + 5, WHITE, env);
    p.glowLine(0, hiltY, 0, tipY, 8, C[3], 0.42 * env);

    const impactA = smooth(0.3, 0.45, t) * (1 - smooth(0.75, 1.45, t));
    if (impactA > 0.04) {
      const r = 8 + smooth(0.3, 0.95, t) * 24;
      drawPerspectiveRing(p, 0, 2, r, r * 0.34, 30, t * 2.5, C[3], WHITE, impactA, 5);
    }
  },
};

/**
 * 5. 镇魂神乐音符涟（柔和同心声浪 + 7 枚跃动上升的发光像素音符 ♪♫）
 */
export const fxTouhouPeaceLullaby: PixelFxModule = {
  meta: {
    name: 'Touhou Peace Lullaby',
    desc: '宁静神乐同心音浪荡开，发光像素音符轻盈旋升安抚战意',
    size: [120, 126],
    origin: [60, 88],
    duration: 1.65,
    loop: false,
    fps: 30,
    options: {
      palette: ['#1b1e2e', '#596a8c', '#9eb8db', '#d9ecff', '#f5faff', '#ffffff'],
      seed: 331,
    },
  },
  draw(p, t, o) {
    const D = 1.65;
    const env = lifeEnvelope(t, D, 0.14, 0.44);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);

    // 三层悠缓向外扩张的声波环
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.72 + k * 0.33) % 1;
      const rx = 8 + u * 28;
      const ry = 3 + u * 10;
      const a = Math.sin(u * Math.PI) * env * 0.85;
      drawPerspectiveRing(p, 0, -10, rx, ry, 28, t * 1.2 + k, C[3], WHITE, a, 4);
    }

    // 7 枚更大更清晰的五线谱像素音符（扩散排开不抱团，符头+符干+飘扬符尾一目了然！）
    for (let i = 0; i < 7; i++) {
      const phase = t * 0.82 - i * 0.08;
      if (phase <= 0 || phase >= 1.2) continue;
      const u = clamp(phase / 1.2);
      const a = Math.sin(u * Math.PI) * env;
      const ang = i * 1.05 + t * 1.4;
      const nx = Math.cos(ang) * (15 + u * 18);
      const ny = -2 - u * 52 + Math.sin(t * 4.2 + i) * 3;
      const col = i % 2 === 0 ? WHITE : C[4];
      // 清晰椭圆符头 3×2
      p.line(nx - 2, ny, nx + 1, ny, col, a);
      p.line(nx - 2, ny + 1, nx, ny + 1, C[3], a);
      // 符干向上 7px + 双节符尾
      p.line(nx + 1, ny, nx + 1, ny - 7, col, a);
      p.line(nx + 1, ny - 7, nx + 4, ny - 5, C[4], a);
      p.dot(nx + 4, ny - 4, C[3], a * 0.85);
      if (i % 2 === 0) {
        p.line(nx + 1, ny - 7, nx + 7, ny - 8, WHITE, a);
        p.line(nx + 7, ny - 8, nx + 7, ny - 1, col, a);
        p.line(nx + 5, ny - 1, nx + 7, ny - 1, C[4], a);
      }
      p.glow(nx + 2, ny - 3, 6, C[3], 0.24 * a);
    }
    p.glow(0, -18, 16, C[4], 0.22 * env);
  },
};

/**
 * 6. 大天使六翼光轮降（三对炽白神羽对称舒展 + 头顶旋转圣环 + 纷飞金羽）
 */
export const fxTouhouAngelicHaloDescent: PixelFxModule = {
  meta: {
    name: 'Touhou Angelic Halo Descent',
    desc: '三对发光六翼羽弧对称展开，头顶炽金圣环旋转护佑',
    size: [136, 134],
    origin: [68, 94],
    duration: 1.7,
    loop: false,
    fps: 30,
    options: {
      palette: ['#291a08', '#8a5c14', '#d9a42e', '#ffe066', '#fff5b8', '#ffffff'],
      seed: 337,
    },
  },
  draw(p, t, o) {
    const D = 1.7;
    const env = lifeEnvelope(t, D, 0.14, 0.42);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 337);
    const spread = smooth(0, 0.36, t);
    const flap = Math.sin(t * 5.2) * 0.14;

    // 悬于头顶的炽金天使圣环
    drawPerspectiveRing(p, 0, -44, 15 * spread, 4.5 * spread, 28, t * 3.0, C[4], WHITE, env, 4);
    p.glow(0, -44, 16, C[4], 0.42 * env);

    // 三对对称舒展的发光天使六翼（上、中、下三组羽弧）
    const tiers = [
      { y0: -26, len: 34, pitch: -0.58 + flap, col: WHITE },
      { y0: -20, len: 29, pitch: -0.18 + flap * 0.8, col: C[4] },
      { y0: -14, len: 22, pitch: 0.28 + flap * 0.6, col: C[3] },
    ];
    for (const sx of [-1, 1]) {
      for (const tier of tiers) {
        const L = tier.len * spread;
        for (let f = 0; f < 5; f++) {
          const frac = f / 4;
          const ang = tier.pitch + frac * 0.24;
          const fLen = L * (1 - frac * 0.22);
          const x0 = sx * 5;
          const y0 = tier.y0 + f * 1.4;
          const x1 = x0 + sx * Math.cos(ang) * fLen;
          const y1 = y0 + Math.sin(ang) * fLen;
          p.line(x0, y0, x1, y1, f === 0 ? WHITE : tier.col, (1 - frac * 0.2) * env);
          if (f === 0) p.glowLine(x0, y0, x1, y1, 5, C[4], 0.28 * env);
        }
      }
    }

    // 飘落的神圣光羽微粒
    for (let i = 0; i < 16; i++) {
      const x = (rand(S, i, 1) - 0.5) * 64 + Math.sin(t * 3 + i) * 5;
      const y = -46 + ((t * 28 + rand(S, i, 2) * 56) % 58);
      p.line(x - 1, y, x + 1, y + 1, i % 2 === 0 ? WHITE : C[4], env * 0.78);
    }
    p.glow(0, -22, 32, C[3], 0.34 * env);
  },
};

/**
 * 7. 四季结界莲台阵（8 瓣晶莹发光莲瓣绕足绽开向上合拢护体）
 */
export const fxTouhouFourSeasonsLotus: PixelFxModule = {
  meta: {
    name: 'Touhou Four Seasons Lotus',
    desc: '八瓣晶莹灵莲在足底徐徐盛开并向上合拢成四季护体花障',
    size: [120, 120],
    origin: [60, 88],
    duration: 1.6,
    loop: false,
    fps: 30,
    options: {
      palette: ['#0a241b', '#1b6647', '#3cb878', '#8ce89f', '#ebffbd', '#ffffff'],
      seed: 347,
    },
  },
  draw(p, t, o) {
    const D = 1.6;
    const env = lifeEnvelope(t, D, 0.14, 0.4);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const bloom = smooth(0, 0.42, t);
    const spin = t * 1.1;

    drawPerspectiveRing(p, 0, 2, 24 * bloom, 8.5 * bloom, 30, -spin, C[3], C[4], env * 0.75, 5);

    // 8 枚立体发光莲花瓣（底宽尖收，带发光脉络）
    for (let i = 0; i < 8; i++) {
      const a = spin + (i * TAU) / 8;
      const zFront = Math.sin(a) >= -0.15;
      const alpha = (zFront ? 0.96 : 0.55) * env;
      const bx = Math.cos(a) * 14 * bloom;
      const by = Math.sin(a) * 5 * bloom;
      const tx = Math.cos(a) * (24 * bloom);
      const ty = by - 22 * bloom - Math.sin(t * 3 + i) * 2;
      const lx = Math.cos(a - 0.24) * 19 * bloom;
      const ly = by - 10 * bloom;
      const rx = Math.cos(a + 0.24) * 19 * bloom;
      const ry = by - 10 * bloom;

      p.line(bx, by, lx, ly, C[3], alpha);
      p.line(bx, by, rx, ry, C[3], alpha);
      p.line(lx, ly, tx, ty, C[4], alpha);
      p.line(rx, ry, tx, ty, C[4], alpha);
      p.line(bx, by, tx, ty, WHITE, alpha * 0.85);
      p.dot(tx, ty, WHITE, alpha);
      if (zFront) p.glow(tx, ty, 6, C[3], 0.26 * alpha);
    }

    // 莲心升起的甘露光籽
    for (let i = 0; i < 10; i++) {
      const a = t * 2.8 + (i * TAU) / 10;
      const y = -((t * 34 + i * 6) % 44);
      p.dot(Math.cos(a) * 8, y, i % 2 === 0 ? WHITE : C[4], env * 0.85);
    }
    p.glow(0, -14, 24, C[3], 0.34 * env);
  },
};

/**
 * 8. 天穹四柱圣盾壁（四面发光六棱圣盾立牌公转并由十字光网相连）
 */
export const fxTouhouCelestialAegis: PixelFxModule = {
  meta: {
    name: 'Touhou Celestial Aegis',
    desc: '四面旋转天穹圣盾牌以十字光幕相连，构筑立体绝对防御壁',
    size: [120, 120],
    origin: [60, 82],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#291a08', '#8a5c14', '#d9a42e', '#ffe066', '#fff5b8', '#ffffff'],
      seed: 353,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.12, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const cy = -18;
    const R = 23 * smooth(0, 0.26, t);
    const rot = t * 2.1;

    const centers: Array<[number, number, boolean]> = [];
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * TAU) / 4;
      const x = Math.cos(a) * R;
      const y = cy + Math.sin(a) * 8;
      centers.push([x, y, Math.sin(a) >= 0]);
    }

    // 四盾间光幕连线
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = centers[i];
      const [x1, y1] = centers[(i + 1) % 4];
      p.line(x0, y0, x1, y1, C[3], env * 0.62);
    }

    // 绘制四面精巧发光像素圣盾牌
    for (const [cx, cyS, front] of centers) {
      const a = (front ? 1.0 : 0.56) * env;
      // 菱盾外框
      p.line(cx - 5, cyS - 7, cx + 5, cyS - 7, WHITE, a);
      p.line(cx - 5, cyS - 7, cx - 5, cyS + 1, C[4], a);
      p.line(cx + 5, cyS - 7, cx + 5, cyS + 1, C[4], a);
      p.line(cx - 5, cyS + 1, cx, cyS + 8, C[3], a);
      p.line(cx + 5, cyS + 1, cx, cyS + 8, C[3], a);
      // 盾面金色十字徽记
      p.line(cx, cyS - 5, cx, cyS + 5, WHITE, a);
      p.line(cx - 3, cyS - 2, cx + 3, cyS - 2, C[4], a);
      if (front) p.glow(cx, cyS, 9, C[4], 0.36 * a);
    }
    p.glow(0, cy, 24, C[3], 0.3 * env);
  },
};

/**
 * 9. 月都天眼瞄准仪（双层反向旋转刻度准星环 + 四向锁定三角标 + 中心高能星菱）
 */
export const fxTouhouLunarSightReticle: PixelFxModule = {
  meta: {
    name: 'Touhou Lunar Sight Reticle',
    desc: '月都天眼刻度准星双环反向校准锁定，迸发精确制导星菱辉光',
    size: [116, 116],
    origin: [58, 76],
    duration: 1.45,
    loop: false,
    fps: 30,
    options: {
      palette: ['#0f1a38', '#26468c', '#4d82e0', '#96c2ff', '#dff0ff', '#ffffff'],
      seed: 359,
    },
  },
  draw(p, t, o) {
    const D = 1.45;
    const env = lifeEnvelope(t, D, 0.1, 0.35);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const cy = -18;
    const lock = smooth(0, 0.38, t);
    const outerR = 30 - lock * 8;
    const innerR = 12 * lock;

    // 外圈刻度环与内圈校准环
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU + t * 1.8;
      const x = Math.cos(a) * outerR;
      const y = cy + Math.sin(a) * outerR;
      p.dot(x, y, i % 3 === 0 ? WHITE : C[3], env * 0.9);
      if (i % 9 === 0) {
        p.line(
          Math.cos(a) * (outerR + 4),
          cy + Math.sin(a) * (outerR + 4),
          Math.cos(a) * (outerR - 5),
          cy + Math.sin(a) * (outerR - 5),
          WHITE,
          env,
        );
      }
    }
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU - t * 3.2;
      p.dot(Math.cos(a) * innerR, cy + Math.sin(a) * innerR, C[4], env * 0.85);
    }

    // 十字激光准星线 + 锁定瞬间闪烁星芒
    const gap = 5 + (1 - lock) * 10;
    p.line(-outerR - 3, cy, -gap, cy, C[4], env);
    p.line(gap, cy, outerR + 3, cy, C[4], env);
    p.line(0, cy - outerR - 3, 0, cy - gap, C[4], env);
    p.line(0, cy + gap, 0, cy + outerR + 3, C[4], env);

    const flash = smooth(0.32, 0.45, t) * (1 - smooth(0.65, 1.1, t));
    drawTinyStar(p, 0, cy, 4 + flash * 6, t * 4, C[4], WHITE, env);
    p.glow(0, cy, 20 + flash * 12, C[3], (0.35 + flash * 0.35) * env);
  },
};

/**
 * 10. 月影重光幻身裂（三道彩虹折射残影菱柱左右裂开，伴随横向像素折光波纹）
 */
export const fxTouhouMirageCloneSplit: PixelFxModule = {
  meta: {
    name: 'Touhou Mirage Clone Split',
    desc: '三道折光月影菱柱左右分裂重影，浮现细腻棱镜扫光与星屑',
    size: [128, 120],
    origin: [64, 86],
    duration: 1.5,
    loop: false,
    fps: 30,
    options: {
      palette: ['#122138', '#3466a8', '#66c4eb', '#b8f0ff', '#fff0c2', '#ffffff'],
      seed: 367,
    },
  },
  draw(p, t, o) {
    const D = 1.5;
    const env = lifeEnvelope(t, D, 0.1, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const sep = Math.sin(smooth(0, 0.85, t) * Math.PI * 0.85) * 22;

    // 左、中、右三道半透明月影幻身菱框
    const offsets = [
      { dx: -sep, col: C[3], a: 0.72 },
      { dx: sep, col: C[4], a: 0.72 },
      { dx: 0, col: WHITE, a: 0.95 },
    ];
    for (const clone of offsets) {
      const a = clone.a * env;
      const cx = clone.dx;
      // 菱形幻身框 + 水平扫光切片
      p.line(cx, -44, cx + 10, -20, clone.col, a);
      p.line(cx + 10, -20, cx, 2, clone.col, a);
      p.line(cx, 2, cx - 10, -20, clone.col, a);
      p.line(cx - 10, -20, cx, -44, clone.col, a);
      for (let y = -38; y <= -2; y += 4) {
        const hw = (1 - Math.abs(y + 20) / 23) * 8;
        const jit = Math.sin(t * 16 + y * 0.5 + cx) * 2.2;
        p.line(cx - hw + jit, y, cx + hw + jit, y, y % 8 === 0 ? WHITE : C[3], a * 0.65);
      }
      p.glow(cx, -20, 14, clone.col, 0.28 * a);
    }
    drawPerspectiveRing(p, 0, 2, 16 + sep * 0.6, 6, 26, t * 2.4, C[3], WHITE, env * 0.75, 4);
  },
};
