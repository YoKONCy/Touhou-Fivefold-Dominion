import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { soundEngine } from '@audio/index';
import { getStarfallOuterRadius } from '@core/spells/starfall';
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

/** 熔岩块有暗面、白热切面和旋转轮廓，触地后从各自落点再溅开一簇火星。 */
function makeImpactDebris(groundLayer: Container, debrisLayer: Container, x: number, y: number, radius: number) {
  debrisLayer.position.set(x, y);
  const squash = STAGE_PROJECTION.ySquash;
  const reach = (radius + 0.5) * Math.sqrt(3) * STAGE_PROJECTION.radius;
  const ground = groundLayer.addChild(new Graphics());
  ground.position.set(x, y);
  ground.ellipse(0, 0, reach * 0.64, reach * 0.64 * squash).fill({ color: 0x351926, alpha: 0.85 });
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const length = reach * (0.63 + (i % 4) * 0.1);
    const endX = Math.cos(a) * length, endY = Math.sin(a) * length * squash;
    const bendX = Math.cos(a + 0.24) * length * 0.52, bendY = Math.sin(a + 0.24) * length * 0.52 * squash;
    ground.moveTo(0, 0).lineTo(bendX, bendY).lineTo(endX, endY).stroke({ color: 0xfe8446, width: 2 });
    ground.moveTo(bendX, bendY).lineTo(endX * 0.8 - endY * 0.28, endY * 0.8 + endX * 0.16)
      .stroke({ color: 0xffc56e, width: 1 });
  }
  const wave = debrisLayer.addChild(new Graphics());
  // 飞石尾焰和二次溅射共用白色纹理，运动中只改位置、朝向和尺寸。
  const trails = debrisLayer.addChild(new Container());
  const spark = (color: number, thickness: number) => {
    const sprite = trails.addChild(new Sprite(Texture.WHITE));
    sprite.tint = color;
    sprite.anchor.set(0, 0.5);
    sprite.height = thickness;
    return sprite;
  };
  const rocks = Array.from({ length: 18 }, (_, i) => {
    const angle = i * 2.4;
    const length = reach * (0.42 + ((i * 17) % 29) / 36);
    const size = 2.7 + (i * 3 % 8) * 0.66;
    const rock = debrisLayer.addChild(new Graphics());
    rock.poly([-size, 0, -0.5 * size, -size, size, -0.4 * size, 0.65 * size, 0.72 * size, 0, size], true)
      .fill(0x6b3135).stroke({ color: 0xff9b49, width: 1.4 });
    rock.poly([-size, 0, -0.5 * size, -size, size, -0.4 * size, 0, 0], true).fill(0xffdb85);
    const ashes = Array.from({ length: 4 }, (_, j) => {
      const a = angle + j * Math.PI / 2;
      return { sprite: spark(j % 2 ? 0xff9b48 : 0xffe99b, 2), dx: Math.cos(a) * 16, dy: Math.sin(a) * 8 };
    });
    return { rock, angle, tail: spark(0xff743d, 3), ashes, dx: Math.cos(angle) * length, dy: Math.sin(angle) * length * squash,
      height: 19 + (i * 23 % 60), delay: (i % 4) * 0.018, flight: 0.47 + (i % 5) * 0.053, spin: (i % 2 ? 1 : -1) * (3 + i % 6) };
  });
  const sparks = Array.from({ length: 32 }, (_, i) => {
    const angle = i * 2.4 + 0.25;
    const length = reach * (0.55 + (i * 7 % 19) / 24);
    const dx = Math.cos(angle) * length, dy = Math.sin(angle) * length * squash - (8 + i * 7 % 40);
    const sprite = spark(0xffca67, 1.7);
    sprite.rotation = Math.atan2(dy, dx);
    return { sprite, dx, dy, length: Math.hypot(dx, dy) };
  });

  return (t: number) => {
    const spread = 1 - (1 - Math.min(1, t * 2.4)) ** 3;
    ground.scale.set(0.12 + 0.88 * spread);
    ground.alpha = Math.min(1, (1 - t) * 2.8);
    const front = Math.min(1, t * 2.5);
    wave.visible = front < 1;
    if (wave.visible) {
      wave.clear();
      const waveRadius = 5 + reach * (1 - (1 - front) ** 2);
      wave.ellipse(0, 0, waveRadius, waveRadius * squash)
        .stroke({ color: 0xff6b3c, width: 8 * (1 - front) + 1, alpha: 1 - front });
      wave.ellipse(0, 0, waveRadius * 0.94, waveRadius * 0.94 * squash)
        .stroke({ color: 0xffe6a3, width: 2.5, alpha: 1 - front });
      const flash = Math.max(0, 1 - t * 5);
      if (flash > 0) {
        const w = reach * (1.35 - flash * 0.4);
        wave.poly([-w, 0, -7, -4, -2, -w, 6, -6, w, 0, 7, 5, 0, w * 0.3, -5, 5], true)
          .fill({ color: 0xfff2c9, alpha: flash });
      }
    }

    const jet = Math.min(1, t * 1.9);
    const head = 1 - (1 - jet) ** 2, tail = Math.max(0, head - 0.22 * (1 - jet));
    for (const { sprite, dx, dy, length } of sparks) {
      sprite.visible = jet < 1;
      if (!sprite.visible) continue;
      sprite.position.set(dx * tail, dy * tail);
      sprite.width = length * (head - tail);
      sprite.alpha = 1 - jet;
    }
    for (const shard of rocks) {
      const p = (t - shard.delay) / shard.flight;
      shard.tail.visible = shard.rock.visible = p >= 0 && p < 1;
      if (shard.rock.visible) {
        const prev = Math.max(0, p - 0.11);
        const px = shard.dx * p, py = shard.dy * p - 4 * shard.height * p * (1 - p);
        const x0 = shard.dx * prev, y0 = shard.dy * prev - 4 * shard.height * prev * (1 - prev);
        shard.tail.position.set(x0, y0);
        shard.tail.rotation = Math.atan2(py - y0, px - x0);
        shard.tail.width = Math.hypot(px - x0, py - y0);
        shard.tail.alpha = 0.68 * (1 - p * 0.65);
        shard.rock.position.set(px, py);
        shard.rock.rotation = shard.angle + p * shard.spin;
      }
      const bounce = (t - shard.delay - shard.flight) / 0.24;
      for (const { sprite, dx, dy } of shard.ashes) {
        sprite.visible = bounce >= 0 && bounce < 1;
        if (!sprite.visible) continue;
        sprite.position.set(shard.dx + dx * bounce, shard.dy + dy * bounce - 38 * bounce * (1 - bounce));
        sprite.width = 2.6 - bounce;
        sprite.alpha = 1 - bounce;
      }
    }
  };
}

