import { caravan } from './caravan';
import { riverAt } from '../../../strategy/regions';
import { type Camera, type Vec } from './camera';
import type { OrdersView } from '../campaignMap';
import { flow, gustAt } from '../vapour';
import { inSight, lightPulse } from './lighting';
import { Geometry } from './device';
import { Mesh } from './mesh';
import { SOUTH_UNIT as S } from './terrain';
import type { Lamp, Landscape } from './world';
import { paperLantern } from './joinery';

function wheel(m: Mesh, [x, h, z]: Vec, time: number) {
  const at = (i: number, radius: number, dz: number): Vec => {
    const a = i * Math.PI / 12 + time * 0.43;
    return [x + Math.cos(a) * radius, h + Math.sin(a) * radius, z + dz - 0.21 * Math.cos(a) * radius];
  };
  for (const sign of [-1, 1]) {
    const side = sign * 5;
    for (let i = 0; i < 24; i++) {
      m.beam(at(i, 22, side), at(i + 1, 22, side), 1.9, 2.4, 0x643533, 0xe49145);
      if (i % 2) continue;
      m.beam(at(i, 1, side), at(i, 22, side), 1.7, 1.7, 0x7c392b, 0xda8041);
      const u = at(i, 20, side + sign * 0.9);
      m.box(...u, 1.2, 1.2, 1.2, 0xeeab50);
    }
  }
  for (let i = 0; i < 24; i += 2) {
    m.quad(at(i, 24.5, -7), at(i, 24.5, 7), at(i, 18, 7), at(i, 18, -7), 0xa75131);
    m.beam(at(i, 24.5, -7), at(i, 24.5, 7), 1, 1.1, 0xd17b3c, 0xffbc56);
  }
  m.box(x, h - 3, z, 6, 6, 16, 0xd08546, 0x5d3335, 0xb37039);
  m.box(x, h - 1.6, z + 7.8, 3.2, 3.2, 1.2, 0x56313a, 0xb57937, 0xffb040);
}

const capacity = 1800;
const fract = (x: number) => x - Math.floor(x);
export class Season {
  readonly moving: Geometry;
  readonly motes: Geometry;
  private readonly stream = new Float32Array(capacity * 9);
  private readonly parts = new Mesh();

  constructor(gl: WebGL2RenderingContext) {
    this.moving = new Geometry(gl, 'stream');
    this.motes = new Geometry(gl, 'particles');
  }

