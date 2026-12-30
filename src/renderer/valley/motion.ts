import type { MarchActor } from './marchSprites';
import { marchingCompany } from './march';
import { makeActors } from './life';
import { lighting, litPainting } from './light';
import { paintValley } from './art';
import { WIDTH as W, HEIGHT as H, seed } from './relief';
import { skyLight, wind } from './weather';
import { banners, castShadows, grove, meadow, type ShadowField } from './wind';
import { river } from './stream';
import { bakeDetails, FineFrame } from './fineFrame';

function scenery(frame: FineFrame, expanded: boolean) {
  const scene = paintValley(false, false, undefined, 1, expanded);
  const sun = lighting(scene, false), moon = lighting(scene, true);
  function bake(night: boolean) {
    const tint = night ? moon : sun, p = litPainting(scene, night, tint);
    return {
      pixels: new Uint32Array(p.rgba().buffer),
      actors: makeActors(scene, night, frame),
      details: bakeDetails(scene, tint),
      company: marchingCompany(scene, night, tint, frame),
      flags: banners(scene, tint),
    };
  }
  const day = bake(false), night = bake(true);
  scene.details.clear();
  const maples = scene.trees.filter(tree => tree.width > tree.height && tree.y < H)
    .map(tree => ({ x: tree.x + (tree.width >> 1), y: tree.y + tree.height * 0.35, v: tree.v, size: tree.width }));
  const canopy = grove(scene, sun, moon, frame);
  scene.trees.length = 0;
  return {
    day, night, land: scene.land, lamps: scene.lamps, vents: scene.vents, maples,
    canopy, grass: meadow(scene, frame), shadows: castShadows(scene, frame), flow: river(scene, frame),
  };
}

// 雾与灯晕的透明度从中心向边缘缓降，复用同一张小图，不在每帧创建渐变。
function halo(color: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, color);
  glow.addColorStop(0.5, color + '56');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

type Company = ReturnType<typeof marchingCompany>;
export interface MapLayer {
  readonly changed: boolean;
  draw(
    pixels: Uint32Array, time: number, sky: ReturnType<typeof skyLight>,
    cover: Uint16Array, shadows: ShadowField, company: Company, frame: FineFrame,
  ): void;
}

