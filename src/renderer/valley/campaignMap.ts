import { getProjectedHexPolygon, hexKey, pixelToHex } from '../../core/hex';
import { own, sameTurn, type Army, type Faction, type Turn } from '../../strategy/expedition';
import type { Reconnaissance } from '../../strategy/visibility';
import { onDeck, projection, type ValleyTile, type ValleyWorld } from '../../strategy/valley';
import type { MapLayer } from './motion';
import { firelight, flatSignalY, signalsOf } from './marchLight';
import { flatMist } from './flatMist';
import { deckY } from './bridge';
import { WIDTH, HEIGHT, smooth } from './relief';
import { outdoorColor, SURFACE } from './sunlight';
import { shadowRun } from './paint';
import type { Sky } from './weather';
import { distanceToBody, marchContour, rimLight, rimShade, traceInk, type Contour, type Trace } from './marchContour';
import { marchFrame, marchLift } from './marchSprites';
import { models } from './marchRoster';
import { AuraBrush } from '../sprites/aura/brush';
import { drawAura } from './flatAura';
import { mix } from '../spring/pixels';
import type { BlockArea } from './terrainBlock';

export const banners: Record<Faction, number> = {
  生命: 0xe4443b, 自然: 0x3ada9f, 力量: 0xffad38, 死亡: 0xbb89ff, 秩序: 0x6bcaff, 混沌: 0xff798a,
};
const ink = '#201729', gold = '#ffdf80', ivory = '#fff6cd', teal = '#82ffe3';
const hex = (color: number) => '#' + color.toString(16).padStart(6, '0');

export interface Journey {
  army: Army;
  from: ValleyTile;
  to: ValleyTile;
  fraction: number;
  continued: boolean;
  elapsed: number;
}
export type Destination = Pick<ValleyTile, 'key' | 'q' | 'r'>;

export interface OrdersView {
  sight: Reconnaissance<ValleyTile>;
  gallery: boolean;
  active: Army;
  hover?: Destination;
  goal?: Destination;
  target?: Destination;
  route: string[];
  turns: Turn[];
  travel?: Journey;
  /** 仅在行军实际落格后记录来向，不把镜头方位写入战役存档。 */
  arrivedFrom: WeakMap<Army, ValleyTile>;
  grid: boolean;
}

// 未进入视野的队伍由上层排除。仅为操作中的军团保留遮挡提示。
export function traceOf(view: OrdersView, army: Army): Trace | undefined {
  if (view.active === army || view.travel?.army === army) return 'active';
  if (view.hover?.key === army.tile) return 'hover';
}

function edge(tile: ValleyTile, scale: number) {
  const p = new Path2D();
  const points = getProjectedHexPolygon(tile, projection, tile.v - tile.y + 1, scale);
  for (const {x,y} of points) {
    const dy = onDeck(tile) ? deckY(x) - tile.y + (x - tile.x) * 0.18 : 0;
    p.lineTo(x,y + dy);
  }
  p.closePath();
  return p;
}

// 军团脚下沿用五个快捷键对应的像素数字。
const numbers = [
  [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7],
  [5, 5, 7, 1, 1], [7, 4, 7, 1, 7],
];

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  for (let j = -r; j <= r; j++) {
    const d = r - Math.abs(j);
    ctx.fillRect(x - d,y + j,2 * d + 1,1);
  }
}

export function onInsignia(dx: number, dy: number, slot: number) {
  if (!numbers[slot]) return Math.abs(dx - 0.5) + Math.abs(dy - 0.5) <= 5;
  return dx >= -6 && dx < 7 && dy >= -5 && dy < 6;
}

