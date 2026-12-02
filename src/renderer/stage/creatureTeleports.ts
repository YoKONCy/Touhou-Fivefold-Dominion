import { Container, Graphics, Sprite } from 'pixi.js';
import { soundEngine } from '@audio/index';
import type { CombatSoundId } from '@audio/sfx/types';
import { sleep } from './geometry';
import { VIRTUAL_WIDTH, type StageAnimationContext, type UnitVisualNode } from './types';

type Point = { x: number; y: number };
type Phase = { arriving: boolean; t: number; ink: Graphics; node: UnitVisualNode; echoes: Sprite[] };
type TeleportStyle = {
  depart: CombatSoundId; arrive: CombatSoundId;
  departMs: number; arriveMs: number;
  echoes?: readonly number[];
  draw: (phase: Phase) => number;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

function drawVerdict({ arriving, t, ink, node }: Phase) {
  const shut = arriving ? 1 - smooth(t / 0.78) : smooth(t / 0.76);
  const opacity = arriving ? 1 - smooth((t - 0.48) / 0.52) : smooth(t / 0.48);
  const red = 0xc8383c, gold = 0xffcd77;
  for (const side of [-1, 1]) {
    const x = side * (1 - shut) * 20;
    // 两扇玄漆门相合时，门缝和门楣连成一道朱线。
    ink.poly([x, 0, x + side * 12, -3, x + side * 12, -40, x, -36])
      .fill({ color: 0x231621, alpha: opacity * 0.96 }).stroke({ width: 1.3, color: red, alpha: opacity });
    ink.moveTo(x + side * 3, -3).lineTo(x + side * 3, -34).lineTo(x + side * 11, -37)
      .stroke({ width: 1, color: gold, alpha: opacity * 0.8 });
    ink.circle(x + side * 5, -17, 1.4).stroke({ width: 1, color: gold, alpha: opacity });
  }

  // 矩形判印以篆笔写出“令”，落印的朱砂溅在地面。
  const stamp = arriving ? 1 - smooth(t / 0.72) : smooth((t - 0.45) / 0.5);
  const y = -21 + (arriving ? smooth(t / 0.45) * 17 : (1 - stamp) * -8);
  ink.rect(-7, y - 8, 14, 16).fill({ color: 0xa52c36, alpha: stamp })
    .stroke({ width: 1.4, color: gold, alpha: stamp });
  ink.moveTo(-5, y - 1).lineTo(0, y - 6).lineTo(5, y - 1)
    .moveTo(-1, y - 2).lineTo(1, y).moveTo(-4, y + 1).lineTo(3, y + 1)
    .lineTo(0, y + 4).lineTo(1, y + 6).stroke({ width: 1.25, color: 0xffe9af, alpha: stamp });
  if (arriving) {
    const spread = smooth(t / 0.7);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, r = (14 + i % 4 * 4) * spread;
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.31;
      ink.moveTo(x * 0.7, z * 0.7).lineTo(x, z).stroke({ width: 2.3 - (i % 3) * 0.45, color: red, alpha: 1 - t });
    }
  }
  node.modelLayer.scale.set(1 - shut * 0.3, 1 - shut * 0.08);
  return 1 - smooth((shut - 0.22) / 0.75);
}

function drawHexFold({ arriving, t, ink, node }: Phase) {
  const fold = arriving ? 1 - smooth(t / 0.74) : smooth(t / 0.92);
  const light = arriving ? 1 - smooth((t - 0.32) / 0.68) : smooth(t / 0.32);
  const axisY = -19;
  // 双三角反向套印，六瓣晶面绕中心收折；镜面接缝在咬合时短促错位。
  for (let ring = 0; ring < 2; ring++) {
    const radius = (ring ? 15 : 25) * (1 - fold * 0.75);
    const angle = (ring ? -1 : 1) * (fold * 1.2 + Math.PI / 2);
    const corners: number[] = [];
    for (let i = 0; i < 3; i++) {
      const a = angle + i * 2 * Math.PI / 3;
      corners.push(Math.cos(a) * radius, axisY + Math.sin(a) * radius);
    }
    ink.poly(corners).stroke({ width: ring ? 1 : 1.7, color: ring ? 0xffdec4 : 0xde8bff, alpha: light });
  }
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + fold * 0.82;
    const dx = Math.cos(a), dy = Math.sin(a);
    const r = 27 - 22 * fold, x = dx * r, y = axisY + dy * r;
    ink.poly([x + dy * 3, y - dx * 3, x + dx * 7, y + dy * 7, x - dy * 2, y + dx * 2, x - dx * 6, y - dy * 6])
      .fill({ color: i % 2 ? 0x782ee6 : 0xcd66ef, alpha: light * 0.78 })
      .stroke({ color: 0xf6cdff, width: 0.8, alpha: light });
  }
  const snap = Math.sin(fold * Math.PI);
  for (let i = 0; i < 3; i++) {
    const sign = i % 2 ? -1 : 1, y = axisY - 7 + i * 7;
    ink.moveTo(sign * 4, y).lineTo(sign * (8 + snap * (8 + i * 2)), y)
      .lineTo(sign * (11 + snap * (8 + i * 2)), y - 3).stroke({ color: 0xffedff, width: 1.4, alpha: snap * light });
  }
  node.modelLayer.x = Math.round(Math.sin(fold * Math.PI * 4) * snap * 4);
  node.modelLayer.scale.set(1 - fold * 0.85, 1 + snap * 0.12);
  return 1 - smooth((fold - 0.43) / 0.31);
}

