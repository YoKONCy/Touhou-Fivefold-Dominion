import { Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { HexTile } from '@core/hex';
import type { Encounter } from '../../strategy/rehearsal';
import { STAGE_PROJECTION, VIRTUAL_HEIGHT, VIRTUAL_WIDTH, type UnitVisualNode } from '../stage/types';
import { Ink, mix, randomStream } from '../spring/pixels';
import { SUN } from '../spring/ridges';
import { SpringShadows } from '../spring/shadows';
import { GROUND_Y, paintClouds, paintCloudShadow, paintMist, paintSunbeams, sunlight } from '../spring/sky';
import { paintTerrain } from '../spring/terrain';
import { pixelTexture } from '../spring/textures';
import { paintGround, obstacle } from './ground';
import { paintVista } from './vista';
import { illuminate } from './crossing';
import { dim } from './ink';

interface Drift {
  sprite: Sprite;
  start: number;
  offset: number;
  rate: number;
  glow: boolean;
}

const hills = {
  grove: [0x8c843e, 0xe6bb57, 0xffdd86, 0x715431, 0xffca70],
  ridge: [0x747782, 0xd4d9d0, 0xfff1da, 0x535571, 0xf2e1c4],
  marsh: [0x567b56, 0xc3b963, 0xffdb92, 0x3d6246, 0xdbd283],
  bridge: [0x75863e, 0xd3be6b, 0xffdc8f, 0x596333, 0xdeda7d],
} as const;

function leaf() {
  const p = new Ink(7, 6);
  p.poly([[0,2],[2,2],[2,0],[4,2],[6,1],[5,4],[3,4],[1,6],[2,4]], 0xffbc5b);
  p.line(2, 4, 5, 2, 0xe86429);
  p.dot(4, 3, 0xffea9c);
  return p;
}

/** 远景、薄雾、地表、云影和光斑依次叠放。动态部分只移动既有精灵，不重复绘制像素底图。 */
export class EncounterScene {
  readonly background = new Container();
  readonly foreground = new Container();
  private readonly textures: Texture[] = [];
  private readonly surface = new Container();
  private readonly lights: Sprite[] = [];
  private readonly sparkles: Sprite[] = [];
  private readonly flecks: Drift[] = [];
  private readonly clouds = paintClouds(VIRTUAL_WIDTH, true);
  private readonly shade = paintCloudShadow(this.clouds, VIRTUAL_HEIGHT);
  private readonly mist = this.scroll(paintMist(VIRTUAL_WIDTH));
  private readonly cloud = this.scroll(this.clouds);
  private readonly shadow = this.scroll(this.shade, 2);
  private readonly halo: Sprite;
  private readonly rays = new Sprite(this.bake(paintSunbeams()));
  private readonly land: ReturnType<typeof paintGround>;
  private readonly night: boolean;
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly shadows = new SpringShadows(this.shade);

  constructor(private readonly scene: Encounter, light: Texture) {
    this.night = scene.phase === 'night';
    this.land = paintGround(scene);
    const sky = new Sprite(this.bake(paintVista(scene)));
    this.mist.y = 104;
    this.cloud.alpha = this.night ? 0.22 : 0.38;
    if (this.night) this.cloud.tint = this.mist.tint = 0x76b0fc;
    this.shadow.y = GROUND_Y;
    this.shadow.alpha = this.night ? 0.11 : 0.24;
    this.halo = new Sprite(light);
    this.halo.anchor.set(0.5);
    this.halo.position.set(SUN.x, SUN.y);
    this.halo.scale.set(1.6);
    this.halo.tint = this.night ? 0x90caff : 0xffb35d;
    this.rays.pivot.set(304, 0);
    this.rays.position.set(SUN.x, SUN.y);
    if (this.night) this.rays.tint = 0x507ff9;
    this.halo.blendMode = this.rays.blendMode = 'add';
    this.background.addChild(sky, this.cloud, this.halo, this.mist, this.surface, this.shadow,
      this.shadows.layer, this.rays);
    for (const [x, y] of this.land.lamps) {
      const lamp = new Sprite(light);
      lamp.anchor.set(0.5);
      lamp.position.set(x, y);
      lamp.scale.set(this.night ? 0.58 : 0.37);
      lamp.tint = 0xff8029;
      lamp.blendMode = 'add';
      this.background.addChild(lamp);
      this.lights.push(lamp);
    }
    const rand = randomStream(scene.seed + 131);
    const compact = window.matchMedia('(pointer: coarse)').matches;
    const max = compact ? 32 : 70;
    const every = Math.max(1, Math.ceil(this.land.glints.length / max));
    for (let i = 0; i < this.land.glints.length; i += every) {
      const [x, y] = this.land.glints[i];
      const glint = new Sprite(Texture.WHITE);
      glint.position.set(x, y);
      glint.anchor.set(0.5);
      glint.tint = this.night ? 0x94dafa : 0xfff2af;
      glint.height = 1;
      this.background.addChild(glint);
      this.sparkles.push(glint);
    }
    const autumn = this.bake(leaf());
    const snow = scene.field === 'ridge' || scene.survey?.crossing?.kind === 'rope';
    for (let i = 0; i < (compact ? 17 : 36); i++) {
      const glow = this.night && !snow && i % 3 !== 0;
      const sprite = new Sprite(glow ? light : snow ? Texture.WHITE : autumn);
      sprite.anchor.set(0.5);
      if (glow) {
        sprite.tint = scene.field === 'marsh' ? 0xbaffa7 : 0xffc05a;
        sprite.scale.set(0.075 + rand() * 0.06);
        sprite.blendMode = 'add';
      } else if (snow) {
        sprite.width = sprite.height = rand() < 0.6 ? 1 : 2;
      } else {
        sprite.scale.set(0.42 + rand() * 0.45);
        sprite.tint = this.night ? 0xb187bb : i % 2 ? 0xff7065 : 0xffe59f;
      }
      (i % 5 === 0 ? this.foreground : this.background).addChild(sprite);
      this.flecks.push({ sprite, start: rand() * 944, offset: rand(), rate: 0.59 + rand() * 0.7, glow });
    }
  }

  private bake(p: Ink) {
    const texture = pixelTexture(p);
    this.textures.push(texture);
    return texture;
  }

  private scroll(p: Ink, scale = 1) {
    return new TilingSprite({ texture: this.bake(p), width: p.width * scale, height: p.height * scale,
      tileScale: { x: scale, y: scale } });
  }

  setVisible(visible: boolean) {
    this.background.visible = this.foreground.visible = visible;
  }

  paintProp(kind: 'forest' | 'rock', variant: number, feature?: HexTile['feature']) {
    const special = feature === 'rack' || feature === 'stoneFence' || feature === 'oreWagon' ? feature : undefined;
    return obstacle(this.scene, kind, variant, special);
  }

  layTerrain(tiles: Record<string, HexTile>) {
    const p = paintTerrain(this.land.ground, tiles, STAGE_PROJECTION, {
      paintedWater: true, highland: hills[this.scene.field],
    });
    if (this.night) dim(p);
    illuminate(p, this.land.lamps, this.night);
    const ground = new Sprite(pixelTexture(p));
    this.surface.addChild(ground);
    return ground;
  }

  tick(time: number, _dt: number, nodes: ReadonlyMap<string, UnitVisualNode>) {
    const t = this.still ? 0 : time;
    const drift = t * 4.8 % VIRTUAL_WIDTH;
    this.cloud.tilePosition.x = this.shadow.tilePosition.x = drift;
    this.mist.tilePosition.x = t * 2.5 % VIRTUAL_WIDTH;
    this.mist.alpha = (this.night ? 0.53 : 0.69) + 0.16 * Math.sin(t * 0.42);
    const brightness = 0.52 + sunlight(this.clouds, this.clouds, drift, drift) * 0.48;
    this.surface.tint = mix(0xe3e4f2, 0xffffff, brightness);
    this.halo.alpha = (this.night ? 0.25 : 0.36) * brightness;
    this.rays.alpha = brightness * (this.night ? 0.29 : 0.71);
    this.shadows.tick(nodes, t, drift, this.night ? brightness * 0.42 : brightness);
    for (let i = 0; i < this.lights.length; i++) {
      this.lights[i].alpha = (this.night ? 0.72 : 0.29) + 0.06 * Math.sin(t * 5 + i) + 0.04 * Math.cos(t * 9 - i);
    }
    for (let i = 0; i < this.sparkles.length; i++) {
      const wave = 0.5 + 0.5 * Math.sin(i * 176.22 + t * (2.3 + i % 4));
      const sprite = this.sparkles[i];
      sprite.alpha = wave * wave * 0.72;
      sprite.width = 1 + 7 * wave;
    }
    for (const { sprite, start, offset, rate, glow } of this.flecks) {
      const a = t * rate, wave = Math.sin(2 * a + start);
      if (glow) {
        sprite.position.set(start + Math.sin(a + start) * 21, 160 + offset * 310 + wave * 9);
        sprite.alpha = 0.47 + wave * 0.42;
      } else {
        const fall = (offset + a * 0.052) % 1;
        sprite.position.set((start + a * 26) % 944 + wave * 13 - 32, 75 + fall * 438 + 5 * Math.sin(a * 3.6));
        sprite.rotation = wave + a;
        sprite.alpha = Math.min(0.7, fall * 5, (1 - fall) * 7) * (this.night ? 0.65 : 1);
      }
    }
  }

  destroy() {
    this.shadows.clearUnits();
    this.shadows.clearProps();
    this.background.destroy({ children: true });
    this.foreground.destroy({ children: true });
    for (const texture of this.textures) texture.destroy(true);
  }
}
