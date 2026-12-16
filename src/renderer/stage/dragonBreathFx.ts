import { Graphics } from 'pixi.js';
import { soundEngine } from '@audio/index';
import { hexKey, hexToPixel, type HexCoord } from '@core/hex';
import type { DragonBreathPath } from '@core/types';
import { STAGE_PROJECTION, VIRTUAL_WIDTH, type StageAnimationContext, type UnitVisualNode } from './types';

/** 由龙口向下喷至接触格，再沿实际贯穿方向扫到后格。火尾止于本次攻击范围。 */
export async function animateDragonBreath(ctx: StageAnimationContext, dragon: UnitVisualNode, path: DragonBreathPath) {
  const state = ctx.getCurrentState();
  if (!state || ctx.projectileLayer.destroyed) return;
  const project = (h: HexCoord) => {
    const p = hexToPixel(h, STAGE_PROJECTION, state.tiles[hexKey(h)]?.elevation ?? 1);
    return { x: p.x, y: p.y - 10 };
  };
  // 红莲魔龙张口帧的口部在 (70, 24)，精灵锚点在 (42, 66)。
  const mouth = {
    x: dragon.baseX + dragon.layoutX + dragon.offsetX + (dragon.facing === 'right' ? 28 : -28) * dragon.bodySprite.scale.x,
    y: dragon.baseY + dragon.offsetY + dragon.bodySprite.y - 42 * dragon.bodySprite.scale.y,
  };
  const contact = project(path.contact);
  const end = path.behind ? project(path.behind) : contact;
  const first = Math.hypot(contact.x - mouth.x, contact.y - mouth.y);
  const length = first + Math.hypot(end.x - contact.x, end.y - contact.y);
  soundEngine.playAtStageX('spell_aoe', contact.x, VIRTUAL_WIDTH, { volume: 0.85 });
  const g = ctx.projectileLayer.addChild(new Graphics());
  g.eventMode = 'none';
  const start = performance.now();
  try {
    while (!g.destroyed && ctx.getCurrentState() === state) {
      const t = (performance.now() - start) / 280;
      if (t >= 1) break;
      g.clear();
      g.alpha = Math.min(1, (1 - t) * 3);
      const head = Math.min(1, 0.18 + t * 3.5);
      const tail = Math.max(0, (t - 0.52) * 2);
      // 由外焰到白热焰心逐层覆盖，外缘随火流卷起离散火星。
      for (const [layer, color] of [0xd72832, 0xff6a20, 0xffbe38, 0xfff8be].entries()) {
        for (let i = 0; i <= 32; i++) {
          const u = i / 32;
          if (u < tail || u > head) continue;
          const d = u * length;
          const [a, b, f] = d <= first
            ? [mouth, contact, d / Math.max(first, 1)]
            : [contact, end, (d - first) / (length - first)];
          const wave = Math.sin(i * 1.73 - t * 24);
          const x = Math.round(a.x + (b.x - a.x) * f + wave * u * 2);
          const y = Math.round(a.y + (b.y - a.y) * f - Math.sin(u * Math.PI) * 3);
          const r = Math.max(1, Math.round((3 + u * (5 + 2 * wave)) * (1 - layer * 0.24)));
          g.rect(x - r, y - r, r * 2, r * 2);
          if (layer === 2 && i % 3 === 0) g.rect(x + wave * 6, y - r - u * (9 + 6 * wave), 2, 2);
        }
        g.fill(color);
      }
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }
  } finally {
    if (!g.destroyed) g.destroy({ context: true });
  }
}
