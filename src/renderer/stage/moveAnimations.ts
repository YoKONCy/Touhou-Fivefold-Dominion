/**
 * 单位移动、飞行、常规瞬移与深渊隙间撕裂瞬移演出动画子系统
 */

import * as PIXI from 'pixi.js';
import { soundEngine } from '@audio/index';
import type { HexCoord } from '@core/hex';
import { flightCycle, flightLift, flightPitch, flightPlan, flightProgress } from '../sprites/flight';
import { travelProgress } from '../sprites/motionCurves';
import { TravelWake } from './travelWake';
import { creatureTeleportStyles } from './creatureTeleports';
import { getFootprintCenterPixel } from './geometry';
import { VIRTUAL_WIDTH, type StageAnimationContext, type UnitVisualNode } from './types';
import { setNodeAnim } from './unitNodeRenderer';

/**
 * 魔王（深渊隙间恶魔）专属三段式「撕裂空间瞬移」电影级舞台演出：
 * 第一幕：起点半空斜劈耀眼锯齿裂痕并撕开深黑紫红深渊裂口（浮现睁开的金红魔瞳与崩碎空间菱片）→ 魔王吸入裂口闭合；
 * 第二幕：起终点之间短暂闪现一道锯齿紫白空间折跃裂痕残影；
 * 第三幕：终点凭空撕裂第二道巨幅深渊空间裂口 → 魔王踏出展开身形降临 → 裂口收拢闭合！
 */
