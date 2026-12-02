import type { HdPixelPainter } from '../../hdPixelEngine';

/** 战斗 II 型的钛白甲面、翠青烤漆、枪灰骨架与金色铆钉。 */
export const enamel = {
  iron: '#2c3a4a', steel: '#495a6e', rim: '#bdcee0', silver: '#e6f2fc', white: '#ffffff',
  deep: '#147a73', jade: '#229c87', green: '#2ec4a8', mint: '#78ffe8',
  bronze: '#916628', brass: '#d9a844', gold: '#ffd966',
};

/** 哨兵与无人机的银合金外壳。钴蓝用于识别条，绿色用于光学与航行灯。 */
export const alloy = {
  iron: '#303b4b', steel: '#637180', steelBlue: '#8593a2',
  rim: '#b7bfc9', silver: '#dfe3e7', white: '#fcfdff',
  cobalt: '#3768a9', blue: '#6b9ade', green: '#43c79a', mint: '#9aefcc',
};

export function drawOptic(p: HdPixelPainter, x: number, y: number, radius: number) {
  p.ellipse(x, y, radius + 1, radius, alloy.iron);
  p.ellipse(x, y, radius - 0.2, radius - 0.6, '#101c26');
  p.ellipse(x + 0.5, y, radius * 0.62, radius * 0.68, alloy.green, true);
  p.px(x, y - 1, alloy.mint, true);
}

/** 握点固定，坐标沿工具的长轴和横轴展开。 */
export function toolFrame(x: number, y: number, angle: number) {
  const sin = Math.sin(angle), cos = Math.cos(angle);
  return (length: number, width = 0): [number, number] =>
    [x + sin * length + cos * width, y - cos * length + sin * width];
}
