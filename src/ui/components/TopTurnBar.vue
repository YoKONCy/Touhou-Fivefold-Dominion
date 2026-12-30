<script setup lang="ts">
/** 行动顺序与布阵指令。悬停只读取可见队列，不改变战场选中状态。 */
import { computed, ref, watch } from 'vue';
import HudTool from './HudTool.vue';
import UnitReadout from './UnitReadout.vue';
import { FACTION_HERO_BLUEPRINT } from '@ui/factionPortraits';
import { resolveUnitSummonKind } from '@core/types';
import { CREATURE_SPELL_NAMES, formatBattleSpellTitle, ONI_THROW_TITLE } from '@core/spells/titles';
import { PLAYABLE_FACTION_META } from '@data/battlePresets';
import {
  getVoxelAvatarDataUrl,
  hasCustomAvatar,
  resolveUnitDisplayBlueprintId,
} from '@renderer/voxelSprites';
import { useBattleStore } from '@ui/battleStore';
import { useViewportInput } from '@ui/composables/useViewportInput';
import { SUMMON_KIND_HP_THEME } from '@ui/semanticFormat';

defineProps<{ canFocus: boolean; unitFocused: boolean }>();
const emit = defineEmits<{ 'toggle-focus': []; 'toggle-scenery': [] }>();
const store = useBattleStore();
const { isCompactLandscape, isTinyHeight, isTouchMode, sidebarWidthPx } = useViewportInput();

const deployPeerSummary = computed(() => {
  const draft = store.onlineDeploymentDraft;
  const localSide = store.onlineLocalSide;
  if (!draft || !localSide) return null;
  const peerSide = localSide === 'left' ? 'right' : 'left';
  const peer = draft[peerSide];
  const meta = PLAYABLE_FACTION_META[peer.faction];
  const variantName = meta[`variant${peer.lineup}Name`];
  return {
    side: peerSide,
    faction: peer.faction,
    nickname: peer.nickname,
    factionName: meta.name,
    heroName: meta.heroName,
    lineup: peer.lineup,
    variantName,
    locked: store.isPeerDeploymentLocked,
  };
});

const selectedDeployUnitName = computed(() => {
  void store.stateVersion;
  if (!store.selectedDeployUnitId) return null;
  return store.battleState.units[store.selectedDeployUnitId]?.name ?? null;
});

function getSummonTheme(unit: Parameters<typeof resolveUnitSummonKind>[0]) {
  const kind = resolveUnitSummonKind(unit);
  return kind ? SUMMON_KIND_HP_THEME[kind] : null;
}
const strip = ref<HTMLElement | null>(null);
const focus = ref<{ id: string; x: number; y: number } | null>(null);
const focusedItem = computed(() => store.turnStripUnits.find(item => item.unit.id === focus.value?.id));

function reveal(event: Event, id: string) {
  if (isTouchMode.value) return;
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  focus.value = { id, x: (rect.left + rect.right) / 2, y: rect.bottom + 12 };
}

watch([() => store.activeUnit?.id, () => store.battleState.round, () => store.detailModal, () => store.activeDrawer], () => {
  focus.value = null;
  if (strip.value) strip.value.scrollLeft = 0;
});
</script>

