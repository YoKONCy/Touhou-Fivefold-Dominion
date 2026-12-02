import { Graphics, Sprite } from 'pixi.js';
import { playPrismFold } from './prismTeleport';
import { ease, progress, runTeleport, type TeleportAnimation } from './teleportTimeline';
import type { UnitVisualNode } from './types';
import { playVerdict } from './verdictTeleport';

function drawMoonReflection(arriving: boolean, t: number, ink: Graphics, node: UnitVisualNode, echoes: Sprite[]) {
  const veil = arriving ? 1 - ease(t) : ease(t);
  const light = arriving ? 1 - ease(progress(t, 0.4, 1)) : ease(progress(t, 0, 0.48));
  const drift = Math.sin(t * Math.PI), sign = node.facing === 'right' ? 1 : -1;
  node.modelLayer.position.set(sign * veil * 3, -veil * 7);
  echoes.forEach((echo, i) => {
    const side = i ? 1 : -1;
    echo.position.set(node.bodySprite.x + side * (5 + i * 4) * drift,
      node.bodySprite.y - veil * 7 - (2 + i * 2) * drift);
    echo.alpha = drift * (i ? 0.31 : 0.45);
  });

  // 月牙沿水面斜升，双弧之间的细面形成月刃。现身时月影沉入脚下。
  const x = sign * (veil - 0.5) * 10, y = -19 - veil * 4;
  ink.moveTo(x - 12, y - 14).bezierCurveTo(x - 17, y + 8, x + 3, y + 19, x + 17, y + 4)
    .bezierCurveTo(x + 5, y + 25, x - 22, y + 12, x - 12, y - 14)
    .fill({ color: 0xdffaff, alpha: light * 0.92 });
  for (let i = 0; i < 3; i++) {
    const wave = progress(t, i * 0.16, i * 0.16 + 0.68);
    if (wave <= 0 || wave >= 1) continue;
    const r = 4 + wave * (19 + i * 2);
    ink.ellipse(0, 1, r, r * 0.27).stroke({ width: 1, color: i === 1 ? 0xcdbdff : 0x97dff5,
      alpha: Math.sin(Math.PI * wave) * 0.73 });
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + veil * 0.5;
    const sx = x + Math.cos(a) * (14 + i), sy = y + Math.sin(a) * 13 - veil * i;
    const r = 0.6 + 1.1 * Math.sin((i + t) * 2.2) ** 2;
    ink.poly([sx, sy - r * 1.5, sx + r, sy, sx, sy + r * 1.5, sx - r, sy])
      .fill({ color: 0xe7e4ff, alpha: light * 0.83 });
  }
  return 1 - veil;
}

const playMoonReflection: TeleportAnimation = (ctx, node, start, end) => {
  const split = 245 / 540;
  return runTeleport(ctx, node, start, end, {
    duration: 540, relocateAt: split, arriveSoundAt: split, depart: 'move_lunar_depart', arrive: 'move_lunar_arrive',
    prepare({ root, dx, dy, scale }) {
      const echoes = [0xabebff, 0xc5adff].map(tint => {
        const sprite = root.addChild(new Sprite(node.bodySprite.texture));
        sprite.anchor.copyFrom(node.bodySprite.anchor);
        sprite.scale.set(node.bodySprite.scale.x / scale, node.bodySprite.scale.y / scale);
        sprite.tint = tint;
        sprite.blendMode = 'add';
        return sprite;
      });
      const ink = root.addChild(new Graphics());
      return time => {
        const arriving = time >= split;
        const t = arriving ? progress(time, split, 1) : progress(time, 0, split);
        ink.position.set(arriving ? dx : 0, arriving ? dy : 0);
        const visibility = drawMoonReflection(arriving, t, ink.clear(), node, echoes);
        for (const echo of echoes) echo.position.set(ink.x + echo.x / scale, ink.y + echo.y / scale);
        return visibility;
      };
    },
  });
};

export const creatureTeleportStyles = new Map<string, TeleportAnimation>([
  ['creature_yama', playVerdict],
  ['creature_arcane_hexer', playPrismFold],
  ['creature_lunar_genie', playMoonReflection],
]);
