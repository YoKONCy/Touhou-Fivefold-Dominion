/**
 * 《Touhou-H4》秩序与死亡派系扩充专属像素特效模块（10 款）
 *
 * 彻底消除秩序系魔镜/汲魔/震慑与死亡系悲叹/解咒/献祭/召魂的高频复用：
 * 1. `fxTouhouPainMirrorHexwall`（痛觉反照六角镜壁 — 痛觉反射/秩序守护）
 * 2. `fxTouhouEnchantStripRibbons`（灵符剥离流光带 — 窃取增益/净化驱散）
 * 3. `fxTouhouCowardiceDreadEye`（怯战压迫红月瞳 — 怯战/狂暴起手）
 * 4. `fxTouhouVoidManaDrain`（虚空汲魔双漩漏斗 — 魔力枯竭/魔力吸取起手）
 * 5. `fxTouhouNetherButterflyFlock`（冥界幽蝶哀舞群 — 悲叹/群体悲叹）
 * 6. `fxTouhouInkSealNullify`（幽冥墨蚀断咒阵 — 抹消/群体抹消）
 * 7. `fxTouhouBloodAltarSigil`（猩红血祭五芒祭坛 — 血祭复生/战争血祭）
 * 8. `fxTouhouCrimsonBatSwarm`（红魔馆真红蝠群涡 — 招魂血族/血族之触）
 * 9. `fxTouhouYomiGateArch`（黄泉比良坂冥门开 — 死亡召唤/骷髅起手）
 * 10. `fxTouhouWitherPetalDecay`（枯荣凋零落叶尘 — 群体衰弱/疲劳起手）
 */

import { clamp, rand, smooth, TAU, WHITE, type PixelFxModule, type PixelFxPainter } from 'pixelfx';
import { drawPerspectiveRing, drawTinyStar, lifeEnvelope, resolveRamp } from './helpers';

/** 绘制精巧小六边形镜片轮廓 */
function drawHexPane(
  p: PixelFxPainter,
  cx: number,
  cy: number,
  r: number,
  col: number,
  hi: number,
  alpha: number,
): void {
  for (let i = 0; i < 6; i++) {
    const a0 = (i * TAU) / 6 + Math.PI / 6;
    const a1 = a0 + TAU / 6;
    p.line(
      cx + Math.cos(a0) * r,
      cy + Math.sin(a0) * r,
      cx + Math.cos(a1) * r,
      cy + Math.sin(a1) * r,
      i < 2 ? hi : col,
      alpha,
    );
  }
}

/**
 * 1. 痛觉反照六角镜壁（7 面蜂巢六角水晶镜面立起，反射三道锐利赤银反照光刃）
 */
export const fxTouhouPainMirrorHexwall: PixelFxModule = {
  meta: {
    name: 'Touhou Pain Mirror Hexwall',
    desc: '七面蜂巢水晶六角镜壁在身前展开，折射尖锐反照光刃',
    size: [120, 120],
    origin: [60, 82],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#260812', '#7a1228', '#d92647', '#ff6685', '#ffccd6', '#ffffff'],
      seed: 401,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.1, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const cy = -19;
    const open = smooth(0, 0.3, t);

    // 7 面蜂巢排列的六角水晶反射镜
    const cells: Array<[number, number]> = [
      [0, 0],
      [-11, -6],
      [11, -6],
      [-11, 6],
      [11, 6],
      [0, -12],
      [0, 12],
    ];
    for (let i = 0; i < cells.length; i++) {
      const [dx, dy] = cells[i];
      const cellOpen = clamp((open * 1.5 - i * 0.08));
      if (cellOpen <= 0.05) continue;
      const glint = 0.55 + 0.45 * Math.sin(t * 9 + i * 1.4);
      const r = 6.2 * cellOpen;
      drawHexPane(p, dx, cy + dy, r, C[3], glint > 0.78 ? WHITE : C[4], env * cellOpen);
      p.dot(dx, cy + dy, glint > 0.8 ? WHITE : C[4], env * cellOpen * 0.8);
    }

    // 镜面折射迸发出的三道尖锐反照星芒光线
    const beamEnv = smooth(0.28, 0.45, t) * (1 - smooth(0.85, 1.38, t));
    if (beamEnv > 0.04) {
      for (let k = -1; k <= 1; k++) {
        const ang = k * 0.52 + Math.sin(t * 4) * 0.12;
        const len = 28 * beamEnv;
        p.line(0, cy, Math.cos(ang) * len, cy + Math.sin(ang) * len, C[4], beamEnv * env);
        p.line(0, cy, -Math.cos(ang) * len, cy - Math.sin(ang) * len, C[3], beamEnv * env * 0.85);
        p.glowLine(0, cy, Math.cos(ang) * len, cy + Math.sin(ang) * len, 6, C[3], 0.35 * beamEnv * env);
      }
    }
    p.glow(0, cy, 24, C[3], 0.36 * env);
  },
};

