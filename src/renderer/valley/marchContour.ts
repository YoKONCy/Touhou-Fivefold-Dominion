import type { marchFrame } from './marchSprites';

type Pose = ReturnType<typeof marchFrame>;

// 留白和拾取半径按世界单位计算，和精灵的像素密度无关。
const margin = 4;
export interface Contour {
  x: number;
  y: number;
  width: number;
  height: number;
  density: number;
  // 0 为实体，1 至 254 表示由近到远的外沿距离，255 为边缘之外的空白。
  mask: Uint8Array;
  // 只在实体内侧标出两条细线。数值兼作绘谱的透明度标记，均高于投影和实体裁切阈值。
  edge: Uint8Array;
}
export const rimLight = 128, rimShade = 192;
export type Trace = 'active' | 'hover';

// 亮线贴着衣饰，内侧衬一笔薄墨。中央留空，树叶和建筑保持原貌。
export function traceInk(trace: Trace, night: boolean) {
  return {
    light: trace === 'hover' ? 0xb2f6ff : night ? 0xffebb4 : 0xffdc88,
    dark: 0x21182f,
    strength: trace === 'hover' ? 0.82 : 0.68,
  };
}
const cached = new WeakMap<Pose, Contour>();

// 两次扫过像素即可近似到轮廓的距离，横竖一步计 3，斜向一步计 4。
// 同一姿势的多支军团共用一份。相机、风和遮挡物变化时都不用重算。
export function marchContour(pose: Pose): Contour {
  const known = cached.get(pose);
  if (known) return known;
  const x = pose.x0 - margin, y = pose.y0 - margin;
  const { density } = pose;
  const radius = margin * density * 3;
  const width = (pose.x1 + 1 + margin - x) * density, height = (pose.y1 + 1 + margin - y) * density;
  const mask = new Uint8Array(width * height).fill(radius);
  const { pixels } = pose;
  for (let i = 0; i < pixels.length; i++) {
    if (Math.round(pixels.alpha[i] * 255) >= 110) mask[density * ((pixels.dy[i] - y) * width + pixels.dx[i] - x)] = 0;
  }
  const contour = contourFromMask(x, y, width, height, density, mask);
  cached.set(pose, contour);
  return contour;
}

// 立体军团用部件投影的并集，二维绘谱用原透明度。两者的指令判定和受遮挡描边共用距离场。
export function contourFromMask(x: number, y: number, width: number, height: number, density: number, mask: Uint8Array): Contour {
  const radius = margin * density * 3;
  for (let j = 1; j < height - 1; j++) {
    for (let i = j * width + 1, end = (j + 1) * width - 1; i < end; i++) {
      if (!mask[i]) continue;
      mask[i] = Math.min(mask[i], mask[i - 1] + 3, mask[i - width] + 3,
        mask[i - width - 1] + 4, mask[i - width + 1] + 4);
    }
  }
  for (let j = height - 2; j > 0; j--) {
    for (let i = (j + 1) * width - 2, end = j * width; i > end; i--) {
      if (!mask[i]) continue;
      mask[i] = Math.min(mask[i], mask[i + 1] + 3, mask[i + width] + 3,
        mask[i + width - 1] + 4, mask[i + width + 1] + 4);
    }
  }
  for (let i = 0; i < mask.length; i++) mask[i] = Math.round(mask[i] * 255 / radius);
  const edge = new Uint8Array(mask.length);
  // 亮边和暗边各占半个地图单位。高清图也保持相同的遮挡提示宽度，不填武器和发梢的空隙。
  const band = Math.max(1, density / 2);
  for (let i = width + 1; i < mask.length - width - 1; i++) {
    if (mask[i]) continue;
    edge[i] = 255;
    for (let k = 1; k <= band; k++) {
      if (mask[i - width*k] || mask[i + width*k] || mask[i - k] || mask[i + k]) {
        edge[i] = rimLight;
        break;
      }
    }
  }
  for (let i = width + 1; i < mask.length - width - 1; i++) {
    if (edge[i] !== 255) continue;
    for (let k = 1; k <= band; k++) {
      if (edge[i - width*k] === rimLight || edge[i + width*k] === rimLight ||
          edge[i - k] === rimLight || edge[i + k] === rimLight) {
        edge[i] = rimShade;
        break;
      }
    }
  }
  return { x, y, width, height, density, mask, edge };
}

// 在投影后的精灵局部坐标中拾取。身体优先于邻队的外沿，透明处允许点到后方。
export function distanceToBody(c: Contour, dx: number, dy: number) {
  const x = Math.floor((dx - c.x) * c.density), y = Math.floor((dy - c.y) * c.density);
  if (x < 0 || x >= c.width || y < 0 || y >= c.height) return Infinity;
  const d = c.mask[y * c.width + x];
  return d === 255 ? Infinity : d * margin / 255;
}
