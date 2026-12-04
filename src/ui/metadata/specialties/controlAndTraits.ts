/**
 * 单位控场、元素抗性、不死/重型特技与生物类型徽章构造器
 */

import type { BattleUnit } from '@core/types';
import { STEALTH_DETECTION_RANGE } from '@core/spells/stealth';
import { BOULDER_THROW_TITLE } from '@core/spells/titles';
import { POISON_ATTACK_DAMAGE_PER_UNIT } from '@core/combat/damage';
import { SPECIAL_CREATURE_TAG_META } from '@ui/semanticFormat';
import type { HudIconBadge } from '../types';
import {
  SPEC_BADGE_CONTROL,
  SPEC_BADGE_DEFENSE,
  SPEC_BADGE_HEAL,
  SPEC_BADGE_OFFENSE,
  SPEC_BADGE_UTILITY,
} from './constants';

type UnitAbilities = BattleUnit['abilities'];

/** 构造命中控场与元素/派系抗性特技徽章 */
export function appendControlAndResistanceBadges(ab: UnitAbilities, list: HudIconBadge[]): void {
  if (ab.stunOnHit) {
    list.push({
      id: 'stunOnHit',
      icon: 'stunOnHit',
      polarity: 'positive',
      shortLabel: '定身',
      accent: '#fff0a6',
      bg: 'rgba(56, 40, 16, 0.94)',
      border: '#d9b148',
      tooltip: {
        title: '符箓定身',
        tag: '控场特技',
        accent: '#ffe270',
        badges: [SPEC_BADGE_CONTROL],
        summary: '贴附灵符令活体敌军瞬间僵直。',
        lines: ['近战命中活体目标时按伤害占比有 28% 至 65% 概率使其定身 1 回合跳过行动，对机械、不死、元素、幻象无效。'],
      },
    });
  }

  if (ab.terrorOnHit) {
    list.push({
      id: 'terrorOnHit',
      icon: 'terrorOnHit',
      polarity: 'positive',
      shortLabel: '震慑',
      accent: '#ffadc4',
      bg: 'rgba(56, 16, 36, 0.94)',
      border: '#d94878',
      tooltip: {
        title: '噩梦震慑',
        tag: '控场特技',
        accent: '#ff7aa0',
        badges: [SPEC_BADGE_CONTROL],
        summary: '拖拽敌军坠入梦魇的骇人威压。',
        lines: ['近战命中活体目标时有 38% 概率使其陷入震慑，跳过下回合行动且防御 -15%，对机械、不死、元素、幻象无效。'],
      },
    });
  }

  if (ab.stoneGaze) {
    list.push({
      id: 'stoneGaze',
      icon: 'stoneGaze',
      polarity: 'positive',
      shortLabel: '石化',
      accent: '#e0b8ff',
      bg: 'rgba(42, 18, 56, 0.94)',
      border: '#ab5ce0',
      tooltip: {
        title: '魔眼石化',
        tag: '控场特技',
        accent: '#d094ff',
        badges: [SPEC_BADGE_CONTROL, SPEC_BADGE_OFFENSE],
        summary: '凝视瞬间化血肉为玄石的禁忌魔瞳。',
        lines: [
          '命中活体非魔免敌军时有 35% 概率触发魔眼石化，每名存活单位提供 12 点石化生命阈值。',
          '对兵种按石化阈值整名抹杀，若当前首兵生命高于阈值则无法触发；对英雄直接造成按魔法抗性比例减免的石化伤害；对机械、不死、元素、幻象无效。',
        ],
      },
    });
  }

  if (ab.fireShield) {
    list.push({
      id: 'fireShield',
      icon: 'fireShield',
      polarity: 'positive',
      shortLabel: '炎盾',
      accent: '#ffc199',
      bg: 'rgba(60, 22, 14, 0.94)',
      border: '#e66733',
      tooltip: {
        title: '烈焰护盾',
        tag: '防御特技',
        accent: '#ff8a52',
        badges: [SPEC_BADGE_DEFENSE, SPEC_BADGE_OFFENSE],
        summary: '缠绕周身灼烧一切近战来犯者的魔焰屏障。',
        lines: ['遭受近战打击时自动向攻击方反弹 22% 火焰伤害，即便自身阵亡依然触发。'],
      },
    });
  }

  if (ab.fireResistant) {
    list.push({
      id: 'fireResistant',
      icon: 'fireResistant',
      polarity: 'positive',
      shortLabel: '火免',
      accent: '#ffd4a6',
      bg: 'rgba(58, 28, 16, 0.94)',
      border: '#db8242',
      tooltip: {
        title: '炽焰抗性',
        tag: '防御特技',
        accent: '#ffa866',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '对业火与烈焰灼烧具备极高耐性。',
        lines: ['免疫烈焰护盾反伤与不死炎缠附伤，承受龙息与混沌系火焰魔法伤害减半。'],
      },
    });
  }

  if (ab.chaosResistant) {
    list.push({
      id: 'chaosResistant',
      icon: 'chaosResistant',
      polarity: 'positive',
      shortLabel: '抗混',
      accent: '#ffe399',
      bg: 'rgba(54, 40, 18, 0.94)',
      border: '#d6a44b',
      tooltip: {
        title: '混沌抗性',
        tag: '防御特技',
        accent: '#ffd46b',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '以严密秩序律法削弱混沌星火侵蚀。',
        lines: ['承受混沌系伤害法术与混沌专属符卡伤害时，最终魔伤 -25%。'],
      },
    });
  }

  if (ab.lightningResistant) {
    list.push({
      id: 'lightningResistant',
      icon: 'lightningResistant',
      polarity: 'positive',
      shortLabel: '抗雷',
      accent: '#a6e8ff',
      bg: 'rgba(18, 38, 58, 0.94)',
      border: '#5ca9e6',
      tooltip: {
        title: '雷电抗性',
        tag: '防御特技',
        accent: '#7cd8ff',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '周身月都导流铠甲可有效消解天雷轰击。',
        lines: ['承受雷电系法术伤害时，最终魔伤 -25%。'],
      },
    });
  }

  if (ab.fireResist25) {
    list.push({
      id: 'fireResist25',
      icon: 'fireResistant',
      polarity: 'positive',
      shortLabel: '抗火',
      accent: '#ffba8a',
      bg: 'rgba(58, 24, 14, 0.94)',
      border: '#d96b38',
      tooltip: {
        title: '熔岩抗火',
        tag: '防御特技',
        accent: '#ff9652',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '炽热熔岩甲壳显著削弱一切火焰灼烧侵袭。',
        lines: ['承受火焰法术、烈焰护盾反伤、不死炎缠与火息贯穿时，火焰伤害降低 25%。'],
      },
    });
  }

  if (ab.blindOnHit) {
    list.push({
      id: 'blindOnHit',
      icon: 'stunOnHit',
      polarity: 'positive',
      shortLabel: '致盲',
      accent: '#fff5b8',
      bg: 'rgba(52, 46, 20, 0.94)',
      border: '#e6cf66',
      tooltip: {
        title: '圣光致盲',
        tag: '控场特技',
        accent: '#ffe880',
        badges: [SPEC_BADGE_CONTROL],
        summary: '圣林白泽灵角迸发刺目清光令敌军目盲停步。',
        lines: ['近战命中活体目标时按伤害占比有 25% 至 65% 概率使其致盲 2 回合跳过行动，受伤害立即惊醒解除，对心智免疫或非活体目标无效。'],
      },
    });
  }

  if (ab.bindOnHit) {
    list.push({
      id: 'bindOnHit',
      icon: 'stunOnHit',
      polarity: 'positive',
      shortLabel: '风缚',
      accent: '#9cf0d0',
      bg: 'rgba(18, 46, 40, 0.94)',
      border: '#4fd4a8',
      tooltip: {
        title: '天狗风缚',
        tag: '控场特技',
        accent: '#78ebb8',
        badges: [SPEC_BADGE_CONTROL],
        summary: '大天狗扇动狂岚罡风将目标死死锁在原地。',
        lines: ['近战命中非全魔免目标时必定束缚 2 回合，令其无法移动且攻防各降 20%，施缚者离场或阵亡后自动解缚。'],
      },
    });
  }

  if (ab.magicMirror) {
    list.push({
      id: 'magicMirror',
      icon: 'magicImmune',
      polarity: 'positive',
      shortLabel: '魔镜',
      accent: '#a8f0ff',
      bg: 'rgba(20, 42, 62, 0.94)',
      border: '#68c8f0',
      tooltip: {
        title: '折光魔镜',
        tag: '防御特技',
        accent: '#85e4ff',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '常驻周身的仙家折光灵镜，将敌方术式倒映弹回。',
        lines: ['遭受敌方单体伤害法术命中时，自动以 50% 威力反向弹回施法者且不可被驱散。'],
      },
    });
  }
}

