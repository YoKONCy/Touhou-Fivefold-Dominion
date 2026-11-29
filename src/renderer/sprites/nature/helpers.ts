/**
 * 翠岚灵境 · 自然派系 HD 像素精灵共享常量与精雕辅助工具集
 *
 * 提供 64×72 标准自然系画布基础配置，以及灵叶、仙云、流风丝带、
 * 圣光玉角、半透明蝶翅、神道注连绳与镂空仙气光轮等共享精雕笔刷。
 */

import {
  HD_ORIGIN_X,
  HD_ORIGIN_Y,
  HD_RENDER_SCALE,
  HD_SPRITE_HEIGHT,
  HD_SPRITE_WIDTH,
  SPRITE_PART,
  type HdPixelPainter,
  type SpritePartId,
} from '../../hdPixelEngine';

/** 翠岚灵境 · 自然派系 64×72 标准 HD 精灵基准配置 */
export const HD_NATURE_BASE = {
  width: HD_SPRITE_WIDTH,
  height: HD_SPRITE_HEIGHT,
  originX: HD_ORIGIN_X,
  originY: HD_ORIGIN_Y,
  renderScale: HD_RENDER_SCALE,
  avatarCrop: { x: 14, y: 5, size: 36 },
  portraitCrop: { x: 3, y: 2, w: 58, h: 66 },
  draw: () => {},
} as const;

/** 坐标安全裁切（确保星芒与特效严格收于 64×72 有效视窗内，杜绝贴边裁切） */
export function clampX64(x: number, margin = 2): number {
  return Math.max(margin, Math.min(HD_SPRITE_WIDTH - 1 - margin, Math.round(x)));
}

/** Y 坐标安全裁切 */
export function clampY64(y: number, margin = 2): number {
  return Math.max(margin, Math.min(HD_SPRITE_HEIGHT - 1 - margin, Math.round(y)));
}

/** 绘制精致 4 芒星闪光（用于灵珠、日轮、玉角圣芒、流萤与折光镜面高光） */
export function drawSparkStar64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  p.setPart(SPRITE_PART.GLOW_FX);
  const rx = clampX64(cx, 1);
  const ry = clampY64(cy, 1);
  for (let d = -radius; d <= radius; d++) {
    p.px(rx + d, ry, d === 0 ? '#ffffff' : color, true);
    p.px(rx, ry + d, d === 0 ? '#ffffff' : color, true);
  }
}

/** 绘制 8 芒致盲圣光星芒（用于圣林白泽玉角圣光、不死鸟日轮、灵仙镜光） */
export function drawRadiantStar64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  radius: number,
  outerColor: string,
  coreColor = '#ffffff',
): void {
  p.setPart(SPRITE_PART.GLOW_FX);
  const rx = clampX64(cx, 1);
  const ry = clampY64(cy, 1);
  const diag = Math.max(1, Math.floor(radius * 0.62));
  for (let d = -diag; d <= diag; d++) {
    if (d === 0) continue;
    p.px(rx + d, ry + d, outerColor, true);
    p.px(rx + d, ry - d, outerColor, true);
  }
  for (let d = -radius; d <= radius; d++) {
    p.px(rx + d, ry, Math.abs(d) <= 1 ? coreColor : outerColor, true);
    p.px(rx, ry + d, Math.abs(d) <= 1 ? coreColor : outerColor, true);
  }
  p.px(rx, ry, '#ffffff', true);
}

/** 绘制真·镂空发光仙气光轮/法阵环（供道法灵仙脑后光轮、白泽结界环、不死鸟日轮使用） */
export function drawHollowRing64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  innerRatio: number,
  outerColor: string,
  innerColor: string,
  glintColor: string,
  part: SpritePartId = SPRITE_PART.GLOW_FX,
  emissive = true,
): void {
  p.setPart(part);
  const xMin = Math.max(1, Math.floor(cx - rx - 1));
  const xMax = Math.min(HD_SPRITE_WIDTH - 2, Math.ceil(cx + rx + 1));
  const yMin = Math.max(1, Math.floor(cy - ry - 1));
  const yMax = Math.min(HD_SPRITE_HEIGHT - 2, Math.ceil(cy + ry + 1));
  const rInnerSq = innerRatio * innerRatio;
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 1.0 && d2 >= rInnerSq) {
        const edge = d2 > 0.88 ? outerColor : dy < -0.35 ? glintColor : innerColor;
        p.px(x, y, edge, emissive);
      }
    }
  }
}

