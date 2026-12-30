import { BufferImageSource, CanvasSource, Rectangle, Sprite, Texture } from 'pixi.js';
import type { FxImage } from '../vfx/pixelRaster';

// 显存按行宽分档，连续上传本帧有效行。一个施法阶段反复扩张、收缩时不会反复创建纹理。
function gpuSheet(width: number, height: number) {
  const resource = new Uint8Array(width * height * 4);
  const source = new BufferImageSource({
    resource, width, height, format: 'rgba8unorm', alphaMode: 'premultiplied-alpha', scaleMode: 'nearest',
  });
  return {
    source,
    write(pixels: ArrayBuffer, count: number) {
      resource.set(new Uint8Array(pixels, 0, count * 4));
      source.update(0, count);
    },
  };
}

// 纯 Canvas 渲染器需要非预乘颜色。只在该后端还原，避免 WebGL 多走一遍画布读写。
function canvasSheet(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(width, height);
  const source = new CanvasSource({ resource: canvas, scaleMode: 'nearest' });
  return {
    source,
    write(pixels: ArrayBuffer, count: number) {
      const src = new Uint8Array(pixels, 0, count * 4);
      const dst = image.data;
      for (let j = 0; j < src.length; j += 4) {
        const alpha = src[j + 3], scale = alpha ? 255 / alpha : 0;
        dst[j] = src[j] * scale;
        dst[j + 1] = src[j + 1] * scale;
        dst[j + 2] = src[j + 2] * scale;
        dst[j + 3] = alpha;
      }
      ctx.putImageData(image, 0, 0, 0, 0, width, count / width);
      source.update();
    },
  };
}

export class FxSurface {
  readonly sprite = new Sprite();
  private readonly sheets = new Map<number, { texture: Texture; write: (pixels: ArrayBuffer, count: number) => void }>();

  constructor(private readonly height: number, private readonly canvasOnly: boolean) {
    this.sprite.visible = false;
    this.sprite.roundPixels = true;
  }

  show({ pixels, x, y, width, height, stride }: FxImage) {
    if (!width || !height) {
      this.sprite.visible = false;
      return;
    }
    let sheet = this.sheets.get(stride);
    if (!sheet) {
      const { source, write } = (this.canvasOnly ? canvasSheet : gpuSheet)(stride, this.height);
      const texture = new Texture({ source, frame: new Rectangle(0, 0, width, height), dynamic: true });
      this.sheets.set(stride, sheet = { texture, write });
    }
    sheet.write(pixels, stride * height);
    const { texture } = sheet;
    if (texture.frame.width !== width || texture.frame.height !== height) {
      texture.frame.width = width;
      texture.frame.height = height;
      texture.update();
    }
    if (this.sprite.texture !== texture) this.sprite.texture = texture;
    this.sprite.position.set(x, y);
    this.sprite.visible = true;
  }

  destroy() {
    this.sprite.destroy();
    for (const { texture } of this.sheets.values()) texture.destroy(true);
    this.sheets.clear();
  }
}
