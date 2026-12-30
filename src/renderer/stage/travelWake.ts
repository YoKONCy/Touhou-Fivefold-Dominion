import { Container, Sprite } from 'pixi.js';
import type { Ink } from '../spring/pixels';
import { bolts, glow, motes, runes } from '../sprites/aura/marks';
import { flightLift, flightProgress, type FlightPlan } from '../sprites/flight';
import { markTexture } from './unitAuras';
import type { UnitVisualNode } from './types';

// 只为实际移动的棋子分配一次。按过去的轨迹反采样，粒子密度与屏幕刷新率无关。
export class TravelWake {
  private readonly layer = new Container<Sprite>();
  private count = 0;

  constructor(private readonly node: UnitVisualNode) {
    const root = node.focusLayer;
    root.addChildAt(this.layer, root.getChildIndex(node.modelLayer));
    this.layer.eventMode = 'none';
  }

  private mark(art: Ink, x: number, y: number, w: number, h: number, a: number, angle = 0) {
    if (a < 0.02) return;
    const tex = markTexture(art);
    let sprite = this.layer.children[this.count++];
    if (!sprite) {
      sprite = this.layer.addChild(new Sprite(tex));
      sprite.anchor.set(0.5);
    } else if (sprite.texture !== tex) sprite.texture = tex;
    sprite.position.set(x, y);
    sprite.scale.set(w / art.width, h / art.height);
    sprite.alpha = a;
    sprite.rotation = angle;
    sprite.visible = true;
  }

  private begin() {
    this.count = 0;
    this.layer.visible = true;
    this.layer.alpha = this.node.modelLayer.alpha * (this.node.isIllusion ? 0.48 : 1);
    this.layer.x = this.node.layoutX;
  }

  private end() {
    for (let i = this.count; i < this.layer.children.length; i++) this.layer.children[i].visible = false;
  }

  hide() { this.layer.visible = false; }

  foot(t: number, dir: number, weight: number) {
    this.begin();
    const s = this.node.spriteScale;
    for (let i = 0; i < 3; ++i) {
      const k = t - i * 0.08;
      if (k <= 0) continue;
      const size = (2.4 + i + k * 3) * s;
      const x = -dir * (4 + k * (10 + i * 2)) * s;
      this.mark(i === 1 ? motes.stone : motes.steam, x, 1 - Math.sin(k * 2.6) * (i + 2), size, size * 0.62,
        weight * (1 - k) * (i === 1 ? 0.68 : 0.38));
    }
    this.end();
  }

  // 从真实飞行曲线向后取样。血雾沿单股散开，怨灵身后的两股冷焰交替绕过同一条轨迹。
  private nightTrail(plan: FlightPlan, t: number, dx: number, dy: number, progress: number, lift: number, chest: number) {
    const bat = plan.form === 'bat', s = this.node.spriteScale;
    const span = Math.min(0.36, 164 / plan.duration, 84 / Math.max(1, Math.hypot(dx, dy)));
    const fade = Math.min(1, (1 - t) / (plan.morph * 1.5));
    let lastX = 0, lastY = -chest;
    for (let i = 1; i <= 9; i++) {
      const age = i / 10, prev = t - age * span;
      if (prev <= plan.morph) break;
      const delta = flightProgress(plan, prev) - progress;
      const x = dx * delta, y = dy * delta + lift - flightLift(plan, prev) - chest;
      const vx = lastX - x, vy = lastY - y, length = Math.hypot(vx, vy);
      const angle = Math.atan2(vy, vx), alpha = fade * (1 - age);
      const cx = (x + lastX) / 2, cy = (y + lastY) / 2;
      lastX = x;
      lastY = y;
      if (length < 0.5) continue;
      const offset = Math.sin(prev * plan.duration * 0.018 + 0.7 * i) * (3 + 3 * age) * s;
      const ux = -vy / length * offset, uy = vx / length * offset;
      const width = length * 2.3 + 10 * s, height = (21 - 14 * age) * s;
      if (bat) {
        this.mark(glow.blood, cx, cy, width, height, alpha * 0.95, angle);
        this.mark(motes.scarlet, cx + ux, cy + uy, 5 * s, 3 * s, alpha, angle);
      } else {
        this.mark(glow.ice, cx + ux, cy + uy, width, height, alpha, angle);
        this.mark(glow.spell, cx - ux, cy - uy, width, height * 0.84, alpha, angle);
        const d = i % 2 ? 1 : -1;
        this.mark(d > 0 ? motes.crystal : motes.dream, cx + d * ux, cy + d * uy, 4 * s, 4 * s, alpha);
      }
    }
  }

