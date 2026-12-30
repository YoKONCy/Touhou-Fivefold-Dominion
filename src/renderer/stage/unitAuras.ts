import { CanvasSource, Container, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Ink } from '../spring/pixels';
import { AuraBrush, type Marks } from '../sprites/aura/brush';
import { marks } from '../sprites/aura/marks';
import type { UnitVisualNode } from './types';

// 一张小图集供所有棋子复用。不重复烘焙角色，不在每帧生成图形或上传画布。
function atlas() {
  const cell = 32, columns = 8;
  const canvas = document.createElement('canvas');
  canvas.width = columns * cell;
  canvas.height = Math.ceil(marks.length / columns) * cell;
  const ctx = canvas.getContext('2d')!;
  const source = new CanvasSource({ resource: canvas, scaleMode: 'nearest' });
  const textures = new Map<Ink, Texture>();
  marks.forEach((art, i) => {
    const x = i % columns * cell + 1, y = Math.floor(i / columns) * cell + 1;
    const frame = new Rectangle(x, y, art.width, art.height);
    ctx.putImageData(new ImageData(art.rgba(), art.width, art.height), x, y);
    textures.set(art, new Texture({ source, frame }));
  });
  source.update();
  return textures;
}

let textures: ReturnType<typeof atlas> | undefined;
const painter = new AuraBrush();

export function markTexture(art: Ink) {
  return (textures ??= atlas()).get(art)!;
}

function sync(layer: Container<Sprite>, marks: Marks) {
  const sprites = layer.children;
  for (let i = 0; i < marks.count; i++) {
    const a = marks.items[i];
    const texture = textures!.get(a.art)!;
    let sprite = sprites[i];
    if (!sprite) {
      sprite = layer.addChild(new Sprite(texture));
      sprite.anchor.set(0.5);
    } else if (sprite.texture !== texture) sprite.texture = texture;
    sprite.visible = true;
    sprite.position.set(a.x, a.y);
    sprite.rotation = a.angle;
    sprite.scale.set(a.width / a.art.width, a.height / a.art.height);
    sprite.alpha = a.alpha;
  }
  for (let i = marks.count; i < sprites.length; i++) sprites[i].visible = false;
}

export class UnitAuras {
  private readonly back = new Container<Sprite>();
  private readonly front = new Container<Sprite>();
  constructor(node: UnitVisualNode) {
    textures ??= atlas();
    const m = node.modelLayer;
    m.addChildAt(this.back, m.getChildIndex(node.illusionGhostSprite));
    m.addChildAt(this.front, m.getChildIndex(node.flashSprite));
  }

  hide() {
    this.front.visible = this.back.visible = false;
  }

  update(node: UnitVisualNode, t: number, compact: boolean) {
    const frame = node.aura;
    if (!frame) return this.hide();
    // 和模型共用悬浮、避让、幻象、投掷旋转及隐身透明度，不额外占用脚环与兵牌的位置。
    const body = node.bodySprite;
    const scale = body.scale.x, dim = node.isIllusion ? 0.48 : 1;
    this.front.visible = this.back.visible = true;
    this.front.position.set(node.layoutX + body.x, body.y);
    this.back.position.copyFrom(this.front.position);
    this.front.scale.set(scale);
    this.back.scale.set(scale);
    this.front.alpha = this.back.alpha = dim;
    painter.paint(frame, t + node.bobPhase * 0.62, node.facing === 'left', compact || node.layoutScale < 0.93);
    sync(this.back, painter.back);
    sync(this.front, painter.front);
  }
}
