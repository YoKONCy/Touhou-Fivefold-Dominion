/** 死亡系法术图标。以骨色、幽紫和魂火表现招魂与诅咒。 */

import type { SpellIconDrawFn } from './spellIconCore';
import { drawSummonPortrait } from './spellSummonPortraits';

export const DEATH_SPELL_ICON_DRAWERS: Record<string, SpellIconDrawFn> = {
  // 四道咒纹向内收束在一点魂火上。
  death_universal_silence: p => {
    p.glow(12, 12, 8, '#70487f', 0.53);
    p.stamp(4, 4, [
      '.......uP.......', '..UU...uP...UU..', '..uPU..uu..UPu..', '...uPU....UPu...',
      '....uP....Pu....', '.....u.UU.u.....', '......uPPu......', 'UPu..UPggPU..uPU',
      'uUu..UPggPU..uUu', '......uPPu......', '.....u.UU.u.....', '....uP....Pu....',
      '...uPU....UPu...', '..uPU..uu..UPu..', '..UU...Pu...UU..', '.......Pu.......',
    ]);
  },
  // 断开的法环被一束苍白魂光斜贯。
  death_break_enchantment: (p) => {
    p.glow(12, 12, 8, '#85548e', 0.5);
    p.stamp(3, 3, [
      '.......uuUUu......', '.....uUPPppPu...gG', '....uUPu...uP..gG.',
      '...uPU........gG..', '..uPU.......gGY...', '..uP.......gGY....',
      '.uPU......gGY...u.', '.uP......gGY...UPu', '........gGY....uPu',
      '......gGY.......Pu', '....gGG........uPu', '...gGg........UPu.',
      '..gG...u.....UPu..', '.gG....uPUuuUPu...', '........uUPPPu....',
    ]);
  },
  ferry_boundary: (p) => {
    p.glow(12, 14, 9, '#619b9d', 0.65);
    p.line(3, 17, 19, 9, '#4e797e', 3);
    p.line(3, 16, 19, 8, '#b5e6d8');
    p.line(6, 15, 6, 7, '#c4ab87', 2);
    p.line(17, 10, 17, 4, '#c4ab87', 2);
    p.line(4, 8, 8, 6, '#edcf97');
    p.line(15, 5, 19, 3, '#edcf97');
    p.circle(11, 16, 2, '#96c6d0');
    p.px(12, 14, '#e7ede4');
  },
  raise_steeds: (p) => {
    p.glow(13, 12, 9, '#8781ae', 0.6);
    p.stamp(4, 3, [
      '......u...U....','.....uUu.uU....','....uUvUUUu....','...uUvvvUUVu...',
      '..uUvvvUUUuy...','.uUvvvUUuUuuy..','uUvvvUUu..uuUu.',
      '.UvvvUu....uUu.','..vvUUu.....u..','..uUUu.........',
      '.uUUu..........','.uuu...........','ggGGGGgg.......',
    ]);
    p.line(8, 19, 17, 19, '#ab9cb0');
    p.line(10, 21, 15, 21, '#786785');
  },
  // 吊灯下的魂火映亮灯格，蝶翼从右侧振起。
  death_corpse_lantern: (p) => {
    p.glow(8, 12, 9, '#c176a6', 0.53);
    p.stamp(3, 3, [
      '....gg......u....',
      '...g..G....UPu.u.',
      '...g..G....UpuUP.',
      '..gGyyGg....urru.',
      '.gGGGGGGg..pVRV..',
      '.guUPPug...uV.V..',
      '.guPYYug.........',
      '.guYPPug.........',
      '.guPpRug.........',
      '..gGuGG..........',
      '...ggg...........',
      '....R............',
      '...RpR...........',
    ]);
  },
  // 送魂钟外的暗紫帷幕向两侧揭开。
  death_farewell: (p) => {
    p.glow(12, 13, 9, '#856383', 0.5);
    p.stamp(4, 3, [
      'Vu.....gg.....uV',
      'uUV...g..g...VUu',
      'VuV...gGGg...VuV',
      'Vu...GyYYyG...uV',
      'V....GyYGGG....V',
      '....GyYyGGg.....',
      '....GyYyGGg.....',
      '...GyYyGGGgg....',
      '..gYyyGGGGGGg...',
      '..YyyyyyGGGGY...',
      '...gGGGGGGGg....',
      '.......G........',
      '......Gyg.......',
      '.......g........',
    ]);
  },
  // 1. 蚀符「蚀灵消咒」Cancellation：漆紫蚀骨涡流吞噬金色光环
  death_cancellation: (p) => {
    p.glow(11.5, 11.5, 9, '#8c4dff', 0.55);
    p.ring(11.5, 11.5, 6.8, '#ffe073', 1.2);
    // 黑色紫边侵蚀爪痕
    p.line(5, 5, 18, 18, '#5a24a8', 2);
    p.line(18, 5, 5, 18, '#281047', 2);
    p.circle(11.5, 11.5, 3, '#b878ff');
    p.px(11.5, 11.5, '#120821');
    p.stamp(6, 7, [
      '....ggGyy....',
      '..gGyy..yGg..',
      '.gGy...vVYGg.',
      'gG....vVu..Gg',
      '.g..vVUV...g.',
      '...vVUu......',
      '.uVUUv...yg..',
      '.uVv...gyG...',
      '......GGg....',
    ]);
  },

  // 2. 祟符「厄祟缠身」Curse：紫黑不祥咒札 + 缠绕的暗紫诅咒眼印
  death_curse: (p) => {
    p.glow(11.5, 11.5, 9, '#9c4dff', 0.55);
    p.ofuda(7, 4, 10, 16, '#2a1647', '#d98cff');
    // 中央邪眼
    p.ellipse(11.5, 11.5, 3.6, 2.2, '#ff5c8a');
    p.px(11.5, 11.5, '#140821');
    p.sparkle(5, 6, '#b878ff', 1);
    p.sparkle(18, 17, '#ff5c8a', 1);
    p.stamp(7, 5, [
      '..VuVVVuV..',
      '..UvvvVvU..',
      '..V.uuu.V..',
      '..VuPpPuv..',
      '.VppRkRppV.',
      '..VupppuV..',
      '..V.VuV.V..',
      '..V..v..V..',
      '..uVVVVVu..',
    ]);
  },

  // 3. 骨符「腐骨阴线」Disrupting Ray：幽绿紫射线击穿碎裂的铁甲盾牌
  death_disrupting_ray: (p) => {
    p.glow(12, 11.5, 9, '#6bffc8', 0.5);
    // 裂开的灰铁盾
    p.poly(
      [
        [8, 6],
        [18, 6],
        [18, 13],
        [13, 19],
        [8, 13],
      ],
      '#7885a3',
    );
    // 贯穿腐蚀绿紫光束
    p.line(3, 16, 20, 7, '#a86bff', 2);
    p.line(3, 16, 20, 7, '#7ef5d4', 1);
    p.px(14, 13, '#140c21');
    p.px(15, 14, '#140c21');
    p.stamp(7, 6, [
      'yGGGGGGGGg..',
      'cIccBBBcBg..',
      'iccccBBbBg..',
      'icBBbBBBjg..',
      'iBcBBbjtJ...',
      'BcBBjTtB....',
      '.BJTtJBb....',
      '.jTtBCB.....',
      'tt..BB......',
    ]);
  },

  // 成串的铃兰花下垂着一滴荧绿毒液。
  death_poison: (p) => {
    p.glow(11, 12, 9, '#789b52', 0.57);
    p.stamp(4, 3, [
      '.....nNNNa......',
      '...nNaN..aNa....',
      '..nNa..N..NN....',
      '..NN...N...N....',
      '..N...iIi..NN...',
      '.iIi..IIIi..N...',
      '.IIIi.iiSii.iI..',
      'iISiI..S.S.iIIi.',
      '.S.S.......iSiI.',
      '...a........S.S.',
      '..aAa...........',
      '.aAAa...........',
      '.NaN............',
      '..N.............',
    ]);
  },

  death_raise_skeletons: (p) => {
    drawSummonPortrait(p, 'corpse_husk', 'grave');
  },

  // 裹着破布的手从翻起的土中撑起半个上身。
  death_animate_dead: (p) => {
    p.glow(12, 14, 9, '#7e60a9', 0.5);
    p.stamp(4, 4, [
      '......i...i.....',
      '....i.iS.iS.....',
      '..i.iSiSiSi.....',
      '..iSiSiSiS..i...',
      '...SiSiSiS.iS...',
      '....iIIIiSiS....',
      '....SiIIiSi.....',
      '....SVuViS......',
      '.....iISi.......',
      '.....uVuV.......',
      '....WuVuV.W.....',
      '..WeEWWWeWWW....',
      '.WeeWWwWWwwWe...',
    ]);
  },

  // 7. 倦符「冥雾倦怠」Fatigue：倾倒失衡的沉重沙漏 + 灰紫拖曳冥雾
  death_fatigue: (p) => {
    p.glow(11.5, 12, 8, '#826bd6', 0.45);
    // 沉重斜沙漏
    p.hline(6, 5, 12, '#a896c9');
    p.hline(6, 18, 12, '#a896c9');
    p.poly(
      [
        [7, 6],
        [16, 6],
        [11.5, 12],
      ],
      '#584280',
    );
    p.poly(
      [
        [11.5, 12],
        [16, 17],
        [7, 17],
      ],
      '#b8a2e6',
    );
    // 向下沉坠重压箭头
    p.vline(18, 8, 8, '#a682ff');
    p.poly(
      [
        [18, 18],
        [16, 15],
        [20, 15],
      ],
      '#cfa6ff',
    );
    p.stamp(7, 6, [
      'eeeEEEEee..',
      '.gVVuuVg...',
      '..VUUuV....',
      '...uuV.....',
      '....u......',
      '...uVu.....',
      '..VuUuV....',
      '.gVuuuVg...',
      'eEeeEeee...',
    ]);
  },

  // 冥樱的花瓣从魂火上方卷走一缕灵气。
  death_life_drain: (p) => {
    p.massAura('#874870', '#ffc5cf');
    p.line(5, 18, 10, 20, '#8a5b9b');
    p.stamp(4, 4, [
      '........pPp.....',
      '....pPp.pPp.....',
      '....PpRppR..p...',
      '.....RpgpPpPp...',
      '....ppgYgRpp....',
      '...PpRgpRpp.....',
      '....pPp.RR......',
      '...u..R.........',
      '..Uu.....t......',
      '.Uu....TtJ......',
      '.Uu...TtJ.......',
      '..uV..tJ........',
      '...VuuJ.........',
    ]);
  },

  // 9. 途符「三途泥沼」Mire（大地图）：深陷暗紫泥潭的足印与迷雾波纹
  death_mire: (p) => {
    p.glow(11.5, 13, 9, '#7a52b8', 0.5);
    p.ellipse(11.5, 15, 8.5, 4.2, '#44266e');
    p.ellipse(11.5, 15, 6, 2.4, '#6d44a8');
    // 下陷脚印
    p.ellipse(10.5, 9.5, 2.5, 3.8, '#c7b8e6');
    p.circle(9, 5, 1, '#c7b8e6');
    p.circle(11, 4.5, 1, '#c7b8e6');
    p.circle(13, 5.5, 1, '#c7b8e6');
    p.stamp(5, 6, [
      '.....sS........',
      '....SiiS.......',
      '....ivuS.......',
      '....iVS........',
      '..VuSSuV.......',
      '.uVVVuVVVV.....',
      'VuvvvvvVVuuu...',
      '.uVvVuuuvuV....',
      '..vVVvvvVv.....',
    ]);
  },

  // 垂落的彼岸花与一颗将落的露珠。
  death_sorrow: (p) => {
    p.glow(12, 9, 8, '#a84471', 0.54);
    p.stamp(4, 4, [
      '...pp....p.......',
      '..p..p..Pp..pp...',
      '...p.R.pp..p.....',
      'R...Rrpp..R...p..',
      '.RR.RpRR.R..pR...',
      '...rRpRrRpRR.....',
      '.RpRRggRrRp......',
      '...r.gG.r........',
      '.....Wg...c......',
      '.....W....Ci.....',
      '.....n....ic.....',
      '.....N.....c.....',
      '....nNN..........',
    ]);
  },

  // 11. 幽曲「反魂幽曲」Unholy Song（全敌）：漆黑琵琶 + 飘浮的幽冥紫音符
  death_unholy_song: (p) => {
    p.massAura('#9c5cff', '#6bffea');
    // 斜置琵琶
    p.line(14, 5, 18, 9, '#c99752', 1);
    p.line(8, 15, 16, 7, '#6e4299', 2);
    p.ellipse(9, 15, 4.5, 4, '#3d1c66');
    p.ring(9, 15, 4, '#c48eff', 0.9);
    // 幽冥音符
    p.circle(16, 15, 1.8, '#6bffea');
    p.vline(17, 11, 5, '#6bffea');
    p.hline(17, 11, 3, '#ffffff');
    p.stamp(6, 6, [
      '.......iii...',
      '.....GyyGS...',
      '....Gyyg.....',
      '...Gyg.......',
      '..GyG........',
      '.gyG..t..t...',
      '.Gg..JTtJTt..',
      '.R..tJtJtJ...',
      'Rr..JjJJj....',
    ]);
  },

  // 12. 衰符「幽冥蚀力」Weakness：被紫雾拦腰折断的残剑
  death_weakness: (p) => {
    p.glow(11.5, 11.5, 8, '#8a52cc', 0.48);
    // 下半截断剑
    p.line(5, 18, 10, 13, '#b8c4db', 2);
    p.line(6, 14, 9, 17, '#c99542', 1);
    // 上半截折落剑刃
    p.line(13, 10, 18, 5, '#8a95ad', 2);
    p.line(14, 11, 19, 8, '#68738c', 1);
    // 裂口紫光
    p.sparkle(11.5, 11.5, '#c770ff', 2);
    p.stamp(5, 6, [
      '.........YS...',
      '........Ii....',
      '.......IS.....',
      '......Si......',
      '.....Sii......',
      '.....S........',
      '...B..S.......',
      '..gG.S........',
      '.GgyG.........',
      '..eg..G.......',
      '.Ww...........',
    ]);
  },

  // 13. 怖符「幽冥威慑」Aura of Fear：双目燃着鬼火的狰狞和风般若鬼面
  death_aura_of_fear: (p) => {
    p.glow(11.5, 11.5, 9, '#b85cff', 0.58);
    // 双鬼角
    p.poly(
      [
        [7, 7],
        [5, 3],
        [9, 6],
      ],
      '#ffe082',
    );
    p.poly(
      [
        [16, 7],
        [18, 3],
        [14, 6],
      ],
      '#ffe082',
    );
    // 般若面具本体
    p.ellipse(11.5, 12.5, 5.8, 6.2, '#dfd8f0');
    p.rect(8, 10, 3, 2, '#180c29');
    p.rect(13, 10, 3, 2, '#180c29');
    p.px(9, 10, '#ff3d68');
    p.px(14, 10, '#ff3d68');
    // 獠牙裂口
    p.hline(8, 15, 8, '#180c29');
    p.px(9, 15, '#ffffff');
    p.px(14, 15, '#ffffff');
    p.stamp(6, 6, [
      'g.........g..',
      'Gy..SSS..yG..',
      '.GiuiiiiuG...',
      '..iiSSSii....',
      '.iIVVSVViS...',
      '.iSppSpVS....',
      '..iiSVSii....',
      '..iiSkSii....',
      '...SiSiS.....',
    ]);
  },

  // 环节分明的魔蛭咬住一颗蓝色灵珠。
  death_magic_leech: (p) => {
    p.glow(12, 12, 9, '#7355b1', 0.56);
    p.stamp(4, 5, [
      '...vVuuV........',
      '..VuUUuuV.......',
      '.VuV..VuuV...c..',
      '.Uv...VuV..ccIC.',
      '.u...VuV..cICccB',
      '....Vuu..cCccBBb',
      '...UuVV..cCcBBBb',
      '..uUVv....cBBb..',
      '..UV......bb....',
      '.uV...ugGg......',
      '.V...VVYYg......',
      '..VVVv..........',
    ]);
  },

  // 15. 绝法「幽冥剥法」Mass Cancellation（全敌）：破碎飘散的金色链环与幽黑漩涡
  death_mass_cancellation: (p) => {
    p.massAura('#9c5cff', '#ff5c8a');
    p.circle(11.5, 11.5, 5, '#1b0a33');
    p.ring(11.5, 11.5, 5.2, '#b86bff', 1.3);
    // 碎裂外飞的四段金环片
    p.line(5, 6, 8, 4, '#ffe073', 1);
    p.line(18, 6, 15, 4, '#ffe073', 1);
    p.line(5, 17, 8, 19, '#ffe073', 1);
    p.line(18, 17, 15, 19, '#ffe073', 1);
    p.stamp(6, 6, [
      '....UUu....',
      '..uUVVVu...',
      '.uUu..uVU..',
      'UUV...Uuu..',
      'UV..gYguV..',
      'UV..YkY.V..',
      '.Vu.gYg.Vu.',
      '..Vu...VU..',
      '...VVuuV...',
      '.....Vv....',
    ]);
  },

  // 16. 百鬼「百鬼厄祟」Mass Curse（全敌）：三尊品字形幽紫鬼魂环绕巨型厄印
  death_mass_curse: (p) => {
    p.massAura('#b86bff', '#ff4d79');
    p.circle(11.5, 6.5, 3, '#d9c2ff');
    p.px(10.5, 6, '#1a0c2e');
    p.px(12.5, 6, '#1a0c2e');
    p.circle(6.5, 14.5, 3, '#b894ff');
    p.px(5.5, 14, '#1a0c2e');
    p.px(7.5, 14, '#1a0c2e');
    p.circle(16.5, 14.5, 3, '#b894ff');
    p.px(15.5, 14, '#1a0c2e');
    p.px(17.5, 14, '#1a0c2e');
    p.diamond(11.5, 12, 2.2, 2.2, '#ff3d68');
    p.stamp(5, 7, [
      '..uUu..uUu...',
      '.UUIuVuUIUu..',
      '.UVpVvVpVVU..',
      '..VV...VVu...',
      '....uUu......',
      '...uUIUU.....',
      '...UVpVU.....',
      '....VVV......',
    ]);
  },

  // 瘟疫香炉从镂空的骷髅盖中冒出三股瘴气。
  death_plague: (p) => {
    p.massAura('#729349', '#b9e990');
    p.stamp(4, 3, [
      '....a....t.....',
      '...Na..a.Tt....',
      '..aN..aN..tJ...',
      '..N...N....J...',
      '...NN.aN..J....',
      '....gGggGg.....',
      '..GyuuiiuyG....',
      '.GyuVSuSVuyG...',
      '.gUVkVukVVug...',
      '..uVvSvVVuV....',
      '..wWGGGGWWw....',
      '...gGyGygG.....',
      '....gg.gg......',
    ]);
  },

  death_raise_ghost: (p) => {
    drawSummonPortrait(p, 'wraith_spirit', 'grave');
  },

  // 19. 冥唤「黄泉呼唤」Death Call（4级）：裂开的黄泉石门中涌出苍蓝亡魂旋流
  death_death_call: (p) => {
    p.glow(11.5, 12, 10, '#8f66ff', 0.6);
    // 黄泉拱门
    p.rect(5, 5, 14, 15, '#5b4b75');
    p.rect(7, 7, 10, 13, '#160b2b');
    // 门内涌出的灵魂之火
    p.circle(11.5, 11.5, 3.2, '#6bffea');
    p.circle(11.5, 11.5, 1.6, '#ffffff');
    p.line(11.5, 15, 11.5, 19, '#b88aff', 2);
    p.stamp(6, 5, [
      'GyyGyyGyyyG..',
      '.gVuuuuuGg...',
      '.gU.....ug...',
      '.gU..T..ug...',
      '.gu.TTt.ug...',
      '.guTtttJug...',
      '.gV.tJ..Vg...',
      '.gV..J..Vg...',
      '.G......Gg...',
    ]);
  },

  // 20. 冥哀「万灵悲恸」Mass Sorrow（4级全敌）：飘零彼岸花瓣雨 + 苍白哭泣面具
  death_mass_sorrow: (p) => {
    p.massAura('#9c70ff', '#70c4ff');
    p.ellipse(11.5, 11.5, 5.5, 7, '#d4cce6');
    p.hline(8, 10, 3, '#23163d');
    p.hline(13, 10, 3, '#23163d');
    // 双行长泪流下
    p.vline(9, 11, 6, '#70c4ff');
    p.vline(14, 11, 6, '#70c4ff');
    p.hline(10, 15, 4, '#23163d');
    p.px(5, 6, '#ff4d79');
    p.px(18, 8, '#ff4d79');
    p.stamp(7, 6, [
      '...SiIIiS...',
      '..iIIiiIiS..',
      '.iIsSSSSSiS.',
      '.iSSuuSSuSS.',
      '.iSISciIccS.',
      '..Si.ciS.cS.',
      '...i.ccc.c..',
      '....iiSS....',
    ]);
  },

  // 21. 枯荣「枯荣凋零」Mass Weakness（4级全敌）：化作灰紫碎叶凋落的一半枯木
  death_mass_weakness: (p) => {
    p.massAura('#7c52a8', '#b896cc');
    // 扭曲枯树干
    p.vline(11, 9, 11, '#756280');
    p.vline(12, 9, 11, '#584763');
    p.line(11, 11, 6, 6, '#756280', 1);
    p.line(12, 10, 17, 5, '#756280', 1);
    // 飘零枯黄落叶
    p.rect(5, 10, 2, 2, '#c99a5b');
    p.rect(16, 11, 2, 2, '#a87d4a');
    p.rect(7, 15, 2, 2, '#8c6842');
    p.rect(15, 16, 2, 2, '#c99a5b');
    p.stamp(6, 6, [
      '......g.......',
      '.eW..yGg..We..',
      'Wg.WyGggWg..W.',
      '.g..GGGg...g..',
      '..S.WWw..SS...',
      '..s.G..g.Ss...',
      '..S.G..g.S....',
      '...gG..Gg.....',
    ]);
  },

  // 22. 红符「绯红吸血」Vampiric Touch（4级）：晶莹锐利的雪白双吸血獠牙 + 猩红血滴
  death_vampiric_touch: (p) => {
    p.glow(11.5, 12, 9, '#ff2e55', 0.65);
    // 上颚红唇弧
    p.hline(5, 6, 14, '#b81d3a');
    p.hline(6, 7, 12, '#ff4d6d');
    // 左右尖锐白獠牙
    p.poly(
      [
        [6, 7],
        [10, 7],
        [8, 15],
      ],
      '#ffffff',
    );
    p.poly(
      [
        [13, 7],
        [17, 7],
        [15, 15],
      ],
      '#ffffff',
    );
    // 牙尖滴落鲜红血珠
    p.circle(8, 17.5, 1.8, '#ff2449');
    p.circle(15, 17.5, 1.8, '#ff2449');
    p.px(7.5, 17, '#ffb3c0');
    p.stamp(6, 6, [
      'RppppRRppppR.',
      '.rIIpRrPIIr..',
      '..IIS..SII...',
      '..iIS..SiI...',
      '..iI....II...',
      '...I....I....',
      '...R....R....',
      '..Rp...Rp....',
      '...r....r....',
    ]);
  },

  // 钩镰弯刃围住将离体的魂火。
  death_hand_of_death: (p) => {
    p.glow(11, 12, 9, '#9870b1', 0.45);
    p.stamp(3, 3, [
      '.....gGGGyyyGg...',
      '...gGyiIIiSSSyG..',
      '..GyiSS....SSiIG.',
      '.GyS.........SiIG',
      '.gS...........SiG',
      '...............SG',
      '..............SSI',
      '.............SS..',
      '......T....SS....',
      '.....TtJ...e.....',
      '....TtTJ..eW.....',
      '....tTJ..eW......',
      '.....J..eW.......',
      '.......gW........',
    ]);
  },

  death_raise_vampires: (p) => {
    drawSummonPortrait(p, 'crimson_vampire', 'grave');
  },

  // 25. 祭符「彼岸献祭」Sacrifice（5级）：盛满炽血的祭坛圣杯 + 升腾的黄金苏生火凤
  death_sacrifice: (p) => {
    p.glow(11.5, 10, 10, '#ff4d6d', 0.62);
    // 祭坛黑金杯
    p.poly(
      [
        [6, 12],
        [17, 12],
        [14, 17],
        [9, 17],
      ],
      '#cfa75b',
    );
    p.hline(8, 19, 8, '#f0cc6e');
    p.vline(11.5, 17, 3, '#cfa75b');
    // 杯中升腾的血金生命之火
    p.poly(
      [
        [11.5, 3],
        [16, 10],
        [11.5, 13],
        [7, 10],
      ],
      '#ff4766',
    );
    p.diamond(11.5, 9, 2, 3.2, '#ffe894');
    p.px(11.5, 9, '#ffffff');
    p.stamp(6, 5, [
      '......R......',
      '.....Rp......',
      '...p.RPp.R...',
      '...PRpYPpR...',
      '...RPGYYR....',
      '.GggyYYyGGg..',
      '.YyyyGGyyyG..',
      '..gGuVVugG...',
      '....gYYg.....',
      '....GyyG.....',
      '..ggGyyGgg...',
    ]);
  },

  death_summon_ice_demon: (p) => {
    drawSummonPortrait(p, 'abyss_ice_demon', 'grave');
  },
};
