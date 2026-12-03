<script setup lang="ts">
/**
 * 联机对弈间面板（承载于侧翼漆金卷匣）
 * - 未入房态：配置服务端地址、昵称、初始阵营/路线，一键创建房间或凭房号加入，支持恢复断线房间
 * - 房间整备态：展示 6 位房号一键复制、阵营A/阵营B 双席位实况、己方切换阵营与准备就绪
 * - 对局/战后态：实时连通状态、RTT 延迟、指令同步进度、不同步重同步修复、再来一局与离房
 */
import { computed, ref, watch } from 'vue';
import {
  PLAYABLE_FACTION_META,
  type LineupVariant,
  type PlayableFactionId,
} from '@data/battlePresets';
import type { BalancePreset } from '@net/protocol';
import { useBattleStore } from '@ui/battleStore';
import OrnamentalFrame from '@ui/components/OrnamentalFrame.vue';

const store = useBattleStore();

const ALL_FACTIONS: PlayableFactionId[] = ['life', 'order', 'chaos', 'death', 'might', 'nature'];
const ALL_VARIANTS: LineupVariant[] = ['A', 'B', 'C'];

const serverUrlInput = ref(store.onlineView.serverUrl);
const nicknameInput = ref(store.onlineView.nickname);
const roomCodeInput = ref('');
const draftFaction = ref<PlayableFactionId>(store.leftFaction);
const draftLineup = ref<LineupVariant>(store.lineupVariants.left);
const draftBalance = ref<BalancePreset>(store.balancePreset);
const isBusy = ref(false);
const copiedRoom = ref(false);

watch(
  () => store.onlineView.serverUrl,
  (val) => {
    serverUrlInput.value = val;
  },
);
watch(
  () => store.onlineView.nickname,
  (val) => {
    nicknameInput.value = val;
  },
);

const room = computed(() => store.onlineView.room);
const localSide = computed(() => store.onlineView.localSide);
const mySlot = computed(() => (room.value && localSide.value ? room.value.slots[localSide.value] : null));
const isHost = computed(() => Boolean(room.value && store.onlineView.playerId && room.value.hostPlayerId === store.onlineView.playerId));
const isConnected = computed(() => store.onlineView.transportState === 'connected');
const isConnecting = computed(() => store.onlineView.transportState === 'connecting' || store.onlineView.transportState === 'reconnecting');

const transportBadge = computed(() => {
  const st = store.onlineView.transportState;
  if (st === 'connected') {
    const ping = store.onlineView.latencyMs !== null ? `${store.onlineView.latencyMs}ms` : '已连通';
    return { text: `在线 · ${ping}`, cls: 'border-[#54d4a8]/65 bg-[#103428] text-[#9ef5d4]' };
  }
  if (st === 'connecting' || st === 'reconnecting') {
    return { text: st === 'reconnecting' ? '重连中…' : '连接中…', cls: 'border-[#e6b85c]/65 bg-[#362610] text-[#ffe29e]' };
  }
  return { text: '未连接', cls: 'border-[#8f7f6b]/55 bg-[#1a151c] text-[#b5a894]' };
});

function sideLabel(side: 'left' | 'right'): string {
  return side === 'left' ? '阵营A' : '阵营B';
}

async function handleCreateRoom(): Promise<void> {
  if (isBusy.value) return;
  isBusy.value = true;
  try {
    await store.createOnlineRoom({
      serverUrl: serverUrlInput.value,
      nickname: nicknameInput.value,
      faction: draftFaction.value,
      lineup: draftLineup.value,
      balancePreset: draftBalance.value,
    });
  } catch {
    // 错误已通过 store.onlineView.lastError 与 toast 呈现
  } finally {
    isBusy.value = false;
  }
}

async function handleJoinRoom(): Promise<void> {
  if (isBusy.value) return;
  isBusy.value = true;
  try {
    await store.joinOnlineRoom({
      serverUrl: serverUrlInput.value,
      roomCode: roomCodeInput.value,
      nickname: nicknameInput.value,
      faction: draftFaction.value,
      lineup: draftLineup.value,
    });
  } catch {
    // 错误已呈现
  } finally {
    isBusy.value = false;
  }
}

async function handleReconnect(): Promise<void> {
  if (isBusy.value) return;
  isBusy.value = true;
  try {
    await store.reconnectOnlineRoom();
  } catch {
    // 错误已呈现
  } finally {
    isBusy.value = false;
  }
}