/**
 * 2. 灵符剥离流光带（5 条缠绕目标的增益灵带被强行解开剥离，化为螺旋飞散的星碎）
 */
export const fxTouhouEnchantStripRibbons: PixelFxModule = {
  meta: {
    name: 'Touhou Enchant Strip Ribbons',
    desc: '缠绕周身的流光附魔丝带被强行剥离解卷并化作飞散星片',
    size: [120, 124],
    origin: [60, 86],
    duration: 1.5,
    loop: false,
    fps: 30,
    options: {
      palette: ['#122138', '#3466a8', '#66c4eb', '#b8f0ff', '#fff0c2', '#ffffff'],
      seed: 409,
    },
  },
  draw(p, t, o) {
    const D = 1.5;
    const env = lifeEnvelope(t, D, 0.1, 0.36);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const unwind = smooth(0.05, 1.15, t);

    // 5 条绕体解卷并向外甩飞的璀璨丝带
    for (let r = 0; r < 5; r++) {
      const yBase = -6 - r * 7;
      let px = 0;
      let py = 0;
      for (let s = 0; s <= 16; s++) {
        const f = s / 16;
        const a = r * 1.25 + t * 5.2 + f * 3.8;
        const rad = 11 + unwind * 20 * f + Math.sin(f * Math.PI) * 5;
        const x = Math.cos(a) * rad;
        const y = yBase + Math.sin(a) * 5 - unwind * 18 * f;
        const col = s > 12 ? WHITE : s % 2 === 0 ? C[4] : C[3];
        if (s > 0) p.line(px, py, x, y, col, (1 - f * 0.45) * env);
        px = x;
        py = y;
      }
      // 丝带尾端剥离的方块灵符碎片
      p.dot(px, py, WHITE, env);
      p.dot(px + 1, py - 1, C[4], env * 0.85);
      p.glow(px, py, 6, C[4], 0.3 * env);
    }
    p.glow(0, -20, 22, C[3], 0.32 * env);
  },
};

/**
 * 3. 怯战压迫红月瞳（悬于头顶骤然睁开的水平赤红威压巨瞳 + 三层向下压迫的锯齿震波）
 */
