import { Container, Sprite, Texture } from 'pixi.js';
import { Ink, mix } from '../spring/pixels';
import { pixelTexture } from '../spring/textures';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './types';

/** 外侧起笔，最后一行是紧邻战场的包边。两侧共用同一幅织纹。 */
function weave(length: number, depth: number, spring: boolean) {
  const ink = new Ink(length, depth);
  const ground = spring ? 0x271b28 : 0x101528;
  const light = spring ? 0x643340 : 0x293757;
  const thread = spring ? 0xe5ab72 : 0x9cbce2;
  const trim = mix(ground, thread, 0.67);
  const radius = Math.max(7, Math.min(23, Math.round(depth * 0.53)));
  const center = Math.floor(length / 2);
  const step = Math.round(radius * 0.6);

  // 青海波逐行错半个波峰，先画远处的弧，再用下一行的底色盖住交叠处。
  for (let y = 0; y < depth; y++) {
    const base = mix(ground, light, 0.12 + 0.56 * y / depth);
    ink.rect(0, y, length, 1, base);
    if (depth < 6) continue;
    const row = Math.floor((y + radius) / step);
    const stroke = mix(base, thread, spring ? 0.15 : 0.12);
    for (let r = row - 1; r <= row; r++) {
      const dy = r * step - y;
      if (dy < 0) continue;
      const half = Math.round(Math.sqrt(radius * radius - dy * dy));
      const offset = center + (r % 2) * radius;
      for (let x = offset % (2 * radius) - 2 * radius; x < length + radius; x += 2 * radius) {
        ink.rect(x - half, y, half * 2 + 1, 1, base);
        for (let arc = radius; arc >= dy && arc > 0; arc -= Math.max(3, Math.round(radius / 4))) {
          if (arc === dy) {
            ink.dot(x, y, stroke);
            break;
          }
          const dx = Math.round(Math.sqrt(arc * arc - dy * dy));
          const run = Math.max(1, dx - Math.round(Math.sqrt(arc * arc - (dy + 1) ** 2)));
          ink.rect(x - dx, y, run, 1, stroke);
          ink.rect(x + dx - run + 1, y, run, 1, stroke);
        }
      }
    }
  }

  ink.rect(0, depth - 1, length, 1, trim);
  if (depth >= 5) ink.rect(0, depth - 3, length, 1, mix(ground, thread, 0.38));
  if (depth >= 14) {
    // 两端的花菱与直线金箔给中间的行动队列让位。
    const mid = Math.floor((depth - 2) / 2);
    const size = Math.min(11, Math.floor(depth / 3.5));
    const petal = spring ? 0xd28485 : 0x819ed1;
    for (const x of [Math.round(length * 0.09), Math.round(length * 0.91)]) {
      ink.rect(x - size * 4, mid, size * 8 + 1, 1, mix(ground, thread, 0.4));
      for (let dy = -size; dy <= size; dy++) {
        const dx = size - Math.abs(dy);
        ink.rect(x - dx, mid + dy, 2 * dx + 1, 1, trim);
        ink.rect(x - dx + 1, mid + dy, 2 * dx - 1, 1, ground);
      }
      for (const side of [-1, 1]) {
        const d = side * Math.floor(size * 0.48);
        const w = Math.max(1, Math.floor(size / 5));
        ink.oval(x + d, mid, w, w, petal);
        ink.oval(x, mid + d, w, w, petal);
        ink.dot(x + side * size * 2, mid, thread);
      }
      ink.dot(x, mid, thread);
    }
  }
  return pixelTexture(ink);
}

/** 在屏幕坐标系内填补等比缩放的余白，不参与战场投影或拾取。 */
export class FieldBorder {
  readonly layer = new Container();
  private first = new Sprite();
  private last = new Sprite();
  private texture?: Texture;
  private key = '';

  constructor() {
    this.layer.eventMode = 'none';
    this.layer.visible = false;
    this.layer.addChild(this.first, this.last);
  }

  fit(width: number, height: number, scale: number, spring: boolean) {
    const horizontal = height * VIRTUAL_WIDTH >= width * VIRTUAL_HEIGHT;
    const span = horizontal ? width : height;
    const gap = ((horizontal ? height : width) - (horizontal ? VIRTUAL_HEIGHT : VIRTUAL_WIDTH) * scale) / 2;
    this.layer.visible = gap >= 0.5;
    if (!this.layer.visible) return;

    const pixel = Math.max(1, scale, gap / 400);
    const length = Math.max(1, Math.round(span / pixel));
    const depth = Math.max(1, Math.round(gap / pixel));
    const key = [length, depth, spring].join('/');
    if (key !== this.key) {
      const old = this.texture;
      this.texture = weave(length, depth, spring);
      this.first.texture = this.last.texture = this.texture;
      old?.destroy(true);
      this.key = key;
    }
    // 取整后两侧可能相差一个像素，向内多铺一像素，由战场本身盖住接缝。
    for (const edge of [this.first, this.last]) {
      edge.width = span;
      edge.height = Math.ceil(gap) + 1;
    }
    this.first.position.set(0, horizontal ? 0 : height);
    this.last.position.set(width, horizontal ? height : 0);
    this.first.rotation = horizontal ? 0 : -Math.PI / 2;
    this.last.rotation = horizontal ? Math.PI : Math.PI / 2;
  }

  destroy() {
    this.layer.destroy({ children: true });
    this.texture?.destroy(true);
  }
}
