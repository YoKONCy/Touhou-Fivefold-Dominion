/**
 * 《Touhou-H4》混沌与自然派系扩充专属像素特效模块（12 款）
 *
 * 重点覆盖混沌魔导核心术式与「翠岚灵境」各大招牌式神神兽一对一专属召请阵：
 * 1. `fxTouhouArcanePrismReflector`（魔导反射八角星盾 — 魔法反射/混沌守护起手）
 * 2. `fxTouhouCalamityBlackStar`（厄运黑星灾祸裂 — 群体厄运/厄运起手）
 * 3. `fxTouhouHellfireRuneCollar`（炎狱禁魔火枷环 — 禁魔魔锁）
 * 4. `fxTouhouDragonSlayerCrest`（屠龙炽刃交叉剑印 — 屠龙术/群体屠龙）
 * 5. `fxTouhouSparkBurstFan`（恋色魔导火花散射 — 火花术/星矢起手）
 * 6. `fxTouhouSummonFortuneMallet`（座敷童子万宝小槌阵 — 座敷童子/幸运祈福）
 * 7. `fxTouhouSummonKappaHydro`（溪谷河童翠浪水盘阵 — 溪谷河童/招船术）
 * 8. `fxTouhouSummonWhiteTigerRoar`（白虎裂空三爪印阵 — 虎灵兽召请）
 * 9. `fxTouhouSummonTenguGaleFan`（大天狗八角羽扇狂风阵 — 大天狗召请/苍岚天鹰起手）
 * 10. `fxTouhouSummonBaizeSacredJade`（圣林白泽玉珠祥云阵 — 圣林白泽召请/生生不息）
 * 11. `fxTouhouSummonFaerieImmortal`（道法灵仙八卦七彩阵 — 道法灵仙召请）
 * 12. `fxTouhouSummonPhoenixRebirth`（炽焰不死鸟涅槃金羽阵 — 炽焰不死鸟召请/仙龙真力）
 */

import { clamp, rand, smooth, TAU, WHITE, type PixelFxModule } from 'pixelfx';
import { drawPerspectiveRing, drawTinyStar, lifeEnvelope, resolveRamp } from './helpers';

/**
 * 1. 魔导反射八角星盾（双正方形交错构成旋转八角星魔导盾，向外弹射璀璨反咒光线）
 */
export const fxTouhouArcanePrismReflector: PixelFxModule = {
  meta: {
    name: 'Touhou Arcane Prism Reflector',
    desc: '双层交错八角星魔导结界高速旋转，向外弹射折射星光射线',
    size: [120, 120],
    origin: [60, 78],
    duration: 1.5,
    loop: false,
    fps: 30,
    options: {
      palette: ['#24140a', '#7c4312', '#d98a1c', '#f7ca45', '#fff29c', '#ffffff'],
      seed: 503,
    },
  },
  draw(p, t, o) {
    const D = 1.5;
    const env = lifeEnvelope(t, D, 0.1, 0.36);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const cy = -18;
    const R = 22 * smooth(0, 0.25, t);
    const rot = t * 2.6;

    // 两个相错 45° 的发光正方形构成魔导八角星盾
    for (let sq = 0; sq < 2; sq++) {
      const base = rot * (sq === 0 ? 1 : -1) + (sq * Math.PI) / 4;
      for (let i = 0; i < 4; i++) {
        const a0 = base + (i * TAU) / 4;
        const a1 = a0 + TAU / 4;
        p.line(
          Math.cos(a0) * R,
          cy + Math.sin(a0) * R,
          Math.cos(a1) * R,
          cy + Math.sin(a1) * R,
          sq === 0 ? C[4] : C[3],
          env,
        );
      }
    }

    // 八角顶向外弹射的短锐反咒光矢
    const burst = smooth(0.24, 0.45, t) * (1 - smooth(0.85, 1.38, t));
    if (burst > 0.04) {
      for (let i = 0; i < 8; i++) {
        const a = rot + (i * TAU) / 8;
        const r0 = R * 0.92;
        const r1 = R + 12 * burst;
        p.line(Math.cos(a) * r0, cy + Math.sin(a) * r0, Math.cos(a) * r1, cy + Math.sin(a) * r1, WHITE, burst * env);
        p.dot(Math.cos(a) * r1, cy + Math.sin(a) * r1, C[4], burst * env);
      }
    }
    p.glow(0, cy, 24, C[3], 0.38 * env);
  },
};

