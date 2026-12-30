import { riverAt, smooth } from '../../strategy/regions';
import { brook, ditch, lake, marsh } from './groundBrush';
import { seed, type Valley } from './relief';
import type { BlockArea } from './terrainBlock';
import type { Sky } from './weather';

// 河水顺坡南下，湖面顺风起横波，苇塘和田渠只在局部露出短促的水光。
export function highlights(ctx: CanvasRenderingContext2D, marks: Uint32Array, b: BlockArea,
  area: BlockArea, t: number, night: boolean, distant: boolean, sky: Sky) {
  for (let i = 0; i < marks.length; i += distant ? 3 : 1) {
    const k = marks[i] >>> 2, kind = marks[i] & 3;
    const x = b.x + k % b.w, y = b.y + Math.floor(k / b.w);
    if (x < area.x - 8 || x > area.x + area.w + 2 || y < area.y - 3 || y > area.y + area.h + 2) continue;
    const phase = kind === brook ? t * 3.6 - y * 0.54 + x * 0.062
      : kind === lake ? t * 2.1 - x * 0.143 - y * 0.27 : t * 1.43 - x * 0.16 + y * 0.59;
    const wave = Math.sin(phase) + 0.59 * Math.sin(t * 2.7 + y * 0.81 + x * 0.11);
    if (wave < 0.46) continue;
    const light = sky.lightAt(x, y);
    const sun = light > 0.69 && wave > 1.12;
    const w = kind === ditch ? 1.3 : kind === marsh ? 2.2 : 1 + ((x * 3 + y) & 3) * wave;
    ctx.fillStyle = night ? sun ? '#a5efff' : '#51b7dc' : sun ? '#fff3b2' : kind === marsh ? '#c9d794' : '#9be6d9';
    ctx.globalAlpha = (wave - 0.46) * (0.14 + light * 0.48);
    ctx.fillRect(x - Math.floor(w * 0.46), y, w, 0.85);
    if (sun && kind !== ditch) ctx.fillRect(x + 1, y + 1, 1.5, 0.5);
  }
}

// 河心岛将漂沫分向两股浅流。用同一份河道数据预留岸线，漂叶靠岸减速，遇到陆地不再绘制。
export function driftingFoam(land: Valley) {
  const rand = seed(73319);
  const stretches = [
    { start: -245, end: 191, width: 137, x: 569, level: 155, amount: 67 },
    { start: 793, end: 1204, width: 245, x: 682, level: -2, amount: 141 },
  ].map(r => ({
    ...r,
    channels: Array.from({length: r.end - r.start}, (_, i) => riverAt(i + r.start)),
    flecks: Array.from({length: r.amount}, () => ({
      side: rand() * 1.86 - 0.93, start: rand() * (r.end - r.start),
      phase: rand() * 6.28, length: 2 + rand() * 5, leaf: rand() < 0.14,
    })),
  }));
  return (ctx: CanvasRenderingContext2D, area: BlockArea, t: number, night: boolean) => {
    for (const r of stretches) {
      if (area.x > r.x + r.width || area.x + area.w < r.x - r.width ||
        area.y > r.end - r.level || area.y + area.h < r.start - r.level) continue;
      for (const f of r.flecks) {
        const speed = (f.leaf ? 13 : 18) - 7 * f.side ** 2;
        const step = Math.floor((f.start + speed * t) % r.channels.length);
        const v = r.start + step, y = v - r.level;
        if (y < area.y - 2 || y > area.y + area.h + 2) continue;
        const { center, radius } = r.channels[step];
        const fork = smooth(116, 30, Math.abs(v - 1052));
        const mid = center + (733 - center) * fork;
        const edge = center + Math.sign(f.side) * radius;
        const axis = mid + Math.sign(f.side) * 61 * fork;
        const x = Math.round(axis + Math.abs(f.side) * (edge - axis) + 2 * Math.sin(t * 1.63 + f.phase));
        if (x < area.x - 8 || x > area.x + area.w + 3 || land.sample(x, v).bank > -5) continue;
        const fade = smooth(0, 22, Math.min(step, r.channels.length - step));
        if (f.leaf) {
          ctx.globalAlpha = fade * (night ? 0.42 : 0.93);
          ctx.fillStyle = '#733539';
          ctx.fillRect(x, y, 3, 1.5);
          ctx.fillStyle = night ? '#cb91ac' : '#ffb341';
          ctx.fillRect(x, y - 1, 2, 1);
          ctx.fillRect(x + Math.round(Math.sin(f.phase + t)), y, 1, 1);
        } else {
          ctx.globalAlpha = fade * (0.39 + 0.33 * Math.sin(t * 1.84 + f.phase));
          ctx.fillStyle = night ? '#69dbed' : '#c7f6d9';
          ctx.fillRect(x, y, f.length, 0.7);
          ctx.fillRect(x - 1, y + 1.5, f.length * 0.39, 0.6);
        }
      }
    }
    ctx.globalAlpha = 1;
  };
}
