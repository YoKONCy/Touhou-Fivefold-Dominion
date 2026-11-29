/**
 * 翠岚灵境 · 自然召唤专属生物（4 野生 + 4 元素）HD 像素精灵基础常量
 */

import {
  HD_ORIGIN_X,
  HD_ORIGIN_Y,
  HD_RENDER_SCALE,
  HD_SPRITE_HEIGHT,
  HD_SPRITE_WIDTH,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../../hdPixelEngine';

export const HD_NATURE_SUMMON_BASE = {
  width: HD_SPRITE_WIDTH,
  height: HD_SPRITE_HEIGHT,
  originX: HD_ORIGIN_X,
  originY: HD_ORIGIN_Y,
  renderScale: HD_RENDER_SCALE,
  avatarCrop: { x: 14, y: 5, size: 36 },
  portraitCrop: { x: 3, y: 2, w: 58, h: 66 },
  draw: () => {},
} as const;

/** 绘制翠岚自然系菱形灵光星芒 */
export function drawNatureSpark64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  color: string,
  arm = 2,
): void {
  p.setPart(SPRITE_PART.GLOW_FX);
  const x = Math.round(cx);
  const y = Math.round(cy);
  p.px(x, y, '#ffffff', true);
  for (let i = 1; i <= arm; i++) {
    p.px(x - i, y, color, true);
    p.px(x + i, y, color, true);
    p.px(x, y - i, color, true);
    p.px(x, y + i, color, true);
  }
}