export async function animateAbyssSpaceTearTeleport(
  ctx: StageAnimationContext,
  node: UnitVisualNode,
  startCenter: { x: number; y: number },
  endCenter: { x: number; y: number },
): Promise<void> {
  const tearBack = new PIXI.Graphics();
  const tearFront = new PIXI.Graphics();
  ctx.unitLayer.addChild(tearBack);
  ctx.projectileLayer.addChild(tearFront);

  const drawRiftPortal = (
    cx: number,
    cy: number,
    openRatio: number,
    slashRatio: number,
    seedOffset: number,
  ) => {
    tearBack.clear();
    tearFront.clear();
    tearBack.zIndex = Math.round(cy + 14);
    const rLen = 28 * Math.max(0.15, slashRatio);
    const rWidth = 14 * Math.max(0, openRatio);
    const tilt = -0.32;
    const dx = Math.cos(tilt);
    const dy = Math.sin(tilt);
    const nx = -dy;
    const ny = dx;

    // 1. 背层深渊虚空大裂口（深黑紫虚空内腔 + 发光品红撕裂外缘 + 睁开的金红竖瞳魔眼！）
    if (rWidth > 0.6) {
      const outerPts = [
        cx - dx * rLen, cy - dy * rLen,
        cx - dx * rLen * 0.38 + nx * rWidth * 0.92, cy - dy * rLen * 0.38 + ny * rWidth * 0.92,
        cx + dx * rLen * 0.25 + nx * rWidth, cy + dy * rLen * 0.25 + ny * rWidth,
        cx + dx * rLen, cy + dy * rLen,
        cx + dx * rLen * 0.38 - nx * rWidth * 0.92, cy + dy * rLen * 0.38 - ny * rWidth * 0.92,
        cx - dx * rLen * 0.25 - nx * rWidth, cy - dy * rLen * 0.25 - ny * rWidth,
      ];
      tearBack
        .poly(outerPts, true)
        .fill({ color: 0x0b0214, alpha: 0.96 })
        .stroke({ width: 2.4, color: 0xff2b6e, alpha: 0.95 });

      const innerW = rWidth * 0.68;
      const innerPts = [
        cx - dx * rLen * 0.85, cy - dy * rLen * 0.85,
        cx + nx * innerW, cy + ny * innerW,
        cx + dx * rLen * 0.85, cy + dy * rLen * 0.85,
        cx - nx * innerW, cy - ny * innerW,
      ];
      tearBack
        .poly(innerPts, true)
        .fill({ color: 0x260536, alpha: 0.72 })
        .stroke({ width: 1.2, color: 0xd980ff, alpha: 0.85 });

      // 裂口两端经典绯红蝴蝶结丝带光点
      for (const side of [-1, 1]) {
        const rx = cx + dx * rLen * 0.88 * side;
        const ry = cy + dy * rLen * 0.88 * side;
        tearFront.rect(rx - 2, ry - 2, 4, 4).fill({ color: 0xff295e, alpha: 0.95 });
        tearFront.rect(rx - 1, ry - 1, 2, 2).fill({ color: 0xffe478, alpha: 0.95 });
      }

      // 裂口深处睁开的 2 枚金红竖瞳深渊魔眼！
      if (openRatio > 0.38) {
        const eyeAlpha = Math.min(1, (openRatio - 0.38) * 2.2);
        for (const off of [-9, 9]) {
          const ex = cx + dx * off;
          const ey = cy + dy * off;
          tearBack.ellipse(ex, ey, 3.6, 2.2 * eyeAlpha).fill({ color: 0xff3d66, alpha: 0.95 });
          tearBack.ellipse(ex, ey, 2.3, 1.6 * eyeAlpha).fill({ color: 0xffe052, alpha: 1 });
          tearBack.rect(ex - 0.6, ey - 1.5 * eyeAlpha, 1.2, 3 * eyeAlpha).fill({ color: 0x12031f, alpha: 1 });
        }
      }
    }

    // 2. 前景锯齿状紫白空间劈裂闪电主痕 + 崩碎飞散空间菱形碎片！
    const segs = 6;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= segs; i++) {
      const u = (i / segs) * 2 - 1;
      const jitter = i === 0 || i === segs ? 0 : Math.sin(i * 2.9 + seedOffset) * (2.6 + (1 - openRatio) * 2.5);
      pts.push([cx + dx * rLen * u + nx * jitter, cy + dy * rLen * u + ny * jitter]);
    }
    tearFront.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) tearFront.lineTo(pts[i][0], pts[i][1]);
    tearFront.stroke({ width: 3.0 - openRatio * 1.4, color: 0xff4d94, alpha: 0.9 });
    tearFront.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) tearFront.lineTo(pts[i][0], pts[i][1]);
    tearFront.stroke({ width: 1.3, color: 0xffffff, alpha: 0.96 });

    // 空间玻璃碎裂菱片向四周崩散
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + seedOffset * 0.4;
      const dist = 10 + openRatio * (14 + (k % 3) * 6);
      const sx = cx + Math.cos(ang) * dist;
      const sy = cy + Math.sin(ang) * dist * 0.68;
      const sz = k % 2 === 0 ? 2.6 : 1.8;
      tearFront
        .poly([sx, sy - sz, sx + sz, sy, sx, sy + sz, sx - sz, sy], true)
        .fill({ color: k % 3 === 0 ? 0xffffff : k % 2 === 0 ? 0xff5296 : 0xb366ff, alpha: 0.88 * Math.max(0.25, openRatio) });
    }
  };

  try {
    const startRiftY = startCenter.y - 16;
    const endRiftY = endCenter.y - 16;
    setNodeAnim(node, 'move', 12, true);

    // ===== 第一幕：起点劈裂空间 → 撕开深渊裂口 → 魔王吸入消失 → 裂口闭合 =====
    soundEngine.playAtStageX('spell_lightning', startCenter.x, VIRTUAL_WIDTH, { volume: 0.62 });
    soundEngine.playAtStageX('spell_orb', startCenter.x, VIRTUAL_WIDTH, { volume: 0.82 });
    ctx.triggerImpactJuice(2.2, 0);
    ctx.fxBridge.spawnEffect('abyss_gap_rift', startCenter.x, startRiftY + 4, {
      paletteKey: 'scarlet_moon',
      light: 1.65,
      speedScale: 1.5,
      maxDuration: 0.95,
    });

    // 裂痕劈开与张口
    if (!await ctx.timeline.play(80, t => {
      const s = t * 5;
      drawRiftPortal(startCenter.x, startRiftY, t, Math.min(1, t * 1.4), s * 0.6);
      node.offsetY = -t * 4;
      node.container.position.set(node.baseX, node.baseY + node.offsetY);
    })) return;
    // 魔王身形沿水平压缩吸入深渊裂口
    if (!await ctx.timeline.play(108, t => {
      const s = t * 6;
      drawRiftPortal(startCenter.x, startRiftY, 1 - t * 0.72, 1 - t * 0.5, 3 + s * 0.5);
      node.container.scale.set(Math.max(0.08, 1 - t * 0.92), 1 + t * 0.18);
      node.container.alpha = Math.max(0, 1 - t * 1.1);
      node.badgeContainer.alpha = Math.max(0, 0.96 * (1 - t * 1.2));
      node.offsetY = -4 - t * 6;
      node.container.position.set(node.baseX, node.baseY + node.offsetY);
    })) return;

    // ===== 第二幕：起终点之间短暂闪现空间折跃锯齿裂痕 =====
    tearBack.clear();
    tearFront.clear();
    const midSegs = 8;
    const vx = endCenter.x - startCenter.x;
    const vy = endRiftY - startRiftY;
    const vLen = Math.max(1, Math.hypot(vx, vy));
    const pnx = -vy / vLen;
    const pny = vx / vLen;
    const bridgePts: Array<[number, number]> = [];
    for (let i = 0; i <= midSegs; i++) {
      const u = i / midSegs;
      const jig = i === 0 || i === midSegs ? 0 : Math.sin(i * 3.7) * 7.5;
      bridgePts.push([startCenter.x + vx * u + pnx * jig, startRiftY + vy * u + pny * jig]);
    }
    tearFront.moveTo(bridgePts[0][0], bridgePts[0][1]);
    for (let i = 1; i < bridgePts.length; i++) tearFront.lineTo(bridgePts[i][0], bridgePts[i][1]);
    tearFront.stroke({ width: 3.2, color: 0xc238ff, alpha: 0.78 });
    tearFront.moveTo(bridgePts[0][0], bridgePts[0][1]);
    for (let i = 1; i < bridgePts.length; i++) tearFront.lineTo(bridgePts[i][0], bridgePts[i][1]);
    tearFront.stroke({ width: 1.2, color: 0xffffff, alpha: 0.95 });
    if (!await ctx.timeline.play(55)) return;

    // ===== 第三幕：终点凭空撕裂空间 → 魔王展开身形降临 → 裂口优雅收合 =====
    node.baseX = endCenter.x;
    node.baseY = endCenter.y + 4;
    node.container.zIndex = Math.round(node.baseY);

    soundEngine.playAtStageX('spell_lightning', endCenter.x, VIRTUAL_WIDTH, { volume: 0.55 });
    soundEngine.playAtStageX('spell_buff', endCenter.x, VIRTUAL_WIDTH, { volume: 0.8 });
    ctx.triggerImpactJuice(2.6, 0);
    ctx.fxBridge.spawnEffect('abyss_gap_rift', endCenter.x, endRiftY + 4, {
      paletteKey: 'gap_violet',
      light: 1.7,
      speedScale: 1.45,
      maxDuration: 0.95,
    });

    // 终点裂隙骤然劈开
    if (!await ctx.timeline.play(64, t => {
      const s = t * 4;
      drawRiftPortal(endCenter.x, endRiftY, t, Math.min(1, t * 1.5), 8 + s * 0.6);
    })) return;
    // 魔王自深渊空间裂隙展开踏出
    if (!await ctx.timeline.play(108, t => {
      const s = t * 6;
      drawRiftPortal(endCenter.x, endRiftY, 1 - t * 0.25, 1, 11 + s * 0.5);
      node.container.scale.set(0.1 + t * 0.9, 1.15 - t * 0.15);
      node.container.alpha = Math.min(1, t * 1.15);
      node.badgeContainer.alpha = Math.min(0.96, t);
      node.offsetY = -(1 - t) * 7;
      node.container.position.set(node.baseX, node.baseY + node.offsetY);
    })) return;
    // 背后深渊空间裂缝迅速拉拢闭合消散
    if (!await ctx.timeline.play(60, t => {
      const s = t * 4;
      drawRiftPortal(endCenter.x, endRiftY, Math.max(0, 0.75 * (1 - t)), 1 - t * 0.85, 16 + s * 0.4);
    })) return;
  } finally {
    if (!node.container.destroyed && ctx.getCurrentState()) {
      node.container.scale.set(1);
      node.container.alpha = 1;
      node.badgeContainer.alpha = 0.96;
      node.offsetY = 0;
      node.container.position.set(node.baseX, node.baseY);
    }
    if (!tearBack.destroyed) tearBack.destroy();
    if (!tearFront.destroyed) tearFront.destroy();
  }
}

