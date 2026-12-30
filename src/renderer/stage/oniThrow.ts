import { Graphics } from 'pixi.js';
import { soundEngine } from '@audio/index';
import type { BattleState, CombatEvent } from '@core/types';
import { formatBattleSpellTitle } from '@core/spells/titles';
import { getFootprintCenterPixel } from './geometry';
import { VIRTUAL_WIDTH, type StageAnimationContext } from './types';
import { setNodeAnim } from './unitNodeRenderer';

const RELEASE_MS = 450;
const IMPACT_MS = 675;
const END_MS = IMPACT_MS + 390;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 贴地的裂纹与尘浪沿投影平面扩开，角砾另走抛物线。 */
function drawGroundImpact(ground: Graphics, debris: Graphics, x: number, y: number, t: number) {
  const fade = 1 - t;
  const spread = 1 - fade ** 3;
  ground.ellipse(x, y, 13 + 16 * spread, 4 + 5 * spread).fill({ color: 0x30262a, alpha: 0.48 * fade });
  ground.ellipse(x, y, 7 + 29 * spread, 3 + 11 * spread)
    .stroke({ width: 3 * fade + 0.5, color: 0xd9b27d, alpha: 0.8 * fade });
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const dx = Math.cos(angle), dy = Math.sin(angle) * 0.4;
    const radius = (17 + i % 4 * 4) * Math.min(1, t * 7 + 0.15);
    const kink = i % 2 === 0 ? 2.5 : -2.5;
    ground.moveTo(x + dx * 3, y + dy * 3)
      .lineTo(x + dx * radius * 0.58 - dy * kink, y + dy * radius * 0.58 + dx * kink)
      .lineTo(x + dx * radius, y + dy * radius)
      .stroke({ width: 1.4, color: 0x291e24, alpha: Math.min(1, fade * 2) });

    const distance = (15 + i % 4 * 5) * spread;
    const px = x + dx * distance, py = y + dy * distance;
    const dust = (2.5 + i % 3) * spread;
    ground.ellipse(px, py, dust * 1.4, dust * 0.65).fill({ color: 0xb49879, alpha: 0.76 * fade });
    const flight = clamp(t * (1.2 + i % 3 * 0.15));
    const stoneY = py - 4 * flight * (1 - flight) * (7 + i % 4 * 5);
    const size = 1.3 + i % 3 * 0.45;
    debris.poly([px - size, stoneY, px, stoneY - size * 1.5, px + size, stoneY - 0.4, px + 0.5, stoneY + size])
      .fill({ color: 0x65534c, alpha: Math.min(1, fade * 3) });
    debris.moveTo(px - size, stoneY).lineTo(px, stoneY - size * 1.5)
      .stroke({ width: 1, color: 0xe3c598, alpha: Math.min(1, fade * 3) });
  }
  if (t < 0.13) {
    debris.ellipse(x, y - 1, 12 * (1 - t), 3).fill({ color: 0xffe1a3, alpha: 1 - t / 0.13 });
  }
}

