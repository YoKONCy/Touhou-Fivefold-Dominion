import type { SpellIconDrawFn } from './spellIconCore';

/** 力量系兵种专属术式的 24×24 像素图标。 */
export const MIGHT_SPELL_ICON_DRAWERS: Record<string, SpellIconDrawFn> = {
  // 缚足蛛丝：两道亮丝勒住靴筒，收紧的网脚钉在地面。
  spider_web: (p) => {
    p.glow(10, 14, 9, '#7c8ebc', 0.48);
    p.line(3, 6, 8, 15, '#7583af');
    p.line(3, 13, 8, 15, '#a1aed1');
    p.line(4, 19, 8, 15, '#bdcbe1');
    p.line(4, 9, 5, 14, '#7d92bc');
    p.line(5, 14, 5, 17, '#a1b7d5');

    p.poly([[9, 4], [15, 4], [14, 12], [16, 15], [20, 16], [20, 18],
      [17, 19], [9, 18], [8, 15], [10, 10]], '#814739');
    p.poly([[10, 5], [14, 5], [13, 12], [15, 15], [11, 16], [9, 14]], '#bd7343');
    p.rect(9, 4, 7, 2, '#dba55b');
    p.hline(10, 4, 5, '#ffe09a');
    p.line(15, 15, 18, 16, '#efac61');
    p.hline(10, 18, 10, '#513c45');

    p.line(8, 8, 14, 12, '#a0bddc');
    p.line(8, 12, 15, 8, '#eff7ff', 2);
    p.line(8, 16, 15, 12, '#d8eaff');
    p.line(10, 15, 5, 20, '#d3e7ff');
    p.line(13, 13, 20, 20, '#aec4e4');
    p.line(4, 20, 9, 19, '#859ac2');
    p.px(11, 10, '#ffffff');
  },
};
