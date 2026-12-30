import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { soundEngine } from '@audio/index';
import { getFootprintHexes, getProjectedHexPolygon, hexKey, hexToPixel, type HexCoord } from '@core/hex';
import type { BattleState } from '@core/types';
import { releasePoint } from './unitNodeRenderer';
import type { SpellVfxChoreography } from '../spellVfxCatalog';
import { STAGE_PROJECTION, VIRTUAL_WIDTH, type StageAnimationContext, type UnitVisualNode } from './types';

type Point = { x: number; y: number };
const TAU = Math.PI * 2;
const phase = (ms: number, start: number, end: number) => Math.max(0, Math.min(1, (ms - start) / (end - start)));

/** 临时图层随本次施法回收。即使掉帧也会经过最后一个关键帧。 */
async function playScene(ctx: StageAnimationContext, state: BattleState, duration: number,
  prepare: (root: Container) => (ms: number) => void) {
  if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return false;
  const root = ctx.projectileLayer.addChild(new Container());
  root.eventMode = 'none';
  try {
    const draw = prepare(root);
    return await ctx.timeline.play(duration, t => {
      if (!root.destroyed && ctx.getCurrentState() === state) draw(t * duration);
    });
  } finally {
    if (!root.destroyed) root.destroy({ children: true, context: true });
  }
}

function glint(g: Graphics, x: number, y: number, w: number, h: number, color: number, alpha: number) {
  const k = Math.min(w, h) * 0.28;
  g.poly([x - w, y, x - k, y - k, x, y - h, x + k, y - k, x + w, y, x + k, y + k, x, y + h, x - k, y + k])
    .fill({ color, alpha });
}

/** 八卦炉的炉盘和八组阴阳爻只绘制一次，点火后仍可在炮口看到轮廓。 */
function makeFurnace() {
  const g = new Graphics();
  g.regularPoly(0, 0, 10, 8).fill(0x45293c).stroke({ color: 0xffd576, width: 1.4 });
  g.circle(0, 0, 4.6).stroke({ color: 0xffae53, width: 1 });
  for (let i = 0; i < 8; i++) {
    const angle = i * TAU / 8;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    for (let j = 0; j < 3; j++) {
      const r = 6 + j * 1.25;
      const line = (a: number, b: number) =>
        g.moveTo(r * dx - a * dy, r * dy + a * dx).lineTo(r * dx - b * dy, r * dy + b * dx);
      if (i & (1 << j)) { line(-1.9, -0.55); line(0.55, 1.9); }
      else line(-1.9, 1.9);
    }
  }
  g.stroke({ color: 0xffeda5, width: 0.7 });
  return g;
}

const sparkBands = [
  { width: 1.23, color: 0x935dff, alpha: 0.28 },
  { width: 1.03, color: 0xfd71bf, alpha: 0.85 },
  { width: 0.84, color: 0x78dbff, alpha: 1 },
  { width: 0.65, color: 0xffdf83, alpha: 1 },
  { width: 0.45, color: 0xffffef, alpha: 1 },
];

/** 五条光带各自复用轮廓坐标，光丝和星芒只改变位姿。 */
function makeBeam(parent: Container) {
  const beam = parent.addChild(new Container());
  beam.visible = false;
  const bands = beam.addChild(new Graphics());
  const steps = 18;
  const layers = sparkBands.map(band => ({ ...band, points: new Array<number>(4 * (steps + 1)) }));
  const strands = Array.from({ length: 13 }, (_, i) => {
    const line = beam.addChild(new Sprite(Texture.WHITE));
    line.tint = 0xfffae5;
    line.alpha = 0.85;
    line.anchor.set(0, 0.5);
    line.height = 1;
    const star = i % 4 === 0 ? beam.addChild(new Graphics().star(0, 0, 5, 3.6, 1.6).fill(0xfff2ad)) : undefined;
    return { line, star, offset: (i % 2 ? 1 : -1) * (0.64 + i % 4 * 0.12) };
  });
  const tip = beam.addChild(new Graphics());

  return (length: number, width: number, ms: number, fade: number, front: number) => {
    beam.visible = length > 0 && fade > 0;
    if (!beam.visible) return;
    beam.alpha = fade;
    bands.clear();
    for (const band of layers) {
      for (let i = 0; i <= steps; i++) {
        const x = length * i / steps;
        const r = width * band.width * (0.23 + 0.77 * Math.min(1, x / 31));
        const wave = x * 0.065 - ms * 0.022 + band.width * 3;
        const first = i * 2, last = band.points.length - first - 2;
        band.points[first] = band.points[last] = x;
        band.points[first + 1] = -r * (1 + 0.08 * Math.sin(wave - 2));
        band.points[last + 1] = r * (1 + 0.08 * Math.sin(wave + 2));
      }
      bands.poly(band.points).fill({ color: band.color, alpha: band.alpha });
    }
    for (let i = 0; i < strands.length; i++) {
      const { line, star, offset } = strands[i];
      const p = (i / strands.length + ms / 670) % 1;
      const x = p * length, y = offset * width * Math.min(1, x / 31);
      const tail = Math.max(0, x - Math.min(20, length * 0.15));
      line.position.set(tail, y);
      line.width = x - tail;
      if (star) {
        star.position.set(x, y);
        star.rotation = p * TAU;
      }
    }
    tip.clear().ellipse(length, 0, Math.max(1, width * 0.34), Math.max(1, width))
      .stroke({ color: 0xfff6ca, width: 1.6, alpha: 1 - front * 0.65 });
  };
}

