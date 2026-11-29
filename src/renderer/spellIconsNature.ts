/**
 * 自然系常规法术、固有术式与双修恶魔召唤的 24×24 像素图标
 * 母题：妖怪之山、天狗团扇、磐岩、因幡幸运兔、白蛇、妖虫、古龙、16 种独一无二的妖怪与元素召请徽章！
 */

import type { SpellIconDrawFn } from './spellIconCore';
import { DEATH_SPELL_ICON_DRAWERS } from './spellIconsDeath';

export const NATURE_SPELL_ICON_DRAWERS: Record<string, SpellIconDrawFn> = {
  nature_summon_imp: (p) => {
    p.glow(12, 12, 8, '#c34e85', 0.5);
    p.poly([[3, 6], [10, 10], [11, 17], [7, 13], [4, 14]], '#b8486b');
    p.poly([[20, 6], [13, 10], [12, 17], [16, 13], [19, 14]], '#b8486b');
    p.diamond(11.5, 12, 3, 4, '#61263c');
    p.symPx(10, 11, '#ffe099');
  },
  nature_summon_cerberus: (p) => {
    p.glow(12, 12, 9, '#d66339', 0.55);
    p.poly([[4, 5], [11, 9], [14, 17], [9, 14]], '#963f50');
    p.poly([[11, 3], [16, 7], [14, 17], [11, 12]], '#ee7950');
    p.poly([[20, 5], [19, 12], [14, 17], [15, 10]], '#843750');
    p.ellipse(12, 16, 4, 3, '#32283d');
    p.line(9, 16, 6, 17, '#efa958');
    p.px(10, 15, '#fff0ba');
  },
  nature_summon_ice_demon: DEATH_SPELL_ICON_DRAWERS.death_summon_ice_demon,
  nature_summon_venom_spawn: (p) => {
    p.glow(12, 13, 9, '#74ce68', 0.52);
    p.poly([[12, 3], [18, 13], [6, 13]], '#74c459');
    p.ellipse(12, 14, 6, 5, '#74c459');
    p.ellipse(10, 12, 1.5, 2, '#d6f39a');
    p.circle(18, 18, 1.5, '#b3ef70');
  },
  nature_summon_devil: (p) => {
    p.glow(12, 12, 9, '#c94e9e', 0.6);
    p.poly([[4, 3], [7, 7], [11, 9], [9, 12], [5, 9]], '#e9b27c');
    p.poly([[19, 3], [16, 7], [12, 9], [14, 12], [18, 9]], '#e9b27c');
    p.diamond(11.5, 13, 7, 7, '#692851');
    p.ellipse(11.5, 12, 4.5, 2, '#ed7493');
    p.vline(12, 10, 5, '#321334');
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
  },

  // 3. 岩符「磐岩灵肤」Stoneskin：厚重六角磐岩护盾 + 翠绿苔藓纹
  nature_stoneskin: (p) => {
    p.glow(11.5, 11.5, 8, '#a69880', 0.42);
    p.poly(
      [
        [11.5, 4],
        [18, 7],
        [19, 15],
        [11.5, 20],
        [4, 15],
        [5, 7],
      ],
      '#8f8a82',
    );
    p.poly(
      [
        [11.5, 6],
        [16, 8],
        [16, 14],
        [11.5, 18],
        [7, 14],
        [7, 8],
      ],
      '#b8b2a6',
    );
    // 岩石硬棱裂纹与绿苔
    p.line(8, 9, 12, 12, '#4d4a44', 1);
    p.line(12, 12, 15, 10, '#4d4a44', 1);
    p.rect(7, 6, 4, 2, '#5ee39a');
  },

  // 4. 妖符「召请·妖精」Summon Sprite：晶莹青碧四瓣蝴蝶妖精翼 + 金光妖精核
  nature_summon_sprite: (p) => {
    p.glow(11.5, 11.5, 9, '#7ef5e0', 0.6);
    p.ellipse(7, 9, 3.8, 3.2, '#9cf5ff');
    p.ellipse(16, 9, 3.8, 3.2, '#9cf5ff');
    p.ellipse(8, 14.5, 2.8, 2.6, '#6be6a8');
    p.ellipse(15, 14.5, 2.8, 2.6, '#6be6a8');
    p.circle(11.5, 11.5, 2.2, '#ffe885');
    p.px(11.5, 11.5, '#ffffff');
  },

  // 5. 兽符「召请·白狼」Summon Wolf：昂首嗥月的雪白狼首侧影 + 锐利金眸
  nature_summon_wolf: (p) => {
    p.glow(11.5, 11, 9, '#c2e8ff', 0.5);
    // 狼耳与银白狼头
    p.poly(
      [
        [7, 5],
        [10, 9],
        [6, 10],
      ],
      '#e8f2ff',
    );
    p.poly(
      [
        [13, 5],
        [15, 9],
        [11, 9],
      ],
      '#cfdcf0',
    );
    p.poly(
      [
        [6, 9],
        [16, 9],
        [19, 13],
        [15, 16],
        [11, 19],
        [6, 16],
      ],
      '#f2f7ff',
    );
    p.px(13, 11, '#ffcf40');
    p.px(18, 13, '#262b38');
    p.line(13, 15, 17, 15, '#7c8ca8', 1);
  },

  // 6. 福符「召请·童子」Summon Leprechaun：吉祥红和服座敷童子剪影 + 幸运金币
  nature_summon_leprechaun: (p) => {
    p.glow(11.5, 11.5, 9, '#ffe066', 0.55);
    // 齐刘海童子头
    p.circle(11.5, 8, 3.5, '#fff0d9');
    p.rect(8, 5, 7, 3, '#2b202e');
    p.px(10, 8.5, '#2b202e');
    p.px(13, 8.5, '#2b202e');
    // 朱红和服
    p.poly(
      [
        [7, 12],
        [16, 12],
        [17, 19],
        [6, 19],
      ],
      '#e64c65',
    );
    p.hline(8, 15, 8, '#ffe066');
    p.circle(17.5, 7.5, 2, '#ffe066');
  },

  // 7. 步符「山林履平」Terrain Walk：踩过绿叶与泥沼无痕的羽翼轻履
  nature_terrain_walk: (p) => {
    p.glow(11.5, 12, 8, '#6bf5a8', 0.48);
    // 羽翼飞靴
    p.poly(
      [
        [6, 7],
        [11, 7],
        [11, 14],
        [18, 14],
        [18, 17],
        [6, 17],
      ],
      '#46b878',
    );
    p.hline(6, 17, 12, '#e8c474');
    // 靴踝小羽翼
    p.poly(
      [
        [6, 11],
        [3, 8],
        [4, 13],
      ],
      '#ffffff',
    );
    p.hline(4, 19, 16, '#8ce89f');
  },

  // 8. 运符「因幡鸿运」Fortune：纯白长耳幸运兔剪影 + 翡翠四叶幸运草
  nature_fortune: (p) => {
    p.glow(11.5, 11.5, 9, '#9cf58c', 0.58);
    // 四叶幸运草
    p.circle(9.5, 9.5, 2.8, '#52e685');
    p.circle(13.5, 9.5, 2.8, '#52e685');
    p.circle(9.5, 13.5, 2.8, '#38c468');
    p.circle(13.5, 13.5, 2.8, '#38c468');
    p.vline(11.5, 14, 6, '#2b9c52');
    // 中央幸运金星
    p.sparkle(11.5, 11.5, '#ffe885', 2);
  },

  // 9. 力符「鬼王巨力」Giant Strength：高举爆燃青金气浪的威猛大力巨拳
  nature_giant_strength: (p) => {
    p.glow(11.5, 11, 9, '#ffae42', 0.55);
    // 粗壮臂膀与铁拳
    p.rect(8, 13, 6, 7, '#d98c4a');
    p.rect(6, 6, 11, 8, '#f2b872');
    p.hline(6, 9, 11, '#a85c28');
    p.vline(9, 6, 4, '#a85c28');
    p.vline(12, 6, 4, '#a85c28');
    p.vline(15, 6, 4, '#a85c28');
    // 力量上升翠光纹
    p.sparkle(18, 5, '#9cf58c', 1);
    p.sparkle(4, 6, '#ffe066', 1);
  },

  // 10. 沼符「泥沼陷地」Quicksand：旋转下陷的金褐流沙漩涡与冒泡泥坑
  nature_quicksand: (p) => {
    p.glow(11.5, 12.5, 9, '#e0b052', 0.55);
    p.ellipse(11.5, 13, 8.5, 5.2, '#b88232');
    p.ellipse(11.5, 13, 6.2, 3.6, '#e6b85c');
    p.ellipse(11.5, 13, 3.6, 2, '#6e4718');
    p.ellipse(11.5, 13, 1.8, 1, '#2b1808');
    // 飞扬沙粒
    p.px(6, 7, '#ffe082');
    p.px(16, 6, '#ffe082');
    p.px(11, 5, '#e6b85c');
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
  },

  // 12. 弓符「召请·灵弓」Summon Elf：碧绿竹叶弯弓 + 搭弦双发银羽灵箭
  nature_summon_elf: (p) => {
    p.glow(11.5, 11.5, 9, '#5ee69c', 0.52);
    // 翠竹弯弓
    p.line(7, 4, 4, 11.5, '#46cc7a', 2);
    p.line(4, 11.5, 7, 19, '#46cc7a', 2);
    p.vline(8, 5, 14, '#d9ffeb');
    // 双发并射光箭
    p.hline(7, 9.5, 11, '#ffe066');
    p.hline(7, 13.5, 11, '#ffffff');
    p.px(18, 9.5, '#ffffff');
    p.px(18, 13.5, '#ffe066');
  },

  // 13. 河符「召请·河童」Summon Satyr：头顶碧水碟盘的萌酷溪谷河童徽章
  nature_summon_satyr: (p) => {
    p.glow(11.5, 11.5, 9, '#52d992', 0.5);
    // 翠绿河童头
    p.circle(11.5, 12.5, 6, '#3eb874');
    // 标志性头顶水碟
    p.ellipse(11.5, 7, 4.8, 1.8, '#8ce8ff');
    p.ellipse(11.5, 7, 3, 1, '#dff9ff');
    // 圆眼与黄喙
    p.px(9, 11.5, '#122118');
    p.px(14, 11.5, '#122118');
    p.poly(
      [
        [9.5, 13.5],
        [13.5, 13.5],
        [11.5, 16],
      ],
      '#ffe066',
    );
  },

  // 14. 虎符「召请·白虎」Summon White Tiger：额头带黑“王”字的威严雪山白虎面
  nature_summon_white_tiger: (p) => {
    p.glow(11.5, 11.5, 9, '#a8e8ff', 0.55);
    p.circle(7, 7, 2.2, '#e8f5ff');
    p.circle(16, 7, 2.2, '#e8f5ff');
    p.circle(11.5, 12, 6, '#ffffff');
    // 额头王字虎纹
    p.hline(9.5, 8, 4, '#24304a');
    p.vline(11.5, 8, 3, '#24304a');
    p.hline(10, 10, 3, '#24304a');
    // 苍蓝虎目与黑纹
    p.px(9, 12, '#47b8ff');
    p.px(14, 12, '#47b8ff');
    p.px(11.5, 14, '#ff7a90');
    p.hline(6, 13, 2, '#3d4c6e');
    p.hline(16, 13, 2, '#3d4c6e');
  },

  // 15. 虫符「妖虫乱舞」Wasp Swarm：黑黄条纹疾飞毒蜂群 + 闪光虫翼
  nature_wasp_swarm: (p) => {
    p.glow(11.5, 11.5, 9, '#ffe047', 0.55);
    // 主大黄蜂
    p.ellipse(10.5, 8.5, 3, 2, '#dff9ff');
    p.ellipse(14.5, 8.5, 3, 2, '#dff9ff');
    p.ellipse(12, 13, 4.5, 3, '#ffe047');
    p.vline(10.5, 10.5, 5, '#1f1810');
    p.vline(13, 10.5, 5, '#1f1810');
    p.px(17, 13, '#ffffff');
    // 伴飞小蜂
    p.rect(5, 16, 3, 2, '#ffe047');
    p.rect(5, 6, 3, 2, '#ffae33');
  },

  // 16. 绝魔「无魔绝域」Anti-Magic：深翠法阵盾上压印巨型紫金封魔绝印
  nature_anti_magic: (p) => {
    p.glow(11.5, 11.5, 10, '#a86bff', 0.58);
    p.ring(11.5, 11.5, 7.6, '#52e698', 1.6);
    p.circle(11.5, 11.5, 5.5, '#1f1436');
    // 粗犷禁魔封叉
    p.line(6, 6, 17, 17, '#e678ff', 2);
    p.line(17, 6, 6, 17, '#ffffff', 2);
  },

  // 17. 暴风「鸦风骤起」Mass Speed（全军）：狂啸旋转的翡翠龙卷飓风 + 飞舞红枫叶
  nature_mass_speed: (p) => {
    p.massAura('#5ee69c', '#ffffff');
    p.hline(5, 6, 14, '#b8ffd9');
    p.hline(6, 9, 12, '#6bf5a8');
    p.hline(8, 12, 9, '#3cc97d');
    p.hline(9, 15, 6, '#6bf5a8');
    p.hline(10, 18, 4, '#ffffff');
    // 卷入风暴的枫叶
    p.rect(4, 11, 2, 2, '#ff5c66');
    p.rect(17, 13, 2, 2, '#ff5c66');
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
  },

  // 19. 风符「召请·风精」Summon Air Elemental：旋风凝聚的青白元素灵核与双翼涡流
  nature_summon_air_elemental: (p) => {
    p.glow(11.5, 11.5, 10, '#9cecff', 0.65);
    p.ring(11.5, 11.5, 7.4, '#8ce8ff', 1.2);
    p.ellipse(11.5, 11.5, 5, 2.5, '#ffffff');
    p.ellipse(11.5, 11.5, 2.5, 5, '#c2f7ff');
    p.px(10, 10.5, '#18385c');
    p.px(13, 10.5, '#18385c');
  },

  // 20. 土符「召请·土精」Summon Earth Elemental：褐金巨岩块砌成的刚毅元素巨人首
  nature_summon_earth_elemental: (p) => {
    p.glow(11.5, 11.5, 9, '#d9a452', 0.5);
    p.poly(
      [
        [6, 6],
        [17, 5],
        [19, 13],
        [15, 19],
        [7, 19],
        [4, 12],
      ],
      '#9c7a4c',
    );
    p.poly(
      [
        [7, 7],
        [16, 7],
        [17, 13],
        [13, 17],
        [8, 17],
        [6, 12],
      ],
      '#c9a168',
    );
    // 发光金晶双眼
    p.rect(8, 10, 2, 2, '#ffe885');
    p.rect(13, 10, 2, 2, '#ffe885');
    p.hline(9, 15, 6, '#594122');
  },

  // 21. 火符「召请·火精」Summon Fire Elemental：跃动火冠的熔火精魂面孔
  nature_summon_fire_elemental: (p) => {
    p.glow(11.5, 11.5, 10, '#ff5c26', 0.7);
    p.poly(
      [
        [6, 18],
        [5, 10],
        [8, 4],
        [11.5, 8],
        [14.5, 3],
        [18, 10],
        [17, 18],
      ],
      '#ff4d1a',
    );
    p.circle(11.5, 13, 4.5, '#ffb833');
    p.rect(9, 11.5, 2, 2, '#ffffff');
    p.rect(13, 11.5, 2, 2, '#ffffff');
  },

  // 22. 水符「召请·水精」Summon Water Elemental：晶莹涌动的海蓝水滴灵体与浪冠
  nature_summon_water_elemental: (p) => {
    p.glow(11.5, 12, 10, '#47b8ff', 0.62);
    p.poly(
      [
        [11.5, 3],
        [18, 13],
        [15, 19],
        [8, 19],
        [5, 13],
      ],
      '#3694e6',
    );
    p.circle(11.5, 13.5, 4.5, '#70d4ff');
    p.px(9.5, 12.5, '#ffffff');
    p.px(13.5, 12.5, '#ffffff');
    p.px(11.5, 8, '#dff9ff');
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
  },

  // 24. 御蛇「群蛇先击」Mass Snake Strike（4级全军）：双尾交缠跃击的双白神蛇
  nature_mass_snake_strike: (p) => {
    p.massAura('#8ce8d0', '#ffffff');
    // 左白蛇
    p.line(7, 18, 5, 11, '#c2f5e8', 2);
    p.line(5, 11, 9, 6, '#ffffff', 2);
    p.px(9, 5, '#ff4d6d');
    // 右青蛇
    p.line(16, 18, 18, 11, '#6bf5a8', 2);
    p.line(18, 11, 14, 6, '#d9ffeb', 2);
    p.px(14, 5, '#ff4d6d');
    p.sparkle(11.5, 12, '#ffe066', 1);
  },

  // 25. 天狗「召请·天狗」Summon Griffin（4级）：戴红兜巾展黑羽翼的鸦天狗雕徽
  nature_summon_griffin: (p) => {
    p.glow(11.5, 11.5, 10, '#f5c258', 0.58);
    // 展开双羽翼
    p.poly(
      [
        [10, 13],
        [3, 7],
        [4, 14],
        [9, 16],
      ],
      '#2c3042',
    );
    p.poly(
      [
        [13, 13],
        [20, 7],
        [19, 14],
        [14, 16],
      ],
      '#2c3042',
    );
    p.line(4, 9, 9, 13, '#f5c258', 1);
    p.line(19, 9, 14, 13, '#f5c258', 1);
    // 鸦首与红兜巾
    p.circle(11.5, 10.5, 3.2, '#f5f2eb');
    p.rect(10, 6, 3, 2, '#e63956');
    p.poly(
      [
        [11.5, 11],
        [15, 12],
        [11.5, 13.5],
      ],
      '#ffe066',
    );
  },

  // 26. 圣兽「召请·白泽」Summon Unicorn（4级）：额生螺旋金角与碧玉角冠的圣林白泽
  nature_summon_unicorn: (p) => {
    p.glow(11.5, 11, 10, '#9cf5e0', 0.62);
    // 闪烁圣角
    p.line(13, 8, 19, 3, '#ffe885', 2);
    p.line(14, 7, 19, 3, '#ffffff', 1);
    // 白泽侧首与碧鬃
    p.poly(
      [
        [6, 18],
        [7, 9],
        [14, 8],
        [17, 13],
        [13, 15],
        [12, 18],
      ],
      '#f5fbff',
    );
    p.line(6, 10, 8, 17, '#70e8c8', 2);
    p.px(12, 10.5, '#3694e6');
  },

  // 27. 花符「召请·魔花」Summon Waspwort（4级）：璀璨金瓣太阳花盘与翠绿藤蔓魔花
  nature_summon_waspwort: (p) => {
    p.glow(11.5, 10.5, 9, '#ffe047', 0.6);
    p.vline(11.5, 14, 6, '#38b864');
    p.hline(8, 17, 7, '#52e685');
    // 放射向日葵花盘
    p.circle(11.5, 10, 5.6, '#ffcf33');
    p.circle(11.5, 10, 3.2, '#6e3a18');
    p.px(10.5, 9.5, '#ffe885');
    p.px(12.5, 9.5, '#ffe885');
    p.hline(10.5, 11.5, 3, '#ff4d6d');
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
  },

  // 29. 龙符「召请·飞龙」Summon Faerie Dragon（5级）：紫彩蝶翼与翠龙首的幻想妖精飞龙
  nature_summon_faerie_dragon: (p) => {
    p.glow(11.5, 11.5, 10, '#d98cff', 0.68);
    // 虹彩蝶形龙翼
    p.poly(
      [
        [10, 12],
        [3, 5],
        [4, 14],
        [9, 15],
      ],
      '#c778ff',
    );
    p.poly(
      [
        [13, 12],
        [20, 5],
        [19, 14],
        [14, 15],
      ],
      '#70e8e0',
    );
    // 龙躯与星光龙首
    p.ellipse(11.5, 12, 2.8, 5.2, '#e6ccff');
    p.px(10.5, 9, '#ffe866');
    p.px(12.5, 9, '#ffe866');
    p.sparkle(11.5, 4, '#ffffff', 1);
  },

  // 30. 虫王「召请·螳螂」Summon Mantis（5级）：高举双柄翠绿巨镰的山神巨螳螂
  nature_summon_mantis: (p) => {
    p.glow(11.5, 11.5, 10, '#52e67a', 0.65);
    // 两侧巨镰臂
    p.line(4, 11, 7, 5, '#7ef59c', 2);
    p.line(7, 5, 10, 9, '#ffffff', 1);
    p.line(19, 11, 16, 5, '#7ef59c', 2);
    p.line(16, 5, 13, 9, '#ffffff', 1);
    // 三角螳螂首与大复眼
    p.poly(
      [
        [8, 10],
        [15, 10],
        [11.5, 17],
      ],
      '#38b864',
    );
    p.circle(8.5, 11, 1.8, '#ffe066');
    p.circle(14.5, 11, 1.8, '#ffe066');
  },

  // 31. 不死「召请·凤翼」Summon Phoenix（5级）：沐浴蓬莱不灭神火的展翅烈焰凤凰！
  nature_summon_phoenix: (p) => {
    p.glow(11.5, 11, 11, '#ff6a26', 0.78);
    // 炽焰双凤翼
    p.poly(
      [
        [10, 12],
        [2, 6],
        [4, 13],
        [8, 16],
      ],
      '#ff471a',
    );
    p.poly(
      [
        [13, 12],
        [21, 6],
        [19, 13],
        [15, 16],
      ],
      '#ff471a',
    );
    p.line(4, 8, 10, 12, '#ffe066', 2);
    p.line(19, 8, 13, 12, '#ffe066', 2);
    // 凤首冠羽与长尾
    p.circle(11.5, 8.5, 2.8, '#fff29c');
    p.line(11.5, 6, 11.5, 3, '#ff471a', 1);
    p.poly(
      [
        [10, 13],
        [13, 13],
        [11.5, 20],
      ],
      '#ffae33',
    );
    p.px(11.5, 8, '#ffffff');
  },

  // 32. 固有术式·风符「妖怪山疾风」nature_haste：三道翠绿竹叶风刃弧
  nature_haste: (p) => {
    p.glow(11.5, 11.5, 9, '#5ee69c', 0.55);
    p.line(4, 8, 16, 5, '#7ef5b5', 2);
    p.line(6, 12, 19, 9, '#ffffff', 2);
    p.line(4, 16, 16, 14, '#38c474', 2);
    p.px(18, 14, '#ffe066');
  },
};