/** 钩拉或击退保持受击姿态，飞行者也不能主动振翅。 */
export async function animateForcedSlide(ctx: StageAnimationContext, unitId: string, destination: HexCoord): Promise<void> {
  const node = ctx.unitNodes.get(unitId);
  const state = ctx.getCurrentState();
  if (!node || !state) return;
  const fromX = node.baseX, fromY = node.baseY;
  const end = getFootprintCenterPixel(destination, node.footprint, state.tiles);
  const dx = end.x - fromX, dy = end.y + 4 - fromY;
  setNodeAnim(node, 'hit', 9, false);
  const duration = Math.max(160, Math.min(304, Math.hypot(dx, dy) * 2));
  if (!await ctx.timeline.play(duration, t => {
    const slide = 1 - (1 - t) ** 2.5;
    node.baseX = fromX + dx * slide;
    node.baseY = fromY + dy * slide;
    node.offsetY = -Math.sin(Math.PI * slide) * 6;
    node.shadow.y = -node.offsetY;
    node.container.zIndex = Math.round(node.baseY);
    node.poseFrame = 1.9 * t;
  })) return;
  if (!node.container.destroyed) {
    node.offsetY = node.shadow.y = 0;
    setNodeAnim(node, 'idle');
  }
}

type Point = { x: number; y: number };