export function animateMasterSpark(ctx: StageAnimationContext, state: BattleState, caster: UnitVisualNode,
  cells: HexCoord[], hitIds: string[], onHit: (id: string) => void) {
  const height = caster.visualHeadHeight * caster.spriteScale * 0.46;
  const project = (h: HexCoord) => hexToPixel(h, STAGE_PROJECTION, state.tiles[hexKey(h)]?.elevation ?? 1);
  const tips = cells.slice(-2).map(project);
  const end = tips.length ? {
    x: tips.reduce((v, p) => v + p.x, 0) / tips.length,
    y: tips.reduce((v, p) => v + p.y, 0) / tips.length,
  } : { x: caster.baseX + (caster.facing === 'right' ? 10 : -10), y: caster.baseY };
  // 模型悬在棋格上方。让炮口跟随执炉的手，射流远端仍对准双列落点。
  const muzzle = releasePoint(caster) ?? { x: caster.baseX + caster.layoutX + (caster.facing === 'right' ? 6 : -6) * caster.spriteScale,
    y: caster.baseY - height + caster.bodySprite.y };
  const lift = caster.baseY - 4 - muzzle.y;
  const angle = Math.atan2(end.y - lift - muzzle.y, end.x - muzzle.x);
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const along = (p: Point) => (p.x - muzzle.x) * dx + (p.y - lift - muzzle.y) * dy;
  const across = (p: Point) => -(p.x - muzzle.x) * dy + (p.y - lift - muzzle.y) * dx;
  const vertices = cells.flatMap(h => getProjectedHexPolygon(h, STAGE_PROJECTION, state.tiles[hexKey(h)]?.elevation ?? 1));
  const reach = Math.max(0, ...vertices.map(along));
  const halfWidth = Math.max(5, Math.min(21, (Math.max(0, ...vertices.map(across)) - Math.min(0, ...vertices.map(across))) / 2));
  const keys = new Set(cells.map(hexKey));
  const hits = hitIds.flatMap(id => {
    const u = state.units[id];
    if (!u || !ctx.unitNodes.get(id)?.container.visible) return [];
    const contact = getFootprintHexes(u.pos, u.footprint).filter(h => keys.has(hexKey(h))).map(h => along(project(h)));
    return [{ id, distance: Math.max(0, Math.min(reach, ...contact)) }];
  }).sort((a, b) => a.distance - b.distance);
  return playScene(ctx, state, 1040, root => {
    root.position.set(muzzle.x, muzzle.y);
    root.rotation = angle;
    const furnace = root.addChild(makeFurnace());
    const drawBeam = makeBeam(root);
    const light = root.addChild(new Graphics());
    let nextHit = 0, fired = false;
    soundEngine.playAtStageX('spellcard_master_spark', muzzle.x, VIRTUAL_WIDTH);
    return ms => {
      // 悬浮时炉盘贴着持炉手，射流远端保持在原来的双列中心。
      const hand = releasePoint(caster);
      if (hand) {
        root.position.set(hand.x, hand.y);
        root.rotation = Math.atan2(end.y - lift - hand.y, end.x - hand.x);
      }
      const charge = phase(ms, 0, 210), fade = 1 - phase(ms, 780, 1040);
      const front = phase(ms, 210, 415);
      const length = reach * (1 - (1 - front) ** 2);
      const width = halfWidth * (0.65 + 0.35 * phase(ms, 210, 295)) * fade;
      furnace.scale.set(0.5 + charge * 0.65);
      furnace.rotation = charge * 1.5 + ms * 0.001;
      furnace.alpha = Math.min(1, ms / 55, fade);
      light.clear();
      if (ms < 210) {
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + charge * 1.7;
          const radius = 3 + (1 - charge) * (16 + i % 5 * 3);
          glint(light, Math.cos(a) * radius, Math.sin(a) * radius, 2.5, 1.5, i % 2 ? 0xffdc81 : 0xa8edff, charge);
        }
      } else {
        if (!fired) { fired = true; ctx.triggerImpactJuice(6.4, 0); }
        drawBeam(length, width, ms, fade, front);
        while (nextHit < hits.length && hits[nextHit].distance <= length) onHit(hits[nextHit++].id);
      }
      glint(light, 0, 0, 3 + charge * 9, 3 + charge * 5, 0xfff2b2, charge * fade);
    };
  });
}

