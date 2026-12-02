import { Container, Graphics } from 'pixi.js';
import { hexEquals, hexKey, hexToPixel, type HexCoord } from '@core/hex';
import type { BattleState, SideId } from '@core/types';
import { STAGE_PROJECTION } from './types';

type Mirror = { pos: HexCoord; expiresRound: number };
type Point = { x: number; y: number };
export const MIRROR_HEIGHT = 14;
const SIDES = ['left', 'right'] as const;
const PEARL = 0xfff3e4;

/** 将斜切的镜片嵌入双层镜框，地面倒影标出所在的格子。 */
function buildMirror(parent: Container, side: SideId) {
  const tint = side === 'left' ? 0xf3a7d1 : 0x94dfff;
  const root = parent.addChild(new Container());
  const base = root.addChild(new Graphics());
  base.ellipse(0, 0, 8, 2.7).fill({ color: 0x342643, alpha: 0.65 });
  base.ellipse(0, -0.6, 7.5, 2.3).stroke({ color: tint, width: 0.8, alpha: 0.8 });
  base.poly([-4, 0, 1, -1.3, 4, 0, -1, 1.3]).fill({ color: 0xc3b8ec, alpha: 0.6 });

  const face = root.addChild(new Container());
  face.rotation = side === 'left' ? 0.16 : -0.16;
  const glass = face.addChild(new Graphics());
  const rim = [-1, -11, 5, -7, 7, 2, 3, 8, 0, 11, -5, 7, -7, -1, -5, -7];
  glass.poly(rim).fill(0x322742).stroke({ width: 1.6, color: 0xa391be });
  glass.poly([-1,-9, 4,-6, 5.5,2, 2.5,7, 0,9, -4,6, -5.5,-1, -4,-6]).fill(0x434577);
  glass.poly([-1,-9, 4,-6, 4.7,-3, -4.8,3, -5.5,-1, -4,-6]).fill(0x787fae);
  glass.poly([4.7,-3, 5.4,0, -3.8,6, -4.8,3]).fill({ color: 0xbdd7ef, alpha: 0.8 });
  glass.moveTo(-5,-7).lineTo(-1,-11).lineTo(5,-7).moveTo(3,8).lineTo(0,11).lineTo(-5,7)
    .stroke({ color: tint, width: 1.1 });
  glass.moveTo(-7,-1).lineTo(-5,-7).lineTo(-1,-11).stroke({ color: PEARL, width: 0.75 });
  // 镜心的冷光沿斜面掠过，两端的菱形铆钉保持静止。
  for (const y of [-11, 11]) glass.poly([0,y-1.8, 1.3,y, 0,y+1.8, -1.3,y]).fill(PEARL);
  const glint = face.addChild(new Graphics());
  glint.poly([-2.3,0, -0.5,-0.5, 0,-2.6, 0.5,-0.5, 2.3,0, 0.5,0.5, 0,2.6, -0.5,0.5]).fill(PEARL);

  const flare = root.addChild(new Graphics());
  flare.ellipse(0, 0, 2.6, 7).stroke({ color: tint, width: 1.2 });
  flare.poly([-2,0, 1,-2.3, 22,0, 1,2.3]).fill({ color: tint, alpha: 0.85 });
  flare.poly([0,0, 2,-0.8, 17,0, 2,0.8]).fill(PEARL);
  flare.visible = false;
  return { root, base, face, glint, flare };
}

type MirrorSprite = ReturnType<typeof buildMirror> & Mirror & { opened: number; fired: number; closing?: number };

/** 镜面的静置、折光和收拢共用同一块玻璃，回放或同步快照也能恢复场上的镜子。 */
export class RiftMirrorLayer {
  readonly container = new Container();
  private readonly mirrors = new Map<SideId, MirrorSprite>();
  private time = 0;

  place(state: BattleState, side: SideId, mirror: Mirror, opening = true) {
    const old = this.mirrors.get(side);
    const p = hexToPixel(mirror.pos, STAGE_PROJECTION, state.tiles[hexKey(mirror.pos)]?.elevation ?? 1);
    if (old && hexEquals(old.pos, mirror.pos) && old.closing === undefined) {
      old.expiresRound = mirror.expiresRound;
      old.root.position.set(p.x, p.y);
      if (opening) old.opened = this.time;
      return;
    }
    this.remove(side);
    const sprite = buildMirror(this.container, side);
    sprite.root.position.set(p.x, p.y);
    this.mirrors.set(side, { ...sprite, ...mirror, opened: opening ? this.time : -Infinity, fired: -Infinity });
    this.update(this.time);
  }

  sync(state: BattleState) {
    for (const side of SIDES) {
      const mirror = state.battleSpellFlags.riftMirrors?.[side];
      if (mirror && mirror.expiresRound > state.round && state.phase !== 'finished') this.place(state, side, mirror, false);
      else if (state.phase === 'finished' || this.mirrors.get(side)?.closing === undefined) this.remove(side);
    }
  }

  refract(side: SideId, target: Point) {
    const mirror = this.mirrors.get(side);
    if (!mirror || mirror.closing !== undefined) return;
    mirror.fired = this.time;
    const dx = target.x - mirror.root.x, dy = target.y - (mirror.root.y - MIRROR_HEIGHT);
    mirror.flare.rotation = Math.atan2(dy, dx);
    mirror.flare.scale.x = Math.min(1, Math.hypot(dx, dy) / 22);
    this.update(this.time);
  }

  expire(round: number) {
    for (const mirror of this.mirrors.values()) {
      if (mirror.expiresRound <= round) mirror.closing ??= this.time;
    }
  }

  update(time: number) {
    this.time = time;
    for (const [side, m] of this.mirrors) {
      const open = Math.min(1, (time - m.opened) / 0.32);
      const close = m.closing === undefined ? 0 : Math.min(1, (time - m.closing) / 0.28);
      if (close >= 1) { this.remove(side); continue; }
      const wave = Math.sin(time * 2.6 + (side === 'left' ? 0 : 2.1));
      const flash = Math.max(0, 1 - (time - m.fired) / 0.27);
      m.root.alpha = 1 - close;
      m.face.y = -MIRROR_HEIGHT + 0.65 * wave + (1 - open) * 4;
      m.face.scale.set(Math.max(0.025, (1 - (1 - open) ** 2) * (1 - close) ** 2 + flash * 0.13), 0.86 + open * 0.14);
      m.base.scale.set(0.8 + 0.2 * open + flash * 0.2, 1);
      m.glint.position.set(2.9 * wave, -1 - 2.2 * wave);
      m.glint.alpha = Math.min(1, 0.25 + 0.65 * wave ** 4 + flash);
      m.flare.y = m.face.y;
      m.flare.visible = flash > 0;
      m.flare.alpha = flash;
    }
  }

  private remove(side: SideId) {
    this.mirrors.get(side)?.root.destroy({ children: true, context: true });
    this.mirrors.delete(side);
  }
}