// 只在相邻两段的公共端点收圆，首尾仍精确落在格心。逐格经过的游戏事件另外按路程派发。
function followRoad(node: UnitVisualNode, points: Point[], distance: number) {
  const i = Math.min(points.length - 2, Math.floor(distance)), u = distance - i;
  const a = points[i], b = points[i + 1];
  let dx = b.x - a.x, dy = b.y - a.y;
  let x = a.x + dx * u, y = a.y + dy * u;
  const radius = 0.22;
  const j = u < radius ? i : i + 1;
  const toTurn = Math.abs(distance - j);
  if (j > 0 && j < points.length - 1 && toTurn < radius) {
    const before = points[j - 1], pivot = points[j], after = points[j + 1];
    const w = (radius - toTurn) ** 2 / (4 * radius);
    x += (before.x + after.x - 2 * pivot.x) * w;
    y += (before.y + after.y - 2 * pivot.y) * w;
    const blend = (distance - j + radius) / (2 * radius);
    dx = (pivot.x - before.x) * (1 - blend) + (after.x - pivot.x) * blend;
    dy = (pivot.y - before.y) * (1 - blend) + (after.y - pivot.y) * blend;
  }
  if (Math.abs(dx) > 2) node.facing = dx > 0 ? 'right' : 'left';
  node.baseX = x;
  node.baseY = y + 4;
  return dx / Math.max(1, Math.hypot(dx, dy));
}

async function walkRoad(ctx: StageAnimationContext, node: UnitVisualNode, points: Point[], cross: (distance: number) => void) {
  const count = points.length - 1;
  const heavy = node.footprint === '2x2' || node.blueprintId === 'creature_headless_knight';
  const duration = count === 1 ? (heavy ? 245 : 205) : (heavy ? 151 : 127) * count + 62;
  const ramp = Math.min(0.28, 72 / duration);
  const approach = Math.min(0.15, (heavy ? 56 : 42) / duration);
  const stride = count === 1 ? 2 : count;
  const wake = node.wake ??= new TravelWake(node);
  // 行动者或聚焦目标已经置顶，只在普通地面棋子越过前后排时才需要重新排序。
  const sortedByGround = node.container.zIndex === Math.round(node.baseY);
  let lastFoot = -1;
  await ctx.timeline.play(duration, t => {
    const progress = travelProgress(t, ramp);
    const distance = progress * count;
    const heading = followRoad(node, points, distance);
    if (sortedByGround) node.container.zIndex = Math.round(node.baseY);
    cross(distance);
    // 起步压身和最后一次并脚不计入步频。两端的过渡都采样对应支撑脚，奇数步也不换脚。
    const step = stride * Math.max(0, Math.min(1, (t - approach) / (1 - 2 * approach)));
    const contact = Math.floor(step);
    const phase = step - contact;
    const strength = Math.min(1, t / ramp, (1 - t) / ramp);
    if (t >= approach && lastFoot < contact && contact < stride) {
      lastFoot = contact;
      soundEngine.playAtStageX(heavy ? 'move_step_heavy' : 'move_step_light', node.baseX, VIRTUAL_WIDTH,
        { volume: count === 1 && contact === 0 ? 0.58 : 0.88 });
    }
    node.poseFrame = step * 2;
    node.travelWeight = Math.min(1, t / approach, (1 - t) / approach);
    node.modelLayer.rotation = heading * strength * (0.035 + Math.sin(phase * Math.PI * 2) * 0.018);
    node.modelLayer.y = strength * (heavy ? 1.1 : 0.46) * Math.sin(phase * Math.PI * 2);
    wake.foot(phase, node.facing === 'right' ? 1 : -1, (heavy ? 1 : 0.54) * strength);
  });
}

