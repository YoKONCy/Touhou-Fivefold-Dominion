/** 生命系法术图标。御札、神乐器与结界采用朱砂、白纸和旧金。 */

import type { SpellIconDrawFn, SpellIconPainter } from './spellIconCore';

/** 辅助：绘制生命系派系守护盾底胚 + 中央专属派系纹章 */
function drawWardShield(p: SpellIconPainter, rim: string, fill: string, core: string, isMass: boolean): void {
  p.glow(12, 12, 9, core, 0.45);
  if (isMass) {
    p.massAura(core, '#ffeab5');
    p.stamp(2, 4, [
      '.G...............G.',
      'YYG.............GYY',
      '.iI.............Ii.',
      '.Si.............iS.',
      '.IR.............RI.',
      '.Si.............iS.',
    ]);
  }
  p.poly([[4, 5], [9, 5], [12, 3], [15, 5], [19, 5], [18, 14], [15, 18], [12, 21], [6, 16]], rim);
  p.poly([[6, 6], [10, 6], [12, 5], [15, 6], [17, 6], [16, 14], [12, 18], [8, 15]], fill);
  p.line(5, 6, 6, 13, '#ffe4a1');
  p.line(7, 15, 12, 20, '#deb768');
  p.line(17, 14, 13, 19, '#755370');
  p.hline(7, 5, 3, '#fff0bc');
}