export async function animateOniThrow(
  ctx: StageAnimationContext, state: BattleState, ev: Extract<CombatEvent, { type: 'SPELL_CAST' }>, onImpact: () => void,
) {
  const carrier = ctx.unitNodes.get(ev.casterId);
  const displacement = ev.displacedUnits?.[0];
  const target = displacement && ctx.unitNodes.get(displacement.unitId);
  const impact = getFootprintCenterPixel(ev.targetHex, '1x1', state.tiles);
  const strikeGround = () => {
    soundEngine.playAtStageX('oni_throw_impact', impact.x, VIRTUAL_WIDTH);
    ctx.triggerImpactJuice(5.8, 0.055);
    onImpact();
  };
  if (!carrier || !target || !displacement) {
    strikeGround();
    return;
  }

  const origin = ev.originHex ? getFootprintCenterPixel(ev.originHex, target.footprint, state.tiles)
    : { x: target.baseX, y: target.baseY - 4 };
  const landing = getFootprintCenterPixel(displacement.to, target.footprint, state.tiles);
  const grabSide = Math.sign(origin.x - carrier.baseX) || (carrier.facing === 'right' ? 1 : -1);
  const slamSide = Math.sign(landing.x - carrier.baseX) || grabSide;
  const shoulderX = carrier.baseX + carrier.layoutX + grabSide * 5 * carrier.spriteScale;
  const liftHeight = carrier.visualHeadHeight * carrier.spriteScale * 0.87;
  const halfHeight = target.visualHeadHeight * target.spriteScale * 0.48;
  const ground = ctx.unitLayer.addChild(new Graphics());
  ground.zIndex = -10000;
  const air = ctx.projectileLayer.addChild(new Graphics());
  const depth = target.container.zIndex, badgeAlpha = target.badgeContainer.alpha;
  target.container.zIndex = Math.max(depth, carrier.container.zIndex + 1);
  target.modelLayer.pivot.set(target.layoutX, -halfHeight);
  carrier.facing = grabSide > 0 ? 'right' : 'left';
  setNodeAnim(carrier, 'throw', 0, false);
  setNodeAnim(target, 'hit', 8, false);
  ctx.spawnFloatingText(carrier.baseX, carrier.baseY - liftHeight - 10, formatBattleSpellTitle(ev.spellName), '#ffe885');
  soundEngine.playAtStageX('oni_throw_lift', carrier.baseX, VIRTUAL_WIDTH);
  let released = false, landed = false;
  try {
    await ctx.timeline.play(END_MS, t => {
      if (ctx.getCurrentState() !== state || air.destroyed || ground.destroyed ||
          target.container.destroyed || carrier.container.destroyed) return;
      const elapsed = END_MS * t;
      const grip = smooth(clamp(elapsed / 135));
      const heave = smooth(clamp((elapsed - 135) / 225));
      const flight = clamp((elapsed - RELEASE_MS) / (IMPACT_MS - RELEASE_MS));
      const drop = flight * flight;
      const impactT = clamp((elapsed - IMPACT_MS) / (END_MS - IMPACT_MS));
      const recovery = smooth(clamp((elapsed - IMPACT_MS - 55) / 195));
      if (!released && elapsed >= RELEASE_MS) {
        released = true;
        carrier.facing = slamSide > 0 ? 'right' : 'left';
        soundEngine.playAtStageX('oni_throw_swing', shoulderX, VIRTUAL_WIDTH);
      }
      // 抓取、起身、过顶、松手、砸落和回身共用原有事件时钟，切换旧稿时回退到四帧挥击。
      const clips = carrier.baked.animations[carrier.facing];
      if (clips.throw !== clips.attack) {
        const pose = elapsed < 135 ? elapsed / 135
          : elapsed < 360 ? 1 + heave * 3
          : elapsed < RELEASE_MS ? 4 + ((elapsed - 360) / (RELEASE_MS - 360)) ** 2
          : flight < 0.58 ? 5 + smooth(flight / 0.58) : 6 + recovery;
        carrier.poseFrame = pose * 0.5;
      } else {
        carrier.poseFrame = elapsed < 90 ? 0 : elapsed < 220 ? 1 : flight < 0.22 ? 2 : 3;
      }
      carrier.modelLayer.rotation = -grabSide * 0.14 * heave * (1 - flight) + slamSide * 0.23 * flight * (1 - recovery);
      carrier.modelLayer.scale.set(1 + 0.07 * grip * (1 - heave), 1 - 0.11 * grip * (1 - heave));

      // 影子跟随地面投影；抓起的模型绕重心翻转，脚底与血条都留在地面。
      const gather = grip * 0.2 + heave * 0.8;
      target.baseX = mix(mix(origin.x, shoulderX, gather), landing.x, flight);
      target.baseY = mix(mix(origin.y + 4, carrier.baseY, gather), landing.y + 4, flight);
      const lift = liftHeight * heave * (1 - drop) + 11 * Math.sin(Math.PI * flight);
      const rotation = slamSide * mix(mix(0.65 * heave, Math.PI * 1.5, flight), Math.PI * 2, recovery);
      target.modelLayer.rotation = rotation;
      target.modelLayer.position.x = target.layoutX * (1 - gather * (1 - flight));
      target.modelLayer.position.y = -lift - halfHeight * (0.52 + 0.48 * Math.abs(Math.cos(rotation)));
      target.shadow.scale.set(1 - 0.48 * clamp(lift / liftHeight));
      target.badgeContainer.alpha = badgeAlpha * (1 - 0.8 * gather * (1 - recovery));
      target.container.position.set(target.baseX, target.baseY);
      ground.clear();
      air.clear();
      if (flight > 0.25 && flight < 1) {
        const cx = target.baseX, cy = target.baseY + target.modelLayer.position.y;
        for (let i = -1; i <= 1; i++) {
          const x = cx + i * 4;
          air.moveTo(x - slamSide * (4 + drop * 7), cy - 8 - drop * 15 + Math.abs(i) * 3)
            .lineTo(x, cy - 2).stroke({ width: i === 0 ? 2 : 1, color: 0xf5dab2, alpha: 0.25 + drop * 0.55 });
        }
      }
      if (elapsed >= IMPACT_MS) {
        drawGroundImpact(ground, air, impact.x, impact.y + 2, impactT);
        if (!landed) { landed = true; strikeGround(); }
      }
    });
  } finally {
    if (!ground.destroyed) ground.destroy();
    if (!air.destroyed) air.destroy();
    if (!target.container.destroyed && ctx.getCurrentState() === state) {
      target.modelLayer.pivot.set(0, 0);
      target.modelLayer.position.set(0, 0);
      target.modelLayer.rotation = 0;
      target.shadow.scale.set(1);
      target.badgeContainer.alpha = badgeAlpha;
      target.container.zIndex = depth;
      setNodeAnim(target, 'idle');
    }
    if (!carrier.container.destroyed && ctx.getCurrentState() === state) {
      carrier.modelLayer.rotation = 0;
      carrier.modelLayer.scale.set(1);
      setNodeAnim(carrier, 'idle');
    }
  }
}