async function copyRoomCode(): Promise<void> {
  const code = room.value?.roomCode;
  if (!code) return;
  let ok = false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      // 纯 HTTP 非安全上下文回退至传统选区复制
    }
  }
  if (!ok && typeof document !== 'undefined') {
    const ta = document.createElement('textarea');
    ta.value = code;
    ta.setAttribute('readonly', 'true');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
  }
  if (ok) {
    copiedRoom.value = true;
    globalThis.setTimeout(() => {
      copiedRoom.value = false;
    }, 1800);
  }
}
</script>

<template>
  <div class="space-y-3">
    <!-- 顶部连接状态条 -->
    <div class="washi-recess flex items-center justify-between gap-2 px-2.5 py-1.5">
      <span class="font-display text-[11px] font-bold text-[#e6d6b8]">联机链路</span>
      <span class="font-num border px-1.5 py-0.5 text-[9.5px] font-bold" :class="transportBadge.cls">
        {{ transportBadge.text }}
      </span>
    </div>

    <!-- 错误或断线重连提示 -->
    <div
      v-if="store.onlineView.lastError"
      class="border border-[#e04b5a]/65 bg-[#360e17] px-2.5 py-1.5 text-[10.5px] leading-snug text-[#ffc2cb]"
    >
      ⚠ {{ store.onlineView.lastError }}
    </div>
    <div
      v-else-if="store.onlineView.connectionDetail && !isConnected"
      class="border border-[#cfa75b]/50 bg-[#2a1e12] px-2.5 py-1.5 text-[10px] leading-snug text-[#f5df9e]"
    >
      {{ store.onlineView.connectionDetail }}
    </div>

    <!-- ==================== 态 A：未入房（建房 / 加入房间） ==================== -->
    <template v-if="!room">
      <!-- 若检测到上次断线缓存的会话，提供一键恢复 -->
      <div
        v-if="store.onlineView.savedResume"
        class="washi-recess border-l-2 border-l-[#54d4a8] p-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="font-display text-[11px] font-bold text-[#9ef5d4]">发现可恢复对局</div>
            <div class="font-num mt-0.5 text-[10px] text-[#cabba2]">
              房号 {{ store.onlineView.savedResume.roomCode }} · {{ sideLabel(store.onlineView.savedResume.side) }}
            </div>
          </div>
          <button
            type="button"
            class="jade-seal-btn font-display shrink-0 px-2.5 py-1 text-[10.5px] font-bold text-[#eafff4] disabled:opacity-45"
            :disabled="isBusy || isConnecting"
            @click="handleReconnect"
          >
            恢复重连
          </button>
        </div>
      </div>

      <!-- 服务端地址与昵称 -->
      <div class="space-y-2">
        <label class="block">
          <span class="font-display mb-1 block text-[10.5px] text-[#cabba2]">Go 联机服务端地址 (WebSocket)</span>
          <input
            v-model="serverUrlInput"
            type="text"
            placeholder="ws://127.0.0.1:8787/ws"
            class="w-full border border-[#99763a]/55 bg-[#120d15] px-2.5 py-1.5 font-mono text-[11px] text-[#f3ead8] outline-none focus:border-[#f5df9e]"
            @blur="store.setOnlineServerUrl(serverUrlInput)"
          />
        </label>

        <label class="block">
          <span class="font-display mb-1 block text-[10.5px] text-[#cabba2]">棋手名讳</span>
          <input
            v-model="nicknameInput"
            type="text"
            maxlength="16"
            placeholder="幻想乡棋手"
            class="w-full border border-[#99763a]/55 bg-[#120d15] px-2.5 py-1.5 text-[11px] text-[#f3ead8] outline-none focus:border-[#f5df9e]"
            @blur="store.setOnlineNickname(nicknameInput)"
          />
        </label>
      </div>

      <!-- 初始阵营与编队路线 -->
      <div>
        <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">出战阵营</div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="f in ALL_FACTIONS"
            :key="f"
            type="button"
            class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
            :class="draftFaction === f ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
            @click="draftFaction = f"
          >
            {{ PLAYABLE_FACTION_META[f].short }}·{{ PLAYABLE_FACTION_META[f].heroName }}
          </button>
        </div>
      </div>

      <div>
        <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">兵营路线</div>
        <div class="grid grid-cols-3 gap-1.5">
          <button
            v-for="v in ALL_VARIANTS"
            :key="v"
            type="button"
            class="lacquer-plaque-btn font-display py-1.5 text-[10px]"
            :class="draftLineup === v ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
            @click="draftLineup = v"
          >
            {{ v }} · {{ PLAYABLE_FACTION_META[draftFaction][`variant${v}Name`] }}
          </button>
        </div>
      </div>

      <div>
        <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">建房规则集</div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
            :class="draftBalance === 'equilibris_tuned' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
            @click="draftBalance = 'equilibris_tuned'"
          >
            Equilibris 调优
          </button>
          <button
            type="button"
            class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
            :class="draftBalance === 'classic_h4' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
            @click="draftBalance = 'classic_h4'"
          >
            原版经典 H4
          </button>
        </div>
      </div>

      <OrnamentalFrame variant="divider" />

      <!-- 创建房间 / 房号加入 -->
      <button
        type="button"
        class="jade-seal-btn font-display w-full py-2 text-xs font-bold text-[#eafff4] disabled:opacity-45"
        :disabled="isBusy || isConnecting"
        @click="handleCreateRoom"
      >
        {{ isBusy || isConnecting ? '正在连通服务端…' : '创建联机房间（执掌阵营A）' }}
      </button>

      <div class="flex items-stretch gap-1.5">
        <input
          v-model="roomCodeInput"
          type="text"
          maxlength="8"
          placeholder="输入 6 位房间号"
          class="font-num min-w-0 flex-1 border border-[#99763a]/55 bg-[#120d15] px-2.5 py-1.5 text-xs tracking-widest text-[#f5df9e] outline-none focus:border-[#f5df9e]"
          @keyup.enter="handleJoinRoom"
        />
        <button
          type="button"
          class="brass-action-btn font-display shrink-0 px-3 py-1.5 text-[11px] font-bold text-[#f5df9e] disabled:opacity-45"
          :disabled="isBusy || isConnecting || !roomCodeInput.trim()"
          @click="handleJoinRoom"
        >
          加入阵营B
        </button>
      </div>
    </template>

    <!-- ==================== 态 B：房间整备厅（Lobby） ==================== -->
    <template v-else-if="room.status === 'lobby'">
      <!-- 房号展示与复制 -->
      <div class="urushi-plaque flex items-center justify-between gap-2 px-3 py-2">
        <div>
          <div class="text-[9.5px] text-[#a99b87]">联机房间号（发给好友即可加入）</div>
          <div class="font-num mt-0.5 text-lg font-black tracking-[0.22em] text-[#f5df9e]">
            {{ room.roomCode }}
          </div>
        </div>
        <button
          type="button"
          class="brass-action-btn font-display px-2.5 py-1 text-[10.5px] text-[#f5df9e]"
          @click="copyRoomCode"
        >
          {{ copiedRoom ? '已复制 ✓' : '复制房号' }}
        </button>
      </div>

      <!-- 双席位卡片：阵营A vs 阵营B -->
      <div class="space-y-2">
        <div
          v-for="side in (['left', 'right'] as const)"
          :key="side"
          class="washi-recess border-l-2 p-2.5"
          :class="side === 'left' ? 'border-l-[#d44252]' : 'border-l-[#5e9ae0]'"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="th-hanko whitespace-nowrap px-1.5 py-0.5 text-[9px]">{{ sideLabel(side) }}</span>
              <span class="font-display text-xs font-bold text-[#f5edd8]">
                {{ room.slots[side]?.nickname ?? '静候对手入席…' }}
              </span>
              <span
                v-if="localSide === side"
                class="border border-[#f5df9e]/50 bg-[#2d2214] px-1 text-[8.5px] text-[#f5df9e]"
              >
                本机
              </span>
            </div>
            <span
              v-if="room.slots[side]"
              class="font-display border px-1.5 py-0.5 text-[9px] font-bold"
              :class="
                !room.slots[side]!.connected
                  ? 'border-[#e04b5a]/65 bg-[#360e17] text-[#ffb8c2]'
                  : room.slots[side]!.ready
                    ? 'border-[#54d4a8]/65 bg-[#103428] text-[#9ef5d4]'
                    : 'border-[#cfa75b]/45 bg-[#201816] text-[#d9c8a8]'
              "
            >
              {{ !room.slots[side]!.connected ? '掉线' : room.slots[side]!.ready ? '已就绪 ✓' : '整备中' }}
            </span>
          </div>

          <div v-if="room.slots[side]" class="mt-1.5 flex items-center justify-between text-[10px] text-[#cabba2]">
            <span>
              {{ PLAYABLE_FACTION_META[room.slots[side]!.faction].name }} ·
              {{ PLAYABLE_FACTION_META[room.slots[side]!.faction].heroName }}
            </span>
            <span class="font-num text-[#f5df9e]">
              {{ room.slots[side]!.lineup }} ·
              {{ PLAYABLE_FACTION_META[room.slots[side]!.faction][`variant${room.slots[side]!.lineup}Name`] }}
            </span>
          </div>
        </div>
      </div>

      <!-- 己方席位阵营与路线切换 -->
      <div v-if="mySlot" class="space-y-2.5">
        <div>
          <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">切换己方阵营</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="f in ALL_FACTIONS"
              :key="f"
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
              :class="mySlot.faction === f ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              @click="store.updateOnlineRoomSetup({ faction: f })"
            >
              {{ PLAYABLE_FACTION_META[f].short }}·{{ PLAYABLE_FACTION_META[f].heroName }}
            </button>
          </div>
        </div>

        <div>
          <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">切换兵营路线</div>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="v in ALL_VARIANTS"
              :key="v"
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10px]"
              :class="mySlot.lineup === v ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              @click="store.updateOnlineRoomSetup({ lineup: v })"
            >
              {{ v }} · {{ PLAYABLE_FACTION_META[mySlot.faction][`variant${v}Name`] }}
            </button>
          </div>
        </div>

        <div v-if="isHost">
          <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">对局规则集（房主可调）</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
              :class="room.balancePreset === 'equilibris_tuned' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              @click="store.updateOnlineRoomSetup({ balancePreset: 'equilibris_tuned' })"
            >
              Equilibris 调优
            </button>
            <button
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
              :class="room.balancePreset === 'classic_h4' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              @click="store.updateOnlineRoomSetup({ balancePreset: 'classic_h4' })"
            >
              原版经典 H4
            </button>
          </div>
        </div>
      </div>

      <OrnamentalFrame variant="divider" />

      <div class="flex gap-2">
        <button
          v-if="mySlot"
          type="button"
          class="font-display flex-1 py-2 text-xs font-bold"
          :class="mySlot.ready ? 'brass-action-btn text-[#ffe29e]' : 'jade-seal-btn text-[#eafff4]'"
          :disabled="!isConnected"
          @click="store.setOnlineReady(!mySlot.ready)"
        >
          {{ mySlot.ready ? '取消准备' : '准备布阵' }}
        </button>
        <button
          type="button"
          class="brass-action-btn font-display px-3 py-2 text-[11px] text-[#f0b4bc]"
          @click="store.leaveOnlineRoom(false)"
        >
          离开
        </button>
      </div>
    </template>

    <!-- ==================== 态 B2：联机战前战术布阵阶段 ==================== -->
    <template v-else-if="room.status === 'deploying'">
      <div class="urushi-plaque space-y-1.5 px-3 py-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <span v-if="localSide" class="th-hanko whitespace-nowrap px-1.5 py-0.5 text-[9.5px]">
              {{ sideLabel(localSide) }}
            </span>
            <span class="font-num text-xs font-bold text-[#f5df9e]">房号 {{ room.roomCode }}</span>
          </div>
          <span class="font-display border border-[#cfa75b]/60 bg-[#2d2112] px-1.5 py-0.5 text-[9.5px] font-bold text-[#ffe49e]">
            战术布阵中
          </span>
        </div>
        <div class="text-[10px] leading-relaxed text-[#cabba2]">
          双方同步暗摆位：在棋盘上点选己方部队调位或互换，右键英雄可自由调整 36 技能树与 37 进阶职业，双方锁定后同时亮阵开战！
        </div>
      </div>

      <!-- 双席位明牌阵容与锁阵状态 -->
      <div class="space-y-2">
        <div
          v-for="side in (['left', 'right'] as const)"
          :key="side"
          class="washi-recess border-l-2 p-2.5"
          :class="side === 'left' ? 'border-l-[#d44252]' : 'border-l-[#5e9ae0]'"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="th-hanko whitespace-nowrap px-1.5 py-0.5 text-[9px]">{{ sideLabel(side) }}</span>
              <span class="font-display text-xs font-bold text-[#f5edd8]">
                {{ room.slots[side]?.nickname ?? '—' }}
              </span>
              <span
                v-if="localSide === side"
                class="border border-[#f5df9e]/50 bg-[#2d2214] px-1 text-[8.5px] text-[#f5df9e]"
              >
                本机
              </span>
            </div>
            <span
              v-if="room.slots[side]"
              class="font-display border px-1.5 py-0.5 text-[9px] font-bold"
              :class="
                !room.slots[side]!.connected
                  ? 'border-[#e04b5a]/65 bg-[#360e17] text-[#ffb8c2]'
                  : room.slots[side]!.deploymentLocked
                    ? 'border-[#54d4a8]/65 bg-[#103428] text-[#9ef5d4]'
                    : 'border-[#cfa75b]/45 bg-[#201816] text-[#d9c8a8]'
              "
            >
              {{ !room.slots[side]!.connected ? '掉线' : room.slots[side]!.deploymentLocked ? '已锁阵 ✓' : '布阵中…' }}
            </span>
          </div>
          <div v-if="room.slots[side]" class="mt-1 flex items-center justify-between text-[10px] text-[#cabba2]">
            <span>
              {{ PLAYABLE_FACTION_META[room.slots[side]!.faction].name }} ·
              {{ PLAYABLE_FACTION_META[room.slots[side]!.faction].heroName }}
            </span>
            <span class="font-num text-[#f5df9e]">
              {{ room.slots[side]!.lineup }} ·
              {{ PLAYABLE_FACTION_META[room.slots[side]!.faction][`variant${room.slots[side]!.lineup}Name`] }}
            </span>
          </div>
        </div>
      </div>

      <!-- 开战前随时更换己方阵营、兵营路线与规则集（换阵后自动刷新己方棋盘并解除双方锁阵） -->
      <div v-if="mySlot" class="space-y-2.5">
        <div>
          <div class="font-display mb-1.5 flex items-center justify-between text-[10.5px] text-[#cabba2]">
            <span>切换己方阵营</span>
            <span class="text-[9.5px] text-[#9b8d7a]">换阵将解除双方锁阵</span>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="f in ALL_FACTIONS"
              :key="f"
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
              :class="mySlot.faction === f ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              :disabled="!isConnected"
              @click="store.updateOnlineRoomSetup({ faction: f })"
            >
              {{ PLAYABLE_FACTION_META[f].short }}·{{ PLAYABLE_FACTION_META[f].heroName }}
            </button>
          </div>
        </div>

        <div>
          <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">切换兵营路线</div>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="v in ALL_VARIANTS"
              :key="v"
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10px]"
              :class="mySlot.lineup === v ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              :disabled="!isConnected"
              @click="store.updateOnlineRoomSetup({ lineup: v })"
            >
              {{ v }} · {{ PLAYABLE_FACTION_META[mySlot.faction][`variant${v}Name`] }}
            </button>
          </div>
        </div>

        <div v-if="isHost">
          <div class="font-display mb-1.5 text-[10.5px] text-[#cabba2]">对局规则集（房主可调）</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
              :class="room.balancePreset === 'equilibris_tuned' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              :disabled="!isConnected"
              @click="store.updateOnlineRoomSetup({ balancePreset: 'equilibris_tuned' })"
            >
              Equilibris 调优
            </button>
            <button
              type="button"
              class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
              :class="room.balancePreset === 'classic_h4' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
              :disabled="!isConnected"
              @click="store.updateOnlineRoomSetup({ balancePreset: 'classic_h4' })"
            >
              原版经典 H4
            </button>
          </div>
        </div>
      </div>

      <OrnamentalFrame variant="divider" />

      <div class="space-y-1.5">
        <button
          type="button"
          class="brass-action-btn font-display w-full py-1.5 text-[11px] font-bold text-[#f5df9e]"
          @click="store.closeDrawer()"
        >
          返回棋盘继续布阵
        </button>

        <button
          type="button"
          class="brass-action-btn font-display w-full py-1.5 text-[11px] text-[#bfe0ff] disabled:opacity-40"
          :disabled="store.isLocalDeploymentLocked"
          @click="store.closeDrawer(); store.openLocalHeroBuildModal()"
        >
          调整己方英雄技能与进阶职业
        </button>

        <button
          v-if="!store.isLocalDeploymentLocked"
          type="button"
          class="jade-seal-btn font-display w-full py-2 text-xs font-bold text-[#eafff4] disabled:opacity-45"
          :disabled="!isConnected"
          @click="store.lockOnlineDeployment()"
        >
          锁定己方布阵并准备开战
        </button>
        <button
          v-else
          type="button"
          class="brass-action-btn font-display w-full py-2 text-xs font-bold text-[#ffe29e]"
          :disabled="!isConnected"
          @click="store.unlockOnlineDeployment()"
        >
          取消锁定（继续调整）
        </button>

        <button
          type="button"
          class="brass-action-btn font-display w-full py-1.5 text-[11px] text-[#f0b4bc]"
          @click="store.leaveOnlineRoom(true)"
        >
          离开联机房间并切回单机
        </button>
      </div>
    </template>

    <!-- ==================== 态 C：联机对局中 / 战后面板 ==================== -->
    <template v-else>
      <div class="urushi-plaque space-y-1.5 px-3 py-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <span v-if="localSide" class="th-hanko whitespace-nowrap px-1.5 py-0.5 text-[9.5px]">
              {{ sideLabel(localSide) }}
            </span>
            <span class="font-num text-xs font-bold text-[#f5df9e]">房号 {{ room.roomCode }}</span>
          </div>
          <span class="font-num text-[10px] text-[#a99b87]">
            同步步数 #{{ store.onlineAppliedSeq }}
          </span>
        </div>
        <div class="flex items-center justify-between text-[10px] text-[#cabba2]">
          <span>阵营A：{{ room.slots.left?.nickname ?? '—' }}（{{ room.slots.left?.connected ? '在线' : '掉线' }}）</span>
          <span>阵营B：{{ room.slots.right?.nickname ?? '—' }}（{{ room.slots.right?.connected ? '在线' : '掉线' }}）</span>
        </div>
      </div>

      <!-- 不同步诊断警报 -->
      <div
        v-if="store.onlineView.desync"
        class="border border-[#e04b5a] bg-[#3b1019] p-2.5 text-[10.5px] leading-relaxed text-[#ffc7d0]"
      >
        <div class="font-display font-bold text-[#ff8a9c]">⚠ 检测到双端战局状态偏差</div>
        <div class="font-num mt-0.5 text-[10px]">
          步数 #{{ store.onlineView.desync.seq }} · 本机 {{ store.onlineView.desync.localHash }} ≠ 对手 {{ store.onlineView.desync.peerHash }}
        </div>
        <button
          type="button"
          class="jade-seal-btn font-display mt-2 w-full py-1.5 text-[11px] font-bold text-[#eafff4]"
          @click="store.requestOnlineResync()"
        >
          立即从服务端重演对齐
        </button>
      </div>

      <div class="space-y-1.5">
        <button
          v-if="!isConnected"
          type="button"
          class="jade-seal-btn font-display w-full py-2 text-xs font-bold text-[#eafff4] disabled:opacity-45"
          :disabled="isBusy || isConnecting"
          @click="handleReconnect"
        >
          {{ isBusy || isConnecting ? '重连中…' : '立即重连并恢复战局' }}
        </button>

        <button
          v-if="isConnected"
          type="button"
          class="brass-action-btn font-display w-full py-1.5 text-[11px] text-[#e6d6b8]"
          @click="store.requestOnlineResync()"
        >
          校准同步最新战局
        </button>

        <button
          v-if="isConnected && store.battleState.phase === 'active'"
          type="button"
          class="brass-action-btn font-display w-full border-[#d45263]/70 py-1.5 text-[11px] font-bold text-[#ffb8c2] disabled:opacity-40"
          :disabled="!store.canSurrender || store.isAnimating"
          @click="store.openSurrenderConfirm()"
        >
          申请投降（本局认输）
        </button>

        <button
          v-if="isConnected && (store.battleState.phase === 'finished' || store.onlineView.rematchRequestedBySide)"
          type="button"
          class="jade-seal-btn font-display w-full py-2 text-xs font-bold text-[#eafff4]"
          @click="store.requestOnlineRematch()"
        >
          {{
            store.onlineView.rematchRequestedBySide && store.onlineView.rematchRequestedBySide !== localSide
              ? '对手邀请重赛 · 点击立刻开战'
              : store.onlineView.rematchRequestedBySide === localSide
                ? '已申请再来一局（等待对手）'
                : '申请再来一局'
          }}
        </button>

        <button
          type="button"
          class="brass-action-btn font-display w-full py-1.5 text-[11px] text-[#f0b4bc]"
          @click="store.leaveOnlineRoom(true)"
        >
          离开联机房间并切回单机
        </button>
      </div>
    </template>
  </div>
</template>