/**
 * 2. 厄运黑星灾祸裂（头顶倒悬锯齿暗玫厄星炸裂，降下倾斜灾祸箭矢与碎芒）
 */
export const fxTouhouCalamityBlackStar: PixelFxModule = {
  meta: {
    name: 'Touhou Calamity Black Star',
    desc: '倒悬锯齿暗玫厄运星体骤然碎裂，倾泻向下厄运灾芒',
    size: [120, 126],
    origin: [60, 86],
    duration: 1.5,
    loop: false,
    fps: 30,
    options: {
      palette: ['#260a1a', '#731847', '#c92e78', '#ff70ad', '#ffd9eb', '#ffffff'],
      seed: 509,
    },
  },
  draw(p, t, o) {
    const D = 1.5;
    const env = lifeEnvelope(t, D, 0.1, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 509);
    const cy = -32;
    const rot = -t * 2.8;
    const pulse = 1 + 0.18 * Math.sin(t * 14);

    // 倒置锐利 6 角厄运尖星（外尖深玫、内核冷白闪裂）
    const rOut = 18 * smooth(0, 0.24, t) * pulse;
    const rIn = rOut * 0.42;
    for (let i = 0; i < 12; i++) {
      const a0 = rot + (i * TAU) / 12;
      const a1 = rot + ((i + 1) * TAU) / 12;
      const rad0 = i % 2 === 0 ? rOut : rIn;
      const rad1 = i % 2 === 0 ? rIn : rOut;
      p.line(
        Math.cos(a0) * rad0,
        cy + Math.sin(a0) * rad0,
        Math.cos(a1) * rad1,
        cy + Math.sin(a1) * rad1,
        i % 2 === 0 ? C[3] : C[4],
        env,
      );
    }
    p.glow(0, cy, 18, C[2], 0.5 * env);

    // 10 枚向下疾坠的厄运碎星箭
    for (let i = 0; i < 10; i++) {
      const u = (t * 1.1 + rand(S, i, 1)) % 1;
      const x = (rand(S, i, 2) - 0.5) * 44;
      const y = cy + 6 + u * 44;
      const a = Math.sin(u * Math.PI) * env;
      p.line(x, y - 5, x, y + 2, C[3], a);
      p.dot(x - 1, y, C[4], a * 0.85);
      p.dot(x + 1, y, C[4], a * 0.85);
      p.dot(x, y + 2, WHITE, a);
    }
  },
};

/**
 * 3. 炎狱禁魔火枷环（三道炽烈倾斜火焰铁箍急速收紧箍死目标，迸溅封印火星）
 */
export const fxTouhouHellfireRuneCollar: PixelFxModule = {
  meta: {
    name: 'Touhou Hellfire Rune Collar',
    desc: '三道炽红火焰铁枷沿交叉倾角高速收紧，锁死施法灵力',
    size: [116, 120],
    origin: [58, 82],
    duration: 1.5,
    loop: false,
    fps: 30,
    options: {
      palette: ['#290a06', '#8a1e0f', '#e64219', '#ff9433', '#ffe878', '#ffffff'],
      seed: 521,
    },
  },
  draw(p, t, o) {
    const D = 1.5;
    const env = lifeEnvelope(t, D, 0.08, 0.36);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 521);
    const clampK = smooth(0, 0.34, t);
    const cy = -19;

    // 3 道连续实线炽焰符文禁魔环（双像素加粗火焰金属环 + 高光节点）
    const tilts = [-0.42, 0.0, 0.42];
    for (let r = 0; r < 3; r++) {
      const rad = 32 - clampK * 12 + r * 2;
      const tilt = tilts[r];
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const spin = t * (3.2 - r * 1.4) * (r % 2 === 0 ? 1 : -1);
      let px = 0;
      let py = 0;
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * TAU + spin;
        const lx = Math.cos(a) * rad;
        const ly = Math.sin(a) * (rad * 0.36);
        const rx = lx * cosT - ly * sinT;
        const ry = cy + lx * sinT + ly * cosT;
        if (i > 0) {
          p.line(px, py, rx, ry, i % 4 === 0 ? WHITE : C[4], env * 0.95);
          p.line(px, py + 1, rx, ry + 1, C[3], env * 0.78);
        }
        px = rx;
        py = ry;
      }
    }

    // 箍紧瞬间的封印火花四溅
    for (let i = 0; i < 18; i++) {
      const a = rand(S, i, 1) * TAU;
      const u = clamp((t - 0.22) * 1.3);
      if (u <= 0) continue;
      const dist = 10 + u * (14 + rand(S, i, 2) * 18);
      const x = Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist * 0.7 + u * u * 12;
      p.dot(x, y, i % 3 === 0 ? WHITE : C[4], (1 - u) * env);
    }
    p.glow(0, cy, 24, C[3], 0.42 * env);
  },
};