/** 绘制立体包裹小手（防止细线手臂戳穿弓柄、灵珠或仙袖边缘） */
export function drawWrappedHand64(
  p: HdPixelPainter,
  x: number,
  y: number,
  shade: string,
  main: string,
  hi: string,
  part: SpritePartId = SPRITE_PART.FRONT_ARM,
): void {
  p.setPart(part);
  p.ellipse(x, y, 2.2, 2.0, shade);
  p.ellipse(x, y - 0.35, 1.6, 1.4, main);
  p.px(x - 1, y - 1, hi);
}

/** 绘制纤巧灵动的自然灵叶（带叶尖定向、暗影叶背与亮翠叶脉） */
export function drawSpiritLeaf64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  dirX: number,
  dirY: number,
  dark: string,
  main: string,
  hi: string,
  emissive = false,
): void {
  const len = Math.max(1, Math.hypot(dirX, dirY));
  const ux = dirX / len;
  const uy = dirY / len;
  const px = -uy;
  const py = ux;

  const tipX = cx + ux * 3.4;
  const tipY = cy + uy * 3.4;
  const baseX = cx - ux * 2.4;
  const baseY = cy - uy * 2.4;

  p.poly(
    [
      [baseX, baseY],
      [cx + px * 1.9, cy + py * 1.9],
      [tipX, tipY],
      [cx - px * 1.9, cy - py * 1.9],
    ],
    dark,
    emissive,
  );
  p.poly(
    [
      [baseX + ux * 0.7, baseY + uy * 0.7],
      [cx + px * 1.1, cy + py * 1.1],
      [tipX - ux * 0.5, tipY - uy * 0.5],
      [cx - px * 0.9, cy - py * 0.9],
    ],
    main,
    emissive,
  );
  p.px(Math.round(cx + ux * 0.6), Math.round(cy + uy * 0.6), hi, emissive);
}

/** 绘制层次温润的东方仙云/青岚瑞云（三团叠云 + 柔底影 + 云顶流光） */
export function drawImmortalCloud64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shade: string,
  main: string,
  hi: string,
  glowEdge?: string,
  part: SpritePartId = SPRITE_PART.BACK_ACC,
): void {
  p.setPart(part);
  // 底层云影（承托立体厚重感）
  p.ellipse(cx, cy + ry * 0.32, rx * 1.02, ry * 0.76, shade);
  p.ellipse(cx - rx * 0.55, cy + ry * 0.18, rx * 0.58, ry * 0.62, shade);
  p.ellipse(cx + rx * 0.55, cy + ry * 0.18, rx * 0.56, ry * 0.6, shade);

  // 中层柔润云体
  p.ellipse(cx, cy, rx * 0.88, ry * 0.78, main);
  p.ellipse(cx - rx * 0.52, cy + ry * 0.05, rx * 0.52, ry * 0.56, main);
  p.ellipse(cx + rx * 0.5, cy + ry * 0.06, rx * 0.5, ry * 0.52, main);
  p.ellipse(cx - rx * 0.18, cy - ry * 0.34, rx * 0.44, ry * 0.52, main);

  // 顶层雪白/玉青云脊高光
  p.ellipse(cx - rx * 0.16, cy - ry * 0.4, rx * 0.34, ry * 0.3, hi);
  p.ellipse(cx + rx * 0.34, cy - ry * 0.22, rx * 0.28, ry * 0.24, hi);
  p.hline(cx - Math.round(rx * 0.58), Math.round(cy - ry * 0.1), Math.max(2, Math.round(rx * 0.36)), hi);

  // 瑞云尾部轻卷流光点缀
  if (glowEdge) {
    p.setPart(SPRITE_PART.GLOW_FX);
    p.bezierRibbon(
      [cx - rx * 0.92, cy + ry * 0.28],
      [cx, cy + ry * 0.58],
      [cx + rx * 0.92, cy + ry * 0.2],
      1.2,
      0.8,
      glowEdge,
      true,
    );
  }
}

