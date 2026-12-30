import { WORLD } from '../../strategy/regions';
import { WIDTH, HEIGHT, type Valley } from './relief';
import { riceEar, sedge } from './groundBrush';
import { wind, type Sky } from './weather';
import { provinces } from './provinceArt';
import { driftingFoam, highlights } from './provinceWater';
import { paintBlock, type BlockArea, type BlockJob, type BlockResult } from './terrainBlock';
import type { campaignMap } from './campaignMap';

const width = 320, height = 200, overlap = 48;
const chunks: BlockJob[] = [];
for (let j = 0; j < 8; j++) {
  for (let i = 0; i < 8; i++) {
    const coreColumn = i >= 2 && i < 6, coreRow = j >= 2 && j < 6;
    if (coreColumn && coreRow) continue;
    const left = i === 6 && coreRow, right = i === 1 && coreRow;
    const top = j === 6 && coreColumn, bottom = j === 1 && coreColumn;
    chunks.push({
      id: i + 8 * j, x: WORLD.west + i * width - (left ? overlap : 0),
      y: WORLD.north + j * height - (top ? overlap : 0),
      w: width + (left || right ? overlap : 0), h: height + (top || bottom ? overlap : 0),
    });
  }
}

function touches(a: BlockArea, b: BlockArea, pad = 0) {
  return a.x + a.w + pad > b.x && a.x < b.x + b.w + pad && a.y + a.h + pad > b.y && a.y < b.y + b.h + pad;
}

interface Chunk extends BlockJob {
  canvas: HTMLCanvasElement;
  surface: BlockResult;
  dark?: boolean;
  ready: boolean;
}

// 预览只保存稀疏色样。补齐地形时保留树木、院落、阴影的原生细节。
const preview = document.createElement('canvas');