/**
 * 4. 屠龙炽刃交叉剑印（两道巨幅炽金炎红交叉大剑斩光劈落，燃起奔腾斩焰）
 */
export const fxTouhouDragonSlayerCrest: PixelFxModule = {
  meta: {
    name: 'Touhou Dragon Slayer Crest',
    desc: '巨型炽金与赤红交叉屠龙大剑印灼烧展开，迸发炽烈斩焰',
    size: [128, 128],
    origin: [64, 86],
    duration: 1.5,
    loop: false,
    fps: 30,
    options: {
      palette: ['#24140a', '#7c4312', '#d98a1c', '#f7ca45', '#fff29c', '#ffffff'],
      seed: 523,
    },
  },
  draw(p, t, o) {
    const D = 1.5;
    const env = lifeEnvelope(t, D, 0.08, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const cy = -22;

    // 依次交叉劈落的左右两道巨幅屠龙剑刃
    for (let s = 0; s < 2; s++) {
      const u = smooth(s * 0.14, s * 0.14 + 0.28, t);
      if (u <= 0.02) continue;
      const dir = s === 0 ? 1 : -1;
      const x0 = -dir * 24;
      const y0 = cy - 22;
      const x1 = x0 + dir * 48 * u;
      const y1 = y0 + 44 * u;

      p.glowLine(x0, y0, x1, y1, 9, C[2], 0.48 * env);
      p.line(x0, y0, x1, y1, WHITE, env);
      p.line(x0 + dir, y0, x1 + dir, y1, C[4], env * 0.92);
      p.line(x0 - dir, y0, x1 - dir, y1, C[3], env * 0.85);
      // 剑柄十字护手微光
      const hx = x0 + dir * 6;
      const hy = y0 + 5.5;
      p.line(hx - 4, hy + 4 * dir, hx + 4, hy - 4 * dir, C[4], env);
    }

    // 交点爆发的菱形龙威剑气环
    const crossA = smooth(0.24, 0.4, t) * (1 - smooth(0.9, 1.45, t)) * env;
    if (crossA > 0.04) {
      drawTinyStar(p, 0, cy, 11 * smooth(0.24, 0.55, t), t * 3.5, C[4], WHITE, crossA);
      drawPerspectiveRing(p, 0, 2, 10 + smooth(0.24, 0.85, t) * 20, 8, 26, t * 2, C[3], WHITE, crossA, 4);
    }
    p.glow(0, cy, 26, C[3], 0.4 * env);
  },
};

/**
 * 5. 恋色魔导火花散射（24 道明快五彩星光火花呈扇面爆裂四射，末端炸开迷你十字星）
 */
export const fxTouhouSparkBurstFan: PixelFxModule = {
  meta: {
    name: 'Touhou Spark Burst Fan',
    desc: '二十四道炽亮魔导火花星束呈爆发扇面飞溅，尾端绽放像素星芒',
    size: [130, 120],
    origin: [65, 78],
    duration: 1.35,
    loop: false,
    fps: 30,
    options: {
      palette: ['#24140a', '#7c4312', '#d98a1c', '#f7ca45', '#fff29c', '#ffffff'],
      seed: 541,
    },
  },
  draw(p, t, o) {
    const D = 1.35;
    const env = lifeEnvelope(t, D, 0.06, 0.34);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 541);
    const cy = -18;
    const prog = smooth(0, 0.85, t);

    // 核心炽白闪爆星
    const coreA = (1 - smooth(0.18, 0.65, t)) * env;
    if (coreA > 0.04) {
      drawTinyStar(p, 0, cy, 14 * (1 - prog * 0.4), t * 6, C[4], WHITE, coreA);
      p.glow(0, cy, 24, C[4], 0.55 * coreA);
    }

    // 24 道高速飞射的带尾火花弹幕
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * TAU + (rand(S, i, 1) - 0.5) * 0.18;
      const spd = 22 + rand(S, i, 2) * 26;
      const rHead = 4 + prog * spd;
      const rTail = Math.max(2, rHead - 11 * (1 - prog * 0.5));
      const hx = Math.cos(ang) * rHead;
      const hy = cy + Math.sin(ang) * rHead * 0.82;
      const tx = Math.cos(ang) * rTail;
      const ty = cy + Math.sin(ang) * rTail * 0.82;
      const a = (1 - prog * 0.45) * env;
      const col = i % 3 === 0 ? WHITE : i % 3 === 1 ? C[4] : C[3];
      p.line(tx, ty, hx, hy, col, a);
      p.dot(hx, hy, WHITE, a);
      if (i % 4 === 0) {
        p.dot(hx + 1, hy, C[4], a * 0.8);
        p.dot(hx, hy - 1, C[4], a * 0.8);
        p.glow(hx, hy, 5, C[3], 0.26 * a);
      }
    }
  },
};