const orbitTilts = [-0.82, 0.24, 1.12];

export function animateDisintegration(ctx: StageAnimationContext, state: BattleState, origin: Point, target: Point,
  radius: number, erased: boolean, choreo: SpellVfxChoreography, onImpact: () => void) {
  return playScene(ctx, state, 920, root => {
    root.position.set(target.x, target.y);
    const beam = root.addChild(new Graphics());
    const orbits = orbitTilts.map(tilt => {
      const ring = root.addChild(new Graphics());
      ring.ellipse(0, 0, radius, radius * 0.34).stroke({ color: 0xb987f7, width: 1 });
      glint(ring, radius, 0, 2.7, 1.8, 0xffe2ff, 1);
      ring.rotation = tilt;
      return ring;
    });
    const core = root.addChild(new Graphics());
    const ox = origin.x - target.x, oy = origin.y - target.y;
    let struck = false;
    soundEngine.playAtStageX('shot_dark_orb', origin.x, VIRTUAL_WIDTH, { volume: 0.7 });
    return ms => {
      const arrival = phase(ms, 70, 215), implosion = phase(ms, 280, 450), burst = phase(ms, 450, 920);
      beam.clear();
      core.clear();
      if (arrival > 0 && ms < 465) {
        const tail = phase(ms, 240, 465);
        for (const [color, width] of [[0x79359a, 4], [0xc19aff, 1.7], [0xf9ebff, 0.7]]) {
          beam.moveTo(ox * (1 - tail), oy * (1 - tail)).lineTo(ox * (1 - arrival), oy * (1 - arrival))
            .stroke({ color, width, alpha: 1 - tail });
        }
      }
      for (const [i, ring] of orbits.entries()) {
        const open = phase(ms, 110 + i * 35, 245 + i * 22);
        ring.scale.set(Math.max(0.001, open * (1 - implosion ** 2)));
        ring.rotation = orbitTilts[i] + (i % 2 ? -1 : 1) * (ms * 0.0013 + implosion * 0.8);
        ring.alpha = open * (1 - implosion);
      }
      if (ms >= 185 && ms < 450) {
        const r = 1 + radius * 0.43 * phase(ms, 185, 285) * (1 - implosion ** 2);
        core.circle(0, 0, r).fill(0x161025).stroke({ color: 0xffbeff, width: 1.3 });
        for (let i = 0; i < 13; i++) {
          const p = (i / 13 + ms / 430) % 1;
          const a = i * 2.4 + p;
          const d = r + (1 - p) * radius * (1 - implosion);
          core.rect(Math.cos(a) * d, Math.sin(a) * d, 1.8, 1.8).fill({ color: 0xcdb0ff, alpha: p });
        }
      }
      if (ms < 450) return;
      if (!struck) {
        struck = true;
        soundEngine.playAtStageX(choreo.sound, target.x, VIRTUAL_WIDTH);
        ctx.triggerImpactJuice(choreo.shake, choreo.hitStop ?? 0.05);
        if (erased) ctx.fxBridge.spawnEffect(choreo.impactFx, target.x, target.y, {
          paletteKey: choreo.impactPalette, light: choreo.light, speedScale: 1.6, maxDuration: 0.48,
        });
        onImpact();
      }
      const expansion = 1 - (1 - burst) ** 3;
      const radiusNow = radius * (0.16 + expansion * (erased ? 1.22 : 0.88));
      const flash = 1 - phase(ms, 450, 565);
      core.circle(0, 0, radiusNow * 0.68).fill({ color: 0x21112e, alpha: 0.66 * (1 - burst) });
      for (let i = 0; i < (erased ? 18 : 12); i++) {
        const a = i * 2.4, dx = Math.cos(a), dy = Math.sin(a);
        const d = radiusNow * (0.55 + i % 4 * 0.2);
        const x = dx * d, y = dy * d;
        const tip = (2.5 + i % 4) * (1 - burst);
        if (flash > 0) core.moveTo(0, 0).lineTo(x * 0.45 - dy * 2, y * 0.45 + dx * 2).lineTo(x, y)
          .stroke({ color: 0xe7c1ff, width: 1.2, alpha: flash });
        core.poly([x + dx * tip, y + dy * tip, x - dy * tip * 0.43, y + dx * tip * 0.43,
          x - dx * tip * 1.7, y - dy * tip * 1.7]).fill({ color: i % 3 ? 0xbd86fa : 0xe4f6ff, alpha: 1 - burst });
      }
      glint(core, 0, 0, radius * (0.13 + 1.35 * flash), radius * (0.1 + 0.8 * flash), 0xfff1ff, 1 - burst);
    };
  });
}