/** 落印与引爆都取实际棋格轮廓，边界处的缺格和台阶高差也随之进入波纹。 */
export async function animateStarfall(
  ctx: StageAnimationContext, state: BattleState, center: HexCoord, casterId: string,
  marking: boolean, choreo: SpellVfxChoreography,
): Promise<boolean> {
  if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return false;
  const { x, y } = hexToPixel(center, STAGE_PROJECTION, state.tiles[hexKey(center)]?.elevation ?? 1);
  const coreRadius = state.units[casterId]?.pendingStarfall?.radius ?? SPELLS.chaos_starfall.aoeRadius!;
  const radius = getStarfallOuterRadius(coreRadius);
  const layer = ctx.projectileLayer.addChild(new Container());
  layer.eventMode = 'none';
  let debrisLayer: Container | undefined;

  // 用同一条时间线控制坠落与撞击，切换战场时一并回收本次演出。
  async function play(duration: number, draw: (progress: number) => void) {
    return ctx.timeline.play(duration, t => {
      if (!layer.destroyed && ctx.getCurrentState() === state) draw(t);
    });
  }

  try {
    const rings: Graphics[] = [];
    for (let r = 1; r <= radius; r++) {
      const cells = getHexRange(center, r).filter((h) => state.tiles[hexKey(h)]);
      const keys = new Set(cells.map(hexKey));
      const ring = layer.addChild(new Graphics());
      const outer = r > coreRadius;
      drawHexSetBoundary(ring, cells, keys, state, 0xd64451, outer ? 0.28 : 0.56, outer ? 2 : 4);
      drawHexSetBoundary(ring, cells, keys, state, 0xffdb91, outer ? 0.52 : 1, 1.3);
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
          const reveal = Math.min(1, Math.max(0, (t - i * 0.64 / radius) * 6));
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
    // 在陨星入场时备好碎岩和火星，避免落地瞬间同时创建所有节点和播放爆破。
    const cracks = layer.addChild(new Container());
    debrisLayer = ctx.floatingLayer.addChildAt(new Container(), 0);
    debrisLayer.eventMode = 'none';
    cracks.visible = debrisLayer.visible = false;
    const drawImpact = makeImpactDebris(cracks, debrisLayer, x, y, radius);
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
    ctx.triggerImpactJuice(choreo.shake, 0);

    // 碎岩在爆心光球前方飞过，战斗飘字仍在最上层。
    cracks.visible = debrisLayer.visible = true;
    return await play(950, (t) => {
      shade.alpha = 0.42 * (1 - t) ** 2;
      rings.forEach((ring, i) => {
        const wave = t * (radius + 1.8) - i - 0.25;
        ring.alpha = Math.max(0, 1 - Math.abs(wave)) ** 2;
      });
      drawImpact(t);
    });
  } finally {
    if (debrisLayer && !debrisLayer.destroyed) debrisLayer.destroy({ children: true, context: true });
    if (!layer.destroyed) layer.destroy({ children: true, context: true });
  }
}