/**
 * 6. 座敷童子万宝小槌阵（福星红金圆阵绽开 + 14 枚翻转闪烁的金色椭圆小判钱币与吉祥福星！）
 */
export const fxTouhouSummonFortuneMallet: PixelFxModule = {
  meta: {
    name: 'Touhou Summon Fortune Mallet',
    desc: '座敷童子万宝小槌凌空轻振，迸洒璀璨金小判钱币与吉祥红金福星',
    size: [128, 128],
    origin: [64, 92],
    duration: 1.6,
    loop: false,
    fps: 30,
    options: {
      palette: ['#291a08', '#8a5c14', '#d9a42e', '#ffe066', '#fff5b8', '#ffffff'],
      seed: 547,
    },
  },
  draw(p, t, o) {
    const D = 1.6;
    const env = lifeEnvelope(t, D, 0.1, 0.4);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 547);

    // 吉祥双环福纹地面法阵
    const r = 24 * smooth(0, 0.25, t);
    drawPerspectiveRing(p, 0, 2, r, r * 0.36, 32, t * 2.4, C[3], WHITE, env, 4);
    drawPerspectiveRing(p, 0, 2, r * 0.58, r * 0.2, 20, -t * 3.0, C[4], C[5], env * 0.85, 5);

    // 凌空振击的大号万宝黄金小槌（锤头 + 红绸握柄），一击敲出漫天金小判！
    const strike = Math.sin(t * 7.5) * 4;
    const my = -31 + strike;
    p.line(-6, my - 4, 6, my - 4, WHITE, env);
    p.line(-7, my - 3, 7, my - 3, C[4], env);
    p.line(-7, my - 2, 7, my - 2, C[4], env);
    p.line(-7, my - 1, 7, my - 1, C[3], env);
    p.line(-6, my, 6, my, C[2], env);
    p.line(0, my + 1, 0, my + 9, C[3], env);
    p.glow(0, my - 2, 16, C[4], 0.4 * env);

    // 14 枚大号椭圆「金小判」钱币向外饱满弧线喷涌
    for (let i = 0; i < 14; i++) {
      const u = clamp(t * 0.92 - rand(S, i, 1) * 0.16);
      if (u <= 0) continue;
      const a = Math.sin(u * Math.PI) * env;
      const vx = (rand(S, i, 2) - 0.5) * 74;
      const vy = -34 - rand(S, i, 3) * 32;
      const cx = vx * u;
      const cy = -18 + vy * u + 44 * u * u;
      const spinW = Math.max(1.5, Math.round(Math.abs(Math.cos(t * 11 + i * 1.6)) * 3.0));
      p.line(cx - spinW, cy - 2, cx + spinW, cy - 2, C[3], a);
      p.line(cx - spinW, cy - 1, cx + spinW, cy - 1, C[4], a);
      p.line(cx - spinW, cy, cx + spinW, cy, WHITE, a);
      p.line(cx - spinW, cy + 1, cx + spinW, cy + 1, C[4], a);
      p.line(cx - spinW, cy + 2, cx + spinW, cy + 2, C[3], a);
      if (i % 3 === 0) p.glow(cx, cy, 6, C[4], 0.24 * a);
    }
    p.glow(0, -12, 18, C[3], 0.25 * env);
  },
};

