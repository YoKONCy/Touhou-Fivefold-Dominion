import { Container, Graphics } from 'pixi.js';
import { soundEngine } from '@audio/index';
import { getHexRange, hexKey, hexToPixel, type HexCoord } from '@core/hex';
import type { BattleState } from '@core/types';
import { SPELLS } from '@data/definitions';
import type { SpellVfxChoreography } from '../spellVfxCatalog';
import { drawHexSetBoundary } from './overlayRenderer';
import { STAGE_PROJECTION, VIRTUAL_HEIGHT, VIRTUAL_WIDTH, type StageAnimationContext } from './types';

/** 星核的迎风面白炽，背面保留岩石暗面；三股长短不一的焰尾朝来路展开。 */
function drawFallingStar() {
  const star = new Graphics();
  star.poly([-150, -7, -49, -17, -68, -23, -12, -14, 12, -9, 18, 1, 7, 14, -25, 15, -86, 20, -51, 10], true)
    .fill({ color: 0xb9234d, alpha: 0.76 });
  star.poly([-115, -6, -43, -10, -59, -14, -7, -10, 15, -3, 16, 6, 0, 13, -69, 14, -34, 5], true)
    .fill(0xff723e);
  star.poly([-77, -4, -17, -7, 12, -7, 19, 1, 11, 10, -11, 11, -39, 6], true).fill(0xffd378);
  star.poly([-16, -9, -7, -14, 7, -12, 17, -4, 18, 4, 8, 11, -5, 12, -18, 4], true).fill(0x572438);
  star.poly([-14, -8, -4, -12, 5, -9, 1, -3, -10, 0], true).fill(0x924046);
  star.poly([4, -11, 12, -8, 18, -3, 19, 4, 10, 11, 4, 11, 12, 3, 10, -4], true).fill(0xfff4c5);
  star.moveTo(-12, 3).lineTo(-4, -2).lineTo(1, 2).lineTo(10, -4).stroke({ color: 0xffaa62, width: 1.6 });
  return star;
}