/** 构造重型进攻、不死/亡灵特质、剧毒恐惧与深渊寒霜特技徽章 */
export function appendHeavyOffenseAndUndeadSpecialtyBadges(ab: UnitAbilities, list: HudIconBadge[]): void {
  if (ab.giantSlayer) {
    list.push({
      id: 'giantSlayer',
      icon: 'giantSlayer',
      polarity: 'positive',
      shortLabel: '弑巨',
      accent: '#ffd185',
      bg: 'rgba(56, 32, 16, 0.94)',
      border: '#db8c3d',
      tooltip: {
        title: '巨人杀手',
        tag: '进攻特技',
        accent: '#ffba5c',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '专以巧劲瞄准庞然巨兽要害的精准打击。',
        lines: ['攻击 4 阶巨兽兵种时，造成的物理与远程伤害额外 +50%。'],
      },
    });
  }

  if (ab.orderPurgeRanged) {
    list.push({
      id: 'orderPurgeRanged',
      icon: 'orderPurgeRanged',
      polarity: 'positive',
      shortLabel: '净秽',
      accent: '#b8e4ff',
      bg: 'rgba(20, 36, 66, 0.94)',
      border: '#66a3ff',
      tooltip: {
        title: '净秽裁决',
        tag: '进攻特技',
        accent: '#8cd4ff',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '月都净世雷光对污秽异端的无情裁断。',
        lines: ['向所有非秩序阵营的目标发动远程射击时，伤害额外 +20%。'],
      },
    });
  }

  if (ab.multipleAttack) {
    list.push({
      id: 'multipleAttack',
      icon: 'multipleAttack',
      polarity: 'positive',
      shortLabel: '全扫',
      accent: '#ffb899',
      bg: 'rgba(58, 24, 16, 0.94)',
      border: '#e0663d',
      tooltip: {
        title: '周身全扫',
        tag: '进攻特技',
        accent: '#ff8a66',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '以庞然巨躯横扫周身群敌的广域攻势。',
        lines: ['主动近战攻伐时同时波及自身周围所有相邻敌军，副目标不触发反击。'],
      },
    });
  }

  if (ab.flameBreath3) {
    list.push({
      id: 'flameBreath3',
      icon: 'breathAttack',
      polarity: 'positive',
      shortLabel: '火息',
      accent: '#ffb380',
      bg: 'rgba(64, 22, 14, 0.94)',
      border: '#f06430',
      tooltip: {
        title: '三格炽焰吐息',
        tag: '进攻特技',
        accent: '#ff8a47',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '炽焰不死鸟直穿三格战线的全额烈焰吐息。',
        lines: ['主动近战攻伐时沿进攻直线贯穿主目标及身后连续两格敌军，每格均承受 100% 全额火焰吐息伤害。'],
      },
    });
  }

  if (ab.rebirth) {
    list.push({
      id: 'rebirth',
      icon: 'resurrection',
      polarity: 'positive',
      shortLabel: '重生',
      accent: '#ffe899',
      bg: 'rgba(64, 34, 14, 0.94)',
      border: '#f2a43d',
      tooltip: {
        title: '浴火重生',
        tag: '治愈特技',
        accent: '#ffd066',
        badges: [SPEC_BADGE_HEAL, SPEC_BADGE_DEFENSE],
        summary: '化作灰烬后再度自烈焰中涅槃振翅的不死神力。',
        lines: ['每场战斗限触发 1 次，全军覆没瞬间复活一半初始兵力向上取整且满血回归，并清除全部负面异常；被星穹湮灭时无法触发。'],
      },
    });
  }

  if (ab.breathAttack) {
    list.push({
      id: 'breathAttack',
      icon: 'breathAttack',
      polarity: 'positive',
      shortLabel: '龙息',
      accent: '#ff9ca8',
      bg: 'rgba(60, 14, 22, 0.94)',
      border: '#e63950',
      tooltip: {
        title: '贯穿吐息',
        tag: '进攻特技',
        accent: '#ff6678',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '喷吐烈焰洞穿前后两排的毁灭吐息。',
        lines: ['主动近战攻伐时沿进攻方向一并灼烧主目标身后紧邻格上的敌军。'],
      },
    });
  }

  if (ab.berserkDuel) {
    list.push({
      id: 'berserkDuel',
      icon: 'atk',
      polarity: 'positive',
      shortLabel: '死斗',
      accent: '#ff9a76',
      bg: 'rgba(62, 18, 16, 0.94)',
      border: '#e85a3e',
      tooltip: {
        title: '死斗狂暴',
        tag: '进攻特技',
        accent: '#ff7052',
        badges: [SPEC_BADGE_OFFENSE, SPEC_BADGE_DEFENSE],
        summary: '一旦近身接战便死磕到底的狂烈决斗意志。',
        lines: [
          '初始由玩家掌控；主动近战攻击或遭近战打击后即锁定首个对手进入死斗，轮到行动时自动追砍直至宿敌倒下或隐身。',
          '锁定期间，宿敌受到的生命回复降低 65%，狂战士承受宿敌以外单位的伤害降低 10%。',
        ],
      },
    });
  }

  if (ab.strikeAndReturn) {
    list.push({
      id: 'strikeAndReturn',
      icon: 'charge',
      polarity: 'positive',
      shortLabel: '巡回',
      accent: '#ffd88a',
      bg: 'rgba(54, 34, 16, 0.94)',
      border: '#d98c3e',
      tooltip: {
        title: '巡回突袭',
        tag: '机动特技',
        accent: '#ffbd5c',
        badges: [SPEC_BADGE_OFFENSE, SPEC_BADGE_UTILITY],
        summary: '长距奔袭咬击后瞬间折返的游击猎法。',
        lines: ['经移动发起近战攻击且存活未被控时，交锋结算完毕立即折返回起跳原位；贴脸原地攻击不位移。'],
      },
    });
  }

  for (const [active, id, shortLabel, title, badge, summary, lines] of [
    [ab.galeLaceration, 'galeLaceration', '割伤', '裂风割伤', SPEC_BADGE_OFFENSE, '借旋风镰爪撕开难愈伤口的流血袭法。', ['主动近战命中活体有 45% 概率造成三轮流血；伤者每次常规行动开始及主动移动后失血，走得越远伤口越深。']],
    [ab.windStrikeNoRetal, 'windStrikeNoRetal', '掠影', '乘风掠影', SPEC_BADGE_OFFENSE, '专趁敌军踉跄见血时疾掠免反的猎法。', ['近战突袭处于流血、减速或无法移动状态的敌军时，目标无法发动反击。']],
    [ab.kudzuBind, 'kudzuBind', '藤缚', '葛藤缠绕', SPEC_BADGE_CONTROL, '伸出古藤死死缠住来犯者双足的束缚技。', ['近战命中时以葛藤缚足一轮，反击亦可触发；双方分开或树精阵亡时自动解缚。']],
    [ab.forestRegen, 'forestRegen', '森息', '森息再生', SPEC_BADGE_HEAL, '汲取苍翠林气绵绵不绝的自愈生机。', ['每次常规行动开始时回复单兵生命上限的 35%，超出首兵所缺生命时可补回减员。']],
    [ab.deepRootGuard, 'deepRootGuard', '扎根', '扎根固土', SPEC_BADGE_DEFENSE, '沉根入土化身友军单向掩体的守御姿态。', ['选择防御时扎根，免疫一切强制位移且允许友军射击与施法穿过；下次行动开始时再生翻倍并解除扎根。']],
    [ab.elementalResonance, 'elementalResonance', '四象', '四象灵脉共鸣', SPEC_BADGE_UTILITY, '唤灵者与友军元素、自然召唤物互通地脉的共振结界。', [
      '风增移动与擦弹、火使攻击附伤、水在行动时治疗并净化、岩提升防御与魔抗。',
      '若任一队真实四象元素全灭，该系共鸣立即寂灭两轮。',
    ]],
    [ab.spiritLinkGuard, 'spiritLinkGuard', '护主', '灵脉护主', SPEC_BADGE_DEFENSE, '借身周万灵替祭司分担重击的守护契约。', ['六格内最近的友军元素或自然召唤物替唤灵者分担 35% 直接伤害，直至其剩余生命耗尽。']],
    [ab.immovable, 'immovable', '不动', '不动如山', SPEC_BADGE_DEFENSE, '扎稳下盘纹丝不动的磐石剑姿。', ['免疫击退、拉扯、投掷与一切法术造成的强制位移。']],
    [ab.omamoriIntercept, 'omamoriIntercept', '护主斩', '居合护主', SPEC_BADGE_DEFENSE, '时刻护持身周同伴的瞬发拔刀反斩。', ['两格内其他友军遭受主动近战攻击后，自动向来敌反斩造成 60% 近战伤害，每轮至多一次。']],
    [ab.exorcismBonusMagic, 'exorcismBonusMagic', '破魔弹', '破魔炮击', SPEC_BADGE_OFFENSE, '倾泻神域破魔重炮的两圈广域轰击。', [
      `敌军贴身时仍可开炮。瞄准敌军迎炮一侧的相邻格，炮身周围 ${ab.cannonMinRange} 格为盲区。巨炮无法近战攻击或近战反击。`,
      '炮火波及敌我，一圈内全伤，第二圈造成 60% 伤害。',
      '对不死、死亡系或暗系目标额外追加 15% 魔法伤害。',
    ]],
  ] as const) {
    if (active) list.push({ id, icon: id, polarity: 'positive',
      shortLabel, accent: '#f5cf92', bg: 'rgba(54, 34, 25, 0.94)', border: '#bb9162',
      tooltip: { title, tag: '兵种特技', accent: '#f5cf92', badges: [badge], summary, lines: [...lines] } });
  }
  if (ab.areaRanged && !ab.cannonMinRange) {
    list.push({
      id: 'areaRanged',
      icon: 'siegeBreaker',
      polarity: 'positive',
      shortLabel: '投岩',
      accent: '#f5c78a',
      bg: 'rgba(54, 30, 18, 0.94)',
      border: '#cc7a3d',
      tooltip: {
        title: BOULDER_THROW_TITLE,
        tag: '进攻特技',
        accent: '#f2aa5c',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '投掷整块山岩碾压 2 环区域的完全范围攻击。',
        lines: [
          '可瞄准任意敌军或敌人附近空地落点，超射程按常规距离衰减仍可投掷，对中心格及周围 2 环内全部敌我单位均造成 100% 物理远程伤害。',
          '无主次衰减且不触发目标单点反击，切记避开贴脸激战的己方友军。',
        ],
      },
    });
  }

  if (ab.lightningStrike) {
    list.push({
      id: 'lightningStrike',
      icon: 'chaos_magic',
      polarity: 'positive',
      shortLabel: '赤雷',
      accent: '#9cf0ff',
      bg: 'rgba(20, 38, 62, 0.94)',
      border: '#59c7f2',
      tooltip: {
        title: '赤雷天罚',
        tag: '进攻特技',
        accent: '#7be8ff',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '近战扑击瞬间必然引落赤色天雷的猛禽神技。',
        lines: ['每次近战命中 100% 稳定触发雷电魔法追击，每只造成固定 28 点无视物防雷伤，受雷抗与魔抗减免，不计入物理伤害。'],
      },
    });
  }

  if (ab.armorPierce) {
    list.push({
      id: 'armorPierce',
      icon: 'giantSlayer',
      polarity: 'positive',
      shortLabel: '碎甲',
      accent: '#ffb573',
      bg: 'rgba(58, 22, 14, 0.94)',
      border: '#e6642e',
      tooltip: {
        title: '碎甲重击',
        tag: '进攻特技',
        accent: '#ff8a47',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '以地底巨兽蛮力强行撕裂重甲防壁的破防利爪。',
        lines: ['近战攻击时直接无视目标 50% 有效防御力，专克重装高防前排。'],
      },
    });
  }

  if (ab.skeletal) {
    list.push({
      id: 'skeletal',
      icon: 'skeletal',
      polarity: 'positive',
      shortLabel: '骸骨',
      accent: '#e2dcf5',
      bg: 'rgba(34, 30, 52, 0.94)',
      border: '#9e92cc',
      tooltip: {
        title: '骸骨体质',
        tag: '防御特技',
        accent: '#d4cbf0',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '箭矢弹幕难以命中镂空骨骸的天然抗射体魄。',
        lines: ['承受一切远程物理射击时，有效防御力 +100%。'],
      },
    });
  }

  if (ab.insubstantial) {
    list.push({
      id: 'insubstantial',
      icon: 'insubstantial',
      polarity: 'positive',
      shortLabel: '虚无',
      accent: '#9cf2ff',
      bg: 'rgba(18, 36, 58, 0.94)',
      border: '#66c2e6',
      tooltip: {
        title: '虚无体质',
        tag: '防御特技',
        accent: '#82ebff',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '飘渺难触的半透明幽灵躯体。',
        lines: ['承受近战与远程物理攻击时，有效防御力 +100%。'],
      },
    });
  }

  if (ab.manaLeech) {
    list.push({
      id: 'manaLeech',
      icon: 'manaLeech',
      polarity: 'positive',
      shortLabel: '吸蓝',
      accent: '#dca6ff',
      bg: 'rgba(42, 18, 60, 0.94)',
      border: '#b56bff',
      tooltip: {
        title: '魔力吸取',
        tag: '战术特技',
        accent: '#cf8aff',
        badges: [SPEC_BADGE_UTILITY],
        summary: '悄然窃取敌方灵力反哺己方的红魔馆使魔绝技。',
        lines: ['每回合行动开始时自动触发且不耗行动权，从敌方施法者窃取灵力并注入己方缺蓝施法者。'],
      },
    });
  }

  if (ab.agingOnHit) {
    list.push({
      id: 'agingOnHit',
      icon: 'agingOnHit',
      polarity: 'positive',
      shortLabel: '衰老',
      accent: '#d1b3ff',
      bg: 'rgba(36, 22, 54, 0.94)',
      border: '#9966cc',
      tooltip: {
        title: '衰老触碰',
        tag: '控场特效',
        accent: '#c299ff',
        badges: [SPEC_BADGE_CONTROL],
        summary: '抽离生命精气的幽冥寒手。',
        lines: [
          `近战命中非魔免活体目标时${ab.agingOnHit === 'guaranteed' ? '必定' : '有 35% 概率'}使其衰老 3 回合。攻击 -25%、防御 -20%，移速与先手减半。`,
        ],
      },
    });
  }

  if (ab.threeHeadedAttack) {
    list.push({
      id: 'threeHeadedAttack',
      icon: 'threeHeadedAttack',
      polarity: 'positive',
      shortLabel: '三翼',
      accent: '#ff8a9e',
      bg: 'rgba(54, 16, 28, 0.94)',
      border: '#e04260',
      tooltip: {
        title: '三翼裂袭',
        tag: '进攻特技',
        accent: '#ff6680',
        badges: [SPEC_BADGE_OFFENSE],
        summary: '群鸦俯冲时向两翼展开，沿扁弧横扫敌阵。',
        lines: ['主动近战时，朝主目标横扫近排 3 格与外沿 5 格。弧内每支敌方副目标按 100% 伤害倍率结算一次，无法反击。'],
      },
    });
  }

  if (ab.lifeDraining) {
    list.push({
      id: 'lifeDraining',
      icon: 'lifeDraining',
      polarity: 'positive',
      shortLabel: '吸血',
      accent: '#ff8aa8',
      bg: 'rgba(62, 14, 28, 0.94)',
      border: '#e62e59',
      tooltip: {
        title: '吸血复苏',
        tag: '治愈神术',
        accent: '#ff5c82',
        badges: [SPEC_BADGE_HEAL],
        summary: '汲取鲜红生机愈合创伤与重聚眷属的血族本能。',
        lines: ['近战命中活体敌军时，将造成伤害的 50% 转化为自身生命回复，并复活已阵亡的同堆叠兵力。'],
      },
    });
  }

  if (ab.poisonAttack) {
    list.push({
      id: 'poisonAttack',
      icon: 'poisonAttack',
      polarity: 'positive',
      shortLabel: '剧毒',
      accent: '#9eff8a',
      bg: 'rgba(20, 48, 22, 0.94)',
      border: '#5ec952',
      tooltip: {
        title: '剧毒喷射',
        tag: '控场特效',
        accent: '#7dff66',
        badges: [SPEC_BADGE_CONTROL],
        summary: '浸染无名之丘铃兰瘴气的瞬发剧毒攻势。',
        lines: [
          `远程或近战命中活体非魔免目标时，无视物理防御瞬发每只 ${ab.poisonDamagePerUnit ?? POISON_ATTACK_DAMAGE_PER_UNIT} 点基础剧毒伤害，受魔抗与抗死结界减免。`,
          '同时使目标中毒，每轮按目标当时的魔抗结算持续毒伤，直至治愈。',
        ],
      },
    });
  }

  if (ab.poisonSpellImmune) {
    list.push({
      id: 'poisonSpellImmune', icon: 'poisonSpellImmune', polarity: 'positive', shortLabel: '毒免',
      accent: '#9eff8a', bg: 'rgba(20, 48, 22, 0.94)', border: '#5ec952',
      tooltip: {
        title: '毒免', tag: '被动特技', accent: '#9eff8a', badges: [SPEC_BADGE_DEFENSE],
        summary: '久居铃兰毒雾之中养成的天然抗毒体魄。', lines: ['「铃兰剧毒」和「黄泉瘴疫」的即时伤害与持续效果均无效。'],
      },
    });
  }

  if (ab.weaknessOnHit) {
    list.push({
      id: 'weaknessOnHit',
      icon: 'weaknessOnHit',
      polarity: 'positive',
      shortLabel: '虚弱',
      accent: '#dfa6ff',
      bg: 'rgba(42, 18, 56, 0.94)',
      border: '#9e54e0',
      tooltip: {
        title: '虚弱攻击',
        tag: '控场特效',
        accent: '#d088ff',
        badges: [SPEC_BADGE_CONTROL],
        summary: '荆棘花刺渗透生机的削弱攻势。',
        lines: ['远程或近战命中活体非魔免目标时必定施加 4 回合虚弱，令目标战斗伤害降低 25%。'],
      },
    });
  }

  if (ab.fearAttack) {
    list.push({
      id: 'fearAttack',
      icon: 'fearAttack',
      polarity: 'positive',
      shortLabel: '恐惧',
      accent: '#d4a3ff',
      bg: 'rgba(38, 16, 56, 0.94)',
      border: '#a352e0',
      tooltip: {
        title: '死灵恐惧',
        tag: '控场特效',
        accent: '#c285ff',
        badges: [SPEC_BADGE_CONTROL],
        summary: '震慑生灵心魄的冥界龙威。',
        lines: [
          '主动近战进攻活体敌军时压制其反击。全魔法免疫、机械、不死、元素和幻象免疫此效果。',
          ...(ab.fearAttack === 'knockback' ? ['主动近战和反击命中均可击退最多 2 格。反击使敌人后退时，中断其连击。主动命中还封锁目标的射击和远程反击，直至其下次行动结束。'] : []),
        ],
      },
    });
  }

  if (ab.lifeWard) {
    list.push({
      id: 'lifeWard',
      icon: 'lifeWard',
      polarity: 'positive',
      shortLabel: '抗生',
      accent: '#ff9ec2',
      bg: 'rgba(54, 16, 40, 0.94)',
      border: '#d64582',
      tooltip: {
        title: '抗生结界',
        tag: '防御特技',
        accent: '#ff70a6',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '深渊魔姬抵御神圣生命灵光的暗域结界。',
        lines: ['承受生命系法术伤害 -50%，迎战生命阵营敌军时有效防御 +50%。'],
      },
    });
  }

  if (ab.coldResistant) {
    list.push({
      id: 'coldResistant',
      icon: 'coldResistant',
      polarity: 'positive',
      shortLabel: '抗寒',
      accent: '#a8f0ff',
      bg: 'rgba(18, 42, 66, 0.94)',
      border: '#5cc4f5',
      tooltip: {
        title: '寒冰抗性',
        tag: '防御特技',
        accent: '#82e6ff',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '与极寒冰霜融为一体的深渊冰魔体魄。',
        lines: ['完全免疫极寒冰瀑等寒冰系法术，且承受寒霜物理打击伤害减半。'],
      },
    });
  }

  if (ab.freezingAttack) {
    list.push({
      id: 'freezingAttack',
      icon: 'freezingAttack',
      polarity: 'positive',
      shortLabel: '冰封',
      accent: '#8ceeff',
      bg: 'rgba(16, 38, 64, 0.94)',
      border: '#4db8f0',
      tooltip: {
        title: '寒霜冻结',
        tag: '控场特效',
        accent: '#66d9ff',
        badges: [SPEC_BADGE_CONTROL],
        summary: '将敌军瞬间封入深渊玄冰的极寒一击。',
        lines: ['近战命中非寒冰抗性且非全魔免的目标时，有 30% 概率将其冰封 2 回合无法行动。'],
      },
    });
  }
}

