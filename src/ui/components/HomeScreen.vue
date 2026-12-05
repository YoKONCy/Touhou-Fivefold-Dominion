<script setup lang="ts">
/**
 * 《东方五律战记》默认游戏首页（幽夜蒔絵 × 博麗木刻风格）
 * - 默认启动即进入首页，底层微隐透出博丽神社暗夜战场，静候玩家选择对局模式
 * - 支持三大主模式：演武对弈（人机 AI）、双人热座（同屏对弈）、官方联机大厅（内置公开房、一键快配与公屏）
 * - 开战前可在首页一站式配置双方阵营、A/B/C 兵营路线、AI 难度、演算规则与手动布阵开关，并附带快捷 BGM 播放器
 */
import { computed, ref, watch } from 'vue';
import { AI_DIFFICULTY_META, type AiDifficulty } from '@ai/tacticalAi';
import {
  PLAYABLE_FACTION_META,
  type LineupVariant,
  type PlayableFactionId,
} from '@data/battlePresets';
import type { BalancePreset } from '@net/protocol';
import {
  TUTORIAL_LESSONS,
  type TutorialLessonId,
} from '@data/tutorialLessons';
import { getVoxelAvatarDataUrl, hasCustomAvatar } from '@renderer/voxelSprites';
import { useBattleStore } from '@ui/battleStore';
import OnlineLobbyPanel from '@ui/components/OnlineLobbyPanel.vue';
import OrnamentalFrame from '@ui/components/OrnamentalFrame.vue';
import { useViewportInput } from '@ui/composables/useViewportInput';

type HomeModeTab = 'vs_ai' | 'hotseat' | 'online' | 'tutorial';

const ALL_FACTIONS: PlayableFactionId[] = ['life', 'order', 'chaos', 'death', 'might', 'nature'];
const ALL_VARIANTS: LineupVariant[] = ['A', 'B', 'C'];
const FACTION_HERO_BLUEPRINT: Record<PlayableFactionId, string> = {
  life: 'hero_reimu',
  order: 'hero_eirin',
  chaos: 'hero_marisa',
  death: 'hero_remilia',
  might: 'hero_yuugi',
  nature: 'hero_kasen',
};

const store = useBattleStore();
const { isCompactLandscape, isTinyHeight } = useViewportInput();

const selectedTab = ref<HomeModeTab>(store.mode === 'hotseat' ? 'hotseat' : 'vs_ai');
const draftLeftFaction = ref<PlayableFactionId>(store.leftFaction);
const draftRightFaction = ref<PlayableFactionId>(store.rightFaction);
const draftLeftLineup = ref<LineupVariant>(store.lineupVariants.left);
const draftRightLineup = ref<LineupVariant>(store.lineupVariants.right);
const draftBalance = ref<BalancePreset>(store.balancePreset);
const draftAiDifficulty = ref<AiDifficulty>(store.aiDifficulty);
const draftManualDeployment = ref<boolean>(store.manualLocalDeployment);

// 每次切回首页时同步最新战局配置，确保与战斗内规仪改动保持一致
watch(
  () => store.activeScreen,
  (screen) => {
    if (screen === 'home') {
      draftLeftFaction.value = store.leftFaction;
      draftRightFaction.value = store.rightFaction;
      draftLeftLineup.value = store.lineupVariants.left;
      draftRightLineup.value = store.lineupVariants.right;
      draftBalance.value = store.balancePreset;
      draftAiDifficulty.value = store.aiDifficulty;
      draftManualDeployment.value = store.manualLocalDeployment;
      if (store.onlineView.room) {
        selectedTab.value = 'online';
      }
    }
  },
);

// 切换至「官方联机大厅」标签时，自动静默接入默认官方节点并订阅大厅快照
watch(selectedTab, (tab) => {
  if (tab === 'online' && !store.onlineView.room && store.onlineView.transportState !== 'connecting') {
    void store.connectOnlineLobby(undefined, true);
  }
});

const heroAvatars = computed<Record<PlayableFactionId, string>>(() => ({
  life: getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT.life, 64),
  order: getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT.order, 64),
  chaos: getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT.chaos, 64),
  death: getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT.death, 64),
  might: getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT.might, 64),
  nature: getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT.nature, 64),
}));

const leftMeta = computed(() => PLAYABLE_FACTION_META[draftLeftFaction.value]);
const rightMeta = computed(() => PLAYABLE_FACTION_META[draftRightFaction.value]);