export const fxTouhouCowardiceDreadEye: PixelFxModule = {
  meta: {
    name: 'Touhou Cowardice Dread Eye',
    desc: '头顶骤睁威压魔瞳，降下三层锐利恐惧锯齿压迫波',
    size: [120, 128],
    origin: [60, 92],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#260812', '#7a1228', '#d92647', '#ff6685', '#ffccd6', '#ffffff'],
      seed: 419,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.1, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const eyeY = -42;
    const open = smooth(0.05, 0.32, t);
    const eyeW = 21;
    const eyeH = 8.5 * open;

    // 尖杏形水平威压魔瞳上下眼睑
    for (let x = -eyeW; x <= eyeW; x++) {
      const q = x / eyeW;
      const arc = (1 - q * q) * eyeH;
      p.dot(x, eyeY - arc, C[3], env);
      p.dot(x, eyeY + arc, C[3], env);
      if (Math.abs(q) < 0.72) {
        p.dot(x, eyeY - arc + 1, C[4], env * 0.8);
        p.dot(x, eyeY + arc - 1, C[4], env * 0.8);
      }
    }
    // 竖裂赤红虹膜与炽白瞳仁（微颤凝视）
    if (open > 0.25) {
      const irisR = Math.min(6, eyeH * 0.85);
      const stareX = Math.sin(t * 7) * 1.4;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        p.dot(stareX + Math.cos(a) * irisR, eyeY + Math.sin(a) * irisR, C[3], env);
      }
      p.line(stareX, eyeY - irisR + 1, stareX, eyeY + irisR - 1, WHITE, env);
      p.glow(stareX, eyeY, 15, C[2], 0.55 * env);
    }

    // 三道自瞳孔向下滚压而来的倒三角压迫锯齿波
    for (let k = 0; k < 3; k++) {
      const u = (t * 1.1 + k * 0.33) % 1;
      const y = eyeY + 8 + u * 44;
      const hw = 10 + u * 16;
      const a = Math.sin(u * Math.PI) * env * 0.9;
      p.line(-hw, y - 4, 0, y + 3, C[3], a);
      p.line(0, y + 3, hw, y - 4, C[3], a);
      p.line(-hw * 0.65, y - 3, 0, y + 2, C[4], a * 0.85);
      p.line(0, y + 2, hw * 0.65, y - 3, C[4], a * 0.85);
    }
  },
};

/**
 * 4. 虚空汲魔双漩漏斗（自下而上倒锥形收束抽离的深蓝虚空漩涡与上升失控蓝晶点）
 */
export const fxTouhouVoidManaDrain: PixelFxModule = {
  meta: {
    name: 'Touhou Void Mana Drain',
    desc: '倒锥形虚空汲魔漏斗将目标周身灵力星晶螺旋抽离至高空',
    size: [116, 134],
    origin: [58, 96],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#0f1a38', '#26468c', '#4d82e0', '#96c2ff', '#dff0ff', '#ffffff'],
      seed: 421,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.1, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 421);

    // 4 层随高度扩张的抽离漩涡椭圆环（下紧上阔呈汲取漏斗）
    for (let tier = 0; tier < 4; tier++) {
      const u = (t * 0.95 + tier * 0.25) % 1;
      const y = 2 - u * 58;
      const r = 8 + u * 18;
      const a = Math.sin(u * Math.PI) * env;
      drawPerspectiveRing(p, 0, y, r, r * 0.34, 24, t * 4.5 + tier, C[3], WHITE, a, 4);
    }

    // 22 颗被强劲吸力拉扯升空的晶蓝魔力微粒（带垂直尾迹）
    for (let i = 0; i < 22; i++) {
      const u = (t * 1.15 + rand(S, i, 1)) % 1;
      const ang = rand(S, i, 2) * TAU + u * 5.5;
      const rad = (6 + rand(S, i, 3) * 14) * (0.55 + u * 0.75);
      const x = Math.cos(ang) * rad;
      const y = 2 - u * 62;
      const a = Math.sin(u * Math.PI) * env;
      p.line(x, y + 4, x, y, C[3], a * 0.85);
      p.dot(x, y, i % 3 === 0 ? WHITE : C[4], a);
    }
    p.glow(0, -48, 20, C[3], 0.42 * env);
    p.glow(0, -12, 18, C[2], 0.32 * env);
  },
};

/**
 * 5. 冥界幽蝶哀舞群（14 只像素双翼冥界亡蝶沿优雅 8 字轨迹振翅环绕盘旋升空）
 */