/**
 * 7. 溪谷河童翠浪水盘阵（碧蓝溪水三层荷叶涟漪 + 弧形飞溅水花拱泉！）
 */
export const fxTouhouSummonKappaHydro: PixelFxModule = {
  meta: {
    name: 'Touhou Summon Kappa Hydro',
    desc: '溪谷清泉水盘绽开三层涟漪，翠蓝水花拱泉交错飞溅',
    size: [128, 128],
    origin: [64, 94],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#082422', '#176b63', '#36c9b8', '#8af7e8', '#e3fffb', '#ffffff'],
      seed: 557,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.1, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 557);

    // 3 层荡漾扩散的清泉水盘涟漪
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.85 + k * 0.33) % 1;
      const r = 8 + u * 26;
      const a = Math.sin(u * Math.PI) * env;
      drawPerspectiveRing(p, 0, 2, r, r * 0.34, 30, t * 1.8 + k, C[3], WHITE, a, 5);
    }

    // 6 道呈花瓣状向外优雅抛射的翠蓝泉水喷弧
    for (let j = 0; j < 6; j++) {
      const dirA = (j / 6) * TAU + t * 0.9;
      const dirX = Math.cos(dirA);
      const depthY = Math.sin(dirA) * 0.32;
      const arcProg = smooth(0.05, 0.55, t);
      let px = 0;
      let py = 2;
      for (let s = 1; s <= 12; s++) {
        const f = (s / 12) * arcProg;
        const nx = dirX * f * 26;
        const ny = 2 - Math.sin(f * Math.PI) * 34 + depthY * f * 16;
        p.line(px, py, nx, ny, s > 8 ? WHITE : C[3], (1 - f * 0.35) * env);
        px = nx;
        py = ny;
      }
      p.dot(px, py, WHITE, env);
    }

    // 18 颗晶莹跳动水珠
    for (let i = 0; i < 18; i++) {
      const u = (t * 1.05 + rand(S, i, 1)) % 1;
      const x = (rand(S, i, 2) - 0.5) * 44;
      const y = 2 - Math.sin(u * Math.PI) * (24 + rand(S, i, 3) * 24);
      p.dot(x, y, i % 2 === 0 ? WHITE : C[4], Math.sin(u * Math.PI) * env);
    }
    p.glow(0, -14, 24, C[3], 0.34 * env);
  },
};

/**
 * 8. 白虎裂空三爪印阵（三道弧弯雪白青玉虎爪裂痕斜劈虚空 + 地面霜雪虎啸震环！）
 */
