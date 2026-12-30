import { Container, Graphics, Sprite } from 'pixi.js';
import { soundEngine } from '@audio/index';
import { hexKey, hexToPixel, type HexCoord } from '@core/hex';
import type { BattleState } from '@core/types';
import { bareSteedSpec, mountedKnightSpec, saddleRiderSpecs } from '../sprites/death/headlessKnight';
import { horseLayer, knightSpec, riderLayers } from '../sprites/dot/knight';
import { activeModel } from '../sprites/modelEdition';
import { buildPoseSequence, canvasToNearestTexture, renderRigFrameToCanvas } from '../sprites/voxel/painter';
import type { SpriteRigSpec } from '../voxelSprites';
import { STAGE_PROJECTION, VIRTUAL_WIDTH, type StageAnimationContext, type UnitVisualNode } from './types';
import { bindUnitModel, setNodeAnim } from './unitNodeRenderer';

function bakeMountLayers(dot: boolean) {
  const riders = dot ? riderLayers : saddleRiderSpecs;
  const horseSpec = dot ? horseLayer : bareSteedSpec;
  const bake = (spec: SpriteRigSpec, pose = (spec.poses?.idle ?? buildPoseSequence('idle'))[0]) =>
    canvasToNearestTexture(renderRigFrameToCanvas(spec, pose, false, 'body'));
  const horse = horseSpec(0);
  return {
    standing: bake(riders.standing), stirrup: bake(riders.stirrup),
    vault: bake(riders.vault), seated: bake(riders.seated),
    unseated: bake(riders.unseated), braced: bake(riders.braced),
    horse: bake(horse), stride: (horse.poses?.move ?? buildPoseSequence('move')).map(pose => bake(horse, pose)),
    buckling: bake(horseSpec(0.5)), fallen: bake(horseSpec(1)),
  };
}

const layers = new Map<boolean, ReturnType<typeof bakeMountLayers>>();
function phase(t: number, from: number, to: number) {
  const p = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return p * p * (3 - 2 * p);
}

