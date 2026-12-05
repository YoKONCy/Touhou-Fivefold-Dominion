/**
 * 独立「新手教程模式」课程定义与精简演武关卡工厂
 *
 * 设计目标：
 * - 完全独立于「演武对弈（人机）」「双人热座」「联机大厅」三种对战模式；
 * - 精准教授引擎全部核心机制（数值 100% 对齐底层代码）：
 *   1. 第壹课（basics）：单位等级（I~IV 阶与英雄 Lv）、远程射击遮挡（玄石/单位/灵竹林）与距离衰减（100%/50%/25%）、同时反击；
 *   2. 第贰课（hero_magic）：灵脉高台加成（低处远伤 -25%、施法距离 +50%）、法术等级（壱～伍阶）、施法与蓝条（MP）、零耗秘药与专属符卡；
 *   3. 第叁课（deployment_class）：战前布阵抢占高台、I~IV 全等阶编队协同、英雄的初始魔法阶位与回蓝。
 */

import {
  createBattleState,
  validateAndApplyDeploymentSlots,
  type ArmyPlacementSlot,
  type CombatContentCatalog,
} from '@core/combatEngine';
import type { BattleState, CombatEvent, SideId } from '@core/types';
import type { DeploymentPlacement, HeroBuildSnapshot } from '@net/protocol';
import { TOUHOU_CATALOG } from './battlePresets';
import { buildShrineNightBattleMap, SHRINE_FIELD_PROJECTION } from './definitions';

export type TutorialLessonId = 'basics' | 'hero_magic' | 'deployment_class';

export type TutorialObjectiveKey =
  | 'inspected_unit'
  | 'moved_or_waited'
  | 'attacked_enemy'
  | 'climbed_highland'
  | 'cast_spell'
  | 'used_potion'
  | 'declared_spell_card'
  | 'deployed_on_highland'
  | 'inspected_hero'
  | 'win_battle';

export interface TutorialObjectiveSpec {
  key: TutorialObjectiveKey;
  title: string;
  hint: string;
}

export interface TutorialMechanismNote {
  label: string;
  detail: string;
}

export interface TutorialLessonSpec {
  id: TutorialLessonId;
  orderLabel: string;
  title: string;
  subtitle: string;
  estimatedTime: string;
  tags: string[];
  mentorQuote: string;
  /** 本课重点规则速查条（精准展示引擎数值与规则要点） */
  keyNotes: TutorialMechanismNote[];
  /** 本课是否启用战前手动布阵阶段 */
  manualDeployment: boolean;
  /** 开局时是否将红方英雄符卡充能预充至 100%，方便立即演练宣言符卡 */
  prechargeSpellCard?: boolean;
  leftSlots: ArmyPlacementSlot[];
  rightSlots: ArmyPlacementSlot[];
  objectives: TutorialObjectiveSpec[];
  completionText: string;
}