export const fxTouhouNetherButterflyFlock: PixelFxModule = {
  meta: {
    name: 'Touhou Nether Butterfly Flock',
    desc: '成群发光像素冥蝶振翅盘旋，洒下幽寂磷粉与哀婉月华',
    size: [128, 130],
    origin: [64, 92],
    duration: 1.65,
    loop: false,
    fps: 30,
    options: {
      palette: ['#240e24', '#6e2861', '#c752a0', '#ff99cc', '#ffe0f0', '#ffffff'],
      seed: 431,
    },
  },
  draw(p, t, o) {
    const D = 1.65;
    const env = lifeEnvelope(t, D, 0.14, 0.42);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 431);

    drawPerspectiveRing(p, 0, 2, 22, 7.5, 28, -t * 1.4, C[2], C[4], env * 0.65, 5);

    // 14 只带双翅拍动动画的像素幽蝶
    for (let i = 0; i < 14; i++) {
      const u = clamp(t * 0.82 - rand(S, i, 1) * 0.25);
      if (u <= 0) continue;
      const a = Math.sin(u * Math.PI) * env;
      const orbit = rand(S, i, 2) * TAU + t * (2.2 + rand(S, i, 3) * 1.4);
      const rad = 10 + rand(S, i, 4) * 20;
      const bx = Math.cos(orbit) * rad + Math.sin(t * 4 + i) * 3;
      const by = 0 - u * 58 + Math.sin(orbit * 2) * 5;
      const flap = 1.4 + Math.abs(Math.sin(t * 14 + i * 1.7)) * 2.6;
      const colW = i % 3 === 0 ? WHITE : C[4];

      // 蝶身与左右扑闪双翼
      p.dot(bx, by, WHITE, a);
      p.line(bx - 1, by, bx - flap, by - 2, colW, a);
      p.line(bx - 1, by + 1, bx - flap * 0.8, by + 2, C[3], a * 0.85);
      p.line(bx + 1, by, bx + flap, by - 2, colW, a);
      p.line(bx + 1, by + 1, bx + flap * 0.8, by + 2, C[3], a * 0.85);
      if (i % 2 === 0) p.glow(bx, by, 6, C[3], 0.28 * a);
    }
    p.glow(0, -24, 24, C[3], 0.3 * env);
  },
};

/**
 * 6. 幽冥墨蚀断咒阵（向内塌缩崩碎的几何逆六芒星 + 苍白断咒 X 裂痕脉冲）
 */
export const fxTouhouInkSealNullify: PixelFxModule = {
  meta: {
    name: 'Touhou Ink Seal Nullify',
    desc: '逆旋幽冥几何符阵向内骤然碎裂，以苍白断咒裂痕抹除一切附魔',
    size: [116, 116],
    origin: [58, 76],
    duration: 1.4,
    loop: false,
    fps: 30,
    options: {
      palette: ['#150b2b', '#411f7a', '#7842c9', '#56d9d0', '#b8fff6', '#ffffff'],
      seed: 439,
    },
  },
  draw(p, t, o) {
    const D = 1.4;
    const env = lifeEnvelope(t, D, 0.08, 0.34);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const cy = -18;
    const collapse = smooth(0, 0.48, t);
    const shatter = smooth(0.42, 1.05, t);
    const R = 28 * (1 - collapse * 0.62) + shatter * 14;
    const rot = -t * 3.8;

    // 两个反向三角交错构成断咒六芒星
    for (let tri = 0; tri < 2; tri++) {
      const off = tri * Math.PI;
      const aTri = (1 - shatter * 0.7) * env;
      for (let i = 0; i < 3; i++) {
        const a0 = rot + off + (i * TAU) / 3;
        const a1 = a0 + TAU / 3;
        p.line(
          Math.cos(a0) * R,
          cy + Math.sin(a0) * R,
          Math.cos(a1) * R,
          cy + Math.sin(a1) * R,
          tri === 0 ? C[3] : C[4],
          aTri,
        );
      }
    }

    // 中心爆发的锐利断咒 X 十字裂痕与扩散抹除环
    const cutA = smooth(0.35, 0.52, t) * (1 - smooth(0.85, 1.35, t)) * env;
    if (cutA > 0.04) {
      const L = 18 * smooth(0.35, 0.6, t);
      p.line(-L, cy - L, L, cy + L, WHITE, cutA);
      p.line(L, cy - L, -L, cy + L, WHITE, cutA);
      p.glowLine(-L, cy - L, L, cy + L, 7, C[3], 0.45 * cutA);
      p.glowLine(L, cy - L, -L, cy + L, 7, C[3], 0.45 * cutA);
      drawPerspectiveRing(p, 0, cy, 10 + shatter * 24, 10 + shatter * 24, 28, rot, C[3], WHITE, cutA, 4);
    }
    p.glow(0, cy, 22, C[2], 0.36 * env);
  },
};