export const fxTouhouSummonWhiteTigerRoar: PixelFxModule = {
  meta: {
    name: 'Touhou Summon White Tiger Roar',
    desc: '雪白青玉三道弯月巨爪裂空斜斩，激起霜雪虎啸音浪震环',
    size: [128, 128],
    origin: [64, 90],
    duration: 1.45,
    loop: false,
    fps: 30,
    options: {
      palette: ['#0a1e30', '#1c5c8a', '#42b8eb', '#99ebff', '#e3fbff', '#ffffff'],
      seed: 563,
    },
  },
  draw(p, t, o) {
    const D = 1.45;
    const env = lifeEnvelope(t, D, 0.07, 0.36);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const slash = smooth(0.04, 0.34, t);

    // 地面爆裂霜雪冲击环
    const waveR = 10 + smooth(0.05, 0.55, t) * 24;
    drawPerspectiveRing(p, 0, 2, waveR, waveR * 0.35, 32, t * 2.2, C[3], WHITE, env, 4);

    // 三道并行弯曲的巨大白虎裂空爪痕（带双像素辉光刃芯）
    for (let k = -1; k <= 1; k++) {
      const offX = k * 9;
      const offY = k * 5;
      let px = -20 + offX;
      let py = -42 + offY;
      const steps = Math.max(2, Math.round(14 * slash));
      for (let s = 1; s <= steps; s++) {
        const f = s / 14;
        const nx = -20 + offX + f * 40 + Math.sin(f * Math.PI) * 7;
        const ny = -42 + offY + f * 42;
        p.line(px, py, nx, ny, WHITE, env);
        p.line(px + 1, py, nx + 1, ny, C[4], env * 0.9);
        p.line(px - 1, py, nx - 1, ny, C[3], env * 0.78);
        if (s % 4 === 0) p.glow(nx, ny, 7, C[3], 0.36 * env);
        px = nx;
        py = ny;
      }
    }

    // 虎啸双音浪震圈
    const roarA = smooth(0.24, 0.38, t) * (1 - smooth(0.7, 1.25, t)) * env;
    if (roarA > 0.04) {
      const r1 = 8 + smooth(0.24, 0.85, t) * 22;
      drawPerspectiveRing(p, 0, -22, r1, r1 * 0.65, 28, -t * 2, C[4], WHITE, roarA, 4);
    }
    p.glow(0, -20, 26, C[4], 0.36 * env);
  },
};

/**
 * 9. 大天狗八角羽扇狂风阵（高速交错双镰风刃 + 旋舞赤红秋枫与墨羽！）
 */
export const fxTouhouSummonTenguGaleFan: PixelFxModule = {
  meta: {
    name: 'Touhou Summon Tengu Gale Fan',
    desc: '大天狗羽团扇掀起双股苍岚风刃旋涡，漫天赤枫与鸦羽飞卷',
    size: [132, 134],
    origin: [66, 94],
    duration: 1.55,
    loop: false,
    fps: 30,
    options: {
      palette: ['#0a241b', '#1b6647', '#3cb878', '#8ce89f', '#ebffbd', '#ffffff'],
      seed: 569,
    },
  },
  draw(p, t, o) {
    const D = 1.55;
    const env = lifeEnvelope(t, D, 0.08, 0.38);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 569);

    // 三层高速加粗真空风镰镰弧 + 中央八角羽扇印记
    drawPerspectiveRing(p, 0, -24, 16, 16, 8, t * 2.2, C[3], WHITE, env * 0.72, 1);
    for (let tier = 0; tier < 3; tier++) {
      const yBase = -4 - tier * 16;
      const rad = 17 + tier * 7;
      const head = t * (7.2 - tier * 0.9) + tier * 2.1;
      for (let k = 0; k < 16; k++) {
        const a0 = head - k * 0.16;
        const a1 = a0 - 0.16;
        const aSeg = (1 - k / 16) * env;
        p.line(
          Math.cos(a0) * rad,
          yBase + Math.sin(a0) * (rad * 0.34),
          Math.cos(a1) * rad,
          yBase + Math.sin(a1) * (rad * 0.34),
          k < 4 ? WHITE : C[4],
          aSeg,
        );
        p.line(
          Math.cos(a0) * (rad - 1.5),
          yBase + 1 + Math.sin(a0) * (rad * 0.34),
          Math.cos(a1) * (rad - 1.5),
          yBase + 1 + Math.sin(a1) * (rad * 0.34),
          C[3],
          aSeg * 0.85,
        );
      }
    }

    // 16 片加宽随旋风盘升的锐利天狗神羽与赤金枫叶
    for (let i = 0; i < 16; i++) {
      const u = (t * 0.9 + rand(S, i, 1)) % 1;
      const ang = rand(S, i, 2) * TAU + t * 5.6;
      const rad = 11 + u * 23;
      const x = Math.cos(ang) * rad;
      const y = 0 - u * 56 + Math.sin(ang) * 6;
      const a = Math.sin(u * Math.PI) * env;
      const col = i % 3 === 0 ? WHITE : i % 3 === 1 ? C[4] : C[3];
      p.line(x - 3, y, x + 3, y - 2, col, a);
      p.line(x - 2, y + 1, x + 2, y, C[3], a * 0.9);
      p.dot(x, y - 2, WHITE, a * 0.85);
    }
    p.glow(0, -22, 26, C[3], 0.35 * env);
  },
};

