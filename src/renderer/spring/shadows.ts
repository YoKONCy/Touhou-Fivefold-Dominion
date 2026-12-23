import { Container, Matrix, Sprite } from 'pixi.js';
import { VIRTUAL_HEIGHT, type UnitVisualNode } from '../stage/types';
import { clamp, mix, type Ink } from './pixels';
import { SUN } from './ridges';
import { cover, GROUND_Y } from './sky';
import { breeze } from './wind';

/** 投影只借用当前帧的透明轮廓。与脚底接触影分开绘制，后者始终贴在单位正下方。 */
export class SpringShadows {
  readonly layer = new Container();
  private readonly matrix = new Matrix();
  private readonly units = new Map<UnitVisualNode, Sprite>();
  private readonly props: { body: Sprite; shadow: Sprite; bamboo: boolean }[] = [];

  constructor(private readonly clouds: Ink) {}

  private silhouette(body: Sprite) {
    const shadow = new Sprite(body.texture);
    shadow.anchor.copyFrom(body.anchor);
    shadow.tint = 0x171a39;
    this.layer.addChild(shadow);
    return shadow;
  }

  addProp(body: Sprite, bamboo: boolean) {
    this.props.push({ body, bamboo, shadow: this.silhouette(body) });
  }

  clearProps() {
    for (const { shadow } of this.props) shadow.destroy();
    this.props.length = 0;
  }

  clearUnits() {
    for (const [node, shadow] of this.units) {
      if (!node.modelLayer.destroyed) node.modelLayer.tint = 0xffffff;
      shadow.destroy();
    }
    this.units.clear();
  }

  private light(x: number, y: number, cloudX: number, direct: number) {
    const shade = cover(this.clouds, (x - cloudX) / 2, (y - GROUND_Y) / 2);
    return direct * (1 - shade * 0.88);
  }

  tick(nodes: ReadonlyMap<string, UnitVisualNode>, time: number, cloudX: number, direct: number) {
    for (const { body, shadow, bamboo } of this.props) {
      const { x, y } = body;
      if (bamboo) body.skew.x = -0.067 * breeze(x, y, time);
      body.updateLocalTransform();
      const light = this.light(x, y, cloudX, direct);
      const slope = 0.5 + (SUN.x - x) * 0.00065;
      this.matrix.set(1, 0, slope, -0.4, -slope * y, 1.4 * y).append(body.localTransform);
      shadow.setFromMatrix(this.matrix);
      shadow.alpha = 0.08 + light * 0.27;
      body.tint = mix(0xc7d2eb, 0xffffff, light);
    }
    for (const [node, shadow] of this.units) {
      if (nodes.get(node.unitId) === node) continue;
      shadow.destroy();
      this.units.delete(node);
    }
    for (const node of nodes.values()) {
      const { bodySprite: body, container, modelLayer: model } = node;
      let shadow = this.units.get(node);
      // 使用与本体完全一致的可见性，不能让隐身、退场和瞬移中的单位留下位置线索。
      if (!container.visible || !model.visible || !body.visible || container.alpha === 0) {
        if (shadow) shadow.visible = false;
        continue;
      }
      if (!shadow) {
        shadow = this.silhouette(body);
        this.units.set(node, shadow);
      }
      shadow.visible = true;
      if (shadow.texture !== body.texture) shadow.texture = body.texture;
      shadow.anchor.copyFrom(body.anchor);
      const altitude = node.shadow.y;
      const x = container.x, y = container.y + altitude;
      const light = this.light(x, y, cloudX, direct);
      const slope = 0.5 + (SUN.x - x) * 0.00065;
      const edge = clamp(Math.min(x - 8, (VIRTUAL_HEIGHT - y) * 1.8) / (node.visualHeadHeight + altitude));
      // 先合成翻身、腾空和当前姿势，再从地面锚点沿背光方向投射。
      model.updateLocalTransform();
      body.updateLocalTransform();
      this.matrix.set(1, 0, slope, -0.4, x - slope * altitude, y + 0.4 * altitude)
        .append(model.localTransform).append(body.localTransform);
      shadow.setFromMatrix(this.matrix);
      shadow.alpha = (0.07 + light * 0.23) * edge * container.alpha * node.focusLayer.alpha * model.alpha * body.alpha * node.shadow.alpha;
      model.tint = mix(0xe3e9f7, 0xffffff, light);
    }
  }
}