/**
 * 7. 猩红血祭五芒祭坛（地面炽亮赤金五芒星祭阵 + 升腾血珠点燃复生圣火）
 */
export const fxTouhouBloodAltarSigil: PixelFxModule = {
  meta: {
    name: 'Touhou Blood Altar Sigil',
    desc: '地面浮现炽亮血祭五芒星阵，红宝石血滴升腾化作炽烈祭焰',
    size: [128, 130],
    origin: [64, 96],
    duration: 1.65,
    loop: false,
    fps: 30,
    options: {
      palette: ['#24060c', '#6e0f20', '#c71c36', '#ff526b', '#ffc7cf', '#ffffff'],
      seed: 443,
    },
  },
  draw(p, t, o) {
    const D = 1.65;
    const env = lifeEnvelope(t, D, 0.12, 0.42);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 443);
    const R = 28 * smooth(0, 0.28, t);
    const rot = t * 1.4;

    drawPerspectiveRing(p, 0, 2, R, R * 0.38, 36, rot, C[2], C[4], env, 5);

    // 地面透视五芒星连线（0->2->4->1->3->0）
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * TAU) / 5 - Math.PI / 2;
      pts.push([Math.cos(a) * R * 0.92, 2 + Math.sin(a) * R * 0.35]);
    }
    const order = [0, 2, 4, 1, 3, 0];
    for (let k = 0; k < 5; k++) {
      const [x0, y0] = pts[order[k]];
      const [x1, y1] = pts[order[k + 1]];
      p.line(x0, y0, x1, y1, C[3], env * 0.95);
      p.glowLine(x0, y0, x1, y1, 4, C[2], 0.25 * env);
    }

    // 五角顶点燃起的献祭火柱 + 升腾血珠
    const flameH = 26 * smooth(0.18, 0.6, t);
    for (let i = 0; i < 5; i++) {
      const [px, py] = pts[i];
      const sway = Math.sin(t * 10 + i * 1.3) * 2.5;
      p.line(px, py, px + sway, py - flameH, C[3], env * 0.85);
      p.line(px, py, px + sway * 0.6, py - flameH * 0.65, WHITE, env * 0.9);
      p.glow(px, py - flameH * 0.5, 8, C[3], 0.32 * env);
    }
    for (let i = 0; i < 16; i++) {
      const a = rand(S, i, 1) * TAU + t * 2.5;
      const rr = rand(S, i, 2) * 18;
      const y = 2 - ((t * 42 + rand(S, i, 3) * 52) % 56);
      p.dot(Math.cos(a) * rr, y, i % 3 === 0 ? WHITE : C[4], env * 0.9);
    }
    p.glow(0, -14, 28, C[2], 0.42 * env);
  },
};

/**
 * 8. 红魔馆真红蝠群涡（12 只锐利双翼血红蝙蝠高速螺旋掠起，伴随绯红月晕）
 */