export const TUTORIAL_LESSONS: TutorialLessonSpec[] = [
  {
    id: 'basics',
    orderLabel: '第壹课',
    title: '单位等级、远程遮挡与衰减',
    subtitle: '认识 I~IV 阶单位等级，掌握远程视线阻挡、距离衰减与同时反击法则',
    estimatedTime: '约 2 分钟',
    tags: ['单位等级 I~IV', '远程遮挡', '距离衰减', '同时反击'],
    mentorQuote: '博丽灵梦：欢迎来到博丽神社演武场！先右键看清兵种的罗马数字等阶，再留意远程射击时的视线遮挡与距离衰减，灵活走位击退对手吧！',
    keyNotes: [
      {
        label: '单位等级',
        detail: '兵种分 I / II / III / IV 四阶（罗马数字徽章）：I 阶轻兵量大灵活，II 阶中坚含 2×2 大体型，III 阶多带施法，IV 阶为决战王牌；英雄显示 Lv 并亲临战阵。',
      },
      {
        label: '远程遮挡',
        detail: '高耸玄石碑、城墙与非相邻存活部队会完全阻挡射击视线（仅紧贴身旁的友军可越肩）；穿过灵竹林为半遮挡，伤害降一档。',
      },
      {
        label: '距离衰减',
        detail: '射程内 100% 满伤；超 1 倍射程降一档（50% 半伤）；超 2 倍射程或与半遮挡叠加降至 25%；遭敌贴身将封锁常规射击且近战伤害减半。',
      },
    ],
    manualDeployment: false,
    leftSlots: [
      { kind: 'hero', defId: 'hero_reimu', col: 2, row: 8 },
      { kind: 'creature', defId: 'ofuda_archer', count: 24, col: 2, row: 11 },
      { kind: 'creature', defId: 'exorcist_blade', count: 6, col: 5, row: 9 },
      { kind: 'creature', defId: 'shrine_komainu', count: 9, col: 3, row: 13 },
    ],
    rightSlots: [
      { kind: 'creature', defId: 'youkai_rabbit', count: 22, col: 10, row: 12 },
      { kind: 'creature', defId: 'hourai_doll', count: 8, col: 12, row: 9 },
      { kind: 'creature', defId: 'broom_caster', count: 10, col: 14, row: 12 },
    ],
    objectives: [
      {
        key: 'inspected_unit',
        title: '右键（或长按）查看单位档案，认识单位等级',
        hint: '右键任意单位打开详情卡：留意兵种 I~IV 阶罗马数字徽标与英雄 Lv，区分脆皮远程、2×2 重装与高阶主力。',
      },
      {
        key: 'moved_or_waited',
        title: '调整站位避开遮挡/拉近射程，或使用「等待 / 防御」',
        hint: '悬停敌军可预读视线阻挡与 100%/50%/25% 伤害衰减；点击可达空地拉近射程，或点「等待」延后出手。',
      },
      {
        key: 'attacked_enemy',
        title: '发动远程射击或近战交锋（留意衰减与同时反击）',
        hint: '优先在满伤射程内无遮挡射击！HoMM4 常规攻防会同时结算反击，先用远程压血可大幅减少敌军反击伤亡。',
      },
      {
        key: 'win_battle',
        title: '全歼演武敌军，通过第壹课',
        hint: '结合 I 阶弓手满伤齐射与 II 阶剑士/狛犬前排推进，击败全部演武敌军即可通关！',
      },
    ],
    completionText: '漂亮！你已经摸清了单位等级差异、远程遮挡与距离衰减，以及 HoMM4 经典的攻防反击节奏。',
  },
  {
    id: 'hero_magic',
    orderLabel: '第贰课',
    title: '高台加成、法术等级与施法蓝条',
    subtitle: '登上灵脉高台享减伤与加程，实战演练 1~5 阶法术、蓝条 MP、秘药与符卡',
    estimatedTime: '约 2 分钟',
    tags: ['高台加成', '法术等级 1~5 阶', '施法与蓝条', '秘药/符卡'],
    mentorQuote: '博丽灵梦：看我身旁亮起台阶的「灵脉高台」了吗？站上去既减远程伤害又大幅加施法射程！快带净邪巫女一起试试施法、蓝条与符卡吧！',
    keyNotes: [
      {
        label: '高台加成',
        detail: '驻守灵脉高台（Lv.2）时：承受来自低处的远程射击伤害 -25%，且所有有射程法术的施法距离 +50%！',
      },
      {
        label: '法术等级',
        detail: '五系法术分为 1~5 阶（魔导折本可按 壱~伍 阶筛选）；英雄对应魔法主技能达到几阶即可解锁几阶法术，阶位越高耗蓝越多、效果越强。',
      },
      {
        label: '施法与蓝条',
        detail: '脚底血条下方蓝色细条为灵力 MP（英雄与 III 阶净邪巫女均有蓝条）；施法无视灵竹林半遮挡，英雄每巡按灵性等子技能自动回蓝，也可喝秘药免费回蓝。',
      },
    ],
    manualDeployment: false,
    prechargeSpellCard: true,
    leftSlots: [
      // 博丽灵梦紧邻 (4, 10) 与 (5, 10) 两格灵脉高台，开局走 1 步即可登台！
      { kind: 'hero', defId: 'hero_reimu', col: 3, row: 10 },
      { kind: 'creature', defId: 'prayer_maiden', count: 6, col: 2, row: 11 },
      { kind: 'creature', defId: 'ofuda_archer', count: 22, col: 3, row: 8 },
    ],
    rightSlots: [
      { kind: 'creature', defId: 'youkai_rabbit', count: 22, col: 11, row: 11 },
      { kind: 'creature', defId: 'hourai_doll', count: 8, col: 12, row: 9 },
      { kind: 'creature', defId: 'broom_caster', count: 12, col: 14, row: 10 },
    ],
    objectives: [
      {
        key: 'climbed_highland',
        title: '指挥任意己方部队登上「灵脉高台」',
        hint: '博丽灵梦右侧紧邻两格灵脉高台（悬停地形卡显示「高台 Lv.2」）：站上去承受低处远程伤害 -25%，施法距离 +50%！',
      },
      {
        key: 'cast_spell',
        title: '打开「魔导折本」，按法术等级消耗蓝条施放 1 门法术',
        hint: '轮到博丽灵梦或 III 阶净邪巫女时打开「魔导折本」，可按 壱~伍 阶筛选法术；施法消耗脚下蓝色灵力条 MP，无视灵竹林遮挡。',
      },
      {
        key: 'used_potion',
        title: '饮用 1 次腰带「秘药」（不耗回合行动权）',
        hint: '轮到博丽灵梦时点击右侧「秘药」回血或回蓝；秘药每回合限 1 次且不消耗本次施法或攻击机会！',
      },
      {
        key: 'declared_spell_card',
        title: '宣言专属符卡【梦想天生】',
        hint: '英雄每巡自然积攒 +5% 符卡充能，本课开局已预充至 100%，在魔导折本底部点击「宣言符卡」发动结界奥义！',
      },
      {
        key: 'win_battle',
        title: '击败演武对手，通过第贰课',
        hint: '依托高台减伤与加程优势，配合巫女治疗、生命法术与符卡稳稳拿下胜利吧！',
      },
    ],
    completionText: '精彩绝伦！善用灵脉高台的 -25% 远伤与 +50% 施法射程，再配合蓝条控费与符卡爆发，战局尽在掌握！',
  },
  {
    id: 'deployment_class',
    orderLabel: '第叁课',
    title: '战前布阵抢高台与全等阶配阵',
    subtitle: '战前直接抢占布阵区高台，查看英雄的魔法阶位与回蓝，指挥 I~IV 全等阶协同作战',
    estimatedTime: '约 3 分钟',
    tags: ['战前抢高台', 'I~IV 全等阶', '36 技能树', '蓝量与法术阶'],
    mentorQuote: '博丽灵梦：真正的博弈从开战前就开始了！先在红方高亮区把远程或英雄直接摆上「灵脉高台」，再翻开我的档案看看每轮能回复多少灵力吧！',
    keyNotes: [
      {
        label: '布阵抢高台',
        detail: '红方高亮布阵区前沿（偏中下）与北侧均藏有灵脉高台！开战前把射手或施法者摆上高台，首回合即可享有 -25% 远伤与 +50% 施法距离。',
      },
      {
        label: '技能与蓝量',
        detail: '灵梦的初始灵性为 4 阶，灵力上限增加 40 点，每轮回复 4 点。可在「英雄档案」中查看。',
      },
      {
        label: 'I~IV 阶协同',
        detail: '本课集齐 I 阶弓手、II 阶 2×2 狛犬、III 阶施法巫女与 IV 阶王牌神使：大体型重装卡位护航，后排施法与远程安心输出。',
      },
    ],
    manualDeployment: true,
    leftSlots: [
      { kind: 'hero', defId: 'hero_reimu', col: -1, row: 7 },
      { kind: 'creature', defId: 'ofuda_archer', count: 24, col: 2, row: 9 },
      { kind: 'creature', defId: 'shrine_komainu', count: 10, col: 1, row: 11 },
      { kind: 'creature', defId: 'prayer_maiden', count: 6, col: -1, row: 10 },
      { kind: 'creature', defId: 'hakurei_seraph', count: 2, col: 2, row: 5 },
    ],
    rightSlots: [
      { kind: 'creature', defId: 'might_berserker', count: 22, col: 18, row: 15 },
      { kind: 'creature', defId: 'might_javelineer', count: 18, col: 20, row: 9 },
      { kind: 'creature', defId: 'might_oni_vanguard', count: 9, col: 19, row: 13 },
      { kind: 'creature', defId: 'might_crimson_thunderbird', count: 2, col: 17, row: 10 },
    ],
    objectives: [
      {
        key: 'deployed_on_highland',
        title: '在布阵阶段将任意部队部署上「灵脉高台」',
        hint: '点选御札弓手或博丽灵梦，部署至红方高亮区前沿中下或北侧的「灵脉高台」格（悬停右侧地形卡会显示「灵脉高台」），抢占开局地形红利！',
      },
      {
        key: 'inspected_hero',
        title: '查看灵梦的英雄档案',
        hint: '点击顶栏「英雄档案」或右键灵梦，在生命魔法下查看她的灵性阶位。',
      },
      {
        key: 'win_battle',
        title: '点击「开始战斗」，率领 I~IV 阶全编队克敌制胜',
        hint: '点击顶栏「开始战斗」锁阵开战，让 II 阶狛犬护卫、III 阶巫女支援、IV 阶神使压阵，赢下毕业演武！',
      },
    ],
    completionText: '恭喜毕业！你已全面掌握单位等级、高台加成、远程遮挡衰减、法术等级与蓝条运转，去首页开启实战或联机大厅一展身手吧！',
  },
];

