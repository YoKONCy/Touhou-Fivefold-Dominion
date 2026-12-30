/**
 * Vue 3 + Pinia 战斗状态桥
 * 完整支持：
 * - 4 种多格碰撞体积（1×1 / 1×2 / 2×1 / 2×2）精准点选与多向近战落脚选位
 * - 原版 HoMM4 极简和风卷轴右侧栏 + 4 类按需展开二级 HUD（术式符卡 / 药水 / 战报 / 设置）
 * - 原版 HoMM4 右键任意单位弹出单位详情卡（UnitDetailModal）
 * - 光标跟随预估伤害范围与兵力折损浮标 + 6 态像素动画战术指针
 * - 悬停选位、施法诊断、指针计算与舞台高亮构建已拆分至 src/ui/store/*
 */

import { legalCannonAimHexes } from '@core/combat/terrainAndTrajectory';
import { battlefieldViewer, hasPhysicalShot } from '@core/spells/orderTech';
import { unitVisibleTo } from '@core/spells/stealth';
import { groundStrokeRules, isGroundStroke } from '@core/spells/quicksand';
import { isUnitOnHighlandPlatform } from '@core/spells/helpers';
import { BOULDER_THROW_TITLE, formatBattleSpellTitle } from '@core/spells/titles';
import { defineStore } from 'pinia';
import { createEncounterBattle, encounterFaction } from '@data/encounterBattle';
import type { Encounter } from '../strategy/rehearsal';
import { computed, ref, shallowRef } from 'vue';
import {
  AI_DIFFICULTY_META,
  chooseTacticalAiCommand,
  type AiDifficulty,
} from '@ai/tacticalAi';
import { soundEngine, type AudioSettings, type BgmPlaybackState } from '@audio/index';
import { getAttackStatusRestriction, getCastingRestriction, getPeaceRestriction, getRangedSealLabel, isRangedSealed } from '@core/combat/actionRestrictions';
import {
  AREA_RANGED_RADIUS,
  canDeployFootprintAt,
  canModifyHeroClassOrBuild,
  canSwapDeployedUnits,
  checkAreaRangedCapability,
  checkRangedCapability,
  dispatchCombatCommand,
  extractDeploymentPlacementsFromState,
  extractHeroBuildFromState,
  findCorpseTargetAtHex,
  findVisibleUnitAtHex,
  getDeploymentZoneHexKeys,
  getEffectiveSpellManaCost,
  getEffectiveSpellRange,
  getTerrainTacticalInfo,
  getUnitOccupiedHexes,
  getUnitReachableMap,
  isEngagedInMelee,
  previewAreaRangedAttack,
  previewAttack,
  selectHeroAdvancedClass,
} from '@core/combatEngine';
import { getFootprintHexes, getHexRange, hexEquals, hexKey, hexLine, type HexCoord, type HexTile } from '@core/hex';
import {
  computeUnitStats,
  resolveActiveArtifactSets,
  resolveAdvancedClass,
  resolveEligibleAdvancedClasses,
} from '@core/modifiers';
import type {
  AreaRangedPreview,
  BattleState,
  BattleUnit,
  CombatCommand,
  SideId,
  SpellDef,
} from '@core/types';
import {
  createDeploymentPreviewBattle,
  createOnlineDeploymentPreviewBattle,
  createOnlineMatchBattle,
  createReimuVsMarisaBattle,
  PLAYABLE_FACTION_META,
  TOUHOU_CATALOG,
  type BattleLineups,
  type LineupVariant,
  type PlayableFactionId,
  type PresetBattleOptions,
} from '@data/battlePresets';
import {
  createTutorialBattle,
  createTutorialDeploymentPreview,
  getNextTutorialLessonId,
  getTutorialLessonSpec,
  type TutorialLessonId,
  type TutorialObjectiveKey,
} from '@data/tutorialLessons';
import { SHRINE_FIELD_PROJECTION } from '@data/definitions';
import {
  computeBattleStateHash,
  OnlineSessionClient,
  OrderedCommandBuffer,
  replayOnlineHistory,
  type BalancePreset,
  type OnlineDeploymentDraft,
  type OnlineMatchConfig,
  type OnlineSessionView,
  type RealtimeTransport,
  type SequencedCommand,
} from '@net/index';
import type { BattleStage, GridVisibilityMode, StageOverlayHints } from '@renderer/battleStage';
import { useViewportInput } from '@ui/composables/useViewportInput';
import { buildBattleOverlayHints } from './store/overlayHints';
import {
  computeHoverSpellContext,
  computeTacticalCursor,
  pickDirectionalMeleeApproach,
} from './store/targeting';
import type {
  HoverAttackContext,
  HoverSpellContext,
  SecondaryDrawerType,
  SpellCardBannerState,
  TacticalCursorKind,
  TacticalCursorState,
  TouchActionSummary,
  UnitDetailModalState,
} from './store/types';

export type {
  HoverAttackContext,
  HoverSpellContext,
  SecondaryDrawerType,
  SpellCardBannerState,
  TacticalCursorKind,
  TacticalCursorState,
  TouchActionSummary,
  UnitDetailModalState,
};

const STORAGE_COMPLETED_TUTORIALS = 'touhou_h4_completed_tutorials';

function loadCompletedTutorialLessons(): TutorialLessonId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage?.getItem(STORAGE_COMPLETED_TUTORIALS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is TutorialLessonId => id === 'basics' || id === 'hero_magic' || id === 'deployment_class',
    );
  } catch {
    return [];
  }
}

function persistCompletedTutorialLessons(list: TutorialLessonId[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(STORAGE_COMPLETED_TUTORIALS, JSON.stringify(list));
  } catch {
    // 隐私模式或无存储环境静默降级
  }
}

