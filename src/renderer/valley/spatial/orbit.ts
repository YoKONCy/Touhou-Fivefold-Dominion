import { HEX_DIRECTIONS, hexToPixel } from '../../../core/hex';
import { projection } from '../../../strategy/valley';
import { DEGREE, wrapAngle, type Camera, type Vec } from './camera';
import { SOUTH_UNIT } from './terrain';

// 六边格在地表的两个轴比例不同。吸附时让实际相邻格心连线和屏幕横轴平行。
const stops = HEX_DIRECTIONS.map(cell => {
  const p = hexToPixel(cell, projection);
  return Math.atan2((projection.originY - p.y) * SOUTH_UNIT, p.x - projection.originX);
});

export class Orbit {
  private target?: number;
  private pivot?: { point: Vec; u: number; v: number };
  private held = new Set<string>();
  private turned = 0;
  private start = 0;
  private pendingX: number | undefined = 0;
  private pendingY: number | undefined = 0;

  get draggedYaw() { return this.pendingX === undefined; }

  constructor(private camera: Camera) { }

  get active() { return this.held.size > 0 || this.target !== undefined; }
  private get turn() { return +this.held.has('e') - +this.held.has('q'); }
  private get rise() { return +this.held.has('r') - +this.held.has('f'); }

  stop() {
    this.held.clear();
    this.pendingX = this.pendingY = 0;
    this.target = this.pivot = undefined;
  }

  press(key: string) {
    if (this.held.has(key)) return;
    this.pivot = undefined;
    this.held.add(key);
    if (key === 'q' || key === 'e') {
      this.start = this.target ?? this.camera.yaw;
      this.target = undefined;
      this.turned = 0;
    } else {
      this.camera.orient(this.camera.yaw, this.camera.pitch + this.rise * 3 * DEGREE);
    }
  }

  release(key: string) {
    if (!this.held.delete(key) || (key !== 'q' && key !== 'e')) return;
    if (this.turn) {
      this.start = this.camera.yaw;
      this.turned = 0;
      return;
    }
    // 轻点转至相邻的棋盘方向，长按松开时只对很接近的角度微调。
    if (this.turned < 11 * DEGREE) {
      const sign = key === 'q' ? -1 : 1;
      let best = Math.PI * 2;
      for (const angle of stops) {
        let d = wrapAngle(angle - this.start) * sign;
        if (d < 2 * DEGREE) d += Math.PI * 2;
        best = Math.min(best, d);
      }
      this.target = wrapAngle(this.start + sign * best);
    } else this.snap();
  }

  snap(pivot?: { point: Vec; u: number; v: number }) {
    this.pivot = undefined;
    let tolerance = 5 * DEGREE;
    this.target = undefined;
    for (const angle of [0, ...stops]) {
      const difference = Math.abs(wrapAngle(angle - this.camera.yaw));
      if (difference < tolerance) {
        tolerance = difference;
        this.target = angle;
        this.pivot = pivot;
      }
    }
  }

  drag(dx: number, dy: number) {
    // 两个轴独立起拖，横向旋转时几像素的手抖不会关闭自动俯仰。
    if (this.pendingX !== undefined) {
      this.pendingX += dx;
      dx = Math.sign(this.pendingX) * Math.max(0, Math.abs(this.pendingX) - 3);
      if (dx) this.pendingX = undefined;
    }
    if (this.pendingY !== undefined) {
      this.pendingY += dy;
      dy = Math.sign(this.pendingY) * Math.max(0, Math.abs(this.pendingY) - 5);
      if (dy) this.pendingY = undefined;
    }
    if (!dx && !dy) return;
    const c = this.camera;
    c.orient(c.yaw + dx * 0.42 * DEGREE, dy ? c.pitch - dy * 0.24 * DEGREE : undefined);
  }

  tick(dt: number) {
    if (!this.active) return false;
    const c = this.camera;
    let yaw = c.yaw;
    if (this.turn) {
      const step = dt * 98 * DEGREE;
      yaw += this.turn * step;
      this.turned += step;
    } else if (this.target !== undefined) {
      const d = wrapAngle(this.target - yaw);
      if (Math.abs(d) < 0.11 * DEGREE) {
        yaw = this.target;
        this.target = undefined;
      } else yaw += d * (1 - Math.exp(-16 * dt));
    }
    c.orient(yaw, this.rise ? c.pitch + this.rise * dt * 38 * DEGREE : undefined);
    // 松开双指后的最后几度也绕同一落点微调，不把手指下的地格带走。
    if (this.pivot) {
      const { point, u, v } = this.pivot;
      c.anchor(point, u, v, c.zoom);
      if (this.target === undefined) this.pivot = undefined;
    }
    return true;
  }
}