export function getTutorialLessonSpec(lessonId: TutorialLessonId): TutorialLessonSpec {
  return TUTORIAL_LESSONS.find((l) => l.id === lessonId) ?? TUTORIAL_LESSONS[0];
}

export function getNextTutorialLessonId(lessonId: TutorialLessonId): TutorialLessonId | null {
  const idx = TUTORIAL_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx < 0 || idx + 1 >= TUTORIAL_LESSONS.length) return null;
  return TUTORIAL_LESSONS[idx + 1].id;
}

/** 为启用手动布阵的教程课程生成红方教学布阵预览战局 */
export function createTutorialDeploymentPreview(
  lessonId: TutorialLessonId,
  existingHeroBuild?: HeroBuildSnapshot,
  catalog: CombatContentCatalog = TOUHOU_CATALOG,
): { state: BattleState; events: CombatEvent[] } {
  const spec = getTutorialLessonSpec(lessonId);
  const map = buildShrineNightBattleMap();
  const created = createBattleState(
    {
      battleId: `tutorial_deploy_${spec.id}`,
      seed: 20261205,
      mapWidth: map.width,
      mapHeight: map.height,
      tiles: map.tiles,
      leftSlots: spec.leftSlots,
      rightSlots: [],
      controllers: { left: 'human', right: 'ai' },
      balancePreset: 'equilibris_tuned',
      heroBuilds: existingHeroBuild ? { left: existingHeroBuild } : undefined,
    },
    catalog,
  );
  created.state.actionLog = [
    `【${spec.orderLabel} · ${spec.title}】请先将部队部署上灵脉高台并查看英雄档案，确认后点击「开始战斗」。`,
  ];
  return created;
}

