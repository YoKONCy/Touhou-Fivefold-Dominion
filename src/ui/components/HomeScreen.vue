<script setup lang="ts">
/** 首页四种对局模式共用战前卷轴，选阵在确认开战前仅写入本地草稿。 */
import { computed, ref, watch } from 'vue';
import { AI_DIFFICULTY_META, type AiDifficulty } from '@ai/tacticalAi';
import {
  type LineupVariant,
  type PlayableFactionId,
} from '@data/battlePresets';
import type { BalancePreset } from '@net/protocol';
import { TUTORIAL_LESSONS } from '@data/tutorialLessons';
import TutorialBook from './TutorialBook.vue';
import ArmyPicker from './ArmyPicker.vue';
import DuelSeat from './DuelSeat.vue';
import BalanceChoice from './BalanceChoice.vue';
import CommandHorizon from './CommandHorizon.vue';
import CommandSeal from './CommandSeal.vue';
import HudTool from './HudTool.vue';
import { useBattleStore } from '@ui/battleStore';
import OnlineLobbyPanel from '@ui/components/OnlineLobbyPanel.vue';
import OrnamentalFrame from '@ui/components/OrnamentalFrame.vue';

type HomeModeTab = 'vs_ai' | 'hotseat' | 'online' | 'tutorial';

const ALL_FACTIONS: PlayableFactionId[] = ['life', 'order', 'chaos', 'death', 'might', 'nature'];
const ALL_VARIANTS: LineupVariant[] = ['A', 'B', 'C'];

const store = useBattleStore();
const modes = [
  { id: 'vs_ai', label: '演武对弈', glyph: 'melee' },
  { id: 'hotseat', label: '双人热座', glyph: 'guard' },
  { id: 'online', label: '联机大厅', glyph: 'online' },
  { id: 'tutorial', label: '新手教程', glyph: 'spell' },
] as const;
const playing = computed(() => store.audioSettings.bgmEnabled && !store.audioSettings.muted);

const selectedTab = ref<HomeModeTab>(store.onlineView.room ? 'online' : store.mode === 'hotseat' ? 'hotseat' : 'vs_ai');
const draftLeftFaction = ref<PlayableFactionId>(store.leftFaction);
const draftRightFaction = ref<PlayableFactionId>(store.rightFaction);
const draftLeftLineup = ref<LineupVariant>(store.lineupVariants.left);
const draftRightLineup = ref<LineupVariant>(store.lineupVariants.right);
const draftBalance = ref<BalancePreset>(store.balancePreset);
const draftAiDifficulty = ref<AiDifficulty>(store.aiDifficulty);
const draftManualDeployment = ref<boolean>(store.manualLocalDeployment);

// 切换至「官方联机大厅」标签时，自动静默接入默认官方节点并订阅大厅快照
watch(selectedTab, (tab) => {
  if (tab === 'online' && !store.onlineView.room && store.onlineView.transportState !== 'connecting') {
    void store.connectOnlineLobby(undefined, true);
  }
});

const onlineHint = computed(() => {
  const { room, savedResume, lobby, transportState } = store.onlineView;
  if (room) return '房号 ' + room.roomCode;
  if (savedResume) return '可重连';
  if (transportState === 'connected' && lobby) return lobby.onlineCount + ' 人在线';
  return '';
});

const completedTutorialCount = computed(() => store.tutorialCompletedLessons.length);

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

