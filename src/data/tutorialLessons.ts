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
    mentorQuote: '让弓手先挑一条好射线。出手前看一眼预计伤害，再决定要不要靠近。',
    keyNotes: [
      {
        label: '单位等级',
        detail: '档案中的罗马数字 I 至 IV 代表兵种阶位。英雄显示 Lv 和等级，和部队一起上阵。',
      },
      {
        label: '远程遮挡',
        detail: '高耸障碍和挡路的部队会截断射线。射手能越过紧邻的友军射击，穿过灵竹林时伤害降一档。',
      },
      {
        label: '距离衰减',
        detail: '射程内可打满伤害，超出射程后依次降至 50%、25%。半遮挡也会降低伤害，普通射手被贴身后无法射击。',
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
        title: '查看任意单位档案',
        hint: '右键点击或长按棋子打开档案。找一找头像旁的罗马数字，看看这队兵属于哪一阶。',
      },
      {
        key: 'moved_or_waited',
        title: '移动、等待或防御一次',
        hint: '选可达空格靠近目标，或选「等待」延后行动。需要守住位置时可以选「防御」。',
      },
      {
        key: 'attacked_enemy',
        title: '发动一次射击或近战攻击',
        hint: '选中敌军查看预计折损。常规近战中双方同时出手，先用弓手削减对方兵力，可以减少反击损失。',
      },
      {
        key: 'win_battle',
        title: '击败全部敌军',
        hint: '让退魔剑士和镇守狛犬挡住靠近的敌军，给弓手留出射击空间。',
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
    mentorQuote: '先让我登上右边的高台，看看法术能打多远。我的符卡已经充满，可以直接试用。',
    keyNotes: [
      {
        label: '高台加成',
        detail: '站上灵脉高台，来自低处的远程射击伤害降低 25%，普通法术的施法距离增加 50%。固定距离的法术不加程。',
      },
      {
        label: '法术等级',
        detail: '法术分为一至五阶，英雄的各系魔法主技能决定该系可用的最高阶位。打开「魔导」可按阶位筛选。',
      },
      {
        label: '施法与蓝条',
        detail: '兵牌旁的蓝条表示剩余灵力。施法会消耗灵力，英雄可靠灵性等技能逐轮恢复，也可以饮用秘药补充。',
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
        title: '让一队友军登上灵脉高台',
        hint: '灵梦右边有两格高台。选中其中一格落脚，看看施法距离的变化。',
      },
      {
        key: 'cast_spell',
        title: '施放一次法术',
        hint: '轮到灵梦或净邪巫女时，点击「魔导」，选择法术并指定目标。施法后留意兵牌旁的蓝条。',
      },
      {
        key: 'used_potion',
        title: '使用一次秘药',
        hint: '轮到灵梦时点「秘药」，选择能补充生命或灵力的药剂。每轮限用一次，喝完仍可攻击或施法。',
      },
      {
        key: 'declared_spell_card',
        title: '宣言灵符「梦想天生」',
        hint: '本课开局符卡已充满。轮到灵梦时点「魔导」，在左页选择「梦想天生」并确认宣言。',
      },
      {
        key: 'win_battle',
        title: '击败全部敌军',
        hint: '利用高台扩大施法范围，让净邪巫女支援前排，弓手从后方射击。',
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
    mentorQuote: '开战前就能抢到高台。把弓手放上去，再让狛犬护住前排，给后面的巫女留出位置。',
    keyNotes: [
      {
        label: '布阵抢高台',
        detail: '红方布阵区的北侧和前沿中下方都有高台。把弓手或英雄放上去，第一轮就能利用地形优势。',
      },
      {
        label: '技能与蓝量',
        detail: '灵梦的四阶灵性可增加 40 点灵力上限，每轮额外恢复 4 点灵力。打开英雄档案即可查看。',
      },
      {
        label: 'I~IV 阶协同',
        detail: '用 II 阶镇守狛犬保护 I 阶弓手，III 阶净邪巫女负责支援，IV 阶神使负责突破。',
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
        title: '开战前把一队友军放上高台',
        hint: '点选弓手或灵梦，再点红方高亮区域内的灵脉高台。与已有部队交换位置也可以。',
      },
      {
        key: 'inspected_hero',
        title: '查看灵梦的英雄档案',
        hint: '点布阵栏的「英雄」，或右键点击、长按灵梦。在生命魔法下查看她的灵性阶位。',
      },
      {
        key: 'win_battle',
        title: '确认布阵并击败全部敌军',
        hint: '点「开始战斗」锁定阵型。让狛犬守住弓手身前的位置，再让神使向敌军后排推进。',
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