export function valleyPlayer(canvas: HTMLCanvasElement, expanded = false) {
  const landscape = canvas.getContext('2d', { alpha: false })!;
  const air = document.createElement('canvas');
  air.width = W;
  air.height = H;
  air.setAttribute('aria-hidden', 'true');
  canvas.after(air);
  const ctx = air.getContext('2d')!;
  canvas.width = W * 2;
  canvas.height = H * 2;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  const frame = new FineFrame(), pixels = frame.pixels;
  const art = scenery(frame, expanded), sky = skyLight(expanded), rand = seed(731);
  const gold = halo('#ffae36'), dew = halo('#d8ff74');
  const fog = [halo('#fffad4'), halo('#87e5ff')];
  const dust = Array.from({ length: 117 }, () => ({
    x: rand() * W, y: rand() * H, rate: 0.45 + rand() * 0.78, phase: rand() * 6.28,
  }));
  const leaves = art.maples.flatMap(tree => Array.from({ length: tree.size > 56 ? 2 : 1 }, () => ({
    ...tree, offset: (rand() - 0.5) * tree.size * 0.59, phase: rand(), duration: 5 + rand() * 7,
    color: rand() < 0.51 ? '#ffb131' : '#eb5227',
  })));
  const smoke = art.vents.map(vent => ({ ...vent, phase: rand() * 4 }));
  let night = false;

  const cover = new Uint16Array(W * H);
  let shadows: ShadowField, lastScene = -1, mode = -1;
  function draw(time: number, marchTime: number, unit?: MarchActor, layer?: MapLayer) {
    const light = night ? art.night : art.day;
    const marching = unit !== undefined || layer !== undefined;
    const nextMode = +night + 2 * +marching;
    // 环境与水车共用节拍。行军和指令独立更新，平移越过预绘区或切昼夜时立即换景。
    const sceneTick = Math.floor(time * 14);
    const refresh = sceneTick !== lastScene || mode !== nextMode || frame.needsPaint();
    if (!refresh && !unit && !layer?.changed) return;
    if (refresh) {
      mode = nextMode;
      lastScene = sceneTick;
      frame.begin(light.pixels, light.details);
      sky.update(time, night);
      art.flow(pixels, time, night, sky);
      art.grass(pixels, time, night);
      shadows = art.shadows(pixels, time, night, sky);
      light.flags(pixels, time);
      const foreground = art.canopy(pixels, time, night, marching ? cover : undefined);
      light.actors(pixels, time, foreground, !marching);
    }
    if (unit) light.company.place(pixels, marchTime, unit, sky, cover, shadows, undefined, time)?.();
    layer?.draw(pixels, time, sky, cover, shadows, light.company, frame);
    frame.present(landscape, refresh);
    if (!refresh) return;
    // 大气在独立的低密度画布上合成，不反复覆盖已经着色的地表。
    ctx.clearRect(0, 0, W, H);
    if (!expanded) sky.draw(ctx);

    // 水雾自落潭处升起，风将雾团带向下游。近处的第二级瀑布雾面更宽。
    for (let i = 0; i < 36; i++) {
      const near = i >= 14, t = (time * (0.37 + i % 3 * 0.035) + i * 0.618) % 1;
      const x = (near ? 696 : 577) + Math.sin(i * 8.2) * (near ? 86 : 38);
      const y = (near ? 781 : 263) - t * (25 + 9 * Math.sin(i));
      if (!frame.visible(x - 46, y - 26, 108, 52)) continue;
      const r = Math.round(17 + t * 27);
      ctx.globalAlpha = (night ? 0.16 : 0.23) * Math.sin(Math.PI * t);
      ctx.drawImage(fog[+night], Math.round(x + t * 14 - r), Math.round(y - r * 0.54), 2 * r, r);
    }

    for (const { x, y, size, phase } of smoke) {
      if (!frame.visible(x - 24, y - 68, 90, 79)) continue;
      ctx.fillStyle = night ? '#899dd5' : '#fff2ca';
      const breeze = wind(x, y + 90, time);
      for (let k = 0; k < 13; k++) {
        const t = (time * 0.24 + phase + k / 13) % 1;
        const r = Math.round((0.26 + t) * size);
        ctx.globalAlpha = (1 - t) * 0.36;
        const u = Math.round(x + Math.sin(t * 9 + time) * 4 * t + (25 + breeze * 9) * t * t);
        const v = Math.round(y - 53 * t);
        ctx.fillRect(u - r, v - (r >> 1), r * 2, r);
        ctx.fillRect(u - (r >> 1), v - r, r, r * 2);
      }
    }
    for (const leaf of leaves) {
      const t = (time / leaf.duration + leaf.phase) % 1;
      if (t >= 0.52 || !frame.visible(leaf.x - 54, leaf.y - 10, 164, leaf.size + 20)) continue;
      const progress = t / 0.52, elapsed = t * leaf.duration, angle = elapsed * 4 + leaf.phase * 6.28;
      const breeze = wind(leaf.x, leaf.v, time);
      const x = Math.round(leaf.x + leaf.offset + 48 * progress + Math.sin(angle) * 7 + breeze * 5);
      const y = Math.round(leaf.y + progress * leaf.size * 0.64 + Math.sin(angle * 1.6) * 2);
      ctx.globalAlpha = Math.sin(Math.PI * progress) * (night ? 0.44 : 0.94);
      ctx.fillStyle = night ? '#8b89c5' : leaf.color;
      ctx.fillRect(x, y, Math.cos(angle) > 0 ? 3 : 1, 1);
      ctx.fillRect(x + 1, y + Math.sign(Math.sin(angle)), 1, 1);
    }
    for (const { x, y, rate, phase } of dust) {
      const u = Math.floor((x + Math.sin(phase + time * rate) * 10 + time * rate * (night ? 2 : 14) + W) % W);
      const v = Math.floor((y + 9 * Math.sin(phase + time * 0.78) + (night ? 0 : time * rate * 4) + H) % H);
      if (!frame.visible(u - 5, v - 5, 11, 11)) continue;
      const f = Math.sin(time * 2.4 + phase * 7);
      ctx.fillStyle = night ? '#fcff88' : '#fff7bd';
      ctx.globalAlpha = night ? 0.38 + f * 0.36 : sky.lightAt(u, v) * (0.41 + f * 0.29);
      ctx.fillRect(u, v, phase > 2 ? 2 : 1, 1);
      if (night && f > 0.28) {
        ctx.globalAlpha = f * 0.28;
        ctx.drawImage(dew, u - 5, v - 5, 11, 11);
      }
    }
    if (night) {
      for (const { x, y, size } of art.lamps) {
        if (!frame.visible(x - 1.5 * size, y - size, 3 * size, 2 * size + 9)) continue;
        const flicker = Math.sin(time * 3.5 + x) * 0.055 + Math.sin(time * 8.2 + y) * 0.026;
        ctx.globalAlpha = 0.22 + flicker;
        ctx.drawImage(gold, x - size, y - size, size * 2, size * 2);
        ctx.globalAlpha = 0.13 + flicker;
        ctx.drawImage(gold, x - size * 1.5, y + 9, size * 3, size);
      }
    }
    ctx.globalAlpha = 1;
  }
  return {
    draw, sky, land: art.land, view: frame.view.bind(frame), needsPaint: frame.needsPaint.bind(frame),
    setNight(isNight: boolean) { night = isNight; },
  };
}