/** 构建指定教程课程的精简演武战局（支持传入布阵阶段确认的自定义站位与英雄职业选择） */
export function createTutorialBattle(
  lessonId: TutorialLessonId,
  options?: {
    placements?: DeploymentPlacement[];
    heroBuild?: HeroBuildSnapshot;
  },
  catalog: CombatContentCatalog = TOUHOU_CATALOG,
): { state: BattleState; events: CombatEvent[] } {
  const spec = getTutorialLessonSpec(lessonId);
  const map = buildShrineNightBattleMap();

  let leftSlots = spec.leftSlots;
  if (options?.placements?.length) {
    const validated = validateAndApplyDeploymentSlots({
      tiles: map.tiles,
      defaultSlots: spec.leftSlots,
      placements: options.placements,
      side: 'left',
      catalog,
      projection: SHRINE_FIELD_PROJECTION,
    });
    if (validated.ok) {
      leftSlots = validated.slots;
    }
  }

  const heroBuilds: Partial<Record<SideId, HeroBuildSnapshot>> | undefined = options?.heroBuild
    ? { left: options.heroBuild }
    : undefined;

  const created = createBattleState(
    {
      battleId: `tutorial_${spec.id}`,
      seed: 20261205,
      mapWidth: map.width,
      mapHeight: map.height,
      tiles: map.tiles,
      leftSlots,
      rightSlots: spec.rightSlots,
      controllers: { left: 'human', right: 'ai' },
      balancePreset: 'equilibris_tuned',
      heroBuilds,
    },
    catalog,
  );

  // 第贰课等需要即时演示符卡宣言的课程：开局预充至 100% 充能
  if (spec.prechargeSpellCard) {
    for (const unit of Object.values(created.state.units)) {
      if (unit.side === 'left' && unit.kind === 'hero') {
        unit.spellCardCharge = 100;
      }
    }
  }

  created.state.actionLog = [`【${spec.orderLabel} · ${spec.title}】演武开始！请按左下角演武教习指引完成目标。`];
  return created;
}
