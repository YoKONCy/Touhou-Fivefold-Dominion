/** 秩序系法术图标。以星盘、镜片、机芯和冰晶区分法术。 */

import type { SpellIconDrawFn, SpellIconPainter } from './spellIconCore';

/** 铜绕组之间的电弧依次接通，机芯和外框保持固定。 */
export function drawEmpMineIcon(p: SpellIconPainter, frame = 0) {
  p.glow(12, 10, 9, '#65c9ed', 0.32);
  p.stamp(3, 6, [
    '...Si........iS...',
    '...GG........GG...',
    '...sG...CC...Gs...',
    '....G..cIIc..G....',
    '....SsBCttCBsS....',
    '...sSiicCCciiSs...',
    '..sSBbbGGGGbbBSs..',
    '.sSiSSGyyyyGSSiSs.',
    '.SssBBsGGGGsBBssS.',
    '..bBBSSsssssSBBb..',
    '...bsBBBccBBBsb...',
    '..sSSbbssssbbSSs..',
    '..SS..........SS..',
  ]);
  const peak = frame % 3;
  const x = frame < 3 ? 7 : 16;
  const bend = frame < 3 ? 1 : -1;
  p.line(x, 7, x + bend * 2, 5 - peak, '#71c5f1');
  p.line(x + bend * 2, 5 - peak, 11 + bend, 7, '#dbffff');
  p.line(11 + bend, 7, 12, 9, '#71c5f1');
  p.px(12, 11, peak === 2 ? '#fff8c6' : '#a3f6f1');
}