function openValley(): void {
  window.location.assign(import.meta.env.BASE_URL + 'valley.html?strategy');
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
  <section class="battle-play preparation fixed inset-0 z-40 grid place-items-center overflow-hidden" aria-label="东方五律战记">
    <div class="urushi-frame camp-scroll relative flex h-full max-h-[708px] min-h-0 w-full max-w-[1010px] min-w-0 flex-col overflow-hidden">
      <OrnamentalFrame variant="corners" compact />
      <header class="camp-mast relative isolate flex h-[66px] flex-none items-center overflow-hidden" :class="{ moon: !store.springScene }">
        <CommandHorizon class="-z-10" />
        <span class="th-hanko">五律</span>
        <h1 class="font-display">东方五律战记</h1>
        <div class="camp-audio">
          <div class="track-info font-num">
            <b class="truncate">{{ store.bgmState.currentTrack.title }}</b>
            <small class="truncate">{{ store.bgmState.currentIndex + 1 }}/{{ store.bgmState.tracks.length }} · {{ store.bgmState.currentTrack.artist }}</small>
          </div>
          <button title="上一曲" aria-label="上一曲" @click="store.prevBgmTrack()"><HudTool name="next" class="rotate-180" /></button>
          <button :title="playing ? '暂停音乐' : '播放音乐'" :aria-label="playing ? '暂停音乐' : '播放音乐'" @click="store.toggleBgmPlayback()">
            <HudTool :name="playing ? 'pause' : 'play'" />
          </button>
          <button title="下一曲" aria-label="下一曲" @click="store.nextBgmTrack()"><HudTool name="next" /></button>
          <button :title="store.audioSettings.muted ? '恢复声音' : '静音'" :aria-label="store.audioSettings.muted ? '恢复声音' : '静音'" @click="store.toggleAudioMute()">
            <HudTool :name="store.audioSettings.muted ? 'mute' : 'sound'" />
          </button>
        </div>
      </header>

      <nav class="camp-modes font-display grid flex-none grid-cols-5" aria-label="游戏模式">
        <button v-for="mode in modes" :key="mode.id" :aria-pressed="selectedTab === mode.id" @click="selectedTab = mode.id">
          <CommandSeal :glyph="mode.glyph" />
          {{ mode.label }}
          <small v-if="mode.id === 'online' && onlineHint">{{ onlineHint }}</small>
          <small v-else-if="mode.id === 'tutorial'">{{ completedTutorialCount }}/{{ TUTORIAL_LESSONS.length }}</small>
        </button>
        <button type="button" @click="openValley" title="冬前的桥 · 战略地图">
          <CommandSeal glyph="aim" />河谷出征
        </button>
      </nav>

      <template v-if="selectedTab === 'vs_ai' || selectedTab === 'hotseat'">
        <div class="camp-body touch-scroll">
          <div class="duel-pair">
            <DuelSeat side="left" :label="selectedTab === 'hotseat' ? '玩家一' : '我方'" :faction="draftLeftFaction" :lineup="draftLeftLineup" />
            <DuelSeat side="right" :label="selectedTab === 'hotseat' ? '玩家二' : '电脑 · ' + AI_DIFFICULTY_META[draftAiDifficulty].name"
              :faction="draftRightFaction" :lineup="draftRightLineup" />
          </div>
          <div class="camp-armies">
            <ArmyPicker side="left" v-model:faction="draftLeftFaction" v-model:lineup="draftLeftLineup" />
            <ArmyPicker side="right" v-model:faction="draftRightFaction" v-model:lineup="draftRightLineup" />
          </div>
          <div class="camp-rules">
            <div v-if="selectedTab === 'vs_ai'">
              <h3>敌方强度</h3>
              <div class="camp-choice" role="group" aria-label="敌方强度">
                <button v-for="lvl in (['casual', 'standard', 'master'] as AiDifficulty[])" :key="lvl"
                  :title="AI_DIFFICULTY_META[lvl].description" :aria-pressed="draftAiDifficulty === lvl" @click="draftAiDifficulty = lvl">
                  {{ AI_DIFFICULTY_META[lvl].name }}
                </button>
              </div>
            </div>
            <div>
              <h3>对局规则</h3>
              <BalanceChoice v-model="draftBalance" />
            </div>
            <div>
              <h3>开局站位</h3>
              <div class="camp-choice" role="group" aria-label="开局站位">
                <button :aria-pressed="!draftManualDeployment" @click="draftManualDeployment = false">默认阵型</button>
                <button :aria-pressed="draftManualDeployment" @click="draftManualDeployment = true">手动布阵</button>
              </div>
            </div>
          </div>
        </div>
        <footer class="camp-foot">
          <button class="camp-tool" title="互换双方的阵营和路线" @click="swapSides"><HudTool name="swap" />互换</button>
          <button class="camp-tool" title="随机选择双方阵营与路线" @click="randomizeMatchup"><HudTool name="dice" />随机</button>
          <button class="camp-primary" @click="handleStartLocalBattle">
            {{ draftManualDeployment ? '进入布阵' : '开始对弈' }}
          </button>
        </footer>
      </template>

      <div v-else-if="selectedTab === 'online'" class="camp-body touch-scroll">
        <OnlineLobbyPanel />
      </div>

      <TutorialBook v-else />
    </div>
  </section>
</template>
