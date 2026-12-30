import { sampleKeys } from '../sprites/motionCurves';
import type { StageAnimationContext, UnitVisualNode } from './types';
import { applyNodeAnimFrame, setNodeAnim } from './unitNodeRenderer';

const ease = (t: number) => t * t * (3 - 2 * t);
const heavy = (n: UnitVisualNode) => n.footprint === '2x2' || n.blueprintId === 'creature_might_mountain_thrower';
const sign = (n: UnitVisualNode) => n.facing === 'right' ? 1 : -1;

// 用整段动作的标准相位标记出手，换绘谱或增加中间帧都不改变投射物的发射时间。
function phase(node: UnitVisualNode, value: number) {
  node.poseFrame = value;
  node.animTime = value / node.animFps;
}

type Casting = { gesture: NonNullable<UnitVisualNode['castGesture']>; card?: boolean; spear?: boolean; hold?: boolean };

/** 起咒先压身聚气，伸手时迅速把重心送出。出手后按余下的绘谱自行收势，持续施法可以锁在发力点。 */
export async function gatherMagic(ctx: StageAnimationContext, node: UnitVisualNode, { gesture, card, spear, hold }: Casting) {
  const dir = sign(node);
  const duration = card ? 320 : (heavy(node) ? 230 : node.isHero ? 204 : 184) + (gesture === 'raise' ? 40 : 0);
  setNodeAnim(node, spear ? 'attack' : 'cast', 10, false);
  node.castGesture = gesture;
  const charge = card ? 1.24 : 1;
  const pivot = gesture === 'seal' ? 0.48 : gesture === 'raise' ? 0.56 : 0.68;
  const done = await ctx.timeline.play(duration, t => {
    const gather = ease(Math.min(1, t / pivot));
    const cast = ease(Math.max(0, (t - pivot) / (1 - pivot)));
    phase(node, 0.74 * gather + 0.76 * cast);
    const press = (gather - cast) * charge;
    // 引天象时重心上提，弹道术式蓄力前送，结印则把动作留在双手。
    const step = gesture === 'thrust' ? 2.2 * cast - 3.1 * press : -1.1 * press;
    const lift = gesture === 'raise' ? 3.6 * cast : gesture === 'seal' ? 1.2 * cast : 0;
    node.modelLayer.x = dir * step;
    node.modelLayer.y = press * (node.isFloating ? -1.7 : 1.6) - lift;
    node.modelLayer.rotation = dir * (0.018 * step - 0.01 * lift);
  });
  if (!done) return false;
  applyNodeAnimFrame(node);
  if (!hold) releaseMagic(node);
  return true;
}

export function releaseMagic(node: UnitVisualNode) {
  if (node.poseFrame === undefined) return;
  node.animTime = node.poseFrame / node.animFps;
  node.poseFrame = undefined;
  node.autoIdleAt = 4 / node.animFps;
}

type Attack = 'melee' | 'attack' | 'followup';

/** 单次打击的方向、支撑脚和武器时序。双方同击时两人共享相位，受击和回弹接在接触点上。 */
export class StrikeMotion {
  private readonly dx: number;
  private readonly dy: number;
  private readonly weight: number;
  private readonly dir: number;
  private readonly startX: number;
  private readonly startY: number;
  private readonly startAngle: number;
  readonly pounce: boolean;
  readonly long: boolean;
  readonly drawMs: number;
  readonly swingMs: number;

  constructor(readonly node: UnitVisualNode, x: number, y: number, readonly action: Attack, quick = false) {
    const vx = x - node.baseX, vy = y - node.baseY;
    const length = Math.max(1, Math.hypot(vx, vy));
    this.dx = vx / length;
    this.dy = vy / length;
    this.weight = heavy(node) ? 1.35 : 1;
    this.dir = sign(node);
    this.startX = node.modelLayer.x;
    this.startY = node.modelLayer.y;
    this.startAngle = node.modelLayer.rotation;
    this.long = length > 52;
    this.pounce = node.blueprintId === 'creature_komainu' && action === 'melee';
    this.drawMs = quick ? 91 : this.pounce ? 131 : (action === 'attack' ? 142 : 106) * this.weight;
    this.swingMs = this.pounce ? 134 : quick ? 79 : this.long ? 118 : 88 * this.weight;
    setNodeAnim(node, action, quick ? 12 : 10, false);
  }

