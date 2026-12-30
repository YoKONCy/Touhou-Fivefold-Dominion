import type { Ink } from '../../spring/pixels';
import type { RigPose } from '../voxel/types';

// 挂点在绘谱落笔时记录。每帧只保留脚点坐标系下的变换，不持有画布和骨骼草稿。
export type Emitter = (brush: AuraBrush, seconds: number, variant: number) => void;
export interface AuraPin {
  x: number;
  y: number;
  z: number;
  angle: number;
  emit: Emitter;
  variant: number;
}
export interface AuraFrame {
  pose: RigPose;
  pins: AuraPin[];
}

export interface Mark {
  art: Ink;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  angle: number;
  alpha: number;
}

// 每次仅改写活动部分，动作换帧、粒子消散和镜像都不需要重建图元。
export class Marks {
  readonly items: Mark[] = [];
  count = 0;

  put(art: Ink, x: number, y: number, z: number, width: number, height: number, alpha: number, angle: number) {
    const i = this.count++;
    const a = this.items[i];
    if (!a) this.items[i] = { art, x, y, z, width, height, alpha, angle };
    else {
      a.art = art;
      a.x = x;
      a.y = y;
      a.z = z;
      a.width = width;
      a.height = height;
      a.alpha = alpha;
      a.angle = angle;
    }
  }
}

export class AuraBrush {
  readonly back = new Marks();
  readonly front = new Marks();
  private pin!: AuraPin;
  private direction = 1;
  compact = false;
  moving = false;
  power = 0;

  // 平面稿按前后两层夹住身体。微立体稿用挂点实际深度，翼尖背面的火星会被羽片挡住。
  paint(frame: AuraFrame, seconds: number, flipped: boolean, compact = false) {
    this.front.count = this.back.count = 0;
    this.direction = flipped ? -1 : 1;
    this.compact = compact;
    const { pose } = frame;
    this.moving = pose.state === 'move';
    this.power = pose.state === 'attack' || pose.state === 'cast' || pose.state === 'melee'
      ? Math.max(0, pose.armAction) : 0;
    for (const pin of frame.pins) {
      this.pin = pin;
      pin.emit(this, seconds, pin.variant);
    }
    return this;
  }

  get angle() { return this.pin.angle; }

  // 坐标以原稿像素计，正向朝右、朝下、朝镜头。负宽度仅翻转纹样。
  mark(art: Ink, x: number, y: number, dz: number, width: number, height: number, alpha: number, angle = 0) {
    if (alpha < 0.018) return;
    const p = this.pin, d = this.direction;
    (dz < 0 ? this.back : this.front).put(art, (p.x + x) * d, p.y + y, p.z + dz,
      width * d, height, Math.min(1, alpha), angle * d);
  }

  glow(art: Ink, x: number, y: number, dz: number, radius: number, alpha: number) {
    this.mark(art, x, y, dz, radius * 2, radius * 2, alpha);
  }
}
