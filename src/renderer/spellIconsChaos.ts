/**
 * 混沌系法术与兵种专属术式的 24×24 像素图标
 * 母题：魔法之森星炮、七曜魔导火焰、绯想天雷、黑洞核焰、妖猫利爪、厄神灾轮
 */

import type { SpellIconDrawFn } from './spellIconCore';

export const CHAOS_SPELL_ICON_DRAWERS: Record<string, SpellIconDrawFn> = {
  // 丝偶操演：斜置的十字操纵杆，三股金丝分别牵起两腕和头顶。
  puppet_control: (p) => {
    p.glow(12, 12, 9, '#be4d7a', 0.5);
    p.line(5, 7, 6, 13, '#ffcd67');
    p.line(12, 5, 12, 9, '#dca05c');
    p.line(18, 4, 17, 11, '#ffdf90');
    p.line(4, 7, 18, 3, '#89452e', 2);
    p.line(4, 6, 18, 2, '#ffc473');
    p.line(9, 3, 15, 7, '#a55237', 2);
    p.line(9, 2, 15, 6, '#f4aa62');
    p.px(12, 5, '#fff1ac');

    p.line(10, 14, 6, 13, '#d48b4a', 2);
    p.line(14, 14, 17, 11, '#f3ba71', 2);
    p.line(11, 16, 8, 20, '#de9858', 2);
    p.line(13, 16, 16, 18, '#f3ba71', 2);
    p.vline(16, 18, 3, '#cb8048');
    p.poly([[9, 13], [15, 13], [14, 16], [12, 18], [10, 16]], '#b42950');
    p.hline(10, 14, 4, '#fc5a68');
    p.circle(12, 10, 2, '#bc783e');
    p.rect(11, 9, 3, 2, '#ffe0a0');
    p.px(6, 13, '#fff0ba');
    p.px(17, 11, '#fff0ba');
  },

  // 丝引归阵：松开的红丝绕场折返，金箭指回左下角的线轴。
  puppet_recall: (p) => {
    p.glow(13, 11, 9, '#d74064', 0.5);
    p.line(11, 5, 17, 5, '#e84b6b', 2);
    p.line(17, 5, 20, 8, '#fa687a', 2);
    p.vline(20, 9, 3, '#ff9d89');
    p.line(20, 11, 16, 15, '#ffb15d', 2);
    p.hline(12, 15, 5, '#ffd779');
    p.poly([[10, 15], [15, 11], [14, 15], [16, 18]], '#ffe08c');
    p.px(11, 15, '#fff3bf');

    p.poly([[4, 12], [7, 10], [13, 18], [10, 20]], '#f2aa57');
    p.poly([[4, 13], [7, 11], [11, 17], [8, 19]], '#c72954');
    p.line(5, 14, 8, 12, '#ff8790');
    p.line(7, 17, 10, 15, '#f85370');
    p.line(3, 13, 8, 9, '#ca7d3e', 2);
    p.line(3, 12, 7, 9, '#ffe194');
    p.line(8, 20, 13, 17, '#d68b47', 2);
    p.line(8, 19, 12, 17, '#ffdc89');
  },

  // 丝线修缮：红线穿过银针的针眼，金缮的折缝贯穿青瓷球关节。
  puppet_repair: (p) => {
    p.glow(10, 14, 9, '#299e9d', 0.52);
    p.circle(8, 15, 5.4, '#18616f');
    p.circle(8, 14, 4.5, '#53bfbb');
    p.ellipse(7, 13, 3.4, 2.4, '#baf1de');
    p.hline(5, 12, 3, '#f1fff2');
    p.line(8, 10, 6, 14, '#3e6976');
    p.hline(6, 14, 4, '#3e6976');
    p.line(9, 14, 7, 19, '#3e6976');
    p.line(6, 12, 8, 13, '#ffce70');
    p.line(7, 16, 9, 17, '#ffe394');
    p.line(8, 20, 11, 19, '#388e91');

    p.line(11, 13, 17, 5, '#798baf', 2);
    p.line(10, 14, 17, 6, '#f5fbff');
    p.ellipse(17, 6, 1.8, 2.2, '#bacbe1');
    p.px(17, 6, '#543147');
    p.line(17, 6, 19, 4, '#ff7188');
    p.line(19, 4, 21, 6, '#ff9b9b');
    p.vline(21, 7, 3, '#f44569');
    p.line(21, 9, 18, 12, '#d43562');
    p.line(18, 12, 19, 14, '#ff6b80');
  },

  // 人形关节解成金丝，在掌心聚为红心。
  puppet_recycle: (p) => {
    p.glow(13, 12, 9, '#c95074', 0.5);
    p.line(5, 11, 8, 9, '#e6b26e', 2);
    p.poly([[5, 8], [9, 7], [10, 11], [7, 13]], '#ab5879');
    p.circle(6, 5, 2.5, '#ab7b55');
    p.rect(5, 4, 3, 2, '#ffe8ab');
    p.line(7, 13, 5, 17, '#edbf7f');
    p.line(9, 12, 12, 14, '#e6b26e');
    p.line(10, 8, 14, 6, '#cc935d');
    p.px(12, 10, '#ffde8c');
    p.poly([[13, 9], [15, 7], [17, 9], [19, 7], [21, 9], [21, 11], [17, 15], [13, 11]], '#e05375');
    p.hline(14, 9, 2, '#ffb7ad');
    p.line(11, 17, 15, 19, '#c68a64', 2);
    p.line(15, 19, 21, 14, '#ffd38e', 2);
    p.hline(13, 16, 4, '#ffe6b5');
  },

  // 丝偶易位：红金两根丝线反向穿梭，在两枚人形线轴之间交换位置。
  puppet_swap: (p) => {
    p.glow(12, 12, 9, '#bf5790', 0.48);
    p.line(5, 11, 8, 6, '#912d66', 2);
    p.line(8, 6, 15, 5, '#fc8fbd', 2);
    p.poly([[14, 2], [20, 6], [14, 9], [15, 6]], '#ffd3e3');
    p.line(19, 13, 16, 18, '#b97539', 2);
    p.line(16, 18, 9, 19, '#ffd58a', 2);
    p.poly([[10, 15], [4, 19], [10, 21], [9, 19]], '#fff1b5');
    for (const [x, y, silk] of [[6, 13, '#e474a8'], [17, 11, '#e4b169']] as const) {
      p.rect(x - 1, y - 2, 3, 5, silk);
      p.hline(x - 2, y - 3, 5, '#f8d8be');
      p.hline(x - 2, y + 2, 5, '#9b7366');
      p.hline(x - 1, y - 1, 2, '#ffe9d6');
    }
    p.sparkle(12, 12, '#fff2dd');
  },

  // 召唤武装人形：蓝衣金发的人形在召唤阵中举盾，盾缘嵌有铜钉。
  puppet_summon_armed: (p) => {
    p.glow(12, 14, 9, '#608bcb', 0.54);
    p.ellipse(12, 19, 9, 2.3, '#5984ac');
    p.ellipse(12, 18, 7, 1.2, '#b3dbff');
    p.poly([[6, 6], [9, 4], [14, 5], [15, 12], [6, 14], [5, 10]], '#c48e4e');
    p.rect(8, 7, 5, 5, '#ffdfb8');
    p.hline(8, 6, 5, '#ffe78f');
    p.px(11, 9, '#4d5e98');
    p.poly([[6, 3], [10, 5], [14, 2], [14, 6], [10, 6], [6, 7]], '#e35465');
    p.poly([[8, 12], [13, 12], [16, 18], [5, 17]], '#405a96');
    p.hline(6, 17, 8, '#e6e2db');
    p.line(4, 14, 3, 7, '#d7e7ff', 2);
    p.hline(2, 13, 5, '#cca064');
    p.poly([[13, 10], [17, 8], [21, 10], [20, 15], [17, 18], [13, 15]], '#e5bb76');
    p.poly([[14, 11], [17, 10], [20, 11], [19, 15], [17, 16], [14, 14]], '#546b8a');
    p.line(17, 11, 17, 15, '#c1d9ed');
    p.sparkle(19, 5, '#d8eaff');
  },

  // 召唤机动人形：青色飞行帽、双目护镜与铜色鬓发沿用该兵种的模型配色。
  puppet_summon: (p) => {
    p.glow(12, 14, 10, '#25cdbb', 0.54);
    p.ellipse(12, 18, 8, 2.7, '#288e9e');
    p.ellipse(12, 17, 7, 1.8, '#87ffde');
    p.ellipse(12, 17, 5, 1, '#23556a');
    p.poly([[6, 8], [9, 5], [16, 5], [18, 8], [17, 13], [18, 15],
      [14, 14], [10, 15], [6, 14]], '#cc6940');
    p.rect(8, 9, 8, 4, '#fff1d7');
    p.hline(9, 13, 6, '#ffc391');
    p.px(10, 10, '#14556a');
    p.px(14, 10, '#14556a');
    p.px(9, 11, '#f2aa85');
    p.px(14, 12, '#e29b74');
    p.poly([[5, 8], [7, 4], [10, 2], [15, 2], [18, 5], [18, 8], [13, 7], [7, 10]], '#09858b');
    p.line(8, 5, 11, 3, '#69ead0');
    p.line(7, 8, 17, 6, '#77472d', 2);
    p.rect(8, 6, 4, 3, '#e6ad4a');
    p.rect(13, 5, 4, 3, '#f9c45b');
    p.hline(9, 7, 2, '#a7f8ef');
    p.hline(14, 6, 2, '#d9fff7');
    p.poly([[8, 14], [15, 14], [17, 17], [14, 18], [8, 17]], '#0e9797');
    p.diamond(12, 15, 2, 1, '#fff0b9');
    p.px(4, 15, '#ffd476');
    p.sparkle(19, 14, '#aaffea');
  },

  // 带红焰的冲星正面击碎墙垛。
  chaos_red_star_ram: (p) => {
    p.glow(14, 11, 9, '#ef693a', 0.57);
    p.stamp(2, 5, [
      '...............SiS.',
      '......F....Y...SIS.',
      '....FFo...GYG..iSi.',
      '.ffFoOOo.GYYYg.IcB.',
      '....FOYOYYIYYY..iS.',
      '..fFoOOOYYIYYG.SIS.',
      '...fFFoF.GYYG..cS..',
      '..ffFf....GG...SIS.',
      '...........G..c..i.',
      '.............S...S.',
    ]);
  },
  // 四枚弯曲焰刃沿同一方向咬住中央的黄铜轮毂。
  chaos_hell_windmill: (p) => {
    p.glow(12, 12, 9, '#f46c39', 0.52);
    p.stamp(3, 3, [
      '.........FoooO...',
      '........FoOOOF...',
      '.......FoOOF.....',
      '..F....FoOF......',
      '.FoF...FoF.......',
      '.FOoF..FoF.......',
      '.FOOoF..G........',
      '..FOOOoGyG.......',
      '....FoGYIYGooFFF.',
      '......gGyGoOOYYOF',
      '.......FG...FOOOF',
      '......FoF.....FoF',
      '.....FoOF......F.',
      '...FoOOOF........',
      '.FOOYOOF.........',
      '.FOOooF..........',
    ]);
  },
  // 兜帽下的一线冷光逐渐没入暗影。
  chaos_shadow_veil: (p) => {
    p.glow(12, 12, 8, '#705396', 0.45);
    p.stamp(4, 5, [
      '........uUu.....',
      '......uUUVVu....',
      '.....uUVVvvVu...',
      '....uUVvvvvvVu..',
      '...uUVvvkkkvVU..',
      '..uUVkkIIkkkvU..',
      '...UVkkkkkkuU...',
      '....uUVvvVUu....',
      '..uUUVVVUUu.....',
      '.uu...uUu..uu...',
      '.....uu.........',
    ]);
  },
  // 铜箍魔炉被过量的紫白炉火从开裂处照亮。
  chaos_mana_overload: (p) => {
    p.glow(12, 12, 10, '#cd69bf', 0.63);
    p.stamp(4, 3, [
      '.........u......',
      '......u..Uu.....',
      '.....uUu.UPu....',
      '.....uIUUUUP....',
      '....UUIYIYUP....',
      '..GGGyYYYyGGG...',
      '..yYGGGGGGGyG...',
      '.gGuuVVUUVVGGg..',
      'gGUVVvUPVvVVuGg.',
      'gUUVvUYvVvVuuGg.',
      '.gUVUYVVVVUuGg..',
      '..GgGGGGGGgGg...',
      '...gg....gg.....',
    ]);
  },
  // 火鼠贴着飞弹侧身擦过，弯回的火尾向来路还击。
  chaos_graze_ember: (p) => {
    p.glow(12, 12, 9, '#e6753c', 0.52);
    p.line(3, 16, 5, 19, '#e65d38');
    p.line(5, 19, 10, 19, '#ffbd59');
    p.stamp(3, 5, [
      '.........oO....F..',
      '.......FoYO...oF..',
      '.Ww...F....wFoOF..',
      '.WeeW....WeW.OF...',
      '..EeWwWWwEeW.F....',
      '..WweEEEeWw...o...',
      '...eEekeekee..O...',
      '..eEEEeEEeeeW.....',
      '..WwEeeeewW.......',
      '...ww.RR..w.......',
    ]);
  },
  // 1. 鬼符「鬼神狂战」Bloodlust：缠绕猩红战气的鬼族双角战斧
  chaos_bloodlust: (p) => {
    p.glow(11.5, 11, 9, '#ff4733', 0.58);
    p.line(5, 19, 17, 6, '#b87638', 2);
    // 双刃血斧头
    p.poly(
      [
        [10, 6],
        [16, 4],
        [19, 10],
        [13, 12],
      ],
      '#ff5252',
    );
    p.poly(
      [
        [11, 7],
        [15, 6],
        [17, 9],
        [13, 10],
      ],
      '#ffe082',
    );
    p.sparkle(6, 7, '#ff6e40', 1);
    p.stamp(6, 5, [
      '.....ggGRp...',
      '.....GyRpPR..',
      '...GyyyYPRRr.',
      '....YPPPRRrr.',
      '.....pRRRrr..',
      '.....gGGr....',
      '....eW.g.....',
      '...eW........',
      '..gW.........',
    ]);
  },

  // 火舌绕着刀身回旋，银色刃线在两层火之间露出。
  chaos_fire_aura: (p) => {
    p.glow(12, 11, 10, '#d95c3c', 0.55);
    p.stamp(3, 3, [
      '..............FI.',
      '............FOIi.',
      '..........fFOIiF.',
      '.........FoyIiF..',
      '........FoyIiF...',
      '......FFoyIS.F...',
      '......FoYIS.F....',
      '.....FoYIS.F.....',
      '...fFoYIS.F......',
      '....FoIS.oF......',
      '.G..oiS.oF.......',
      '.yGGygFF.........',
      '..GYG............',
      '..egG............',
      '.Ww..............',
    ]);
  },

  // 3. 星风「星风疾行」Haste：飞驰彗星与三道金黄疾风尾迹
  chaos_haste: (p) => {
    p.glow(14, 11, 9, '#ffd447', 0.55);
    // 疾风横拖尾
    p.hline(3, 8, 9, '#ff9800');
    p.hline(4, 11.5, 10, '#ffe066');
    p.hline(3, 15, 9, '#ff9800');
    // 前冲飞星箭头
    p.poly(
      [
        [20, 11.5],
        [13, 6],
        [15, 11.5],
        [13, 17],
      ],
      '#fff5b8',
    );
    p.px(17, 11.5, '#ffffff');
    p.stamp(6, 7, [
      '.......Y....',
      '.....GGYg...',
      '..yyyYYIYg..',
      '.....yIYYYG.',
      'GGGGGyyyGGGG',
      '...OOyyGGGg.',
      '.....gGyg...',
      '......gg....',
    ]);
  },

  // 金色箭镞与绯羽箭尾沿一束直射星光连起。
  chaos_magic_arrow: (p) => {
    p.glow(12, 12, 9, '#eaa544', 0.55);
    p.line(3, 19, 10, 12, '#df7441');
    p.px(18, 12, '#b9e3ff');
    p.stamp(3, 3, [
      '.............yyyY.',
      '.............YIYG.',
      '............YYIG..',
      '............GyGG..',
      '...........YI.G...',
      '..........yI......',
      '.........yI.......',
      '........yI........',
      '.......yI.........',
      '......yI..........',
      '....RyI...........',
      '..RpRIG...........',
      '.RPRRG............',
      '.RRR..............',
    ]);
  },

  // 宽大的斩龙剑剖开一枚血红鳞片。
  chaos_slayer: (p) => {
    p.glow(12, 12, 9, '#c97555', 0.5);
    p.stamp(3, 3, [
      '..............II..',
      '.............iIc..',
      '........R...iIic..',
      '......RppR.iIicB..',
      '.....RpPpRiIicB...',
      '....RpPRRiIicB....',
      '...RpPRRiIicB.....',
      '...rRRriIicB......',
      '...rrriIicBrr.....',
      '..g..iIicBrr......',
      '..yGGIicBrr.......',
      '...GYyG...........',
      '...eGGyG..........',
      '..eW...G..........',
      '.WW...............',
    ]);
  },

  // 6. 恋符「星尘迸裂」Sparks：从中心向八方炸开的五角星尘火花
  chaos_sparks: (p) => {
    p.glow(11.5, 11.5, 10, '#ffcf40', 0.65);
    p.sparkle(11.5, 11.5, '#ffe066', 2);
    p.sparkle(6, 6, '#ff7a45', 1);
    p.sparkle(17, 6, '#70e0ff', 1);
    p.sparkle(6, 17, '#ff70a8', 1);
    p.sparkle(17, 17, '#9cf58c', 1);
    p.px(11.5, 4, '#ffffff');
    p.px(11.5, 19, '#ffffff');
    p.px(4, 11.5, '#ffffff');
    p.px(19, 11.5, '#ffffff');
    p.stamp(5, 5, [
      '..c.........',
      '..C.........',
      '.......Y....',
      '.....oGYG...',
      '...fOyYIYG..',
      '.....GYyG...',
      '....p.Gy.o..',
      '..Rp...G..o.',
      '.PR........O',
      '........t...',
    ]);
  },

  // 7. 迷符「迷乱魔雾」Confusion：品红与紫罗兰交缠的眩晕迷幻螺旋
  chaos_confusion: (p) => {
    p.glow(11.5, 11.5, 9, '#e65cff', 0.55);
    p.ring(11.5, 11.5, 7.2, '#d95cff', 1.2);
    p.ring(11.5, 11.5, 4.4, '#ff85c0', 1.2);
    p.circle(11.5, 11.5, 1.8, '#ffe066');
    p.sparkle(5, 5, '#ffb8e8', 1);
    p.sparkle(18, 18, '#ffb8e8', 1);
    p.stamp(6, 6, [
      '...uPPpuu...',
      '..uPRrrupu..',
      '.pPruVVrrUu.',
      'pPRVuUUUrPV.',
      'RpuVvVUPRpV.',
      'RuUVupPPRuV.',
      '.uUUPRVuuV..',
      '...uPPpuV...',
    ]);
  },

  // 七曜火矢以赤焰包住七彩碎光，火尖与焰尾分叉。
  chaos_fire_bolt: (p) => {
    p.glow(13, 10, 9, '#fe8037', 0.59);
    p.px(6, 9, '#bca5ff');
    p.px(17, 13, '#8beed9');
    p.stamp(3, 3, [
      '.............ooOO.',
      '...........oOYYOo.',
      '.........fFOYIYOo.',
      '........FFoOIYOo..',
      '.......FOyoOYOo...',
      '......FOYoOFo.....',
      '...f.FooOOF.......',
      '...FFoOOF.........',
      '..FoOFoo..........',
      '..oFF.f...........',
      '.FF..F............',
      'f.................',
    ]);
  },

  // 9. 闪符「瞬闪先手」First Strike：迅疾斜劈的一闪金雷折线
  chaos_first_strike: (p) => {
    p.glow(11.5, 11.5, 9, '#ffe047', 0.62);
    p.line(15, 3, 8, 11, '#ffe066', 2);
    p.line(8, 11, 14, 11, '#ffffff', 2);
    p.line(14, 11, 7, 20, '#ff9800', 2);
    p.sparkle(15, 4, '#ffffff', 1);
    p.stamp(6, 5, [
      '........YI..',
      '......GYI...',
      '....GyYI....',
      '...YIyg.....',
      '..YIy.......',
      '.YIyGGGGG...',
      '....GGYI....',
      '....GYI.....',
      '...GYI......',
      '..YI........',
    ]);
  },

  // 岩缝裂开，粗细不同的三股地脉灵力从地底涌出。
  chaos_mana_flare: (p) => {
    p.glow(12, 13, 10, '#4a93ca', 0.58);
    p.stamp(3, 3, [
      '..........t.......',
      '.........Tt.......',
      '.........Tt..C....',
      '.....C..TtJ..Cc...',
      '....Cc..TIJ.Cc....',
      '....Cc..TIJ.cC....',
      '...BcC.TITJ.Cc...b',
      '...BcC.TITJ.CB..Bc',
      '....cCcTITJCB..cB.',
      '.SSc.cCTITcB.SS...',
      'SiISS.CCITC.SiiSS.',
      '.SSSWGGYYYGGWSSS..',
      '..sWW..GgG..Wws...',
      '.sW....g.G....Ws..',
    ]);
  },

  // 折断的马蹄铁翻转落下，两头有金铆钉，断口迸出一粒红火。
  chaos_misfortune: (p) => {
    p.glow(12, 12, 9, '#c97555', 0.5);
    p.stamp(4, 3, [
      '..Gyg.....gYG...',
      '.GuUug...guUuy..',
      '.uUuuV...VuUuV..',
      '.UUgUV...VugUV..',
      '.UuUVv...vVuuV..',
      '.uUuV....vVuuV..',
      '.uGUV....vVGuV..',
      '.VuuV....vVuuV..',
      '..VuUV..vVuuV...',
      '..VUguVvVugUV...',
      '...VuuV..uuV....',
      '....Vuv..VV.....',
      '.....V.p........',
      '......Rp........',
    ]);
  },

  // 12. 缚符「咒缚反噬」Spell Shackle：扣紧炽红魔力球的玄铁锯齿锁链
  chaos_spell_shackle: (p) => {
    p.glow(11.5, 11.5, 9, '#ff5733', 0.55);
    p.circle(11.5, 11.5, 4.5, '#52a8ff');
    p.circle(11.5, 11.5, 2.5, '#ffffff');
    // 交叉玄铁枷锁
    p.line(4, 6, 19, 17, '#c7cbd9', 2);
    p.line(19, 6, 4, 17, '#9da4b8', 2);
    p.px(11.5, 11.5, '#ff3d55');
    p.stamp(6, 7, [
      'Gg.........Gg.',
      'GyG.......GyG.',
      '.gyGG...Gyyg..',
      '..g.cCCc.g....',
      '...GcIIcG.....',
      '...gGccGg.....',
      '..GyG..GyG....',
      '.gyg....gyg...',
    ]);
  },

  // 13. 鬼宴「百鬼狂潮」Bloodfrenzy（全军）：炽燃双鬼斧交叉 + 怒焰血环
  chaos_bloodfrenzy: (p) => {
    p.massAura('#ff4733', '#ffe066');
    p.line(5, 18, 18, 5, '#d98c4a', 2);
    p.line(18, 18, 5, 5, '#d98c4a', 2);
    p.circle(7, 7, 3.2, '#ff4d4d');
    p.circle(16, 7, 3.2, '#ff4d4d');
    p.circle(11.5, 11.5, 2.8, '#ffe066');
    p.stamp(5, 6, [
      'R......g.....R.',
      'pR....GyG...Rp.',
      '.pR...GyG..Rp..',
      '..pRR.rrr.Rp...',
      '...RgGYYYgR....',
      '....gYYIYYg....',
      '...gyGRRRGyg...',
      '..gg.RRrRR.gg..',
      '.ee..R...R..ee.',
    ]);
  },

  // 14. 业火「业火红环」Fire Ring：特征极鲜明的空心炽红业火甜甜圈环！
  chaos_fire_ring: (p) => {
    p.glow(11.5, 11.5, 10, '#ff4d1f', 0.65);
    p.ring(11.5, 11.5, 7.6, '#ff3d1a', 2.4);
    p.ring(11.5, 11.5, 6.8, '#ffb833', 1.2);
    // 中心安全空洞点缀一粒冷青原点示意“不伤中心”
    p.circle(11.5, 11.5, 2.2, '#1f100b');
    p.px(11.5, 11.5, '#70e0ff');
    p.stamp(5, 6, [
      '......o..F....',
      '...FoOF..o....',
      '..FOOO...Fo...',
      '.FOo.....FOF..',
      'FoO......fOoF.',
      'FOo.......oOF.',
      'FOOF.....oOOF.',
      '.FYOF...oOOF..',
      '..oYYOOOOoF...',
      '...FoOOoF.....',
    ]);
  },

  // 15. 爆符「炽炎星爆」Fireball：爆燃的实心金白炽火巨球 + 飞溅火星
  chaos_fireball: (p) => {
    p.glow(11.5, 11.5, 10, '#ff5c1f', 0.7);
    p.circle(11.5, 11.5, 7, '#e63317');
    p.circle(11.5, 11.5, 5.2, '#ff8f26');
    p.circle(11.5, 11.5, 3.2, '#ffe878');
    p.circle(11.5, 11.5, 1.6, '#ffffff');
    p.px(4, 5, '#ffae33');
    p.px(19, 6, '#ffae33');
    p.px(5, 19, '#ff5722');
    p.px(18, 18, '#ffae33');
    p.stamp(6, 6, [
      '......o..F...',
      '...fFOOOoF...',
      '..FOYYIIYoF..',
      '.FoYYIYOOOoF.',
      '.oYYIYooOOOF.',
      '.OYYOoooFFFf.',
      '.oOOooFfFFf..',
      '..FoOFFFff...',
      '...fFFFf.....',
    ]);
  },

  // 带降雨的层云被两折金白闪电撕开。
  chaos_lightning: (p) => {
    p.glow(11, 13, 9, '#da9b55', 0.56);
    p.line(5, 12, 4, 14, '#9fa5ce');
    p.line(17, 12, 16, 14, '#9fa5ce');
    p.stamp(3, 4, [
      '........uu........',
      '....uUuUuuVu......',
      '..uUUiIiiuuVu.....',
      '.VuuuiSiSiSuVV....',
      '.vVVuVuSSVBVv.....',
      '....v.BGYOg.......',
      '......GYIY........',
      '.....GYIY.........',
      '....yYIYyG........',
      '......GYI.........',
      '.....GYI..........',
      '....GyY...........',
      '...G..............',
    ]);
  },

  // 17. 镜符「贤者折光」Magic Mirror：六边形炫彩棱镜 + 入射与反射七彩折光线
  chaos_magic_mirror: (p) => {
    p.glow(11.5, 11.5, 9, '#9ce8ff', 0.58);
    p.poly(
      [
        [11.5, 4],
        [18, 8],
        [18, 15],
        [11.5, 19],
        [5, 15],
        [5, 8],
      ],
      '#94d9ff',
    );
    p.poly(
      [
        [11.5, 6],
        [16, 9],
        [16, 14],
        [11.5, 17],
        [7, 14],
        [7, 9],
      ],
      '#284980',
    );
    // 折射光束
    p.line(3, 9, 11.5, 11.5, '#ff70a8', 1);
    p.line(11.5, 11.5, 20, 8, '#ffe066', 1);
    p.line(11.5, 11.5, 20, 15, '#7ef5b5', 1);
    p.stamp(6, 6, [
      '....GyyG....',
      '..GyCICCyG..',
      '.GyCICcBcyG.',
      'GyCICcBBccyG',
      'GyCCcBBccByG',
      'GyccBBccBByG',
      '.GyBcccBByG.',
      '..GyccBByG..',
      '....gGGg....',
    ]);
  },

  // 18. 屠龙「众刃屠龙」Mass Slayer（全军）：交错双金巨刃 + 炽燃龙目徽记
  chaos_mass_slayer: (p) => {
    p.massAura('#ff7033', '#ffe066');
    p.line(5, 5, 18, 18, '#ffffff', 2);
    p.line(18, 5, 5, 18, '#ffe066', 2);
    p.diamond(11.5, 11.5, 3.5, 4.5, '#ff334d');
    p.vline(11.5, 9, 5, '#ffe894');
    p.stamp(5, 5, [
      'I...........I',
      'iI....R....Ii',
      '.iI..RrR..Ii.',
      '..iIRRpRrIi..',
      '...iIRrRIi...',
      '....iYYIi....',
      '...gGYYYGg...',
      '..gGg..gGGg..',
      '.eg......ge..',
    ]);
  },

  // 19. 猫符「火猫连击」Cat Reflexes（4级）：炽燃金橘三道狂野妖猫利爪双连抓痕！
  chaos_cat_reflexes: (p) => {
    p.glow(11.5, 11.5, 10, '#ff8f33', 0.62);
    // 三道锐利燃烧猫爪痕
    p.line(4, 7, 17, 4, '#ff5722', 2);
    p.line(4, 12, 19, 9, '#ffae33', 2);
    p.line(5, 17, 18, 14, '#ffe066', 2);
    // 二段连击交叉白闪光
    p.line(7, 19, 18, 6, '#ffffff', 1);
    p.sparkle(18, 8, '#ffffff', 1);
    p.stamp(6, 5, [
      '...G......G...',
      '..gYG....GyG..',
      '.gfYFf..fYFg..',
      '.FoyOoooOOoF..',
      '..FYoRoRooF...',
      '...fOYgYOF....',
      '.....oFO......',
      '...g....g.....',
      '.yG...yG......',
    ]);
  },

  // 两股紫雾合拢成眼，亮粉色的瞳孔隔着雾丝透出。
  chaos_cloud_of_confusion: (p) => {
    p.glow(12, 12, 10, '#9854c2', 0.62);
    p.stamp(3, 5, [
      '.....uUUu.........',
      '...uUVvVUu..uUu...',
      '..uUv....VUUuvV...',
      '..UV..upppppuV....',
      '.uV..upPppPPpVu...',
      'VUu.upPPRkRPPpUV..',
      '....VuppRkRppuvU..',
      '...uUVuupppuVvV...',
      '..uUvVuuuuVVv.uV..',
      '..Uv..vVVVv...Vu..',
      '.Vu...........vV..',
    ]);
  },

  // 倾斜的吸积盘从黑色核心前方切过，内缘留一圈炽白。
  chaos_implosion: (p) => {
    p.glow(11, 12, 10, '#993e8a', 0.66);
    p.stamp(3, 5, [
      '.......VuuuV.....',
      '.....uUPPPpuV....',
      '....upPkkkkrpV...',
      '..gGyykkkkkkru...',
      'gGYYGukkkkkkRu..g',
      'YYYG.uVkkkkkuGyyY',
      '.G...VuVkkgGyyYG.',
      '...gGyYyyyyYGGu..',
      '.GyYYYGGGPRpuV...',
      'GYYGG..uuppVV....',
      '.........VV......',
    ]);
  },

  // 22. 地狱「焦热地狱」Inferno（4级）：冲天而起的地底核焰火柱与熔岩喷发
  chaos_inferno: (p) => {
    p.glow(11.5, 12, 10, '#ff3d1a', 0.72);
    // 底部熔岩裂地
    p.ellipse(11.5, 18.5, 8.5, 2.5, '#b82414');
    // 三簇腾空烈焰核柱
    p.poly(
      [
        [5, 18],
        [8, 6],
        [11.5, 12],
        [14.5, 4],
        [18, 18],
      ],
      '#ff4d1a',
    );
    p.poly(
      [
        [7, 18],
        [11.5, 7],
        [16, 18],
      ],
      '#ffbe33',
    );
    p.poly(
      [
        [9.5, 18],
        [11.5, 11],
        [13.5, 18],
      ],
      '#ffffff',
    );
    p.stamp(5, 5, [
      '......F..F....',
      '...F..oF.o....',
      '..Fo..Oo.o..F.',
      '..OF.FYOFo.oF.',
      '.FOFFOYOOFooF.',
      '.FoOOYYYOOOOF.',
      'FoOOYYIYYOOoF.',
      'FoOYIIYIYOoFf.',
      '.FoYIYYIYOFf..',
      '..FOOOoOFFf...',
    ]);
  },

  // 23. 极闪「星闪先制」Mass First Strike（4级全军）：双道同步疾劈星雷 + 先攻极光环
  chaos_mass_first_strike: (p) => {
    p.massAura('#ffe047', '#ffffff');
    p.line(10, 4, 6, 11, '#ffe066', 2);
    p.line(6, 11, 10, 18, '#ff9800', 2);
    p.line(17, 4, 13, 11, '#ffffff', 2);
    p.line(13, 11, 17, 18, '#ffe066', 2);
    p.stamp(5, 5, [
      '....Y.....I....',
      '...GY....CI....',
      '..GY...YCI.....',
      '.GY..GYCI......',
      'GYG.GYCI.......',
      '.yGGYGccccc....',
      '...GyGG.cI.....',
      '....yG.cI......',
      '......II.......',
    ]);
  },

  // 24. 灾厄「厄神灾厄」Mass Misfortune（4级全敌）：旋转红黑厄神风车灾轮
  chaos_mass_misfortune: (p) => {
    p.massAura('#e62e5c', '#a852cc');
    p.circle(11.5, 11.5, 3, '#1a0814');
    p.ring(11.5, 11.5, 3.2, '#ff3d68', 1.2);
    // 四片旋转灾厄镰叶
    p.poly(
      [
        [11.5, 8],
        [14, 3],
        [17, 6],
      ],
      '#d93866',
    );
    p.poly(
      [
        [15, 11.5],
        [20, 14],
        [17, 17],
      ],
      '#a842c7',
    );
    p.poly(
      [
        [11.5, 15],
        [9, 20],
        [6, 17],
      ],
      '#d93866',
    );
    p.poly(
      [
        [8, 11.5],
        [3, 9],
        [6, 6],
      ],
      '#a842c7',
    );
    p.stamp(7, 6, [
      'R.........p.',
      'RpR.....RpR.',
      '.PRR...Rpp..',
      '..rRpppRR...',
      '...pYGYP....',
      '...YGkGY....',
      '...RYYGR....',
      '..rRr.rRr...',
      '.Rr.....rR..',
    ]);
  },

  // 陨石带着碎岩和三道火尾冲向大地。
  chaos_armageddon: (p) => {
    p.massAura('#d35233', '#ffcf77');
    p.line(3, 20, 9, 19, '#a84b48');
    p.line(13, 20, 21, 18, '#d38250');
    p.stamp(2, 3, [
      '..............Fo..',
      '.o..........FoOF..',
      '..........FOOYF...',
      '........fOOOF.....',
      '.....FoOOYOF..o...',
      '....FooYYOF..o....',
      '...FOGyeeOFoF.....',
      '..FOYEEWWOF.......',
      '..FOyEweWOF..F....',
      '..FOyeeWgF........',
      '...FOgggF.........',
      '....fFFf.....o....',
      '..o......f.....O..',
    ]);
  },

  // 三枚雷核错落排列，分叉电弧依次将它们击穿。
  chaos_chain_lightning: (p) => {
    p.glow(11, 12, 10, '#9c86cb', 0.57);
    p.stamp(3, 4, [
      '..G...............',
      '.GyG.....c........',
      'GyIYG...cC........',
      '.GyyIcccICcc......',
      '..G..BccBBcCcc....',
      '.........BcCIYG...',
      '.......ccCIYIYYG..',
      '.....cccCIBBGYG...',
      '...ccCCIB....G....',
      '..CCIB............',
      '.GYIYc.....cccC...',
      'GyYYG.cccccCIB....',
      '.GyG..............',
    ]);
  },

  // 天罚的巨星正悬在两圈朱红预警阵上。
  chaos_starfall: (p) => {
    p.glow(12, 13, 9, '#cb4d63', 0.66);
    p.line(2, 18, 11, 21, '#bd5265');
    p.line(11, 21, 21, 18, '#f5a266');
    p.stamp(3, 2, [
      '..............oOF.',
      '............FOYI..',
      '..........FOYIY...',
      '.........FOYIOF...',
      '.......FOYYIOF....',
      '......FOYIIYF.....',
      '.....FOYYIYOF.....',
      '.....oOIYOOF......',
      '.....FOOOOF.......',
      '......fFFf........',
      '..................',
      '.....pR....Rp.....',
      '..pPR........RPp..',
      '.pP....OYYO....Pp.',
      '..Rpp........ppR..',
      '....rRpPPpppRr....',
    ]);
  },

  // 27. 湮灭「星穹湮灭」Disintegrate（5级）：白炽品紫毁灭射线将目标碎成飞灰像素
  chaos_disintegrate: (p) => {
    p.glow(12, 11.5, 10, '#e64dff', 0.72);
    // 左侧高压紫光炮束
    p.line(3, 11.5, 13, 11.5, '#c94dff', 2);
    p.hline(3, 11.5, 11, '#ffffff');
    // 右侧正在崩解化灰的菱形碎粒
    p.rect(13, 8, 3, 7, '#ff70c4');
    p.px(17, 7, '#ffe082');
    p.px(19, 9, '#e68aff');
    p.px(18, 12, '#ffffff');
    p.px(20, 14, '#ff70c4');
    p.px(17, 16, '#cfa6ff');
    p.stamp(4, 7, [
      '...........u..U...',
      '.........uUV..p...',
      '........uUUPR.....',
      'yyIIIIIIIPRr..u...',
      '..uuuuUUPRr..P....',
      '.......uUR..V.....',
      '.........r...u....',
    ]);
  },

  // 28. 固有术式·星符「星屑魔矢」chaos_star_bolt：魔理沙招牌八芒金星射线弹
  chaos_star_bolt: (p) => {
    p.glow(12, 11.5, 9, '#ffe047', 0.65);
    p.line(3, 16, 12, 11.5, '#ffae33', 2);
    p.sparkle(14, 10.5, '#ffe066', 2);
    p.diamond(14, 10.5, 4.2, 4.2, '#ffe066');
    p.diamond(14, 10.5, 2.2, 2.2, '#ffffff');
    p.stamp(7, 5, [
      '......Y.......',
      '.....GYG...G..',
      '...GYYIYYGG...',
      '....YIIYYG....',
      '..GYIIYYYGG...',
      '....GYYY......',
      '...GyyGYY.....',
      '.GyG..G..G....',
    ]);
  },

  // 前一发星火命中后折向后排，后两发逐渐变小。
  chaos_meteor_burst: (p) => {
    p.glow(12, 11, 10, '#f07639', 0.56);
    p.line(3, 16, 5, 18, '#ffaf62');
    p.hline(6, 18, 3, '#ffe19a');
    p.stamp(3, 3, [
      '..............Fo..',
      '............FoO...',
      '..........FoOO....',
      '.......oFOYIO.....',
      '.....fFOOYYOo.....',
      '....FoOYIOoF......',
      '....FoYYOoF.......',
      '....fFoOF....O....',
      '.....fF...OoO.....',
      '.......o.OYYo.....',
      '.......OoYYo......',
      '......OYIYo.......',
      '......FoOF........',
    ]);
  },

  // 30. 命符「战争血祭」War Blood Sacrifice（4级）：猩红血盾环绕的炽金祭仪血核
  chaos_war_blood_sacrifice: (p) => {
    p.glow(11.5, 11.5, 10, '#ff2e4c', 0.72);
    // 外圈赤金血祭护盾棱框
    p.poly(
      [
        [11.5, 3],
        [19, 6.5],
        [17.5, 15.5],
        [11.5, 20.5],
        [5.5, 15.5],
        [4, 6.5],
      ],
      '#7a0f22',
    );
    p.ring(11.5, 11.5, 7.6, '#ff4d63', 1.5);
    // 盾心凝血晶核与金纹
    p.diamond(11.5, 11.5, 4.4, 5.2, '#ff2e4c');
    p.diamond(11.5, 11, 2.2, 2.6, '#ffe082');
    p.px(11.5, 10, '#ffffff');
    p.sparkle(6, 6, '#ffd166', 1);
    p.sparkle(17, 16, '#ff8096', 1);
    p.stamp(6, 5, [
      '....gYYg....',
      '..gyRppRyg..',
      '.gRppPPpRrg.',
      'gyRpPpRrRrGg',
      'gRRpPYPRRrrg',
      'gRrRpYpRrrrg',
      '.grRppRRrrg.',
      '..grRRrrrg..',
      '...ggRrgg...',
      '.....gg.....',
    ]);
  },
};