function drawMoonReflection({ arriving, t, ink, node, echoes }: Phase) {
  const veil = arriving ? 1 - smooth(t) : smooth(t);
  const light = arriving ? 1 - smooth((t - 0.4) / 0.6) : smooth(t / 0.48);
  const drift = Math.sin(t * Math.PI), sign = node.facing === 'right' ? 1 : -1;
  node.modelLayer.position.set(sign * veil * 3, -veil * 7);
  echoes.forEach((echo, i) => {
    const side = i ? 1 : -1;
    echo.position.set(node.bodySprite.x + side * (5 + i * 4) * drift,
      node.bodySprite.y - veil * 7 - (2 + i * 2) * drift);
    echo.alpha = drift * (i ? 0.31 : 0.45);
  });

  // 月牙沿水面斜升，双弧之间的细面形成月刃。现身时月影沉入脚下。
  const x = sign * (veil - 0.5) * 10, y = -19 - veil * 4;
  ink.moveTo(x - 12, y - 14).bezierCurveTo(x - 17, y + 8, x + 3, y + 19, x + 17, y + 4)
    .bezierCurveTo(x + 5, y + 25, x - 22, y + 12, x - 12, y - 14)
    .fill({ color: 0xdffaff, alpha: light * 0.92 });
  for (let i = 0; i < 3; i++) {
    const wave = clamp((t - i * 0.16) / 0.68);
    if (wave <= 0 || wave >= 1) continue;
    const r = 4 + wave * (19 + i * 2);
    ink.ellipse(0, 1, r, r * 0.27).stroke({ width: 1, color: i === 1 ? 0xcdbdff : 0x97dff5,
      alpha: Math.sin(Math.PI * wave) * 0.73 });
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + veil * 0.5;
    const sx = x + Math.cos(a) * (14 + i), sy = y + Math.sin(a) * 13 - veil * i;
    const r = 0.6 + 1.1 * Math.sin((i + t) * 2.2) ** 2;
    ink.poly([sx, sy - r * 1.5, sx + r, sy, sx, sy + r * 1.5, sx - r, sy])
      .fill({ color: 0xe7e4ff, alpha: light * 0.83 });
  }
  return 1 - veil;
}

export const creatureTeleportStyles = new Map<string, TeleportStyle>([
  ['creature_yama', { depart: 'move_yama_depart', arrive: 'move_yama_arrive', departMs: 210, arriveMs: 255, draw: drawVerdict }],
  ['creature_arcane_hexer', { depart: 'move_hexer_depart', arrive: 'move_hexer_arrive', departMs: 165, arriveMs: 200, draw: drawHexFold }],
  ['creature_lunar_genie', { depart: 'move_lunar_depart', arrive: 'move_lunar_arrive', departMs: 245, arriveMs: 295,
    echoes: [0xabebff, 0xc5adff], draw: drawMoonReflection }],
]);

export async function playCreatureTeleport(ctx: StageAnimationContext, node: UnitVisualNode, start: Point, end: Point, style: TeleportStyle) {
  const layer = ctx.projectileLayer.addChild(new Container());
  const body = node.bodySprite;
  const echoes = (style.echoes ?? []).map(tint => {
    const sprite = layer.addChild(new Sprite(body.texture));
    sprite.anchor.copyFrom(body.anchor);
    sprite.scale.copyFrom(body.scale);
    sprite.tint = tint;
    sprite.blendMode = 'add';
    return sprite;
  });
  const ink = layer.addChild(new Graphics());
  ink.scale.set(Math.max(0.8, Math.min(1.35, node.visualHeadHeight * node.spriteScale / 37)));
  const unitAlpha = node.container.alpha, badgeAlpha = node.badgeContainer.alpha;
  try {
    for (const arriving of [false, true]) {
      if (node.container.destroyed || layer.destroyed) return;
      const center = arriving ? end : start;
      const depthChange = Math.round(center.y + 4) - Math.round(node.baseY);
      node.baseX = center.x;
      node.baseY = center.y + 4;
      node.container.position.set(node.baseX, node.baseY);
      node.container.zIndex += depthChange;
      node.badgeContainer.zIndex += depthChange;
      layer.position.set(node.baseX, node.baseY);
      soundEngine.playAtStageX(arriving ? style.arrive : style.depart, center.x, VIRTUAL_WIDTH);
      const duration = arriving ? style.arriveMs : style.departMs;
      const began = performance.now();
      let t = 0;
      while (!node.container.destroyed && !layer.destroyed) {
        ink.clear();
        const visibility = style.draw({ arriving, t, ink, node, echoes });
        node.container.alpha = unitAlpha * visibility;
        node.badgeContainer.alpha = badgeAlpha * visibility;
        if (t >= 1) break;
        await sleep(16);
        t = clamp((performance.now() - began) / duration);
      }
    }
  } finally {
    if (!layer.destroyed) layer.destroy({ children: true });
    if (!node.container.destroyed) {
      node.modelLayer.position.set(0, 0);
      node.modelLayer.scale.set(1, 1);
      node.container.alpha = unitAlpha;
      node.badgeContainer.alpha = badgeAlpha;
    }
  }
}