/**
 * 10. 圣林白泽玉珠祥云阵（3 枚立体 3D 公转碧玉金珠牵引翡翠祥云流带 + 柔和圣光柱！）
 */
export const fxTouhouSummonBaizeSacredJade: PixelFxModule = {
  meta: {
    name: 'Touhou Summon Baize Sacred Jade',
    desc: '三枚发光圣林玉珠绕体公转织出祥云结界与翡翠瑞兽灵光',
    size: [128, 132],
    origin: [64, 92],
    duration: 1.65,
    loop: false,
    fps: 30,
    options: {
      palette: ['#082422', '#176b63', '#36c9b8', '#8af7e8', '#e3fffb', '#ffffff'],
      seed: 577,
    },
  },
  draw(p, t, o) {
    const D = 1.65;
    const env = lifeEnvelope(t, D, 0.14, 0.42);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const cy = -20;

    // 地面瑞云双环
    drawPerspectiveRing(p, 0, 2, 24, 8, 32, t * 1.7, C[3], WHITE, env * 0.85, 4);
    drawPerspectiveRing(p, 0, -40, 14, 4.5, 20, -t * 2.1, C[4], WHITE, env * 0.75, 4);

    // 3 枚立体制导碧玉神珠及其柔美拖尾祥云丝带
    for (let orb = 0; orb < 3; orb++) {
      const aNow = t * 3.8 + (orb * TAU) / 3;
      for (let k = 12; k >= 0; k--) {
        const a = aNow - k * 0.14;
        const ox = Math.cos(a) * 23;
        const oy = cy + Math.sin(a) * 12 + Math.cos(a * 2) * 5;
        const aTrail = (1 - k / 13) * env;
        if (k === 0) {
          // 立体玉珠核心 3×3
          p.dot(ox, oy, WHITE, env);
          p.dot(ox - 1, oy, C[4], env);
          p.dot(ox + 1, oy, C[4], env);
          p.dot(ox, oy - 1, C[4], env);
          p.dot(ox, oy + 1, C[3], env);
          p.glow(ox, oy, 10, C[3], 0.48 * env);
        } else {
          p.dot(ox, oy, k < 4 ? C[4] : C[3], aTrail * 0.85);
        }
      }
    }
    p.glow(0, cy, 24, C[3], 0.34 * env);
  },
};

/**
 * 11. 道法灵仙八卦七彩阵（旋转东方太极八卦八边形符阵 + 八向仙道七彩星弹盛放！）
 */
