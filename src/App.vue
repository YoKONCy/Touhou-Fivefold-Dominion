<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { soundEngine } from '@audio/index';
import { formatBattleSpellTitle } from '@core/spells/titles';
import { PLAYABLE_FACTION_META, type PlayableFactionId } from '@data/battlePresets';
import { BattleStage } from '@renderer/battleStage';
import { useBattleStore } from '@ui/battleStore';
import type { RehearsalPort } from '@ui/rehearsalPort';
import AttackPreviewTooltip from '@ui/components/AttackPreviewTooltip.vue';
import HomeScreen from '@ui/components/HomeScreen.vue';
import OrientationGuard from '@ui/components/OrientationGuard.vue';
import OrnamentalFrame from '@ui/components/OrnamentalFrame.vue';
import RichSemanticText from '@ui/components/RichSemanticText.vue';
import RightCommandSidebar from '@ui/components/RightCommandSidebar.vue';
import SecondaryDrawerHud from '@ui/components/SecondaryDrawerHud.vue';
import SpellbookModal from '@ui/components/SpellbookModal.vue';
import SpellCardBanner from '@ui/components/SpellCardBanner.vue';
import TacticalCursor from '@ui/components/TacticalCursor.vue';
import TopTurnBar from '@ui/components/TopTurnBar.vue';
import TouchActionBar from '@ui/components/TouchActionBar.vue';
import TutorialGuideCard from '@ui/components/TutorialGuideCard.vue';
import UnitDetailModal from '@ui/components/UnitDetailModal.vue';
import { useViewportInput } from '@ui/composables/useViewportInput';

const { port } = defineProps<{ port?: RehearsalPort }>();
const store = useBattleStore();
if (port) store.beginRehearsal(structuredClone(port.scene), port.leave);
const { isTouchMode, isCompactLandscape, sidebarWidthPx } = useViewportInput();
const stageHostRef = ref<HTMLElement | null>(null);
const sceneryOnly = ref(false);
let stage: BattleStage | null = null;
let closeComparison: (() => void) | undefined;

// 聚焦只改变本机视图。布阵时跟随点选部队，开战后只允许聚焦可见的行动者。
const focusTargetId = computed(() => {
  if (store.activeScreen !== 'battle' || store.isAnimating || store.detailModal ||
      store.surrenderConfirmOpen || store.activeDrawer !== 'none') return null;
  if (store.isDeploying) return store.isLocalDeploymentLocked ? null : store.selectedDeployUnitId;
  return store.battleState.phase === 'active' ? store.activeUnit?.id ?? null : null;
});
const focusMode = ref<'held' | 'pinned' | null>(null);

function clearUnitFocus(): void {
  focusMode.value = null;
}

function toggleScenery(): void {
  if (!port || !store.isDeploying || store.detailModal || store.activeDrawer !== 'none') return;
  clearUnitFocus();
  sceneryOnly.value = !sceneryOnly.value;
  stage?.setSceneryOnly(sceneryOnly.value);
}

function toggleUnitFocus(): void {
  if (focusTargetId.value) focusMode.value = focusMode.value ? null : 'pinned';
}

watch(focusTargetId, clearUnitFocus, { flush: 'sync' });
watch(focusMode, mode => {
  stage?.setUnitFocus(mode ? focusTargetId.value : null, Boolean(focusTargetId.value));
}, { flush: 'sync' });

function handleContextMenu(e: MouseEvent): void {
  e.preventDefault();
}

