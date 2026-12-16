import { Container, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { HexTile } from '@core/hex';
import { STAGE_PROJECTION, VIRTUAL_HEIGHT, VIRTUAL_WIDTH, type UnitVisualNode } from '../stage/types';
import { paintSpringField, warmHorizon } from './landscape';
import { mix, type Ink } from './pixels';
import { paintRidges, paintSky, SUN } from './ridges';
import { SpringShadows } from './shadows';
import { FIELD_LANTERNS, GATE_LANTERNS } from './shrine';
import { GROUND_Y, paintClouds, paintCloudShadow, paintMist, paintSunbeams, sunlight } from './sky';
import { paintTerrain } from './terrain';
import { pixelTexture } from './textures';
import { breeze, SpringWind } from './wind';

/** 暮春布景。云、雾、地面和投影在格线以下，少量近景落花在棋子与兵力条之间。 */
export class SpringScene {
  readonly background = new Container();
  private readonly textures: Texture[] = [];
  private readonly field: Ink;
  private readonly trees: { body: Sprite; shadow: Sprite; x: number }[] = [];
  private readonly slices: Texture[] = [];
  private readonly gateShadow: Sprite;
  private readonly front: Sprite;
  private readonly ground = new Container();
  private readonly hilltop = new Container();
  private readonly highMap = paintClouds(VIRTUAL_WIDTH, false);
  private readonly lowMap = paintClouds(VIRTUAL_WIDTH, true);
  private readonly shadeMap = paintCloudShadow(this.lowMap, VIRTUAL_HEIGHT);
  private readonly high = this.scroll(this.highMap);
  private readonly low = this.scroll(this.lowMap);
  private readonly mist = this.scroll(paintMist(VIRTUAL_WIDTH));
  private readonly cloudShadow = this.scroll(this.shadeMap, 2);
  private readonly hills = new Sprite(this.bake(warmHorizon(paintRidges(VIRTUAL_WIDTH))));
  private readonly rays = new Sprite(this.bake(paintSunbeams()));
  private readonly halo: Sprite;
  private readonly lanterns: Sprite[] = [];
  private readonly wind = new SpringWind(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  readonly shadows = new SpringShadows(this.shadeMap);

  constructor(light: Texture) {
    const { field, trees, front, gateShadow, groveShadow } = paintSpringField();
    this.field = field;
    this.front = new Sprite(this.bake(front));
    this.gateShadow = new Sprite(this.bake(gateShadow));
    this.gateShadow.y = 123;
    const crown = this.bake(trees), shade = this.bake(groveShadow);
    // 以各自树根为轴，近侧投影和树梢使用同一水平偏移。鸟居与参道始终固定。
    for (const [x, left, right, shadeLeft, shadeRight] of [
      [25, 0, 155, 0, 105], [293, 155, 583, 105, 530], [865, 583, 880, 530, 880],
    ]) {
      const body = this.slice(crown, left, right);
      body.pivot.y = body.y = 123;
      const shadow = this.slice(shade, shadeLeft, shadeRight);
      shadow.y = 123;
      this.hilltop.addChild(body, shadow);
      this.trees.push({ body, shadow, x });
    }
    const sky = new Sprite(this.bake(paintSky(this.field.width)));
    this.mist.y = 86;
    this.cloudShadow.y = GROUND_Y;
    this.cloudShadow.alpha = 0.245;
    this.rays.position.set(SUN.x, SUN.y);
    this.rays.pivot.set(304, 0);
    this.rays.blendMode = 'add';
    this.halo = new Sprite(light);
    this.halo.position.set(SUN.x, SUN.y);
    this.halo.anchor.set(0.5);
    this.halo.scale.set(1.62);
    this.halo.tint = 0xffb660;
    this.halo.blendMode = 'add';
    this.background.addChild(
      sky, this.high, this.low, this.hills, this.mist, this.ground, this.wind.meadow, this.hilltop,
      this.gateShadow, this.front, this.cloudShadow, this.shadows.layer, this.rays, this.halo, this.wind.distant,
    );
    for (const [x, y] of [...FIELD_LANTERNS, ...GATE_LANTERNS]) {
      const lamp = new Sprite(light);
      lamp.anchor.set(0.5);
      lamp.position.set(x, y - 19);
      lamp.scale.set(0.49);
      lamp.tint = 0xff8533;
      lamp.blendMode = 'add';
      this.lanterns.push(lamp);
      this.background.addChild(lamp);
    }
  }

  get foreground() {
    return this.wind.foreground;
  }

  private bake(map: Ink) {
    const texture = pixelTexture(map);
    this.textures.push(texture);
    return texture;
  }

  private slice(texture: Texture, left: number, right: number) {
    const part = new Texture({ source: texture.source, frame: new Rectangle(left, 0, right - left, texture.height) });
    this.slices.push(part);
    const sprite = new Sprite(part);
    sprite.x = left;
    return sprite;
  }

  private scroll(map: Ink, scale = 1) {
    return new TilingSprite({
      texture: this.bake(map), width: map.width * scale, height: map.height * scale,
      tileScale: { x: scale, y: scale },
    });
  }

  setVisible(visible: boolean) {
    this.background.visible = this.foreground.visible = visible;
    if (!visible) this.shadows.clearUnits();
  }

  /** 地形纹理由舞台与夜景统一回收，不与常驻远景一起销毁。 */
  layTerrain(tiles: Record<string, HexTile>) {
    this.wind.plant(tiles, this.field);
    const sprite = new Sprite(pixelTexture(paintTerrain(this.field, tiles, STAGE_PROJECTION)));
    this.ground.addChild(sprite);
    return sprite;
  }

  tick(time: number, dt: number, nodes: ReadonlyMap<string, UnitVisualNode>) {
    if (!this.background.visible) return;
    const width = this.field.width;
    const highX = time * 1.65 % width;
    const lowX = (time * 5.4 + 1.8 * Math.sin(time * 0.67)) % width;
    this.high.tilePosition.x = highX;
    this.low.tilePosition.x = this.cloudShadow.tilePosition.x = lowX;
    this.mist.tilePosition.x = time * 3.25 % width;
    this.mist.alpha = 0.73 + 0.22 * Math.sin(time * 0.39);
    const sun = sunlight(this.highMap, this.lowMap, highX, lowX);
    this.hills.tint = mix(0xe5deef, 0xffffff, sun);
    this.ground.tint = mix(0xdddff0, 0xffffff, sun);
    this.wind.meadow.tint = this.ground.tint;
    this.halo.alpha = 0.08 + sun * 0.24;
    this.rays.alpha = sun * (0.79 + 0.16 * Math.sin(time * 0.57));
    this.rays.scale.x = 1 + 0.025 * Math.sin(time * 0.34);
    this.front.tint = this.hilltop.tint = this.ground.tint;
    this.gateShadow.alpha = 0.08 + sun * 0.23;
    for (const { body, shadow, x } of this.trees) {
      const lean = 0.021 * breeze(x, 85, time);
      body.skew.x = -lean;
      shadow.skew.x = lean / 0.4;
      shadow.alpha = 0.07 + sun * 0.18;
    }
    for (let i = 0; i < this.lanterns.length; i++) {
      this.lanterns[i].alpha = 0.32 - sun * 0.14 +
        0.025 * Math.sin(time * 4 + i) + 0.017 * Math.sin(time * 9.1 - i * 2);
    }
    this.shadows.tick(nodes, time, lowX, sun);
    this.wind.tick(time, dt, sun);
  }

  destroy() {
    this.shadows.clearUnits();
    this.shadows.clearProps();
    this.background.destroy({ children: true });
    this.foreground.destroy({ children: true });
    this.wind.destroy();
    for (const part of this.slices) part.destroy();
    for (const texture of this.textures) texture.destroy(true);
  }
}