export const fxTouhouSummonFaerieImmortal: PixelFxModule = {
  meta: {
    name: 'Touhou Summon Faerie Immortal',
    desc: '旋转金色道家八卦符阵徐徐展开，八方涌出灵仙七彩星光弹幕',
    size: [132, 132],
    origin: [66, 92],
    duration: 1.65,
    loop: false,
    fps: 30,
    options: {
      palette: ['#170829', '#4f1875', '#9c36cc', '#ff5288', '#ffd4e6', '#ffffff'],
      seed: 587,
    },
  },
  draw(p, t, o) {
    const D = 1.65;
    const env = lifeEnvelope(t, D, 0.12, 0.42);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const open = smooth(0, 0.32, t);
    const R = 26 * open;
    const rot = t * 1.5;

    // 地面旋转八卦八边形外框 + 卦爻短横
    for (let i = 0; i < 8; i++) {
      const a0 = rot + (i * TAU) / 8;
      const a1 = a0 + TAU / 8;
      const x0 = Math.cos(a0) * R;
      const y0 = 2 + Math.sin(a0) * R * 0.38;
      const x1 = Math.cos(a1) * R;
      const y1 = 2 + Math.sin(a1) * R * 0.38;
      p.line(x0, y0, x1, y1, i % 2 === 0 ? C[4] : C[3], env);
      // 卦象节点发光星
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      p.dot(mx, my, WHITE, env);
    }

    // 8 颗自八卦顶点盘旋升空的仙法灵珠星芒
    for (let i = 0; i < 8; i++) {
      const u = clamp(t * 0.85 - i * 0.05);
      if (u <= 0) continue;
      const a = rot + (i * TAU) / 8 + u * 2.2;
      const rad = R * (0.85 - u * 0.25);
      const sx = Math.cos(a) * rad;
      const sy = -u * 52 + Math.sin(a) * 6;
      const aOrb = Math.sin(u * Math.PI) * env;
      drawTinyStar(p, sx, sy, 3.6, t * 5 + i, i % 2 === 0 ? C[4] : C[3], WHITE, aOrb);
    }

    // 头顶仙韵太极星核
    drawTinyStar(p, 0, -28, 7 * open, -t * 3, C[4], WHITE, env);
    p.glow(0, -22, 26, C[3], 0.38 * env);
  },
};

/**
 * 12. 炽焰不死鸟涅槃金羽阵（双翼火莲状冲天凤凰羽弧展开 + 碧蓝孔雀眼火羽环！）
 */
export const fxTouhouSummonPhoenixRebirth: PixelFxModule = {
  meta: {
    name: 'Touhou Summon Phoenix Rebirth',
    desc: '炽焰凤凰双翼火莲冲天舒展，涅槃金羽环与星烬绚丽迸发',
    size: [144, 140],
    origin: [72, 98],
    duration: 1.75,
    loop: false,
    fps: 30,
    options: {
      palette: ['#290c06', '#8c2612', '#f05c22', '#ffbe3b', '#fff7b8', '#ffffff'],
      seed: 593,
    },
  },
  draw(p, t, o) {
    const D = 1.75;
    const env = lifeEnvelope(t, D, 0.12, 0.44);
    if (env <= 0.005) return;
    const C = resolveRamp(o.palette, 6);
    const S = Number(o.seed ?? 593);
    const spread = smooth(0, 0.38, t);
    const flap = Math.sin(t * 6.0) * 4.5;

    // 足底涅槃炽焰圣环
    drawPerspectiveRing(p, 0, 2, 28 * spread, 9.5 * spread, 36, t * 2.8, C[3], WHITE, env, 4);

    // 对称向上舒展的巨幅火焰凤凰双翼（每侧 7 根阶梯火羽弧！）
    for (const sx of [-1, 1]) {
      for (let f = 0; f < 7; f++) {
        const frac = f / 6;
        const len = (40 - frac * 14) * spread;
        const ang = -0.88 + frac * 0.95;
        const x0 = sx * 4;
        const y0 = -16 + frac * 10;
        const x1 = x0 + sx * Math.cos(ang) * len;
        const y1 = y0 + Math.sin(ang) * len + flap * (1 - frac * 0.5);
        const col = f < 2 ? WHITE : f < 4 ? C[4] : C[3];
        p.line(x0, y0, x1, y1, col, env);
        p.line(x0, y0 + 1, x1, y1 + 1, C[2], env * 0.78);
        if (f % 2 === 0) p.glowLine(x0, y0, x1, y1, 6, C[3], 0.34 * env);
        // 羽尖炽白星焰
        p.dot(x1, y1, WHITE, env);
      }
    }

    // 22 颗螺旋上升的涅槃金烬火羽微粒
    for (let i = 0; i < 22; i++) {
      const u = (t * 0.9 + rand(S, i, 1)) % 1;
      const x = (rand(S, i, 2) - 0.5) * 64 + Math.sin(t * 4.5 + i) * 5;
      const y = 2 - u * 66;
      const a = Math.sin(u * Math.PI) * env;
      p.dot(x, y, i % 3 === 0 ? WHITE : C[4], a);
      p.dot(x, y + 2, C[3], a * 0.75);
    }
    p.glow(0, -24, 34, C[3], 0.45 * env);
  },
};
