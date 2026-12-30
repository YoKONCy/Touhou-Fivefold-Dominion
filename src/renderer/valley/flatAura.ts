import type { Marks } from '../sprites/aura/brush';
import type { Ink } from '../spring/pixels';

// 桥面以子像素合成，逐点交给行军层做树冠、屋檐和桥栏的遮挡判断。
export function auraPixels(layer: Marks, spacing: number, plot: (x: number, y: number, rgb: number, alpha: number) => void) {
  for (let i = 0; i < layer.count; i++) {
    const m = layer.items[i], { art } = m;
    const x = m.x * spacing, y = m.y * spacing;
    const w = m.width * spacing, h = m.height * spacing;
    const c = Math.cos(m.angle), s = Math.sin(m.angle);
    const rx = (Math.abs(c * w) + Math.abs(s * h)) / 2;
    const ry = (Math.abs(s * w) + Math.abs(c * h)) / 2;
    for (let j = Math.floor(y - ry); j < y + ry; j++) {
      const dy = j + 0.5 - y;
      for (let k = Math.floor(x - rx); k < x + rx; k++) {
        const dx = k + 0.5 - x;
        const u = (c * dx + s * dy) / w + 0.5;
        const v = (c * dy - s * dx) / h + 0.5;
        if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
        const pixel = art.data[Math.floor(v * art.height) * art.width + Math.floor(u * art.width)];
        if (pixel >>> 24) plot(k, j, pixel & 0xffffff, (pixel >>> 24) / 255 * m.alpha);
      }
    }
  }
}

const tiles = new WeakMap<Ink, HTMLCanvasElement>();

// 外围地块沿用军团的前景蒙版。纹样只上传一次，随骨骼变换，不并入人物剪影。
export function drawAura(ctx: CanvasRenderingContext2D, layer: Marks, x: number, y: number, spacing: number) {
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < layer.count; i++) {
    const m = layer.items[i], { art } = m;
    let tile = tiles.get(art);
    if (!tile) {
      tile = document.createElement('canvas');
      tile.width = art.width;
      tile.height = art.height;
      tile.getContext('2d')!.putImageData(new ImageData(art.rgba(), art.width, art.height), 0, 0);
      tiles.set(art, tile);
    }
    ctx.save();
    ctx.globalAlpha = alpha * m.alpha;
    ctx.translate(x + m.x * spacing, y + m.y * spacing);
    ctx.rotate(m.angle);
    ctx.scale(m.width * spacing, m.height * spacing);
    ctx.drawImage(tile, -0.5, -0.5, 1, 1);
    ctx.restore();
  }
}
