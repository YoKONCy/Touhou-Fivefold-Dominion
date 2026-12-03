/**
 * 秩序派系法术三段式文案表（28 术）
 */

import type { SpellCopyEntry } from './types';

export const ORDER_SPELL_COPY: Record<string, SpellCopyEntry> = {
  field_repair: {
    summary: '修复一队友军机械。',
    effect: '补回损毁的兵力，解除全部负面状态并补满弹药。',
    flavor: '扳手敲响，弹仓归位。',
  },
  emp_mine: {
    summary: '埋下一枚磁暴雷，可布在敌军脚下。',
    effect: '两格内有敌军时显形。布雷时不引爆。敌军每走一格，若占地碰到雷格或邻格便引爆并截停，飞行与瞬移只判落点。两格内敌军受雷伤，先手 −3 且无法反击，直到下次行动结束。每方最多六枚。',
    flavor: '林间响起一声细小的电鸣。',
  },
  deflector_wall: {
    summary: '沿相邻四格架起力场。',
    effect: '力场持续四轮。穿过它的敌方物理射击伤害减半，同方力场不叠加。部队可以自由穿行。',
    flavor: '弹道在光幕上折向夜空。',
  },
  heavy_industry_link: {
    summary: '接通全场友军机械。',
    effect: '三轮内攻击 +2、防御 +3、魔抗 +20 个百分点。重复施放刷新持续时间。',
    flavor: '隔着战场，指示灯依次亮起。',
  },
  module_overclock: {
    summary: '为全图任一队友军机械超频并充盾，无视遮挡。',
    effect: '三轮内移动力 +3，物理攻击和反击增伤 25%，无视 25% 防御。护盾由匠师兵力决定。',
    flavor: '安全阀打开，动力炉开始轰鸣。',
  },
  orbital_laser: {
    summary: '以友军机械为信标呼叫轨道炮击。',
    effect: '以任意友军机械周围两格内的一格为中心，对一格半径内的敌军造成魔法伤害。',
    flavor: '月面传回了锁定信号。',
  },
  order_raise_platform: {
    summary: '让目标格及周围一圈升为高台。',
    effect: '可隔障在敌我脚下起台，持续至战斗结束。水面可升为通路，已有高台与高耸障碍保持原高。',
  },
  order_absolute_zero: {
    summary: '让一片战场骤然凝霜。',
    effect: '对目标格及周围 2 格内的敌军造成寒冰魔法伤害。每队各有 45% 概率冰冻 1 回合，跳过下次行动。',
  },
  order_yesterday_anchor: {
    summary: '记下友军此刻的位置。',
    effect: '目标下次主动攻击或防御结束后回到记录点。移动、施法、等待、饮药及反击均保留坐标。若原位无法容纳整个单位，则留在现处，坐标消失。',
  },
  order_rift_mirror: {
    summary: '在空地立起一面全队可用的折镜。',
    effect: '持续 2 轮，全队可不限次数借镜施放单体直射伤害法术。射程和视线优先从镜面计算，镜面打不到时从施法者原位判定。每方可维持一面。',
  },
  order_blur: {
    summary: '令身形如蜃气般虚实难辨的幻术。',
    effect: '使一名友军受到的远程伤害降低 35%，并显著提升擦弹闪避率。',
  },
  order_dispel: {
    summary: '拨动星律洗去附魔的解咒术。',
    effect: '清除任意单个单位身上的全部正面与负面法术效果，不解除剧毒与瘴疫。',
  },
  order_displacement: {
    summary: '折迭空间边界的斥退术式。',
    effect: '将一名敌军沿远离施法者的方向击退 2 格。',
  },
  order_magic_fist: {
    summary: '隔空凝形的无形念力重击。',
    effect: '对视线内一名敌军造成直接魔法冲击伤害。',
  },
  order_precision: {
    summary: '以天眼锁定弹道的精准加持。',
    effect: '使一名具备远程能力的友军远程攻击提升 25%，并获得精准射击与无视普通障碍特技。',
  },
  order_visions: {
    summary: '洞穿虚实的月都千里慧眼。',
    effect: '仅限战略大地图使用，探查目标敌军的兵力编成与英雄技能。',
  },
  order_cowardice: {
    summary: '动摇敌方胆魄的威慑幻瞳。',
    effect: '使一名活体敌军陷入胆怯 3 回合，无法主动攻击总生命值高于自身的单位。',
  },
  order_create_illusion: {
    summary: '折射蜃楼光影的造像幻术。',
    effect: '以目标兵种为原型造出己方幻象，难度取决于单兵的阶位和生命上限。同类幻象合队，幻象本身无法复制。',
  },
  order_flight: {
    summary: '挣脱大地束缚的浮游秘术。',
    effect: '赋予一名友军飞行特技，无视地形障碍直至战斗结束。',
    flavor: '“在幻想乡里，能飞不过是出门散步的基本礼仪。”',
  },
  order_ice_bolt: {
    summary: '凝霜成枪的极寒贯刺魔法。',
    effect: '对视线内一名敌军造成高额寒冰魔法伤害。',
  },
  order_power_drain: {
    summary: '截断灵脉回流的枯竭咒印。',
    effect: '使一名敌方施法者此后施放任意法术的灵力消耗翻倍。',
  },
  order_slow: {
    summary: '拨慢周身表盘的时滞术式。',
    effect: '使一名敌军的移动力与先手主动性各降低 50%，持续 4 回合。',
    flavor: '“慢半拍的时间，足够把整套银刃摆好角度。”',
  },
  order_steal_enchantment: {
    summary: '顺手牵羊的窃法秘技。',
    effect: '夺取一名敌军身上的有益法术增益，随机转移给一名己方友军。',
    flavor: '“只是借来参考一下，等我研究完就会还的。”',
  },
  order_banish: {
    summary: '撕裂境界裂隙的放逐禁术。',
    effect: '无视遮挡。对普通敌军造成 0.35 倍伤害，对幻象造成 9.8 倍，对普通召唤物造成 3.4 倍，对死亡阵营召唤物和招魂部队造成 3.8 倍。',
  },
  order_forgetfulness: {
    summary: '令射手忘却弹幕技艺的遗忘术。',
    effect: '封印一名敌方远程单位的射击能力，使其在本场战斗中无法射击或远程回击。',
  },
  order_mass_blur: {
    summary: '覆盖全阵的蜃楼迷雾。',
    effect: '使全队非魔免友军获得远程减伤与高额擦弹率加成。',
  },
  order_mass_dispel: {
    summary: '重启全场灵律的归零大咒。',
    effect: '清除场上敌我全体单位的一切正负面法术效果，不解除剧毒与瘴疫。',
  },
  order_mass_precision: {
    summary: '笼罩全军的星瞳狙定。',
    effect: '使全体远程友军远程攻击提升 25%，并获得精准射击与无视障碍特技。',
  },
  order_teleport: {
    summary: '贯通两点的空间隙间传送。',
    effect: '先选一名己方友军、再选目标空地，将其瞬间传送至指定格位。',
    flavor: '“脚下忽然裂开一条缝隙时，最好别低头往里看。”',
  },
  order_town_gate: {
    summary: '直通据点的归乡隙间。',
    effect: '仅限战略大地图使用，将英雄与部队传送回最近的己方城镇。',
  },
  order_berserk: {
    summary: '扰乱心智的月狂赤瞳。',
    effect: '使一名活体敌军陷入狂暴，轮到行动时不分敌我攻击最近单位。',
    flavor: '“盯着满月看太久，连身旁的同伴也会显得格外刺眼。”',
  },
  order_blind: {
    summary: '以深沉宵暗吞没视野的蔽目术。',
    effect: '使一名活体敌军在 3 回合内无法行动，受到伤害后立即惊醒。',
    flavor: '“伸手不见五指的时候，连是不是十进制都数不清了。”',
  },
  order_mass_slow: {
    summary: '凝固整片战场的永夜时律。',
    effect: '使全体非魔免敌军的移动力与先手主动性各降低 50%，持续 4 回合。',
    flavor: '“把今夜拉得再长一点，直到满月落下之前。”',
  },
  order_phantom_image: {
    summary: '映照月华水镜的高阶镜像术。',
    effect: '比「蜃楼幻影」更容易复制强大的单兵，召出的幻象总生命更高。同类幻象合队，幻象本身无法复制。',
  },
  order_hypnotize: {
    summary: '牵引心神的迷梦傀儡戏。',
    effect: '仅限 2 格近距施放，使一名活体敌军在 3 回合内倒戈，归入施法者阵营听候调遣。',
  },
  order_pain_mirror: {
    summary: '映返痛楚的因果水镜。',
    effect: '为一名友军立起水镜，承受的一切近战与远程伤害 50% 反弹给攻击者。',
  },
  order_steal_all_enchantments: {
    summary: '席卷敌阵的大盗窃法秘术。',
    effect: '剥除敌方全体单位的有益法术增益，并逐一转移分配给己方友军。',
    flavor: '“全收进怀里才算得上体面的魔导收集家。”',
  },
  order_rabbit_transform: {
    summary: '解放竹林妖兔血脉的自用真身变身术。',
    effect: '仅可对自己施放，化作月影白兔真身并获得先攻，同时位移距离、先手主动与擦弹率各提升 50%，包含施法回合在内共持续 3 回合。',
    flavor: '“别小看竹林里蹦蹦跳跳的兔子，跑起来连月光都追不上呢！”',
  },
};