export const fxTouhouCrimsonBatSwarm: PixelFxModule = {
  meta: {
    name: 'Touhou Crimson Bat Swarm',
    desc: '十二只像素红魔血蝠高速螺旋振翅升腾，映出猩红满月残影',
    size: [130, 132],
    origin: [65, 94],
    duration: 1.6,
    loop: false,
    fps: 30,
    options: {
      palette: ['#2b0612', '#8c1230', '#e62250', '#ff6b8f', '#ffd9e3', '#ffffff'],
      seed: 449,
    },
  },
  draw(p, t, o) {
    const D = 1.6;
    const env = lifeEnvelope(t, D, 0.1, 0.4);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 449);

    // 背后朦胧绯红血月环（加粗轮缘）
    const moonR = 20 * smooth(0, 0.3, t);
    for (let i = 0; i < 28; i++) {
      const a0 = (i / 28) * TAU;
      const a1 = ((i + 1) / 28) * TAU;
      p.line(
        Math.cos(a0) * moonR,
        -28 + Math.sin(a0) * moonR,
        Math.cos(a1) * moonR,
        -28 + Math.sin(a1) * moonR,
        i % 3 === 0 ? C[4] : C[3],
        env * 0.82,
      );
    }
    p.glow(0, -28, 24, C[2], 0.42 * env);

    // 12 只加宽锐利双翼红魔血蝠螺旋冲天
    for (let i = 0; i < 12; i++) {
      const u = clamp(t * 0.9 - i * 0.04);
      if (u <= 0) continue;
      const a = Math.sin(u * Math.PI) * env;
      const ang = i * 0.85 + t * 5.2;
      const rad = 8 + u * 26 + rand(S, i, 1) * 6;
      const x = Math.cos(ang) * rad;
      const y = 0 - u * 54 + Math.sin(ang) * 7;
      const flap = Math.sin(t * 18 + i * 2.1) * 2.8;
      const col = i % 2 === 0 ? C[4] : C[3];

      // 清晰大双翼 M 轮廓 + 双层翼膜 + 亮核心
      p.line(x - 6, y + flap, x - 3, y - 3, col, a);
      p.line(x - 3, y - 3, x, y, C[3], a);
      p.line(x, y, x + 3, y - 3, C[3], a);
      p.line(x + 3, y - 3, x + 6, y + flap, col, a);
      p.line(x - 4, y + flap * 0.6 + 1, x, y + 1, C[2], a * 0.85);
      p.line(x + 4, y + flap * 0.6 + 1, x, y + 1, C[2], a * 0.85);
      p.dot(x, y, WHITE, a);
      if (i % 2 === 0) p.glow(x, y, 7, C[3], 0.34 * a);
    }
  },
};

/**
 * 9. 黄泉比良坂冥门开（两扇裂纹幽青冥石门扉缓缓洞开，涌出森冷碧蓝魂火流）
 */
