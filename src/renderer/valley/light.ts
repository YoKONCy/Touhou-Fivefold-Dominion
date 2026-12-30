import { Ink } from '../spring/pixels';
import { WIDTH as W, HEIGHT as H } from './relief';
import type { Scene } from './paint';
import { illuminate } from './sunlight';

// 窗纸、灯笼与地面的漫反射分开。近处明亮而集中，路面只接住一层低矮的暖光。
function illumination(scene: Scene) {
  const lights = new Float32Array(W * H);
  const falloff = (x: number, y: number, rx: number, ry: number, bright: number) => {
    for (let v = Math.max(0, Math.floor(y - ry)); v < Math.min(H, y + ry); v++) {
      for (let u = Math.max(0, Math.floor(x - rx)); u < Math.min(W, x + rx); u++) {
        const d = ((u - x) / rx) ** 2 + ((v - y) / ry) ** 2;
        if (d < 1) lights[u + W * v] += bright * (1 - d) ** 3;
      }
    }
  };
  for (const [x, y, rx, ry] of [[914, 167, 84, 96], [1012, 166, 37, 104], [914, 261, 64, 48],
    [812, 245, 39, 31], [1017, 245, 39, 31], [246, 252, 34, 30], [935, 424, 47, 34],
    [652, 504, 47, 40], [1050, 499, 39, 31], [314, 278, 42, 26]]) {
    falloff(x, y, rx, ry, 0.62);
    falloff(x, y, rx * 1.9, ry * 1.5, 0.14);
  }
  for (const { x, y, size } of scene.lamps) {
    falloff(x, y, size * 0.54, size * 0.6, 1.16);
    falloff(x, y, size * 1.45, size * 1.55, 0.58);
    falloff(x + 3, y + 19, size * 2.14, size * 0.97, 0.32);
    falloff(x, y, size * 3.6, size * 2.7, 0.16);
  }
  return lights;
}

export function lighting(scene: Scene, night: boolean) {
  const lights = illumination(scene);
  return (x: number, y: number, c: number, mat: number) =>
    illuminate(x, y, c, mat, lights[y * W + x] ?? 0, night, scene.live, scene.expanded);
}

export function litPainting(scene: Scene, night: boolean, tint = lighting(scene, night)) {
  const p = new Ink(W, H);
  for (let i = 0; i < p.data.length; i++) {
    p.data[i] = tint(i % W, Math.floor(i / W), scene.picture.data[i] & 0xffffff, scene.material[i]) | 0xff000000;
  }
  return p;
}