/** 绘制双层渐变流风气带/仙气游丝（用于青龙仙雾、翼尖旋风、游侠风矢气流） */
export function drawWindRibbon64(
  p: HdPixelPainter,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  outerCol: string,
  innerCol: string,
  coreCol?: string,
  w0 = 3.2,
  w1 = 0.8,
  emissive = true,
): void {
  p.setPart(SPRITE_PART.GLOW_FX);
  p.bezierRibbon(p0, p1, p2, w0, w1, outerCol, emissive);
  p.bezierRibbon(
    [p0[0], p0[1] - 0.5],
    [p1[0], p1[1] - 0.5],
    [p2[0], p2[1] - 0.3],
    Math.max(1.0, w0 * 0.52),
    Math.max(0.5, w1 * 0.55),
    innerCol,
    emissive,
  );
  if (coreCol) {
    p.px(clampX64(p2[0], 1), clampY64(p2[1], 1), coreCol, true);
  }
}

/** 绘制带温润玉质光泽与金纹根环的圣光瑞兽角（供圣林白泽使用） */
export function drawSacredHorn64(
  p: HdPixelPainter,
  baseX: number,
  baseY: number,
  ctrlX: number,
  ctrlY: number,
  tipX: number,
  tipY: number,
  opts?: {
    baseWidth?: number;
    shadeColor?: string;
    mainColor?: string;
    hiColor?: string;
    goldBandColor?: string;
    branch?: [number, number];
  },
): void {
  const bw = opts?.baseWidth ?? 3.2;
  const shade = opts?.shadeColor ?? '#8db5b0';
  const main = opts?.mainColor ?? '#f2fffc';
  const hi = opts?.hiColor ?? '#fff7bf';
  const gold = opts?.goldBandColor ?? '#f5c74c';

  p.setPart(SPRITE_PART.HEADWEAR);
  p.bezierRibbon([baseX, baseY], [ctrlX, ctrlY], [tipX, tipY], bw, 0.9, shade);
  p.bezierRibbon(
    [baseX + 0.4, baseY - 0.4],
    [ctrlX + 0.3, ctrlY - 0.4],
    [tipX, tipY],
    Math.max(1.2, bw * 0.62),
    0.7,
    main,
  );
  p.bezierRibbon(
    [baseX, baseY - 0.8],
    [ctrlX, ctrlY - 0.8],
    [tipX, tipY],
    Math.max(0.7, bw * 0.28),
    0.5,
    hi,
    true,
  );
  // 可选瑞兽灵角分杈
  if (opts?.branch) {
    const midX = (baseX + ctrlX * 2 + tipX) * 0.25;
    const midY = (baseY + ctrlY * 2 + tipY) * 0.25;
    p.bezierRibbon([midX, midY], [(midX + opts.branch[0]) * 0.5, midY - 2], opts.branch, 1.9, 0.7, shade);
    p.bezierRibbon([midX, midY - 0.4], [(midX + opts.branch[0]) * 0.5, midY - 2.3], opts.branch, 1.0, 0.5, main, true);
    p.px(opts.branch[0], opts.branch[1], '#ffffff', true);
  }
  // 玉角根部鎏金圣环
  p.line(baseX - 1.5, baseY + 0.4, baseX + 1.5, baseY + 0.4, gold, 1);
  p.setPart(SPRITE_PART.GLOW_FX);
  p.px(tipX, tipY, '#ffffff', true);
}