// 起落点的余光留在原地。贴身红光、鬼火和尾迹跟着模型走，隐身及幻象也沿用本体透明度。
function flightShift(ctx: StageAnimationContext, node: UnitVisualNode, point: Point, landing: boolean,
  kind: 'bat' | 'wisp') {
  if (node.isIllusion || node.modelLayer.alpha < 1) return;
  const x = point.x + node.layoutX;
  if (kind === 'bat') {
    ctx.fxBridge.spawnEffect('vampiric_claw_burst', x, point.y - 12, {
      paletteKey: landing ? 'scarlet_moon' : 'crimson_blood', light: 1.55,
      speedScale: 2.1, maxDuration: landing ? 0.36 : 0.29,
    });
  } else {
    ctx.fxBridge.spawnEffect(landing ? 'soul_rise' : 'wisp', x, point.y - (landing ? 10 : 12), {
      paletteKey: landing ? 'abyss_frost' : 'death_nether', light: 1.5,
      speedScale: 1.85, maxDuration: landing ? 0.43 : 0.32,
    });
  }
}

async function flyAcross(ctx: StageAnimationContext, node: UnitVisualNode, start: Point, end: Point,
  count: number, cross: (distance: number) => void) {
  const dx = end.x - start.x, dy = end.y - start.y;
  const plan = flightPlan(node.blueprintId, Math.hypot(dx, dy));
  const wake = node.wake ??= new TravelWake(node);
  const dir = node.facing === 'left' ? -1 : 1;
  const base = node.isIllusion ? 0.24 : 1;
  // 变身以胸口为中心收拢。模型缩到最小、光点最亮时再换轮廓，落地时反向展开。
  const { morph, form } = plan;
  const chest = node.visualHeadHeight * node.spriteScale * 0.51 + 5;
  let landing = false;
  setNodeAnim(node, morph ? 'idle' : 'move');
  node.container.zIndex = Math.max(node.container.zIndex, Math.round(Math.max(start.y, end.y)) + 264);
  soundEngine.playAtStageX('move_fly_whoosh', start.x, VIRTUAL_WIDTH);
  if (form) flightShift(ctx, node, start, false, form);
  await ctx.timeline.play(plan.duration, t => {
    const progress = flightProgress(plan, t);
    const lift = flightLift(plan, t);
    node.baseX = start.x + dx * progress;
    node.baseY = start.y + dy * progress + 4;
    cross(progress * count);
    const edge = Math.min(t, 1 - t);
    if (form) {
      if (!landing && t >= 1 - 2 * morph) {
        landing = true;
        flightShift(ctx, node, end, true, form);
      }
      const state = edge < morph ? 'idle' : 'move';
      if (node.animState !== state) setNodeAnim(node, state);
      // 最窄处借闪光换形，展开后维持完整轮廓。短途第一拍也从扬翼开始。
      const fold = 0.43 * Math.sin(Math.min(2, edge / morph) * Math.PI / 2) ** 2;
      node.modelLayer.scale.set(1 - fold);
      node.modelLayer.position.set(node.layoutX * fold, -chest * fold);
    }
    if (node.animState === 'move') {
      node.poseFrame = flightCycle(plan, t) * 4;
      if (plan.approach) node.travelWeight = Math.min(1, edge / plan.approach);
    }
    node.offsetY = -lift;
    node.shadow.y = node.activeHalo.y = node.baseRing.y = lift;
    const shadow = form ? 1 - (form === 'wisp' ? 0.66 : 0.35) * Math.min(1, edge / morph) : 1;
    node.shadow.alpha = base * shadow * (1 - Math.max(0, lift) * 0.017);
    node.modelLayer.rotation = dir * flightPitch(plan, t);
    wake.fly(plan, t, dx, dy, progress, lift, chest);
  });
}