  fly(plan: FlightPlan, t: number, dx: number, dy: number, progress: number, lift: number, chest: number) {
    this.begin();
    const { style, duration } = plan;
    const s = this.node.spriteScale, dir = this.node.facing === 'left' ? -1 : 1;
    const kind = style?.kind, mote = style ? motes[style.mote] : motes.bolt;
    const transforming = !!plan.form;
    const fade = Math.min(1, t * 10, (1 - t) * 9);
    const y0 = transforming ? -chest : -this.node.visualHeadHeight * s * 0.4 - 3;
    const spread = Math.min(1, Math.min(t, 1 - t) / (transforming ? 2 * plan.morph : 0.22));
    if (spread < 1) {
      const burst = Math.sin(Math.PI * spread);
      const size = (8 + 25 * spread) * s;
      const source = kind === 'bat' ? glow.blood : glow.ice;
      this.mark(source, 0, transforming ? y0 : lift, size * (transforming ? 2.4 : 1.65), size * (transforming ? 2 : 0.36),
        burst * (transforming ? 0.95 : 0.46));
      if (transforming) this.mark(kind === 'bat' ? motes.scarlet : motes.bolt, 0, y0, 42 * s, 12 * s, burst);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.6;
        this.mark(mote, Math.cos(a) * size * 0.6, transforming ? y0 + Math.sin(a) * size * 0.56
          : lift + Math.sin(a) * spread * 4 - spread * 3, 4, 5, burst * 0.82, a + spread);
      }
    }
    if (transforming) {
      this.nightTrail(plan, t, dx, dy, progress, lift, chest);
      return this.end();
    }
    const rotor = kind === 'rotor', braid = rotor || kind === 'vortex' || kind === 'orb';
    const angle = Math.atan2(dy, dx);
    for (let i = 0; i < (braid ? 10 : 7); ++i) {
      const age = (braid ? 0.16 + Math.floor(i / 2) * 0.2 : (i + 1) / 8);
      const prev = Math.max(0, t - age * Math.min(172 / duration, 0.34));
      const delta = flightProgress(plan, prev) - progress;
      const swirl = Math.sin(prev * 16 + i * 2.4);
      const sign = i % 2 ? 1 : -1;
      const x = delta * dx - dir * (kind === 'broom' ? 15 : 6) * s;
      const y = delta * dy + lift - flightLift(plan, prev) + y0 +
        (rotor ? sign * 4 : braid ? Math.cos(prev * 14) * sign * 7 : swirl * (2 + age * 8));
      const alpha = fade * (1 - age);
      const size = (2 + (i % 3) * 1.35) * s;
      if (kind === 'thunder' && i === 1) {
        this.mark(bolts[Math.floor(t * 10) % bolts.length], x, y, 22, 11, alpha, angle);
      } else if ((kind === 'shrine' || kind === 'folio') && i % 3 === 1) {
        this.mark(kind === 'shrine' ? motes.paper : runes[Math.floor(i / 3) % runes.length], x, y, 5, 7, alpha, age * 4 + t * 5);
      } else if ((kind === 'seraph' || kind === 'soar' || kind === 'raven') && i % 3 === 2) {
        this.mark(motes.feather, x, y + age * 8, 6, 8, alpha, swirl);
      } else if (rotor || (kind === 'broom' && i % 2 === 0)) {
        this.mark(mote, x, y, 11 * (1 - age), 2, alpha, angle);
      } else {
        this.mark(mote, x, y, size, size, alpha * 0.94, swirl * 0.84);
      }
    }
    this.end();
  }
}