export function insignia(ctx: CanvasRenderingContext2D, x: number, y: number, color: number, slot: number, current: boolean) {
  const digit = numbers[slot];
  if (!digit) {
    diamond(ctx,x,y,4,ink);
    diamond(ctx,x,y,3,hex(color));
    diamond(ctx,x - 1,y - 1,1,ivory);
    return;
  }
  ctx.fillStyle = ink;
  ctx.fillRect(x - 6,y - 5,13,11);
  ctx.fillStyle = current ? gold : hex(color);
  ctx.fillRect(x - 5,y - 4,11,9);
  if (current) ctx.fillRect(x - 8,y,17,1);
  ctx.fillStyle = hex(mix(color,0x211725,current ? 0.24 : 0.52));
  ctx.fillRect(x - 4,y - 3,9,7);
  ctx.fillStyle = ivory;
  for (let j = 0; j < 5; j++) {
    for (let u = 0; u < 3; u++) if (digit[j] & (4 >> u)) ctx.fillRect(x + u - 1,y + j - 2,1,1);
  }
}

// 桥头从指令层扣除实体，外区按前景透明度裁出内沿。每种姿态只制作一次相应的蒙版。
const masks = new WeakMap<Contour, Map<string, HTMLCanvasElement>>();
function contourMask(shape: Contour, trace?: Trace, night = false, flying = false) {
  let cache = masks.get(shape);
  if (!cache) masks.set(shape, cache = new Map());
  const key = trace ? trace + +night + +flying : 'body';
  const old = cache.get(key);
  if (old) return old;
  const c = document.createElement('canvas');
  c.width = shape.width;
  c.height = shape.height;
  const ctx = c.getContext('2d')!, image = ctx.createImageData(c.width, c.height);
  const ink = trace && traceInk(trace, night);
  for (let i = 0; i < shape.edge.length; i++) {
    const mark = shape.edge[i];
    if (!mark || ink && mark !== rimLight && mark !== rimShade) continue;
    const k = i * 4;
    if (!ink) {
      image.data[k + 3] = 255;
      continue;
    }
    const color = mark === rimLight ? ink.light : ink.dark;
    const dy = shape.y + Math.floor(i / shape.width) / 2;
    const hem = flying ? 1 : smooth(0, 3.25, -dy);
    image.data[k] = color >> 16;
    image.data[k + 1] = (color >> 8) & 255;
    image.data[k + 2] = color & 255;
    image.data[k + 3] = 255 * ink.strength * (mark === rimLight ? 1 : 0.54) * hem;
  }
  ctx.putImageData(image, 0, 0);
  cache.set(key, c);
  return c;
}

type Foreground = (ctx: CanvasRenderingContext2D, box: BlockArea, v: number) => boolean;