export const ORDER_SPELL_ICON_DRAWERS: Record<string, SpellIconDrawFn> = {
  field_repair: p => {
    p.glow(12, 12, 9, '#66c6d9', 0.45);
    p.stamp(5, 5, [
      '...gg......CC.',
      '..gYYg.....IC.',
      '..gYYg..cC.Ic.',
      '...gg...cCCCC.',
      '..gYYg....CC..',
      '.gYGGYg..CC...',
      'gYg..gYgCC....',
      'gYg..gYCC.....',
      '.gYGGYCC......',
      '..gYYCC..gg...',
      '...gCC..gYYg..',
      '...CC...gYYg..',
      '..cIC....gg...',
    ]);
  },
  emp_mine: drawEmpMineIcon,
  deflector_wall: p => {
    p.glow(12, 12, 9, '#66c6d9', 0.45);
    p.stamp(5, 5, [
      '...GG.........',
      '..gYYg....gg..',
      '..GCCc...gYYg.',
      '..CIIIC..CICg.',
      '..CICIICCICCC.',
      '..CICIICIICIC.',
      '..CICIICICCIC.',
      '..CICIICIICIC.',
      '..CUCIICICCIC.',
      '..GggUUCIICIC.',
      '..gYg..UICCIC.',
      '...G....UCCUg.',
      '.........gYYg.',
      '..........gg..',
    ]);
  },
  heavy_industry_link: p => {
    p.glow(12, 12, 9, '#66c6d9', 0.45);
    p.stamp(5, 5, [
      '.....gGGg.....',
      '....gYIIYg....',
      '.....gCCg.....',
      '......CC......',
      '..CCCCCCCCCC..',
      '..CC..CC..CC..',
      '.gGGg.CC.gGGg.',
      'gYIIYgCCgYIIYg',
      '.gCCg.CC.gCCg.',
      '......CC......',
      '.....gGGg.....',
      '....gYIIYg....',
      '.....gGGg.....',
    ]);
  },
  module_overclock: p => {
    p.glow(12, 12, 9, '#66c6d9', 0.45);
    p.stamp(5, 5, [
      '....gGGGGg....',
      '...gYIIIIYg...',
      '...gCCGGCCg...',
      '...gCCYGCCg...',
      '...gCGYgCCg...',
      '...gGYggCCg...',
      '...gYIIIYgg...',
      '...gGGgYgCg...',
      '...gCCgYCCg...',
      '...gCggCCCg...',
      '...gCCCCCCg...',
      '...gYIIIIYg...',
      '....gGGGGg....',
    ]);
  },
  orbital_laser: p => {
    p.glow(12, 12, 9, '#66c6d9', 0.45);
    p.stamp(5, 5, [
      'gGGg.......gG.',
      'gYYGGg...gGYYg',
      '.gYYGg..gGYYg.',
      '...gCCggCCgg..',
      '....cCIICc....',
      '.....gCCg.....',
      '.....gIIg.....',
      '......II......',
      '......II......',
      '...c..II..c...',
      '....c.II.c....',
      '...cCCiiCCc...',
      '..CCcCiiCcCC..',
      '.....CCCC.....',
    ]);
  },
  // 黄铜回溯表嵌在坐标钉上，刻痕沿表盘逆时针回绕。
  order_yesterday_anchor: (p) => {
    p.glow(12, 11, 9, '#9e83c7', 0.52);
    p.line(3, 16, 6, 19, '#87bfd1');
    p.line(6, 19, 11, 19, '#87bfd1');
    p.stamp(6, 3, [
      '....gGGg....',
      '...gY..YG...',
      '....gGGg....',
      '..GcCCiCyG..',
      '.GcCbbBiciG.',
      'GcC.BC...cGg',
      'Gic.BC...BGg',
      'Gic.cCCi.BGg',
      '.Gc..c...cg.',
      '..GGcccGGg..',
      '...uVuuVu...',
      '....uVuV....',
      '.....uV.....',
      '.....V......',
    ]);
  },
  // 银蓝台面下露出层岩，顶端箭头指示地势抬升。
  order_raise_platform: p => {
    p.glow(11, 13, 8, '#50658d', 0.45);
    p.stamp(3, 3, [
      '........I........',
      '.......CIC.......',
      '......CCICC......',
      '........C........',
      '........C........',
      '.....ccccccc.....',
      '...ccIICCCCCcc...',
      '.ccICCCCCCCCCCcc.',
      'cIICCCCCCCCCCCCCc',
      'BCCcccccccccCCBBb',
      'bBBCCCcccCCBBBbbb',
      '.bbBBCCCCBBBbbbb.',
      '..bbBBBBBBbbbbb..',
      '...bbbBBbbbbb....',
      '.....bbbbbb......',
    ]);
  },
  // 两块错开的镜片在中央折出一束粉紫光。
  order_rift_mirror: (p) => {
    p.glow(11, 12, 9, '#8759b0', 0.53);
    p.line(3, 12, 11, 11, '#92caff');
    p.line(12, 11, 20, 7, '#ee9ec9');
    p.stamp(4, 3, [
      '.........uUUu...',
      '........uUIcUV..',
      '.......uICcBuV..',
      '......uICcBBV...',
      '.....uCcBBVu....',
      '....uCCBBuV.....',
      '...UuBBuV.......',
      '....VV...UU.....',
      '......uUUCcU....',
      '....uUICccBV....',
      '...uICccBBV.....',
      '..uCcBBBuV......',
      '...uBBuV........',
      '....VV..........',
    ]);
  },
  // 侧身的人影沿着步伐逐级变淡。
  order_blur: (p) => {
    p.glow(12, 11, 9, '#65aada', 0.42);
    p.stamp(3, 4, [
      '...b...B...iii.....',
      '..bb..BB..iCcSi....',
      '..b...b...SiBS.....',
      '.bb..BB..BcCI......',
      'bbb.BBB.BcCcIc.....',
      '.b...B..cCi.Bc.....',
      '.bb..BB.cCi..c.....',
      '..b...B..icB.......',
      '...b...B..cB.......',
      '..bb..BB.Bcc.......',
      '.b...B..Bc..c......',
      'b...B..Bc....C.....',
    ]);
  },

  // 2. 解符「星律解咒」Dispel：被清澈星光劈成两半的紫色咒印环
  order_dispel: (p) => {
    p.glow(11.5, 11.5, 9, '#9ce8ff', 0.5);
    p.ring(11.5, 11.5, 6.5, '#9c78f0', 1.3);
    p.line(5, 18, 18, 5, '#ffffff', 2);
    p.line(6, 17, 17, 6, '#70e0ff', 1);
    p.sparkle(7, 7, '#ffffff', 1);
    p.sparkle(16, 16, '#9ceeff', 1);
    p.stamp(5, 4, [
      '...uuVV.......',
      '..UV..........',
      '.UV........I..',
      '.u........Ic..',
      '........Cci...',
      '......Ccc.....',
      '....Ccc.......',
      '...Cc.........',
      '..Cc......u...',
      '.Cc.....uUV...',
      '.......uVV....',
    ]);
  },

  // 3. 境符「隙间斥退」Displacement：紫红隙间裂口向外轰出三层弧形斥力冲击波
  order_displacement: (p) => {
    p.glow(11, 11.5, 9, '#8c6bff', 0.5);
    // 左侧隙间裂口
    p.ellipse(6.5, 11.5, 2.5, 6.8, '#2b1042');
    p.line(5, 5, 7, 18, '#ff4d79', 1);
    // 向右扩散三层斥力波
    p.line(11, 7, 13, 11.5, '#9ce0ff', 1);
    p.line(13, 11.5, 11, 16, '#9ce0ff', 1);
    p.line(15, 6, 18, 11.5, '#ffffff', 2);
    p.line(18, 11.5, 15, 17, '#ffffff', 2);
    p.stamp(3, 6, [
      '..p....c...c.....',
      '.RV....Bc..Bc....',
      'pVk.....Bc..Bc...',
      'RVk..I...c...c...',
      'Rvk..CI..cI..cI..',
      'RVk..I...c...c...',
      '.RV.....Bc..Bc...',
      '..R....Bc..Bc....',
    ]);
  },

  // 四指握拢，拇指压在前面，拳背套着银蓝护甲。
  order_magic_fist: (p) => {
    p.glow(12, 12, 10, '#5299ee', 0.62);
    p.line(3, 19, 7, 16, '#66bcec');
    p.stamp(3, 4, [
      '.........sBBs.....',
      '......sBccBcBBs...',
      '....sBciCBiBcBs..',
      '..sBcCIiCcicBBs..',
      '.sBciCBicBcBcBs..',
      '..BcBBcBBcBBBSs..',
      '...sBcisiIIicBs..',
      '..sBcciciiccBs...',
      '.sBciCcBBccBs....',
      '.BccCBbBBBBs.....',
      '.sBBb.sBBBb......',
      '......bBBb.......',
    ]);
  },

  // 5. 瞳符「天眼狙定」Precision：星蓝准星十字瞄准环 + 锐利中心瞳核
  order_precision: (p) => {
    p.glow(11.5, 11.5, 8, '#6be6ff', 0.5);
    p.ring(11.5, 11.5, 7, '#70c4ff', 1.2);
    p.hline(3, 11.5, 6, '#ffffff');
    p.hline(15, 11.5, 6, '#ffffff');
    p.vline(11.5, 3, 6, '#ffffff');
    p.vline(11.5, 15, 6, '#ffffff');
    p.circle(11.5, 11.5, 2.5, '#ffe066');
    p.px(11.5, 11.5, '#ff4d6d');
    p.stamp(7, 8, [
      '.....c....',
      '...cCic...',
      '.ccGYYGcc.',
      '.bcykkGcB.',
      '..BckGyc..',
      '...cGyc...',
      '.....c....',
    ]);
  },

  // 6. 察符「千里月瞳」Visions（大地图）：月光大瞳孔 + 外围星轨探测弧
  order_visions: (p) => {
    p.glow(11.5, 10.5, 9, '#9ce0ff', 0.5);
    p.ellipse(11.5, 10.5, 8, 4.5, '#e8f5ff');
    p.circle(11.5, 10.5, 3.6, '#4d82e0');
    p.circle(11.5, 10.5, 1.8, '#ffe680');
    p.px(10.5, 9.5, '#ffffff');
    p.sparkle(6, 5, '#b8ecff', 1);
    p.stamp(6, 8, [
      '....SSSS....',
      '..iIicciiS..',
      '.iIIBbbciIS.',
      'iIIcBkBcciIS',
      '.iIccBbcciS.',
      '..SiccCCiS..',
      '....SSSS....',
    ]);
  },

  // 7. 怯符「畏惧之瞳」Cowardice：惊恐颤抖的蓝紫小眼 + 向下冷汗滴
  order_cowardice: (p) => {
    p.glow(11.5, 11.5, 8, '#7a75d9', 0.45);
    p.ellipse(11.5, 11, 7, 5, '#c9d8f5');
    p.circle(11.5, 11, 2.2, '#2a2254');
    p.px(11, 10, '#ffffff');
    // 顶部颤抖纹
    p.line(5, 5, 8, 7, '#a8b8ff', 1);
    p.line(18, 5, 15, 7, '#a8b8ff', 1);
    // 蓝色冷汗滴
    p.poly(
      [
        [17, 13],
        [19, 17],
        [15, 17],
      ],
      '#66c8ff',
    );
    p.stamp(6, 8, [
      '..VVVV......',
      '.vuuuuVV....',
      'uUUiCciSu...',
      'UIiBkBCiu...',
      '.uIccBiuu...',
      '..Vuuiu..c..',
      '....V...Cc..',
      '........Bc..',
    ]);
  },

  // 同一张侧脸从镜面探出，左边是本体，右边是透蓝倒影。
  order_create_illusion: (p) => {
    p.glow(12, 12, 9, '#7daacb', 0.52);
    p.stamp(3, 4, [
      '.......ggg........',
      '......gyyyg.......',
      '......GycByg......',
      '...iIIycCByG.cc...',
      '..iCiSyCBBGGcBc...',
      '..IBCSGcBByGBcB...',
      '..IIi.GcBByGBBc...',
      '...i..GcBByG.B....',
      '..iIicGcBByGcBc...',
      '.iCiicGcBByGccBc..',
      '.......gyyg.......',
      '........GG........',
      '.......gGGg.......',
    ]);
  },

  // 9. 空符「御空浮游」Flight：乘风舒展的澄蓝透明双光翼 + 上升浮游气流
  order_flight: (p) => {
    p.glow(11.5, 11, 9, '#8ce8ff', 0.55);
    p.poly(
      [
        [11, 11],
        [3, 5],
        [4, 11],
        [8, 13],
      ],
      '#b8f2ff',
    );
    p.poly(
      [
        [12, 11],
        [20, 5],
        [19, 11],
        [15, 13],
      ],
      '#b8f2ff',
    );
    p.line(4, 7, 10, 11, '#ffffff', 1);
    p.line(19, 7, 13, 11, '#ffffff', 1);
    // 底部上升气旋
    p.hline(8, 16, 8, '#66c4ff');
    p.hline(10, 19, 4, '#ffffff');
    p.stamp(3, 5, [
      'I................I',
      'IC..............CI',
      '.CIi..........iIC.',
      '.iCCi..c..c..iCCi.',
      '..iCcC..cc..CcCi..',
      '...cBCc.ic.cCBc...',
      '....iBBcCCcBBi....',
      '......BBccBB......',
    ]);
  },

  // 霜晶的六条主枝围着一枚空心冰核。
  order_absolute_zero: p => {
    p.glow(12, 12, 8, '#609fdb', 0.5);
    p.stamp(4, 3, [
      '........I........',
      '......C.I.C......',
      '.......CIC.......',
      '..C.....I.....C..',
      '..IC..C.I.C..CI..',
      '...IC..CIC..CI...',
      '.CccIC..C..CIccC.',
      '.....ICCiCCI.....',
      '......Ci.BC......',
      '.....iCCcCCi.....',
      '.CcciC..c..CiccC.',
      '...ic..cic..ci...',
      '..ic..c.i.c..ci..',
      '..c.....i.....c..',
      '.......cic.......',
      '......c.i.c......',
      '........c........',
    ]);
  },
  // 锥形冰瀑由三束错落的冰棱组成，最大的冰棱留出完整的明暗面。
  order_ice_bolt: (p) => {
    p.glow(12, 12, 9, '#638fce', 0.56);
    p.stamp(3, 3, [
      '.....C....C.......',
      '....CiB..Cic......',
      '...CIcB..iicB..C..',
      '...CIcB..CBcB.CiB.',
      '.C.CIcB..cBcB.CcB.',
      'Ci.CIicB.BBcB.CcB.',
      'ic.CCicB..BcB.cB..',
      'cB..CicB..BB..cB..',
      'cB..CicB..B...B...',
      '.B..CiB...........',
      '....CiB..c........',
      '.....cB...........',
      '.....c...C........',
      '.....B............',
    ]);
  },

  // 蓝色灵液从破瓶的裂口漏出，瓶肩留一片玻璃反光。
  order_power_drain: (p) => {
    p.glow(12, 12, 9, '#638fce', 0.56);
    p.stamp(5, 3, [
      '.....WEEW.....',
      '.....gggg.....',
      '....giIIig....',
      '.....i.cB.....',
      '....iI..cB....',
      '...iI....cB...',
      '..iI.....BcB..',
      '.iI...B...BcB.',
      '.Ic..Bc..ccBB.',
      '.iccCcBcCccBB.',
      '.icccBCkkBccB.',
      '..iccBcB.BcB..',
      '...BBBB...B...',
      '..........c...',
      '.........cC...',
      '..........B...',
    ]);
  },

  // 12. 时符「时计缓流」Slow：红魔银金怀表 + 凝滞垂落的蓝光指针
  order_slow: (p) => {
    p.glow(11.5, 12, 9, '#66a8ff', 0.48);
    p.rect(10, 3, 4, 2, '#f0cc6e');
    p.circle(11.5, 12.5, 7, '#d9b566');
    p.circle(11.5, 12.5, 5.5, '#1a274d');
    p.ring(11.5, 12.5, 5.5, '#9ce0ff', 0.8);
    // 表针指向 8:15 缓流态
    p.line(11.5, 12.5, 11.5, 8.5, '#ffffff', 1);
    p.line(11.5, 12.5, 15, 14, '#70c4ff', 1);
    p.px(11.5, 12.5, '#ffe066');
    p.stamp(6, 3, [
      '....GGg.....',
      '...G..yG....',
      '....ggg.....',
      '..GyYYYyG...',
      '.GyCbcbcyG..',
      'GyC.B...cyG.',
      'GyC.B...cGG.',
      'GyC.BBBcyGG.',
      '.GyC...Byg..',
      '..GGyyyGg...',
      '...gGGGg....',
    ]);
  },

  // 13. 盗符「窃法魔手」Steal Enchantment：探入星环抓取金色魔力星的剪影手掌
  order_steal_enchantment: (p) => {
    p.glow(13, 9, 8, '#ffe066', 0.5);
    // 抓取中的金色星芒
    p.sparkle(14, 7, '#ffe066', 2);
    // 蓝紫魔手
    p.rect(6, 12, 7, 6, '#7c9eff');
    p.vline(6, 8, 5, '#b8d4ff');
    p.vline(8, 7, 6, '#b8d4ff');
    p.vline(10, 7, 6, '#b8d4ff');
    p.vline(12, 9, 4, '#b8d4ff');
    p.hline(13, 14, 4, '#b8d4ff');
    p.stamp(4, 6, [
      '...........GG...',
      '......cc..GYYg..',
      '....cIc...gYG...',
      '...ic.c...cG....',
      '.c.c..c..cC.....',
      'cC.c..c.cC......',
      'cC.ccIcCC.......',
      '.ccciCcc........',
      '..BccccB........',
      '...BbBB.........',
    ]);
  },

  // 封印门框内的虚隙将三枚召唤碎片逐一吸入。
  order_banish: (p) => {
    p.glow(13, 12, 9, '#8951bc', 0.6);
    p.line(4, 16, 9, 13, '#6a98d8');
    p.stamp(3, 4, [
      '.........VuuV.....',
      '........VuUuvV....',
      '.......VukkkvV....',
      '..C....ukkkkVu....',
      '.Cic...ukkkkvV....',
      '..c....UkkkuV.....',
      '....i..ukkvV......',
      '...ic..ukuv.......',
      '.....c.VuV........',
      '.......VV.........',
      '..C....V..........',
    ]);
  },

  // 15. 忘符「忘却弹幕」Forgetfulness：被交叉紫红封条打叉封印的弓箭弹幕
  order_forgetfulness: (p) => {
    p.glow(11.5, 11.5, 8, '#c770ff', 0.45);
    // 弹幕箭矢
    p.line(5, 12, 18, 12, '#94c0ed', 2);
    p.poly(
      [
        [19, 12],
        [15, 9],
        [15, 15],
      ],
      '#dff0ff',
    );
    // 交叉忘却红紫封叉
    p.line(5, 5, 18, 18, '#ff4d79', 2);
    p.line(18, 5, 5, 18, '#c95cff', 2);
    p.stamp(5, 6, [
      '...gGyyy....',
      '..gy...Gy...',
      '.gy.....Gy..',
      '.G..RR...G..',
      '.g..pRR..G..',
      '.g..RpRR.g..',
      '..g..RpR.g..',
      '..g..RpR....',
      '...G..RR....',
    ]);
  },

  // 16. 大幻「万象蜃楼」Mass Blur（全军）：云雾托起的悬浮水晶楼阁剪影
  order_mass_blur: (p) => {
    p.massAura('#70d4ff', '#ffffff');
    // 悬浮楼阁
    p.poly(
      [
        [11.5, 4],
        [17, 9],
        [6, 9],
      ],
      '#b8f0ff',
    );
    p.rect(8, 9, 7, 6, '#70b8ff');
    p.rect(10, 11, 3, 4, '#ffffff');
    // 底部蜃气云带
    p.hline(4, 16, 16, '#dff6ff');
    p.hline(6, 18, 12, '#70c4ff');
    p.stamp(5, 6, [
      '.......Y......',
      '......cIc.....',
      '.....BcCcB....',
      '....cCCCicc...',
      '..cCIcBBcICc..',
      '..BbBccBBbBb..',
      '..BCCCiiCCcB..',
      '.cCicBBBBccCc.',
      '.BccBcCCcBccB.',
      '..bB..BB..Bb..',
    ]);
  },

  // 17. 归零「万法归零」Mass Dispel（全场）：纯白极光扩环 + 空心“〇”星律印
  order_mass_dispel: (p) => {
    p.massAura('#ffffff', '#9ce8ff');
    p.ring(11.5, 11.5, 7.6, '#ffffff', 1.6);
    p.ring(11.5, 11.5, 4.4, '#70d4ff', 1.1);
    p.sparkle(11.5, 11.5, '#ffffff', 2);
    p.stamp(6, 6, [
      '....ccCCc....',
      '..cCIiiCccc..',
      '.cCi.....BcC.',
      'cCC..uu...ccC',
      'Cc..ukVu...Bc',
      'ic...Vu....cB',
      '.C...V....cB.',
      '..cc....cCB..',
      '...cccCcCB...',
      '....BBccB....',
    ]);
  },

  // 18. 星瞳「百步星瞳」Mass Precision（全军）：三箭齐发穿星轨瞄准光瞳
  order_mass_precision: (p) => {
    p.massAura('#70d4ff', '#ffe680');
    p.ring(11.5, 11.5, 6.8, '#8ce0ff', 1.1);
    p.line(4, 15, 18, 6, '#ffffff', 1);
    p.line(5, 18, 19, 9, '#ffe066', 1);
    p.line(3, 12, 16, 4, '#9ce8ff', 1);
    p.sparkle(17, 7, '#ffe680', 1);
    p.stamp(6, 8, [
      '...........I....',
      '.......ICcCI....',
      '....CcccyGI.....',
      '..IccGYGkGy.....',
      'ccc..GykGG......',
      '....cCGyG.......',
      '..cCC...........',
    ]);
  },

  // 一只靴子穿过系着红结的隙间，左脚还留在阴影里。
  order_teleport: (p) => {
    p.glow(11, 12, 9, '#a451b2', 0.52);
    p.stamp(3, 5, [
      '..Rpp.......pRR..',
      '.RPRRr.....RppRr.',
      '..rRRRp...pRRrr..',
      '...vvVuuuVVvv....',
      '..VuUkkkkkkkVUu..',
      '.VUk..cc....kVuV.',
      '.uk..cICi....kUV.',
      '..v..cICi...kUV..',
      '...V.BcBc.kUV....',
      '....vBcccBv......',
      '.....BcIcccii....',
      '.....bBBBBBBb....',
    ]);
  },

  // 20. 归境「隙间归城」Town Gate（大地图）：星门内映出的古雅城郭屋檐
  order_town_gate: (p) => {
    p.glow(11.5, 11, 9, '#70b8ff', 0.55);
    p.ring(11.5, 11, 7.6, '#9ce0ff', 1.3);
    p.poly(
      [
        [11.5, 6],
        [16, 10],
        [7, 10],
      ],
      '#ffe073',
    );
    p.rect(8, 10, 7, 6, '#dceeff');
    p.rect(10, 12, 3, 4, '#26468c');
    p.stamp(6, 6, [
      '.....p......',
      '...RppRr....',
      '..RppppRr...',
      'ggggggggggg.',
      '..IiS.iIS...',
      '..IBBcBBi...',
      '.ggGyyyGgg..',
      '..IIcBcII...',
      '..ScBBBcS...',
    ]);
  },

  // 21. 狂符「月狂赤瞳」Berserk（4级）：燃烧狂气的充血猩红兔子月瞳 + 裂纹光弧
  order_berserk: (p) => {
    p.glow(11.5, 11.5, 10, '#ff2e55', 0.65);
    p.ellipse(11.5, 11.5, 8.2, 5.2, '#ffcbd6');
    p.circle(11.5, 11.5, 4, '#e62244');
    p.circle(11.5, 11.5, 2, '#1a0814');
    p.px(10.5, 10, '#ffffff');
    // 四散狂气锯齿电纹
    p.line(3, 5, 7, 8, '#ff4d6d', 1);
    p.line(20, 5, 16, 8, '#ff4d6d', 1);
    p.line(3, 18, 7, 15, '#ff4d6d', 1);
    p.line(20, 18, 16, 15, '#ff4d6d', 1);
    p.stamp(5, 7, [
      '..R........R..',
      '.rppP....PppR.',
      'rRppRRRRRRppRr',
      '.PIIRpRrRPPII.',
      '.PpIRkRkrIIPp.',
      '..pPRRRrRIpp..',
      '...rRpPRRr....',
    ]);
  },

  // 22. 闇符「宵暗蔽目」Blind（4级）：深沉漆黑宵暗球吞噬一轮弯月
  order_blind: (p) => {
    p.glow(11.5, 11.5, 9, '#4c3899', 0.55);
    // 背后月轮
    p.circle(13.5, 10.5, 6.2, '#ffe899');
    // 前景深沉暗球遮蔽
    p.circle(10.5, 12, 6.6, '#140c26');
    p.ring(10.5, 12, 6.6, '#8266d9', 1);
    // 斜遮暗带
    p.line(4, 17, 19, 6, '#302059', 2);
    p.stamp(7, 7, [
      '....guuuu...',
      '..YGuVkkvV..',
      '.YGGVkkkvVu.',
      'YGgVkkkkkvV.',
      '.GgVkkkkvu..',
      '..GgVkkvu...',
      '...GGVuu....',
    ]);
  },

  // 新月夹住已经冻结的沙漏，蓝砂悬在细腰处。
  order_mass_slow: (p) => {
    p.massAura('#7285d3', '#c7edff');
    p.px(3, 8, '#92a8ff');
    p.sparkle(19, 14, '#c3ecff');
    p.stamp(5, 3, [
      'gGYYYYyyyGGgg..',
      '.ggGGGGGGGgg...',
      '.cIIIiciiicB...',
      '..cIcccBccB....',
      '...cICcccB.....',
      '....iICcB......',
      '.....iCB..C....',
      '.....cCB.CC....',
      '....cIcBcC.....',
      '...cIB.cBc.....',
      '..cIB..BcBB....',
      '.cIccCCcccBB...',
      '.cICccCCcccB...',
      'gGYYYYyyyGGgg..',
      '.gGGGGGGGGgg...',
    ]);
  },

  // 雕花满月镜中映出两道互相错开的侧影。
  order_phantom_image: (p) => {
    p.glow(11, 10, 9, '#859fd6', 0.55);
    p.stamp(5, 3, [
      '....gGyGg....',
      '..gGYYYYyGg..',
      '.gYyciCCiyGg.',
      'GyccCCicccGyG',
      'GyCiiiBBcccyG',
      'GyCIiicccBcyG',
      'GyCCiicCBcByG',
      'GyC.CcBCB.BGG',
      'Gyc.iCicBBBGg',
      '.GycciCCcBGg.',
      '..GyyyGGGGg..',
      '....gGg......',
      '...gGYGg.....',
    ]);
  },

  // 25. 梦符「迷梦傀儡」Hypnotize（5级）：提线傀儡木十字架 + 垂落粉紫催眠魔丝与螺旋心轮
  order_hypnotize: (p) => {
    p.glow(11.5, 12, 10, '#d970ff', 0.62);
    // 傀儡操控木十字
    p.line(5, 6, 18, 6, '#e8c474', 2);
    p.line(9, 4, 14, 9, '#c48d46', 1);
    // 垂落魔丝
    p.vline(7, 7, 8, '#e8a8ff');
    p.vline(11.5, 7, 6, '#ffffff');
    p.vline(16, 7, 8, '#e8a8ff');
    // 下方被操控的螺旋迷梦环
    p.ring(11.5, 15.5, 4.2, '#e678ff', 1.2);
    p.circle(11.5, 15.5, 1.8, '#ff4d94');
    p.stamp(7, 6, [
      'ggggyeee..',
      '....e..y..',
      '...u...p..',
      '...u..pp..',
      '..uPppp...',
      '..pUkkp...',
      '..pkuUp...',
      '..ppUup...',
      '...rpp....',
    ]);
  },

  // 26. 痛镜「因果水镜」Pain Mirror（5级）：裂纹反刺的湛蓝水银棱镜 + 双向对冲激光
  order_pain_mirror: (p) => {
    p.glow(11.5, 11.5, 10, '#70e8ff', 0.62);
    // 菱形水银厚镜
    p.diamond(11.5, 11.5, 6.5, 8.2, '#b8f2ff');
    p.diamond(11.5, 11.5, 4.6, 6.2, '#3d7ae0');
    // 镜面痛裂红电纹
    p.line(9, 7, 13, 11, '#ff5278', 1);
    p.line(13, 11, 10, 15, '#ff5278', 1);
    // 双向弹反箭头
    p.line(3, 11.5, 7, 11.5, '#ffe073', 2);
    p.line(16, 11.5, 20, 11.5, '#ffffff', 2);
    p.stamp(6, 6, [
      '.....C......',
      '....CIc.....',
      '...CIicB....',
      '..CciBPcB...',
      '.CciBPPccB..',
      '.cBccPBccB..',
      '..BcpCcBB...',
      '...cCciB....',
      '....cCB.....',
    ]);
  },

  // 27. 秘盗「大盗窃法」Steal All Enchantments（5级全场）：绽放五色宝光的星辰大布袋 + 吸星涡流
  order_steal_all_enchantments: (p) => {
    p.massAura('#ffe073', '#9ce8ff');
    // 魔导锦囊袋身
    p.ellipse(11.5, 14.5, 6, 5.2, '#5e42a8');
    p.hline(8, 9, 8, '#ffe066');
    p.poly(
      [
        [8, 9],
        [6, 6],
        [17, 6],
        [15, 9],
      ],
      '#8262d6',
    );
    // 吸入袋口的多彩魔星
    p.sparkle(11.5, 4, '#ffe680', 2);
    p.px(6, 4, '#7ef5b5');
    p.px(17, 4, '#ff7a99');
    p.px(11.5, 13, '#ffe073');
    p.stamp(6, 5, [
      '...Gg..gG...',
      '...GYGGYG...',
      '...gVuuVg...',
      '..VuuUUVuV..',
      '.VuUuVVVuVV.',
      '.UUu.VG.VuV.',
      '.UV..GyG.VV.',
      '.VVt..G.RVV.',
      '..vVucVRVv..',
      '...vvVVvv...',
    ]);
  },

  // 28. 兔符「兔化」Lunar Hare Form（竹林妖怪兔专属）：金蓝弯月辉映下的飞跃雪白灵兔 + 樱红项结与疾风流光
  order_rabbit_transform: (p) => {
    p.glow(11.5, 12, 10, '#ff8fc4', 0.6);
    // 背后月轮光晕
    p.circle(12.5, 11.5, 7.6, '#26458a');
    p.ring(12.5, 11.5, 7.6, '#ffe073', 1.2);
    // 左后疾风速度线
    p.hline(3, 9, 4, '#8ceeff');
    p.hline(2, 13, 5, '#ffa6d0');
    p.hline(4, 16, 3, '#8ceeff');
    // 飞跃雪白妖兔剪影（圆尾 + 流线体 + 兔头 + 后掠双耳）
    p.circle(7.5, 14.5, 2.0, '#ffffff');
    p.ellipse(11.5, 14, 4.2, 2.7, '#ffffff');
    p.circle(15, 11.5, 2.6, '#ffffff');
    p.line(14, 9.5, 10, 5.5, '#ffffff', 2);
    p.line(15.5, 9.5, 13, 4.5, '#ff9ec4', 1.5);
    // 樱红项结与绯红兔眸
    p.hline(12.5, 13, 3, '#ff4d7d');
    p.px(16, 11, '#ff3366');
    p.sparkle(18.5, 6.5, '#ffe885', 1);
    p.stamp(6, 5, [
      '....I...I.....',
      '....iI.IC.....',
      '....ipIpI.....',
      '....iIiIS.....',
      '...iIIIkI.....',
      '..iIIIIII.....',
      '.iIIiIRR......',
      'IIiIS.Ii......',
      '.Si..iI.......',
    ]);
  },
};