<template>
  <header
    class="pointer-events-none absolute left-0 right-0 z-20 flex flex-col items-center select-none"
    :class="isCompactLandscape ? 'top-1 gap-1 px-2' : 'top-2 gap-1.5 px-4'"
  >
    <div
      class="pointer-events-auto"
      :class="store.isDeploying ? 'deploy-rail' : 'turn-rail'"
      :data-side="store.deploymentSide ?? undefined"
    >
      <button
        type="button"
        class="unit-focus"
        aria-label="聚焦当前棋子"
        aria-keyshortcuts="F"
        :title="unitFocused ? '取消聚焦（Esc）' : '聚焦当前棋子 · 点击切换，或按住 F 临时聚焦'"
        :aria-pressed="unitFocused"
        :disabled="!canFocus"
        @click="emit('toggle-focus')"
      >
        <HudTool name="focus" />
        <kbd v-if="!isTouchMode" aria-hidden="true">F</kbd>
      </button>
      <template v-if="store.isDeploying">
        <div class="deploy-side">
          <span class="side-pennant">{{ store.deploymentSide === 'right' ? '蓝' : '红' }}</span>
          <div>
            <b class="font-display">{{ store.isLocalDeploymentLocked ? '阵型已锁定' : selectedDeployUnitName ?? store.rehearsal?.title ?? '战术布阵' }}</b>
            <small v-if="!isCompactLandscape">
              {{ store.isLocalDeploymentLocked ? '等待对手锁阵' : selectedDeployUnitName ? '选空格落位或与友军互换' : isTouchMode ? '轻触调位 · 长按查档案' : '点选调位 · 右键查档案' }}
            </small>
          </div>
        </div>
        <div v-if="deployPeerSummary" class="deploy-peer" :data-side="deployPeerSummary.side"
          :title="deployPeerSummary.nickname + ' · ' + deployPeerSummary.factionName + ' · ' + deployPeerSummary.heroName">
          <img :src="getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT[deployPeerSummary.faction], 64)" :alt="deployPeerSummary.heroName" />
          <div>
            <b>{{ deployPeerSummary.lineup }} {{ deployPeerSummary.variantName }}</b>
            <small :class="{ locked: deployPeerSummary.locked }">{{ deployPeerSummary.locked ? '对手已锁阵' : '对手布阵中' }}</small>
          </div>
        </div>
        <div class="deploy-actions">
          <button v-if="store.rehearsal" title="退出本次演练，另选地点与时段" @click="store.returnToHome(true)">换景</button>
          <button v-if="store.rehearsal" title="隐藏界面与标记 (H) · 点击画面返回布阵" aria-keyshortcuts="H"
            @click="emit('toggle-scenery')">观景</button>
          <button v-else-if="!store.isTutorialMode" title="更换阵营与兵营路线"
            @click="store.toggleDrawer(store.isOnlineDeploying ? 'online' : 'settings')">换阵</button>
          <button v-if="!store.rehearsal" :disabled="store.isLocalDeploymentLocked" title="查看英雄档案" @click="store.openDeploymentHeroDetail()">英雄</button>
          <button :disabled="store.isLocalDeploymentLocked" title="恢复默认阵型" @click="store.resetDeployment()">复位</button>
          <button v-if="!store.isLocalDeploymentLocked" class="camp-primary" @click="store.confirmDeployment()">
            {{ store.isOnlineDeploying ? '锁定布阵' : store.mode === 'hotseat' && store.deploymentSide === 'left' ? '交给蓝方' : '开始战斗' }}
          </button>
          <button v-else class="camp-primary" @click="store.unlockOnlineDeployment()">取消锁定</button>
        </div>
      </template>

      <!-- 先手队列以活动单位为首，允许横向翻到最后一支部队。 -->
      <template v-else>
        <div ref="strip" class="turn-list touch-scroll-x" @scroll="focus = null">
          <button
            v-for="item in store.turnStripUnits"
            :key="item.unit.id"
            class="turn-piece"
            :class="{ current: item.isCurrent, waiting: item.isWaiting, marked: store.hoveredUnit?.id === item.unit.id }"
            :data-side="item.unit.side"
            :aria-current="item.isCurrent ? 'step' : undefined"
            :aria-label="item.unit.name + (item.isCurrent ? '，当前行动' : item.isWaiting ? '，等待中' : '') + '，查看详情'"
            @mouseenter="reveal($event, item.unit.id)"
            @focus="reveal($event, item.unit.id)"
            @mouseleave="focus = null"
            @blur="focus = null"
            @click="store.openUnitDetail(item.unit.id, { x: $event.clientX, y: $event.clientY })"
            @contextmenu.prevent.stop="store.openUnitDetail(item.unit.id, { x: $event.clientX, y: $event.clientY })"
          >
            <span class="face">
              <img
                :src="getVoxelAvatarDataUrl(resolveUnitDisplayBlueprintId(item.unit), item.isCurrent ? 48 : 36)"
                alt=""
                :class="[hasCustomAvatar(resolveUnitDisplayBlueprintId(item.unit)) ? 'hd-avatar-art' : 'pixel-art', { illusion: item.unit.isIllusion }]"
              />
              <i v-if="getSummonTheme(item.unit)" class="spirit" :style="{ background: getSummonTheme(item.unit)!.hpGradient }" />
              <span v-if="item.isWaiting" class="stamp wait">待</span>
              <span v-if="item.unit.roundMoraleState === 'good'" class="stamp high">昂</span>
              <span v-else-if="item.unit.roundMoraleState === 'bad'" class="stamp low">沮</span>
            </span>
          </button>
        </div>
        <Teleport to="body">
          <div
            v-if="focusedItem && focus && !store.detailModal && store.activeDrawer === 'none'"
            class="battle-float turn-hint"
            :style="{ left: 'clamp(8px, ' + (focus.x - 93) + 'px, calc(100vw - ' + (sidebarWidthPx + 194) + 'px))', top: focus.y + 'px' }"
            role="tooltip"
          >
            <UnitReadout :unit="focusedItem.unit" />
            <div v-if="focusedItem.unit.roundMoraleState === 'good'" class="mt-1 text-[#ffdc96]">高士气 · 先手，伤害 +25%</div>
            <div v-else-if="focusedItem.unit.roundMoraleState === 'bad'" class="mt-1 text-[#e1c9ff]">低士气 · 后手，伤害 −20%</div>
            <div v-if="focusedItem.isWaiting" class="mt-1 text-[#accfff]">等待中</div>
          </div>
        </Teleport>
      </template>
    </div>

    <!-- 联机房间实时状态条（点击可一键展开联机对弈间） -->
    <button
      v-if="store.onlineView.room"
      type="button"
      class="urushi-slip pointer-events-auto flex max-w-full items-center gap-2 whitespace-nowrap px-3 py-0.5 text-[10.5px] transition hover:border-[#f5df9e]"
      :class="
        store.onlineView.desync || store.onlineView.transportState !== 'connected'
          ? 'border-[#e04b5a]'
          : store.isHumanTurn
            ? 'border-[#54d4a8]'
            : 'border-[#99763a]/70'
      "
      @click="store.toggleDrawer('online')"
    >
      <span
        class="shrink-0 whitespace-nowrap px-1.5 py-0.5 text-[8.5px]"
        :class="
          store.onlineView.localSide === 'right'
            ? 'font-display inline-flex items-center justify-center border border-[#6ca6e8]/80 bg-[#143052] font-black text-[#d8ecff]'
            : 'th-hanko'
        "
      >
        {{ store.onlineView.localSide === 'right' ? '蓝方' : '红方' }}
      </span>
      <span class="font-num font-bold text-[#f5df9e]">
        房 {{ store.onlineView.room.roomCode }}
      </span>
      <span
        class="font-display font-semibold"
        :class="
          store.onlineView.desync
            ? 'text-[#ff8a9c]'
            : store.onlineView.transportState !== 'connected'
              ? 'text-[#ffe19c]'
              : store.onlineView.room.status === 'lobby'
                ? 'text-[#a6d4ff]'
                : store.onlineView.room.status === 'deploying'
                  ? store.isLocalDeploymentLocked
                    ? 'text-[#9ef5d4]'
                    : 'text-[#ffe49e]'
                  : store.isOnlinePendingAck
                    ? 'text-[#ffe19c]'
                    : store.isHumanTurn
                      ? 'text-[#9ef5d4]'
                      : 'text-[#cabba2]'
        "
      >
        {{
          store.onlineView.desync
            ? '状态偏差 · 点此重同步'
            : store.onlineView.transportState === 'reconnecting'
              ? '正在自动重连…'
              : store.onlineView.transportState !== 'connected'
                ? '网络中断 · 点此重连'
                : store.onlineView.room.status === 'lobby'
                  ? '房间整备中'
                  : store.onlineView.room.status === 'deploying'
                    ? store.isLocalDeploymentLocked
                      ? '已锁阵型 · 等对手'
                      : '战术布阵中'
                    : store.isOnlinePendingAck
                      ? '指令同步中…'
                      : store.isHumanTurn
                        ? '轮到我方行动'
                        : '对手思考中…'
        }}
      </span>
      <span
        v-if="store.onlineView.latencyMs !== null && store.onlineView.transportState === 'connected'"
        class="font-num border-l border-[#cfa75b]/30 pl-1.5 text-[9.5px] text-[#9eb8a8]"
      >
        {{ store.onlineView.latencyMs }}ms
      </span>
    </button>

    <!-- 激活中的符卡结界符札横幅 -->
    <div
      v-if="store.battleState.activeFieldAura"
      class="urushi-slip pointer-events-auto flex max-w-full items-center whitespace-nowrap"
      :class="isTinyHeight ? 'gap-1.5 px-2.5 py-0.5 text-[10px]' : 'gap-2.5 px-3.5 py-1 text-[11px]'"
      :style="{ borderColor: store.battleState.activeFieldAura.themeColor }"
    >
      <span class="th-hanko px-1.5 py-0.5 text-[9px]">结界</span>
      <span
        class="font-display truncate font-bold tracking-wider"
        :style="{ color: store.battleState.activeFieldAura.accentColor }"
      >
        {{ formatBattleSpellTitle(store.battleState.activeFieldAura) }}
      </span>
      <span class="font-num shrink-0 text-[10px] text-[#cabba2]">
        余 {{ store.battleState.activeFieldAura.remainingRounds }} 巡
      </span>
      <span
        v-if="!store.battleState.activeFieldAura.captured"
        class="shrink-0 border-l border-[#cfa75b]/30 pl-1.5 text-[9.5px] text-[#f5df9e]"
      >
        {{ isCompactLandscape ? '击倒可收' : '击倒施法者可收取符卡' }}
      </span>
    </div>

    <!-- 风车的转向需要单独选择。其余瞄准态优先沿用侧栏与触控指令。 -->
    <div
      v-if="store.windmillCenter || (!sidebarWidthPx && !isTouchMode && (store.selectedSpellId || store.declaringSpellCard))"
      class="urushi-slip pointer-events-auto flex items-center gap-2.5 border-[#cfa75b] px-3.5 py-1 text-xs"
    >
      <span class="th-hanko px-1.5 py-0.5 text-[9.5px]">
        {{ store.declaringSpellCard ? '符卡' : '术式' }}
      </span>
      <span class="font-display text-[#f3ead8]">
        {{ store.windmillCenter ? '地狱风车 · 选择转向' : store.declaringSpellCard ? '请于棋盘择定符卡展开方位' : '请于棋盘择定术式施放目标' }}
      </span>
      <template v-if="store.windmillCenter">
        <button class="brass-action-btn px-2 py-1" @click="store.castWindmill('clockwise')">顺时针 ↻</button>
        <button class="brass-action-btn px-2 py-1" @click="store.castWindmill('counterclockwise')">逆时针 ↺</button>
      </template>
      <button
        class="brass-action-btn px-2 py-0.5 text-[10px] text-[#f0b4bc]"
        @click="store.clearTargeting()"
      >
        {{ isTouchMode ? '取消' : '取消（右击）' }}
      </button>
    </div>
    <div v-if="store.battleState.pendingOniThrow && store.isHumanTurn" class="urushi-slip pointer-events-auto flex items-center gap-3 px-3 py-1 text-xs">
      {{ formatBattleSpellTitle(ONI_THROW_TITLE) }} · 点击高亮落点
      <button class="brass-action-btn px-2 py-1" @click="store.skipThrow()">放弃投掷</button>
    </div>
    <div v-else-if="store.battleState.controlledPuppetId" class="urushi-slip px-3 py-1 text-xs">{{ CREATURE_SPELL_NAMES.puppet_control.name }} · 人形额外行动</div>
    <div v-else-if="store.battleState.pendingPostSpellActionUnitId" class="urushi-slip px-3 py-1 text-xs">大师可继续移动或攻击一次</div>
  </header>
