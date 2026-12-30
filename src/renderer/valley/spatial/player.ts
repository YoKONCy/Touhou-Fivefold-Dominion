import { Valley } from '../relief';
import type { MarchActor } from '../marchSprites';
import { Camera, type Vec } from './camera';
import type { Orders } from './company';
import { badges } from './orders';
import { Orbit } from './orbit';
import { Renderer } from './renderer';
import { Highlands } from './terrain';

interface Zoom {
  point?: Vec;
  u: number;
  v: number;
  zoom: number;
}

export function spatialPlayer(root: HTMLElement, original: HTMLCanvasElement, strategic: boolean, lost: (reason: unknown) => void) {
  const canvas = document.createElement('canvas'), overlay = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  const ink = overlay.getContext('2d');
  if (!gl || !ink) return;
  let renderer: Renderer | undefined;
  let goal: Zoom | undefined;
  let last = 0, moon = 0, stopped = false;
  function onLoss(e: Event) {
    e.preventDefault();
    if (!stopped) lost(new Error('图形设备连接中断'));
  }
  function dispose() {
    if (stopped) return;
    stopped = true;
    canvas.removeEventListener('webglcontextlost', onLoss);
    renderer?.dispose();
    renderer = undefined;
    canvas.remove();
    overlay.remove();
    original.hidden = false;
  }
  try {
    const land = new Valley(true);
    const camera = new Camera(new Highlands(land), strategic);
    camera.resize(Math.max(1, root.parentElement!.clientWidth), Math.max(1, root.parentElement!.clientHeight));
    renderer = new Renderer(gl, camera, land);
    renderer.resize(canvas, overlay);
    canvas.setAttribute('aria-label', original.getAttribute('aria-label') ?? '河谷');
    overlay.setAttribute('aria-hidden', 'true');
    original.hidden = true;
    root.append(canvas, overlay);
    canvas.addEventListener('webglcontextlost', onLoss);
    let first = true;

    function resize(w: number, h: number) {
      if (w === camera.width && h === camera.height) return;
      goal = undefined;
      camera.resize(w, h);
      renderer?.resize(canvas, overlay);
    }

    function zoom(factor: number, u: number, v: number, direct: boolean) {
      const z = Math.min(4.6, Math.max(camera.minimum, (direct ? camera.zoom : goal?.zoom ?? camera.zoom) * factor));
      const point = camera.hit(u, v);
      if (direct) {
        goal = undefined;
        camera.anchor(point, u, v, z);
      } else goal = { point, u, v, zoom: z };
    }

    function draw(time: number, night: boolean, march: number, orders?: Orders, unit?: MarchActor) {
      if (!renderer || stopped) return false;
      const dt = Math.min(0.12, Math.max(0, time - last));
      last = time;
      moon += (+night - moon) * (1 - Math.exp(-4.7 * dt));
      if (Math.abs(+night - moon) < 0.004) moon = +night;
      const moving = !!goal;
      if (goal) {
        const delta = goal.zoom - camera.zoom;
        const done = Math.abs(delta) < goal.zoom * 0.002;
        const next = done ? goal.zoom : camera.zoom + delta * (1 - Math.exp(-18 * dt));
        camera.anchor(goal.point, goal.u, goal.v, next);
        if (done) goal = undefined;
      }
      const battle = orders?.view.gallery ? undefined : orders;
      renderer.frame(time, moon, march, battle, unit);
      if (first) {
        first = false;
        if (gl!.getError() !== gl!.NO_ERROR) throw new Error('图形设备不支持当前渲染通道');
      }
      if (orders) badges(ink!, camera, renderer.company.figures, time, battle);
      return moving;
    }

    const pick = (orders: Orders, u: number, v: number) => renderer?.company.pick(orders, u, v);
    const setVolume = (enabled: boolean) => renderer?.setVolume(enabled);
    return { land, camera, orbit: new Orbit(camera), draw, pick, zoom, resize, dispose, setVolume, stopZoom() { goal = undefined; } };
  } catch (error) {
    dispose();
    console.warn('河谷三维场景初始化失败，将沿用平面地图。', error);
    return;
  }
}