/** 绘制小妖精标志性「翠绿带金光双瓣半透明蝶翅」（上下翅瓣分离 + 金脉翅斑 + 动态拍打） */
export function drawButterflyWing64(
  p: HdPixelPainter,
  rootX: number,
  rootY: number,
  dir: -1 | 1,
  span: number,
  height: number,
  flap: number,
  opts: {
    edgeDark: string;
    wingMid: string;
    wingLight: string;
    veinGold: string;
    sparkColor: string;
  },
): void {
  p.setPart(SPRITE_PART.BACK_ACC);
  // 上翅瓣（宽展上扬圆润水滴弧）
  const upTipX = clampX64(rootX + dir * span, 2);
  const upTipY = clampY64(rootY - Math.round(height * 0.82) + flap, 3);
  const upOuterX = clampX64(rootX + dir * Math.round(span * 0.92), 2);
  const upOuterY = clampY64(rootY - Math.round(height * 0.1) + Math.round(flap * 0.7), 4);
  const upTopX = clampX64(rootX + dir * Math.round(span * 0.52), 2);
  const upTopY = clampY64(rootY - Math.round(height * 0.95) + Math.round(flap * 0.8), 3);

  p.poly(
    [
      [rootX, rootY],
      [upTopX, upTopY],
      [upTipX, upTipY],
      [upOuterX, upOuterY],
      [rootX + dir * Math.round(span * 0.36), rootY + 2 + Math.round(flap * 0.2)],
    ],
    opts.edgeDark,
  );
  p.poly(
    [
      [rootX + dir * 2, rootY],
      [upTopX, upTopY + 2],
      [upTipX - dir * 2, upTipY + 2],
      [upOuterX - dir * 2, upOuterY - 1],
      [rootX + dir * Math.round(span * 0.34), rootY + 1],
    ],
    opts.wingMid,
  );
  // 晶莹半透明感内亮窗
  p.poly(
    [
      [rootX + dir * 4, rootY - 1],
      [upTopX + dir * 1, upTopY + 4],
      [upTipX - dir * 4, upTipY + 3],
      [upOuterX - dir * 5, upOuterY - 2],
    ],
    opts.wingLight,
    true,
  );

  // 下翅瓣（纤秀圆润燕尾弧）
  const loSpan = Math.round(span * 0.72);
  const loTipX = clampX64(rootX + dir * loSpan, 2);
  const loTipY = clampY64(rootY + Math.round(height * 0.62) + Math.round(flap * 0.45), 4);
  const loInnerX = clampX64(rootX + dir * Math.round(loSpan * 0.32), 2);
  const loInnerY = clampY64(rootY + Math.round(height * 0.76) + Math.round(flap * 0.35), 4);

  p.poly(
    [
      [rootX, rootY + 1],
      [rootX + dir * Math.round(loSpan * 0.92), rootY + 3 + Math.round(flap * 0.3)],
      [loTipX, loTipY],
      [loInnerX, loInnerY],
      [rootX + dir * 1, rootY + 6],
    ],
    opts.edgeDark,
  );
  p.poly(
    [
      [rootX + dir * 2, rootY + 2],
      [rootX + dir * Math.round(loSpan * 0.78), rootY + 4 + Math.round(flap * 0.3)],
      [loTipX - dir * 2, loTipY - 2],
      [loInnerX + dir * 1, loInnerY - 2],
    ],
    opts.wingMid,
  );
  p.ellipse(
    Math.round((rootX + loTipX) * 0.52),
    Math.round((rootY + 3 + loTipY) * 0.5),
    Math.max(1.5, loSpan * 0.22),
    Math.max(1.5, height * 0.16),
    opts.wingLight,
    true,
  );

  // 鎏金蝶翼脉络与光尘斑点
  p.setPart(SPRITE_PART.GLOW_FX);
  p.line(rootX + dir * 2, rootY - 1, upTipX - dir * 2, upTipY + 2, opts.veinGold, 1, true);
  p.line(rootX + dir * 3, rootY, upOuterX - dir * 3, upOuterY - 1, opts.veinGold, 1, true);
  p.line(rootX + dir * 2, rootY + 2, loTipX - dir * 2, loTipY - 2, opts.veinGold, 1, true);
  p.px(upTipX - dir * 2, upTipY + 2, opts.sparkColor, true);
  p.px(loTipX - dir * 2, loTipY - 2, opts.sparkColor, true);
}

