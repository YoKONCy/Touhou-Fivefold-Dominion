import * as PIXI from 'pixi.js';
import { EMBER_LIFETIME_ROUNDS, recordEmber } from '@core/combat/emberTrail';
import { hexKey, hexToPixel, type HexCoord, type HexTile } from '@core/hex';
import type { BattleState } from '@core/types';
import { STAGE_PROJECTION } from './types';

const SIZE = 28;
const FRAMES = 16;
const VARIANTS = 4;
type EmberMark = { key: string; sourceId: string; expiresRound: number };
type EmberPatch = { sprite: PIXI.Sprite; variant: number; phase: number };

/** 在同一张像素图集上烘焙煤床、透红的炭芯和向上飘散的火屑。 */
function bakeEmbers() {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE * FRAMES;
  canvas.height = SIZE * VARIANTS;
  const ctx = canvas.getContext('2d')!;
  for (let variant = 0; variant < VARIANTS; variant++) {
    const coals = Array.from({ length: 9 }, (_, i) => {
      const angle = i * 2.4 + variant * 1.7;
      const radius = 1 + Math.sqrt(i) * 2.9;
      return { x: Math.round(14 + Math.cos(angle) * radius), y: Math.round(19 + Math.sin(angle) * radius * 0.46) };
    });
    for (let frame = 0; frame < FRAMES; frame++) {
      ctx.save();
      ctx.translate(frame * SIZE, variant * SIZE);
      ctx.beginPath();
      ctx.rect(0, 0, SIZE, SIZE);
      ctx.clip();
      const phase = frame / FRAMES;
      const pulse = Math.sin(phase * 2 * Math.PI);
      ctx.save();
      ctx.translate(14, 19);
      ctx.scale(1, 0.49);
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 13);
      glow.addColorStop(0, `rgba(255,98,20,${0.45 + 0.06 * pulse})`);
      glow.addColorStop(0.57, 'rgba(224,59,14,0.23)');
      glow.addColorStop(1, 'rgba(130,33,13,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-13, -13, 26, 26);
      ctx.restore();

      for (const [i, { x, y }] of coals.entries()) {
        const heat = Math.sin((phase + i * 0.29) * Math.PI * 2);
        ctx.fillStyle = '#38292c';
        ctx.fillRect(x - 2, y, 5, 2);
        ctx.fillStyle = i % 3 === 0 ? '#b6a092' : '#716060';
        ctx.fillRect(x - 1, y - 1, 3, 1);
        ctx.fillStyle = heat > 0 ? '#ff943d' : '#c64b2e';
        ctx.fillRect(x - 1, y, 2 + i % 2, 1);
        if (i % 3 !== 0) continue;
        const h = Math.round(2 + 2 * heat);
        const lean = Math.round(Math.sin(phase * Math.PI * 2 + i));
        ctx.fillStyle = '#e25822';
        ctx.fillRect(x + lean, y - h, 2, h);
        ctx.fillStyle = '#ffcf72';
        ctx.fillRect(x, y - 1, 1, 2);
      }
      for (let i = 0; i < 4; i++) {
        const age = (phase + i * 0.27) % 1;
        const { x, y } = coals[i * 2];
        ctx.globalAlpha = Math.sin(age * Math.PI);
        ctx.fillStyle = age < 0.48 ? '#ffe59b' : '#ff8c42';
        ctx.fillRect(Math.round(x + age * 4 + Math.sin(age * 6 + i)), Math.round(y - 2 - age * (8 + i)), 1, age < 0.3 ? 2 : 1);
      }
      ctx.restore();
    }
  }
  const atlas = PIXI.Texture.from(canvas);
  atlas.source.scaleMode = 'nearest';
  const frames = Array.from({ length: VARIANTS }, (_, v) => Array.from({ length: FRAMES }, (_, f) =>
    new PIXI.Texture({ source: atlas.source, frame: new PIXI.Rectangle(f * SIZE, v * SIZE, SIZE, SIZE) })));
  return { atlas, frames };
}

/** 多队火鼠可以在同一格留火；最后一份余烬消退时才移除地面特效。 */
export class EmberTrailLayer {
  readonly container = new PIXI.Container();
  private marks: EmberMark[] = [];
  private readonly patches = new Map<string, EmberPatch>();
  private art?: ReturnType<typeof bakeEmbers>;

  sync(state: BattleState): void {
    this.marks = [...(state.battleSpellFlags.embers ?? [])];
    this.refresh(state.tiles);
  }

  leave(state: BattleState, sourceId: string, hex: HexCoord, round: number): void {
    if (this.container.destroyed) return;
    this.marks = recordEmber(this.marks, { key: hexKey(hex), sourceId, expiresRound: round + EMBER_LIFETIME_ROUNDS });
    this.refresh(state.tiles);
  }

  expire(state: BattleState, round: number): void {
    this.marks = this.marks.filter(m => m.expiresRound > round);
    this.refresh(state.tiles);
  }

  private refresh(tiles: Record<string, HexTile>): void {
    const keys = new Set(this.marks.map(m => m.key));
    for (const [key, patch] of this.patches) {
      if (keys.has(key)) continue;
      patch.sprite.destroy();
      this.patches.delete(key);
    }
    for (const key of keys) {
      const tile = tiles[key];
      if (!tile) continue;
      const pos = hexToPixel(tile, STAGE_PROJECTION, tile.elevation);
      let patch = this.patches.get(key);
      if (!patch) {
        const seed = ((tile.q * 73856093) ^ (tile.r * 19349663)) >>> 0;
        const variant = seed % VARIANTS;
        const phase = (seed >>> 7) % FRAMES;
        this.art ??= bakeEmbers();
        const sprite = new PIXI.Sprite(this.art.frames[variant][phase]);
        sprite.anchor.set(0.5, 19 / SIZE);
        this.container.addChild(sprite);
        patch = { sprite, variant, phase };
        this.patches.set(key, patch);
      }
      patch.sprite.position.set(Math.round(pos.x), Math.round(pos.y));
    }
  }

  update(time: number): void {
    if (!this.art) return;
    for (const { sprite, variant, phase } of this.patches.values()) {
      sprite.texture = this.art.frames[variant][(Math.floor(time * (12 + variant)) + phase) % FRAMES];
    }
  }

  destroy(): void {
    this.container.destroy({ children: true });
    this.patches.clear();
    for (const frames of this.art?.frames ?? []) for (const frame of frames) frame.destroy();
    this.art?.atlas.destroy(true);
  }
}
