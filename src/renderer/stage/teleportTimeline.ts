import { Container } from 'pixi.js';
import { soundEngine } from '@audio/index';
import type { CombatSoundId } from '@audio/sfx/types';
import { sleep } from './geometry';
import { VIRTUAL_WIDTH, type StageAnimationContext, type UnitVisualNode } from './types';

export type Point = { x: number; y: number };
export type TeleportAnimation = (ctx: StageAnimationContext, node: UnitVisualNode, start: Point, end: Point) => Promise<void>;
export const progress = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const ease = (t: number) => t * t * (3 - 2 * t);

export interface TeleportScene {
  root: Container;
  node: UnitVisualNode;
  dx: number;
  dy: number;
  scale: number;
}

interface Choreography {
  duration: number;
  relocateAt: number;
  arriveSoundAt: number;
  depart: CombatSoundId;
  arrive: CombatSoundId;
  impact?: { at: number; strength: number };
  prepare: (scene: TeleportScene) => (t: number) => number;
}

/** 起点和落点共用一条时间轴，原地余迹能与异地现身重叠。 */
export async function runTeleport(ctx: StageAnimationContext, node: UnitVisualNode, start: Point, end: Point, sequence: Choreography) {
  const root = ctx.projectileLayer.addChild(new Container());
  const scale = Math.max(0.8, Math.min(1.35, node.visualHeadHeight * node.spriteScale / 37));
  root.position.set(start.x, start.y + 4);
  root.scale.set(scale);
  const unitAlpha = node.container.alpha, badgeAlpha = node.badgeContainer.alpha;
  let moved = false, arrivalSound = false, impact = false;
  try {
    const draw = sequence.prepare({ root, node, scale, dx: (end.x - start.x) / scale, dy: (end.y - start.y) / scale });
    soundEngine.playAtStageX(sequence.depart, start.x, VIRTUAL_WIDTH);
    const began = performance.now();
    while (!root.destroyed && !node.container.destroyed) {
      const t = progress(performance.now() - began, 0, sequence.duration);
      if (!moved && t >= sequence.relocateAt) {
        moved = true;
        const depth = Math.round(end.y + 4) - Math.round(node.baseY);
        node.baseX = end.x;
        node.baseY = end.y + 4;
        node.container.position.set(node.baseX, node.baseY);
        node.container.zIndex += depth;
        node.badgeContainer.zIndex += depth;
      }
      if (!arrivalSound && t >= sequence.arriveSoundAt) {
        arrivalSound = true;
        soundEngine.playAtStageX(sequence.arrive, end.x, VIRTUAL_WIDTH);
      }
      if (!impact && sequence.impact && t >= sequence.impact.at) {
        impact = true;
        ctx.triggerImpactJuice(sequence.impact.strength, 0);
      }
      const visibility = draw(t);
      node.container.alpha = unitAlpha * visibility;
      node.badgeContainer.alpha = badgeAlpha * visibility;
      if (t >= 1) break;
      await sleep(16);
    }
  } finally {
    if (!root.destroyed) root.destroy({ children: true });
    if (!node.container.destroyed) {
      node.modelLayer.position.set(0, 0);
      node.modelLayer.scale.set(1, 1);
      node.container.alpha = unitAlpha;
      node.badgeContainer.alpha = badgeAlpha;
    }
  }
}