/** 绘制神道红白注连绳与挂垂纸垂、金色小铃铛（供白狼哨颈饰使用） */
export function drawShimenawaNecklace64(
  p: HdPixelPainter,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sway: number,
): void {
  p.setPart(SPRITE_PART.HEADWEAR);
  const steps = Math.max(4, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  // 红白交替麻绳拧结质感
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rx = Math.round(x0 + (x1 - x0) * t);
    const ry = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 1.4);
    const isRed = Math.floor(i / 2) % 2 === 0;
    p.ellipse(rx, ry, 1.5, 1.4, isRed ? '#a81c28' : '#d2dce8');
    p.px(rx, ry - 1, isRed ? '#ff5263' : '#ffffff');
  }

  // 绳结中央下方垂挂小巧金色神道铃铛与纯白折纸纸垂
  const midX = Math.round((x0 + x1) * 0.5 + 1);
  const midY = Math.round((y0 + y1) * 0.5 + 2.5);
  const sw = Math.round(sway * 0.5);

  // 纸垂（之字折白纸）
  p.poly(
    [
      [midX - 3, midY],
      [midX - 1, midY + 1],
      [midX - 2 + sw, midY + 5],
      [midX - 4 + sw, midY + 4],
    ],
    '#eef4ff',
  );
  p.px(midX - 3 + sw, midY + 4, '#b8c8de');

  // 金色小铃铛（带铃缝与晶亮反光）
  p.ellipse(midX + 1 + sw, midY + 3, 2.2, 2.2, '#b87614');
  p.ellipse(midX + 1 + sw, midY + 2.6, 1.6, 1.6, '#ffd84d');
  p.px(midX + sw, midY + 2, '#ffffff', true);
  p.hline(midX + sw, midY + 4, 2, '#693c06');
}

/** 绘制立体小花朵（用于茨木华扇双丸子头花饰与小妖精花瓣头冠） */
export function drawBlossom64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  petalDark: string,
  petalLight: string,
  centerGold = '#ffe878',
): void {
  p.setPart(SPRITE_PART.HEADWEAR);
  p.px(cx - 2, cy, petalDark);
  p.px(cx + 2, cy, petalDark);
  p.px(cx, cy - 2, petalLight);
  p.px(cx, cy + 2, petalDark);
  p.px(cx - 1, cy - 1, petalLight);
  p.px(cx + 1, cy - 1, petalLight);
  p.px(cx - 1, cy + 1, petalDark);
  p.px(cx + 1, cy + 1, petalLight);
  p.px(cx, cy, centerGold, true);
}

/**
 * 精雕层次感丰满圆润三层神禽羽翼（源自圣天使/天马顶级阶梯羽片美学，彻底告别生硬三角刺！）
 * 支持任意展向（dir = -1 左展 / +1 右展）、上下仰角、羽脊流金与多级羽梢高光。
 */