const onlineStatusSummary = computed(() => {
  if (store.onlineView.room) {
    return `已在房间 ${store.onlineView.room.roomCode}`;
  }
  if (store.onlineView.savedResume) {
    return `可恢复房号 ${store.onlineView.savedResume.roomCode}`;
  }
  if (store.onlineView.transportState === 'connected' && store.onlineView.lobby) {
    return `在线 ${store.onlineView.lobby.onlineCount} · 公开房 ${store.onlineView.lobby.rooms.length}`;
  }
  if (store.onlineView.transportState === 'connecting' || store.onlineView.transportState === 'reconnecting') {
    return '正在连通官方大厅…';
  }
  return '全服公开房 · 一键快配 · 暗摆位';
});

const completedTutorialSet = computed(() => new Set(store.tutorialCompletedLessons));
const completedTutorialCount = computed(() => store.tutorialCompletedLessons.length);
const recommendedTutorialLesson = computed(() => {
  const uncompleted = TUTORIAL_LESSONS.find((lesson) => !completedTutorialSet.value.has(lesson.id));
  return uncompleted ?? TUTORIAL_LESSONS[0];
});

function handleStartTutorial(lessonId: TutorialLessonId): void {
  store.startTutorialLesson(lessonId);
}

function selectModeTab(tab: HomeModeTab): void {
  selectedTab.value = tab;
}

function randomizeMatchup(): void {
  const left = ALL_FACTIONS[Math.floor(Math.random() * ALL_FACTIONS.length)];
  const others = ALL_FACTIONS.filter((f) => f !== left);
  const right = others[Math.floor(Math.random() * others.length)];
  draftLeftFaction.value = left;
  draftRightFaction.value = right;
  draftLeftLineup.value = ALL_VARIANTS[Math.floor(Math.random() * ALL_VARIANTS.length)];
  draftRightLineup.value = ALL_VARIANTS[Math.floor(Math.random() * ALL_VARIANTS.length)];
}

function swapSides(): void {
  const lf = draftLeftFaction.value;
  const ll = draftLeftLineup.value;
  draftLeftFaction.value = draftRightFaction.value;
  draftLeftLineup.value = draftRightLineup.value;
  draftRightFaction.value = lf;
  draftRightLineup.value = ll;
}

function handleStartLocalBattle(): void {
  store.startLocalBattle({
    mode: selectedTab.value === 'hotseat' ? 'hotseat' : 'vs_ai',
    balancePreset: draftBalance.value,
    lineupVariants: {
      left: draftLeftLineup.value,
      right: draftRightLineup.value,
    },
    leftFaction: draftLeftFaction.value,
    rightFaction: draftRightFaction.value,
    aiDifficulty: draftAiDifficulty.value,
    manualDeployment: draftManualDeployment.value,
  });
}
</script>

