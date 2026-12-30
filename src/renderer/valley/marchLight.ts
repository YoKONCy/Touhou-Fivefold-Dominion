import { hexDistance, hexToPixel } from '../../core/hex';
import { projection, type ValleyTile } from '../../strategy/valley';
import type { Destination, OrdersView } from './campaignMap';

type Sight = OrdersView['sight'];
interface Signal {
  cell: Destination;
  x: number;
  v: number;
  reference: ValleyTile;
}
const cache = new WeakMap<Sight, { revision: number; points: Signal[] }>();

// 未探索的灯火只借最近一格已知地面的高度。绘制、点选都不查雾里的地形和军团。
export function signalsOf(sight: Sight) {
  const old = cache.get(sight);
  if (old?.revision === sight.revision) return old.points;
  const points: Signal[] = [];
  for (const [key, cell] of sight.signals) {
    let reference = sight.tiles.get(key);
    if (!reference) {
      let closest = Infinity;
      for (const tile of sight.tiles.values()) {
        const distance = hexDistance(tile, cell);
        if (distance < closest) { closest = distance; reference = tile; }
      }
    }
    if (!reference) continue;
    const { x, y: v } = hexToPixel(cell, projection);
    points.push({ cell: { key, ...cell }, x, v, reference });
  }
  cache.set(sight, { revision: sight.revision, points });
  return points;
}

export function flatSignalY(fire: Signal) {
  return fire.v - (fire.reference.v - fire.reference.y) - 12;
}

// 一簇火光只表示发现了一支队伍，大小和明灭与对方人数、阵营无关。
export function firelight(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, t: number,
                          seed: number, carried = false, hover = false) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  const wave = Math.sin(t * 3.1 + seed) * 0.6 + Math.sin(t * 6.4 + seed * 1.7) * 0.4;
  const radius = (carried ? 20 : hover ? 18 : 14) + 1.4 * wave;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, '#ffc768cc');
  glow.addColorStop(0.27, '#ff922254');
  glow.addColorStop(0.68, '#ff6d1b15');
  glow.addColorStop(1, '#ff671400');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  ctx.globalCompositeOperation = 'source-over';
  if (carried) {
    ctx.fillStyle = '#632d2e';
    ctx.fillRect(-1, -3, 3, 7);
    ctx.fillStyle = '#ff8939';
    ctx.fillRect(-2, -1, 5, 3);
    ctx.fillRect(-1, -2, 3, 5);
    ctx.fillStyle = '#fff0a9';
    ctx.fillRect(-1, -1, 3, 3);
  } else {
    ctx.fillStyle = hover ? '#fff9dd' : '#ffb345';
    ctx.fillRect(-2, -1, 5, 3);
    ctx.fillRect(-1, -2 - Math.round(wave), 3, 5);
    ctx.fillRect(-6, 1, 2, 2);
    ctx.fillRect(5, -1, 2, 2);
    ctx.fillStyle = '#fff6c8';
    ctx.fillRect(-1, 0, 3, 1);
    ctx.fillRect(0, -1, 1, 3);
    for (let i = 0; i < 3; i++) {
      const f = (t * 0.69 + Math.abs(seed) + i / 3) % 1;
      ctx.globalAlpha = (1 - f) * 0.94;
      ctx.fillRect(Math.round(3 * Math.sin(t * 2 + i * 7) + f * 3), -3 - Math.floor(6 * f), 1, 1);
    }
  }
  ctx.restore();
}
