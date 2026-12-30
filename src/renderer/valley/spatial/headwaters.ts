import { randomStream } from '../../spring/pixels';
import { riverAt } from '../../../strategy/regions';
import { bark, gold, red, vermilion } from '../architecture';
import type { Vec } from './camera';
import { boulder } from './outcrop';
import { surface } from './mesh';
import { SOUTH_UNIT as S } from './terrain';
import type { Landscape } from './world';

export function waterfall(world: Landscape) {
  const m = world.block(577, 290), rand = randomStream(7171);
  const line = (u: number, delta = 0): Vec => [577 + u * 52, 193 + u * 12 + u * u * 10 + delta, 284 * S + 1 - u * u];
  for (const s of [-1, 1]) {
    const x = 577 + 52 * s, y = world.heights.ground(x, 284), height = line(s)[1] - y + 7;
    m.box(x, y - 24, 284 * S, 5.2, height + 24, 5, red, bark, gold);
    m.box(x, y + height - 5, 284 * S, 5.8, 2, 6, gold, bark, vermilion);
    m.box(x, y + height, 284 * S, 7, 2, 7, 0x32283e, bark, gold);
    boulder(m, x, 125, 284 * S, 10, y - 124, 11, s + 817, true);
    // 水口的岩柱错开，让水帘、湿苔和潭底形成三段进深。
    for (let i = 0; i < 5; i++) {
      const u = 577 + s * (66 - i * 5), v = 300 + i * 5.5;
      const h = (s > 0 ? 127 : 112) * (1 - i * 0.185);
      boulder(m, u, 39, v * S, 18 - i * 1.6, h, 18, 861 + i + s * 131, true);
      for (let j = 0; j < 8; j++) {
        const a = u + rand() * 17 - 8, z = v * S + rand() * 6 + 9;
        const top = 39 + h * 0.86, end = top - 8 - rand() * h * 0.31;
        const w = rand() * 0.8 + 0.44;
        m.quad([a, top, z - 3], [a + w, top, z - 3], [a + w - 1, end, z + 4],
          [a - 1, end, z + 4], j % 2 ? 0x386052 : 0x769044, [0, 0.32, 0.95], surface.fabric);
      }
    }
  }
  for (let j = -12; j < 12; j++) {
    const a = j / 12, b = (j + 1) / 12;
    m.beam(line(a), line(b), 1.9, 2.1, j % 2 ? 0xc58036 : 0xf1c46f, 0xffdd92);
    if (j % 3 !== 0 || Math.abs(j) > 10) continue;
    const [x, y, z] = line(a);
    m.box(x, y - 2.8, z, 2.1, 3.4, 2.2, red);
    for (let k = 0; k < 3; k++) {
      const h = y - 2.5 - k * 2.55, u = x + (k % 2 ? 1.1 : 0);
      m.quad([u, h, z], [u + 2.2, h, z], [u, h - 3.1, z + 0.7], [u - 2, h - 3.1, z + 0.7],
        0xfff5d4, [0, 0.81, 0.59], surface.fabric);
    }
  }

  // 河道内缘安置石组，留出桥桩、浅滩、瀑口和水轮的空间。
  for (let v = 170; v < 881; v += 6 + Math.floor(rand() * 14)) {
    if (v > 270 && v < 331 || v > 421 && v < 525 || v > 562 && v < 624 || v > 751 && v < 795) continue;
    const { center, radius, level } = riverAt(v);
    for (const s of [-1, 1]) {
      const x = center + s * (radius - 3 + rand() * 9), h = world.heights.ground(x, v);
      if (h > level + 17 || world.heights.road(x, v) < 12) continue;
      const stone = world.block(x, v, 'grove');
      const r = 3.8 + rand() * 8.4;
      boulder(stone, x, h - 1.3, v * S, r, r * 0.89, r * 0.96, x * 13, rand() < 0.42);
      boulder(stone, x - r * s, level - 0.6, v * S + 3, r * 0.68, r * 0.48, r * 0.6, x * 42);
      world.root(x, v, r * 2, r * 1.4, 0.56);
    }
  }
}