<template>
  <section
    aria-label="东方五律战记游戏首页"
    class="home-backdrop fixed inset-0 z-40 flex items-center justify-center overflow-hidden p-2.5 sm:p-5"
  >
    <!-- 背景氛围光晕与墨色暗角 -->
    <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_15%,rgba(207,167,91,0.14),transparent_52%),radial-gradient(ellipse_at_85%_85%,rgba(185,44,59,0.14),transparent_48%)]" />

    <!-- 中央双栏漆金大屏卷匣 -->
    <div
      class="urushi-frame relative z-10 flex h-full max-h-[min(94dvh,690px)] w-full max-w-[1060px] flex-col overflow-hidden md:flex-row"
    >
      <OrnamentalFrame variant="corners" :compact="isCompactLandscape" />

      <!-- ==================== 左栏：游戏题额、三大模式御匾与音律条 ==================== -->
      <aside
        class="relative z-10 flex shrink-0 flex-col justify-between border-b border-[#99763a]/40 bg-gradient-to-b from-[#1a131c]/95 via-[#130e16]/95 to-[#0d0a11]/98 md:border-b-0 md:border-r"
        :class="
          isCompactLandscape || isTinyHeight
            ? 'w-full px-3 py-2.5 md:w-[244px]'
            : 'w-full px-5 py-5 md:w-[300px]'
        "
      >
        <div class="space-y-3">
          <!-- 典籍题额 -->
          <div class="space-y-1.5">
            <div class="flex items-center gap-2">
              <span class="th-hanko px-1.5 py-0.5 text-[10px]">五律</span>
              <span class="font-num text-[9.5px] tracking-[0.26em] text-[#b89756]">
                TOUHOU · FIVEFOLD DOMINION
              </span>
            </div>
            <h1
              class="font-display bg-gradient-to-b from-[#fff2c8] via-[#f0cf82] to-[#b98d44] bg-clip-text font-black tracking-[0.12em] text-transparent"
              :class="isCompactLandscape || isTinyHeight ? 'text-xl' : 'text-[26px] leading-tight'"
            >
              东方五律战记
            </h1>
            <p class="text-[10.5px] leading-relaxed text-[#b5a48e]">
              六大幻想乡阵营 · 十八套兵营路线 · HoMM4 战棋对弈
            </p>
          </div>

          <OrnamentalFrame variant="divider" />

          <!-- 四大独立模式导航御匾 -->
          <nav class="grid grid-cols-2 gap-1.5 sm:grid-cols-4 md:grid-cols-1 md:gap-2" aria-label="游戏模式导航">
            <!-- 演武对弈（人机） -->
            <button
              type="button"
              class="lacquer-plaque-btn group relative flex flex-col items-start px-2.5 py-2 text-left md:px-3.5 md:py-2.5"
              :class="selectedTab === 'vs_ai' ? 'lacquer-plaque-btn-active' : ''"
              @click="selectModeTab('vs_ai')"
            >
              <span
                v-if="selectedTab === 'vs_ai'"
                class="absolute inset-y-2 left-0.5 w-[3px] bg-[#e04b5a]"
              />
              <div class="flex w-full items-center justify-between gap-1">
                <span
                  class="font-display text-xs font-bold md:text-[13px]"
                  :class="selectedTab === 'vs_ai' ? 'text-[#f5df9e]' : 'text-[#e5d6bd] group-hover:text-[#f5df9e]'"
                >
                  ⚔️ 演武对弈
                </span>
                <span class="hidden border border-[#99763a]/45 bg-[#120d15] px-1.5 py-px text-[9px] text-[#cbb898] md:inline">
                  人机 AI
                </span>
              </div>
              <span class="mt-0.5 hidden text-[10px] text-[#a99984] md:block">
                对抗分层战术 AI · 三档难度自由切磋
              </span>
            </button>

            <!-- 双人热座 -->
            <button
              type="button"
              class="lacquer-plaque-btn group relative flex flex-col items-start px-2.5 py-2 text-left md:px-3.5 md:py-2.5"
              :class="selectedTab === 'hotseat' ? 'lacquer-plaque-btn-active' : ''"
              @click="selectModeTab('hotseat')"
            >
              <span
                v-if="selectedTab === 'hotseat'"
                class="absolute inset-y-2 left-0.5 w-[3px] bg-[#cfa75b]"
              />
              <div class="flex w-full items-center justify-between gap-1">
                <span
                  class="font-display text-xs font-bold md:text-[13px]"
                  :class="selectedTab === 'hotseat' ? 'text-[#f5df9e]' : 'text-[#e5d6bd] group-hover:text-[#f5df9e]'"
                >
                  👥 双人热座
                </span>
                <span class="hidden border border-[#99763a]/45 bg-[#120d15] px-1.5 py-px text-[9px] text-[#cbb898] md:inline">
                  同屏对弈
                </span>
              </div>
              <span class="mt-0.5 hidden text-[10px] text-[#a99984] md:block">
                双人同机轮流布阵与指挥，好友线下对战
              </span>
            </button>

            <!-- 官方联机大厅 -->
            <button
              type="button"
              class="lacquer-plaque-btn group relative flex flex-col items-start px-2.5 py-2 text-left md:px-3.5 md:py-2.5"
              :class="selectedTab === 'online' ? 'lacquer-plaque-btn-active border-[#54d4a8]/80' : ''"
              @click="selectModeTab('online')"
            >
              <span
                v-if="selectedTab === 'online'"
                class="absolute inset-y-2 left-0.5 w-[3px] bg-[#54d4a8]"
              />
              <div class="flex w-full items-center justify-between gap-1">
                <span
                  class="font-display flex items-center gap-1.5 text-xs font-bold md:text-[13px]"
                  :class="selectedTab === 'online' ? 'text-[#9ef5d4]' : 'text-[#d6ebe2] group-hover:text-[#9ef5d4]'"
                >
                  <span
                    class="inline-block h-2 w-2 shrink-0 rounded-full"
                    :class="
                      store.onlineView.transportState === 'connected'
                        ? 'bg-[#54e8a8] shadow-[0_0_6px_#54e8a8]'
                        : store.onlineView.transportState === 'connecting' || store.onlineView.transportState === 'reconnecting'
                          ? 'bg-[#f5c452]'
                          : 'bg-[#7d6f5d]'
                    "
                  />
                  <span>联机大厅</span>
                </span>
                <span
                  v-if="store.onlineView.savedResume && !store.onlineView.room"
                  class="hidden border border-[#54d4a8]/65 bg-[#103428] px-1.5 py-px text-[8.5px] font-bold text-[#9ef5d4] md:inline"
                >
                  可恢复
                </span>
                <span
                  v-else
                  class="hidden border border-[#54d4a8]/45 bg-[#102620] px-1.5 py-px text-[9px] text-[#8be3c3] md:inline"
                >
                  官方联网
                </span>
              </div>
              <span class="mt-0.5 hidden truncate text-[10px] text-[#9cb8ae] md:block">
                {{ onlineStatusSummary }}
              </span>
            </button>

            <!-- 新手教程（独立演武课模式） -->
            <button
              type="button"
              class="lacquer-plaque-btn group relative flex flex-col items-start px-2.5 py-2 text-left md:px-3.5 md:py-2.5"
              :class="selectedTab === 'tutorial' ? 'lacquer-plaque-btn-active border-[#f0c869]/85' : ''"
              @click="selectModeTab('tutorial')"
            >
              <span
                v-if="selectedTab === 'tutorial'"
                class="absolute inset-y-2 left-0.5 w-[3px] bg-[#f0c869]"
              />
              <div class="flex w-full items-center justify-between gap-1">
                <span
                  class="font-display text-xs font-bold md:text-[13px]"
                  :class="selectedTab === 'tutorial' ? 'text-[#ffe6a3]' : 'text-[#ebd9b8] group-hover:text-[#ffe6a3]'"
                >
                  📖 新手教程
                </span>
                <span
                  class="font-num hidden border px-1.5 py-px text-[9px] md:inline"
                  :class="
                    completedTutorialCount === TUTORIAL_LESSONS.length
                      ? 'border-[#54d4a8]/55 bg-[#103428] text-[#9ef5d4]'
                      : 'border-[#e0b868]/50 bg-[#2b2013] text-[#ffe29e]'
                  "
                >
                  {{ completedTutorialCount }}/{{ TUTORIAL_LESSONS.length }}
                </span>
              </div>
              <span class="mt-0.5 hidden text-[10px] text-[#b3a288] md:block">
                3 堂实战演武课 · 亲手上手五律规则
              </span>
            </button>
          </nav>
        </div>

        <!-- 贴底幽夜音律快捷控制条 -->
        <div
          class="washi-recess mt-2.5 hidden items-center justify-between gap-2 px-2.5 py-2 md:flex"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <span
                class="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                :class="
                  store.audioSettings.bgmEnabled && !store.audioSettings.muted
                    ? 'bg-[#f5df9e] shadow-[0_0_6px_#f5df9e]'
                    : 'bg-[#6e6050]'
                "
              />
              <span class="font-display truncate text-[10.5px] font-bold text-[#f3df9e]">
                {{ store.bgmState.currentTrack.title }}
              </span>
            </div>
            <div class="font-num mt-0.5 truncate pl-3 text-[9px] text-[#9b8c78]">
              {{ store.bgmState.currentIndex + 1 }}/{{ store.bgmState.tracks.length }} · {{ store.bgmState.currentTrack.artist }}
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              class="brass-action-btn font-num flex h-6 w-6 items-center justify-center text-[10px] text-[#e5d5b5] hover:text-[#f5df9e]"
              title="上一曲"
              @click="store.prevBgmTrack()"
            >
              ◂◂
            </button>
            <button
              type="button"
              class="brass-action-btn font-num flex h-6 w-6 items-center justify-center text-[10px]"
              :class="
                store.audioSettings.bgmEnabled && !store.audioSettings.muted
                  ? 'text-[#9ae8be]'
                  : 'text-[#f5df9e]'
              "
              :title="store.audioSettings.bgmEnabled && !store.audioSettings.muted ? '暂停背景音乐' : '播放背景音乐'"
              @click="store.toggleBgmPlayback()"
            >
              {{ store.audioSettings.bgmEnabled && !store.audioSettings.muted ? '❚❚' : '▸' }}
            </button>
            <button
              type="button"
              class="brass-action-btn font-num flex h-6 w-6 items-center justify-center text-[10px] text-[#e5d5b5] hover:text-[#f5df9e]"
              title="下一曲"
              @click="store.nextBgmTrack()"
            >
              ▸▸
            </button>
            <button
              type="button"
              class="brass-action-btn font-display flex h-6 w-6 items-center justify-center text-[10px]"
              :class="store.audioSettings.muted ? 'text-[#f0909c]' : 'text-[#9ae8be]'"
              :title="store.audioSettings.muted ? '已静音（点击恢复鸣音）' : '鸣音中（点击静音）'"
              @click="store.toggleAudioMute()"
            >
              {{ store.audioSettings.muted ? '静' : '音' }}
            </button>
          </div>
        </div>
      </aside>

      <!-- ==================== 右栏：整备卷轴（单人/热座）或 官方联机大厅 ==================== -->
      <div
        class="touch-scroll relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto"
        :class="isCompactLandscape || isTinyHeight ? 'p-3' : 'p-5'"
      >
        <!-- ===== 模式 A / B：本地单人 AI & 双人热座整备 ===== -->
        <template v-if="selectedTab === 'vs_ai' || selectedTab === 'hotseat'">
          <div class="flex flex-1 flex-col justify-between gap-3.5">
            <div class="space-y-3.5">
              <!-- 红蓝双阵对决预览横幅 -->
              <div class="urushi-plaque flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
                <!-- 红方阵营概览 -->
                <div class="flex min-w-0 flex-1 items-center gap-2.5">
                  <div class="sacred-mirror-frame h-12 w-12 shrink-0 overflow-hidden sm:h-14 sm:w-14">
                    <img
                      :src="heroAvatars[draftLeftFaction]"
                      :alt="leftMeta.heroName"
                      class="h-full w-full object-cover"
                      :class="hasCustomAvatar(FACTION_HERO_BLUEPRINT[draftLeftFaction]) ? 'hd-avatar-art' : 'pixel-art'"
                    />
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="th-hanko px-1.5 py-0.5 text-[9px]">
                        {{ selectedTab === 'hotseat' ? '红方' : '红方·我方' }}
                      </span>
                      <span class="font-display truncate text-xs font-bold text-[#f5edd8] sm:text-sm">
                        {{ leftMeta.name }}
                      </span>
                    </div>
                    <div class="mt-0.5 truncate text-[10.5px] text-[#cabba2]">
                      {{ leftMeta.heroName }} ·
                      <span class="font-num text-[#f5df9e]">
                        {{ draftLeftLineup }} {{ leftMeta[`variant${draftLeftLineup}Name`] }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- 中央 VS 与快捷操作 -->
                <div class="flex shrink-0 flex-col items-center gap-1 px-1">
                  <span class="font-num text-sm font-black tracking-widest text-[#e04b5a]">VS</span>
                  <div class="flex items-center gap-1">
                    <button
                      type="button"
                      title="互换红蓝双方阵营与路线"
                      class="lacquer-plaque-btn px-1.5 py-0.5 text-[9.5px] text-[#d9c8a8] hover:text-[#f5df9e]"
                      @click="swapSides"
                    >
                      ⇄
                    </button>
                    <button
                      type="button"
                      title="随机生成红蓝双方阵营与兵营路线"
                      class="lacquer-plaque-btn px-1.5 py-0.5 text-[9.5px] text-[#d9c8a8] hover:text-[#f5df9e]"
                      @click="randomizeMatchup"
                    >
                      随机
                    </button>
                  </div>
                </div>

                <!-- 蓝方阵营概览 -->
                <div class="flex min-w-0 flex-1 flex-row-reverse items-center gap-2.5 text-right">
                  <div class="sacred-mirror-frame h-12 w-12 shrink-0 overflow-hidden sm:h-14 sm:w-14">
                    <img
                      :src="heroAvatars[draftRightFaction]"
                      :alt="rightMeta.heroName"
                      class="h-full w-full object-cover"
                      :class="hasCustomAvatar(FACTION_HERO_BLUEPRINT[draftRightFaction]) ? 'hd-avatar-art' : 'pixel-art'"
                    />
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center justify-end gap-1.5">
                      <span class="font-display truncate text-xs font-bold text-[#f5edd8] sm:text-sm">
                        {{ rightMeta.name }}
                      </span>
                      <span class="border border-[#5e9ae0]/65 bg-[#122438] px-1.5 py-0.5 text-[9px] font-bold text-[#bfe0ff]">
                        {{ selectedTab === 'hotseat' ? '蓝方' : '蓝方·AI' }}
                      </span>
                    </div>
                    <div class="mt-0.5 truncate text-[10.5px] text-[#cabba2]">
                      <span class="font-num text-[#f5df9e]">
                        {{ draftRightLineup }} {{ rightMeta[`variant${draftRightLineup}Name`] }}
                      </span>
                      · {{ rightMeta.heroName }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- 红蓝双方阵营与路线选阵区 -->
              <div class="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                <!-- 红方选阵卡 -->
                <div class="washi-recess space-y-2 border-l-2 border-l-[#d44252] p-2.5 sm:p-3">
                  <div class="flex items-center justify-between">
                    <span class="font-display text-[11px] font-bold text-[#f5df9e]">
                      {{ selectedTab === 'hotseat' ? '红方阵营（玩家一）' : '红方出战阵营（我方）' }}
                    </span>
                    <span class="text-[10px] text-[#9e8f7b]">{{ leftMeta.short }} · {{ leftMeta.heroName }}</span>
                  </div>

                  <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                    <button
                      v-for="f in ALL_FACTIONS"
                      :key="`home-left-${f}`"
                      type="button"
                      class="lacquer-plaque-btn flex items-center gap-1.5 px-2 py-1 text-left"
                      :class="draftLeftFaction === f ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#b5a793]'"
                      @click="draftLeftFaction = f"
                    >
                      <img
                        :src="heroAvatars[f]"
                        :alt="PLAYABLE_FACTION_META[f].heroName"
                        class="h-6 w-6 shrink-0 border border-[#99763a]/60 object-cover"
                        :class="hasCustomAvatar(FACTION_HERO_BLUEPRINT[f]) ? 'hd-avatar-art' : 'pixel-art'"
                      />
                      <span class="font-display min-w-0 truncate text-[10.5px]">
                        {{ PLAYABLE_FACTION_META[f].short }}·{{ PLAYABLE_FACTION_META[f].heroName }}
                      </span>
                    </button>
                  </div>

                  <div class="grid grid-cols-3 gap-1">
                    <button
                      v-for="v in ALL_VARIANTS"
                      :key="`home-left-v-${v}`"
                      type="button"
                      class="lacquer-plaque-btn font-display truncate px-1 py-1 text-[10px]"
                      :class="draftLeftLineup === v ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                      :title="leftMeta[`variant${v}Summary`]"
                      @click="draftLeftLineup = v"
                    >
                      {{ v }}·{{ leftMeta[`variant${v}Name`] }}
                    </button>
                  </div>
                  <p class="line-clamp-2 text-[9.5px] leading-relaxed text-[#9e8f7b]">
                    {{ leftMeta[`variant${draftLeftLineup}Summary`] }}
                  </p>
                </div>

                <!-- 蓝方选阵卡 -->
                <div class="washi-recess space-y-2 border-l-2 border-l-[#5e9ae0] p-2.5 sm:p-3">
                  <div class="flex items-center justify-between">
                    <span class="font-display text-[11px] font-bold text-[#bfe0ff]">
                      {{ selectedTab === 'hotseat' ? '蓝方阵营（玩家二）' : '蓝方敌阵（AI 指挥）' }}
                    </span>
                    <span class="text-[10px] text-[#9e8f7b]">{{ rightMeta.short }} · {{ rightMeta.heroName }}</span>
                  </div>

                  <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                    <button
                      v-for="f in ALL_FACTIONS"
                      :key="`home-right-${f}`"
                      type="button"
                      class="lacquer-plaque-btn flex items-center gap-1.5 px-2 py-1 text-left"
                      :class="draftRightFaction === f ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#b5a793]'"
                      @click="draftRightFaction = f"
                    >
                      <img
                        :src="heroAvatars[f]"
                        :alt="PLAYABLE_FACTION_META[f].heroName"
                        class="h-6 w-6 shrink-0 border border-[#99763a]/60 object-cover"
                        :class="hasCustomAvatar(FACTION_HERO_BLUEPRINT[f]) ? 'hd-avatar-art' : 'pixel-art'"
                      />
                      <span class="font-display min-w-0 truncate text-[10.5px]">
                        {{ PLAYABLE_FACTION_META[f].short }}·{{ PLAYABLE_FACTION_META[f].heroName }}
                      </span>
                    </button>
                  </div>

                  <div class="grid grid-cols-3 gap-1">
                    <button
                      v-for="v in ALL_VARIANTS"
                      :key="`home-right-v-${v}`"
                      type="button"
                      class="lacquer-plaque-btn font-display truncate px-1 py-1 text-[10px]"
                      :class="draftRightLineup === v ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                      :title="rightMeta[`variant${v}Summary`]"
                      @click="draftRightLineup = v"
                    >
                      {{ v }}·{{ rightMeta[`variant${v}Name`] }}
                    </button>
                  </div>
                  <p class="line-clamp-2 text-[9.5px] leading-relaxed text-[#9e8f7b]">
                    {{ rightMeta[`variant${draftRightLineup}Summary`] }}
                  </p>
                </div>
              </div>

              <!-- 规则、AI 难度与开局布阵选项 -->
              <div
                class="washi-recess grid gap-2.5 p-2.5 sm:p-3"
                :class="selectedTab === 'vs_ai' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'"
              >
                <div v-if="selectedTab === 'vs_ai'">
                  <div class="font-display mb-1 text-[10px] text-[#cabba2]">敌方 AI 强度</div>
                  <div class="grid grid-cols-3 gap-1">
                    <button
                      v-for="lvl in (['casual', 'standard', 'master'] as AiDifficulty[])"
                      :key="lvl"
                      type="button"
                      class="lacquer-plaque-btn font-display py-1 text-[10px]"
                      :class="draftAiDifficulty === lvl ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                      :title="AI_DIFFICULTY_META[lvl].description"
                      @click="draftAiDifficulty = lvl"
                    >
                      {{ AI_DIFFICULTY_META[lvl].name }}
                    </button>
                  </div>
                </div>

                <div>
                  <div class="font-display mb-1 text-[10px] text-[#cabba2]">HoMM4 规则集</div>
                  <div class="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      class="lacquer-plaque-btn font-display py-1 text-[10px]"
                      :class="draftBalance === 'equilibris_tuned' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                      @click="draftBalance = 'equilibris_tuned'"
                    >
                      Equilibris 调优
                    </button>
                    <button
                      type="button"
                      class="lacquer-plaque-btn font-display py-1 text-[10px]"
                      :class="draftBalance === 'classic_h4' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                      @click="draftBalance = 'classic_h4'"
                    >
                      原版经典 H4
                    </button>
                  </div>
                </div>

                <div>
                  <div class="font-display mb-1 text-[10px] text-[#cabba2]">开局站位</div>
                  <div class="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      class="lacquer-plaque-btn font-display py-1 text-[10px]"
                      :class="!draftManualDeployment ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                      @click="draftManualDeployment = false"
                    >
                      直接开战
                    </button>
                    <button
                      type="button"
                      class="lacquer-plaque-btn font-display py-1 text-[10px]"
                      :class="draftManualDeployment ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                      @click="draftManualDeployment = true"
                    >
                      手动布阵
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 底部主行动按钮 -->
            <div class="pt-1">
              <button
                type="button"
                class="jade-seal-btn font-display w-full py-2.5 text-sm font-bold tracking-widest text-[#eafff4] sm:py-3"
                @click="handleStartLocalBattle"
              >
                {{
                  selectedTab === 'hotseat'
                    ? draftManualDeployment
                      ? '⚔️ 进入双人轮流布阵 · 热座对弈'
                      : '⚔️ 开始双人热座对弈'
                    : draftManualDeployment
                      ? '⚔️ 进入战前布阵 · 演武对弈'
                      : '⚔️ 即刻开启演武对弈'
                }}
              </button>
            </div>
          </div>
        </template>

        <!-- ===== 模式 C：官方联机大厅（完整内嵌 OnlineLobbyPanel） ===== -->
        <template v-else-if="selectedTab === 'online'">
          <div class="mx-auto flex w-full max-w-[540px] flex-1 flex-col space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="font-display text-sm font-bold text-[#f5df9e]">官方联机大厅</h2>
                <p class="mt-0.5 text-[10px] text-[#a99b87]">
                  浏览全服公开房、一键快速匹配或凭 6 位房号开黑，双方准备就绪后自动进入暗摆位布阵与实战
                </p>
              </div>
            </div>
            <OnlineLobbyPanel />
          </div>
        </template>

        <!-- ===== 模式 D：独立新手教程模式（博丽神社演武课目） ===== -->
        <template v-else>
          <div class="flex flex-1 flex-col justify-between gap-3">
            <div class="space-y-3">
              <!-- 博丽灵梦演武课引言横幅 -->
              <div class="urushi-plaque flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div class="flex min-w-0 items-center gap-3">
                  <div class="sacred-mirror-frame h-12 w-12 shrink-0 overflow-hidden sm:h-14 sm:w-14">
                    <img
                      :src="heroAvatars.life"
                      alt="博丽灵梦"
                      class="h-full w-full object-cover"
                      :class="hasCustomAvatar('hero_reimu') ? 'hd-avatar-art' : 'pixel-art'"
                    />
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="th-hanko px-1.5 py-0.5 text-[9.5px]">演武课</span>
                      <h2 class="font-display truncate text-sm font-bold text-[#f5df9e]">
                        博丽神社实战教学
                      </h2>
                    </div>
                    <p class="mt-1 text-[10.5px] leading-relaxed text-[#cabba2]">
                      独立于对战模式的精简实操课程，系统讲解单位等级、远程遮挡与衰减、灵脉高台加成、法术等级与施法蓝条，不会影响你的实战阵容配置。
                    </p>
                  </div>
                </div>
                <div class="hidden shrink-0 flex-col items-end sm:flex">
                  <span class="text-[9.5px] text-[#a99b87]">修习进度</span>
                  <span class="font-num mt-0.5 text-base font-black text-[#f5df9e]">
                    {{ completedTutorialCount }} / {{ TUTORIAL_LESSONS.length }}
                  </span>
                </div>
              </div>

              <!-- 三堂循序渐进实战课卡片 -->
              <div class="space-y-2.5">
                <div
                  v-for="lesson in TUTORIAL_LESSONS"
                  :key="lesson.id"
                  class="washi-recess border-l-2 p-3 transition hover:border-[#cfa75b]"
                  :class="
                    completedTutorialSet.has(lesson.id)
                      ? 'border-l-[#54d4a8]'
                      : recommendedTutorialLesson.id === lesson.id
                        ? 'border-l-[#f0c869]'
                        : 'border-l-[#99763a]'
                  "
                >
                  <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div class="min-w-0 flex-1 space-y-1">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="th-hanko px-1.5 py-0.5 text-[9px]">{{ lesson.orderLabel }}</span>
                        <span class="font-display text-xs font-bold text-[#f5edd8] sm:text-[13px]">
                          {{ lesson.title }}
                        </span>
                        <span class="font-num text-[9.5px] text-[#9e8f7b]">
                          · {{ lesson.estimatedTime }}
                        </span>
                        <span
                          v-if="completedTutorialSet.has(lesson.id)"
                          class="border border-[#54d4a8]/60 bg-[#103428] px-1.5 py-px text-[9px] font-bold text-[#9ef5d4]"
                        >
                          已通关 ✓
                        </span>
                        <span
                          v-else-if="recommendedTutorialLesson.id === lesson.id"
                          class="border border-[#f0c869]/60 bg-[#2d2112] px-1.5 py-px text-[9px] font-bold text-[#ffe29e]"
                        >
                          推荐修习
                        </span>
                      </div>
                      <p class="text-[10.5px] leading-relaxed text-[#cabba2]">
                        {{ lesson.subtitle }}
                      </p>
                      <div class="flex flex-wrap gap-1 pt-0.5">
                        <span
                          v-for="tag in lesson.tags"
                          :key="tag"
                          class="border border-[#99763a]/35 bg-[#18121b] px-1.5 py-0.5 text-[9.5px] text-[#d9c8a8]"
                        >
                          {{ tag }}
                        </span>
                      </div>
                      <ul class="mt-1.5 space-y-0.5 border-t border-[#99763a]/20 pt-1.5 text-[9.5px] leading-relaxed text-[#b7a78f]">
                        <li v-for="note in lesson.keyNotes" :key="note.label">
                          <span class="font-display font-bold text-[#f5df9e]">{{ note.label }}：</span>{{ note.detail }}
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      class="font-display shrink-0 px-3.5 py-1.5 text-[11px] font-bold"
                      :class="
                        completedTutorialSet.has(lesson.id)
                          ? 'brass-action-btn text-[#f5df9e]'
                          : 'jade-seal-btn text-[#eafff4]'
                      "
                      @click="handleStartTutorial(lesson.id)"
                    >
                      {{ completedTutorialSet.has(lesson.id) ? '重修本课' : '开始修习' }}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 底部一键开课按钮 -->
            <div class="pt-1">
              <button
                type="button"
                class="jade-seal-btn font-display w-full py-2.5 text-sm font-bold tracking-widest text-[#eafff4] sm:py-3"
                @click="handleStartTutorial(recommendedTutorialLesson.id)"
              >
                📖
                {{
                  completedTutorialCount === TUTORIAL_LESSONS.length
                    ? '全部通关 · 重温第壹课实战演武'
                    : `立即进入 ${recommendedTutorialLesson.orderLabel} · ${recommendedTutorialLesson.title}`
                }}
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-backdrop {
  background-color: rgba(8, 6, 10, 0.74);
  backdrop-filter: blur(3px);
}
</style>