function handleKeyDown(e: KeyboardEvent): void {
  if (store.activeScreen !== 'battle') return;
  if (port && store.isDeploying && (e.code === 'KeyH' || (sceneryOnly.value && e.key === 'Escape')) &&
      !e.isComposing && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault();
    if (!e.repeat) toggleScenery();
    return;
  }
  if (sceneryOnly.value) return;
  if (e.key === 'Escape') {
    if (port) e.preventDefault();
    if (focusMode.value) clearUnitFocus();
    else if (store.surrenderConfirmOpen) store.cancelSurrenderConfirm();
    else if (store.detailModal) store.backFromUnitDetail();
    else if (store.selectedSpellId || store.declaringSpellCard || store.selectedDeployUnitId) store.clearTargeting();
    else if (store.activeDrawer !== 'none') store.closeDrawer();
    else if (port) store.returnToHome();
    return;
  }
  if (e.code === 'KeyF' && !e.repeat && !e.isComposing && !e.ctrlKey && !e.altKey && !e.metaKey &&
      focusTargetId.value && !focusMode.value) {
    if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches('input, textarea, select'))) return;
    focusMode.value = 'held';
    return;
  }
  if (
    (e.key === 'm' || e.key === 'M') &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !store.detailModal &&
    store.activeDrawer !== 'spells' &&
    store.canToggleAttackMode
  ) {
    store.toggleAttackMode();
  }
}

function handleKeyUp(e: KeyboardEvent): void {
  if (e.code === 'KeyF' && focusMode.value === 'held') clearUnitFocus();
}

onMounted(async () => {
  soundEngine.installAutoUnlock();
  soundEngine.startBgm();
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', clearUnitFocus);
  document.addEventListener('visibilitychange', clearUnitFocus);
  if (!stageHostRef.value) return;
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('art')) {
    const { mountComparison } = await import('@renderer/sprites/life/study/compare');
    if (!stageHostRef.value) return;
    closeComparison = mountComparison('battle', () => stage?.refreshUnitModels());
    const params = new URLSearchParams(location.search);
    const faction = (side: 'left' | 'right'): PlayableFactionId => {
      const requested = params.get(side);
      return Object.values(PLAYABLE_FACTION_META).find(meta => meta.id === requested)?.id ?? 'life';
    };
    const [left, right] = params.get('match')?.toUpperCase() ?? '';
    store.startLocalBattle({
      mode: 'hotseat', leftFaction: faction('left'), rightFaction: faction('right'),
      lineupVariants: {
        left: left === 'A' || left === 'B' || left === 'C' ? left : 'A',
        right: right === 'A' || right === 'B' || right === 'C' ? right : 'B',
      },
      manualDeployment: false,
    });
  }
  stage = new BattleStage(stageHostRef.value, {
    onHoverHex: (hex, clientPos, virtualPos) => store.handleHoverHex(hex, clientPos, virtualPos),
    onClickHex: (hex) => store.handleClickHex(hex),
    onQuicksandStroke: (phase, hex) => store.handleQuicksandStroke(phase, hex),
    onRightClickHex: (hex, clientPos) => store.handleRightClickHex(hex, clientPos),
    onTouchTapHex: (hex, clientPos, virtualPos) => store.handleTouchTapHex(hex, clientPos, virtualPos),
    onTouchScrubEnd: (hex, clientPos, virtualPos) => store.handleTouchScrubEnd(hex, clientPos, virtualPos),
    onLongPressHex: (hex, clientPos) => store.handleLongPressHex(hex, clientPos),
    onSpellCardBanner: (info) => store.showSpellCardBanner(info),
  }, store.rehearsal);
  await stage.init(store.battleState);
  if (!stage) return;
  store.attachStage(stage);
  port?.ready();
});

onBeforeUnmount(() => {
  closeComparison?.();
  window.removeEventListener('keydown', handleKeyDown);
  window.removeEventListener('keyup', handleKeyUp);
  window.removeEventListener('blur', clearUnitFocus);
  document.removeEventListener('visibilitychange', clearUnitFocus);
  soundEngine.stopBgm();
  store.attachStage(null);
  stage?.destroy();
  stage = null;
});
</script>