/** 骑士与冥驹分层表演，地面占位与状态托盘固定在原格。 */
export async function animateKnightMount(
  ctx: StageAnimationContext, state: BattleState, node: UnitVisualNode, corpseHex?: HexCoord,
) {
  if (node.container.destroyed || !node.container.visible) return;
  const mounting = corpseHex !== undefined;
  const dot = activeModel('creature_headless_knight', mountedKnightSpec) === knightSpec;
  const textures = layers.get(dot) ?? bakeMountLayers(dot);
  layers.set(dot, textures);
  const root = node.container.addChild(new Container());
  const wisps = root.addChild(new Graphics());
  const horse = root.addChild(new Sprite(textures.horse));
  const rider = root.addChild(new Sprite(mounting ? textures.standing : textures.seated));
  // 原画统一向右，转身只镜像人马，不反转棋子为相邻单位让出的横向距离。
  horse.anchor.set(node.baked.anchorX, node.baked.anchorY);
  rider.anchor.copyFrom(horse.anchor);
  root.x = node.layoutX;
  const scale = node.bodySprite.scale.x;
  const dir = node.facing === 'right' ? 1 : -1;
  root.scale.set(scale * dir, scale);
  root.alpha = node.modelLayer.alpha;
  if (node.isIllusion) { root.alpha *= 0.55; root.tint = 0x9cf3ff; }
  const corpse = corpseHex && hexToPixel(corpseHex, STAGE_PROJECTION, state.tiles[hexKey(corpseHex)]?.elevation ?? 1);
  const fromX = corpse ? (corpse.x - node.baseX - root.x) / (scale * dir) : 0;
  const fromY = corpse ? (corpse.y - node.baseY) / scale : 0;
  const wasVisible = node.modelLayer.visible;
  node.modelLayer.visible = false;
  let contact = false;
  let completed = false;
  try {
    if (corpse) {
      ctx.fxBridge.spawnEffect('soul_rise', corpse.x, corpse.y, { paletteKey: 'death_nether', maxDuration: 0.5, light: 0.8 });
    }
    const duration = mounting ? 820 : 650;
    completed = await ctx.timeline.play(duration, t => {
      if (root.destroyed || node.container.destroyed || ctx.getCurrentState() !== state) return;
      wisps.clear();
      if (mounting) {
        const gather = phase(t, 0, 0.36), arrive = phase(t, 0.16, 0.59);
        const spring = phase(t, 0.36, 0.72), sit = phase(t, 0.71, 0.91);
        horse.texture = t < 0.55 ? textures.stride[Math.floor(arrive * (textures.stride.length - 1))] : textures.horse;
        horse.alpha = phase(t, 0.14, 0.44);
        horse.x = -23 * (1 - arrive);
        horse.y = -2 * Math.abs(Math.sin(arrive * Math.PI * 2)) + 2 * Math.sin(sit * Math.PI);
        rider.texture = t < 0.26 ? textures.standing : t < 0.49 ? textures.stirrup : t < 0.72 ? textures.vault : textures.seated;
        rider.x = -6 * Math.sin(spring * Math.PI);
        rider.y = -9 * Math.sin(spring * Math.PI) + 2 * Math.sin(sit * Math.PI);
        rider.rotation = -0.14 * Math.sin(spring * Math.PI) + 0.06 * Math.sin(sit * Math.PI);
        // 幽火从实际消耗的残骸抽出，在骑士身侧凝成马形。
        for (let i = 0; i < 6 && t < 0.5; i++) {
          const p = phase(t, i * 0.018, 0.36 + i * 0.018);
          const arc = Math.sin(Math.PI * p);
          const x = fromX + (-23 - fromX) * p + arc * Math.sin(i * 2.4) * 6;
          const y = fromY * (1 - p) - 10 * p - arc * (8 + i * 2);
          wisps.rect(x, y, 2, 3).fill({ color: i % 2 ? 0x61e3d7 : 0xb5b1eb, alpha: arc * (1 - gather * 0.3) });
        }
      } else {
        const stumble = phase(t, 0, 0.34), collapse = phase(t, 0.22, 0.67);
        const fall = phase(t, 0.15, 0.55), settle = phase(t, 0.61, 0.96);
        horse.texture = t < 0.12 ? textures.horse : t < 0.34 ? textures.buckling : textures.fallen;
        horse.position.set(5 * stumble + 3 * collapse, 2 * collapse);
        horse.rotation = 0.1 * stumble;
        horse.alpha = 1 - phase(t, 0.26, 0.72);
        rider.texture = t < 0.09 ? textures.seated : t < 0.43 ? textures.unseated : t < 0.78 ? textures.braced : textures.standing;
        rider.x = -9 * fall * (1 - settle);
        rider.y = -8 * Math.sin(fall * Math.PI);
        rider.rotation = -0.18 * Math.sin(fall * Math.PI) + 0.06 * fall * (1 - settle);
        for (let i = 0; i < 8; i++) {
          const p = phase(t, 0.25 + i * 0.02, 0.78 + i * 0.02);
          const x = (i - 3) * 5 - 9 * p, y = -6 - 20 * p - Math.sin(i) * 4;
          wisps.rect(x, y, 2, 3).fill({ color: i % 2 ? 0x68cfc5 : 0x9b8ec0, alpha: Math.sin(p * Math.PI) * 0.8 });
        }
      }
      if (!contact && t >= (mounting ? 0.72 : 0.55)) {
        contact = true;
        soundEngine.playAtStageX('move_step_heavy', node.baseX, VIRTUAL_WIDTH, { volume: mounting ? 0.38 : 0.55 });
      }
    });
  } finally {
    if (!root.destroyed) root.destroy({ children: true });
    if (!node.modelLayer.destroyed && ctx.getCurrentState() === state) {
      node.modelLayer.visible = wasVisible;
      if (completed) {
        bindUnitModel(node, mounting ? 'creature_headless_knight' : 'creature_headless_knight_dismounted');
        setNodeAnim(node, 'idle');
      }
    }
  }
}