export const useBattleStore = defineStore('battle', () => {
  /** 当前主界面层级：默认进入游戏首页，开战或进入联机布阵/对局后切换至战场舞台 */
  const activeScreen = ref<'home' | 'battle'>('home');
  const rehearsal = shallowRef<Encounter>();
  let leaveValleyBattle: ((choose: boolean) => void) | undefined;
  /** 独立四大模式：单人人机 / 双人热座 / 官方联机 / 独立新手教程 */
  const mode = ref<'vs_ai' | 'hotseat' | 'online' | 'tutorial'>('vs_ai');
  const aiDifficulty = ref<AiDifficulty>('master');
  const balancePreset = ref<BalancePreset>('equilibris_tuned');
  const lineupVariants = ref<BattleLineups>({ left: 'A', right: 'A' });
  const leftFaction = ref<PlayableFactionId>('death');
  const rightFaction = ref<PlayableFactionId>('life');
  const gridMode = ref<GridVisibilityMode>('hidden');
  const springScene = ref(true);

  /** 独立新手教程模式状态（完全隔离于常规三模式的选阵与难度配置） */
  const tutorialLessonId = ref<TutorialLessonId>('basics');
  const tutorialCompletedObjectives = ref<TutorialObjectiveKey[]>([]);
  const tutorialCompletedLessons = ref<TutorialLessonId[]>(loadCompletedTutorialLessons());
  const tutorialGuideCollapsed = ref(false);
  const isTutorialMode = computed(() => mode.value === 'tutorial');
  const currentTutorialLesson = computed(() => getTutorialLessonSpec(tutorialLessonId.value));
  const nextTutorialLessonId = computed(() => getNextTutorialLessonId(tutorialLessonId.value));
  const currentTutorialNextObjective = computed(
    () =>
      currentTutorialLesson.value.objectives.find(
        (obj) => !tutorialCompletedObjectives.value.includes(obj.key),
      ) ?? null,
  );
  const audioSettings = ref<AudioSettings>(soundEngine.getSettings());
  const bgmState = ref<BgmPlaybackState>(soundEngine.getBgmPlaybackState());
  soundEngine.subscribeBgmChange((snapshot) => {
    bgmState.value = snapshot;
  });

  /** 联机会话客户端与有序指令队列 */
  let onlineClient = new OnlineSessionClient();
  const onlineView = ref<OnlineSessionView>(onlineClient.getView());
  const onlineAppliedSeq = ref(0);
  const onlineCommandBuffer = new OrderedCommandBuffer();
  let isDrainingOnlineQueue = false;

  const onlineLocalSide = computed<SideId | null>(() =>
    mode.value === 'online' ? onlineView.value.localSide : null,
  );
  const isOnlinePendingAck = computed(() =>
    mode.value === 'online' && Boolean(onlineView.value.pendingReqId),
  );
  /** 当前是否处于联机开局战前战术布阵阶段（仅联机模式启用） */
  const isOnlineDeploying = computed(() =>
    mode.value === 'online' && onlineView.value.room?.status === 'deploying',
  );
  const manualLocalDeployment = ref(false);
  const localDeploySide = ref<SideId | null>(null);
  const deploymentSide = computed(() => mode.value === 'online'
    ? (isOnlineDeploying.value ? onlineLocalSide.value : null)
    : localDeploySide.value);
  const isDeploying = computed(() => deploymentSide.value !== null);
  type LocalArmySetup = Pick<PresetBattleOptions, 'placements' | 'heroBuilds'>;
  let localArmySetup: LocalArmySetup = {};
  const onlineDeploymentDraft = computed<OnlineDeploymentDraft | null>(() =>
    isOnlineDeploying.value ? (onlineView.value.room?.deploymentDraft ?? null) : null,
  );
  const isLocalDeploymentLocked = computed(() => {
    if (!isOnlineDeploying.value || !onlineLocalSide.value) return false;
    return Boolean(onlineView.value.room?.slots[onlineLocalSide.value]?.deploymentLocked);
  });
  const isPeerDeploymentLocked = computed(() => {
    if (!isOnlineDeploying.value || !onlineLocalSide.value) return false;
    const peerSide: SideId = onlineLocalSide.value === 'left' ? 'right' : 'left';
    return Boolean(onlineView.value.room?.slots[peerSide]?.deploymentLocked);
  });
  /** 布阵阶段当前点选准备挪位/互换的己方部队 ID */
  const selectedDeployUnitId = ref<string | null>(null);

  function createConfiguredBattle(seed?: number, setup?: LocalArmySetup) {
    return createReimuVsMarisaBattle({
      mode: mode.value === 'tutorial' ? 'vs_ai' : mode.value,
      localSide: onlineLocalSide.value ?? 'left',
      balancePreset: balancePreset.value,
      lineupVariant: lineupVariants.value,
      leftFaction: leftFaction.value,
      rightFaction: rightFaction.value,
      seed,
      ...setup,
    });
  }
  const battleState = shallowRef<BattleState>(createConfiguredBattle().state);
  const stateVersion = ref(1);

  const { isTouchMode } = useViewportInput();
  const isAnimating = ref(false);
  const hoveredHex = ref<HexCoord | null>(null);
  const pointerPos = ref<{ x: number; y: number } | null>(null);
  const hoverVirtualPos = ref<{ x: number; y: number } | null>(null);
  /** 触控模式下已轻触锁定的预览六边形（二段确认：首触预览，再触或点确认执行） */
  const touchPreviewHex = ref<HexCoord | null>(null);
  /** 触控/手动指定的近战落脚格（支持点选高亮金格或点击「换位」按钮切换方向） */
  const manualApproachHex = ref<HexCoord | null>(null);
  const inspectedUnitId = ref<string | null>(null);
  const selectedSpellId = ref<string | null>(null);
  /** 二步法术（如瞬息传送 unit_to_hex、殉道替伤/血祭复生 ally_to_ally）已选定的第一位单位 ID */
  const pendingSpellFirstUnitId = ref<string | null>(null);
  const windmillCenter = ref<HexCoord | null>(null);
  const quicksandPath = ref<HexCoord[]>([]);
  const declaringSpellCard = ref(false);
  /** 掷山大力鬼专属：飞石轰击瞄空投岩模式（允许点击全图任意空地或单位格投掷 2 环 AOE 巨岩） */
  const cannonTargetId = ref<string>();
  const areaRangedAimMode = ref(false);
  /** 远程单位（且未被近战禁手）主动切换的强制近战模式 */
  const forceMeleeMode = ref(false);
  const activeDrawer = ref<SecondaryDrawerType>('none');
  /** 原版 HoMM4 右键任意单位弹出的详情浮窗 */
  const detailModal = ref<UnitDetailModalState | null>(null);
  /** 申请投降二次确认弹窗开关（全模式防误触） */
  const surrenderConfirmOpen = ref(false);
  /** 战前整备暂停 AI 开关（打开英雄整备期间允许切换已解锁进阶职业，关窗后恢复开战） */
  const isPreBattlePrep = ref(false);
  const toastMessage = ref<string | null>(null);

  const spellCardBanner = ref<SpellCardBannerState>({
    visible: false,
    name: '',
    subtitle: '',
    themeColor: '#e64c65',
    accentColor: '#ffe08a',
  });

  let stageRef: BattleStage | null = null;
  /** AI 循环单实例互斥与代际取消控制（杜绝并发 AI 循环越权替玩家执行 WAIT/操作） */
  let aiLoopEpoch = 0;
  let activeAiLoopEpoch: number | null = null;
  let aiDelayTimer: ReturnType<typeof setTimeout> | null = null;
  let aiDelayResolve: (() => void) | null = null;

  function cancelAiDelay(): void {
    if (aiDelayTimer !== null) {
      clearTimeout(aiDelayTimer);
      aiDelayTimer = null;
    }
    if (aiDelayResolve) {
      const resolve = aiDelayResolve;
      aiDelayResolve = null;
      resolve();
    }
  }

  function stopAiLoop(): void {
    aiLoopEpoch += 1;
    activeAiLoopEpoch = null;
    cancelAiDelay();
  }
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  let bannerTimer: ReturnType<typeof setTimeout> | null = null;

  function visibleUnit(id: string | null): BattleUnit | null {
    const state = battleState.value;
    const unit = id && state.units[id];
    return unit && unitVisibleTo(state, unit, battlefieldViewer(state)) ? unit : null;
  }

  const activeUnit = computed<BattleUnit | null>(() => {
    void stateVersion.value;
    const id = battleState.value.activeUnitId;
    return visibleUnit(id);
  });

  const isHumanTurn = computed(() => {
    void stateVersion.value;
    const u = activeUnit.value;
    if (!u || battleState.value.phase !== 'active' || isDeploying.value) return false;
    if (mode.value === 'online') {
      if (onlineView.value.transportState !== 'connected') return false;
      if (onlineView.value.pendingReqId) return false;
      if (onlineView.value.room?.status !== 'playing') return false;
    }
    return battleState.value.controllers[u.side] === 'human';
  });

  /** 当前申请投降所代表的阵营（联机=本机阵营，热座=当前行动方，单机=红方） */
  const surrenderSide = computed<SideId>(() => {
    void stateVersion.value;
    if (mode.value === 'online') {
      return onlineLocalSide.value ?? 'left';
    }
    if (mode.value === 'hotseat') {
      return activeUnit.value?.side ?? 'left';
    }
    return 'left';
  });

  /** 当前是否允许申请投降（对局进行中即可随时发起，联机模式下无需等待己方回合） */
  const canSurrender = computed(() => {
    void stateVersion.value;
    if (battleState.value.phase !== 'active' || isDeploying.value) return false;
    if (mode.value === 'online') {
      return (
        onlineView.value.room?.status === 'playing' &&
        onlineView.value.transportState === 'connected' &&
        !onlineView.value.pendingReqId &&
        Boolean(onlineLocalSide.value)
      );
    }
    return true;
  });

  const activePeaceRestriction = computed(() => {
    void stateVersion.value;
    return activeUnit.value ? getPeaceRestriction(activeUnit.value) : null;
  });
  const activeCastingRestriction = computed(() => {
    void stateVersion.value;
    return activeUnit.value ? getCastingRestriction(battleState.value, activeUnit.value) : null;
  });

  /** 当前行动单位是否具备「远程 / 近战」切换前提（有远程且没有被近战禁手） */
  const canToggleAttackMode = computed(() => {
    void stateVersion.value;
    const u = activeUnit.value;
    return Boolean(
      u &&
        u.status === 'alive' &&
        isHumanTurn.value &&
        battleState.value.phase === 'active' &&
        hasPhysicalShot(u) &&
        !u.abilities.noMelee,
    );
  });

  /** 若满足切换前提但当前因禁射/无弹/贴身而无法远程射击，返回具体原因 */
  const rangedBlockedReason = computed<string | null>(() => {
    void stateVersion.value;
    const u = activeUnit.value;
    if (!u || !hasPhysicalShot(u)) return null;
    if (isRangedSealed(u)) return `「${getRangedSealLabel(u)}」封锁远程射击`;
    if (!u.abilities.unlimitedShots && u.ammo <= 0) return u.abilities.noMelee ? '弹药已耗尽' : '弹药已耗尽，仅可近战';
    if (!u.abilities.noMelee && !u.abilities.closeDefenseShot && isEngagedInMelee(battleState.value, u)) return '敌军贴身接战，仅可近战';
    return null;
  });

  /** 当前行动单位的有效攻击模式（供右侧切换匾与预览逻辑共用） */
  const effectiveAttackMode = computed<'ranged' | 'melee'>(() => {
    if (!canToggleAttackMode.value) {
      return activeUnit.value && hasPhysicalShot(activeUnit.value) && !isRangedSealed(activeUnit.value) ? 'ranged' : 'melee';
    }
    return forceMeleeMode.value || Boolean(rangedBlockedReason.value) ? 'melee' : 'ranged';
  });

  /** 当前行动单位是否可开启「飞石轰击」瞄空投岩模式 */
  const canAreaRangedAim = computed(() => {
    void stateVersion.value;
    const u = activeUnit.value;
    return Boolean(
      u &&
        u.status === 'alive' &&
        isHumanTurn.value &&
        battleState.value.phase === 'active' &&
        u.abilities.areaRanged &&
        hasPhysicalShot(u) &&
        !activePeaceRestriction.value &&
        !rangedBlockedReason.value,
    );
  });

  /** 判断掷山大力鬼在常规远程模式下悬停/点击某格时是否自动启用 2 环飞石轰击（含超射程瞄敌人附近空地） */
  function isAutoAreaRangedHex(
    st: BattleState,
    act: BattleUnit,
    hex: HexCoord,
    reachableKeys: ReadonlySet<string>,
  ): boolean {
    if (!canAreaRangedAim.value || effectiveAttackMode.value !== 'ranged') return false;
    if (selectedSpellId.value || declaringSpellCard.value) return false;
    if (!st.tiles[hexKey(hex)]) return false;
    if (getUnitOccupiedHexes(act).some((h) => hexEquals(h, hex))) return false;

    const standing = findVisibleUnitAtHex(st, hex, false);
    if (act.abilities.cannonMinRange) return legalCannonAimHexes(st, act, standing ?? undefined, TOUHOU_CATALOG).length > 0;
    if (standing) {
      if (standing.side === act.side || getAttackStatusRestriction(st, act, standing, TOUHOU_CATALOG)) return false;
      const areaCap = checkAreaRangedCapability(st, act, hex, TOUHOU_CATALOG);
      if (areaCap.canRanged) return true;
      // 视线被遮挡且近战也可走过去劈砍时，让位于常规近战走位；否则展示红色远程受阻诊断
      return !previewAttack(st, act.id, standing.id, TOUHOU_CATALOG, undefined, true).valid;
    }

    // 常规模式下可达空地保留给正常移动；超出本回合移动范围（含超射程）且 2 环内能波及敌军的空地自动支持直接投岩落点！
    if (reachableKeys.has(hexKey(hex))) return false;
    const blastKeys = new Set(getHexRange(hex, AREA_RANGED_RADIUS).map(hexKey));
    for (const candidate of Object.values(st.units)) {
      if (candidate.status !== 'alive' || candidate.side === act.side || !unitVisibleTo(st, candidate, act.side)) continue;
      if (candidate.statusEffects?.sanctuary) continue;
      if (getUnitOccupiedHexes(candidate).some((h) => blastKeys.has(hexKey(h)))) {
        return true;
      }
    }
    return false;
  }

  /** 按回合缓存当前行动单位的可达六边形图与可攻击敌军列表 */
  const activeReachableMap = computed(() => {
    void stateVersion.value;
    const st = battleState.value;
    const act = activeUnit.value;
    if (!act || !isHumanTurn.value || isAnimating.value || st.phase !== 'active') {
      return null;
    }
    return getUnitReachableMap(st, act, TOUHOU_CATALOG);
  });

  const activeReachableHexKeys = computed<ReadonlySet<string>>(() => {
    const map = activeReachableMap.value;
    return map ? new Set(map.costs.keys()) : new Set<string>();
  });

  /** 掷山大力鬼处于瞄空投岩模式，或常规远程悬停敌军/敌人附近空地（含超射程）时的 2 环全伤落点预估 */
  const hoveringCannonTarget = computed(() => {
    const act = activeUnit.value, hex = hoveredHex.value, st = battleState.value;
    if (isAnimating.value || detailModal.value || activeDrawer.value === 'spells' || !act?.abilities.cannonMinRange ||
        !hex || !canAreaRangedAim.value || effectiveAttackMode.value !== 'ranged' ||
        selectedSpellId.value || declaringSpellCard.value) return false;
    const selected = cannonTargetId.value ? st.units[cannonTargetId.value] : undefined;
    if (legalCannonAimHexes(st, act, selected, TOUHOU_CATALOG).some(h => hexEquals(h, hex))) return false;
    return legalCannonAimHexes(st, act, findVisibleUnitAtHex(st, hex, false) ?? undefined, TOUHOU_CATALOG).length > 0;
  });

  const hoverAreaRangedPreview = computed<AreaRangedPreview | null>(() => {
    void stateVersion.value;
    if (
      isAnimating.value ||
      battleState.value.phase !== 'active' ||
      detailModal.value ||
      activeDrawer.value === 'spells' ||
      !isHumanTurn.value
    ) {
      return null;
    }
    const act = activeUnit.value;
    const hex = hoveredHex.value;
    if (!act || !hex || !act.abilities.areaRanged) return null;
    if (!areaRangedAimMode.value && !isAutoAreaRangedHex(battleState.value, act, hex, activeReachableHexKeys.value)) {
      return null;
    }
    if (act.abilities.cannonMinRange && !cannonTargetId.value) return null;
    return previewAreaRangedAttack(battleState.value, act.id, hex, TOUHOU_CATALOG, cannonTargetId.value);
  });

  const activeAttackableUnitIds = computed<ReadonlySet<string>>(() => {
    void stateVersion.value;
    const st = battleState.value;
    const act = activeUnit.value;
    const set = new Set<string>();
    if (!act || !isHumanTurn.value || isAnimating.value || st.phase !== 'active') {
      return set;
    }
    const useForceMelee = canToggleAttackMode.value && forceMeleeMode.value;
    for (const enemy of Object.values(st.units)) {
      if (enemy.status !== 'alive' || enemy.side === act.side) continue;
      if (previewAttack(st, act.id, enemy.id, TOUHOU_CATALOG, undefined, useForceMelee).valid) {
        set.add(enemy.id);
      }
    }
    return set;
  });

  const inspectedUnit = computed<BattleUnit | null>(() => {
    void stateVersion.value;
    const id = inspectedUnitId.value ?? battleState.value.activeUnitId;
    return visibleUnit(id);
  });

  const inspectedStats = computed(() => {
    void stateVersion.value;
    const u = inspectedUnit.value;
    if (!u) return null;
    return computeUnitStats(u, battleState.value, TOUHOU_CATALOG);
  });

  const inspectedAdvancedClass = computed(() => {
    void stateVersion.value;
    const u = inspectedUnit.value;
    if (!u || u.kind !== 'hero') return null;
    return resolveAdvancedClass(
      u.skills,
      TOUHOU_CATALOG.advancedClasses,
      u.subSkills,
      u.selectedAdvancedClassId,
    );
  });

  const inspectedArtifactSets = computed(() => {
    void stateVersion.value;
    const u = inspectedUnit.value;
    if (!u || u.kind !== 'hero') return [];
    return resolveActiveArtifactSets(
      u.equippedArtifactIds,
      TOUHOU_CATALOG.artifacts,
      TOUHOU_CATALOG.artifactSets,
    );
  });

  /** 右键详情卡对应的完整单位与属性快照 */
  const detailModalUnit = computed<BattleUnit | null>(() => {
    void stateVersion.value;
    if (!detailModal.value) return null;
    return battleState.value.units[detailModal.value.unitId] ?? null;
  });

  const detailModalStats = computed(() => {
    void stateVersion.value;
    const u = detailModalUnit.value;
    if (!u) return null;
    return computeUnitStats(u, battleState.value, TOUHOU_CATALOG);
  });

  const detailModalAdvancedClass = computed(() => {
    void stateVersion.value;
    const u = detailModalUnit.value;
    if (!u || u.kind !== 'hero') return null;
    return resolveAdvancedClass(
      u.skills,
      TOUHOU_CATALOG.advancedClasses,
      u.subSkills,
      u.selectedAdvancedClassId,
    );
  });

  /** 详情英雄当前已满足解锁条件的全部可切换进阶职业 */
  const detailModalEligibleClasses = computed(() => {
    void stateVersion.value;
    const u = detailModalUnit.value;
    if (!u || u.kind !== 'hero') return [];
    return resolveEligibleAdvancedClasses(u.skills, u.subSkills, TOUHOU_CATALOG.advancedClasses);
  });

  /** 当前是否处于战斗场景外（战前整备、联机布阵未锁定己方英雄或战后），允许自由切换已解锁的进阶职业 */
  const canModifyHeroBuild = computed(() => {
    void stateVersion.value;
    if (mode.value === 'online' || isDeploying.value) {
      const u = detailModalUnit.value;
      return Boolean(
        isDeploying.value &&
          !isLocalDeploymentLocked.value &&
          u &&
          u.kind === 'hero' &&
          u.side === deploymentSide.value,
      );
    }
    return isPreBattlePrep.value || canModifyHeroClassOrBuild(battleState.value);
  });

  /** 当前布阵方可以使用的格子 */
  const deploymentZoneHexKeys = computed<ReadonlySet<string>>(() => {
    void stateVersion.value;
    if (!deploymentSide.value) return new Set<string>();
    return getDeploymentZoneHexKeys(battleState.value.tiles, deploymentSide.value, SHRINE_FIELD_PROJECTION);
  });

  /** 布阵时实时校验整支部队的落位或互换 */
  const deploymentHoverPreview = computed<{
    cells: HexCoord[];
    swapCells?: HexCoord[];
    valid: boolean;
    isSwap: boolean;
    reason?: string;
  } | null>(() => {
    void stateVersion.value;
    if (
      !isDeploying.value ||
      isLocalDeploymentLocked.value ||
      !selectedDeployUnitId.value ||
      !hoveredHex.value ||
      detailModal.value
    ) {
      return null;
    }
    const st = battleState.value;
    const selUnit = st.units[selectedDeployUnitId.value];
    if (!selUnit || selUnit.status !== 'alive') return null;

    const targetUnit = findVisibleUnitAtHex(st, hoveredHex.value, false);
    if (targetUnit && targetUnit.id === selUnit.id) return null;

    if (targetUnit && targetUnit.side === selUnit.side) {
      const swap = canSwapDeployedUnits(st, selUnit, targetUnit, deploymentZoneHexKeys.value);
      return {
        cells: swap.cellsA,
        swapCells: swap.cellsB,
        valid: swap.ok,
        isSwap: true,
        reason: swap.reason,
      };
    }

    const check = canDeployFootprintAt(
      st,
      hoveredHex.value,
      selUnit.footprint,
      deploymentZoneHexKeys.value,
      new Set([selUnit.id]),
    );
    return {
      cells: check.cells,
      valid: check.ok,
      isSwap: false,
      reason: check.reason,
    };
  });

  const detailModalArtifactSets = computed(() => {
    void stateVersion.value;
    const u = detailModalUnit.value;
    if (!u || u.kind !== 'hero') return [];
    return resolveActiveArtifactSets(
      u.equippedArtifactIds,
      TOUHOU_CATALOG.artifacts,
      TOUHOU_CATALOG.artifactSets,
    );
  });

  const turnStripUnits = computed<Array<{ unit: BattleUnit; isCurrent: boolean; isWaiting: boolean }>>(() => {
    void stateVersion.value;
    const st = battleState.value;
    const result: Array<{ unit: BattleUnit; isCurrent: boolean; isWaiting: boolean }> = [];
    const seen = new Set<string>();

    const push = (id: string | null, isCurrent: boolean, isWaiting: boolean) => {
      if (!id || seen.has(id)) return;
      const u = st.units[id];
      if (!u || u.status !== 'alive' || !unitVisibleTo(st, u, battlefieldViewer(st))) return;
      seen.add(id);
      result.push({ unit: u, isCurrent, isWaiting });
    };

    push(st.activeUnitId, true, false);
    for (const id of st.turnQueue) push(id, false, false);
    for (const id of st.waitQueue) push(id, false, true);
    return result;
  });

  /** 悬停敌方单位时的交锋预估上下文 */
  const hoverAttackContext = computed<HoverAttackContext | null>(() => {
    void stateVersion.value;
    if (
      isAnimating.value ||
      battleState.value.phase !== 'active' ||
      detailModal.value ||
      activeDrawer.value === 'spells'
    ) {
      return null;
    }
    if (
      selectedSpellId.value ||
      declaringSpellCard.value ||
      areaRangedAimMode.value ||
      hoverAreaRangedPreview.value || hoveringCannonTarget.value
    ) {
      return null;
    }

    const hex = hoveredHex.value;
    if (!hex) return null;

    const st = battleState.value;
    const targetUnit = findVisibleUnitAtHex(st, hex, false);
    if (!targetUnit) return null;

    let attacker: BattleUnit | null = null;
    if (
      isHumanTurn.value &&
      activeUnit.value &&
      activeUnit.value.status === 'alive' &&
      activeUnit.value.side !== targetUnit.side
    ) {
      attacker = activeUnit.value;
    } else {
      const insp = inspectedUnit.value;
      if (insp && insp.status === 'alive' && insp.side !== targetUnit.side) {
        attacker = insp;
      } else if (
        activeUnit.value &&
        activeUnit.value.status === 'alive' &&
        activeUnit.value.side !== targetUnit.side
      ) {
        attacker = activeUnit.value;
      }
    }
    if (!attacker) return null;

    const isCurrentTurnAttacker = attacker.id === st.activeUnitId && isHumanTurn.value;
    const useForceMelee = isCurrentTurnAttacker && canToggleAttackMode.value && forceMeleeMode.value;
    const rangedCap = checkRangedCapability(st, attacker, targetUnit, TOUHOU_CATALOG);
    let chosenApproachHex: HexCoord | null = null;
    let candidateApproachHexes: HexCoord[] = [];

    if (useForceMelee || !rangedCap.canRanged) {
      const pick = pickDirectionalMeleeApproach(st, attacker, targetUnit, hoverVirtualPos.value);
      candidateApproachHexes = pick.candidates;
      if (
        manualApproachHex.value &&
        candidateApproachHexes.some((c) => hexEquals(c, manualApproachHex.value!))
      ) {
        chosenApproachHex = manualApproachHex.value;
      } else {
        chosenApproachHex = pick.chosen;
      }
    }

    const preview = previewAttack(
      st,
      attacker.id,
      targetUnit.id,
      TOUHOU_CATALOG,
      chosenApproachHex ?? undefined,
      useForceMelee,
    );

    return {
      attacker,
      defender: targetUnit,
      preview,
      isCurrentTurnAttacker,
      chosenApproachHex: preview.valid && !preview.isRanged ? chosenApproachHex : null,
      candidateApproachHexes: preview.valid && !preview.isRanged ? candidateApproachHexes : [],
    };
  });

  const selectedSpell = computed<SpellDef | null>(() => {
    if (!selectedSpellId.value) return null;
    return TOUHOU_CATALOG.spells[selectedSpellId.value] ?? null;
  });

  /** 当前鼠标悬停的战场单位（含倒地英雄，供舞台临时置顶与右侧信息区实时联动） */
  const hoveredUnit = computed<BattleUnit | null>(() => {
    void stateVersion.value;
    const hex = hoveredHex.value;
    if (!hex || detailModal.value) return null;
    return findVisibleUnitAtHex(battleState.value, hex, true);
  });

  /** 当前鼠标悬停的六边形地格及其战术情报 */
  const hoveredTile = computed<HexTile | null>(() => {
    void stateVersion.value;
    const hex = hoveredHex.value;
    if (!hex || detailModal.value) return null;
    return battleState.value.tiles[hexKey(hex)] ?? null;
  });

  const hoveredTileInfo = computed(() => {
    const tile = hoveredTile.value;
    return tile ? getTerrainTacticalInfo(tile) : null;
  });

  /** 施法瞄准状态下的实时悬停诊断（委托纯函数子系统） */
  const hoverSpellContext = computed<HoverSpellContext | null>(() => {
    void stateVersion.value;
    if (
      isAnimating.value ||
      battleState.value.phase !== 'active' ||
      detailModal.value ||
      activeDrawer.value === 'spells' ||
      !isHumanTurn.value
    ) {
      return null;
    }
    const spell = selectedSpell.value;
    const act = activeUnit.value;
    const hex = hoveredHex.value;
    if (!spell || !act || !hex) return null;

    return computeHoverSpellContext({
      state: battleState.value,
      activeUnit: act,
      spell,
      hoveredHex: hex,
      pendingSpellFirstUnitId: pendingSpellFirstUnitId.value,
    });
  });

  /** 6 态像素战术指针状态（委托纯函数子系统；触控模式下自动隐藏桌面像素光标） */
  const tacticalCursor = computed<TacticalCursorState>(() => {
    void stateVersion.value;
    if (isTouchMode.value) {
      return { kind: 'default', angleDeg: 0 };
    }
    if (isDeploying.value && !detailModal.value) {
      if (isLocalDeploymentLocked.value) {
        return { kind: 'default', angleDeg: 0 };
      }
      if (deploymentHoverPreview.value) {
        return deploymentHoverPreview.value.valid
          ? {
              kind: 'move',
              angleDeg: 0,
              label: deploymentHoverPreview.value.isSwap ? '互换站位' : '部署至此',
            }
          : {
              kind: 'blocked',
              angleDeg: 0,
              label: deploymentHoverPreview.value.reason ?? '不可部署',
            };
      }
      if (hoveredUnit.value && hoveredUnit.value.side === deploymentSide.value) {
        return {
          kind: 'inspect',
          angleDeg: 0,
          label: hoveredUnit.value.kind === 'hero' ? '点选调位 · 右键查看档案' : '点选调位',
        };
      }
      return { kind: 'default', angleDeg: 0 };
    }
    if (hoveringCannonTarget.value) return { kind: 'ranged', angleDeg: 0, label: '选定炮击目标' };
    return computeTacticalCursor({
      state: battleState.value,
      activeUnit: activeUnit.value,
      isHumanTurn: isHumanTurn.value,
      hoveredHex: hoveredHex.value,
      pointerPos: pointerPos.value,
      isAnimating: isAnimating.value,
      detailModalOpen: Boolean(detailModal.value),
      spellsDrawerOpen: activeDrawer.value === 'spells',
      declaringSpellCard: declaringSpellCard.value,
      areaRangedAimMode: areaRangedAimMode.value,
      hoverAreaRangedPreview: hoverAreaRangedPreview.value,
      selectedSpellId: selectedSpellId.value,
      hoverSpellContext: hoverSpellContext.value,
      hoverAttackContext: hoverAttackContext.value,
      activeReachableHexKeys: activeReachableHexKeys.value,
    });
  });

  /** 触控底部战术确认栏实时摘要（无 Hover/右键环境下的二段确认与详情/换位入口） */
  const touchActionSummary = computed<TouchActionSummary | null>(() => {
    void stateVersion.value;
    if (
      !isTouchMode.value ||
      battleState.value.phase !== 'active' ||
      isAnimating.value ||
      detailModal.value ||
      activeDrawer.value === 'spells'
    ) {
      return null;
    }

    const previewHex = touchPreviewHex.value;
    const isTargeting = Boolean(selectedSpellId.value || declaringSpellCard.value || areaRangedAimMode.value);
    if (!previewHex && !isTargeting) return null;

    const st = battleState.value;
    const act = activeUnit.value;

    const restriction = areaRangedAimMode.value ? activePeaceRestriction.value : activeCastingRestriction.value;
    if (isTargeting && restriction) {
      return {
        mode: 'blocked', title: restriction.label, detail: restriction.reason, badgeTone: 'danger',
        canConfirm: false, confirmLabel: '行动受限', inspectUnitId: act?.id ?? null,
        approachCount: 0, approachIndex: 0, isTargeting: true,
      };
    }
    // 掷山大力鬼瞄空投岩态，含常规远程悬停敌军或敌人附近超距空地。
    if ((areaRangedAimMode.value || hoverAreaRangedPreview.value || hoveringCannonTarget.value) && act && isHumanTurn.value) {
      const areaPrev = hoverAreaRangedPreview.value;
      if (act.abilities.cannonMinRange) {
        const selectEnemy = hoveringCannonTarget.value;
        const canFire = Boolean(areaPrev?.valid);
        return { mode: canFire || selectEnemy ? 'attack' : 'spell', title: '破魔炮击',
          detail: canFire ? '炮火波及敌我，外圈六成伤害' : '选择敌军，再选迎炮一侧的高亮格',
          badgeText: '炮击', badgeTone: 'warn', canConfirm: Boolean(canFire || selectEnemy), confirmLabel: canFire ? '开火' : '瞄准',
          inspectUnitId: null, approachCount: 0, approachIndex: 0, isTargeting: true };
      }
      if (previewHex && areaPrev) {
        const tierLabel =
          areaPrev.rangedPenaltyTier === 'full'
            ? '投岩'
            : areaPrev.rangedPenaltyTier === 'half'
              ? '投岩 1/2'
              : '投岩 1/4';
        return {
          mode: areaPrev.valid ? 'attack' : 'blocked',
          title: `${formatBattleSpellTitle(BOULDER_THROW_TITLE)} · 2 环全伤`,
          detail: areaPrev.valid
            ? areaPrev.targets.length > 0
              ? `波及 ${areaPrev.targets.length} 支单位（敌我不分 100% 伤害）· 再次轻触或确认投岩`
              : '落点 2 环内无单位 · 再次轻触可砸向空地'
            : areaPrev.reason ?? '无法向该格投掷巨岩',
          badgeText: areaPrev.valid ? tierLabel : '受阻',
          badgeTone: areaPrev.valid ? 'warn' : 'danger',
          canConfirm: areaPrev.valid,
          confirmLabel: '确认投岩',
          inspectUnitId: null,
          approachCount: 0,
          approachIndex: 0,
          isTargeting: areaRangedAimMode.value,
        };
      }
      return {
        mode: 'spell',
        title: formatBattleSpellTitle(BOULDER_THROW_TITLE),
        detail: '轻触全图任意单位或空地（含超射程）即可预览 2 环 100% 物理轰炸落点',
        badgeText: '投岩',
        badgeTone: 'warn',
        canConfirm: false,
        confirmLabel: '确认投岩',
        inspectUnitId: null,
        approachCount: 0,
        approachIndex: 0,
        isTargeting: true,
      };
    }

    // 1. 符卡直线宣言态
    if (declaringSpellCard.value && act && isHumanTurn.value) {
      const card = act.signatureSpellCardId ? TOUHOU_CATALOG.spellCards[act.signatureSpellCardId] : null;
      const cardName = card ? formatBattleSpellTitle(card) : '专属符卡';
      const onSelf = Boolean(previewHex && getUnitOccupiedHexes(act).some((h) => hexEquals(h, previewHex)));
      if (previewHex && !onSelf) {
        return {
          mode: 'spell_card',
          title: `符卡 · ${cardName}`,
          detail: '已锁定展开方位 · 再次轻触或点确认立即宣言',
          badgeText: '符卡',
          badgeTone: 'gold',
          canConfirm: true,
          confirmLabel: '宣言符卡',
          inspectUnitId: null,
          approachCount: 0,
          approachIndex: 0,
          isTargeting: true,
        };
      }
      return {
        mode: 'targeting_idle',
        title: `符卡 · ${cardName}`,
        detail: '轻触棋盘择定符卡展开方位（长按任意处亦可取消）',
        badgeText: '符卡选向',
        badgeTone: 'gold',
        canConfirm: false,
        confirmLabel: '宣言符卡',
        inspectUnitId: null,
        approachCount: 0,
        approachIndex: 0,
        isTargeting: true,
      };
    }

    // 2. 魔导术式选点态
    if (selectedSpellId.value && act && isHumanTurn.value) {
      const sp = selectedSpell.value;
      const spCtx = hoverSpellContext.value;
      if (isGroundStroke(sp)) {
        const { limit, label } = groundStrokeRules(sp, battleState.value, act, TOUHOU_CATALOG);
        return {
          mode: 'targeting_idle', title: label, detail: '按住地面拖动，松开施放',
          badgeText: `${quicksandPath.value.length}/${limit} 格`, badgeTone: 'mana', canConfirm: false,
          confirmLabel: '', inspectUnitId: null, approachCount: 0, approachIndex: 0, isTargeting: true,
        };
      }
      if (sp && previewHex && spCtx) {
        const isFirstStep =
          (sp.targetType === 'unit_to_hex' || sp.targetType === 'ally_to_ally') &&
          !pendingSpellFirstUnitId.value;
        const targetName = spCtx.targetUnit ? `目标：${spCtx.targetUnit.name} · ` : '';
        const previewPrefix =
          spCtx.canCast && spCtx.forecastDetail ? `${spCtx.shortLabel} · ` : targetName;
        return {
          mode: 'spell',
          title: `术式 · ${formatBattleSpellTitle(sp)}`,
          detail: spCtx.canCast
            ? `${previewPrefix}-${spCtx.manaCost} MP · ${isFirstStep ? '锁定首位目标' : '再触或点确认施放'}`
            : spCtx.reason ?? spCtx.shortLabel,
          badgeText: spCtx.canCast ? `${spCtx.manaCost} MP` : '无法施放',
          badgeTone: spCtx.canCast ? 'mana' : 'danger',
          canConfirm: spCtx.canCast,
          confirmLabel: isFirstStep ? '锁定第1步' : '确认施放',
          inspectUnitId: spCtx.targetUnit?.id ?? null,
          approachCount: 0,
          approachIndex: 0,
          isTargeting: true,
        };
      }
      return {
        mode: 'targeting_idle',
        title: `术式 · ${sp ? formatBattleSpellTitle(sp) : '施法'}`,
        detail: pendingSpellFirstUnitId.value
          ? '【第2步】请轻触棋盘择定第二目标'
          : '轻触棋盘目标以预览范围与视线，再点确认施放',
        badgeText: '术式选点',
        badgeTone: 'mana',
        canConfirm: false,
        confirmLabel: '确认施放',
        inspectUnitId: null,
        approachCount: 0,
        approachIndex: 0,
        isTargeting: true,
      };
    }

    if (!previewHex) return null;

    // 3. 敌军交锋预览态
    const atk = hoverAttackContext.value;
    if (atk && atk.isCurrentTurnAttacker) {
      const p = atk.preview;
      if (p.valid) {
        const penaltyLabel = !p.isRanged
          ? p.isLongWeaponPoke
            ? '长手免反'
            : '近战'
          : p.rangedPenaltyTier === 'full'
            ? '全伤'
            : p.rangedPenaltyTier === 'half'
              ? '1/2伤'
              : '1/4伤';
        const killStr =
          atk.defender.kind === 'creature' ? ` · 折损 ${p.expectedMinKills}–${p.expectedMaxKills}` : '';
        const retStr = p.willRetaliate
          ? ` · 反击 ${p.retaliationMinDamage}–${p.retaliationMaxDamage}`
          : ' · 无反击';
        const approachCount = p.isRanged ? 0 : atk.candidateApproachHexes.length;
        const approachIndex =
          approachCount > 0 && atk.chosenApproachHex
            ? Math.max(
                0,
                atk.candidateApproachHexes.findIndex((c) => hexEquals(c, atk.chosenApproachHex!)),
              )
            : 0;
        return {
          mode: 'attack',
          title: `${p.isRanged ? '射击' : p.isLongWeaponPoke ? '长手突刺' : '近战'} · ${atk.defender.name}`,
          detail: `预计 ${p.expectedMinDamage}–${p.expectedMaxDamage} 伤${killStr}${retStr}`,
          badgeText: penaltyLabel,
          badgeTone:
            !p.isRanged
              ? p.isLongWeaponPoke
                ? 'jade'
                : 'gold'
              : p.rangedPenaltyTier === 'full'
                ? 'jade'
                : 'warn',
          canConfirm: true,
          confirmLabel: p.isRanged ? '确认射击' : '确认攻击',
          inspectUnitId: atk.defender.id,
          approachCount,
          approachIndex,
          isTargeting: false,
        };
      }
      return {
        mode: 'blocked',
        title: atk.defender.name,
        detail: p.reason ?? '目标暂不可攻击',
        badgeText: p.blockedLabel ?? '攻击受阻',
        badgeTone: 'danger',
        canConfirm: false,
        confirmLabel: '无法攻击',
        inspectUnitId: atk.defender.id,
        approachCount: 0,
        approachIndex: 0,
        isTargeting: false,
      };
    }

    // 4. 友军 / 倒地单位 / 敌回合检视态
    const unitAtHex = findVisibleUnitAtHex(st, previewHex, true);
    if (unitAtHex) {
      const isSelf = unitAtHex.id === act?.id;
      return {
        mode: 'inspect',
        title: `${unitAtHex.name}${unitAtHex.kind === 'creature' ? ` ×${unitAtHex.count}` : ` Lv.${unitAtHex.level}`}`,
        detail: isSelf ? '当前行动单位 · 点「详情」或长按查完整档案' : '轻触「详情」或长按棋子查完整档案',
        badgeText: isSelf ? '当前行动' : unitAtHex.side === (act?.side ?? 'left') ? '友军' : '敌军',
        badgeTone: isSelf ? 'gold' : unitAtHex.side === (act?.side ?? 'left') ? 'jade' : 'danger',
        canConfirm: false,
        confirmLabel: '详情',
        inspectUnitId: unitAtHex.id,
        approachCount: 0,
        approachIndex: 0,
        isTargeting: false,
      };
    }

    // 5. 空地移动预览态
    if (act && isHumanTurn.value && activeReachableHexKeys.value.has(hexKey(previewHex)) && !hexEquals(previewHex, act.pos)) {
      const tileInfo = hoveredTileInfo.value;
      return {
        mode: 'move',
        title: act.abilities.flying ? '飞行至目标格' : '移动至目标格',
        detail: tileInfo
          ? `${tileInfo.name}（${tileInfo.elevationLabel}）· 再触或点确认执行`
          : '再次轻触同一格或点确认执行移动',
        badgeText: act.abilities.flying ? '飞行' : '移动',
        badgeTone: 'jade',
        canConfirm: true,
        confirmLabel: act.abilities.flying ? '确认飞行' : '确认移动',
        inspectUnitId: null,
        approachCount: 0,
        approachIndex: 0,
        isTargeting: false,
      };
    }

    // 6. 不可通行空地/障碍地形检视态
    const tileInfo = hoveredTileInfo.value;
    return {
      mode: 'blocked',
      title: tileInfo ? `地形 · ${tileInfo.name}` : '不可通行',
      detail: tileInfo ? `${tileInfo.moveDesc} · ${tileInfo.losDesc}` : '超出本巡移动力或受障碍阻挡',
      badgeText: tileInfo?.elevationLabel ?? '地形',
      badgeTone: 'warn',
      canConfirm: false,
      confirmLabel: '确认',
      inspectUnitId: null,
      approachCount: 0,
      approachIndex: 0,
      isTargeting: false,
    };
  });

  function showToast(msg: string): void {
    toastMessage.value = msg;
    if (toastTimer) globalThis.clearTimeout(toastTimer);
    toastTimer = globalThis.setTimeout(() => {
      toastMessage.value = null;
    }, 2400);
  }

  function showSpellCardBanner(info: {
    name: string;
    subtitle: string;
    themeColor: string;
    accentColor: string;
    casterBlueprintId?: string;
  }): void {
    spellCardBanner.value = { visible: true, ...info };
    if (bannerTimer) globalThis.clearTimeout(bannerTimer);
    bannerTimer = globalThis.setTimeout(() => {
      spellCardBanner.value.visible = false;
    }, 2100);
  }

  function updateAudioSettings(patch: Partial<AudioSettings>): void {
    audioSettings.value = soundEngine.updateSettings(patch);
    bgmState.value = soundEngine.getBgmPlaybackState();
  }

  function toggleAudioMute(): void {
    soundEngine.toggleMute();
    audioSettings.value = soundEngine.getSettings();
    bgmState.value = soundEngine.getBgmPlaybackState();
    if (!audioSettings.value.muted) {
      soundEngine.play('ui_click');
    }
  }

  function toggleBgmPlayback(): void {
    if (audioSettings.value.bgmEnabled && !audioSettings.value.muted) {
      audioSettings.value = soundEngine.updateSettings({ bgmEnabled: false });
    } else {
      soundEngine.unlock();
      audioSettings.value = soundEngine.updateSettings({ bgmEnabled: true, muted: false });
      soundEngine.startBgm();
    }
    bgmState.value = soundEngine.getBgmPlaybackState();
    soundEngine.play('ui_click');
  }

  function selectBgmTrack(indexOrId: number | string, showFeedback = false): void {
    const needEnable = !audioSettings.value.bgmEnabled || audioSettings.value.muted;
    const track = soundEngine.selectBgmTrack(indexOrId, !needEnable);
    soundEngine.unlock();
    if (needEnable) {
      audioSettings.value = soundEngine.updateSettings({ bgmEnabled: true, muted: false });
    }
    bgmState.value = soundEngine.getBgmPlaybackState();
    soundEngine.play('ui_click');
    if (showFeedback && track) {
      showToast(`♪ 曲目 ${bgmState.value.currentIndex + 1}/${bgmState.value.tracks.length} · ${track.title}`);
    }
  }

  function nextBgmTrack(showFeedback = false): void {
    const needEnable = !audioSettings.value.bgmEnabled || audioSettings.value.muted;
    const track = soundEngine.nextBgmTrack(!needEnable);
    soundEngine.unlock();
    if (needEnable) {
      audioSettings.value = soundEngine.updateSettings({ bgmEnabled: true, muted: false });
    }
    bgmState.value = soundEngine.getBgmPlaybackState();
    soundEngine.play('ui_click');
    if (showFeedback) {
      showToast(`♪ 切换曲目 ${bgmState.value.currentIndex + 1}/${bgmState.value.tracks.length} · ${track.title}`);
    }
  }

  function prevBgmTrack(showFeedback = false): void {
    const needEnable = !audioSettings.value.bgmEnabled || audioSettings.value.muted;
    const track = soundEngine.prevBgmTrack(!needEnable);
    soundEngine.unlock();
    if (needEnable) {
      audioSettings.value = soundEngine.updateSettings({ bgmEnabled: true, muted: false });
    }
    bgmState.value = soundEngine.getBgmPlaybackState();
    soundEngine.play('ui_click');
    if (showFeedback) {
      showToast(`♪ 切换曲目 ${bgmState.value.currentIndex + 1}/${bgmState.value.tracks.length} · ${track.title}`);
    }
  }

  function previewAudioBell(): void {
    soundEngine.unlock();
    soundEngine.play('spellcard_declare');
  }

  function toggleDrawer(drawer: SecondaryDrawerType): void {
    if (rehearsal.value && (drawer === 'online' || drawer === 'settings')) return;
    if (isDeploying.value && (drawer === 'spells' || drawer === 'potions')) {
      soundEngine.play('ui_blocked');
      showToast(rehearsal.value ? '布阵结束后才能施法或服药' : '战术布阵阶段暂不可施法或服药，点击「英雄档案」可查看技能与职业');
      return;
    }
    if ((drawer === 'spells' || drawer === 'potions') && activeUnit.value?.encoreNoCast) return;
    if (drawer === 'spells' && battleState.value.pendingPostSpellActionUnitId) return;
    detailModal.value = null;
    touchPreviewHex.value = null;
    manualApproachHex.value = null;
    const next = activeDrawer.value === drawer ? 'none' : drawer;
    activeDrawer.value = next;
    if (next === 'none') {
      soundEngine.play('ui_panel_close');
    } else if (next === 'spells') {
      soundEngine.play('ui_book_open');
    } else {
      soundEngine.play('ui_panel_open');
      // 打开联机大厅面板且未在房间中时，自动连接默认官方节点并订阅公开房与公屏
      if (next === 'online' && !onlineView.value.room && onlineView.value.transportState !== 'connecting') {
        void connectOnlineLobby(undefined, true);
      }
    }
  }

  function closeDrawer(): void {
    if (activeDrawer.value !== 'none') {
      soundEngine.play('ui_panel_close');
    }
    activeDrawer.value = 'none';
  }

  function openUnitDetail(unitId: string, clientPos: { x: number; y: number }): void {
    if (!visibleUnit(unitId)) return;
    touchPreviewHex.value = null;
    manualApproachHex.value = null;
    detailModal.value = { unitId, x: clientPos.x, y: clientPos.y, page: 'overview' };
    soundEngine.play('ui_panel_open');
    markTutorialObjective('inspected_unit');
    if (isDeploying.value && battleState.value.units[unitId]?.kind === 'hero' &&
        battleState.value.units[unitId].side === deploymentSide.value) {
      markTutorialObjective('inspected_hero');
    }
  }

  function openHeroEquipment(): void {
    if (detailModal.value && detailModalUnit.value?.kind === 'hero') {
      detailModal.value.page = 'equipment';
      soundEngine.play('ui_panel_open');
    }
  }

  function backFromUnitDetail(): void {
    if (detailModal.value?.page === 'equipment') {
      detailModal.value.page = 'overview';
      soundEngine.play('ui_panel_close');
    } else {
      closeUnitDetail();
    }
  }

  function closeUnitDetail(): void {
    if (detailModal.value) {
      soundEngine.play('ui_panel_close');
    }
    detailModal.value = null;
    if (isPreBattlePrep.value) {
      isPreBattlePrep.value = false;
      refreshStageOverlay();
      void driveAiLoop();
    }
  }

  /** 校验联机模式下当前是否允许切换指定英雄的进阶职业 */
  function guardOnlineHeroBuildEdit(heroId: string): boolean {
    if (mode.value !== 'online') return true;
    if (!isOnlineDeploying.value) {
      soundEngine.play('ui_blocked');
      showToast('联机正式开战后不可修改英雄职业');
      return false;
    }
    if (isLocalDeploymentLocked.value) {
      soundEngine.play('ui_blocked');
      showToast('阵型已锁定，请先点击「取消锁定」再调整英雄职业');
      return false;
    }
    const target = battleState.value.units[heroId];
    if (!target || target.side !== onlineLocalSide.value) {
      soundEngine.play('ui_blocked');
      showToast('仅可切换己方英雄已解锁的进阶职业');
      return false;
    }
    return true;
  }

  /** 标记当前新手教程课程的一项实战目标已完成（仅教程模式生效） */
  function markTutorialObjective(key: TutorialObjectiveKey): void {
    if (mode.value !== 'tutorial') return;
    const spec = currentTutorialLesson.value;
    const obj = spec.objectives.find((item) => item.key === key);
    if (!obj) return;
    if (!tutorialCompletedObjectives.value.includes(key)) {
      tutorialCompletedObjectives.value = [...tutorialCompletedObjectives.value, key];
      if (key !== 'win_battle') {
        showToast(`✓ 演武目标达成：${obj.title}`);
      }
    }
    if (key === 'win_battle' && !tutorialCompletedLessons.value.includes(spec.id)) {
      tutorialCompletedLessons.value = [...tutorialCompletedLessons.value, spec.id];
      persistCompletedTutorialLessons(tutorialCompletedLessons.value);
    }
  }

  /** 战斗场景外 / 联机战术布阵：自由切换英雄已满足条件的进阶组合职业 */
  function switchHeroAdvancedClass(heroId: string, classId: string | null): void {
    if (!guardOnlineHeroBuildEdit(heroId)) return;
    const res = selectHeroAdvancedClass(battleState.value, heroId, classId, TOUHOU_CATALOG);
    if (!res.ok) {
      soundEngine.play('ui_blocked');
      showToast(res.error ?? '当前无法切换进阶职业');
      return;
    }
    soundEngine.play('ui_book_open');
    stateVersion.value += 1;
    stageRef?.syncState(battleState.value);
    refreshStageOverlay();
    const u = battleState.value.units[heroId];
    const cls = u
      ? resolveAdvancedClass(u.skills, TOUHOU_CATALOG.advancedClasses, u.subSkills, u.selectedAdvancedClassId)
      : null;
    if (cls && u) {
      showToast(`${u.name} 已转职为【${cls.name}】！`);
    }
  }

  /** 战斗中一键退回「战前整备」并完整保留双方英雄的进阶职业选择 */
  function returnToPreBattlePrep(keepHeroId?: string): void {
    if (isDeploying.value) return;
    if (mode.value === 'online') {
      soundEngine.play('ui_blocked');
      showToast('联机对局进行中不可退回战前整备');
      return;
    }
    const heroBuilds = {
      left: extractHeroBuildFromState(battleState.value, 'left'),
      right: extractHeroBuildFromState(battleState.value, 'right'),
    };
    stopAiLoop();
    const fresh = isTutorialMode.value
      ? createTutorialBattle(tutorialLessonId.value, { heroBuild: heroBuilds.left })
      : createConfiguredBattle(Date.now() & 0xffffff, { heroBuilds });

    isPreBattlePrep.value = true;
    forceMeleeMode.value = false;
    battleState.value = fresh.state;
    stateVersion.value += 1;
    inspectedUnitId.value = keepHeroId ?? fresh.state.activeUnitId;
    isAnimating.value = false;
    clearTargeting();
    stageRef?.syncState(fresh.state);
    refreshStageOverlay();
    if (keepHeroId && fresh.state.units[keepHeroId]) {
      detailModal.value = { unitId: keepHeroId, x: 400, y: 240, page: 'overview' };
    }
    soundEngine.play('ui_round_bell');
    showToast('已进入战前整备：可自由切换已解锁的进阶职业，关闭档案即开战！');
  }

  function buildOverlayHints(): StageOverlayHints {
    return buildBattleOverlayHints({
      cannonTargetId: cannonTargetId.value,
      state: battleState.value,
      activeUnit: activeUnit.value,
      inspectedUnitId: inspectedUnitId.value,
      hoveredHex: windmillCenter.value ?? hoveredHex.value,
      hoveredUnitId: hoveredUnit.value?.id ?? null,
      isHumanTurn: isHumanTurn.value,
      isAnimating: isAnimating.value,
      deploymentSide: deploymentSide.value,
      deploymentLocked: isLocalDeploymentLocked.value,
      deploymentZoneHexKeys: deploymentZoneHexKeys.value,
      deploymentSelectedUnitId: selectedDeployUnitId.value,
      deploymentPreview: deploymentHoverPreview.value,
      declaringSpellCard: declaringSpellCard.value,
      areaRangedAimMode: areaRangedAimMode.value,
      hoverAreaRangedPreview: hoverAreaRangedPreview.value,
      selectedSpellId: selectedSpellId.value,
      pendingSpellFirstUnitId: pendingSpellFirstUnitId.value,
      quicksandPath: quicksandPath.value,
      hoverSpellContext: hoverSpellContext.value,
      hoverAttackContext: hoverAttackContext.value,
      activeReachableMap: activeReachableMap.value,
      activeReachableHexKeys: activeReachableHexKeys.value,
      activeAttackableUnitIds: activeAttackableUnitIds.value,
    });
  }

  function refreshStageOverlay(): void {
    stageRef?.updateOverlay(buildOverlayHints());
  }

  function attachStage(stage: BattleStage | null): void {
    stageRef = stage;
    if (stageRef) {
      stageRef.setGridMode(gridMode.value);
      stageRef.setSpringScene(springScene.value);
      stageRef.syncState(battleState.value);
      refreshStageOverlay();
      void driveAiLoop();
    } else {
      stopAiLoop();
    }
  }

  function setSpringScene(enabled: boolean): void {
    springScene.value = enabled;
    stageRef?.setSpringScene(enabled);
    soundEngine.play('ui_click');
  }

  function cycleGridMode(): void {
    const order: GridVisibilityMode[] = ['subtle', 'clear', 'hidden'];
    const next = order[(order.indexOf(gridMode.value) + 1) % order.length];
    gridMode.value = next;
    stageRef?.setGridMode(next);
    soundEngine.play('ui_click');
  }

  function resetTargeting(): void {
    quicksandPath.value = [];
    selectedSpellId.value = null;
    pendingSpellFirstUnitId.value = null;
    windmillCenter.value = null;
    declaringSpellCard.value = false;
    areaRangedAimMode.value = false;
    cannonTargetId.value = undefined;
    touchPreviewHex.value = null;
    manualApproachHex.value = null;
    selectedDeployUnitId.value = null;
  }

  function clearTargeting(): void {
    resetTargeting();
    refreshStageOverlay();
  }

  /** 切换掷山大力鬼的「飞石轰击 · 瞄空投岩」模式 */
  function toggleAreaRangedAimMode(): void {
    if (activePeaceRestriction.value && !areaRangedAimMode.value) {
      showToast(activePeaceRestriction.value.reason);
      return;
    }
    if ((!canAreaRangedAim.value && !areaRangedAimMode.value) || isAnimating.value) return;
    cannonTargetId.value = undefined;
    areaRangedAimMode.value = !areaRangedAimMode.value;
    if (areaRangedAimMode.value) {
      forceMeleeMode.value = false;
      selectedSpellId.value = null;
      pendingSpellFirstUnitId.value = null;
      windmillCenter.value = null;
      declaringSpellCard.value = false;
      manualApproachHex.value = null;
      showToast(activeUnit.value?.abilities.cannonMinRange ? '选择敌军，再选迎炮一侧的落点' : `${formatBattleSpellTitle(BOULDER_THROW_TITLE)} · 点击目标格投岩，波及周围 2 环，右键取消`);
    } else {
      showToast('已取消瞄准');
    }
    soundEngine.play('ui_click');
    refreshStageOverlay();
  }

  /** 在远程与近战模式之间切换（仅当前单位具备远程且未被近战禁手时可用） */
  function toggleAttackMode(): void {
    if (!canToggleAttackMode.value || isAnimating.value) return;
    if (activePeaceRestriction.value) {
      showToast(activePeaceRestriction.value.reason);
      return;
    }
    if (rangedBlockedReason.value) {
      soundEngine.play('ui_blocked');
      showToast(rangedBlockedReason.value);
      return;
    }
    forceMeleeMode.value = !forceMeleeMode.value;
    if (forceMeleeMode.value) {
      areaRangedAimMode.value = false;
      cannonTargetId.value = undefined;
    }
    selectedSpellId.value = null;
    pendingSpellFirstUnitId.value = null;
    windmillCenter.value = null;
    declaringSpellCard.value = false;
    manualApproachHex.value = null;
    soundEngine.play('ui_click');
    showToast(
      forceMeleeMode.value
        ? isTouchMode.value
          ? '已切换为【近战突击】模式'
          : '已切换为【近战突击】模式（按 M 可切回远程）'
        : isTouchMode.value
          ? '已切换为【远程射击】模式'
          : '已切换为【远程射击】模式（按 M 可切换近战）',
    );
    refreshStageOverlay();
  }

  function canAiActNow(): boolean {
    if (activeScreen.value !== 'battle') return false;
    const st = battleState.value;
    if (st.phase !== 'active' || isAnimating.value || isPreBattlePrep.value || isDeploying.value) return false;
    const act = st.activeUnitId ? st.units[st.activeUnitId] : undefined;
    if (!act || act.status !== 'alive') return false;
    return st.controllers[act.side] === 'ai';
  }

  async function applyCommandLocally(
    cmd: CombatCommand,
    fromExternalLoop = false,
  ): Promise<{ ok: boolean; state: BattleState }> {
    if (isAnimating.value) return { ok: false, state: battleState.value };

    const cmdEpoch = aiLoopEpoch;
    const nextState = structuredClone(battleState.value);
    const res = dispatchCombatCommand(nextState, cmd, TOUHOU_CATALOG);
    if (!res.ok) {
      if (!fromExternalLoop) {
        soundEngine.play('ui_blocked');
        showToast(res.error ?? '操作无效');
      }
      return { ok: false, state: battleState.value };
    }

    // 开始演出后统一刷新一次，跳过清空选点和锁定操作之间的重复寻路与描格。
    resetTargeting();
    hoveredHex.value = null;
    pointerPos.value = null;
    surrenderConfirmOpen.value = false;
    closeUnitDetail();
    if (cmd.type !== 'USE_POTION') {
      forceMeleeMode.value = false;
    }
    if (activeDrawer.value !== 'online') {
      closeDrawer();
    }
    isAnimating.value = true;
    refreshStageOverlay();

    try {
      if (stageRef) {
        await stageRef.playEvents(res.events, nextState);
      }
    } catch (err) {
      console.error('战斗动画演出异常，已安全同步至最新战局状态:', err);
      if (cmdEpoch === aiLoopEpoch) {
        stageRef?.syncState(nextState);
      }
    } finally {
      if (cmdEpoch === aiLoopEpoch) {
        battleState.value = nextState;
        stateVersion.value += 1;
        inspectedUnitId.value = nextState.activeUnitId;
        isAnimating.value = false;
        refreshStageOverlay();
      }
    }

    // 独立教程模式：实时检测红方玩家操作并勾亮当前课目的演武目标
    if (mode.value === 'tutorial' && cmdEpoch === aiLoopEpoch) {
      const actingUnit = nextState.units[cmd.unitId];
      if (actingUnit?.side === 'left') {
        if (cmd.type === 'MOVE' || cmd.type === 'WAIT' || cmd.type === 'DEFEND') {
          markTutorialObjective('moved_or_waited');
        } else if (cmd.type === 'ATTACK' || cmd.type === 'ATTACK_HEX') {
          markTutorialObjective('attacked_enemy');
        } else if (cmd.type === 'CAST_SPELL') {
          markTutorialObjective('cast_spell');
        } else if (cmd.type === 'USE_POTION') {
          markTutorialObjective('used_potion');
        } else if (cmd.type === 'DECLARE_SPELL_CARD') {
          markTutorialObjective('declared_spell_card');
        }
        // 实战中移动或攻击落脚到灵脉高台（Lv.2）时勾亮高台教学目标
        if (actingUnit.status === 'alive' && isUnitOnHighlandPlatform(nextState, actingUnit)) {
          markTutorialObjective('climbed_highland');
        }
      }
      if (nextState.phase === 'finished' && nextState.winner === 'left') {
        markTutorialObjective('win_battle');
      }
    }

    // 仅由单机玩家指令触发 AI 循环；联机模式与 AI 循环内部均不触发递归重入！
    if (!fromExternalLoop && mode.value !== 'online' && cmdEpoch === aiLoopEpoch) {
      void driveAiLoop();
    }
    return { ok: true, state: nextState };
  }

  async function executeCommand(cmd: CombatCommand, fromAiLoop = false): Promise<void> {
    if (isAnimating.value || isDeploying.value) return;

    // 联机模式下，本地操作先进行本地确定性预校验，通过后发送服务端定序，待广播回传统一执行
    if (mode.value === 'online' && !fromAiLoop) {
      if (onlineView.value.transportState !== 'connected') {
        soundEngine.play('ui_blocked');
        showToast('网络尚未连通，暂无法提交操作');
        return;
      }
      if (onlineView.value.pendingReqId) {
        return;
      }
      const actor = battleState.value.units[cmd.unitId];
      if (!actor || battleState.value.controllers[actor.side] !== 'human') {
        soundEngine.play('ui_blocked');
        showToast('当前尚未轮到我方阵营行动');
        return;
      }
      const probe = dispatchCombatCommand(structuredClone(battleState.value), cmd, TOUHOU_CATALOG);
      if (!probe.ok) {
        soundEngine.play('ui_blocked');
        showToast(probe.error ?? '操作无效');
        return;
      }
      clearTargeting();
      const expectedSeq = onlineCommandBuffer.getAppliedSeq() + 1;
      onlineClient.submitCommand(expectedSeq, cmd);
      return;
    }

    await applyCommandLocally(cmd, fromAiLoop);
  }

  /** 顺序消费服务端广播的定序战斗指令，并在每步落地后上报状态指纹校验 */
  async function drainOnlineQueue(): Promise<void> {
    if (isDrainingOnlineQueue || mode.value !== 'online') return;
    isDrainingOnlineQueue = true;
    try {
      while (mode.value === 'online' && !isAnimating.value) {
        const next = onlineCommandBuffer.shiftNext();
        if (!next) {
          if (onlineCommandBuffer.hasGap()) {
            onlineClient.requestResync();
          }
          break;
        }
        const unit = battleState.value.units[next.command.unitId];
        if (
          !unit ||
          unit.side !== next.side ||
          (next.command.type === 'SURRENDER' && next.command.side !== next.side)
        ) {
          showToast(`第 #${next.seq} 步联机指令阵营异常，正在请求重同步…`);
          onlineClient.requestResync();
          break;
        }
        const epochBefore = aiLoopEpoch;
        const result = await applyCommandLocally(next.command, true);
        if (epochBefore !== aiLoopEpoch || mode.value !== 'online') {
          break;
        }
        if (!result.ok) {
          showToast(`第 #${next.seq} 步联机指令执行失败，正在请求重同步…`);
          onlineClient.requestResync();
          break;
        }
        onlineCommandBuffer.markApplied(next.seq);
        onlineAppliedSeq.value = next.seq;
        onlineClient.setLastAppliedSeq(next.seq);
        onlineClient.reportStateHash(next.seq, computeBattleStateHash(result.state));
      }
    } finally {
      isDrainingOnlineQueue = false;
    }
  }

  /** 双方在大厅就绪后进入联机战前暗摆位布阵阶段（仅生成己方 7 支部队） */
  function startOnlineDeployment(draft: OnlineDeploymentDraft, localSide: SideId): void {
    stopAiLoop();
    activeScreen.value = 'battle';
    onlineCommandBuffer.reset(0);
    onlineAppliedSeq.value = 0;
    onlineClient.setLastAppliedSeq(0);

    mode.value = 'online';
    balancePreset.value = draft.balancePreset;
    leftFaction.value = draft.left.faction;
    rightFaction.value = draft.right.faction;
    lineupVariants.value = { left: draft.left.lineup, right: draft.right.lineup };

    const fresh = createOnlineDeploymentPreviewBattle(draft, localSide);
    battleState.value = fresh.state;
    stateVersion.value += 1;
    selectedDeployUnitId.value = null;
    inspectedUnitId.value = fresh.state.activeUnitId;
    isAnimating.value = false;
    isPreBattlePrep.value = false;
    forceMeleeMode.value = false;
    closeUnitDetail();
    surrenderConfirmOpen.value = false;
    closeDrawer();
    clearTargeting();
    stageRef?.syncState(fresh.state);
    refreshStageOverlay();
    soundEngine.play('ui_round_bell');
    showToast('进入战术布阵！点选己方部队调位或互换，右键英雄可查看技能与切换进阶职业');
  }

  /** 根据服务端锁定的权威配置正式开启一局联机对战 */
  function startOnlineMatch(config: OnlineMatchConfig, localSide: SideId): void {
    stopAiLoop();
    activeScreen.value = 'battle';
    onlineCommandBuffer.reset(0);
    onlineAppliedSeq.value = 0;
    onlineClient.setLastAppliedSeq(0);

    mode.value = 'online';
    balancePreset.value = config.balancePreset;
    leftFaction.value = config.left.faction;
    rightFaction.value = config.right.faction;
    lineupVariants.value = { left: config.left.lineup, right: config.right.lineup };

    const fresh = createOnlineMatchBattle(config, localSide);
    battleState.value = fresh.state;
    stateVersion.value += 1;
    selectedDeployUnitId.value = null;
    inspectedUnitId.value = fresh.state.activeUnitId;
    isAnimating.value = false;
    isPreBattlePrep.value = false;
    forceMeleeMode.value = false;
    closeUnitDetail();
    closeDrawer();
    clearTargeting();
    stageRef?.syncState(fresh.state);
    refreshStageOverlay();
    soundEngine.play('ui_round_bell');
    showToast(`联机对局开始！你执掌【${localSide === 'left' ? '红方' : '蓝方'}】`);
    onlineClient.reportStateHash(0, computeBattleStateHash(fresh.state));
  }

  /** 收到服务端重连/重同步历史快照后，本地数毫秒快进重演恢复战局 */
  function applyOnlineSyncSnapshot(
    config: OnlineMatchConfig,
    localSide: SideId,
    history: SequencedCommand[],
  ): void {
    stopAiLoop();
    activeScreen.value = 'battle';
    const replay = replayOnlineHistory(config, localSide, history);
    onlineCommandBuffer.reset(replay.appliedSeq);
    onlineAppliedSeq.value = replay.appliedSeq;
    onlineClient.setLastAppliedSeq(replay.appliedSeq);

    mode.value = 'online';
    balancePreset.value = config.balancePreset;
    leftFaction.value = config.left.faction;
    rightFaction.value = config.right.faction;
    lineupVariants.value = { left: config.left.lineup, right: config.right.lineup };

    battleState.value = replay.state;
    stateVersion.value += 1;
    selectedDeployUnitId.value = null;
    inspectedUnitId.value = replay.state.activeUnitId;
    isAnimating.value = false;
    isPreBattlePrep.value = false;
    forceMeleeMode.value = false;
    closeUnitDetail();
    clearTargeting();
    if (activeDrawer.value === 'online' && replay.state.phase === 'active') {
      closeDrawer();
    }
    stageRef?.syncState(replay.state);
    refreshStageOverlay();
    onlineClient.reportStateHash(replay.appliedSeq, replay.stateHash);

    if (replay.ok) {
      showToast(`联机战局已同步（第 ${replay.state.round} 巡 · 已重演 ${replay.appliedSeq} 步）`);
      void drainOnlineQueue();
    } else {
      showToast(replay.error ?? '联机战局重演异常');
    }
  }

  function bindOnlineClientCallbacks(): void {
    onlineClient.setCallbacks({
      onViewChanged: (view) => {
        const prevView = onlineView.value;
        const prevStatus = prevView.room?.status;
        const prevDraft = prevView.room?.deploymentDraft;
        const localSide = view.localSide;
        const prevLocalLocked = Boolean(localSide && prevView.room?.slots[localSide]?.deploymentLocked);

        onlineView.value = view;
        const nextStatus = view.room?.status;
        const nextDraft = view.room?.deploymentDraft;

        if (prevStatus === 'deploying' && nextStatus === 'lobby') {
          selectedDeployUnitId.value = null;
          closeUnitDetail();
          activeDrawer.value = 'online';
          refreshStageOverlay();
          showToast('对手离开了房间，已返回联机大厅等待新的对手');
        } else if (prevStatus === 'deploying' && nextStatus === 'deploying' && nextDraft && localSide) {
          balancePreset.value = nextDraft.balancePreset;
          leftFaction.value = nextDraft.left.faction;
          rightFaction.value = nextDraft.right.faction;
          lineupVariants.value = { left: nextDraft.left.lineup, right: nextDraft.right.lineup };

          const peerSide: SideId = localSide === 'left' ? 'right' : 'left';
          const localChanged =
            !prevDraft ||
            prevDraft[localSide].faction !== nextDraft[localSide].faction ||
            prevDraft[localSide].lineup !== nextDraft[localSide].lineup;
          const peerChanged =
            Boolean(prevDraft) &&
            (prevDraft![peerSide].faction !== nextDraft[peerSide].faction ||
              prevDraft![peerSide].lineup !== nextDraft[peerSide].lineup);
          const balanceChanged = Boolean(prevDraft && prevDraft.balancePreset !== nextDraft.balancePreset);

          if (localChanged) {
            // 同阵营仅切换兵营路线时，自动保留玩家已调好的英雄技能与进阶职业；换阵营则重置为新英雄
            const sameFaction = Boolean(prevDraft && prevDraft[localSide].faction === nextDraft[localSide].faction);
            const keepHeroBuild = sameFaction ? extractHeroBuildFromState(battleState.value, localSide) : undefined;
            const fresh = createOnlineDeploymentPreviewBattle(nextDraft, localSide, keepHeroBuild);
            battleState.value = fresh.state;
            stateVersion.value += 1;
            selectedDeployUnitId.value = null;
            inspectedUnitId.value = fresh.state.activeUnitId;
            closeUnitDetail();
            stageRef?.syncState(fresh.state);
            refreshStageOverlay();
            const meta = PLAYABLE_FACTION_META[nextDraft[localSide].faction];
            const vName = meta[`variant${nextDraft[localSide].lineup}Name`];
            showToast(`已切换己方阵容为【${meta.name} · ${nextDraft[localSide].lineup} ${vName}】`);
          } else {
            if (balanceChanged) {
              battleState.value.balancePreset = nextDraft.balancePreset;
              stateVersion.value += 1;
            }
            refreshStageOverlay();
            const nextLocalLocked = Boolean(view.room?.slots[localSide]?.deploymentLocked);
            if (peerChanged) {
              const peerMeta = PLAYABLE_FACTION_META[nextDraft[peerSide].faction];
              const peerVName = peerMeta[`variant${nextDraft[peerSide].lineup}Name`];
              showToast(
                prevLocalLocked && !nextLocalLocked
                  ? `对手更换阵容为【${peerMeta.name}·${nextDraft[peerSide].lineup} ${peerVName}】，已自动解除锁阵，请重新确认`
                  : `对手已更换阵容为【${peerMeta.name}·${nextDraft[peerSide].lineup} ${peerVName}】`,
              );
            } else if (balanceChanged && prevLocalLocked && !nextLocalLocked) {
              showToast('房主调整了对局规则集，已自动解除锁阵，请重新确认');
            }
          }
        } else if (nextStatus === 'deploying') {
          refreshStageOverlay();
        }
      },
      onDeploymentStarted: (draft, localSide) => {
        startOnlineDeployment(draft, localSide);
      },
      onMatchStarted: (config, localSide) => {
        startOnlineMatch(config, localSide);
      },
      onCommandBroadcast: (entry) => {
        if (mode.value !== 'online') return;
        const status = onlineCommandBuffer.push(entry);
        if (status === 'queued') {
          void drainOnlineQueue();
        }
      },
      onSyncSnapshot: (config, localSide, history) => {
        applyOnlineSyncSnapshot(config, localSide, history);
      },
      onDesyncDetected: (report) => {
        soundEngine.play('ui_blocked');
        showToast(`警告：第 #${report.seq} 步检测到双端状态不一致，建议立即重同步！`);
      },
      onRematchRequested: (bySide) => {
        const isMe = bySide === onlineView.value.localSide;
        showToast(isMe ? '已向对手发送再来一局邀请…' : '对手邀请再来一局，点击「再来一局」即可立刻开战！');
      },
      onMatchmakingMatched: (roomCode) => {
        soundEngine.play('ui_round_bell');
        showToast(`⚡ 快速匹配成功！已自动进入对弈间 ${roomCode}`);
      },
      onServerError: (_code, message) => {
        soundEngine.play('ui_blocked');
        showToast(`联机提示：${message}`);
      },
    });
  }
  bindOnlineClientCallbacks();

  /** 联机面板操作方法集 */
  function setOnlineServerUrl(url: string): void {
    onlineClient.setServerUrl(url);
  }

  function resetOnlineServerUrl(): void {
    soundEngine.play('ui_click');
    onlineClient.resetServerUrlToDefault();
    if (!onlineView.value.room) {
      void connectOnlineLobby(undefined, true);
    }
  }

  function setOnlineNickname(name: string): void {
    onlineClient.setNickname(name);
  }

  async function connectOnlineLobby(serverUrl?: string, silent = false): Promise<void> {
    if (!silent) {
      soundEngine.play('ui_click');
    }
    try {
      await onlineClient.connectLobby(serverUrl);
    } catch (err) {
      if (!silent) throw err;
    }
  }

  async function joinOnlineMatchmaking(params?: {
    serverUrl?: string;
    nickname?: string;
    faction?: PlayableFactionId;
    lineup?: LineupVariant;
    balancePreset?: BalancePreset;
  }): Promise<void> {
    soundEngine.play('ui_click');
    await onlineClient.joinMatchmaking({
      serverUrl: params?.serverUrl,
      nickname: params?.nickname,
      faction: params?.faction ?? leftFaction.value,
      lineup: params?.lineup ?? lineupVariants.value.left,
      balancePreset: params?.balancePreset ?? balancePreset.value,
    });
  }

  function cancelOnlineMatchmaking(): void {
    soundEngine.play('ui_click');
    onlineClient.cancelMatchmaking();
  }

  async function sendOnlineLobbyChat(text: string): Promise<void> {
    await onlineClient.sendLobbyChat(text);
  }

  async function createOnlineRoom(params?: {
    serverUrl?: string;
    nickname?: string;
    faction?: PlayableFactionId;
    lineup?: LineupVariant;
    balancePreset?: BalancePreset;
    roomName?: string;
    isPublic?: boolean;
  }): Promise<void> {
    soundEngine.play('ui_click');
    await onlineClient.createRoom({
      serverUrl: params?.serverUrl,
      nickname: params?.nickname,
      faction: params?.faction ?? leftFaction.value,
      lineup: params?.lineup ?? lineupVariants.value.left,
      balancePreset: params?.balancePreset ?? balancePreset.value,
      roomName: params?.roomName,
      isPublic: params?.isPublic,
    });
  }

  async function joinOnlineRoom(params: {
    serverUrl?: string;
    roomCode: string;
    nickname?: string;
    faction?: PlayableFactionId;
    lineup?: LineupVariant;
  }): Promise<void> {
    soundEngine.play('ui_click');
    await onlineClient.joinRoom({
      serverUrl: params.serverUrl,
      roomCode: params.roomCode,
      nickname: params.nickname,
      faction: params.faction ?? rightFaction.value,
      lineup: params.lineup ?? lineupVariants.value.right,
    });
  }

  async function reconnectOnlineRoom(): Promise<void> {
    soundEngine.play('ui_click');
    await onlineClient.reconnect();
  }

  function updateOnlineRoomSetup(patch: {
    faction?: PlayableFactionId;
    lineup?: LineupVariant;
    balancePreset?: BalancePreset;
  }): void {
    soundEngine.play('ui_click');
    onlineClient.updateSetup(patch);
  }

  function setOnlineReady(ready: boolean): void {
    soundEngine.play('ui_click');
    onlineClient.setReady(ready);
  }

  /** 打开当前布阵方的英雄档案 */
  function openDeploymentHeroDetail(): void {
    if (!deploymentSide.value) return;
    const hero = Object.values(battleState.value.units).find(
      (u) => u.side === deploymentSide.value && u.kind === 'hero' && u.status === 'alive',
    );
    if (!hero) return;
    selectedDeployUnitId.value = null;
    inspectedUnitId.value = hero.id;
    const cx = typeof window !== 'undefined' ? Math.round(window.innerWidth * 0.5) : 440;
    const cy = typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.5) : 260;
    openUnitDetail(hero.id, { x: cx, y: cy });
    refreshStageOverlay();
  }

  function createLocalDeploymentPreview(side: SideId, heroBuild?: ReturnType<typeof extractHeroBuildFromState>) {
    const faction = side === 'left' ? leftFaction.value : rightFaction.value;
    return createDeploymentPreviewBattle(side, { faction, lineup: lineupVariants.value[side] }, balancePreset.value, heroBuild);
  }

  /** 恢复当前布阵方的默认站位，保留英雄职业 */
  function resetDeployment(): void {
    const side = deploymentSide.value;
    if (!side || (mode.value === 'online' && !onlineDeploymentDraft.value)) return;
    if (rehearsal.value) {
      restartBattle();
      return;
    }
    if (isLocalDeploymentLocked.value) {
      soundEngine.play('ui_blocked');
      showToast('阵型已锁定，请先取消锁定后再恢复默认站位');
      return;
    }
    const existingHeroBuild = extractHeroBuildFromState(battleState.value, side);
    const fresh = onlineDeploymentDraft.value
      ? createOnlineDeploymentPreviewBattle(onlineDeploymentDraft.value, side, existingHeroBuild)
      : mode.value === 'tutorial'
        ? createTutorialDeploymentPreview(tutorialLessonId.value, existingHeroBuild)
        : createLocalDeploymentPreview(side, existingHeroBuild);
    battleState.value = fresh.state;
    stateVersion.value += 1;
    selectedDeployUnitId.value = null;
    inspectedUnitId.value = fresh.state.activeUnitId;
    stageRef?.syncState(fresh.state);
    refreshStageOverlay();
    soundEngine.play('ui_click');
    showToast('已恢复己方默认经典阵型（英雄职业已保留）');
  }

  /** 联机布阵阶段：提交并锁定己方站位及英雄职业选择 */
  function lockOnlineDeployment(): void {
    if (!isOnlineDeploying.value || !onlineLocalSide.value || isLocalDeploymentLocked.value) return;
    const localSide = onlineLocalSide.value;
    selectedDeployUnitId.value = null;
    closeUnitDetail();
    const placements = extractDeploymentPlacementsFromState(battleState.value, localSide);
    const heroBuild = extractHeroBuildFromState(battleState.value, localSide);
    soundEngine.play('ui_round_bell');
    onlineClient.submitDeployment(placements, heroBuild);
    refreshStageOverlay();
    showToast(isPeerDeploymentLocked.value ? '双方均已布阵完毕，即将开战！' : '已锁定己方布阵与英雄职业，等待对手确认…');
  }

  /** 联机布阵阶段：取消锁定以继续微调站位或英雄技能 */
  function unlockOnlineDeployment(): void {
    if (!isOnlineDeploying.value || !isLocalDeploymentLocked.value) return;
    soundEngine.play('ui_click');
    onlineClient.unlockDeployment();
    refreshStageOverlay();
    showToast('已取消锁定，可继续调整部队站位与英雄职业');
  }

  /** 布阵时点选、移动或互换己方部队 */
  function handleDeploymentClickHex(hex: HexCoord): void {
    const localSide = deploymentSide.value;
    if (!localSide) return;
    const st = battleState.value;
    const clickedUnit = findVisibleUnitAtHex(st, hex, false);

    if (isLocalDeploymentLocked.value) {
      if (clickedUnit && clickedUnit.side === localSide) {
        inspectedUnitId.value = clickedUnit.id;
      }
      soundEngine.play('ui_blocked');
      showToast('阵型已锁定，点击「取消锁定」后可继续调整');
      return;
    }

    const selId = selectedDeployUnitId.value;
    if (!selId) {
      if (clickedUnit && clickedUnit.side === localSide) {
        selectedDeployUnitId.value = clickedUnit.id;
        inspectedUnitId.value = clickedUnit.id;
        soundEngine.play('ui_click');
        refreshStageOverlay();
      }
      return;
    }

    const selUnit = st.units[selId];
    if (!selUnit || selUnit.status !== 'alive') {
      selectedDeployUnitId.value = null;
      refreshStageOverlay();
      return;
    }

    // 再次点击当前已选部队：取消选中
    if (clickedUnit && clickedUnit.id === selUnit.id) {
      selectedDeployUnitId.value = null;
      soundEngine.play('ui_click');
      refreshStageOverlay();
      return;
    }

    // 点击另一支己方部队：尝试原子互换站位；若体型不兼容则平滑切换选中目标
    if (clickedUnit && clickedUnit.side === localSide) {
      const swap = canSwapDeployedUnits(st, selUnit, clickedUnit, deploymentZoneHexKeys.value);
      if (swap.ok) {
        const posA = { ...selUnit.pos };
        selUnit.pos = { ...clickedUnit.pos };
        clickedUnit.pos = posA;
        stateVersion.value += 1;
        selectedDeployUnitId.value = null;
        inspectedUnitId.value = selUnit.id;
        stageRef?.syncState(st);
        refreshStageOverlay();
        soundEngine.play('ui_click');
        showToast(`已互换「${selUnit.name}」与「${clickedUnit.name}」的站位`);
        if (isUnitOnHighlandPlatform(st, selUnit) || isUnitOnHighlandPlatform(st, clickedUnit)) {
          markTutorialObjective('deployed_on_highland');
        }
      } else {
        selectedDeployUnitId.value = clickedUnit.id;
        inspectedUnitId.value = clickedUnit.id;
        soundEngine.play('ui_blocked');
        showToast(`${swap.reason ?? '体型无法直接互换'}，已改选「${clickedUnit.name}」`);
        refreshStageOverlay();
      }
      return;
    }

    // 点击空地：校验并瞬移落位
    const check = canDeployFootprintAt(
      st,
      hex,
      selUnit.footprint,
      deploymentZoneHexKeys.value,
      new Set([selUnit.id]),
    );
    if (check.ok) {
      selUnit.pos = { q: hex.q, r: hex.r };
      stateVersion.value += 1;
      selectedDeployUnitId.value = null;
      inspectedUnitId.value = selUnit.id;
      stageRef?.syncState(st);
      refreshStageOverlay();
      soundEngine.play('ui_click');
      if (isUnitOnHighlandPlatform(st, selUnit)) {
        markTutorialObjective('deployed_on_highland');
      }
    } else {
      soundEngine.play('ui_blocked');
      showToast(check.reason ?? '请部署在己方高亮布阵区内且避开障碍');
    }
  }

  function requestOnlineResync(): void {
    soundEngine.play('ui_click');
    onlineClient.requestResync();
    showToast('已向服务端请求完整战局同步…');
  }

  function requestOnlineRematch(): void {
    soundEngine.play('ui_click');
    onlineClient.requestRematch();
  }

  function leaveOnlineRoom(returnToLocal = true): void {
    const wasOnline = mode.value === 'online';
    selectedDeployUnitId.value = null;
    onlineClient.leaveRoom();
    onlineCommandBuffer.reset(0);
    onlineAppliedSeq.value = 0;
    if (returnToLocal && wasOnline) {
      restartBattle('vs_ai');
    } else {
      showToast('已离开联机房间，返回联机大厅');
      if (activeDrawer.value === 'online' || activeScreen.value === 'home') {
        void connectOnlineLobby(undefined, true);
      }
    }
  }

  /** 供自动化测试或本地双端回环注入自定义传输工厂 */
  function replaceOnlineClientForTest(transportFactory: () => RealtimeTransport): void {
    onlineClient.leaveRoom();
    onlineClient = new OnlineSessionClient({
      transportFactory,
      enablePersistence: false,
      heartbeatIntervalMs: 0,
      maxAutoReconnectAttempts: 0,
    });
    onlineView.value = onlineClient.getView();
    onlineCommandBuffer.reset(0);
    onlineAppliedSeq.value = 0;
    bindOnlineClientCallbacks();
  }

  async function driveAiLoop(): Promise<void> {
    if (!canAiActNow()) return;
    // 单实例互斥：当前代际已有活跃 AI 循环时直接退出，彻底防止多协程同时唤醒抢占玩家回合
    if (activeAiLoopEpoch === aiLoopEpoch) return;
    const myEpoch = aiLoopEpoch;
    activeAiLoopEpoch = myEpoch;

    try {
      while (myEpoch === aiLoopEpoch && canAiActNow()) {
        const expectedUnitId = battleState.value.activeUnitId;
        await new Promise<void>((resolve) => {
          aiDelayResolve = resolve;
          aiDelayTimer = setTimeout(() => {
            aiDelayTimer = null;
            aiDelayResolve = null;
            resolve();
          }, 340);
        });
        // 延迟唤醒后必须再次严格核验代际、控制权与当前行动单位，绝不越权操控玩家单位！
        if (myEpoch !== aiLoopEpoch || !canAiActNow()) break;
        if (battleState.value.activeUnitId !== expectedUnitId) continue;
        const cmd = chooseTacticalAiCommand(battleState.value, TOUHOU_CATALOG, {
          difficulty: mode.value === 'tutorial' ? 'casual' : aiDifficulty.value,
        });
        if (!cmd) break;
        const cmdUnit = battleState.value.units[cmd.unitId];
        if (!cmdUnit || battleState.value.controllers[cmdUnit.side] !== 'ai') break;
        await executeCommand(cmd, true);
      }
    } finally {
      if (activeAiLoopEpoch === myEpoch) {
        activeAiLoopEpoch = null;
      }
    }
  }

  function handleHoverHex(
    hex: HexCoord | null,
    clientPos: { x: number; y: number } | null,
    virtualPos: { x: number; y: number } | null,
  ): void {
    const prevHex = hoveredHex.value;
    const hexChanged =
      (prevHex === null) !== (hex === null) ||
      (prevHex !== null && hex !== null && !hexEquals(prevHex, hex));

    if (hexChanged) {
      hoveredHex.value = hex;
      manualApproachHex.value = null;
      // 鼠标移入新的可达或可攻击六边形时，轻敲一声极柔和的漆木子微响（带 55ms 冷却）
      if (hex && !isAnimating.value && !detailModal.value) {
        if (isDeploying.value && !isLocalDeploymentLocked.value) {
          if (deploymentZoneHexKeys.value.has(hexKey(hex)) && virtualPos) {
            soundEngine.playAtStageX('ui_hover_hex', virtualPos.x, 880);
          }
        } else if (isHumanTurn.value) {
          const k = hexKey(hex);
          const hUnit = findVisibleUnitAtHex(battleState.value, hex, false);
          const isActionable =
            activeReachableHexKeys.value.has(k) ||
            Boolean(hUnit && activeAttackableUnitIds.value.has(hUnit.id));
          if (isActionable && virtualPos) {
            soundEngine.playAtStageX('ui_hover_hex', virtualPos.x, 880);
          }
        }
      }
    }

    pointerPos.value = clientPos;

    // 仅在真正悬停敌方且需近战方位选位时同步 virtualPos，减少无关响应链抖动
    const hoveringEnemy = Boolean(hex && findVisibleUnitAtHex(battleState.value, hex, false));
    if (hoveringEnemy || hexChanged) {
      hoverVirtualPos.value = virtualPos;
    }

    if (hexChanged || hoveringEnemy) {
      refreshStageOverlay();
    }
  }

  /** 原版 HoMM4 右键交互：选点态优先取消，常规态右键任意单位仅展开详情卡，不干扰当前行动操控 */
  function handleRightClickHex(hex: HexCoord, clientPos: { x: number; y: number }): void {
    if (selectedSpellId.value || declaringSpellCard.value || areaRangedAimMode.value) {
      clearTargeting();
      return;
    }
    const target = findVisibleUnitAtHex(battleState.value, hex, true);
    if (target) {
      openUnitDetail(target.id, clientPos);
    } else if (isDeploying.value && selectedDeployUnitId.value) {
      selectedDeployUnitId.value = null;
      soundEngine.play('ui_click');
      refreshStageOverlay();
    } else {
      closeUnitDetail();
      if (activeDrawer.value !== 'none') closeDrawer();
    }
  }

  /** 触控长按交互（420ms 等效桌面右键）：取消施法瞄准或直接弹出完整单位档案 */
  function handleLongPressHex(hex: HexCoord | null, clientPos: { x: number; y: number }): void {
    touchPreviewHex.value = null;
    manualApproachHex.value = null;
    if (selectedSpellId.value || declaringSpellCard.value || areaRangedAimMode.value) {
      clearTargeting();
      hoveredHex.value = null;
      soundEngine.play('ui_panel_close');
      showToast('已取消目标选点');
      return;
    }
    if (hex) {
      handleRightClickHex(hex, clientPos);
    } else {
      closeUnitDetail();
      if (activeDrawer.value !== 'none') closeDrawer();
    }
  }

  /** 取消当前触控预览态（或在施法/符卡瞄准态下直接退出瞄准） */
  function cancelTouchPreview(): void {
    if (selectedSpellId.value || declaringSpellCard.value || areaRangedAimMode.value) {
      clearTargeting();
      hoveredHex.value = null;
      pointerPos.value = null;
      soundEngine.play('ui_panel_close');
      return;
    }
    touchPreviewHex.value = null;
    manualApproachHex.value = null;
    hoveredHex.value = null;
    pointerPos.value = null;
    soundEngine.play('ui_click');
    refreshStageOverlay();
  }

  /** 触控循环切换近战多向落脚位（等效桌面绕敌移动鼠标选攻击方向） */
  function cycleMeleeApproach(): void {
    const atk = hoverAttackContext.value;
    if (!atk || !atk.isCurrentTurnAttacker || !atk.preview.valid || atk.preview.isRanged) return;
    const cands = atk.candidateApproachHexes;
    if (cands.length <= 1) return;
    const curIdx = atk.chosenApproachHex
      ? cands.findIndex((c) => hexEquals(c, atk.chosenApproachHex!))
      : 0;
    const nextIdx = (curIdx + 1) % cands.length;
    manualApproachHex.value = cands[nextIdx];
    soundEngine.play('ui_click');
    refreshStageOverlay();
  }

  /** 触控确认执行当前已预览锁定的行动（移动 / 攻击 / 施法 / 符卡） */
  function confirmTouchAction(): void {
    const targetHex = touchPreviewHex.value;
    if (!targetHex) return;
    const prevPendingFirst = pendingSpellFirstUnitId.value;
    handleClickHex(targetHex);
    // 二步法术完成第 1 步选定后清空预览格，准备迎接第 2 步轻触
    if (!prevPendingFirst && pendingSpellFirstUnitId.value) {
      touchPreviewHex.value = null;
      hoveredHex.value = null;
      refreshStageOverlay();
    }
  }

  /** 触控拖动滑览抬手后锁定最后预览的目标格，避免误执行并保留底部确认条 */
  function handleTouchScrubEnd(
    hex: HexCoord | null,
    clientPos: { x: number; y: number },
    virtualPos: { x: number; y: number } | null,
  ): void {
    if (detailModal.value || isAnimating.value) return;
    if (!hex) return;
    touchPreviewHex.value = hex;
    hoveredHex.value = hex;
    pointerPos.value = clientPos;
    hoverVirtualPos.value = virtualPos;
    const u = findVisibleUnitAtHex(battleState.value, hex, true);
    if (u && (!isHumanTurn.value || u.side === activeUnit.value?.side)) {
      inspectedUnitId.value = u.id;
    }
    refreshStageOverlay();
  }

  /**
   * 触控轻触六边形（二段确认机制）：
   * - 首次轻触：锁定目标并展示路径/弹道/攻防预测与底部操作条
   * - 若已锁定近战敌军且点击其周围金色候选落脚格：直接切换攻击落脚方位
   * - 二次轻触同一目标（含多格生物同体不同格）：若操作合法则立即执行
   */
  function handleTouchTapHex(
    hex: HexCoord | null,
    clientPos: { x: number; y: number },
    virtualPos: { x: number; y: number } | null,
  ): void {
    if (detailModal.value) {
      closeUnitDetail();
      return;
    }
    if (isAnimating.value) return;
    if (activeDrawer.value !== 'none' && activeDrawer.value !== 'spells') {
      closeDrawer();
    }
    if (!hex) {
      if (!selectedSpellId.value && !declaringSpellCard.value) {
        cancelTouchPreview();
      }
      return;
    }

    if (isDeploying.value) {
      handleDeploymentClickHex(hex);
      return;
    }

    const st = battleState.value;
    const act = activeUnit.value;

    if (st.pendingOniThrow && isHumanTurn.value) {
      handleClickHex(hex);
      return;
    }
    // 1. 若当前已锁定近战敌军，且玩家轻触其周围高亮的金色候选落脚格，则切换至该落脚方位
    if (
      act &&
      isHumanTurn.value &&
      !selectedSpellId.value &&
      !declaringSpellCard.value &&
      touchPreviewHex.value &&
      hoverAttackContext.value &&
      hoverAttackContext.value.isCurrentTurnAttacker &&
      hoverAttackContext.value.preview.valid &&
      !hoverAttackContext.value.preview.isRanged &&
      hoverAttackContext.value.candidateApproachHexes.length > 1
    ) {
      const defHexes = getUnitOccupiedHexes(hoverAttackContext.value.defender);
      const tappedDefender = defHexes.some((h) => hexEquals(h, hex));
      if (!tappedDefender) {
        const cands = hoverAttackContext.value.candidateApproachHexes;
        const exactMatch = cands.find((c) => hexEquals(c, hex));
        const footprintMatch =
          exactMatch ?? cands.find((c) => getFootprintHexes(c, act.footprint).some((h) => hexEquals(h, hex)));
        if (footprintMatch) {
          manualApproachHex.value = footprintMatch;
          soundEngine.play('ui_click');
          refreshStageOverlay();
          return;
        }
      }
    }

    // 2. 判断是否二次轻触同一预览目标（对多格单位自动归一化至同一单位 ID）
    const prevHex = touchPreviewHex.value;
    let isSameTarget = false;
    if (prevHex) {
      if (hexEquals(prevHex, hex)) {
        isSameTarget = true;
      } else if (selectedSpell.value?.targetType !== 'hex_trap') {
        const prevUnit = findVisibleUnitAtHex(st, prevHex, true);
        const curUnit = findVisibleUnitAtHex(st, hex, true);
        if (prevUnit && curUnit && prevUnit.id === curUnit.id) {
          isSameTarget = true;
        }
      }
    }

    if (isSameTarget) {
      const summary = touchActionSummary.value;
      if (summary?.canConfirm) {
        confirmTouchAction();
        return;
      }
      if (summary?.mode === 'blocked') {
        soundEngine.play('ui_blocked');
        if (summary.detail) showToast(summary.detail);
        return;
      }
      return;
    }

    // 3. 首次轻触新目标：进入预览态，渲染路径/弹道/攻防预测与底部触控确认栏
    manualApproachHex.value = null;
    touchPreviewHex.value = hex;
    hoveredHex.value = hex;
    pointerPos.value = clientPos;
    hoverVirtualPos.value = virtualPos;

    const tappedUnit = findVisibleUnitAtHex(st, hex, true);
    if (tappedUnit && (!isHumanTurn.value || tappedUnit.side === act?.side)) {
      inspectedUnitId.value = tappedUnit.id;
    }

    soundEngine.play('ui_click');
    refreshStageOverlay();
  }

  function handleQuicksandStroke(phase: 'start' | 'move' | 'end' | 'cancel', hex: HexCoord | null): void {
    const caster = activeUnit.value;
    const spell = selectedSpell.value;
    if (phase === 'cancel' || phase === 'start') quicksandPath.value = [];
    if (phase === 'cancel' || !caster || !isGroundStroke(spell) || !isHumanTurn.value ||
      isAnimating.value || detailModal.value) {
      refreshStageOverlay();
      return;
    }
    const state = battleState.value;
    const { minLength, limit, canDraw, startHint } = groundStrokeRules(spell, state, caster, TOUHOU_CATALOG);
    const path = quicksandPath.value;
    const last = path[path.length - 1];
    if (hex && (phase === 'start' || last) && (!last || !hexEquals(last, hex))) {
      const range = getEffectiveSpellRange(state, caster, spell);
      const segment = last ? hexLine(last, hex).slice(1) : [hex];
      for (const cell of segment) {
        if (!canDraw(state, caster, cell, range)) break;
        if (path.length > 1 && hexEquals(path[path.length - 2], cell)) { path.pop(); continue; }
        if (path.length >= limit || path.some((h) => hexEquals(h, cell))) break;
        path.push(cell);
      }
    }
    hoveredHex.value = hex;
    if (phase === 'end') {
      const targetPath = path.slice();
      quicksandPath.value = [];
      if (targetPath.length >= minLength && hex) {
        void executeCommand({ type: 'CAST_SPELL', spellId: spell.id, unitId: caster.id, targetHex: targetPath[0], targetPath });
      } else if (hex) showToast(targetPath.length ? `按住拖过至少 ${minLength} 格，松开布界` : startHint);
    }
    refreshStageOverlay();
  }

  function handleClickHex(hex: HexCoord): void {
    if (detailModal.value) {
      closeUnitDetail();
      return;
    }
    if (isAnimating.value) return;
    if (isDeploying.value) {
      handleDeploymentClickHex(hex);
      return;
    }
    const st = battleState.value;
    const act = activeUnit.value;

    const clickedAliveUnit = findVisibleUnitAtHex(st, hex, false);
    const clickedAnyUnit = clickedAliveUnit ?? findVisibleUnitAtHex(st, hex, true);

    if (!act || !isHumanTurn.value) {
      if (clickedAnyUnit) inspectedUnitId.value = clickedAnyUnit.id;
      return;
    }

    if (st.pendingOniThrow) {
      void executeCommand({ type: 'THROW', unitId: act.id, to: hex });
      return;
    }
    const restriction = areaRangedAimMode.value ? activePeaceRestriction.value : activeCastingRestriction.value;
    if ((selectedSpellId.value || declaringSpellCard.value || areaRangedAimMode.value) && restriction) {
      clearTargeting();
      soundEngine.play('ui_blocked');
      showToast(restriction.reason);
      return;
    }

    if (declaringSpellCard.value) {
      if (getUnitOccupiedHexes(act).some((h) => hexEquals(h, hex))) {
        clearTargeting();
        return;
      }
      void executeCommand({ type: 'DECLARE_SPELL_CARD', unitId: act.id, targetHex: hex });
      return;
    }

    if (
      !selectedSpellId.value && act.abilities.areaRanged &&
      (areaRangedAimMode.value || isAutoAreaRangedHex(st, act, hex, activeReachableHexKeys.value))
    ) {
      if (getUnitOccupiedHexes(act).some((h) => hexEquals(h, hex))) {
        clearTargeting();
        return;
      }
      if (act.abilities.cannonMinRange) {
        const chosen = cannonTargetId.value ? st.units[cannonTargetId.value] : undefined;
        if (!legalCannonAimHexes(st, act, chosen, TOUHOU_CATALOG).some(cell => hexEquals(cell, hex))) {
          if (clickedAliveUnit && legalCannonAimHexes(st, act, clickedAliveUnit, TOUHOU_CATALOG).length) {
            cannonTargetId.value = clickedAliveUnit.id;
            areaRangedAimMode.value = true;
            touchPreviewHex.value = null;
            refreshStageOverlay();
            showToast('已瞄准' + clickedAliveUnit.name + '，选择迎炮一侧的高亮格开火');
          } else showToast(chosen ? '请选择目标迎炮一侧的高亮格' : '请选择有合法炮击落点的敌军');
          return;
        }
      }
      void executeCommand({ type: 'ATTACK_HEX', unitId: act.id, targetHex: hex, targetUnitId: cannonTargetId.value });
      return;
    }

    if (selectedSpellId.value) {
      const spell = TOUHOU_CATALOG.spells[selectedSpellId.value];
      if (!spell) {
        clearTargeting();
        return;
      }
      if (spell.specialEffect === 'hell_windmill') {
        const hint = computeHoverSpellContext({ state: st, activeUnit: act, spell, hoveredHex: hex, pendingSpellFirstUnitId: null });
        if (!hint?.canCast) {
          showToast(hint?.reason ?? '请选择可转动的轴心');
          return;
        }
        windmillCenter.value = { ...hex };
        touchPreviewHex.value = null;
        refreshStageOverlay();
        return;
      }
      if (spell.targetType === 'hex_path') return;
      if (spell.targetType === 'hex_aoe' || spell.targetType === 'hex_empty' || spell.targetType === 'hex_trap') {
        void executeCommand({
          type: 'CAST_SPELL',
          unitId: act.id,
          spellId: spell.id,
          targetHex: hex,
        });
      } else if (spell.targetType === 'corpse_unit') {
        const corpse = findCorpseTargetAtHex(st, hex, TOUHOU_CATALOG, {
          spell,
          caster: act,
          includeInvalidFallback: true,
        });
        if (corpse) {
          void executeCommand({
            type: 'CAST_SPELL',
            unitId: act.id,
            spellId: spell.id,
            targetUnitId: corpse.id,
          });
        } else {
          soundEngine.play('ui_blocked');
          showToast('请点击可招魂的阵亡或减员兵种残骸（机械/亡灵/元素/幻象不可招魂，右键取消）');
        }
      } else if (spell.targetType === 'unit_to_hex') {
        if (!pendingSpellFirstUnitId.value) {
          if (clickedAliveUnit && clickedAliveUnit.side === act.side && !clickedAliveUnit.abilities.magicImmune) {
            pendingSpellFirstUnitId.value = clickedAliveUnit.id;
            soundEngine.play('ui_click');
            showToast(`【第2步】已锁定 ${clickedAliveUnit.name}，请点击传送目标空地！`);
            refreshStageOverlay();
          } else {
            soundEngine.play('ui_blocked');
            showToast('【第1步】请先点击要传送的己方友军（右键取消）');
          }
        } else {
          void executeCommand({
            type: 'CAST_SPELL',
            unitId: act.id,
            spellId: spell.id,
            targetUnitId: pendingSpellFirstUnitId.value,
            secondTargetHex: hex,
          });
        }
      } else if (spell.targetType === 'ally_to_ally') {
        const hint = computeHoverSpellContext({ state: st, activeUnit: act, spell, hoveredHex: hex, pendingSpellFirstUnitId: pendingSpellFirstUnitId.value });
        if (hint && !hint.canCast) {
          soundEngine.play('ui_blocked');
          showToast(hint.reason ?? hint.shortLabel);
          return;
        }
        if (!pendingSpellFirstUnitId.value) {
          if (clickedAliveUnit && clickedAliveUnit.side === act.side && !clickedAliveUnit.abilities.magicImmune) {
            if (spell.specialEffect === 'sacrifice' && clickedAliveUnit.kind === 'hero') {
              soundEngine.play('ui_blocked');
              showToast('不可献祭英雄单位，请选择普通友军兵种');
              return;
            }
            pendingSpellFirstUnitId.value = clickedAliveUnit.id;
            soundEngine.play('ui_click');
            showToast(
              spell.specialEffect === 'sacrifice'
                ? `【第2步】已选定献祭 ${clickedAliveUnit.name}，请点击要复生的另一名友军！`
                : spell.specialEffect === 'bell_bond'
                  ? `已为${clickedAliveUnit.name}选好第一枚铃，请选择另一名活体友军`
                  : `【第2步】已选定 ${clickedAliveUnit.name} 为替身雏偶，请点击要庇护的友军！`,
            );
            refreshStageOverlay();
          } else {
            soundEngine.play('ui_blocked');
            showToast('【第1步】请先选择第一位己方友军（右键取消）');
          }
        } else if (clickedAliveUnit && clickedAliveUnit.side === act.side && clickedAliveUnit.id !== pendingSpellFirstUnitId.value) {
          void executeCommand({
            type: 'CAST_SPELL',
            unitId: act.id,
            spellId: spell.id,
            targetUnitId: pendingSpellFirstUnitId.value,
            secondTargetUnitId: clickedAliveUnit.id,
          });
        } else {
          soundEngine.play('ui_blocked');
          showToast('【第2步】请点击另一名不同的己方友军（右键取消）');
        }
      } else if (clickedAliveUnit) {
        void executeCommand({
          type: 'CAST_SPELL',
          unitId: act.id,
          spellId: spell.id,
          targetUnitId: clickedAliveUnit.id,
        });
      } else {
        clearTargeting();
      }
      return;
    }

    if (clickedAliveUnit) {
      if (clickedAliveUnit.side !== act.side) {
        const hoverCtx = hoverAttackContext.value;
        const useForceMelee = canToggleAttackMode.value && forceMeleeMode.value;
        const rangedCap = checkRangedCapability(st, act, clickedAliveUnit, TOUHOU_CATALOG);
        let chosenApproach: HexCoord | undefined;
        if (useForceMelee || !rangedCap.canRanged) {
          if (hoverCtx && hoverCtx.isCurrentTurnAttacker && hoverCtx.defender.id === clickedAliveUnit.id) {
            chosenApproach = hoverCtx.chosenApproachHex ?? undefined;
          } else {
            chosenApproach =
              pickDirectionalMeleeApproach(st, act, clickedAliveUnit, hoverVirtualPos.value).chosen ?? undefined;
          }
        }
        const check = previewAttack(
          st,
          act.id,
          clickedAliveUnit.id,
          TOUHOU_CATALOG,
          chosenApproach,
          useForceMelee,
        );
        if (check.valid) {
          void executeCommand({
            type: 'ATTACK',
            unitId: act.id,
            targetId: clickedAliveUnit.id,
            moveTo: check.isRanged ? undefined : chosenApproach,
            forceMelee: useForceMelee || undefined,
          });
        } else {
          soundEngine.play('ui_blocked');
          showToast(check.reason ?? '目标暂不可攻击（右键可查看单位详情）');
        }
        return;
      }
      soundEngine.play('ui_click');
      inspectedUnitId.value = clickedAliveUnit.id;
      return;
    }

    const reachable = activeReachableMap.value ?? getUnitReachableMap(st, act, TOUHOU_CATALOG);
    if (reachable.costs.has(hexKey(hex)) && !hexEquals(hex, act.pos)) {
      void executeCommand({ type: 'MOVE', unitId: act.id, to: hex });
    } else if (!hexEquals(hex, act.pos)) {
      soundEngine.play('ui_blocked');
    }
  }

  function skipThrow(): void {
    const pending = battleState.value.pendingOniThrow;
    if (pending && isHumanTurn.value) void executeCommand({ type: 'THROW', unitId: pending.attackerId });
  }

  function castWindmill(rotation: 'clockwise' | 'counterclockwise'): void {
    const act = activeUnit.value;
    const center = windmillCenter.value;
    if (!act || !center || selectedSpellId.value !== 'chaos_hell_windmill' || !isHumanTurn.value || isAnimating.value) return;
    void executeCommand({ type: 'CAST_SPELL', unitId: act.id, spellId: selectedSpellId.value, targetHex: center, rotation });
  }

  function selectSpell(spellId: string): void {
    const act = activeUnit.value;
    if (!act || !isHumanTurn.value || isAnimating.value) return;
    if (act.encoreNoCast) { showToast('应舞期间无法施法'); return; }
    if (battleState.value.pendingPostSpellActionUnitId === act.id) {
      showToast('此次施法后仅可移动或攻击一次。');
      return;
    }
    if (act.isIllusion) {
      soundEngine.play('ui_blocked');
      showToast('幻象分身无法施放任何法术');
      return;
    }
    const spell = TOUHOU_CATALOG.spells[spellId];
    if (!spell || !act.knownSpellIds.includes(spellId)) return;

    if (spell.isAdventureOnly || spell.targetType === 'adventure') {
      soundEngine.play('ui_blocked');
      showToast(`「${spell.name}」为战略大地图术式，战斗棋盘中不可施放`);
      return;
    }
    if (activeCastingRestriction.value) {
      soundEngine.play('ui_blocked');
      showToast(activeCastingRestriction.value.reason);
      return;
    }
    const cost = getEffectiveSpellManaCost(battleState.value, act, spell);
    if ((act.mana ?? 0) < cost) {
      soundEngine.play('ui_blocked');
      showToast(`灵力不足，施放「${spell.name}」需要 ${cost} MP`);
      return;
    }

    // 全场/群体/自身即刻术式：点击后直接施放，无需再选点！
    if (spell.targetType === 'self') {
      activeDrawer.value = 'none';
      void executeCommand({ type: 'CAST_SPELL', unitId: act.id, spellId: spell.id });
      return;
    }

    soundEngine.play('ui_click');
    declaringSpellCard.value = false;
    pendingSpellFirstUnitId.value = null;
    windmillCenter.value = null;
    quicksandPath.value = [];
    selectedSpellId.value = selectedSpellId.value === spellId ? null : spellId;
    if (selectedSpellId.value) {
      activeDrawer.value = 'none';
      if (isGroundStroke(spell)) {
        const { label, limit } = groundStrokeRules(spell, battleState.value, act, TOUHOU_CATALOG);
        showToast(`按住地面拖动${label}，最多 ${limit} 格，松开施放`);
      } else if (spell.targetType === 'unit_to_hex') {
        showToast(`【第1步】请点击要施放「${spell.name}」传送的己方友军`);
      } else if (spell.specialEffect === 'raise_platform') {
        showToast('选择高台中心，可点在部队脚下');
      } else if (spell.targetType === 'ally_to_ally') {
        showToast(
          spell.specialEffect === 'sacrifice'
            ? '【第1步】请先选择要献祭的己方兵种'
            : spell.specialEffect === 'bell_bond' ? '请选择第一名系铃的活体友军' : '【第1步】请先选择代为承伤的替身友军',
        );
      } else if (spell.targetType === 'hex_trap') {
        showToast('选择布雷地格，可放在敌军脚下');
      } else if (spell.targetType === 'hex_empty') {
        showToast(spell.specialEffect === 'rift_mirror' ? '请选择放置折镜的空地' : `请在战场空地选择「${spell.name}」的召唤落点`);
      } else if (spell.targetType === 'corpse_unit') {
        const hintSuffix =
          spell.specialEffect === 'animate_dead' || spell.specialEffect === 'death_call'
            ? '（敌骸招魂仅限活体，机械/元素/幻象不可招魂）'
            : '（仅限活体残骸，机械/亡灵/元素/幻象不可招魂）';
        showToast(`请点击战场上的阵亡或减员兵种残骸施放「${spell.name}」${hintSuffix}`);
      }
    }
    refreshStageOverlay();
  }

  function triggerSpellCard(): void {
    const act = activeUnit.value;
    if (!act || !isHumanTurn.value || isAnimating.value || act.encoreNoCast || !act.signatureSpellCardId) return;
    if (act.isIllusion) {
      soundEngine.play('ui_blocked');
      showToast('幻象分身无法宣言符卡');
      return;
    }
    const card = TOUHOU_CATALOG.spellCards[act.signatureSpellCardId];
    if (!card) return;
    if (activeCastingRestriction.value) {
      soundEngine.play('ui_blocked');
      showToast(activeCastingRestriction.value.reason);
      return;
    }
    if ((act.mana ?? 0) < card.manaCost) {
      soundEngine.play('ui_blocked');
      showToast(`灵力不足，需要 ${card.manaCost} 点灵力`);
      return;
    }
    if ((act.spellCardCharge ?? 0) < card.chargeCost) {
      soundEngine.play('ui_blocked');
      showToast(`符卡充能不足 (${act.spellCardCharge ?? 0}% / 100%)`);
      return;
    }

    selectedSpellId.value = null;
    windmillCenter.value = null;
    activeDrawer.value = 'none';
    if (card.targetType === 'field_self') {
      void executeCommand({ type: 'DECLARE_SPELL_CARD', unitId: act.id });
    } else {
      soundEngine.play('ui_click');
      declaringSpellCard.value = !declaringSpellCard.value;
      if (declaringSpellCard.value) {
        showToast(`请在战场点击发射方向，轰出【${formatBattleSpellTitle(card)}】！`);
      }
      refreshStageOverlay();
    }
  }

  function usePotion(potionId: string): void {
    const act = activeUnit.value;
    if (!act || !isHumanTurn.value || isAnimating.value) return;
    if (act.encoreNoCast) return;
    void executeCommand({ type: 'USE_POTION', unitId: act.id, potionId });
  }

  function waitTurn(): void {
    const act = activeUnit.value;
    if (!act || !isHumanTurn.value || isAnimating.value) return;
    void executeCommand({ type: 'WAIT', unitId: act.id });
  }

  function defendTurn(): void {
    const act = activeUnit.value;
    if (!act || !isHumanTurn.value || isAnimating.value) return;
    const type = battleState.value.pendingPostSpellActionUnitId === act.id ? 'END_POST_SPELL_ACTION' : 'DEFEND';
    void executeCommand({ type, unitId: act.id });
  }

  /** 弹出申请投降二次确认窗（防误触） */
  function openSurrenderConfirm(): void {
    if (!canSurrender.value) {
      soundEngine.play('ui_blocked');
      showToast(
        mode.value === 'online'
          ? '当前未处于可同步的联机对局中，暂无法申请投降'
          : '当前未在对局进行中，无法投降',
      );
      return;
    }
    closeUnitDetail();
    clearTargeting();
    surrenderConfirmOpen.value = true;
    soundEngine.play('ui_panel_open');
  }

  /** 取消申请投降 */
  function cancelSurrenderConfirm(): void {
    if (!surrenderConfirmOpen.value) return;
    surrenderConfirmOpen.value = false;
    soundEngine.play('ui_panel_close');
  }

  /** 确认投降：立即派发确定性 SURRENDER 指令（联机走服务端定序广播，单机/热座即时终局） */
  function confirmSurrender(): void {
    surrenderConfirmOpen.value = false;
    if (!canSurrender.value) return;
    if (isAnimating.value) {
      soundEngine.play('ui_blocked');
      showToast('当前演出尚未结束，请稍候片刻再申请投降');
      return;
    }
    const side = surrenderSide.value;
    const sideUnits = Object.values(battleState.value.units).filter((u) => u.side === side);
    const repUnit = sideUnits.find((u) => u.kind === 'hero') ?? sideUnits[0];
    if (!repUnit) return;
    if (mode.value !== 'online') {
      stopAiLoop();
    }
    if (activeDrawer.value === 'online') {
      closeDrawer();
    }
    void executeCommand({ type: 'SURRENDER', unitId: repUnit.id, side });
  }

  function setManualLocalDeployment(enabled: boolean): void {
    if (mode.value === 'online' || mode.value === 'tutorial' || manualLocalDeployment.value === enabled) return;
    manualLocalDeployment.value = enabled;
    restartBattle();
  }

  function confirmDeployment(): void {
    if (mode.value === 'online') {
      lockOnlineDeployment();
      return;
    }
    const side = localDeploySide.value;
    if (!side) return;
    if (rehearsal.value) {
      const placements = extractDeploymentPlacementsFromState(battleState.value, side);
      const fresh = createEncounterBattle(rehearsal.value, placements);
      selectedDeployUnitId.value = null;
      localDeploySide.value = null;
      setLocalBattleBoard(fresh);
      soundEngine.play('ui_round_bell');
      void driveAiLoop();
      return;
    }
    const setup: LocalArmySetup = {
      placements: { ...localArmySetup.placements, [side]: extractDeploymentPlacementsFromState(battleState.value, side) },
      heroBuilds: { ...localArmySetup.heroBuilds, [side]: extractHeroBuildFromState(battleState.value, side) },
    };
    soundEngine.play('ui_round_bell');
    if (mode.value === 'tutorial') {
      const fresh = createTutorialBattle(tutorialLessonId.value, {
        placements: setup.placements?.left,
        heroBuild: setup.heroBuilds?.left,
      });
      localDeploySide.value = null;
      localArmySetup = {};
      setLocalBattleBoard(fresh.state);
      showToast('教程布阵完毕，演武开战！');
      void driveAiLoop();
      return;
    }
    if (mode.value === 'hotseat' && side === 'left') {
      localArmySetup = setup;
      localDeploySide.value = 'right';
      setLocalBattleBoard(createLocalDeploymentPreview('right').state);
      showToast('红方布阵完毕，请蓝方玩家接手布阵');
      return;
    }
    const fresh = createConfiguredBattle(Date.now() & 0xffffff, setup);
    localDeploySide.value = null;
    localArmySetup = {};
    setLocalBattleBoard(fresh.state);
    showToast('布阵完毕，战斗开始');
    void driveAiLoop();
  }

  function beginRehearsal(scene: Encounter, leave: (choose: boolean) => void): void {
    rehearsal.value = scene;
    leaveValleyBattle = leave;
    leftFaction.value = encounterFaction[scene.left.faction];
    rightFaction.value = encounterFaction[scene.right.faction];
    mode.value = 'vs_ai';
    activeScreen.value = 'battle';
    restartBattle();
  }

  function restartBattle(
    newMode?: 'vs_ai' | 'hotseat',
    newBalance?: 'classic_h4' | 'equilibris_tuned',
    newLineup?: LineupVariant | BattleLineups,
    newLeftFaction?: PlayableFactionId,
    newRightFaction?: PlayableFactionId,
  ): void {
    if (rehearsal.value) {
      stopAiLoop();
      selectedDeployUnitId.value = null;
      localDeploySide.value = 'left';
      setLocalBattleBoard(createEncounterBattle(rehearsal.value));
      return;
    }
    // 联机对局中点击“重战”若未显式切换回本地模式，则转入联机面板处理（禁止单方静默脱节重开）
    if (mode.value === 'online' && !newMode) {
      toggleDrawer('online');
      showToast('联机对局中请在联机面板发起重同步、重赛或离开房间');
      return;
    }
    // 教程模式下未指定切回常规模式时，直接重修当前教程课程
    if (mode.value === 'tutorial' && !newMode) {
      startTutorialLesson(tutorialLessonId.value);
      return;
    }
    if (mode.value === 'online' && newMode) {
      onlineClient.leaveRoom();
      onlineCommandBuffer.reset(0);
      onlineAppliedSeq.value = 0;
    }
    // 热座交接后，蓝方单独更换阵容时保留红方已确认的布阵。
    const nextLineups = typeof newLineup === 'string' ? { left: newLineup, right: newLineup } : newLineup;
    const editingRightArmy = localDeploySide.value === 'right' && !newMode && !newBalance && !newLeftFaction
      && (!nextLineups || nextLineups.left === lineupVariants.value.left)
      && Boolean(newRightFaction || nextLineups);
    soundEngine.play('ui_round_bell');
    if (newMode) mode.value = newMode;
    if (newBalance) balancePreset.value = newBalance;
    if (nextLineups) lineupVariants.value = nextLineups;
    if (newLeftFaction) leftFaction.value = newLeftFaction;
    if (newRightFaction) rightFaction.value = newRightFaction;

    stopAiLoop();
    if (!editingRightArmy) {
      localArmySetup = {};
      localDeploySide.value = manualLocalDeployment.value ? 'left' : null;
    }
    const fresh = localDeploySide.value
      ? createLocalDeploymentPreview(localDeploySide.value)
      : createConfiguredBattle(Date.now() & 0xffffff);
    const editingArmies = activeDrawer.value === 'settings' && Boolean(newLineup || newLeftFaction || newRightFaction);
    setLocalBattleBoard(fresh.state, editingArmies);
    if (!localDeploySide.value) void driveAiLoop();
  }

  function setLocalBattleBoard(state: BattleState, keepSettingsOpen = false): void {
    battleState.value = state;
    stateVersion.value += 1;
    inspectedUnitId.value = rehearsal.value && localDeploySide.value
      ? Object.values(state.units).find(u => u.side === localDeploySide.value && u.status === 'alive')?.id ?? state.activeUnitId
      : state.activeUnitId;
    hoveredHex.value = null;
    pointerPos.value = null;
    hoverVirtualPos.value = null;
    isAnimating.value = false;
    isPreBattlePrep.value = false;
    forceMeleeMode.value = false;
    closeUnitDetail();
    surrenderConfirmOpen.value = false;
    if (!keepSettingsOpen) closeDrawer();
    clearTargeting();
    stageRef?.syncState(state);
    refreshStageOverlay();
  }

  function switchLineupVariant(side: SideId, variant: LineupVariant): void {
    if (lineupVariants.value[side] === variant) return;
    restartBattle(undefined, undefined, { ...lineupVariants.value, [side]: variant });
  }

  function switchLeftFaction(faction: PlayableFactionId): void {
    if (leftFaction.value === faction) return;
    restartBattle(undefined, undefined, undefined, faction, undefined);
  }

  function switchRightFaction(faction: PlayableFactionId): void {
    if (rightFaction.value === faction) return;
    restartBattle(undefined, undefined, undefined, undefined, faction);
  }

  /** 从首页正式开始一场本地单人 AI 或双人热座对局 */
  function startLocalBattle(options?: {
    mode?: 'vs_ai' | 'hotseat';
    balancePreset?: BalancePreset;
    lineupVariants?: BattleLineups;
    leftFaction?: PlayableFactionId;
    rightFaction?: PlayableFactionId;
    aiDifficulty?: AiDifficulty;
    manualDeployment?: boolean;
  }): void {
    if (options?.aiDifficulty) {
      aiDifficulty.value = options.aiDifficulty;
    }
    if (typeof options?.manualDeployment === 'boolean') {
      manualLocalDeployment.value = options.manualDeployment;
    }
    activeScreen.value = 'battle';
    restartBattle(
      options?.mode ?? (mode.value === 'hotseat' ? 'hotseat' : 'vs_ai'),
      options?.balancePreset,
      options?.lineupVariants,
      options?.leftFaction,
      options?.rightFaction,
    );
  }

  /** 启动独立「新手教程模式」的指定演武课程（不覆盖玩家常规模式配置） */
  function startTutorialLesson(lessonId: TutorialLessonId = 'basics'): void {
    stopAiLoop();
    if (onlineView.value.room) {
      onlineClient.leaveRoom();
      onlineCommandBuffer.reset(0);
      onlineAppliedSeq.value = 0;
    }
    const spec = getTutorialLessonSpec(lessonId);
    mode.value = 'tutorial';
    tutorialLessonId.value = spec.id;
    tutorialCompletedObjectives.value = [];
    tutorialGuideCollapsed.value = false;
    activeScreen.value = 'battle';
    localArmySetup = {};
    soundEngine.play('ui_round_bell');

    if (spec.manualDeployment) {
      localDeploySide.value = 'left';
      setLocalBattleBoard(createTutorialDeploymentPreview(spec.id).state);
      showToast(`【${spec.orderLabel} · ${spec.title}】请先完成战前布阵！`);
    } else {
      localDeploySide.value = null;
      setLocalBattleBoard(createTutorialBattle(spec.id).state);
      showToast(`【${spec.orderLabel} · ${spec.title}】演武开始！`);
      void driveAiLoop();
    }
  }

  /** 重新开始当前教程课程 */
  function restartCurrentTutorial(): void {
    startTutorialLesson(tutorialLessonId.value);
  }

  /** 切换战场左下角教程教习笺的展开/收折状态 */
  function toggleTutorialGuideCollapsed(): void {
    tutorialGuideCollapsed.value = !tutorialGuideCollapsed.value;
    soundEngine.play('ui_click');
  }

  /** 返回游戏首页（若正处于联机房间中则安全离开房间；自动暂停后台 AI 推演） */
  function returnToHome(chooseScene = false): void {
    stopAiLoop();
    if (leaveValleyBattle) {
      leaveValleyBattle(chooseScene);
      return;
    }
    if (onlineView.value.room) {
      onlineClient.leaveRoom();
      onlineCommandBuffer.reset(0);
      onlineAppliedSeq.value = 0;
    }
    if (mode.value === 'online' || mode.value === 'tutorial') {
      mode.value = 'vs_ai';
    }
    selectedDeployUnitId.value = null;
    localDeploySide.value = null;
    localArmySetup = {};
    isPreBattlePrep.value = false;
    surrenderConfirmOpen.value = false;
    closeUnitDetail();
    closeDrawer();
    clearTargeting();
    activeScreen.value = 'home';
    soundEngine.play('ui_panel_close');
  }

  function setAiDifficulty(level: AiDifficulty): void {
    if (aiDifficulty.value === level) return;
    aiDifficulty.value = level;
    soundEngine.play('ui_click');
    showToast(`AI 战术难度已切换为【${AI_DIFFICULTY_META[level].name}】（即时生效）`);
  }

  return {
    activeScreen,
    rehearsal,
    beginRehearsal,
    mode,
    aiDifficulty,
    balancePreset,
    lineupVariants,
    leftFaction,
    rightFaction,
    gridMode,
    springScene,
    audioSettings,
    bgmState,
    battleState,
    stateVersion,
    isAnimating,
    hoveredHex,
    pointerPos,
    touchPreviewHex,
    touchActionSummary,
    inspectedUnitId,
    selectedSpellId,
    selectedSpell,
    declaringSpellCard,
    areaRangedAimMode,
    canAreaRangedAim,
    hoverAreaRangedPreview,
    activePeaceRestriction,
    activeCastingRestriction,
    forceMeleeMode,
    canToggleAttackMode,
    rangedBlockedReason,
    effectiveAttackMode,
    activeDrawer,
    detailModal,
    surrenderConfirmOpen,
    surrenderSide,
    canSurrender,
    toastMessage,
    spellCardBanner,
    activeUnit,
    isHumanTurn,
    hoveredUnit,
    hoveredTile,
    hoveredTileInfo,
    inspectedUnit,
    inspectedStats,
    inspectedAdvancedClass,
    inspectedArtifactSets,
    detailModalUnit,
    detailModalStats,
    detailModalAdvancedClass,
    detailModalEligibleClasses,
    detailModalArtifactSets,
    canModifyHeroBuild,
    isPreBattlePrep,
    turnStripUnits,
    hoverAttackContext,
    hoverSpellContext,
    tacticalCursor,
    attachStage,
    handleHoverHex,
    handleClickHex,
    handleRightClickHex,
    handleTouchTapHex,
    handleTouchScrubEnd,
    handleQuicksandStroke,
    handleLongPressHex,
    confirmTouchAction,
    cycleMeleeApproach,
    cancelTouchPreview,
    openUnitDetail,
    openHeroEquipment,
    backFromUnitDetail,
    closeUnitDetail,
    switchHeroAdvancedClass,
    returnToPreBattlePrep,
    updateAudioSettings,
    toggleAudioMute,
    toggleBgmPlayback,
    selectBgmTrack,
    nextBgmTrack,
    prevBgmTrack,
    previewAudioBell,
    toggleDrawer,
    closeDrawer,
    selectSpell,
    triggerSpellCard,
    usePotion,
    waitTurn,
    defendTurn,
    openSurrenderConfirm,
    cancelSurrenderConfirm,
    confirmSurrender,
    toggleAttackMode,
    toggleAreaRangedAimMode,
    clearTargeting,
    windmillCenter,
    castWindmill,
    skipThrow,
    cycleGridMode,
    setSpringScene,
    restartBattle,
    startLocalBattle,
    startTutorialLesson,
    restartCurrentTutorial,
    toggleTutorialGuideCollapsed,
    returnToHome,
    isTutorialMode,
    tutorialLessonId,
    tutorialCompletedObjectives,
    tutorialCompletedLessons,
    tutorialGuideCollapsed,
    currentTutorialLesson,
    nextTutorialLessonId,
    currentTutorialNextObjective,
    switchLineupVariant,
    switchLeftFaction,
    switchRightFaction,
    setAiDifficulty,
    showSpellCardBanner,
    onlineView,
    onlineAppliedSeq,
    onlineLocalSide,
    isOnlinePendingAck,
    isOnlineDeploying,
    isDeploying,
    deploymentSide,
    manualLocalDeployment,
    setManualLocalDeployment,
    confirmDeployment,
    onlineDeploymentDraft,
    isLocalDeploymentLocked,
    isPeerDeploymentLocked,
    selectedDeployUnitId,
    deploymentZoneHexKeys,
    deploymentHoverPreview,
    setOnlineServerUrl,
    resetOnlineServerUrl,
    setOnlineNickname,
    connectOnlineLobby,
    joinOnlineMatchmaking,
    cancelOnlineMatchmaking,
    sendOnlineLobbyChat,
    createOnlineRoom,
    joinOnlineRoom,
    reconnectOnlineRoom,
    updateOnlineRoomSetup,
    setOnlineReady,
    openDeploymentHeroDetail,
    resetDeployment,
    lockOnlineDeployment,
    unlockOnlineDeployment,
    requestOnlineResync,
    requestOnlineRematch,
    leaveOnlineRoom,
    replaceOnlineClientForTest,
  };
});