export function drawFeatheredWing64(
  p: HdPixelPainter,
  rootX: number,
  rootY: number,
  dir: -1 | 1,
  span: number,
  height: number,
  flapY: number,
  colors: {
    deep: string;
    mid: string;
    light: string;
    tip: string;
    ridge?: string;
  },
  emissiveTip = true,
): void {
  const cx = (x: number) => Math.max(3, Math.min(60, Math.round(x)));
  const cy = (y: number) => Math.max(4, Math.min(64, Math.round(y)));

  const elbowX = cx(rootX + dir * span * 0.52);
  const elbowY = cy(rootY - height * 0.76 + flapY * 0.6);
  const tipX = cx(rootX + dir * span);
  const tipY = cy(rootY - height * 0.5 + flapY);

  const f1X = cx(rootX + dir * span * 0.92);
  const f1Y = cy(tipY + 6);
  const f2X = cx(rootX + dir * span * 0.78);
  const f2Y = cy(tipY + 12);
  const f3X = cx(rootX + dir * span * 0.58);
  const f3Y = cy(rootY + height * 0.28 + flapY * 0.35);
  const f4X = cx(rootX + dir * span * 0.34);
  const f4Y = cy(rootY + height * 0.36 + flapY * 0.2);

  // [1] 底层深羽影剪影（带 4 级圆润舒展的阶梯羽梢！）
  p.poly(
    [
      [rootX, rootY - 2],
      [elbowX, elbowY - 1],
      [tipX, tipY],
      [f1X - dir * 3, f1Y - 2],
      [f1X, f1Y],
      [f2X - dir * 3, f2Y - 2],
      [f2X, f2Y],
      [f3X - dir * 2, f3Y - 2],
      [f3X, f3Y],
      [f4X, f4Y],
      [rootX, rootY + 6],
    ],
    colors.deep,
  );
  // [2] 中层丰盈覆羽主面
  p.poly(
    [
      [rootX + dir * 1, rootY - 1],
      [elbowX, elbowY + 1],
      [tipX - dir * 1, tipY + 1],
      [f1X - dir * 1, f1Y - 1],
      [f2X - dir * 1, f2Y - 2],
      [f3X - dir * 1, f3Y - 2],
      [f4X, f4Y - 2],
      [rootX + dir * 1, rootY + 4],
    ],
    colors.mid,
  );
  // [3] 上层受光华丽覆羽（分层圆润扇贝覆羽，柔和丰盈，绝无生硬纸扇辐条！）
  p.poly(
    [
      [rootX + dir * 2, rootY],
      [elbowX, elbowY + 2],
      [cx((elbowX + tipX) * 0.54), cy((elbowY + tipY) * 0.54) + 2],
      [f2X - dir * 3, f2Y - 4],
      [f3X - dir * 2, f3Y - 5],
      [rootX + dir * 2, rootY + 2],
    ],
    colors.light,
    emissiveTip,
  );

  // [4] 优雅拱形翼肩鎏金羽脊 + 仅在外缘羽梢开叉的柔和羽瓣分缝与流光（呈现真实手绘重叠飞羽质感！）
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  p.bezierRibbon([rootX, rootY - 1], [elbowX, elbowY], [tipX, tipY], 2.5, 1.0, colors.ridge ?? colors.tip, emissiveTip);
  // 覆羽中层柔美拱弧反光带（代替贯穿全翼的深色硬辐条）
  p.bezierRibbon(
    [cx(lerp(rootX, elbowX, 0.28)), cy(lerp(rootY, elbowY, 0.28) + 3)],
    [cx(lerp(elbowX, f2X, 0.32)), cy(lerp(elbowY, f2Y, 0.32) + 1)],
    [cx(lerp(tipX, f1X, 0.55)), cy(lerp(tipY, f1Y, 0.55) - 1)],
    1.6,
    0.8,
    colors.tip,
    emissiveTip,
  );
  // 仅在外缘羽梢 35% 处切出清晰飞羽瓣缝，绝不拉通成纸扇骨！
  const n1x = cx(lerp(elbowX, f1X - dir * 2, 0.62));
  const n1y = cy(lerp(elbowY + 3, f1Y - 1, 0.62));
  p.line(n1x, n1y, f1X - dir * 3, f1Y - 2, colors.deep, 1);
  const n2x = cx(lerp(rootX, f2X - dir * 2, 0.68));
  const n2y = cy(lerp(rootY + 2, f2Y - 1, 0.68));
  p.line(n2x, n2y, f2X - dir * 3, f2Y - 2, colors.deep, 1);
  const n3x = cx(lerp(rootX, f3X - dir * 1, 0.68));
  const n3y = cy(lerp(rootY + 3, f3Y - 2, 0.68));
  p.line(n3x, n3y, f3X - dir * 2, f3Y - 2, colors.deep, 1);
  // 羽梢高光流丝（点亮飞羽尖端）
  p.line(cx(lerp(elbowX, tipX, 0.55)), cy(lerp(elbowY, tipY, 0.55) + 1), tipX, tipY, colors.tip, 1, emissiveTip);
  p.line(cx(lerp(elbowX, f1X, 0.58)), cy(lerp(elbowY + 2, f1Y, 0.58)), f1X, f1Y, colors.tip, 1, emissiveTip);
  p.line(cx(lerp(elbowX, f2X, 0.64)), cy(lerp(elbowY + 4, f2Y, 0.64)), f2X, f2Y, colors.tip, 1, emissiveTip);
  p.px(tipX, tipY, colors.tip, emissiveTip);
  p.px(f1X, f1Y, colors.tip, emissiveTip);
  p.px(f2X, f2Y, colors.tip, emissiveTip);
  p.px(f3X, f3Y, colors.light, emissiveTip);
}