  draw(t: number) {
    const shot = this.action === 'attack';
    const draw = shot && t > 0.69 ? 1 - ease((t - 0.69) / 0.31) : ease(shot ? t / 0.69 : t);
    const layer = this.node.modelLayer;
    const shift = (this.pounce ? -4 : -2.35 * this.weight) * draw;
    const carry = 1 - ease(t);
    layer.position.set(this.startX * carry + this.dx * shift,
      this.startY * carry + this.dy * shift + (this.pounce ? -3.5 : 1.2) * draw);
    layer.rotation = this.startAngle * carry - this.dir * 0.06 * draw;
    phase(this.node, shot && t > 0.69 ? 1 - draw * 0.5 : 0.5 * draw);
  }

  swing(t: number, simultaneous = false) {
    const reach = this.pounce ? (this.long && !simultaneous ? 24 : 14)
      : simultaneous ? 8.5 : this.long ? 16 : this.action === 'followup' ? 11 : 10;
    const push = ease(t), back = this.pounce ? -4 : -2.35 * this.weight;
    const distance = back + (reach - back) * push;
    const leap = this.pounce ? -3.5 * (1 - push) - 8 * Math.sin(t * Math.PI)
      : 1.2 * (1 - push) - Math.sin(t * Math.PI) * (this.node.isFloating ? 3 : 1.8);
    this.node.modelLayer.position.set(this.dx * distance, this.dy * distance + leap);
    this.node.modelLayer.rotation = this.dir * (0.135 * push - 0.06);
    phase(this.node, 0.5 + push * (this.action === 'followup' ? 0.75 : 1.04));
  }

  // 松手后先受反冲，随后弓弦、炮口或投掷手回落。跟弹道同时推进。
  shoot(t: number) {
    const recoil = t < 0.25 ? ease(t * 4) : 1 - ease((t - 0.25) / 0.75);
    const kick = this.node.blueprintId === 'creature_might_mountain_thrower' ? 3.2 : -2.6 * this.weight;
    this.node.modelLayer.position.set(this.dx * kick * recoil, this.dy * kick * recoil);
    this.node.modelLayer.rotation = this.dir * kick * 0.019 * recoil;
    phase(this.node, 1 + 2.02 * t);
  }

  drawBack(ctx: StageAnimationContext, duration = this.drawMs) {
    return ctx.timeline.play(duration, t => this.draw(t));
  }

  fire(ctx: StageAnimationContext, seconds: number) {
    return ctx.timeline.play(seconds * 1000, t => this.shoot(t));
  }

  settle(ctx: StageAnimationContext, hit: boolean, ms: number, chain = false) {
    return recover(ctx, this.node, hit ? -this.dx : 0, hit ? -this.dy : 0, ms, chain);
  }

  struck(ctx: StageAnimationContext, target: UnitVisualNode, ms: number) {
    return recover(ctx, target, this.dx, this.dy, ms);
  }
}

const recoil = [0, 1, 0.45, 0.08, -0.07, 0];

function recover(ctx: StageAnimationContext, node: UnitVisualNode, dx: number, dy: number, ms: number, chain = false) {
  const layer = node.modelLayer;
  const x = layer.x, y = layer.y, rotation = layer.rotation, start = node.poseFrame;
  const force = (node.animState === 'guard' ? 1.6 : 4.5) / (heavy(node) ? 1.5 : 1);
  return ctx.timeline.play(ms, t => {
    const kick = force * sampleKeys(recoil, 5 * t);
    // 二段斩保留部分重心前移，反手直接接住上一击的余势。
    const hold = 1 - ease(t) * (chain ? 0.67 : 1);
    layer.position.set(x * hold + dx * kick, y * hold + dy * kick);
    layer.rotation = rotation * hold + dx * kick * 0.013;
    if (start !== undefined) phase(node, start + ((chain ? 2.72 : 3.98) - start) * t);
  });
}