function placeBlock(chunk: Chunk, dark: boolean) {
  if (chunk.dark === dark) return;
  const ctx = chunk.canvas.getContext('2d', { alpha: false })!;
  const source = dark ? chunk.surface.moon : chunk.surface.pixels;
  const { columns, rows } = chunk.surface;
  const layer = new ImageData(new Uint8ClampedArray(source.buffer), columns, rows);
  if (columns === chunk.w && rows === chunk.h) ctx.putImageData(layer, 0, 0);
  else {
    preview.width = columns;
    preview.height = rows;
    preview.getContext('2d', { alpha: false })!.putImageData(layer, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(preview, 0, 0, chunk.w, chunk.h);
  }
  chunk.dark = dark;
}

// 普通页面使用打包后的模块，单文件离线版从本地内嵌脚本启动同一份绘制程序。
export function terrainThread() {
  if (location.protocol === 'file:') {
    const source = document.getElementById('valley-terrain')?.textContent;
    if (!source) return;
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    try {
      return new Worker(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return new Worker(new URL('./terrainWorker.ts', import.meta.url), { type: 'module' });
}

function landscape(root: HTMLElement, land: Valley) {
  const cache = new Map<number, Chunk>();
  const foam = driftingFoam(land);
  const threads = new Map<Worker, number | null>();
  const pending = new Set<number>();
  let active: Chunk[] = [], dark = false;
  const parallel = navigator.hardwareConcurrency >= 6 ? 2 : 1;
  for (let i = 0; i < parallel && typeof Worker !== 'undefined'; i++) {
    let worker: Worker | undefined;
    try {
      worker = terrainThread();
      if (!worker) break;
      const port = worker;
      threads.set(port, null);
      port.onmessage = (event: MessageEvent<BlockResult>) => {
        threads.set(port, null);
        finish(event.data);
      };
      port.onerror = () => {
        const id = threads.get(port);
        if (id != null) pending.delete(id);
        threads.delete(port);
        port.terminate();
        dispatch();
      };
      port.postMessage(land.outerRoad);
    } catch {
      if (worker) {
        threads.delete(worker);
        worker.terminate();
      }
      break;
    }
  }

  function finish(result: BlockResult) {
    pending.delete(result.id);
    const chunk = cache.get(result.id);
    if (chunk) {
      chunk.surface = result;
      chunk.dark = undefined;
      if (chunk.canvas.parentNode) placeBlock(chunk, dark);
      chunk.ready = true;
    }
    dispatch();
  }

  // 每条线程只领取一块。镜头转向时，空闲线程直接从新视野中心继续绘制。
  function dispatch() {
    const free = (c: Chunk) => !c.ready && !pending.has(c.id);
    for (const [port, id] of threads) {
      if (id !== null) continue;
      const c = active.find(free);
      if (!c) return;
      threads.set(port, c.id);
      pending.add(c.id);
      port.postMessage({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h });
    }
    if (threads.size || pending.size) return;
    const next = active.find(free);
    if (!next) return;
    pending.add(next.id);
    requestAnimationFrame(() => {
      if (active.includes(next)) finish(paintBlock(next, land.outerRoad));
      else {
        pending.delete(next.id);
        dispatch();
      }
    });
  }

  function view(area: BlockArea) {
    const list = chunks.filter(c => touches(c, area, parallel > 1 ? 140 : 80));
    const wanted = new Set(list.map(c => c.id));
    for (const c of active) if (!wanted.has(c.id)) c.canvas.remove();
    const distance = (c: BlockJob) => (touches(c, area) ? 0 : 4096) +
      Math.hypot(c.x + c.w / 2 - area.x - area.w / 2, c.y + c.h / 2 - area.y - area.h / 2);
    active = list.sort((a,b) => distance(a) - distance(b)).map(b => {
      let chunk = cache.get(b.id);
      if (!chunk) {
        const canvas = document.createElement('canvas');
        canvas.width = b.w; canvas.height = b.h;
        canvas.style.left = b.x + 'px'; canvas.style.top = b.y + 'px';
        chunk = { ...b, canvas, surface: paintBlock(b, land.outerRoad, true), ready: false };
      }
      cache.delete(b.id);
      cache.set(b.id,chunk);
      if (!chunk.canvas.parentNode) {
        placeBlock(chunk, dark);
        root.append(chunk.canvas);
      }
      return chunk;
    });
    // 保留最近经过的少量地块，内存上限随当前可见区域缩放。
    while (cache.size > Math.max(14, active.length + 6 * parallel)) {
      const first = cache.keys().next().value!;
      cache.delete(first);
    }
    dispatch();
  }
  function animate(ctx: CanvasRenderingContext2D, t: number, night: boolean, distant: boolean,
    area: BlockArea, sky: Sky) {
    if (dark !== night) {
      dark = night;
      for (const block of active) placeBlock(block, dark);
    }
    for (const b of active) {
      if (!touches(b, area, 8)) continue;
      const { water, grass } = b.surface;
      highlights(ctx, water, b, area, t, night, distant, sky);
      if (distant) continue;
      for (let i = 0; i < grass.length; i++) {
        const k = grass[i] >> 2, kind = grass[i] & 3;
        const x = b.x + k % b.w, y = b.y + Math.floor(k / b.w);
        const gust = wind(x, y + 78, t), length = kind === sedge ? 7 : kind === riceEar ? 5 : 4;
        const tip = Math.round(gust * length * 0.45);
        ctx.fillStyle = night ? '#182a4b' : kind === riceEar ? '#804425' : '#193f38';
        ctx.globalAlpha = 0.46;
        ctx.fillRect(x, y - 1, 1, 2);
        ctx.fillRect(x + Math.round(tip * 0.44), y - length + 2, 1, length - 2);
        ctx.globalAlpha = (night ? 0.16 : 0.38) * (0.5 + sky.lightAt(x, y));
        ctx.fillStyle = night ? '#98cee5' : kind === riceEar ? '#fff498' : '#d6e783';
        ctx.fillRect(x + tip, y - length, kind === riceEar ? 2 : 1, 2);
      }
    }
    if (!distant) foam(ctx, area, t, night);
    ctx.globalAlpha = 1;
  }
  return { view, animate };
}

// 山谷本体保留细密的动态光照、前后遮挡和水轮。延伸区与本体共享坐标及镜头。
export function atlas(scene: HTMLElement, land: Valley, sky: Sky) {
  const core = document.createElement('div'), outer = document.createElement('div');
  core.className = 'heartland';
  outer.className = 'outlands';
  core.append(...Array.from(scene.children));
  scene.append(outer,core);
  const terrain = landscape(outer,land), details = provinces(land);
  function layer() {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    scene.parentElement!.append(canvas);
    return canvas.getContext('2d')!;
  }
  const weather = layer(), orders = layer();
  let area: BlockArea, changed = true, scale = 1, prev = -1, dark = false;
  function view(x: number,y: number,rx: number,ry: number,z: number) {
    if (area && z === scale && area.x === x - rx && area.y === y - ry &&
        area.w === rx * 2 && area.h === ry * 2) return;
    scale = z;
    area = { x: x - rx, y: y - ry, w: rx * 2, h: ry * 2 };
    changed = true;
    for (const ctx of [weather,orders]) {
      const w = Math.round(area.w * z), h = Math.round(area.h * z);
      const ratio = Math.min(devicePixelRatio,1.5,2560 / w,1600 / h);
      if (ctx.canvas.width !== Math.round(w * ratio) || ctx.canvas.height !== Math.round(h * ratio)) {
        ctx.canvas.width = Math.round(w * ratio);
        ctx.canvas.height = Math.round(h * ratio);
      }
      ctx.canvas.style.width = w + 'px';
      ctx.canvas.style.height = h + 'px';
      ctx.imageSmoothingEnabled = z * ratio < 1;
      const sx = ctx.canvas.width / w, sy = ctx.canvas.height / h;
      ctx.setTransform(z * sx,0,0,z * sy,Math.round(-area.x * z) * sx,Math.round(-area.y * z) * sy);
    }
    terrain.view(area);
    details.view(area);
  }
  function clear(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(area.x - 4,area.y - 4,area.w + 8,area.h + 8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(WORLD.west, WORLD.north, WORLD.east - WORLD.west, WORLD.south - WORLD.north);
    ctx.clip();
  }
  function draw(time: number, night: boolean, map: Pick<ReturnType<typeof campaignMap>, 'draw' | 'paint'>) {
    const tick = Math.floor(time * 14);
    const update = tick !== prev || changed || night !== dark;
    if (update) {
      const distant = scale < 1;
      clear(weather);
      sky.update(time, night);
      terrain.animate(weather, time, night, distant, area, sky);
      details.draw(weather, time, night, distant, sky);
      sky.draw(weather);
      weather.restore();
      dark = night;
      prev = tick;
    }
    if (update || map.draw.changed) {
      clear(orders);
      map.paint(orders, time, night, area, sky, details.foreground);
      orders.restore();
    }
    changed = false;
  }
  return {
    view, draw,
    needsPaint: () => changed,
    coreVisible: () => touches(area,{x:0,y:0,w:WIDTH,h:HEIGHT}),
  };
}