export const fxTouhouYomiGateArch: PixelFxModule = {
  meta: {
    name: 'Touhou Yomi Gate Arch',
    desc: '裂纹黄泉石门在幽蓝鬼火中缓缓洞开，涌出亡灵引魂流光',
    size: [124, 130],
    origin: [62, 96],
    duration: 1.65,
    loop: false,
    fps: 30,
    options: {
      palette: ['#150b2b', '#411f7a', '#7842c9', '#56d9d0', '#b8fff6', '#ffffff'],
      seed: 457,
    },
  },
  draw(p, t, o) {
    const D = 1.65;
    const env = lifeEnvelope(t, D, 0.14, 0.42);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 457);
    const open = smooth(0.08, 0.55, t);
    const gap = 3 + open * 13;

    // 地面冥门阈值环
    drawPerspectiveRing(p, 0, 2, 24, 8, 30, t * 1.3, C[2], C[3], env * 0.8, 5);

    // 门缝中垂直上涌的丝滑幽蓝黄泉魂流（消除点阵网格感，呈纵向灵流！）
    for (let s = 0; s < 6; s++) {
      const lx = -gap + 2 + ((gap * 2 - 4) * s) / 5 + Math.sin(t * 4 + s) * 1.2;
      const colFlow = s % 2 === 0 ? C[3] : C[4];
      p.line(lx, 0, lx, -36, colFlow, 0.42 * open * env);
      p.glowLine(lx, 0, lx, -36, 4, C[3], 0.16 * open * env);
    }
    p.glow(0, -18, 22 * open + 8, C[3], 0.45 * env);

    // 左右缓缓向两侧推开的石柱门扉
    for (const sx of [-1, 1]) {
      const xIn = sx * gap;
      const xOut = sx * (gap + 7);
      p.line(xIn, 2, xIn, -38, C[4], env);
      p.line(xOut, 2, xOut, -36, C[2], env * 0.9);
      p.line(xIn, -38, xOut, -36, C[4], env);
      p.line(xIn, -22, xOut, -20, C[3], env * 0.75);
      p.line(xIn, -10, xOut, -12, C[3], env * 0.75);
    }
    // 门楣幽火骷髅冠弧
    p.line(-gap - 8, -39, gap + 8, -39, C[3], env);
    drawTinyStar(p, 0, -42, 4.5, t * 3, C[3], WHITE, env);

    // 14 簇从门缝涌出的碧蓝魂火球
    for (let i = 0; i < 14; i++) {
      const u = (t * 0.95 + rand(S, i, 1)) % 1;
      const x = (rand(S, i, 2) - 0.5) * gap * 1.8 + Math.sin(t * 5 + i) * 3;
      const y = -4 - u * 44;
      const a = Math.sin(u * Math.PI) * env * open;
      p.dot(x, y, WHITE, a);
      p.dot(x, y + 2, C[3], a * 0.8);
      if (i % 3 === 0) p.glow(x, y, 6, C[3], 0.32 * a);
    }
  },
};

/**
 * 10. 枯荣凋零落叶尘（垂落压顶的灰紫枯萎藤丝与缓缓飘坠的凋零枯叶灰烬）
 */
export const fxTouhouWitherPetalDecay: PixelFxModule = {
  meta: {
    name: 'Touhou Wither Petal Decay',
    desc: '枯萎灰紫凋零藤丝垂坠压顶，枯叶与衰败灰尘漫天飘落',
    size: [120, 126],
    origin: [60, 88],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#150b2b', '#411f7a', '#7842c9', '#56d9d0', '#b8fff6', '#ffffff'],
      seed: 463,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.12, 0.4);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 463);
    const droop = smooth(0, 0.45, t);

    // 顶部枯环 + 6 条下垂摇晃的凋零枯藤
    drawPerspectiveRing(p, 0, -40, 20, 6.5, 24, -t * 1.2, C[2], C[3], env * 0.8, 4);
    for (let v = 0; v < 6; v++) {
      const ang = (v / 6) * TAU + 0.3;
      const vx0 = Math.cos(ang) * 16;
      const vy0 = -40 + Math.sin(ang) * 5;
      const len = (24 + (v % 3) * 8) * droop;
      let px = vx0;
      let py = vy0;
      for (let s = 1; s <= 10; s++) {
        const f = s / 10;
        const nx = vx0 + Math.sin(f * 3.2 + t * 3 + v) * 3.5;
        const ny = vy0 + f * len;
        p.line(px, py, nx, ny, f > 0.7 ? C[3] : C[2], (1 - f * 0.3) * env);
        px = nx;
        py = ny;
      }
      p.dot(px, py, C[4], env * 0.85);
    }

    // 22 片向下缓缓凋坠的枯萎花叶与灰尘
    for (let i = 0; i < 22; i++) {
      const u = (t * 0.75 + rand(S, i, 1)) % 1;
      const x = (rand(S, i, 2) - 0.5) * 44 + Math.sin(t * 3.5 + i * 1.4) * 5;
      const y = -44 + u * 52;
      const a = Math.sin(u * Math.PI) * env;
      p.dot(x, y, i % 4 === 0 ? C[4] : C[3], a);
      p.dot(x + 1, y + 1, C[2], a * 0.75);
    }
    p.glow(0, -24, 24, C[2], 0.32 * env);
  },
};