export const LIFE_SPELL_ICON_DRAWERS: Record<string, SpellIconDrawFn> = {
  shide_ward: p => {
    p.glow(12, 11, 8, '#d5a96a', 0.4);
    p.line(4, 19, 16, 5, '#a36c44', 3);
    p.line(5, 18, 16, 5, '#f0ca86');
    for (const [x,y] of [[8,8],[14,5]]) {
      p.poly([[x,y],[x+5,y+2],[x+2,y+5],[x+5,y+6],[x+2,y+11],[x,y+9],[x+1,y+7],[x-2,y+6]],'#ede8dd');
      p.line(x+1,y+1,x+4,y+2,'#cc5960');
    }
  },
  hundred_rend_slash: p => {
    p.glow(12,12,9,'#d66a63',0.45);
    for (const shift of [-3,1,5]) {
      p.poly([[3,16+shift],[8,14+shift],[15,8+shift],[21,3+shift],[17,10+shift],[9,16+shift]],'#e9c697');
      p.line(9,14+shift,17,8+shift,'#fff5d3');
    }
    p.sparkle(15,11,'#fff9e8',2);
  },
  kagura_wind_dance: p => {
    p.glow(13,10,8,'#9bd7be',0.45);
    p.line(6,20,15,8,'#cca355',2);
    for (const [x,y] of [[15,5],[11,8],[18,9]]) {
      p.circle(x,y,3,'#ae7537'); p.circle(x,y-1,2,'#ffd883'); p.hline(x-1,y+1,3,'#8d573c');
    }
    p.poly([[4,10],[9,11],[5,13],[10,14],[3,16],[6,13]],'#93d7c2');
  },
  kagura_encore_dance: p => {
    p.glow(12,12,9,'#df7494',0.5);
    p.ring(12,11,7,'#d59968'); p.line(7,6,12,4,'#fff0ac',2);
    p.poly([[13,2],[19,4],[15,8]],'#ffe297');
    p.stamp(7,8,['...YY.....','..YyyY....','.GyyGyG...','..YYGG....','..gGG.YY..','.....YyyY.','....GyyGyG','.....YYGG.','.....gGG..']);
    p.line(9,16,6,20,'#ee8a9c',2);
  },
  // 一刀斩开御札，刀镡与裂成两片的纸互相错开。
  life_soul_slash: (p) => {
    p.glow(12, 12, 9, '#dc925f', 0.48);
    p.stamp(3, 3, [
      '..giIII......IY...',
      '..gIRPI.....IYg...',
      '..gIPRI....IYg....',
      '..gIRPI...IYg.....',
      '..gIi....IYg......',
      '..gI....IYg...ii..',
      '..g....IYg...PIi..',
      '......IYg..RPRIi..',
      '..GG.IYg...IRPIi..',
      '..yyGYg....IRRIi..',
      '...GYgG....iiiiS..',
      '...eG.yG..........',
      '..eW...g..........',
      '.eW...............',
    ]);
  },
  // 斜悬的一对神社铃，红白绳在顶部打结。
  life_bell_bond: (p) => {
    p.glow(12, 12, 9, '#dc925f', 0.48);
    p.stamp(2, 3, [
      '........RPp.......',
      '.......RpPRRp.....',
      '.....Rp.rR..pR....',
      '....Rp.......R....',
      '....gG.......gg...',
      '...GyYg.....GyYG..',
      '..GYIYyg...GYIYyG.',
      '.GYIYGGg...yYyGGGg',
      '.YIYGGgg...YyyyGGg',
      '.yyGGggg...GyGggGg',
      '.gGGGGGg....gYYYYg',
      '.gYYYYYg.....g..g.',
      '..gg.gg.......G...',
      '....G.............',
    ]);
  },
  // 1. 愈符「灵札止痛」Bind Wound：交叉白布绷带 + 中央赤红灵札 + 翠绿止痛微光
  life_bind_wound: (p) => {
    p.glow(11.5, 11.5, 8, '#5ee69c', 0.45);
    p.line(5, 6, 18, 17, '#f5eedc', 2);
    p.line(18, 6, 5, 17, '#e6dcc5', 2);
    p.ofuda(9, 6, 6, 11, '#fffaf0', '#d93855');
    p.sparkle(18, 5, '#7ef5b5', 1);
    p.sparkle(5, 18, '#7ef5b5', 1);
    p.stamp(6, 7, [
      'iI..rRp..',
      '.iI.PRr..',
      '..iIPr..',
      '...YP...',
      '..grRG..',
      '.Ii.rRp.',
      'Ii...Pr.',
    ]);
    p.line(9, 5, 13, 5, '#fff9e6');
  },

  // 朝日从御币金镜的云托上升起。
  life_bless: (p) => {
    p.glow(11, 11, 9, '#ffbc58', 0.5);
    p.stamp(4, 4, [
      '.......G.......',
      '...G..GyG..G...',
      '....G..Y..G....',
      '..G..GyyyG..G..',
      '.....yYYyy.....',
      '.g..GYIYyyG..g.',
      '..G.GYyyGGg.G..',
      '....GyyyGGg....',
      '..g..GGGgg..g..',
      '.G..iiSGggg..G.',
      '...iIISii..ii..',
      '.Siii..SiIiSi..',
      '......SiIS.....',
    ]);
  },

  // 3. 祓符「御币清祓」Exorcism：倾斜木柄御币 + 层叠白纸垂 + 净化青光星点
  life_exorcism: (p) => {
    p.glow(13, 10, 9, '#9cf5ff', 0.45);
    p.line(5, 19, 13, 10, '#c48945', 2);
    // 左垂锯齿白纸垂
    p.rect(10, 4, 4, 3, '#ffffff');
    p.rect(8, 7, 4, 3, '#ebf4ff');
    p.rect(6, 10, 3, 3, '#d4e8ff');
    // 右垂锯齿白纸垂
    p.rect(14, 5, 4, 3, '#ffffff');
    p.rect(15, 8, 4, 3, '#ebf4ff');
    p.rect(16, 11, 3, 3, '#d4e8ff');
    p.rect(12, 8, 2, 2, '#e64c65');
    p.sparkle(6, 5, '#a8f5ff', 1);
    p.sparkle(18, 17, '#ffe680', 1);
    p.stamp(6, 4, [
      '.....ww.......',
      '....eyG.Ii....',
      '..iII.rR.Ii...',
      '..IC..pR..II..',
      '.SI....p..Ci..',
      'Si.....r...Si.',
      'iS.....r....S.',
    ]);
  },

  // 4. 言符「破邪真言」Holy Word：赤金悬浮真言宝珠 + 四方破邪符篆光柱
  life_holy_word: (p) => {
    p.glow(11.5, 11.5, 9, '#ff5c78', 0.55);
    p.vline(11, 3, 18, '#ffd466');
    p.vline(12, 3, 18, '#ffd466');
    p.circle(11.5, 11.5, 6, '#e63956');
    p.circle(11.5, 11.5, 4.2, '#ffe073');
    // 中心“破”字微雕符纹
    p.hline(9, 10, 6, '#ffffff');
    p.vline(11, 9, 6, '#ffffff');
    p.px(10, 13, '#ffffff');
    p.px(13, 13, '#ffffff');
    p.sparkle(5, 6, '#ffe680', 1);
    p.sparkle(18, 17, '#ffe680', 1);
    p.stamp(8, 7, [
      '..GyyG..',
      '.yRRYRG.',
      'GpYRRyRG',
      'GRRYyRRg',
      '.RYYYRRg',
      '.rRyRrG.',
      '..GyRG..',
      '...gg...',
    ]);
  },

  // 札片沿朱绳叠成胸甲，中央垂一条敕令。
  life_spiritual_armor: (p) => {
    p.glow(11, 11, 9, '#ffbc58', 0.5);
    p.stamp(4, 4, [
      '..gg.......gg..',
      '.GyGg.....gGyg.',
      '.GyysssssssyyG.',
      '.gyGiiiIiiGyGg.',
      'gGggggEIEggggGg',
      'GyyGyGIrIgyGyyG',
      '.gggWGIprGgggg.',
      '.GyGeGIrrGGGyG.',
      '..gggGIIIGggg..',
      '..GyygrrGyyyG..',
      '...gggGGgggg...',
      '....GyyGyyG....',
      '.....ggggg.....',
    ]);
  },

  // 6. 舟符「幽船渡水」Summon Ship（大地图）：月光碧波上的和风木舟与白帆
  life_summon_ship: (p) => {
    p.glow(11.5, 10, 8, '#7ad4ff', 0.45);
    // 白帆与桅杆
    p.vline(11, 4, 11, '#c48d48');
    p.poly(
      [
        [12, 4],
        [18, 11],
        [12, 13],
      ],
      '#fff8e6',
    );
    p.poly(
      [
        [10, 6],
        [6, 12],
        [10, 13],
      ],
      '#dceeff',
    );
    // 舟身
    p.poly(
      [
        [4, 14],
        [19, 14],
        [16, 18],
        [7, 18],
      ],
      '#b5763a',
    );
    p.hline(5, 15, 13, '#e8b36b');
    // 水波
    p.hline(3, 19, 17, '#4fa8e8');
    p.hline(5, 20, 12, '#9ce0ff');
    p.stamp(4, 6, [
      '.......e.......',
      '......eIi......',
      '.....eIISi.....',
      '....eIIiSii....',
      '...eIIiSiiSi...',
      '..eIIiSiiiSSI..',
      '......e........',
      'wWWWWWeWWWWWWw.',
      '.eEEeeeeeeWWg..',
      '..gWWWWWWWgw...',
    ]);
  },

  // 单面漆盾的火纹。
  life_chaos_ward: (p) => {
    drawWardShield(p, '#ed7c39', '#68293a', '#ff9d48', false);
    p.stamp(7, 7, [
      '.....o...',
      '...oFo...',
      '.F.FoO.F.',
      '.FoFOYoF.',
      '.FoOYOOF.',
      '..FOYooF.',
      '...oOF...',
    ]);
  },

  // 单面漆盾的骨面。
  life_death_ward: (p) => {
    drawWardShield(p, '#b089cf', '#493057', '#d9a9e2', false);
    p.stamp(7, 7, [
      '..iiii...',
      '.iIiiIi..',
      'iIiIiIII.',
      'iiVsIiVs.',
      '.iiSiIi..',
      '..iSiS...',
      '..iiSi...',
    ]);
  },

  // 9. 守符「不动如山」Defender：巍峨青金双峰岳山 + 底部坚盾基石
  life_defender: (p) => {
    p.glow(11.5, 12, 9, '#f0c869', 0.4);
    p.poly(
      [
        [3, 19],
        [11.5, 5],
        [20, 19],
      ],
      '#9da9c2',
    );
    p.poly(
      [
        [6, 19],
        [11.5, 9],
        [17, 19],
      ],
      '#69758f',
    );
    // 雪顶与金印
    p.poly(
      [
        [9.5, 8],
        [11.5, 5],
        [13.5, 8],
      ],
      '#ffffff',
    );
    p.hline(3, 19, 18, '#e8c46b');
    p.diamond(11.5, 14.5, 2.2, 2.2, '#ffe478');
    p.stamp(5, 6, [
      '......I.......',
      '.....cIi......',
      '....cBISi.....',
      '...BcBSSSi....',
      '..BcbSiBSSi...',
      '.bcbBSBSSSBc..',
      'bbb.IIIGGScBb.',
      '....iyGGgi....',
      '.....GygS.....',
    ]);
  },

  // 倾斜的净瓶将一滴翡翠甘露倒入掌心。
  life_heal: (p) => {
    p.glow(10, 12, 9, '#79dea7', 0.5);
    p.stamp(4, 3, [
      '..........ggg...',
      '.........GYIGg..',
      '.......iiGyGg...',
      '......iIIiS.....',
      '....tiIITtiS....',
      '...jttTttJjS....',
      '...jtTTtJjS.....',
      '....jttJjS......',
      '....JjJS........',
      '...T............',
      '..Tt......P.....',
      '.TtJ....EPPE..E.',
      '..J...eeEPPEee..',
      '.....WEEEEeeW...',
      '......WWWWW.....',
    ]);
  },

  // 内层朱砂八边结界从右下方透过外层金界。
  life_heavenly_shield: (p) => {
    p.glow(12, 12, 9, '#dc925f', 0.48);
    p.stamp(3, 3, [
      '....gGyyyyGGg.....',
      '...GYY.....yYG....',
      '..Gy....rRRRyyrr..',
      '.Gy...rRpppRYyppR.',
      'Gy...RpP....GY..pR',
      'yG..RpP.....GY...R',
      'yG..pR......GY...R',
      'yG..pR......GY...R',
      'Gg..Rp.....Gy....R',
      '.Gy..Rp...Gy....pR',
      '..Gy..Rp.Gy....pR.',
      '...GyyyyYG....pR..',
      '.....ggg.rRppRr...',
      '..........rrrr....',
    ]);
  },

  // 红线牵住斜襟的祭祀雏偶。
  life_martyr: (p) => {
    p.glow(12, 12, 8, '#f26a82', 0.45);
    p.line(3, 15, 7, 11, '#ef7f89');
    p.line(17, 9, 20, 6, '#ef7f89');
    p.stamp(5, 3, [
      '.....wwwww....',
      '....wiIIiw....',
      '....iIRRIi....',
      '.....iIIi.....',
      '..P...rg..p...',
      '.ppPpRYRrpR...',
      '..rRRRpYRR....',
      '....RppRr.....',
      '....rRRYr.....',
      '...RRpRYRR....',
      '..RpPRRYrRr...',
      '.RppRRYrrrrr..',
      'RRRRrYrrrrrrr.',
      '..ww....ww....',
    ]);
  },

  // 13. 乐符「神乐欢欣」Mirth：金色神社神乐舞铃 + 舞动红白丝带
  life_mirth: (p) => {
    p.glow(11.5, 10, 8, '#ffe066', 0.5);
    p.vline(11, 13, 7, '#a85c32');
    p.vline(12, 13, 7, '#d98c4a');
    // 三层金铃簇
    p.circle(11.5, 5.5, 2.2, '#ffe680');
    p.circle(8.5, 9, 2.2, '#f5c242');
    p.circle(14.5, 9, 2.2, '#f5c242');
    p.circle(11.5, 11.5, 2.4, '#fff2a6');
    // 飘带
    p.line(12, 15, 18, 18, '#ff4d6d', 1);
    p.line(11, 16, 6, 19, '#ffffff', 1);
    p.stamp(6, 5, [
      '.....rR....',
      '....Rpr....',
      '..G..G..G..',
      '.GyGGyGGyG.',
      '.yIGYYGYIG.',
      '..g..g..g..',
      '....GyG....',
      '...GyYyG...',
      '...gyGGg...',
      '....gGg....',
    ]);
  },

  // 单面漆盾的分枝双叶。
  life_nature_ward: (p) => {
    drawWardShield(p, '#79b65c', '#1e5342', '#a2df78', false);
    p.stamp(7, 7, [
      '.....aA..',
      '.aa.aAn..',
      'aAaNAaN..',
      '.aNaNn...',
      '..nNN..a.',
      '...N.aaA.',
      '...Nann..',
      '...N.....',
    ]);
  },

  // 单面漆盾的切面冰晶。
  life_order_ward: (p) => {
    drawWardShield(p, '#7daee1', '#293f72', '#8ccdf0', false);
    p.stamp(7, 7, [
      '....C....',
      '...Cic...',
      '..CccBc..',
      '.CcicBBc.',
      '..ciBBc..',
      '...cBc...',
      '....B....',
    ]);
  },

  // 天平两端的朱砂与白玉反向升降。
  life_retribution: (p) => {
    p.glow(12, 12, 9, '#dc925f', 0.48);
    p.stamp(3, 3, [
      '.........Y........',
      '........GYG.......',
      '........gGg.......',
      '...GyyyyGyGGGGgg..',
      '...y....GyG....g..',
      '..G.G...Gyg...g.g.',
      '..G.G...Gyg...g.g.',
      '.G...G..Gyg..g...g',
      '.G.RpG..Gyg..g..Ig',
      'GyyRyyG.Gyg.gyiiiyg',
      '.GyyyG..Gyg..GyyG.',
      '..ggg...Gyg...gg..',
      '.......gGyGg......',
      '......GyyyyyG.....',
      '.....ggggggggg....',
    ]);
  },

  // 斜置的竹笛悬着三束红流苏，笛孔留暗。
  life_song_of_peace: (p) => {
    p.glow(11, 12, 9, '#8eb5ba', 0.46);
    p.line(17, 13, 16, 16, '#ffdc8a');
    p.ellipse(15, 16, 1.5, 1, '#f4cb78');
    p.stamp(3, 4, [
      '.............gGg..',
      '...........GYeWG..',
      '.........GYYeWg...',
      '.......GYewWg.....',
      '.....GYYeWg.......',
      '...GYYkwG.........',
      '.GYYewG...........',
      'GyewGG............',
      '.wg..R............',
      '....RpR...........',
      '...RpRpR..........',
      '...p.R.p..........',
    ]);
  },

  // 18. 天甲「天界灵铠」Celestial Armor（全军）：带双圣翼的流光银金甲胄
  life_celestial_armor: (p) => {
    p.massAura('#ffe680', '#ffffff');
    // 两侧圣翼
    p.symPx(3, 8, '#ffffff');
    p.symPx(4, 7, '#ffffff');
    p.symPx(4, 9, '#d9efff');
    p.symPx(5, 8, '#d9efff');
    p.symPx(5, 10, '#a8d4ff');
    // 中央光铠
    p.poly(
      [
        [7, 6],
        [16, 6],
        [17, 13],
        [11.5, 19],
        [6, 13],
      ],
      '#ffe073',
    );
    p.poly(
      [
        [8, 7],
        [15, 7],
        [15, 12],
        [11.5, 17],
        [8, 12],
      ],
      '#fff9e6',
    );
    p.rect(11, 8, 2, 7, '#ff4d6d');
    p.hline(9, 11, 6, '#ff4d6d');
    p.stamp(5, 5, [
      'Ii...ggg...iI.',
      'SIi.gGyGg.iIS.',
      '.SiGYYiYYGiS..',
      '.iGyiIIiiyGS..',
      '..GyBiIBcyG...',
      '..GyccSciyG...',
      '...GiISIiG....',
      '...gGyiyGg....',
      '....gGyGg.....',
      '.....ggg......',
    ]);
  },

  // 19. 破邪「阴阳叱咤」Holy Shout（全敌）：扩散的朱金音波涟漪 + 中央阴阳太极核心
  life_holy_shout: (p) => {
    p.massAura('#ff5773', '#ffe680');
    p.ring(11.5, 11.5, 8.8, '#ff5c78', 1);
    p.ring(11.5, 11.5, 6.2, '#ffd466', 1.2);
    p.circle(11.5, 11.5, 3.8, '#ffffff');
    p.poly(
      [
        [11.5, 8],
        [15, 11.5],
        [11.5, 15],
      ],
      '#e63956',
    );
    p.px(10, 10, '#e63956');
    p.px(13, 13, '#ffffff');
    p.stamp(7, 7, [
      '...rRRp...',
      '..rRPpII..',
      '.rrRpIIII.',
      '.rpprIsII.',
      '.rIRrIIII.',
      '.rrrIIIIi.',
      '..rRIIIi..',
      '...RRii...',
    ]);
  },

  // 20. 大祝「八百万神祝」Mass Bless（全军）：灿烂十二道金光太阳轮 + 三枚齐飞神祝印
  life_mass_bless: (p) => {
    p.massAura('#ffe066', '#ffffff');
    p.circle(11.5, 11.5, 6.8, '#ffbe3b');
    p.circle(11.5, 11.5, 4.6, '#fff5b8');
    p.circle(11.5, 11.5, 2.4, '#ffffff');
    p.sparkle(5, 5, '#fff099', 2);
    p.sparkle(18, 5, '#fff099', 1);
    p.sparkle(18, 18, '#fff099', 2);
    p.sparkle(5, 18, '#fff099', 1);
    p.stamp(7, 6, [
      '....gGg....',
      '...GYYYg...',
      '..GyYIYyG..',
      '...GyyyG...',
      '....Gyg....',
      '.ir..G..iI.',
      '.IIi...iIS.',
      '.iRr.i.IPi.',
      '.iIi.Ii.i..',
      '....IRi....',
      '....Si.....',
    ]);
  },

  // 21. 大愈「常世甘露」Mass Healing（全军）：三股喷涌翠白灵泉 + 金色莲台
  life_mass_healing: (p) => {
    p.massAura('#5ee69c', '#d9ffeb');
    // 莲花托盘
    p.poly(
      [
        [5, 17],
        [18, 17],
        [15, 20],
        [8, 20],
      ],
      '#f5d47a',
    );
    // 涌泉三柱
    p.rect(10, 6, 4, 11, '#7ef5b5');
    p.rect(11, 5, 2, 12, '#ffffff');
    p.line(10, 8, 6, 13, '#52d992', 1);
    p.line(13, 8, 17, 13, '#52d992', 1);
    p.sparkle(6, 8, '#b8ffd9', 1);
    p.sparkle(17, 8, '#b8ffd9', 1);
    p.stamp(5, 8, [
      '.....T......',
      '..T..TJ..T..',
      '.tT..Tt..Tt.',
      '.JT.JTtJ.TJ.',
      '.jtJjTtJJtj.',
      '...j.Jj.j...',
      'yYy..t..yYy.',
      '.gYyyYyyYg..',
      '..gGyyyGg...',
      '....GGG.....',
    ]);
  },

  // 22. 生符「生生不息」Regeneration：环绕红心的常青绿藤与萌发双芽
  life_regeneration: (p) => {
    p.glow(11.5, 11.5, 9, '#52e685', 0.48);
    // 中心生命之心
    p.circle(9.5, 10, 2.8, '#ff5c78');
    p.circle(13.5, 10, 2.8, '#ff5c78');
    p.poly(
      [
        [7, 11],
        [16, 11],
        [11.5, 17],
      ],
      '#e63956',
    );
    // 缠绕生机绿藤
    p.ring(11.5, 12, 7.6, '#4be08a', 1);
    p.rect(16, 5, 3, 2, '#9cf5b8');
    p.rect(5, 17, 3, 2, '#9cf5b8');
    p.stamp(6, 6, [
      '..Rp...pp...',
      '.RPPp.pPpR..',
      'RPPPpPpRRr..',
      'RpPppRRRrr..',
      '.RppRRrrr...',
      '..RRRrrNaa..',
      '...RrrNaN...',
      '....rNN.....',
    ]);
  },

  // 双札护持的火纹。
  life_mass_chaos_ward: (p) => {
    drawWardShield(p, '#ed7c39', '#68293a', '#ff9d48', true);
    p.stamp(7, 7, [
      '.....o...',
      '...oFo...',
      '.F.FoO.F.',
      '.FoFOYoF.',
      '.FoOYOOF.',
      '..FOYooF.',
      '...oOF...',
    ]);
  },

  // 双札护持的骨面。
  life_mass_death_ward: (p) => {
    drawWardShield(p, '#b089cf', '#493057', '#d9a9e2', true);
    p.stamp(7, 7, [
      '..iiii...',
      '.iIiiIi..',
      'iIiIiIII.',
      'iiVsIiVs.',
      '.iiSiIi..',
      '..iSiS...',
      '..iiSi...',
    ]);
  },

  // 双御币向外挥动，折纸垂在空中交错。
  life_mass_exorcism: (p) => {
    p.massAura('#a4dacf', '#ffe7ab');
    p.stamp(3, 4, [
      '..iI.......Ii.....',
      '.iIii.....iiIi....',
      '.IS.iI...Ii.SI....',
      'Si...iI.Ii...iS...',
      '..Si..RpR..iS.....',
      '....eRgGgRe.......',
      '.....WeeWW........',
      '......eeW.........',
      '.....eW.WW........',
      '....eW...WW.......',
      '...eW.....We......',
      '..gY.......Yg.....',
    ]);
  },

  // 26. 大乐「百神狂欢」Mass Fervor（全军）：和风祭典朱金太鼓 + 双木鼓槌 + 欢腾星花
  life_mass_fervor: (p) => {
    p.massAura('#ff994d', '#ffe680');
    p.circle(11.5, 12, 6.2, '#b82c3f');
    p.circle(11.5, 12, 4.8, '#faf0d7');
    // 太鼓三巴纹点缀
    p.px(11, 9, '#d93855');
    p.px(9, 13, '#d93855');
    p.px(13, 13, '#d93855');
    // 交叉双鼓槌
    p.line(5, 5, 10, 10, '#f2c866', 1);
    p.line(18, 5, 13, 10, '#f2c866', 1);
    p.sparkle(11.5, 4, '#ffe680', 1);
    p.stamp(6, 6, [
      '..e.......e..',
      '...e.Iii.e...',
      '...gYIIYg....',
      '..GYIRrIYG...',
      '.GyIRPRIYg...',
      '.gyIRrrIyG...',
      '..GyIIiyG....',
      '...gGGGG.....',
      '...wRRrw.....',
      '...ggggg.....',
    ]);
  },

  // 双札护持的分枝双叶。
  life_mass_nature_ward: (p) => {
    drawWardShield(p, '#79b65c', '#1e5342', '#a2df78', true);
    p.stamp(7, 7, [
      '.....aA..',
      '.aa.aAn..',
      'aAaNAaN..',
      '.aNaNn...',
      '..nNN..a.',
      '...N.aaA.',
      '...Nann..',
      '...N.....',
    ]);
  },

  // 双札护持的切面冰晶。
  life_mass_order_ward: (p) => {
    drawWardShield(p, '#7daee1', '#293f72', '#8ccdf0', true);
    p.stamp(7, 7, [
      '....C....',
      '...Cic...',
      '..CccBc..',
      '.CcicBBc.',
      '..ciBBc..',
      '...cBc...',
      '....B....',
    ]);
  },

  // 29. 祈符「巫女祈祷」Prayer：绽放朱白圣洁八瓣莲华 + 上升金光祈愿柱
  life_prayer: (p) => {
    p.massAura('#ff9cb3', '#ffe680');
    p.rect(10, 3, 4, 10, '#ffe894', true);
    // 莲华花瓣
    p.poly(
      [
        [11.5, 6],
        [14.5, 14],
        [11.5, 17],
        [8.5, 14],
      ],
      '#fff5f8',
    );
    p.poly(
      [
        [5, 11],
        [10, 13],
        [9, 17],
        [6, 16],
      ],
      '#ff8da8',
    );
    p.poly(
      [
        [18, 11],
        [13, 13],
        [14, 17],
        [17, 16],
      ],
      '#ff8da8',
    );
    p.hline(6, 18, 12, '#f5d47a');
    p.sparkle(11.5, 4, '#ffffff', 2);
    p.stamp(5, 9, [
      '......Y......',
      '..P..YIY..P..',
      '.PpP.IYI.PpP.',
      '..ppPpPpPpp..',
      'r..pPpppPp..r',
      'RpPpPPRPPpPpR',
      '.RRRppppRRRr.',
      '..rRRGGGRr...',
      '....ggggg....',
    ]);
  },

  // 云间金鸟居和垂下的神光，门内留出朱日。
  life_divine_intervention: (p) => {
    p.massAura('#f4b854', '#fff5ce');
    p.stamp(2, 3, [
      '.....G........G.....',
      '...GGyyyGGGGyyyGG...',
      '..gGYYYYyyyyYYYYGg..',
      '.....gG......Gg.....',
      '..GyyyyGyyyyGyyyyG..',
      '...GGyGGGyyGGGyGG...',
      '.....YG.RppR.GY.....',
      '....iYG.RYYR.GYi....',
      '...iiYG..RR..GYii...',
      '..iI.Ig......gI.Ii..',
      '.iIS.YG..yy..GY.SIi.',
      '.iS..yG.YIIY.Gy..Si.',
      '....gYG.YIIY.GYg....',
      '...gGyG.YIIY.GyGg...',
      '..iIS...IYYI...SIi..',
    ]);
  },

  // 31. 神使「御神护命」Guardian Angel（5级）：金色头顶光环 + 展开六片雪白天使羽翼
  life_guardian_angel: (p) => {
    p.glow(11.5, 11, 10, '#fff2b3', 0.6);
    // 天使光环
    p.ellipse(11.5, 5, 5, 1.8, '#ffe066');
    p.ellipse(11.5, 5, 3, 0.8, '#3a1421');
    // 三层展开双翼
    p.poly(
      [
        [10, 11],
        [3, 7],
        [4, 13],
        [9, 15],
      ],
      '#ffffff',
    );
    p.poly(
      [
        [13, 11],
        [20, 7],
        [19, 13],
        [14, 15],
      ],
      '#ffffff',
    );
    p.poly(
      [
        [10, 14],
        [5, 15],
        [6, 19],
        [10, 17],
      ],
      '#d9ecff',
    );
    p.poly(
      [
        [13, 14],
        [18, 15],
        [17, 19],
        [13, 17],
      ],
      '#d9ecff',
    );
    // 中央护命核心
    p.diamond(11.5, 13, 2.5, 4.5, '#ffe073');
    p.px(11.5, 12.5, '#ffffff');
    p.stamp(4, 8, [
      'I..............I',
      'iIi....G.....iIi',
      '.iII..GyG..iIIS.',
      '..iIIiYYY.iIIS..',
      '..iSiIYYYIiSi...',
      '...iSiiGiiSi....',
      '....iiGyGii.....',
      '......gYg.......',
    ]);
  },

  // 32. 净域「常世净域」Sanctuary（5级）：博丽朱红大鸟居 + 绝对无敌澄蓝水晶穹顶
  life_sanctuary: (p) => {
    p.glow(11.5, 12, 10, '#9ceeff', 0.58);
    // 穹顶水晶弧
    p.ring(11.5, 13, 8.8, '#b8f2ff', 1.2);
    // 内部朱红鸟居
    p.hline(5, 8, 14, '#ff4d6d');
    p.hline(6, 9, 12, '#c92642');
    p.hline(7, 11, 10, '#ff4d6d');
    p.vline(8, 9, 10, '#e63956');
    p.vline(15, 9, 10, '#e63956');
    p.hline(4, 19, 16, '#ffe680');
    p.sparkle(11.5, 5, '#ffffff', 1);
    p.stamp(5, 7, [
      'RpppppppppppR.',
      '.rRRRRRRRRRr..',
      '...Rg...gR....',
      '..GyyyyyyG....',
      '...RY...YR....',
      '...RY...YR....',
      '...rG...Gr....',
      '...rG...Gr....',
    ]);
  },

  // 33. 固有术式·结界「博丽护身结界」life_ward：菱形朱金博丽御札盾
  life_ward: (p) => {
    p.glow(11.5, 11.5, 9, '#ff6680', 0.5);
    p.diamond(11.5, 11.5, 8, 8.5, '#ffe073');
    p.diamond(11.5, 11.5, 6.2, 6.6, '#d93855');
    p.ofuda(9.5, 7, 5, 9, '#fff9eb', '#e63956');
    p.stamp(7, 5, [
      '...iiiii...',
      '...IRRRI...',
      '...IRIRI...',
      '...IpRPI...',
      '...IPRRI...',
      '...IRpRI...',
      '...IRIRI...',
      '...IrrRI...',
      '...iIIiS...',
      '....iS.....',
    ]);
  },

  // 34. 固有术式·灵符「阴阳封魔弹」life_exorcism_orb：高速旋转的红白阴阳玉追踪弹
  life_exorcism_orb: (p) => {
    p.glow(12, 11.5, 9, '#ff4d6d', 0.6);
    p.line(3, 18, 9, 13, '#ffe073', 2);
    p.line(5, 20, 11, 15, '#ff6b84', 1);
    p.circle(13, 10, 6, '#ffe680');
    p.circle(13, 10, 5, '#ffffff');
    p.poly(
      [
        [13, 5],
        [18, 10],
        [13, 15],
      ],
      '#e63956',
    );
    p.circle(13, 7.8, 1.3, '#e63956');
    p.circle(13, 12.2, 1.3, '#ffffff');
    p.stamp(8, 5, [
      '....rrr....',
      '..rRppRIi..',
      '.rRPPRIIIi.',
      '.rRIRRIsIi.',
      '.rRRRIIIII.',
      '.rrrIIIiiS.',
      '..rRiiiiS..',
      '...rssSS...',
    ]);
  },

  // 35. 固有术式·苏生「博丽返魂苏生」life_resurrection：盛放金莲托举腾空的返魂朱雀灵光
  life_resurrection: (p) => {
    p.glow(11.5, 11, 10, '#ffe885', 0.65);
    p.vline(11, 4, 15, '#fff5b8');
    p.vline(12, 4, 15, '#fff5b8');
    p.poly(
      [
        [11.5, 4],
        [17, 10],
        [11.5, 12],
        [6, 10],
      ],
      '#ffffff',
    );
    p.poly(
      [
        [6, 16],
        [17, 16],
        [14, 20],
        [9, 20],
      ],
      '#ff5c78',
    );
    p.hline(7, 16, 10, '#ffe066');
    p.sparkle(5, 6, '#ffe680', 1);
    p.sparkle(18, 6, '#ffe680', 1);
    p.stamp(5, 6, [
      '.....R.....Y..',
      '....Rp...yY...',
      '.P..RppYyY..P.',
      '..PpPRYYG.pp..',
      '...RpPYypPR...',
      '....rRpYPR....',
      '.....rRyr.....',
      '..g..GyG..g...',
      '.GyGGYIYGGyG..',
      '..GyyyYyyyG...',
      '....gGGGg.....',
    ]);
  },
};