/** 落印与引爆都取实际棋格轮廓，边界处的缺格和台阶高差也随之进入波纹。 */
export async function animateStarfall(
  ctx: StageAnimationContext, state: BattleState, center: HexCoord, casterId: string,
  marking: boolean, choreo: SpellVfxChoreography,
): Promise<boolean> {
  if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return false;
  const { x, y } = hexToPixel(center, STAGE_PROJECTION, state.tiles[hexKey(center)]?.elevation ?? 1);
  const radius = state.units[casterId]?.pendingStarfall?.radius ?? SPELLS.chaos_starfall.aoeRadius!;
  const layer = ctx.projectileLayer.addChild(new Container());
  layer.eventMode = 'none';

  // 用同一条时间线控制坠落与撞击，切换战场时一并回收本次演出。
  async function play(duration: number, draw: (progress: number) => void) {
    const start = performance.now();
    let now = start;
    while (!layer.destroyed && ctx.getCurrentState() === state) {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      draw(progress);
      if (progress === 1) return true;
      now = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
    }
    return false;
  }

  try {
    const rings: Graphics[] = [];
    for (let r = 1; r <= radius; r++) {
      const cells = getHexRange(center, r).filter((h) => state.tiles[hexKey(h)]);
      const keys = new Set(cells.map(hexKey));
      const ring = layer.addChild(new Graphics());
      drawHexSetBoundary(ring, cells, keys, state, 0xd64451, 0.56, 4);
      drawHexSetBoundary(ring, cells, keys, state, 0xffdb91, 1, 1.3);
      ring.alpha = 0;
      rings.push(ring);
    }

    if (marking) {
      soundEngine.playAtStageX('spell_debuff', x, VIRTUAL_WIDTH);
      const eclipse = layer.addChild(new Graphics());
      eclipse.circle(0, 0, 10).fill(0xffcf7a).circle(-2, -1, 9).fill(0x29142c);
      eclipse.ellipse(0, 0, 16, 4).stroke({ color: 0xff925d, width: 1.2 });
      eclipse.moveTo(0, 12).lineTo(0, 22).stroke({ color: 0xffe5a4, width: 1 });
      return await play(720, (t) => {
        const fade = Math.min(1, t * 8, (1 - t) * 6);
        eclipse.position.set(x, y - 27 - (1 - t) ** 2 * 12);
        eclipse.alpha = fade;
        rings.forEach((ring, i) => {
          const reveal = Math.min(1, Math.max(0, (t - i * 0.16) * 6));
          ring.alpha = reveal * fade;
        });
      });
    }

    // 从棋盘内侧斜入镜头，靠近上沿的落点也能看见陨星完整的来路。
    const dx = x < VIRTUAL_WIDTH / 2 ? 164 : -164;
    const dy = -Math.min(190, Math.max(24, y - 15));
    const shade = layer.addChildAt(new Graphics().rect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT).fill(0x180e25), 0);
    const star = layer.addChild(drawFallingStar());
    star.rotation = Math.atan2(-dy, -dx);
    soundEngine.playAtStageX('spell_starfall_descent', x + dx, VIRTUAL_WIDTH);
    const arrived = await play(660, (t) => {
      const distanceLeft = 1 - t ** 2.3;
      shade.alpha = 0.42 * Math.min(1, t * 4);
      star.position.set(Math.round(x + dx * distanceLeft), Math.round(y + dy * distanceLeft));
      star.scale.set(0.2 + 0.92 * t, 0.2 + 0.82 * t);
      star.alpha = Math.min(1, t * 7);
      rings.forEach((ring, i) => {
        ring.alpha = 0.22 + 0.65 * Math.max(0, 1 - Math.abs((1 - t) * radius - i) * 1.6);
      });
    });
    if (!arrived) return false;

    star.visible = false;
    soundEngine.playAtStageX(choreo.sound, x, VIRTUAL_WIDTH);
    ctx.fxBridge.spawnEffect(choreo.impactFx, x, y, {
      paletteKey: choreo.impactPalette, light: choreo.light, speedScale: 1.2, maxDuration: 1.1,
    });
    ctx.triggerImpactJuice(choreo.shake, choreo.hitStop ?? 0);

    // 裂光从撞点迸出，碎片先抛高再落回地面，战场亮度随冲击波恢复。
    const burst = layer.addChild(new Graphics());
    const shards = Array.from({ length: 16 }, (_, i) => {
      const angle = i * 2.4;
      const reach = 23 + (i * 19) % 49;
      return { dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach * STAGE_PROJECTION.ySquash, height: 16 + (i * 11) % 34 };
    });
    return await play(540, (t) => {
      shade.alpha = 0.42 * (1 - t) ** 2;
      rings.forEach((ring, i) => {
        const wave = t * (radius + 1.8) - i - 0.25;
        ring.alpha = Math.max(0, 1 - Math.abs(wave)) ** 2;
      });
      burst.clear();
      const flare = Math.max(0, 1 - t * 3.5);
      if (flare > 0) {
        burst.poly([x - 53, y, x - 4, y - 3, x, y - 55, x + 4, y - 3, x + 53, y, x + 3, y + 3, x, y + 12, x - 3, y + 3], true)
          .fill({ color: 0xfff2c4, alpha: flare });
      }
      const distance = 1 - (1 - t) ** 2;
      for (const shard of shards) {
        const sx = x + shard.dx * distance;
        const sy = y + shard.dy * distance - 4 * shard.height * t * (1 - t);
        burst.moveTo(sx - shard.dx * 0.055, sy + 2 - 4 * t).lineTo(sx, sy)
          .stroke({ width: 1.7, color: 0xffa158, alpha: 1 - t });
      }
    });
  } finally {
    if (!layer.destroyed) layer.destroy({ children: true, context: true });
  }
}
