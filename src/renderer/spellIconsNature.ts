/** 自然系法术图标。山林术式与召请共用翠绿法框。 */

import type { SpellIconDrawFn } from './spellIconCore';
import { drawSummonPortrait } from './spellSummonPortraits';

export const NATURE_SPELL_ICON_DRAWERS: Record<string, SpellIconDrawFn> = {
  nature_summon_imp: (p) => {
    drawSummonPortrait(p, 'koakuma_imp', 'pact');
  },
  nature_summon_cerberus: (p) => {
    drawSummonPortrait(p, 'hell_raven', 'pact');
  },
  nature_summon_ice_demon: (p) => {
    drawSummonPortrait(p, 'abyss_ice_demon', 'pact');
  },
  nature_summon_venom_spawn: (p) => {
    drawSummonPortrait(p, 'miasma_venom_youkai', 'pact');
  },
  nature_summon_devil: (p) => {
    drawSummonPortrait(p, 'abyss_gap_devil', 'pact');
  },
  // 1. 山符「秘境踏青」Pathfinding（大地图）：青葱山径与和风草鞋足迹
  nature_pathfinding: (p) => {
    p.glow(11.5, 11, 8, '#52e698', 0.45);
    p.poly(
      [
        [3, 18],
        [9, 7],
        [15, 18],
      ],
      '#2f8f5c',
    );
    p.poly(
      [
        [10, 18],
        [16, 9],
        [20, 18],
      ],
      '#46b876',
    );
    // 蜿蜒山间金光小径
    p.line(8, 18, 12, 13, '#ffe082', 2);
    p.line(12, 13, 15, 11, '#ffffff', 1);
    p.stamp(5, 7, [
      '...a........a..',
      '..aAn......aN..',
      '.aNnN.....aNaN.',
      'aNnnN....aNNnn.',
      '.nnnN..yy..Nn..',
      '...w.Gye...w...',
      '...GyEEg.......',
      '..gyEW.........',
      '.GyWW..........',
    ]);
  },

  // 2. 风符「天狗疾风」Speed：天狗赤红枫叶团扇 + 卷起翠风流线
  nature_speed: (p) => {
    p.glow(11.5, 11.5, 9, '#5ee69c', 0.55);
    // 团扇柄与红叶扇面
    p.line(5, 18, 10, 13, '#c48d46', 2);
    p.circle(13.5, 9.5, 5, '#d9384a');
    p.circle(13.5, 9.5, 3, '#ff6e7a');
    p.vline(13.5, 6, 7, '#ffe082');
    // 卷起疾风流线
    p.hline(4, 6, 6, '#9cf5c4');
    p.hline(12, 17, 8, '#7ef5b5');
    p.hline(14, 19, 5, '#ffffff');
    p.stamp(7, 4, [
      '...R..R.....',
      '.RpR..Rp.R..',
      '.RppRRppRp..',
      '..RpPpppR...',
      'RpPPRRpPPR..',
      '.RpppGpRR...',
      '..RRgGrr....',
      '...eG.......',
      '..eW........',
    ]);
  },

  // 宽窄不同的裂纹分开石板的向光面，苔藓只生在湿润的石缝。
  nature_stoneskin: (p) => {
    p.glow(12, 12, 9, '#7d9d76', 0.46);
    p.stamp(4, 4, [
      '....SSSiSSNa....',
      '..SSiiiiSNaNSS..',
      '.SiIiiiiNSiSSS..',
      'SiciiSiisSSSSSs.',
      'SiiiSsiSissSSSs.',
      'SiissiiisSSSSSs.',
      'SSSsiiissSSssSs.',
      '.SsssSSssSisSs..',
      '..SSsSSsSiSsS...',
      '...SSSsNNsSS....',
      '....SSNaNsS.....',
      '.....SnNss......',
      '......sss.......',
    ]);
  },

  nature_summon_sprite: (p) => {
    drawSummonPortrait(p, 'nature_sprite', 'grove');
  },

  nature_summon_wolf: (p) => {
    drawSummonPortrait(p, 'nature_white_wolf', 'grove');
  },

  nature_summon_leprechaun: (p) => {
    drawSummonPortrait(p, 'summon_leprechaun', 'grove');
  },

  // 草鞋的编绳和绿叶鞋翼在水洼上方掠过。
  nature_terrain_walk: (p) => {
    p.glow(12, 12, 9, '#6fb786', 0.54);
    p.stamp(3, 4, [
      '.....a..........',
      '....aAN..a......',
      '...aAN..aN......',
      '...Nn..aN.......',
      '....iIaN..Wg....',
      '....iISeeWyG....',
      '....iiSeeEyg....',
      '.....Siyeeeyg...',
      '.....WeEEyyYGg..',
      '.....gGeeeEeeGg.',
      '......gggggGGg..',
      '..tt............',
      '.....JJtt..tt...',
    ]);
  },

  // 因幡白兔衔着四叶草，粉耳从双叶间露出来。
  nature_fortune: (p) => {
    p.glow(11, 12, 9, '#81ca78', 0.53);
    p.stamp(4, 3, [
      '....iI..iI......',
      '....IpI.iPI.....',
      '....IpI.IPI.....',
      '....iIIIiI......',
      '...iIIIIii......',
      '..iIIIIRiI......',
      '.iIIIIIIIi......',
      '.SiIIIIie....a..',
      '..SiISiI..aAaNa.',
      '......iI...NaNa.',
      '..........aANNAa',
      '...........NNN..',
      '............N...',
    ]);
  },

  // 鬼拳从铜箍护腕前击出，指节有四块分明的亮面。
  nature_giant_strength: (p) => {
    p.glow(12, 11, 9, '#a79b56', 0.5);
    p.line(3, 12, 5, 8, '#7bca8c');
    p.line(17, 18, 20, 14, '#91db8a');
    p.stamp(4, 3, [
      '......ww..........',
      '....wEEEw.ww......',
      '...WYEeeWEEeWww...',
      '..WYEEeWEEeWEEeW..',
      '.WYEEeWEEeWEEeWeW.',
      '.WeeWwEEEwEEeWeeW.',
      '..WWw.eeWEEeWeeWw.',
      '....WeEEEeeWeeWw..',
      '...WWEEEEeEeeWw...',
      '..WweEEEeeeWWw....',
      '..w.GyyyGGWw......',
      '...GYYYyyG........',
      '..wWGGGGg.........',
      '.WeeWWw...........',
    ]);
  },

  // 一只靴子斜陷进泥眼，近处的泥浪遮住鞋尖。
  nature_quicksand: (p) => {
    p.glow(12, 14, 9, '#b9834f', 0.57);
    p.stamp(3, 4, [
      '........S.......',
      '.......SiiS.....',
      '......SiSIS.....',
      '......iIeGi.....',
      '.....WWEEg......',
      '.....Weew.......',
      '...gGyeewGGg....',
      '.gGyeeWWWeyyGg..',
      'gGyeewwwggGeyGg.',
      '.gEewwggGGeeGg..',
      '..gGyeeEEeGGg...',
      '....wggGGgw.....',
      '........w.......',
    ]);
  },

  // 11. 蛇符「白蛇迅击」Snake Strike：昂首吐信的守矢玉白灵蛇
  nature_snake_strike: (p) => {
    p.glow(11.5, 11.5, 9, '#9cf5d4', 0.55);
    // S形游动白蛇身
    p.line(6, 19, 14, 15, '#c2f0e6', 2);
    p.line(14, 15, 8, 11, '#e8fffb', 2);
    p.line(8, 11, 14, 7, '#ffffff', 2);
    // 蛇头与赤红信子
    p.circle(15, 7, 2.2, '#ffffff');
    p.px(15, 6.5, '#ff4766');
    p.line(17, 7, 20, 6, '#ff4766', 1);
    p.px(20, 8, '#ff4766');
    p.stamp(6, 5, [
      '.......iIIii...',
      '......iIIkIIRR.',
      '......SIiiS....',
      '.....SiiS......',
      '...iIIiS.......',
      '..iIIiS........',
      '.IIiS..........',
      '.IS....ii......',
      '..SiIIiiS......',
    ]);
  },

  nature_summon_elf: (p) => {
    drawSummonPortrait(p, 'nature_wind_ranger', 'grove');
  },

  nature_summon_satyr: (p) => {
    drawSummonPortrait(p, 'summon_satyr', 'grove');
  },

  nature_summon_white_tiger: (p) => {
    drawSummonPortrait(p, 'nature_tiger_spirit', 'grove');
  },

  // 一近两远的毒蜂分开飞行，近景毒蜂露出透明的翅脉和尾针。
  nature_wasp_swarm: (p) => {
    p.glow(11, 12, 9, '#b5a150', 0.47);
    p.stamp(3, 4, [
      '......iIC.......',
      '....iiCic.iI....',
      '....Icic.icI....',
      '....iScICicS....',
      '......wgGgG.....',
      '.II..GGkyYkYG...',
      '.ci.wyGkYykYGg..',
      '...GgGgkGGgg.e..',
      '..b.w.w..w......',
      '............iI..',
      '..........cIci..',
      '.........gkGg...',
      '........GygkY...',
      '..........g.....',
    ]);
  },

  // 翡翠八角结界的两个开口被交叠的金封条锁住。
  nature_anti_magic: (p) => {
    p.glow(12, 12, 9, '#53aa8e', 0.56);
    p.stamp(4, 4, [
      '.....aTtta......',
      '...aTTJjJtTa....',
      '..aTJ..U..JTa...',
      '.aTJ..uVu..JTa..',
      'aTJ..uv.Vu..JTa.',
      'TJ..uV.G.Vu..JT.',
      'tJ..V.GYg.V..Jt.',
      'tJ...GYkYG...Jt.',
      'tJ..GYYYGg...Jt.',
      '.tJGYG.Vu...Jt..',
      '.aGYG..V...Jta..',
      '..GgNJ....Jta...',
      '...naNJJJJta....',
      '.....naaaN......',
    ]);
  },

  // 鸦羽随绿色旋风盘升，两枚红叶提示风向。
  nature_mass_speed: (p) => {
    p.massAura('#4abc91', '#c4f2c5');
    p.stamp(3, 3, [
      '.........bbS....',
      '.......bbSSi....',
      '......bSSiB.....',
      '.....bBiSB......',
      '...bBciB........',
      '..BBBb..tTtt....',
      '......tTTtJJJ...',
      '...ttTTJ...Jtt..',
      '.tTTtJJ..JttTJ..',
      '.tJJ..JttTTtJ...',
      '..JttTTTtJJJ....',
      '....JJJ..tt.....',
      '..Rp...JtT......',
      '.RRr..tTt.......',
      '..r...JJ........',
    ]);
  },

  // 18. 净土「净土封冥」Necromancy Ward（全域）：被苍翠神藤牢牢封印的灰色墓碑
  nature_necromancy_ward: (p) => {
    p.massAura('#5ee69c', '#ffe885');
    // 墓碑轮廓
    p.rect(7, 7, 10, 12, '#7d859c');
    p.circle(11.5, 7.5, 4.8, '#7d859c');
    // 封印神藤十字与花苞
    p.line(6, 9, 17, 16, '#4be08a', 2);
    p.line(17, 9, 6, 16, '#4be08a', 2);
    p.sparkle(11.5, 12.5, '#ffe885', 2);
    p.stamp(6, 6, [
      '...SiiiiiS...',
      '..SiISSiiSS..',
      '..iSiISSiSS..',
      '..icSiSSSiS..',
      '.aN..iS.aN...',
      '..NaSSaNNSS..',
      '..SaNAaSSSS..',
      '..ananNssSS..',
      '.aAN..NNnnN..',
    ]);
  },

  caller_summon_air: p => drawSummonPortrait(p, 'summon_air_elemental', 'grove'),
  caller_summon_fire: p => drawSummonPortrait(p, 'summon_fire_elemental', 'grove'),
  caller_summon_water: p => drawSummonPortrait(p, 'summon_water_elemental', 'grove'),
  caller_summon_earth: p => drawSummonPortrait(p, 'summon_earth_elemental', 'grove'),
  caller_summon_waspwort: p => drawSummonPortrait(p, 'summon_waspwort', 'grove'),
  caller_summon_treant: p => {
    p.glow(12, 13, 9, '#79ad6c', 0.55);
    p.stamp(3, 2, ['.......aA........', '...aAAanNnaa.....', '..aANNnNNNNAa....',
      '.aNNananNnNNNAa..', '.annNNNnnNNNnAa..', '...nNnNyynNnn....', '...yy.yYy.yY.....',
      '....yyyyYYy......', '.....yGyyGy......', '.....yYYyYy......', '....yyYyyyYy.....', '..yyyYyy.yYyyy...']);
    p.ellipse(12, 19, 8, 2, '#70b898');
  },
  spirit_detonation: p => {
    p.glow(12, 12, 10, '#8df1c4', 0.8);
    p.ellipse(12, 13, 9, 5, '#609a7d');
    p.diamond(12, 12, 3, 8, '#67cda6');
    p.diamond(12, 12, 7, 2, '#c0ffe0');
    p.diamond(12, 12, 2, 4, '#fff2bd');
    for (const [x, y, color] of [[5, 7, '#a4d8f4'], [17, 4, '#f59375'], [18, 17, '#98bfff'], [6, 18, '#d3b776']] as const) p.sparkle(x, y, color, 1);
  },
  nature_summon_air_elemental: (p) => {
    drawSummonPortrait(p, 'summon_air_elemental', 'grove');
  },

  nature_summon_earth_elemental: (p) => {
    drawSummonPortrait(p, 'summon_earth_elemental', 'grove');
  },

  nature_summon_fire_elemental: (p) => {
    drawSummonPortrait(p, 'summon_fire_elemental', 'grove');
  },

  nature_summon_water_elemental: (p) => {
    drawSummonPortrait(p, 'summon_water_elemental', 'grove');
  },

  // 23. 鸿福「万福降临」Mass Fortune（4级全军）：天降漫天金光福星与巨型七彩幸运星
  nature_mass_fortune: (p) => {
    p.massAura('#ffe066', '#9cf5b8');
    p.diamond(11.5, 11.5, 6.2, 6.2, '#ffe066');
    p.diamond(11.5, 11.5, 3.6, 3.6, '#ffffff');
    p.sparkle(5, 5, '#7ef5b5', 1);
    p.sparkle(18, 5, '#7ef5b5', 1);
    p.sparkle(5, 18, '#ffe066', 1);
    p.sparkle(18, 18, '#ffe066', 1);
    p.stamp(6, 6, [
      '...a..gG...',
      '...AaGYy..a',
      'aa.NyYIYGaa',
      'ANNGYIYYGNA',
      '.aNGyyyGaN.',
      '..N.GyG.N..',
      '..Na.G.aN..',
      '.aAN...NaA.',
    ]);
  },

  // 双蛇一前一后探头，身体在下方交绞成结。
  nature_mass_snake_strike: (p) => {
    p.massAura('#77c99c', '#f1e5b2');
    p.stamp(3, 4, [
      '..iiIIi.....iIIi.',
      '.iIIRII..RiIIkII.',
      '.iIIIiS...iIIiiS.',
      '...iIS....SiS....',
      '....iIS..SiS.....',
      '.....iISSiS......',
      '.....SiIiS.......',
      '....SiiISiS......',
      '...iIiS..SiS.....',
      '...IS....iIS.....',
      '....SiIIIiS......',
    ]);
  },

  nature_summon_griffin: (p) => {
    drawSummonPortrait(p, 'nature_sky_eagle', 'grove');
  },

  nature_summon_unicorn: (p) => {
    drawSummonPortrait(p, 'nature_bai_ze', 'grove');
  },

  nature_summon_waspwort: (p) => {
    drawSummonPortrait(p, 'summon_waspwort', 'grove');
  },

  // 28. 龙力「古龙神力」Dragon Strength（5级）：昂首吐息青金神力的东方神龙剪影
  nature_dragon_strength: (p) => {
    p.glow(11.5, 11.5, 10, '#7ef5b5', 0.7);
    // 龙角
    p.line(8, 7, 5, 3, '#ffe066', 1);
    p.line(13, 7, 16, 3, '#ffe066', 1);
    // 威严龙首
    p.poly(
      [
        [6, 8],
        [16, 8],
        [18, 13],
        [14, 18],
        [8, 18],
        [5, 13],
      ],
      '#34b870',
    );
    p.poly(
      [
        [8, 10],
        [14, 10],
        [15, 15],
        [11.5, 17],
        [8, 15],
      ],
      '#8ce8a8',
    );
    // 燃金双目与龙须
    p.px(9, 11, '#ffe866');
    p.px(14, 11, '#ffe866');
    p.line(6, 15, 3, 18, '#ffe066', 1);
    p.line(17, 15, 20, 18, '#ffe066', 1);
    p.stamp(5, 4, [
      'g....g....g..G.',
      'yG..Gy...GY.GY.',
      '.GyGy....gYGy..',
      '..GNNtJJJNGG...',
      '.NataTtaaaNN...',
      'NAtNykNNNykaN..',
      '.NNtttJNNJJN...',
      '..nJIGyGyyI....',
      '...NGYYGygG....',
      '.Gg.JjgGg..gg..',
    ]);
  },

  nature_summon_faerie_dragon: (p) => {
    drawSummonPortrait(p, 'nature_faerie_spirit', 'grove');
  },

  nature_summon_mantis: (p) => {
    drawSummonPortrait(p, 'summon_mantis', 'grove');
  },

  nature_summon_phoenix: (p) => {
    drawSummonPortrait(p, 'nature_phoenix', 'grove');
  },

  // 三片竹叶沿弧线掠过，各有一根明亮的叶脉。
  nature_haste: (p) => {
    p.glow(12, 11, 9, '#46ba91', 0.47);
    p.stamp(3, 4, [
      '.............aA..',
      '..........aaAN...',
      '.....nnNaAAaN....',
      '...nNNaaNNn......',
      '..aANn.....tT....',
      '.Na.....ttTt.....',
      '....JttTTtJ......',
      '..JtTTtJJJ.......',
      '.tTtJ.......aA...',
      '.JJ......aaAN....',
      '....nNaaaAaN.....',
      '..nNaaANNn.......',
      '.aANNn...........',
    ]);
  },
};