// 两张局部画布在所有军团间轮用，范围包含武器、长投影和提灯。无需读取屏幕像素。
function scratch() {
  const canvas = document.createElement('canvas');
  canvas.width = 224;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

// 扩展区域和桥头使用相同的角色、地面反光和天光，移动到另一片林地时重新着色。
type Figure = {
  x: number; y: number; body: HTMLCanvasElement; shade: HTMLCanvasElement;
};
const sprites = [new WeakMap<object, Figure>(), new WeakMap<object, Figure>()];
function sprite(frame: ReturnType<typeof marchFrame>, night: boolean, x: number, y: number,
  tile: ValleyTile, flying: boolean) {
  const cache = sprites[+night], old = cache.get(frame);
  if (old && old.x === x && old.y === y) return old;
  const { x0, x1, y0, y1 } = frame;
  const body = document.createElement('canvas'), shade = document.createElement('canvas');
  body.width = shade.width = (x1 - x0 + 1) * 2;
  body.height = shade.height = (y1 - y0 + 1) * 2;
  const ctx = body.getContext('2d')!, image = ctx.createImageData(body.width, body.height);
  const mask = ctx.createImageData(body.width, body.height);
  const ground = tile.terrain === 'water' || tile.terrain === 'ford' ? 0x35a8ae :
    tile.terrain === 'road' || tile.terrain === 'rope' ? 0xe7ab69 : tile.elevation > 264 ? 0xcadddf : 0x9abc55;
  const { pixels } = frame;
  for (let i = 0; i < pixels.length; i++) {
    const dx = pixels.dx[i], dy = pixels.dy[i], rgb = pixels.rgb[i], alpha = pixels.alpha[i];
    const k = ((dy - y0) * body.width + dx - x0) * 8;
    const base = mix(rgb, ground, smooth(24, 0, -dy / frame.scale) * (flying ? 0.035 : 0.12));
    const c = mix(outdoorColor(x + dx, y + dy, base, SURFACE.unit, night), base, night ? 0.23 : 0.13);
    image.data[k] = c >> 16;
    image.data[k + 1] = (c >> 8) & 255;
    image.data[k + 2] = c & 255;
    image.data[k + 3] = 255 * alpha;
    if (dy >= 0) continue;
    mask.data[k] = 27;
    mask.data[k + 1] = 26;
    mask.data[k + 2] = 56;
    mask.data[k + 3] = 255 * alpha;
  }
  ctx.putImageData(image, 0, 0);
  shade.getContext('2d')!.putImageData(mask, 0, 0);
  const figure = { x, y, body, shade };
  cache.set(frame, figure);
  return figure;
}

export function campaignMap(world: ValleyWorld, view: OrdersView) {
  const brush = new AuraBrush();
  const mist = flatMist(view.sight);
  const cover = scratch(), figure = scratch();
  const friends = world.armies.filter(own);
  const actors = world.armies.map(army => ({ army, slot: friends.indexOf(army) }));
  const shown = (army: Army) => !view.gallery && view.sight.canSee(army.tile);
  const tileOf = (army: Army) => world.tiles.get(army.tile)!;
  const bodies: { army: Army; slot: number; x: number; y: number; shape: Contour }[] = [];
  const cells = new Map<string, ValleyTile[]>();
  for (const tile of world.tiles.values()) {
    const k = Math.floor(tile.x / 160) + ',' + Math.floor(tile.y / 100);
    if (!cells.has(k)) cells.set(k,[]);
    cells.get(k)!.push(tile);
  }
  function nearby(x: number, y: number, w: number, h: number, visit: (t: ValleyTile) => void) {
    for (let u = Math.floor(x / 160); u <= Math.floor((x + w) / 160); u++) {
      for (let v = Math.floor(y / 100); v <= Math.floor((y + h) / 100); v++) {
        cells.get(u + ',' + v)?.forEach(visit);
      }
    }
  }
  function pick(x: number, y: number): Destination | undefined {
    for (let i = bodies.length - 1; i >= 0; i--) {
      const p = bodies[i];
      if (shown(p.army) && onInsignia(x - p.x, y - p.y - 7, p.slot)) return tileOf(p.army);
    }
    let hovered: ValleyTile | undefined, best = 1;
    for (let i = bodies.length - 1; i >= 0; i--) {
      const p = bodies[i];
      if (!shown(p.army)) continue;
      const d = distanceToBody(p.shape, x - p.x, y - p.y);
      if (d === 0) return tileOf(p.army);
      if (d < best) { best = d; hovered = tileOf(p.army); }
    }
    if (hovered) return hovered;
    for (const fire of signalsOf(view.sight)) {
      if ((x - fire.x) ** 2 + (y - flatSignalY(fire)) ** 2 <= 100) return fire.cell;
    }
    nearby(x - 26,y - 13,52,26,t => {
      if (!view.sight.tiles.has(t.key)) return;
      const d = ((x - t.x) / 26) ** 2 + ((y - t.y) / 13) ** 2;
      if (d < best) { best = d; hovered = t; }
    });
    if (hovered) return hovered;
    // 未知处只取朝向，不能靠拾取高度判断山脉、河流和建筑的位置。
    const here = tileOf(view.active);
    const cell = pixelToHex(x, y + here.v - here.y, projection), key = hexKey(cell);
    if (world.tiles.has(key) && !view.sight.tiles.has(key)) return { ...cell, key };
  }

  function positions() {
    return actors.filter(a => shown(a.army)).map(({ army, slot }) => {
      const here = tileOf(army), step = view.travel?.army === army ? view.travel : undefined;
      const there = step?.to ?? here, t = step?.fraction ?? 0;
      const x = Math.round(here.x + (there.x - here.x) * t);
      const v = Math.round(here.v + (there.v - here.v) * t);
      const deck = onDeck(here) && onDeck(there);
      const y = deck ? deckY(x) : Math.round(here.y + (there.y - here.y) * t);
      const left = step ? there.x < here.x : army.left;
      const flying = models[army.troops[0].unit].flying;
      const center = x > 96 && x < WIDTH - 96 && y > 96 && y < HEIGHT - 115;
      return { army, slot, x, y, v, deck, left, flying, moving: !!step, center,
        elapsed: step?.elapsed, trace: traceOf(view, army) };
    }).sort((a,b) => a.v - b.v);
  }

  // 格线只随镜头或开关变化，按空间分组缓存轮廓。行军时不重复描整张地图。
  const outlines = new Map<ValleyTile[], [Path2D, Path2D]>();
  let grid: HTMLCanvasElement | undefined, gridArea: BlockArea | undefined;
  let gridRevision = -1;
  function drawGrid(ctx: CanvasRenderingContext2D, area: BlockArea) {
    if (gridRevision !== view.sight.revision) {
      gridRevision = view.sight.revision;
      gridArea = undefined;
      outlines.clear();
    }
    if (!view.grid) {
      grid = undefined;
      gridArea = undefined;
      return;
    }
    if (!grid || gridArea !== area || grid.width !== ctx.canvas.width || grid.height !== ctx.canvas.height) {
      grid ??= document.createElement('canvas');
      gridArea = area;
      grid.width = ctx.canvas.width;
      grid.height = ctx.canvas.height;
      const inkLayer = grid.getContext('2d')!;
      inkLayer.setTransform(ctx.getTransform());
      const land = new Path2D(), water = new Path2D();
      for (let u = Math.floor((area.x - 26) / 160); u <= Math.floor((area.x + area.w + 26) / 160); u++) {
        for (let v = Math.floor((area.y - 14) / 100); v <= Math.floor((area.y + area.h + 14) / 100); v++) {
          const batch = cells.get(u + ',' + v);
          if (!batch) continue;
          let paths = outlines.get(batch);
          if (!paths) {
            paths = [new Path2D(), new Path2D()];
            for (const t of batch) {
              if (view.sight.tiles.has(t.key) && t.terrain !== 'cliff' && t.terrain !== 'building') paths[+(t.terrain === 'water')].addPath(edge(t, 1));
            }
            outlines.set(batch, paths);
          }
          land.addPath(paths[0]);
          water.addPath(paths[1]);
        }
      }
      inkLayer.globalAlpha = 0.24;
      inkLayer.strokeStyle = ink;
      inkLayer.lineWidth = 1.45;
      inkLayer.stroke(land);
      inkLayer.stroke(water);
      inkLayer.lineWidth = 0.55;
      inkLayer.strokeStyle = ivory;
      inkLayer.stroke(land);
      inkLayer.strokeStyle = teal;
      inkLayer.stroke(water);
    }
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(grid, 0, 0);
    ctx.restore();
  }

  type Position = ReturnType<typeof positions>[number];
  let bridgeCover: ((x: number, y: number, v: number, deck: boolean) => boolean) | undefined;
  // 按行合并前景覆盖的连续区段。指令蒙版和提灯只能作用于真正露出的区域。
  function clipBridge(ctx: CanvasRenderingContext2D, a: Position, shape: Contour, lit: boolean) {
    if (!bridgeCover) return;
    const left = a.x + Math.min(shape.x, lit ? -34 : 0);
    const top = a.y + Math.min(shape.y, lit ? -38 : 0);
    const right = a.x + Math.max(shape.x + shape.width / 2, lit ? 34 : 0);
    const bottom = a.y + Math.max(shape.y + shape.height / 2, lit ? 13 : 0);
    let blocked: Path2D | undefined;
    for (let row = top; row < bottom; row++) {
      let start = left;
      for (let x = left; x <= right; x++) {
        if (x < right && bridgeCover(x, row, a.v, a.deck)) continue;
        if (start < x) (blocked ??= new Path2D()).rect(start, row, x - start, 1);
        start = x + 1;
      }
    }
    if (!blocked) return;
    blocked.rect(left, top, right - left, bottom - top);
    ctx.clip(blocked, 'evenodd');
  }
  let dirty = true;
  const layer: MapLayer = {
    get changed() { return dirty || !!view.travel; },
    draw(dst,time,sky,leaves,shadows,company) {
      bridgeCover = (x, y, v, deck) => company.covered(x, y, v, deck, leaves);
      const armyPaint = positions().filter(a => a.center).map(a => company.place(dst, a.elapsed ?? time + a.army.id * 0.23,
        a.army.troops[0].unit,sky,leaves,shadows,a,time + a.army.id * 0.47));
      for (const paint of armyPaint) paint?.();
    },
  };

  function paint(ctx: CanvasRenderingContext2D, time: number, night: boolean, area: BlockArea,
    sky: Sky, foreground: Foreground) {
    dirty = false;
    bodies.length = 0;
    if (view.gallery) return;
    const { active, route, turns, target, hover } = view;
    const line = (path: Path2D,color: string, width = 1.1) => {
      ctx.strokeStyle = ink; ctx.lineWidth = width + 0.9; ctx.stroke(path);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(path);
    };
    mist(ctx, time, night, area);
    drawGrid(ctx, area);
    let last = tileOf(active);
    for (let i = 0; i < route.length; i++) {
      const next = world.tiles.get(route[i])!;
      const color = sameTurn(turns[i], world) ? teal : '#b5b1fe';
      const stop = i === route.length - 1 || !sameTurn(turns[i], turns[i + 1]);
      for (let j = 1; j < 6; j++) {
        const x = Math.round(last.x + (next.x - last.x) * j / 6);
        const y = Math.round(last.y + (next.y - last.y) * j / 6);
        ctx.fillStyle = ink;
        ctx.fillRect(x,y + 1,2,2);
        ctx.fillStyle = color;
        ctx.fillRect(x,y,2,2);
      }
      if (stop) line(edge(next,0.81),color);
      diamond(ctx,next.x,next.y,stop ? 4 : 2,ink);
      diamond(ctx,next.x,next.y,stop ? 3 : 1,stop ? gold : color);
      last = next;
    }
    const end = target && !view.sight.signals.has(target.key) && view.sight.tiles.get(target.key);
    const over = hover && !view.sight.signals.has(hover.key) && view.sight.tiles.get(hover.key);
    if (end && !route.length && end.key !== active.tile) line(edge(end,0.81),'#ff6646');
    if (over && over !== end) line(edge(over,0.81),ivory);
    line(edge(tileOf(active),0.81),gold);
    for (const fire of signalsOf(view.sight)) {
      const y = flatSignalY(fire);
      if (fire.x < area.x - 22 || fire.x > area.x + area.w + 22 || y < area.y - 22 || y > area.y + area.h + 22) continue;
      firelight(ctx, fire.x, y, 1, time, fire.x * 0.13, false, fire.cell.key === hover?.key);
    }
    const visible = positions().filter(a => a.x > area.x - 50 && a.x < area.x + area.w + 50 &&
      a.y > area.y - 30 && a.y < area.y + area.h + 55);
    for (const position of visible) {
      const stepTime = position.elapsed ?? time + position.army.id * 0.23;
      const actor = position.army.troops[0].unit;
      const lift = Math.round(marchLift(actor, stepTime, position.moving));
      const a = lift ? { ...position, y: position.y - lift } : position;
      const pose = marchFrame(actor, stepTime, a.moving, a.left, 2);
      const shape = marchContour(pose);
      bodies.push({ army: a.army, slot: a.slot, x: a.x, y: a.y, shape });
      if (a.center) {
        ctx.save();
        clipBridge(ctx, a, shape, night && !!a.army.torch);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(contourMask(shape), a.x + shape.x, a.y + shape.y, shape.width / 2, shape.height / 2);
        ctx.globalCompositeOperation = 'source-over';
        if (night && a.army.torch) torch(ctx, a);
        ctx.restore();
        continue;
      }
      const { body, shade } = sprite(pose, night, a.x, a.y, tileOf(a.army), a.flying);
      const box = { x: a.x - 36, y: a.y - 48, w: cover.canvas.width / 2, h: cover.canvas.height / 2 };
      cover.setTransform(2, 0, 0, 2, -2 * box.x, -2 * box.y);
      cover.clearRect(box.x, box.y, box.w, box.h);
      const masked = foreground(cover, box, a.v);
      const pen = masked ? figure : ctx;
      if (masked) {
        pen.setTransform(2, 0, 0, 2, -2 * box.x, -2 * box.y);
        pen.clearRect(box.x, box.y, box.w, box.h);
      }
      if (!night) {
        pen.save();
        pen.globalAlpha = sky.lightAt(a.x, a.y) * 0.41;
        pen.transform(1, 0, -shadowRun - Math.sin(time * 0.106) * 0.074,
          -shadowRun / 3 - Math.sin(time * 0.083) * 0.039, a.x, position.y);
        pen.drawImage(shade, pose.x0, pose.y0 - lift, body.width / 2, body.height / 2);
        pen.restore();
      }
      const width = pose.scale * 20;
      pen.save();
      pen.translate(a.x, position.y);
      pen.scale(width, width * 0.4);
      const base = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
      base.addColorStop(0, a.flying ? '#15152c61' : '#15152cc7');
      base.addColorStop(1, '#191c3700');
      pen.fillStyle = base;
      pen.fillRect(-1, -1, 2, 2);
      pen.restore();
      const fx = pose.aura && brush.paint(pose.aura, time + a.army.id * 0.47, pose.left);
      if (fx) drawAura(pen, fx.back, a.x, a.y, pose.spacing);
      pen.drawImage(body, a.x + pose.x0, a.y + pose.y0, body.width / 2, body.height / 2);
      if (fx) drawAura(pen, fx.front, a.x, a.y, pose.spacing);
      if (night && a.army.torch) torch(pen, a);
      if (masked) {
        pen.globalCompositeOperation = 'destination-out';
        pen.drawImage(cover.canvas, box.x, box.y, box.w, box.h);
        pen.globalCompositeOperation = 'source-over';
        ctx.drawImage(pen.canvas, box.x, box.y, box.w, box.h);
        if (a.trace) {
          cover.globalCompositeOperation = 'source-in';
          cover.drawImage(contourMask(shape, a.trace, night, a.flying),
            a.x + shape.x, a.y + shape.y, shape.width / 2, shape.height / 2);
          cover.globalCompositeOperation = 'source-over';
          ctx.drawImage(cover.canvas, box.x, box.y, box.w, box.h);
        }
      }
    }
    function torch(ctx: CanvasRenderingContext2D, { x, y, left, flying, army }: Position) {
      const side = left ? -1 : 1;
      const top = y - (flying ? 14 : 11) + Math.round(0.7 * Math.sin(time * 3 + army.id));
      ctx.fillStyle = '#5b342f';
      for (let i = 0; i < 8; i++) ctx.fillRect(x + side * (4 + i), top - Math.floor(i / 2), 1, 1);
      firelight(ctx, x + side * 11, top, 1, time, army.id * 2.31, true);
    }
    for (const { army, slot, x, y } of visible) {
      insignia(ctx,x,y + 7,banners[army.faction],slot,army === active);
      if (army !== active) continue;
      const top = y - 36 - Math.round(1.5 * Math.sin(time * 4));
      for (let i = -5; i <= 5; i++) {
        const b = top + 2 - Math.abs(i);
        ctx.fillStyle = ink; ctx.fillRect(x + i,b - 1,1,4);
        ctx.fillStyle = ivory; ctx.fillRect(x + i,b,1,1);
        ctx.fillStyle = gold; ctx.fillRect(x + i,b + 1,1,1);
      }
    }
  }
  return { draw: layer, paint, pick, invalidate() { dirty = true; } };
}
