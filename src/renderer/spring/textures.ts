import { CanvasSource, Texture } from 'pixi.js';
import type { Ink } from './pixels';

/** 画稿只在创建图层或重铺地形时上传，使用场景原生像素。 */
export function pixelTexture(pixels: Ink) {
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(new ImageData(pixels.rgba(), pixels.width, pixels.height), 0, 0);
  return new Texture({ source: new CanvasSource({ resource: canvas, scaleMode: 'nearest' }) });
}
