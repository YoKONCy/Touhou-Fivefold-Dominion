import * as PIXI from 'pixi.js';
import { buildRangedProjectileGraphic, rangedFlightSeconds, type RangedProjectileProfile } from '../rangedProjectileFx';
import { releasePoint } from './unitNodeRenderer';
import type { UnitVisualNode } from './types';

const LINK_PITCH = 5;
const REEL_SECONDS = 0.19;

function forgeLink(edgeOn: boolean): PIXI.GraphicsContext {
  const g = new PIXI.GraphicsContext();
  const ry = edgeOn ? 0.9 : 2.05;
  g.ellipse(0, 0, 3.3, ry).stroke({ color: 0x292634, width: 2.1 });
  g.ellipse(0, 0, 3.3, ry).stroke({ color: edgeOn ? 0x995655 : 0xbb7970, width: 1.15 });
  g.moveTo(-2.9, -0.1).quadraticCurveTo(-1.7, -ry - 0.3, 1.5, -ry)
    .stroke({ color: edgeOn ? 0xedbb8e : 0xffdec1, width: 0.85 });
  return g;
}

/** 链环从手腕逐节放出。钩住目标时钩头追随其受力点，直到拉拽落位。 */
export class ChainHookShot {
  readonly container = new PIXI.Container();
  readonly flightSeconds: number;
  private readonly links: PIXI.Graphics[] = [];
  private readonly linkShapes = [forgeLink(false), forgeLink(true)];
  private readonly hook: PIXI.Graphics;
  private elapsed = 0;
  private releaseAt: number;
  private readonly direction: number;

  constructor(readonly wielder: UnitVisualNode, readonly target: UnitVisualNode, profile: RangedProjectileProfile, hold: boolean) {
    const distance = Math.hypot(target.baseX - wielder.baseX, target.baseY - wielder.baseY);
    this.direction = target.baseX >= wielder.baseX ? 1 : -1;
    this.flightSeconds = rangedFlightSeconds(profile, distance);
    this.releaseAt = hold ? Infinity : this.flightSeconds + 0.075;
    this.hook = buildRangedProjectileGraphic('chain_hook', profile.primaryColor, profile.accentColor);
    this.container.addChild(this.hook);
    wielder.activeHooks = (wielder.activeHooks ?? 0) + 1;
    this.update(0);
  }

  release(): void {
    this.releaseAt = Math.min(this.releaseAt, this.elapsed);
  }

  update(dt: number): boolean {
    const now = this.elapsed += dt;
    const returned = Math.max(0, (now - this.releaseAt) / REEL_SECONDS);
    if (returned >= 1) return false;
    const flight = Math.min(1, now / this.flightSeconds);
    const extension = (1 - (1 - flight) ** 1.5) * (1 - returned * returned);
    const grip = releasePoint(this.wielder);
    const handX = grip?.x ?? this.wielder.baseX + this.wielder.layoutX + this.wielder.offsetX + this.direction * 5 * this.wielder.spriteScale;
    const handY = grip?.y ?? this.wielder.baseY + this.wielder.offsetY - this.wielder.visualHeadHeight * this.wielder.spriteScale * 0.48;
    const chestX = this.target.baseX + this.target.layoutX + this.target.offsetX + this.target.modelLayer.x;
    const chestY = this.target.baseY + this.target.offsetY + this.target.modelLayer.y - this.target.visualHeadHeight * this.target.spriteScale * 0.48;
    const dx = (chestX - handX) * extension;
    const dy = (chestY - handY) * extension - Math.sin(Math.PI * flight) * 6;
    const length = Math.hypot(dx, dy);
    const slack = Math.min(1, length / 60) * (1.3 + 4 * Math.sin(Math.PI * flight) + 2.5 * Math.sin(Math.PI * returned));
    const count = Math.ceil(length / LINK_PITCH);
    while (this.links.length < count) {
      const link = new PIXI.Graphics(this.linkShapes[this.links.length % 2]);
      this.container.addChildAt(link, this.links.length);
      this.links.push(link);
    }
    for (let i = 0; i < this.links.length; i++) {
      const link = this.links[i];
      link.visible = i < count;
      if (!link.visible) continue;
      // 按固定节距从钩头回排，靠手的新链环随放链滑出。
      const span = Math.min(LINK_PITCH, length - i * LINK_PITCH);
      const t = 1 - (i * LINK_PITCH + span / 2) / length;
      link.position.set(handX + dx * t, handY + dy * t + Math.sin(Math.PI * t) * slack);
      link.rotation = Math.atan2(dy + Math.cos(Math.PI * t) * Math.PI * slack, dx);
      link.scale.x = span / LINK_PITCH;
    }
    this.hook.position.set(handX + dx, handY + dy);
    this.hook.rotation = Math.atan2(dy - Math.PI * slack, dx);
    this.hook.scale.y = this.direction;
    return true;
  }

  destroy(): void {
    this.wielder.activeHooks = Math.max(0, (this.wielder.activeHooks ?? 1) - 1);
    this.container.destroy({ children: true });
    for (const shape of this.linkShapes) shape.destroy();
  }
}
