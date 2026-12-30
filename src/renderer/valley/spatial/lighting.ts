import { hexKey, pixelToHex } from '../../../core/hex';
import { projection } from '../../../strategy/valley';
import type { OrdersView } from '../campaignMap';
import { SOUTH_UNIT } from './terrain';
import { add, type Camera, cross, dot, sub, unit, type Vec } from './camera';
import type { Geometry, Program } from './device';
import type { Lamp } from './world';

const support = (axis: Vec, r: Vec) => Math.abs(axis[0]) * r[0] + Math.abs(axis[1]) * r[1] + Math.abs(axis[2]) * r[2];

// 包围盒只做保守剔除。水中倒影沿镜面翻转包围盒，画面外的房檐也可以映在水里。
export function inFrame(c: Camera, batch: Geometry, mirror?: number) {
  const center = batch.center, extent = batch.extent;
  const p = sub(center, c.eye);
  if (mirror !== undefined) {
    if (center[1] + extent[1] < mirror) return false;
    p[1] += 2 * (mirror - center[1]);
  }
  const depth = -dot(p, c.back), radius = support(c.back, extent);
  if (depth + radius < c.near || depth - radius > c.far) return false;
  const span = (depth + radius) * 0.5 / c.lens;
  return Math.abs(dot(p, c.right)) - support(c.right, extent) < c.width * span
    && Math.abs(dot(p, c.up)) - support(c.up, extent) < c.height * span;
}

// 灯芯、入射光和雾中的晕圈使用同一时刻的亮度。不同屋檐下的灯各有相位。
export function lightPulse(light: Lamp, t: number) {
  const phase = light.kind === 'torch' ? light.seed : light.at[0] * 0.67 + light.at[2] * 0.93;
  if (light.kind === 'spirit') return 0.86 + 0.14 * Math.sin(t * 1.95 + phase);
  const wave = Math.sin(t * 5.2 + phase) * 0.53 + Math.sin(t * 9.8 + phase * 1.7) * 0.31
    + Math.sin(t * 16.1 + 2.8 * phase) * 0.16;
  return 0.98 + wave * (light.kind === 'hearth' ? 0.27 : 0.096);
}

export function inSight(sight: OrdersView['sight'] | undefined, x: number, z: number) {
  return !sight || sight.canSee(hexKey(pixelToHex(x, z / SOUTH_UNIT, projection)));
}

export class Light {
  origin: Vec = [0, 0, 0];
  sun: Vec = [0, 1, 0];
  across: Vec = [1, 0, 0];
  rise: Vec = [0, 0, -1];
  extent = 0;
  reach = 0;
  time = -Infinity;
  private lastNight = -1;
  readonly colors = new Float32Array(10 * 4);
  readonly flames = new Float32Array(10 * 4);
  count = 0;

  constructor(readonly resolution: number, private reduced: boolean) {}

  lamps(camera: Camera, lights: Lamp[], time: number, sight?: OrdersView['sight']) {
    const local: { light: Lamp; d: number }[] = [];
    for (const light of lights) {
      if (light.kind !== 'torch' && !inSight(sight, light.at[0], light.at[2])) continue;
      const p = camera.project(light.at), r = light.radius * p.scale;
      if (p.depth < camera.near || p.u < -r || p.u > camera.width + r || p.v < -r || p.v > camera.height + r) continue;
      const d = Math.hypot((p.u - camera.width / 2) / camera.width, (p.v - camera.height / 2) / camera.height);
      local.push({ light, d: d - (light.kind === 'torch' ? 0.52 : 0) + p.depth / camera.distance * 0.18 - r / camera.height * 0.43 });
    }
    local.sort((a, b) => a.d - b.d);
    this.count = Math.min(this.reduced ? 6 : 10, local.length);
    for (let i = 0; i < this.count; i++) {
      const { light } = local[i];
      const { at, radius, kind } = light;
      const power = lightPulse(light, time);
      this.flames.set([...at, radius], 4 * i);
      const color = kind === 'spirit' ? [0.30, 0.90, 1.0] : kind === 'hearth' ? [1.24, 0.42, 0.12] : [1.0, 0.56, 0.21];
      this.colors.set([color[0] * power, color[1] * power, color[2] * power, kind === 'hearth' ? 0.62 : 0.36], 4 * i);
    }
  }

  update(c: Camera, t: number, night: number, moving: boolean) {
    // 阴影相机以光空间中的整像素为步长，缓慢推镜时投影边缘不随亚像素来回跳动。
    const extent = 32 * Math.ceil((Math.max(c.width * 0.78, c.height * 0.94) / c.scale + 105) / 32);
    const travel = Math.hypot(...sub(c.focus, this.origin));
    if (night === this.lastNight && Math.abs(extent - this.extent) < extent * 0.09 && travel < extent * 0.12 &&
        t - this.time < (this.reduced ? 0.17 : moving ? 0.031 : c.close > 0.35 ? 0.071 : 0.13)) return false;
    this.time = t;
    this.lastNight = night;
    this.extent = extent;
    this.reach = extent * 1.52 + 475;
    this.sun = unit([-0.72 - Math.sin(t * 0.037) * 0.091, 0.88 + Math.cos(t * 0.052) * 0.071 + night * 0.29,
      -0.49 + Math.sin(t * 0.043) * 0.125]);
    this.across = unit(cross([0, 1, 0], this.sun));
    this.rise = cross(this.sun, this.across);
    const block = extent * 2 / this.resolution;
    let origin = c.focus;
    for (const axis of [this.across, this.rise, this.sun]) {
      const at = dot(origin, axis);
      origin = add(origin, axis, Math.round(at / block) * block - at);
    }
    this.origin = origin;
    return true;
  }

  inSun(batch: Geometry) {
    const p = sub(batch.center, this.origin), r = batch.extent;
    return Math.abs(dot(p, this.across)) < this.extent + support(this.across, r)
      && Math.abs(dot(p, this.rise)) < this.extent + support(this.rise, r)
      && Math.abs(dot(p, this.sun)) < this.reach + support(this.sun, r);
  }

  apply(program: Program) {
    program.vector('uSun', this.sun);
    program.vector('uSunRight', this.across);
    program.vector('uSunUp', this.rise);
    program.vector('uShadowOrigin', this.origin);
    program.quad('uShadow', 1 / this.extent, 1 / this.reach, 1 / this.resolution, this.reduced ? 0 : 1);
    program.int('uLampCount', this.count);
    program.list('uLamps', this.flames);
    program.list('uLampColors', this.colors);
  }
}