/** 驱动单位沿路径执行瞬移、飞行或陆地步进演出 */
export async function animateUnitMove(
  ctx: StageAnimationContext,
  unitId: string,
  path: HexCoord[],
  leaveHex?: (hex: HexCoord) => void,
  forcedMovement?: 'push' | 'teleport',
): Promise<void> {
  const node = ctx.unitNodes.get(unitId);
  const state = ctx.getCurrentState();
  if (!node || !state || path.length <= 1) return;
  if (!node.container.visible) {
    const end = getFootprintCenterPixel(path[path.length - 1], node.footprint, state.tiles);
    node.baseX = end.x;
    node.baseY = end.y + 4;
    node.container.position.set(node.baseX, node.baseY);
    if (leaveHex) path.slice(0, -1).forEach(leaveHex);
    return;
  }
  const teleportStyle = creatureTeleportStyles.get(node.blueprintId);
  if (forcedMovement === 'push') {
    if (leaveHex) path.slice(0, -1).forEach(leaveHex);
    return animateForcedSlide(ctx, unitId, path[path.length - 1]);
  }

  // 切换至迈步奔跑/振翅冲刺动作帧！
  const startCenter = getFootprintCenterPixel(path[0], node.footprint, state.tiles);
  const endCenter = getFootprintCenterPixel(path[path.length - 1], node.footprint, state.tiles);
  if (Math.abs(endCenter.x - startCenter.x) > 2) {
    node.facing = endCenter.x >= startCenter.x ? 'right' : 'left';
  }

  const count = path.length - 1;
  const priority = node.container.zIndex - Math.round(node.baseY);
  const badgePriority = node.badgeContainer.zIndex - Math.round(node.baseY);
  let departed = 0;
  const cross = (distance: number) => {
    if (!leaveHex) return;
    const passed = Math.min(count, Math.round(distance));
    while (departed < passed) leaveHex(path[departed++]);
  };
  try {
    // 有限距离瞬移（Teleport）与魔王深渊全图瞬移（Global Teleport）：魔王触发专属三段式「撕裂空间瞬移」！
    if (forcedMovement === 'teleport' || state.units[unitId]?.abilities.teleport || state.units[unitId]?.abilities.globalTeleport) {
      setNodeAnim(node, 'move');
      cross(count);
      const isAbyssTp = Boolean(state.units[unitId]?.abilities.globalTeleport);
      if (isAbyssTp) {
        await animateAbyssSpaceTearTeleport(ctx, node, startCenter, endCenter);
        return;
      }
      if (teleportStyle && !forcedMovement) {
        await teleportStyle(ctx, node, startCenter, endCenter);
        return;
      }
      soundEngine.playAtStageX('spell_orb', startCenter.x, VIRTUAL_WIDTH, { volume: 0.88 });
      ctx.fxBridge.spawnEffect('blink_out', startCenter.x, startCenter.y - 10, {
        paletteKey: 'order_lunar',
        light: 1.5,
        speedScale: 1.65,
        maxDuration: 0.75,
      });
      if (!await ctx.timeline.play(90, t => {
        node.poseFrame = t * 2;
        node.container.alpha = Math.max(0, 1 - t);
        node.offsetY = -t * 5;
        node.container.position.set(node.baseX, node.baseY + node.offsetY);
      })) return;

      node.baseX = endCenter.x;
      node.baseY = endCenter.y + 4;
      node.offsetY = -5;
      node.container.position.set(node.baseX, node.baseY + node.offsetY);
      node.container.zIndex = Math.round(node.baseY);

      soundEngine.playAtStageX('spell_buff', endCenter.x, VIRTUAL_WIDTH, { volume: 0.76 });
      ctx.fxBridge.spawnEffect('blink_in', endCenter.x, endCenter.y - 10, {
        paletteKey: 'order_lunar',
        light: 1.55,
        speedScale: 1.65,
        maxDuration: 0.8,
      });
      if (!await ctx.timeline.play(90, t => {
        node.poseFrame = 2 + t * 2;
        node.container.alpha = Math.min(1, t);
        node.offsetY = -(1 - t) * 5;
        node.container.position.set(node.baseX, node.baseY + node.offsetY);
      })) return;
      node.container.alpha = 1;
      node.offsetY = 0;
      node.container.position.set(node.baseX, node.baseY);
      return;
    }

    if (node.isFloating) {
      await flyAcross(ctx, node, startCenter, endCenter, count, cross);
    } else {
      setNodeAnim(node, 'move');
      const points = path.map(hex => getFootprintCenterPixel(hex, node.footprint, state.tiles));
      await walkRoad(ctx, node, points, cross);
    }
  } finally {
    if (!node.container.destroyed && ctx.getCurrentState() === state) {
      node.wake?.hide();
      node.modelLayer.rotation = 0;
      node.modelLayer.position.set(0);
      node.modelLayer.scale.set(1);
      node.offsetY = node.shadow.y = node.activeHalo.y = node.baseRing.y = 0;
      node.shadow.alpha = node.isIllusion ? 0.24 : 1;
      node.container.zIndex = Math.round(node.baseY) + priority;
      node.badgeContainer.zIndex = Math.round(node.baseY) + badgePriority;
      node.container.position.set(node.baseX, node.baseY);
      setNodeAnim(node, 'idle');
    }
  }
}