<template>
  <!-- 战术界面与首页各自使用独立配色。 -->
  <main
    class="safe-area-shell flex h-[100dvh] w-[100vw] overflow-hidden bg-[#08060a]"
    :class="{ 'battle-play': store.activeScreen === 'battle' }"
    @contextmenu="handleContextMenu"
  >
    <!-- 左侧主战场舞台区 -->
    <div class="relative min-w-0 flex-1 overflow-hidden">
      <div
        ref="stageHostRef"
        class="h-full w-full"
        :class="
          store.activeScreen === 'battle' && !isTouchMode && store.tacticalCursor.kind !== 'default'
            ? 'cursor-none'
            : 'cursor-pointer'
        "
      />

      <button v-if="sceneryOnly" type="button" class="absolute inset-0 z-50 h-full w-full cursor-pointer border-0 bg-transparent p-0"
        aria-label="返回布阵" aria-keyshortcuts="H Escape" @click="toggleScenery" />
      <template v-else-if="store.activeScreen === 'battle'">
        <TopTurnBar
          :can-focus="Boolean(focusTargetId)"
          :unit-focused="Boolean(focusMode)"
          @toggle-focus="toggleUnitFocus"
          @toggle-scenery="toggleScenery"
        />
        <SecondaryDrawerHud />
        <TutorialGuideCard />
        <TouchActionBar />
        <SpellCardBanner />
      </template>

      <!-- 底部漆木提示笺（首页与战斗态共用，触控确认栏展开时自动上移避让） -->
      <transition name="fade">
        <div
          v-if="store.toastMessage && !sceneryOnly"
          class="urushi-slip font-display pointer-events-none fixed left-1/2 z-50 max-w-[92%] -translate-x-1/2 truncate border-[#cfa75b] px-4 py-1.5 text-xs tracking-wider text-[#f5df9e]"
          :class="store.activeScreen === 'battle' && store.touchActionSummary ? 'bottom-16' : 'bottom-4'"
        >
          <RichSemanticText :text="store.toastMessage" :show-inline-icons="false" />
        </div>
      </transition>
    </div>

    <!-- 右侧幽夜木刻挂轴指令与战术情报栏（仅战斗态展示，首页时释放全幅暗夜战场作底景） -->
    <RightCommandSidebar v-if="store.activeScreen === 'battle' && !sceneryOnly" />

    <!-- 居中双轨单位详情大窗、和风线装魔导折本、动态像素指针 -->
    <template v-if="store.activeScreen === 'battle' && !sceneryOnly">
      <UnitDetailModal />
      <SpellbookModal />
      <AttackPreviewTooltip />
      <TacticalCursor />
    </template>

    <!-- 默认启动首页（幽夜蒔絵 × 博麗木刻双栏大屏） -->
    <transition name="fade">
      <HomeScreen v-if="store.activeScreen === 'home'" />
    </transition>

    <OrientationGuard />

    <!-- 申请投降二次确认御览窗（防误触） -->
    <div
      v-if="store.activeScreen === 'battle' && store.surrenderConfirmOpen && store.battleState.phase === 'active'"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-3"
      :style="!isCompactLandscape ? { paddingRight: `${sidebarWidthPx}px` } : undefined"
      @click.self="store.cancelSurrenderConfirm()"
    >
      <div class="urushi-frame relative w-full max-w-sm px-5 py-4 text-center sm:px-6 sm:py-5">
        <OrnamentalFrame variant="corners" compact />

        <div class="relative z-10 flex flex-col items-center">
          <span
            class="px-2.5 py-0.5 text-[11px]"
            :class="
              store.surrenderSide === 'right'
                ? 'font-display inline-flex items-center justify-center border border-[#6ca6e8]/80 bg-[#143052] font-black text-[#d8ecff]'
                : 'th-hanko'
            "
          >
            {{ store.surrenderSide === 'left' ? '红方' : '蓝方' }}
          </span>
          <h2 class="font-display mt-2 text-lg font-black tracking-wider text-[#f5edd8]">
            确认申请投降？
          </h2>
          <div class="my-2.5 w-full">
            <OrnamentalFrame variant="divider" />
          </div>
          <p class="text-xs leading-relaxed text-[#d4c4a8]">
            确定代表
            <span class="font-display font-bold text-[#f5df9e]">
              {{
                store.surrenderSide === 'left'
                  ? `红方 · ${PLAYABLE_FACTION_META[store.leftFaction].name}`
                  : `蓝方 · ${PLAYABLE_FACTION_META[store.rightFaction].name}`
              }}
            </span>
            主动投降认输吗？确认后本局将立即判负，对手直接获胜。
          </p>
          <div class="mt-4 flex w-full justify-center gap-3">
            <button
              type="button"
              class="brass-action-btn font-display flex-1 border-[#e05264] bg-[#4a141e]/85 py-2 text-xs font-bold text-[#ffd2d8] hover:border-[#ff8090]"
              @click="store.confirmSurrender()"
            >
              确认投降
            </button>
            <button
              type="button"
              class="brass-action-btn font-display flex-1 py-2 text-xs text-[#e0d2ba]"
              @click="store.cancelSurrenderConfirm()"
            >
              继续再战
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 终局胜负裁决御览窗 -->
    <div
      v-if="store.activeScreen === 'battle' && store.battleState.phase === 'finished'"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-3"
      :style="!isCompactLandscape ? { paddingRight: `${sidebarWidthPx}px` } : undefined"
    >
      <div class="urushi-frame touch-scroll relative max-h-[92dvh] w-full max-w-md overflow-y-auto px-5 py-4 text-center sm:px-7 sm:py-6">
        <OrnamentalFrame variant="corners" />

        <div class="relative z-10 flex flex-col items-center">
          <span class="th-hanko px-2.5 py-1 text-xs">
            {{
              store.isTutorialMode
                ? store.battleState.winner === 'left'
                  ? '演武通关'
                  : '演武未竟'
                : store.battleState.winner === 'left'
                  ? `${PLAYABLE_FACTION_META[store.leftFaction].short}凱旋`
                  : `${PLAYABLE_FACTION_META[store.rightFaction].short}凱旋`
            }}
          </span>

          <div class="font-num mt-2.5 text-[10px] tracking-[0.34em] text-[#b89756]">
            {{ store.rehearsal ? store.rehearsal.title + ' · 演练结束' : store.isTutorialMode ? 'TUTORIAL LESSON' : 'BATTLE CONCLUDED' }}
          </div>
          <h1 class="font-display mt-1 text-2xl font-black text-[#f5edd8]">
            {{
              store.isTutorialMode
                ? store.battleState.winner === 'left'
                  ? `${store.currentTutorialLesson.orderLabel} · 演武通关！`
                  : `${store.currentTutorialLesson.orderLabel} · 再试一次吧`
                : store.battleState.winner === 'left'
                  ? `红方 · ${PLAYABLE_FACTION_META[store.leftFaction].name} 获胜`
                  : `蓝方 · ${PLAYABLE_FACTION_META[store.rightFaction].name} 获胜`
            }}
          </h1>
          <p
            v-if="store.isTutorialMode"
            class="mt-2 text-xs leading-relaxed text-[#d9c8a8]"
          >
            {{
              store.battleState.winner === 'left'
                ? store.currentTutorialLesson.completionText
                : '没关系，演武场随时可以重新开始，按左下角教习指引稳扎稳打一定能顺利通关！'
            }}
          </p>
          <div
            v-if="store.battleState.surrenderedSide"
            class="mt-1.5 border border-[#cfa75b]/45 bg-[#22171b] px-2.5 py-0.5 text-[11px] text-[#e8c6aa]"
          >
            🏳️
            {{
              store.battleState.surrenderedSide === 'left'
                ? `红方 · ${PLAYABLE_FACTION_META[store.leftFaction].name}`
                : `蓝方 · ${PLAYABLE_FACTION_META[store.rightFaction].name}`
            }}
            已主动申请投降
          </div>

          <div class="my-3 w-full">
            <OrnamentalFrame variant="divider" />
          </div>

          <p class="font-num text-xs text-[#cabba2]">
            历战 {{ store.battleState.round }} 巡 · 符卡收取 {{ store.battleState.capturedSpellCards.length }} 次
          </p>

          <div
            v-if="store.battleState.capturedSpellCards.length > 0"
            class="washi-recess mt-3 w-full space-y-1 px-3 py-2 text-left text-xs text-[#f5df9e]"
          >
            <div v-for="(cap, idx) in store.battleState.capturedSpellCards" :key="idx">
              <span class="th-hanko-outline mr-1.5 px-1 py-0.5 text-[9px]">收</span>
              <span class="font-display" :title="cap.spellCardName">{{ formatBattleSpellTitle(cap.spellCardName) }}</span>
              <span class="text-[#cabba2]"> — <RichSemanticText :text="cap.bonusText" /></span>
            </div>
          </div>

          <div v-if="store.isTutorialMode" class="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              v-if="store.battleState.winner === 'left' && store.nextTutorialLessonId"
              class="jade-seal-btn font-display px-5 py-2 text-sm font-bold text-[#eafff4]"
              @click="store.startTutorialLesson(store.nextTutorialLessonId)"
            >
              进入下一课
            </button>
            <button
              v-else-if="store.battleState.winner === 'left'"
              class="jade-seal-btn font-display px-5 py-2 text-sm font-bold text-[#eafff4]"
              @click="store.returnToHome()"
            >
              修习圆满 · 前往首页实战
            </button>
            <button
              class="brass-action-btn font-display px-4 py-2 text-sm text-[#f5df9e]"
              @click="store.restartCurrentTutorial()"
            >
              重修本课
            </button>
            <button
              v-if="store.battleState.winner !== 'left' || store.nextTutorialLessonId"
              class="brass-action-btn font-display px-4 py-2 text-sm text-[#cabba2]"
              @click="store.returnToHome()"
            >
              返回首页
            </button>
          </div>
          <div v-else-if="store.rehearsal" class="mt-5 flex flex-wrap justify-center gap-2.5">
            <p class="w-full text-xs text-[#d9c8a8]">本次演练不计战损，不消耗行动力。</p>
            <button class="jade-seal-btn font-display px-4 py-2 text-sm" @click="store.restartBattle()">原地再战</button>
            <button class="brass-action-btn font-display px-4 py-2 text-sm" @click="store.returnToHome(true)">另选战场</button>
            <button class="brass-action-btn font-display px-4 py-2 text-sm" @click="store.returnToHome()">返回河谷</button>
          </div>
          <div v-else-if="store.mode === 'online'" class="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              class="jade-seal-btn font-display px-5 py-2 text-sm font-bold text-[#eafff4]"
              @click="store.requestOnlineRematch()"
            >
              {{
                store.onlineView.rematchRequestedBySide && store.onlineView.rematchRequestedBySide !== store.onlineLocalSide
                  ? '应战再来一局'
                  : store.onlineView.rematchRequestedBySide === store.onlineLocalSide
                    ? '等待对手应战…'
                    : '申请再来一局'
              }}
            </button>
            <button
              class="brass-action-btn font-display px-4 py-2 text-sm text-[#e0d2ba]"
              @click="store.returnToHome()"
            >
              返回首页
            </button>
          </div>
          <div v-else class="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              class="jade-seal-btn font-display px-5 py-2 text-sm font-bold text-[#eafff4]"
              @click="store.restartBattle()"
            >
              再战一局
            </button>
            <button
              class="brass-action-btn font-display px-4 py-2 text-sm text-[#e0d2ba]"
              @click="store.restartBattle(store.mode === 'vs_ai' ? 'hotseat' : 'vs_ai')"
            >
              切换{{ store.mode === 'vs_ai' ? '热座双人' : '人机对弈' }}
            </button>
            <button
              class="brass-action-btn font-display px-4 py-2 text-sm text-[#cabba2]"
              @click="store.returnToHome()"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
