import { projection, spacing } from '../../strategy/valley';
import { getHexNeighbors, getProjectedHexPolygon, hexKey, hexLine, hexToPixel, type HexCoord } from '../../core/hex';
import { Ink, mix } from '../spring/pixels';
import { AuraBrush } from '../sprites/aura/brush';
import { auraPixels } from './flatAura';
import { bridgeBox, deckY, rail } from './bridge';
import { marchFrame, marchLift, stepFraction, type MarchActor, type MarchUnit } from './marchSprites';
import { marchContour, rimLight, rimShade, traceInk, type Trace } from './marchContour';
import { aerialColor, GROUND, type Scene, shadowRun, SURFACE } from './paint';
import type { lighting } from './light';
import type { ShadowField } from './wind';
import type { FineFrame } from './fineFrame';
import { bridge, smooth, HEIGHT as H, WIDTH as W } from './relief';
import { blend, packed, type Sky } from './weather';

export const route = hexLine({ q: -8, r: 0 }, { q: 6, r: 0 });
const steps = route.map(cell => hexToPixel(cell, projection));

// 每段只在相邻格心间插值，抵达后才更新占格。桥心多停一会，方便看清脚下的格子。
const crossing = spacing / 68;
const arrivals = [0];
for (let i = 1; i < route.length; i++) {
  const dwell = i === 1 ? 1.2 : route[i - 1].q === 0 ? 1.65 : 0;
  arrivals.push(arrivals[i - 1] + dwell + crossing);
}
const end = arrivals[arrivals.length - 1] + 1.9, cycle = end + 2.2;
export const bridgeTime = arrivals[route.findIndex(cell => cell.q === 0 && cell.r === 0)] + 0.24;

export function position(time: number) {
  const t = time % cycle;
  const next = arrivals.findIndex(at => t < at);
  const index = next < 0 ? route.length - 1 : next - 1;
  const a = steps[index], b = next < 0 ? a : steps[next];
  const start = index === 0 || route[index].q === 0;
  const stop = next === steps.length - 1 || route[next]?.q === 0;
  const progress = next < 0 ? 0 : Math.max(0, Math.min(1, (t - arrivals[next]) / crossing + 1));
  const phase = stepFraction(progress, start, stop);
  return {
    index, t, moving: next >= 0 && (!start || phase > 0),
    x: a.x + (b.x - a.x) * phase,
    v: a.y + (b.y - a.y) * phase,
    alpha: smooth(end, end - 0.4, t) * (time < cycle ? 1 : smooth(0, 0.4, t)),
  };
}

export function marchFocus(time: number) {
  const { t, x } = position(time);
  const center = x + (steps[0].x - x) * smooth(end, cycle, t);
  return { x: center, y: bridge.axis(center) - bridge.deck(center) - 10 };
}

const front = rail('near');
function railing(x: number, y: number) {
  const i = x - bridgeBox.x, j = y - bridgeBox.y;
  return i >= 0 && j >= 0 && i < front.width && j < front.height && front.data[j * front.width + i];
}

function onBridge(x: number) {
  return x >= bridge.left && x <= bridge.right;
}

// 相邻格共用顶点高程，陆地边线在两角之间插值，桥面则贴着实际拱度。
function outline(cell: HexCoord, land: Scene['land'], scale: number) {
  const vertices = getProjectedHexPolygon(cell, projection, 1, scale).map(({ x, y }) => ({
    x, y, h: onBridge(x) ? bridge.deck(x) : land.height[land.index(x, y)],
  }));
  const edge = new Set<number>();
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length];
    const len = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 1.5);
    for (let j = 0; j < len; j++) {
      const x = Math.round(a.x + (b.x - a.x) * j / len);
      const v = a.y + (b.y - a.y) * j / len;
      const height = onBridge(x) ? bridge.deck(x) : a.h + (b.h - a.h) * j / len;
      const y = Math.round(v - height);
      edge.add(y * W + x);
    }
  }
  return Array.from(edge);
}

export interface FieldPosition {
  x: number; v: number; y: number; moving: boolean; left: boolean; deck: boolean; flying: boolean;
  trace?: Trace;
}

