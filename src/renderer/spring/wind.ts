import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import { hexToPixel, type HexTile } from '@core/hex';
import { STAGE_PROJECTION, VIRTUAL_WIDTH } from '../stage/types';
import { clamp, Ink, mix, randomStream } from './pixels';
import { pixelTexture } from './textures';

/** 风带斜穿地面。草叶、竹梢和空中的花瓣在同一位置采到同一阵风。 */
export function breeze(x: number, y: number, time: number) {
  const t = time - x * 0.009 + y * 0.004;
  const gust = (0.5 + 0.5 * Math.sin(t * 0.93 + Math.sin(t * 0.51))) ** 3;
  return 0.24 + 0.77 * gust + 0.16 * Math.sin(3.2 * t + y * 0.04);
}

const W = 20, H = 14, POSES = 7;

/** 草根固定，弯曲量沿叶片长度的平方递增。长穗、短草、花枝共用一张帧图集。 */
function paintWindAtlas() {
  const p = new Ink(W * POSES, H * 5);
  for (let row = 0; row < 4; row++) {
    for (let pose = 0; pose < POSES; pose++) {
      const rand = randomStream(306 + row * 51);
      const baseX = W * pose + 8, baseY = H * row + 12;
      const bend = (pose - 2) / 4;
      for (let blade = 0; blade < 7; blade++) {
        const root = baseX + Math.round(rand() * 7) - 3;
        const length = Math.round((row < 2 ? 3 : 6) + rand() * (row < 2 ? 2 : 4));
        const lean = (rand() - 0.52) * 5;
        const color = [0x47633e, 0x728d41, 0xb8bf58, 0xd7cf64][blade % 4];
        let x = root, y = baseY;
        for (let j = 1; j <= length; j++) {
          const s = j / length;
          const u = root + s * lean + bend * s * s * length * 0.55;
          const v = baseY - j + bend * bend * s * s * length * 0.24;
          p.line(x, y, u, v, j < 2 ? 0x425838 : color);
          x = u; y = v;
        }
        if (row >= 2 && blade % 3 === 0) {
          p.line(x, y, x + bend * 2, y - 1, row === 3 ? 0xffad94 : 0xfad775);
          p.dot(x + 1, y - 1, 0xffecb2);
        } else if (blade % 2) p.dot(x, y, 0xe4db7c);
      }
    }
  }

  // 花瓣的缺口、卷起的暗面，以及两种树叶的叶脉。
  const y = H * 4 + 7;
  p.rect(8, y - 1, 4, 2, 0xffb2ad);
  p.rect(9, y + 1, 2, 1, 0xdc7588);
  p.dot(8, y - 2, 0xffede1);
  p.rect(10, y - 2, 2, 1, 0xffede1);
  p.rect(8, y - 1, 2, 1, 0xffd6bd);
  for (let i = 1; i <= 2; i++) {
    const x = i * W + 10;
    p.poly([[x - 3,y + 1],[x - 1,y - 2],[x + 3,y - 2],[x + 2,y + 1],[x,y + 2]], i === 1 ? 0x69853f : 0xc6733c);
    p.line(x - 3, y + 1, x + 2, y - 2, i === 1 ? 0xb8c959 : 0xf6be5b);
    p.dot(x + 2, y - 2, 0xffdf84);
    p.dot(x - 4, y + 2, 0x734535);
  }
  p.rect(3 * W + 6, y, 8, 1, 0xfff6ba);
  p.rect(3 * W + 9, y - 1, 2, 3, 0xffffee);
  p.rect(4 * W + 8, y, 4, 1, 0x201732);
  const atlas = pixelTexture(p);
  const frames = Array.from({ length: 5 }, (_, row) => Array.from({ length: POSES }, (_, i) =>
    new Texture({ source: atlas.source, frame: new Rectangle(i * W, row * H, W, H) })));
  return { atlas, frames };
}

type Flake = {
  sprite: Sprite; shadow: Sprite; near: boolean; leaf: boolean;
  x: number; y: number; floor: number; speed: number; phase: number; rest: number; age: number;
};

export class SpringWind {
  readonly meadow = new Container();
  readonly distant = new Container();
  readonly foreground = new Container();
  private readonly art = paintWindAtlas();
  private readonly rand = randomStream(907);
  private readonly tufts: { sprite: Sprite; row: number; phase: number }[] = [];
  private readonly glints: { sprite: Sprite; phase: number }[] = [];
  private readonly flakes: Flake[] = [];
  private lastPoseTime = -1;

  constructor(private readonly compact: boolean) {
    const count = compact ? 34 : 56;
    for (let i = 0; i < count; i++) {
      const near = i % 4 === 0, leaf = i % 5 === 1;
      const sprite = new Sprite(this.art.frames[4][leaf ? 1 + i % 2 : 0]);
      const shadow = new Sprite(this.art.frames[4][4]);
      sprite.anchor.set(0.5);
      shadow.anchor.set(0.5);
      this.distant.addChild(shadow);
      (near ? this.foreground : this.distant).addChild(sprite);
      const f = { sprite, shadow, near, leaf, x: 0, y: 0, floor: 0, speed: 0, phase: 0, rest: 0, age: 0 };
      this.release(f, true);
      this.flakes.push(f);
    }
  }

