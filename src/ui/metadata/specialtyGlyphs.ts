import type { SpiritElement } from '@core/spells/forestSpirits';
import type { UnitAbilities } from '@core/types';

/** 与旧特技共用 16×16 画布，以整块平色拼出剪影。 */
function rect(x: number, y: number, width: number, height: number, fill: string) {
  return { x, y, width, height, fill };
}

type Glyph = ReturnType<typeof rect>[];

const steel = '#9fb0c9';
const ice = '#d5eeff';
const blue = '#669ce0';
const mint = '#9cf0d2';
const green = '#54bb87';
const gold = '#e8b84a';
const cream = '#fff3c4';
const amber = '#ff9d42';
const coral = '#f46868';
const purple = '#9870d4';
const lilac = '#dec6ff';
const ink = '#292038';

const specialtyGlyphs = {
  // 秩序
  autoRepair: [ // 开口扳手与修补十字
    rect(7, 2, 2, 4, steel), rect(11, 2, 2, 4, ice), rect(7, 5, 6, 3, steel),
    rect(5, 7, 4, 3, steel), rect(3, 9, 4, 3, steel), rect(1, 11, 4, 3, ice),
    rect(11, 9, 2, 6, mint), rect(9, 11, 6, 2, mint),
  ],
  closeDefenseShot: [ // 双管近防炮
    rect(2, 6, 7, 5, steel), rect(5, 3, 8, 2, ice), rect(7, 6, 7, 2, ice),
    rect(4, 11, 3, 2, steel), rect(2, 13, 7, 2, steel),
  ],
  radarReveal: [ // 雷达扫线
    rect(5, 2, 6, 2, mint), rect(3, 4, 2, 7, green), rect(11, 4, 2, 7, green),
    rect(5, 11, 6, 2, green), rect(6, 8, 3, 2, mint), rect(8, 6, 3, 2, mint),
    rect(10, 4, 3, 2, ice),
  ],
  closeDefenseMissile: [ // 导弹与尾焰
    rect(8, 2, 5, 3, ice), rect(6, 5, 6, 3, steel), rect(4, 8, 5, 2, steel),
    rect(2, 8, 2, 3, ice), rect(7, 10, 2, 3, ice), rect(2, 11, 3, 3, amber),
  ],
  fireControlLink: [ // 联动的两个准星
    rect(2, 8, 2, 6, ice), rect(0, 10, 6, 2, ice), rect(5, 8, 3, 2, mint),
    rect(8, 6, 3, 2, mint), rect(11, 1, 2, 6, ice), rect(9, 3, 6, 2, ice),
  ],
  pointDefense: [ // 护盾拦截飞弹
    rect(2, 3, 8, 6, blue), rect(3, 9, 6, 2, blue), rect(5, 11, 2, 2, blue),
    rect(4, 4, 2, 5, ice), rect(10, 5, 3, 2, amber), rect(12, 3, 3, 2, amber),
  ],

  // 混沌与共用特技
  emberTrail: [ // 两处余火
    rect(2, 9, 5, 4, coral), rect(4, 6, 2, 5, amber), rect(5, 10, 2, 2, cream),
    rect(9, 4, 5, 4, coral), rect(11, 2, 2, 4, amber),
  ],
  puppet: [ // 木偶与球形关节
    rect(6, 2, 4, 4, cream), rect(3, 7, 10, 2, gold), rect(6, 8, 4, 3, coral),
    rect(4, 11, 3, 3, gold), rect(9, 11, 3, 3, gold),
  ],
  puppeteer: [ // 横木与垂丝
    rect(7, 1, 2, 4, gold), rect(2, 4, 12, 2, gold), rect(3, 6, 1, 5, cream),
    rect(11, 6, 1, 5, cream), rect(2, 11, 3, 3, coral), rect(10, 11, 3, 3, coral),
  ],
  puppetConversion: [ // 改造人形的发条钥匙
    rect(2, 4, 6, 7, purple), rect(4, 6, 2, 3, ink), rect(8, 7, 6, 2, cream),
    rect(10, 9, 2, 3, gold), rect(13, 9, 2, 3, gold),
  ],
  preventReturnFire: [ // 折返箭与禁止斜杠
    rect(3, 5, 9, 2, ice), rect(4, 3, 2, 6, ice), rect(2, 5, 2, 2, ice),
    rect(10, 7, 2, 5, steel), rect(11, 2, 3, 3, coral), rect(8, 5, 3, 3, coral),
    rect(5, 8, 3, 3, coral), rect(2, 11, 3, 3, coral),
  ],
  arcaneShot: [ // 拖尾的紫色咒弹
    rect(8, 3, 4, 9, purple), rect(6, 5, 8, 5, purple), rect(9, 5, 3, 3, lilac),
    rect(2, 8, 4, 2, lilac), rect(1, 12, 4, 2, purple),
  ],

  // 力量
  taiko: [ // 太鼓与鼓槌
    rect(3, 6, 10, 7, coral), rect(2, 5, 12, 2, cream), rect(2, 12, 12, 2, gold),
    rect(5, 7, 2, 4, gold), rect(3, 1, 2, 3, cream), rect(10, 2, 4, 2, cream),
  ],
  woundingStrike: [ // 裂开的红心
    rect(2, 3, 4, 2, coral), rect(9, 3, 4, 2, coral), rect(1, 5, 13, 4, coral),
    rect(3, 9, 9, 2, coral), rect(5, 11, 5, 2, coral), rect(7, 13, 2, 1, coral),
    rect(8, 4, 2, 3, ink), rect(6, 7, 2, 2, ink), rect(7, 9, 2, 2, ink),
  ],
  chainHook: [ // 钩首与链节
    rect(7, 1, 3, 3, steel), rect(9, 3, 3, 3, ice), rect(10, 6, 2, 5, steel),
    rect(8, 11, 4, 2, steel), rect(4, 12, 5, 2, ice), rect(3, 8, 2, 5, ice),
  ],
  oniThrow: [ // 手掌托石
    rect(7, 2, 5, 5, steel), rect(6, 4, 7, 2, steel), rect(2, 7, 2, 5, amber),
    rect(4, 10, 6, 3, amber), rect(10, 8, 3, 3, cream), rect(4, 13, 3, 2, amber),
  ],

  // 死亡
  boundaryReach: [ // 长杆魂灯
    rect(3, 2, 2, 12, steel), rect(5, 2, 7, 2, steel), rect(10, 4, 2, 2, ice),
    rect(8, 6, 6, 2, mint), rect(9, 8, 4, 4, mint), rect(9, 12, 4, 2, steel),
  ],
  debuffWard: [ // 尸面上的封条
    rect(3, 3, 10, 7, green), rect(5, 10, 6, 3, green), rect(5, 6, 2, 2, ink),
    rect(9, 6, 2, 2, ink), rect(7, 2, 6, 2, cream), rect(4, 4, 6, 2, cream),
  ],
  finalJudgment: [ // 朱砂判印
    rect(6, 2, 4, 4, cream), rect(7, 6, 2, 2, gold), rect(3, 8, 10, 3, coral),
    rect(2, 11, 12, 2, coral), rect(4, 13, 8, 1, cream),
  ],
  summonWard: [ // 法衣与交领
    rect(5, 2, 6, 6, purple), rect(3, 5, 10, 3, purple), rect(5, 8, 6, 5, purple),
    rect(6, 3, 2, 2, lilac), rect(8, 5, 2, 2, lilac), rect(5, 8, 6, 2, mint),
  ],
  counterSuppression: [ // 挑开封锁的剑
    rect(2, 6, 4, 2, purple), rect(10, 9, 4, 2, purple), rect(10, 2, 3, 3, ice),
    rect(8, 5, 3, 3, ice), rect(6, 8, 3, 3, ice), rect(4, 9, 3, 2, gold),
    rect(3, 12, 3, 2, gold),
  ],
  mountHpPerRider: [ // 冥驹侧影
    rect(6, 2, 2, 3, lilac), rect(10, 2, 2, 3, purple), rect(5, 4, 7, 4, lilac),
    rect(3, 7, 5, 3, lilac), rect(8, 7, 4, 6, purple), rect(6, 12, 7, 2, purple),
    rect(6, 5, 2, 2, mint),
  ],

  // 生命
  immovable: [ // 山岳与基座
    rect(6, 3, 3, 2, ice), rect(5, 5, 5, 3, steel), rect(3, 8, 9, 3, steel),
    rect(9, 6, 3, 3, steel), rect(2, 11, 12, 2, steel), rect(3, 14, 10, 1, gold),
  ],
  omamoriIntercept: [ // 御守前的拔刀
    rect(3, 3, 6, 8, coral), rect(4, 4, 4, 2, cream), rect(11, 2, 2, 4, ice),
    rect(9, 6, 3, 2, ice), rect(7, 8, 3, 2, ice), rect(5, 10, 4, 2, cream),
    rect(4, 12, 2, 2, cream),
  ],
  exorcismBonusMagic: [ // 挂符的炮身
    rect(3, 7, 6, 4, coral), rect(6, 5, 5, 4, coral), rect(9, 3, 4, 4, gold),
    rect(11, 2, 3, 2, cream), rect(7, 8, 3, 5, cream), rect(2, 12, 4, 2, gold),
  ],

  // 自然
  unlimitedRangedRetaliation: [ // 连续折返的火矢
    rect(4, 3, 8, 2, amber), rect(11, 5, 2, 6, amber), rect(5, 10, 7, 2, gold),
    rect(4, 8, 2, 6, cream), rect(2, 10, 2, 2, cream),
  ],
  galeLaceration: [ // 并列风爪与血滴
    rect(6, 2, 2, 4, ice), rect(4, 6, 2, 4, ice), rect(2, 10, 2, 2, ice),
    rect(11, 2, 2, 3, ice), rect(9, 5, 2, 4, ice), rect(7, 9, 2, 2, ice),
    rect(11, 10, 2, 3, coral), rect(10, 12, 4, 2, coral),
  ],
  windStrikeNoRetal: [ // 掠风的羽翅
    rect(9, 2, 5, 3, mint), rect(6, 5, 6, 3, mint), rect(4, 8, 5, 2, green),
    rect(2, 10, 4, 2, green), rect(1, 5, 3, 2, ice), rect(8, 12, 6, 2, ice),
  ],
  kudzuBind: [ // 绕足的藤条
    rect(7, 2, 3, 10, gold), rect(7, 11, 6, 3, gold), rect(3, 4, 6, 2, green),
    rect(3, 6, 2, 3, green), rect(5, 8, 6, 2, mint), rect(10, 6, 3, 2, mint),
  ],
  forestRegen: [ // 再生的双叶芽
    rect(2, 5, 4, 3, green), rect(4, 7, 4, 3, green), rect(9, 3, 5, 3, mint),
    rect(8, 6, 4, 3, mint), rect(7, 8, 2, 6, gold),
  ],
  deepRootGuard: [ // 树干与伸展的根
    rect(4, 2, 9, 3, green), rect(6, 5, 4, 6, gold), rect(4, 10, 8, 2, gold),
    rect(2, 12, 4, 2, gold), rect(10, 12, 4, 2, gold), rect(7, 11, 2, 4, gold),
  ],
  elementalResonance: [ // 四枚元素色印
    rect(6, 1, 4, 4, green), rect(1, 6, 4, 4, blue), rect(11, 6, 4, 4, coral),
    rect(6, 11, 4, 4, gold),
  ],
  spiritLinkGuard: [ // 相扣的两枚灵环
    rect(2, 3, 8, 2, mint), rect(2, 5, 2, 5, mint), rect(4, 8, 5, 2, mint),
    rect(7, 6, 6, 2, gold), rect(12, 7, 2, 6, gold), rect(6, 12, 6, 2, gold),
    rect(6, 10, 2, 2, gold),
  ],

  // 灵脉状态
  resonance_air: [ // 风旋
    rect(9, 2, 4, 2, ice), rect(11, 4, 2, 4, mint), rect(3, 7, 9, 2, mint),
    rect(1, 11, 8, 2, ice),
  ],
  resonance_fire: [ // 火苗
    rect(8, 2, 3, 5, amber), rect(4, 6, 7, 4, coral), rect(3, 9, 10, 3, coral),
    rect(5, 12, 6, 2, coral), rect(7, 8, 3, 4, cream),
  ],
  resonance_water: [ // 水滴
    rect(7, 2, 2, 3, ice), rect(5, 5, 5, 3, blue), rect(3, 8, 9, 4, blue),
    rect(5, 12, 5, 2, blue), rect(5, 8, 2, 2, ice),
  ],
  resonance_earth: [ // 岩晶
    rect(7, 2, 3, 2, cream), rect(5, 4, 7, 3, gold), rect(3, 7, 10, 4, gold),
    rect(5, 11, 7, 2, amber), rect(7, 13, 3, 2, amber),
  ],
} satisfies Partial<Record<keyof UnitAbilities, Glyph>> & Record<`resonance_${SpiritElement}`, Glyph>;

export function getSpecialtyGlyph(name: string): Glyph | undefined {
  if (Object.hasOwn(specialtyGlyphs, name)) {
    return specialtyGlyphs[name as keyof typeof specialtyGlyphs];
  }
}
