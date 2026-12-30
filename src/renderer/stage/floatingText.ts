import { BitmapFont, BitmapText, Text } from 'pixi.js';

const font = 'FivefoldBattleNumbers';
const glyphs = '0123456789+- !.()♥☠HPGRAZEM擦弹苏生兵连击满身疮痍全灭流血瘟疫剧毒';
const body = { fontFamily: '"Microsoft YaHei", Consolas, sans-serif', fontWeight: 'bold' } as const;
let users = 0;

// 群攻会在同一帧生成多排伤害和减员。预先栅格化这组常用字形，数字变动时只重排字形。
export class FloatingText {
  private readonly pool: BitmapText[] = [];

  constructor() {
    if (users === 0) {
      BitmapFont.install({
        name: font, chars: glyphs, dynamicFill: true, skipKerning: true,
        style: { ...body, fontSize: 20, fill: 0xffffff, stroke: { color: 0x070912, width: 6 } },
      });
    }
    users++;
  }

  acquire(message: string, color: string) {
    for (const ch of message) {
      if (glyphs.includes(ch)) continue;
      // 法术全名、状态说明仍按整句排版，避免将少用文字长期加入战斗字库。
      const label = new Text({
        text: message,
        style: { ...body, fontSize: 10, fill: color, stroke: { color: 0x070912, width: 3 } },
        resolution: 2,
      });
      label.anchor.set(0.5);
      return label;
    }
    const label = this.pool.pop() ?? new BitmapText({ style: { fontFamily: font, fontSize: 10 } });
    label.anchor.set(0.5);
    label.alpha = 1;
    label.tint = color;
    label.text = message;
    return label;
  }

  release(label: Text | BitmapText) {
    if (label instanceof BitmapText && this.pool.length < 48) {
      label.removeFromParent();
      this.pool.push(label);
    } else label.destroy();
  }

  destroy() {
    for (const label of this.pool) label.destroy();
    this.pool.length = 0;
    if (--users === 0) BitmapFont.uninstall(font);
  }
}