export function marchingCompany(scene: Scene, night: boolean, tint: ReturnType<typeof lighting>, frame?: FineFrame) {
  const { land, material, ground } = scene;
  const floor = (x: number, v: number) => onBridge(x) ? deckY(x) + Math.round(v - bridge.axis(x)) : land.ground(x, v);
  const covered = (x: number, y: number, v: number, deck: boolean, leaves?: Uint16Array) => {
    const k = y * W + x;
    if (deck && railing(x, y)) return true;
    if (leaves && leaves[k] > v + 3) return true;
    return ground[k] === GROUND.covered && (material[k] === SURFACE.solid || material[k] === SURFACE.foliage)
      && land.depth[k] > v + 4;
  };

  const tiles = route.map((cell, i) => {
    const { x, y: v } = steps[i], y = floor(x, v);
    return { center: y * W + x, edge: outline(cell, land, 1), inset: outline(cell, land, 0.76) };
  });
  // 桥上只有一列通路。只在岸边露出相邻陆格的纹理，不向水面铺格线。
  const known = new Set(route.map(hexKey));
  const banks = new Set<number>();
  for (const cell of route.flatMap(getHexNeighbors)) {
    const key = hexKey(cell);
    if (known.has(key)) continue;
    known.add(key);
    const { x, y: v } = hexToPixel(cell, projection);
    if (onBridge(x) || land.bank[land.index(x, v)] < 15) continue;
    for (const k of outline(cell, land, 1)) {
      if (ground[k] !== GROUND.covered && material[k] === SURFACE.solid) banks.add(k);
    }
  }

  const outlinePixels = [...banks, ...tiles.flatMap(t => [...t.edge, ...t.inset, t.center])];
  const gridLeft = Math.min(...outlinePixels.map(k => k % W)) - 2;
  const gridTop = Math.floor(Math.min(...outlinePixels) / W) - 2;
  const gridWidth = Math.max(...outlinePixels.map(k => k % W)) - gridLeft + 3;
  const gridHeight = Math.floor(Math.max(...outlinePixels) / W) - gridTop + 3;

  function grid(dst: Uint32Array, active: number, alpha: number, leaves?: Uint16Array) {
    const dark = packed(0x381e33), glow = packed(0xffeb8f), pale = packed(0xfff6ca);
    for (const k of banks) {
      if (!leaves?.[k]) dst[k] = blend(dst[k], pale, alpha * 0.23);
    }
    for (const [i, tile] of tiles.entries()) {
      const ahead = i > active;
      const strength = ahead ? 0.58 : 0.23;
      for (const k of tile.edge) {
        if (leaves?.[k] || ground[k] === GROUND.covered) continue;
        dst[k + W] = blend(dst[k + W], dark, alpha * strength);
        dst[k] = blend(dst[k], pale, alpha * strength);
      }
      if (!ahead) continue;
      const radius = i === tiles.length - 1 ? 3 : 2;
      for (let j = -radius; j <= radius; j++) {
        const k = tile.center + W * j, r = radius - Math.abs(j);
        for (let n = -r; n <= r; n++) {
          const color = Math.abs(n) === r ? dark : i === tiles.length - 1 ? packed(0xff9965) : glow;
          dst[k + n] = blend(dst[k + n], color, alpha * 0.96);
        }
      }
    }
    // 仅占用格有金边。用一圈深色底衬，保证站在浅色木板上也能辨认。
    for (const k of tiles[active].inset) {
      dst[k + W] = blend(dst[k + W], dark, alpha);
      dst[k - W] = blend(dst[k - W], dark, alpha * 0.78);
      dst[k - 1] = blend(dst[k - 1], dark, alpha * 0.72);
      dst[k + 1] = blend(dst[k + 1], dark, alpha * 0.72);
    }
    for (const k of tiles[active].inset) dst[k] = blend(dst[k], glow, alpha);
  }

  // 缓存各个站姿在当前格的固有光色，云影与枝叶遮挡仍随环境变化。
  const litPoses = new WeakMap<object, { tile: number; colors: Uint32Array }>();
  let spareColors: Uint32Array | undefined;
  const cast = new Set<number>();
  const shadow = packed(night ? 0x0e102a : 0x241c3c);
  const brush = new AuraBrush();

  // 先把所有部队的影子落在地面，再按前后顺序绘制人物。
  function place(dst: Uint32Array, time: number, unit: MarchActor, sky?: Sky, leaves?: Uint16Array,
    shadows?: ShadowField, point?: FieldPosition, clock = time) {
    const positionOnMap = point ? { ...point, alpha: 1, index: -1 } : position(time);
    const { index, alpha, moving } = positionOnMap;
    const x = Math.round(positionOnMap.x), v = Math.round(positionOnMap.v);
    if (alpha <= 0) return;
    const deck = point?.deck ?? true;
    const baseY = point?.y ?? floor(x, v);
    const lift = Math.round(marchLift(unit, time, moving)), flying = lift > 0;
    const y = baseY - lift;
    if (point && frame && !frame.visible(x - 32, y - 48, 128, 80)) return;
    const card = marchFrame(unit, time, moving, point?.left, frame ? 2 : 1);
    const { pixels, scale } = card;
    const trace = point ? point.trace : 'active';
    const ink = trace && traceInk(trace, night);
    const contour = frame ? marchContour(card) : undefined;
    if (contour) frame?.save(x + contour.x, y + contour.y, contour.width / 2, contour.height / 2);
    const light = sky?.lightAt(x, y) ?? 1;
    const run = shadows?.dx ?? shadowRun, drop = shadows?.dy ?? shadowRun / 3;
    const shadeY = (u: number, offset: number) => deck
      ? floor(u, v + bridge.axis(u) - bridge.axis(x) + offset)
      : baseY + Math.round(offset);
    const groundTint = deck ? 0xd79254 : material[baseY * W + x] === SURFACE.water ? 0x35a8ae
      : ground[baseY * W + x] === GROUND.meadow ? 0x9abc55 : 0xe7ab69;
    // 每个像素的投影位置也是判断阳光是否被建筑、树冠遮住的采样点。
    function projected(dx: number, dy: number) {
      const h = Math.max(0, lift - dy);
      const u = x + Math.floor(dx + h * run + 0.5);
      const row = shadeY(u, h * drop);
      if (u < 0 || u >= W || row < 0 || row >= H) return -1;
      if (deck && onBridge(u) && row > deckY(u) + bridge.half) return -1;
      return row * W + u;
    }

    if (!night) {
      cast.clear();
      let left = W, right = 0, top = H, bottom = 0;
      for (let i = 0; i < pixels.length; i++) {
        const dx = pixels.dx[i], dy = pixels.dy[i], opacity = pixels.alpha[i];
        if (dy >= 0 || opacity < 0.4) continue;
        const k = projected(dx, dy);
        if (k < 0 || covered(k % W, Math.floor(k / W), v, deck, leaves) || leaves?.[k]) continue;
        const col = k % W, row = k / W | 0;
        left = Math.min(left, col);
        right = Math.max(right, col);
        top = Math.min(top, row);
        bottom = Math.max(bottom, row);
        cast.add(k);
      }
      if (cast.size) frame?.save(left, top, right - left + 1, bottom - top + 1);
      for (const k of cast) {
        const sun = 1 - (shadows?.shade[k] ?? 0) / 165;
        dst[k] = blend(dst[k], shadow, light * alpha * 0.4 * sun);
      }
    }
    const rx = Math.round(18 * scale), ry = Math.round(7 * scale);
    frame?.save(x - rx, baseY - ry - 12, rx * 2 + 1, ry * 2 + 25);
    for (let j = -ry; j <= ry; j++) {
      for (let i = -rx; i <= rx; i++) {
        const amount = 1 - (i / rx) ** 2 - (j / ry) ** 2;
        if (amount <= 0) continue;
        const u = x + i, row = shadeY(u, j);
        const k = row * W + u;
        if (covered(u, row, v, deck, leaves)) continue;
        dst[k] = blend(dst[k], shadow, amount * alpha * (flying ? 0.29 : 0.66));
      }
    }
    if (!point) {
      frame?.save(gridLeft, gridTop, gridWidth, gridHeight);
      grid(dst, index, alpha, leaves);
    }

    const tile = y * W + x;
    let pose = moving ? undefined : litPoses.get(pixels);
    if (pose?.tile !== tile) {
      const colors = moving && spareColors && spareColors.length >= pixels.length ? spareColors : new Uint32Array(pixels.length);
      if (moving) spareColors = undefined;
      for (let i = 0; i < pixels.length; i++) {
        const dx = pixels.dx[i], dy = pixels.dy[i], rgb = pixels.rgb[i];
        const u = x + Math.floor(dx), j = y + Math.floor(dy);
        const bounce = smooth(24, 0, -dy / scale) * (flying ? 0.035 : 0.12);
        const base = mix(rgb, groundTint, bounce);
        const lit = tint(u, j, aerialColor(base, u, j, scene.expanded), SURFACE.unit);
        colors[i] = mix(lit, base, night ? 0.23 : 0.13);
      }
      pose = { tile, colors };
      if (!moving) litPoses.set(pixels, pose);
    }
    const { colors } = pose;
    const particle = (dx: number, dy: number, rgb: number, opacity: number) => {
      const u = x + Math.floor(dx / card.density), j = y + Math.floor(dy / card.density);
      if (u < 0 || u >= W || j < 0 || j >= H || covered(u, j, v, deck, leaves)) return;
      if (frame) frame.dot(x * 2 + dx, y * 2 + dy, packed(rgb), opacity * alpha);
      else dst[j * W + u] = blend(dst[j * W + u], packed(rgb), opacity * alpha);
    };
    return () => {
      const fx = card.aura && brush.paint(card.aura, clock, card.left, frame?.distant ?? true);
      if (fx) {
        frame?.save(x + card.x0 - 14, y + card.y0 - 14, card.x1 - card.x0 + 29, card.y1 - card.y0 + 29);
        auraPixels(fx.back, card.spacing * card.density, particle);
      }
      for (let i = 0; i < pixels.length; i++) {
        const dx = pixels.dx[i], dy = pixels.dy[i], opacity = pixels.alpha[i];
        const u = x + Math.floor(dx), j = y + Math.floor(dy), k = j * W + u;
        if (u < 0 || u >= W || j < 0 || j >= H) continue;
        if (covered(u, j, v, deck, leaves)) {
          // 前景保持原色，只在被挡住的轮廓上留细线。树冠和高墙同样能挡住飞行单位。
          if (ink && frame && contour) {
            const mark = contour.edge[2 * ((dy - contour.y) * contour.width + dx - contour.x)];
            if (mark === rimLight || mark === rimShade) {
              const hem = flying ? 1 : smooth(0, 3.25, -dy);
              const strength = ink.strength * (mark === rimLight ? 1 : 0.54) * hem;
              frame.dot((x + dx) * 2, (y + dy) * 2, packed(mark === rimLight ? ink.light : ink.dark), strength * alpha);
            }
          }
          continue;
        }
        let base = colors[i];
        const shade = night || flying ? 0 : (shadows?.shade[projected(dx, dy)] ?? 0) / 142;
        if (!night) {
          const edge = smooth(30, 60, (-dy - dx * 0.48) / scale);
          base = mix(base, 0xffcb79, edge * light * (1 - shade) * 0.15);
        }
        const color = shade ? mix(base, 0x242043, shade * (0.18 + 0.19 * light)) : base;
        const amount = opacity * alpha;
        if (frame) frame.dot((x + dx) * 2, (y + dy) * 2, packed(color), amount);
        else dst[k] = blend(dst[k], packed(color), amount);
      }
      if (fx) auraPixels(fx.front, card.spacing * card.density, particle);
      // 所有阴影先画，人物闭包执行完才能交回本次行军的颜色缓冲。
      if (moving && (!spareColors || colors.length > spareColors.length)) spareColors = colors;
    };
  }

  return {
    place, covered,
    paint(p: Ink, unit: MarchUnit, zoom: number) {
      const dst = new Uint32Array(p.rgba().buffer);
      place(dst, bridgeTime, unit)?.();
      // 地形和人物已经在同一张底稿上，导出时按相同的整数倍率放大。
      const out = zoom === 1 ? p : new Ink(p.width * zoom, p.height * zoom);
      for (let i = 0; i < p.data.length; i++) {
        const c = packed(dst[i]);
        if (zoom === 1) p.data[i] = c;
        else out.rect(i % W * zoom, Math.floor(i / W) * zoom, zoom, zoom, c);
      }
      return out;
    },
  };
}