  prepare(world: Landscape, c: Camera, t: number, night: number, scenery: boolean,
          lights: Lamp[], sight?: OrdersView['sight']) {
    const m = this.parts;
    m.clear();
    for (const p of world.wheels) {
      // 旧情报中保留水轮本体，停止实时运转。未探索的几何由统一的地格遮罩裁切。
      const pos = c.project(p);
      if (pos.depth > c.near && pos.u > -60 * pos.scale && pos.u < c.width + 60 * pos.scale
          && pos.v > -55 * pos.scale && pos.v < c.height + 55 * pos.scale) wheel(m, p, inSight(sight, p[0], p[2]) ? t : 0);
    }
    if (scenery) caravan(m, c, t);

    const data = this.stream;
    let count = 0;
    function add(x: number, y: number, z: number, diameter: number, color: number, a: number, style = 0) {
      if (count >= capacity || a <= 0.005) return;
      let k = count++ * 9;
      data[k++] = x; data[k++] = y; data[k++] = z;
      data[k++] = diameter;
      data[k++] = (color >> 16) / 255; data[k++] = ((color >> 8) & 255) / 255; data[k++] = (color & 255) / 255;
      data[k++] = a; data[k] = style;
    }
    // 灯晕朝镜头前移半个灯笼，保留门柱、屋檐和邻屋的遮挡。
    for (const lamp of lights) {
      const { at: [x, y, z], radius, kind } = lamp;
      if (lamp.kind === 'torch') {
        const { size, handle } = lamp;
        const anchor: Vec = [x, y + 6.8 * size, z];
        m.beam(handle, anchor, 0.68 * size, 0.76 * size, 0x533033, 0xbf793e);
        m.beam(anchor, [x, y + 5 * size, z], 0.56 * size, 0.56 * size, 0x673532);
        paperLantern(m, x, y, z, size);
      } else if (!inSight(sight, x, z)) continue;
      const glow = lightPulse(lamp, t), cool = kind === 'spirit';
      add(x + 4 * c.back[0], y + 4 * c.back[1], z + 4 * c.back[2], radius * 1.51, cool ? 0x42aad9 : 0xff7823,
        (0.12 + night * 0.49) * glow);
      add(x + 5 * c.back[0], y + 5 * c.back[1], z + 5 * c.back[2], radius * 0.55, cool ? 0xadfffb : 0xffdc75,
        (0.2 + night * 0.42) * glow);
      if (kind === 'hearth' || cool) {
        for (let i = 0; i < 7; i++) {
          const f = fract(t * (cool ? 0.38 : 0.74) + i * 0.64);
          const a = Math.sin(i * 1.31 + t * 2 + f * 8);
          add(x + a * (cool ? 7 : 2.2) + f * f * 3, y + f * 11, z + 1.7, cool ? 2.4 : 1.3,
            cool ? 0x99ffea : 0xffb234, (1 - f) * glow, cool ? 0 : 1.11);
        }
      }
    }
    this.moving.set(m);
    for (const [x, y, z] of world.chimneys) {
      if (!inSight(sight, x, z)) continue;
      const gust = gustAt(x, z, t);
      for (let i = 0; i < 14; i++) {
        const f = fract(i / 14 + t * 0.191);
        const drift = f * f * (3.1 + gust * 1.35);
        add(x + drift * flow.east + Math.sin(t * 0.8 + f * 8) * f * 5, y + f * 46, z + drift * flow.south,
          6 + f * 17, 0xcab7bb, (0.17 - night * 0.065) * (1 - f), 2 + f * 0.8);
      }
    }
    for (const v of [302, 775]) {
      const { center, radius, level } = riverAt(v);
      if (!c.sees(center, level, v * S, radius + 54)) continue;
      for (let i = 0; i < 164; i++) {
        const x = center + (fract(i * 0.618034) * 2 - 1) * radius;
        const phase = fract(i * 0.757 + t * (1.12 + 0.42 * fract(i * 0.3)));
        const z = (v + 1 + phase * 12) * S;
        const y = level + (1 - (2 * phase - 1) ** 2) * (2 + 8 * fract(i * 0.442));
        add(x + phase * Math.sin(i) * 7, y, z, i % 5 ? 1.6 : 3, 0xe2fffd, (1 - 0.62 * night) * (1 - phase), 2);
        if (i % 4 === 0) {
          const a = fract(i * 0.614 + t * 0.31);
          add(x + a * 18, level + a * 27, (v + 6 + a * 8) * S, 14 + a * 28,
            0xc2e6f7, 0.22 * (1 - a) * (1 - 0.66 * night), 2);
        }
      }
    }
    for (let i = 0; i < world.maples.length; i += 2) {
      const [x, y, z] = world.maples[i];
      if (!c.sees(x, y, z, 72)) continue;
      if (!inSight(sight, x, z)) continue;
      const gust = gustAt(x, z, t);
      const f = fract(t * (0.17 + 0.06 * fract(i * 0.69)) + i * 0.617);
      const drift = f * (3.2 + 1.55 * gust);
      add(x + drift * flow.east + 8 * Math.sin(12 * f + i), y - f * 43 + gust * Math.sin(f * 16 + i) * 2,
        z + drift * flow.south + 6 * Math.cos(11 * f + i), 2.6 + Math.sin(16 * f),
        i % 4 ? 0xff802c : 0xffce53, Math.sin(f * Math.PI) * (1 - night * 0.71), 1 + fract(f * 2.5 + i * 0.1));
      if (night) {
        const b = Math.max(0, Math.sin(t * 2 + i * 0.45)) * night;
        add(x + Math.sin(i + t * 0.85) * 18, y - 21 + Math.sin(i + t) * 5, z + 14, 6.6, 0xedff88, b);
      }
    }
    this.motes.setParticles(data, count);
  }

  dispose() {
    this.moving.dispose();
    this.motes.dispose();
  }
}