  private release(f: Flake, initial: boolean) {
    const rand = this.rand;
    f.floor = 165 + rand() * 305;
    f.x = initial ? rand() * VIRTUAL_WIDTH : [15, 246, 320, 806][Math.floor(rand() * 4)] + rand() * 120 - 60;
    f.y = initial ? rand() * f.floor : 12 + rand() * 53;
    if (!initial && (f.leaf || rand() < 0.28)) {
      f.x = -4;
      f.y = rand() * (f.floor - 65);
    }
    f.speed = (f.near ? 17 : 10) + rand() * 7 + (f.leaf ? 6 : 0);
    f.phase = rand() * Math.PI * 2;
    f.rest = 0;
    f.age = initial ? 1 : 0;
  }

  /** 仅在高台改变时重铺草根和水光，同一格的草不因另一处施法而改变。 */
  plant(tiles: Record<string, HexTile>, field: Ink) {
    for (const sprite of this.meadow.removeChildren()) sprite.destroy();
    this.tufts.length = 0;
    this.glints.length = 0;
    this.lastPoseTime = -1;
    for (const tile of Object.values(tiles)) {
      const rand = randomStream(tile.decorSeed);
      const { x, y } = hexToPixel(tile, STAGE_PROJECTION, tile.elevation);
      if (tile.terrain === 'water') {
        for (let i = 0; i < 3; i++) {
          const sprite = new Sprite(this.art.frames[4][3]);
          sprite.position.set(x + Math.round(rand() * 10 - 5), y + Math.round(rand() * 5 - 2));
          sprite.anchor.set(0.5);
          this.meadow.addChild(sprite);
          this.glints.push({ sprite, phase: rand() * 7 });
        }
        continue;
      }
      if (tile.terrain !== 'plain' && tile.terrain !== 'highland') continue;
      const verge = y > 426 || y < 159 || x < 107 || x > 783;
      if (rand() > (verge ? 0.65 : 0.24) * (this.compact ? 0.56 : 1)) continue;
      const u = x + Math.round(rand() * 10 - 5), v = y + Math.round(rand() * 5 - 2);
      const grass = field.at(u, v);
      if ((grass >> 16) - ((grass >> 8) & 255) > 14) continue;
      const row = Math.floor(rand() * 2) + (verge ? 2 : 0);
      const sprite = new Sprite(this.art.frames[row][2]);
      sprite.anchor.set(8 / W, 12 / H);
      sprite.position.set(u, v);
      sprite.tint = mix(0xffffff, grass, verge ? 0.24 : 0.32);
      sprite.alpha = verge ? 0.87 : 0.56;
      this.meadow.addChild(sprite);
      this.tufts.push({ sprite, row, phase: rand() * 6 });
    }
  }

  tick(time: number, dt: number, sun: number) {
    if (time - this.lastPoseTime >= 1 / (this.compact ? 10 : 15)) {
      this.lastPoseTime = time;
      for (const { sprite, row, phase } of this.tufts) {
        const wind = breeze(sprite.x, sprite.y, time);
        const pose = Math.round(clamp((wind + 0.14 * Math.sin(time * 4 + phase)) * 0.84) * (POSES - 1));
        const frame = this.art.frames[row][pose];
        if (sprite.texture !== frame) sprite.texture = frame;
      }
      for (const { sprite, phase } of this.glints) {
        const glint = Math.max(0, Math.sin(phase + time * 2.7)) ** 5;
        sprite.scale.x = 0.32 + glint * 0.75;
        sprite.alpha = glint * (0.26 + 0.68 * sun);
      }
    }
    for (const f of this.flakes) {
      f.age += dt;
      const wind = breeze(f.x, f.y, time);
      const turn = f.phase + time * (f.leaf ? 3.6 : 2.7);
      if (f.y < f.floor) {
        f.x += (6 + wind * f.speed * 1.6 + Math.sin(turn) * 8) * dt;
        f.y = Math.min(f.floor, f.y + (f.speed * (1 - 0.6 * wind) + Math.cos(turn * 0.77) * 8) * dt);
      } else {
        f.rest += dt;
        f.x += wind * dt * 6 * Math.max(0, 1 - f.rest);
      }
      if (f.rest >= 2.2 || f.x > VIRTUAL_WIDTH + 5) this.release(f, false);
      const fade = clamp(f.age * 2) * clamp(2.2 - f.rest) * clamp((VIRTUAL_WIDTH - f.x) / 10) * clamp(f.x / 8);
      const altitude = f.floor - f.y;
      const angle = clamp(altitude / 16);
      const scale = f.near ? 1.03 : 0.62;
      f.sprite.position.set(Math.round(f.x), Math.round(f.y));
      f.sprite.rotation = (0.3 + 1.3 * Math.sin(turn * 0.71)) * angle;
      f.sprite.scale.set(scale, scale * (0.3 + angle * 0.7 * Math.abs(Math.cos(turn))));
      f.sprite.alpha = fade * (f.near ? 0.8 : 0.64);
      f.shadow.position.set(Math.round(f.x - altitude * 0.61), f.floor);
      f.shadow.alpha = fade * clamp(1 - altitude / 54) * sun * 0.45;
    }
  }

  destroy() {
    for (const row of this.art.frames) for (const frame of row) frame.destroy();
    this.art.atlas.destroy(true);
  }
}