/** 构造特殊生物类型、潜行、施法与战场苏生特技徽章 */
export function appendCreatureTypeAndCasterBadges(unit: BattleUnit, ab: UnitAbilities, list: HudIconBadge[]): void {
  if (ab.mechanical) {
    const m = SPECIAL_CREATURE_TAG_META.mechanical;
    list.push({
      id: 'mechanical',
      icon: 'mechanical',
      shortLabel: '机械',
      accent: m.color,
      bg: m.bg,
      border: m.border,
      tooltip: {
        title: '机械构造体',
        tag: '特殊生物类型',
        accent: '#b4c4db',
        badges: [{ label: '机械生物', icon: 'mechanical', color: m.color, bg: m.bg, border: m.border }],
        summary: '无血肉心智的自律机关与器灵造物。',
        lines: [
          '免疫正负士气波动与心智魔法，免疫剧毒、瘟疫、吸血、死亡之手及定身、震慑、石化等活体效果。',
          '无法接受生命系活体治愈、苏生复活与御神护命。',
        ],
      },
    });
  }

  if (ab.undead) {
    const m = SPECIAL_CREATURE_TAG_META.undead;
    list.push({
      id: 'undead',
      icon: 'undead',
      shortLabel: '不死',
      accent: m.color,
      bg: m.bg,
      border: m.border,
      tooltip: {
        title: '不死生物',
        tag: '特殊生物类型',
        accent: '#c094ff',
        badges: [{ label: '不死生物', icon: 'undead', color: m.color, bg: m.bg, border: m.border }],
        summary: '游离生死之外的幽冥亡灵之躯。',
        lines: [
          '免疫正负士气、心智魔法、剧毒、瘟疫、死亡之手与生命系活体治愈，可被死亡魔法招魂复生。',
          '同队不死威压会令己方所有非死亡系且非士气免疫的友军士气 -2，且受生命系破邪与圣言克制。',
        ],
      },
    });
  }

  if (ab.elemental) {
    const m = SPECIAL_CREATURE_TAG_META.elemental;
    list.push({
      id: 'elemental',
      icon: 'elemental',
      shortLabel: '元素',
      accent: m.color,
      bg: m.bg,
      border: m.border,
      tooltip: {
        title: '元素生物',
        tag: '特殊生物类型',
        accent: '#6ee6dc',
        badges: [{ label: '元素生物', icon: 'elemental', color: m.color, bg: m.bg, border: m.border }],
        summary: '由纯粹天地灵素凝结而成的非活体灵躯。',
        lines: [
          '免疫剧毒、瘟疫、吸血、死亡之手与生命系活体治愈，但不同于机械与不死，仍保留士气感召与心智响应。',
        ],
      },
    });
  }

  if (unit.isIllusion) {
    const m = SPECIAL_CREATURE_TAG_META.illusion;
    list.push({
      id: 'illusion',
      icon: 'illusion',
      shortLabel: '幻象',
      accent: m.color,
      bg: m.bg,
      border: m.border,
      tooltip: {
        title: '幻象分身',
        tag: '特殊生物类型',
        accent: '#8ce8ff',
        badges: [{ label: '幻象生物', icon: 'illusion', color: m.color, bg: m.bg, border: m.border }],
        summary: '由秩序魔法幻化投影的虚实分身。',
        lines: [
          '幻象分身无法施放任何法术；免疫心智魔法、活体生理效果及一切治愈与复活；遭受秩序魔法放逐虚境时承受 9.8 倍重创，战后自动消散。',
        ],
      },
    });
  }

  if (ab.stealth) {
    list.push({
      id: 'stealth',
      icon: 'stealth',
      polarity: 'positive',
      shortLabel: '潜行',
      accent: '#c7b8ff',
      bg: 'rgba(28, 20, 48, 0.94)',
      border: '#826bd6',
      tooltip: {
        title: '影遁潜行',
        tag: '防御特技',
        accent: '#a994ff',
        badges: [SPEC_BADGE_DEFENSE],
        summary: '隐匿于暗影之中的轻灵身法。',
        lines: [
          '常驻 +16% 擦弹率，且遭受远程弹幕射击时伤害额外 -15%。',
          '周围 6 格内没有存活敌军时进入深潜状态，擦弹率提升至 +32% 且远程减伤提升至 -30%。',
          ...(ab.shadowAmbush ? [`敌军可在 ${STEALTH_DETECTION_RANGE} 格内发现使魔。从隐蔽处发起攻击，可潜行接敌，现身一击获得禁手。下次常规行动起可再次潜伏。哨兵雷达能反隐。`] : []),
        ],
      },
    });
  }

  if (ab.spellcaster) {
    list.push({
      id: 'spellcaster',
      icon: 'spellcaster',
      polarity: 'positive',
      shortLabel: '施法',
      accent: '#a8d4ff',
      bg: 'rgba(20, 34, 58, 0.94)',
      border: '#5c9be6',
      tooltip: {
        title: '施法兵种',
        tag: '战术特技',
        accent: '#82beff',
        badges: [SPEC_BADGE_UTILITY],
        summary: '能在战阵中直接咏唱术式的魔导兵队。',
        lines: ['轮到本队行动时可打开魔导折本消耗灵力施法，威力按存活兵力人头数线性提升。'],
      },
    });
  }

  if (ab.resurrection) {
    list.push({
      id: 'resurrection',
      icon: 'resurrection',
      polarity: 'positive',
      shortLabel: '苏生',
      accent: '#fff5b8',
      bg: 'rgba(58, 46, 18, 0.94)',
      border: '#f0cc5e',
      tooltip: {
        title: '战场苏生',
        tag: '治愈特技',
        accent: '#ffe885',
        badges: [SPEC_BADGE_HEAL],
        summary: '唤回阵亡活体魂魄的高阶神术。',
        lines: ['掌握生命魔法「博丽返魂苏生」，可在战场上复生已减员的活体友军，对机械、不死、元素、幻象无效。'],
      },
    });
  }
}