</template>

<style scoped>
.turn-rail {
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: min(100%, 572px);
  padding-inline: 7px;
  background: linear-gradient(transparent 43%, #412834 43% 46%, #dbaf70 46% 49%, #422834 49% 54%, transparent 54%);
}
.turn-rail::before, .turn-rail::after {
  content: "";
  position: absolute;
  top: calc(50% - 3px);
  left: -1px;
  width: 5px;
  height: 5px;
  transform: rotate(45deg);
  background: #ffe1a0;
  box-shadow: 0 0 0 1px #5d3a34;
}
.turn-rail::after { left: auto; right: -1px; }
.unit-focus {
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: #f6ce88;
  background: linear-gradient(#51343a, #291b29);
  border: 1px solid #bc8e5c;
  box-shadow: 0 0 0 1px #2b1924, inset 0 1px #ffe5a326, 0 2px 2px #170f1acd;
}
.unit-focus kbd {
  position: absolute;
  right: -2px;
  bottom: -2px;
  padding-inline: 2px;
  color: #ffe5af;
  background: #321c24;
  font: bold 10px/12px Consolas, monospace;
}
.unit-focus:disabled { opacity: .48; }
.unit-focus:enabled:is(:hover, :focus-visible) { color: #fff5cb; border-color: #fff5cb; }
.unit-focus[aria-pressed="true"] {
  color: #fff4b7;
  border-color: #ffe294;
  background: linear-gradient(#ac4139, #621d2e);
  box-shadow: 0 0 0 1px #482425, 0 0 8px #ffc56199;
}
.turn-list { display: flex; align-items: center; gap: 4px; padding: 3px; overflow-x: auto; scrollbar-width: none; }
.turn-piece { flex: none; display: flex; align-items: center; cursor: pointer; }
.turn-piece.current { padding-right: 5px; }
.face {
  position: relative;
  width: 26px;
  height: 28px;
  background: #241721;
  border: 1px solid #a27e5d;
  border-bottom: 2px solid var(--banner-color);
  box-shadow: 0 0 0 1px #2b1924, 0 2px 2px #170f1acd;
  transition: border-color .15s, transform .15s;
}
.face img { width: 100%; height: 100%; object-fit: cover; }
.current .face {
  width: 32px;
  height: 34px;
  border-color: #ffebac;
  border-bottom-color: var(--banner-color);
  box-shadow: 0 0 0 1px #583127, 0 0 0 2px #dca05a;
}
.current .face::after {
  content: "";
  position: absolute;
  right: -6px;
  top: 12px;
  width: 6px;
  height: 6px;
  transform: rotate(45deg);
  background: #fff1aa;
  outline: 1px solid #563432;
}
.turn-piece:is(:hover,:focus-visible,.marked) .face { transform: translateY(-2px); box-shadow: 0 0 0 1px #fff2bb; }
.spirit { position: absolute; right: 2px; bottom: 2px; width: 6px; height: 6px; transform: rotate(45deg); outline: 1px solid #171426; }
.illusion { opacity: .75; }
.waiting img { opacity: .6; }
.stamp { position: absolute; left: -1px; top: -1px; font-size: 9px; line-height: 1.45; padding-inline: 2px; }
.wait { left: auto; right: -1px; background: #14253e; color: #b6dbff; }
.high { color: #ffe18d; background: #4e251f; }
.low { color: #dcbaf3; background: #311b42; }
.turn-hint { position: fixed; width: min(186px, 95vw); z-index: 55; pointer-events: none; }
@media (max-height: 540px), (max-width: 1024px) {
  .turn-rail { padding-inline: 5px; }
  .turn-list { gap: 3px; padding-block: 3px; }
  .face { width: 24px; height: 26px; }
  .current .face { width: 28px; height: 30px; }
  .current .face::after { top: 10px; }
}
</style>
