<script setup lang="ts">
/**
 * 官方联机大厅与对弈间面板（承载于侧翼漆金卷匣）
 * - 未入房态：自动连接默认官方节点，提供「大厅房间（一键快速匹配 + 实时公开房列表 + 私密房号直连）」「创建房间（公开/私密 + 阵营路线）」「约战公屏」三页签，自定义节点地址折叠于高级设置中
 * - 房间整备态：展示房名/公开私密徽标、6 位房号一键复制、双席位实况、己方切换阵营与准备就绪
 * - 战术布阵态 / 对局战后态：实时连通状态、RTT 延迟、锁阵/换阵、同步校验、申请投降、再来一局与离房
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import {
  PLAYABLE_FACTION_META,
  type LineupVariant,
  type PlayableFactionId,
} from '@data/battlePresets';
import type { BalancePreset, LobbyRoomSummary } from '@net/protocol';
import { useBattleStore } from '@ui/battleStore';
import OrnamentalFrame from '@ui/components/OrnamentalFrame.vue';

const store = useBattleStore();

const ALL_FACTIONS: PlayableFactionId[] = ['life', 'order', 'chaos', 'death', 'might', 'nature'];
const ALL_VARIANTS: LineupVariant[] = ['A', 'B', 'C'];
const QUICK_CHAT_PHRASES = ['有人来一局吗？', '新手友好切磋~', '房已开好，欢迎来战！'];

type LobbyTab = 'rooms' | 'create' | 'chat';

const activeTab = ref<LobbyTab>('rooms');
const showAdvancedServer = ref(false);
const serverUrlInput = ref(store.onlineView.serverUrl);
const nicknameInput = ref(store.onlineView.nickname);
const roomCodeInput = ref('');
const roomNameInput = ref('');
const createIsPublic = ref(true);
const draftFaction = ref<PlayableFactionId>(store.leftFaction);
const draftLineup = ref<LineupVariant>(store.lineupVariants.left);
const draftBalance = ref<BalancePreset>(store.balancePreset);
const chatInput = ref('');
const unreadChat = ref(false);
const chatListRef = ref<HTMLElement | null>(null);
const isBusy = ref(false);
const isSendingChat = ref(false);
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
const lobby = computed(() => store.onlineView.lobby);
const lobbyChat = computed(() => store.onlineView.lobbyChat);
const matchmaking = computed(() => store.onlineView.matchmaking);
const localSide = computed(() => store.onlineView.localSide);
const mySlot = computed(() => (room.value && localSide.value ? room.value.slots[localSide.value] : null));
const isHost = computed(() => Boolean(room.value && store.onlineView.playerId && room.value.hostPlayerId === store.onlineView.playerId));
const isConnected = computed(() => store.onlineView.transportState === 'connected');
const isConnecting = computed(() => store.onlineView.transportState === 'connecting' || store.onlineView.transportState === 'reconnecting');

const openLobbyRoomCount = computed(() => {
  const rooms = lobby.value?.rooms ?? [];
  return rooms.filter((item) => item.status === 'lobby' && item.playerCount < item.maxPlayers).length;
});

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

function scrollChatToBottom(): void {
  void nextTick(() => {
    if (chatListRef.value) {
      chatListRef.value.scrollTop = chatListRef.value.scrollHeight;
    }
  });
}

// 监听大厅聊天更新：若当前不在公屏页签则亮起未读提示，在公屏则自动滚到底部
let lastSeenChatId: string | null = null;
watch(
  () => store.onlineView.lobbyChat,
  (list, prev) => {
    const newest = list.length > 0 ? list[list.length - 1] : null;
    if (!newest) {
      lastSeenChatId = null;
      return;
    }
    const hadPrev = Array.isArray(prev) && prev.length > 0;
    if (newest.id !== lastSeenChatId) {
      lastSeenChatId = newest.id;
      if (activeTab.value === 'chat') {
        unreadChat.value = false;
        scrollChatToBottom();
      } else if (hadPrev) {
        unreadChat.value = true;
      }
    }
  },
  { deep: false },
);

watch(activeTab, (tab) => {
  if (tab === 'chat') {
    unreadChat.value = false;
    scrollChatToBottom();
  }
});

onMounted(() => {
  if (!room.value && store.onlineView.transportState === 'disconnected') {
    void store.connectOnlineLobby(undefined, true);
  }
});

function sideLabel(side: 'left' | 'right'): string {
  return side === 'left' ? '红方' : '蓝方';
}

function balanceShortLabel(preset: BalancePreset): string {
  return preset === 'equilibris_tuned' ? 'Equilibris' : '原版 H4';
}

function roomStatusBadge(item: LobbyRoomSummary): { text: string; cls: string; joinable: boolean } {
  if (item.status === 'lobby' && item.playerCount < item.maxPlayers) {
    return {
      text: `${item.playerCount}/${item.maxPlayers} 等人`,
      cls: 'border-[#54d4a8]/65 bg-[#103428] text-[#9ef5d4]',
      joinable: true,
    };
  }
  if (item.status === 'deploying') {
    return {
      text: `${item.playerCount}/${item.maxPlayers} 布阵中`,
      cls: 'border-[#e6b85c]/55 bg-[#2d2112] text-[#ffe29e]',
      joinable: false,
    };
  }
  if (item.status === 'playing') {
    return {
      text: `${item.playerCount}/${item.maxPlayers} 对战中`,
      cls: 'border-[#6da8e6]/55 bg-[#122438] text-[#bfe0ff]',
      joinable: false,
    };
  }
  return {
    text: `${item.playerCount}/${item.maxPlayers} 满员`,
    cls: 'border-[#8f7f6b]/55 bg-[#1d171d] text-[#b5a894]',
    joinable: false,
  };
}

function formatChatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

async function handleRefreshLobby(): Promise<void> {
  if (isBusy.value || isConnecting.value) return;
  isBusy.value = true;
  try {
    await store.connectOnlineLobby();
  } catch {
    // 错误已通过 store.onlineView.lastError 呈现
  } finally {
    isBusy.value = false;
  }
}

async function handleApplyServerUrl(): Promise<void> {
  if (isBusy.value) return;
  isBusy.value = true;
  try {
    store.setOnlineServerUrl(serverUrlInput.value);
    await store.connectOnlineLobby(serverUrlInput.value);
  } catch {
    // 错误已呈现
  } finally {
    isBusy.value = false;
  }
}

function handleResetServerUrl(): void {
  store.resetOnlineServerUrl();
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
      roomName: roomNameInput.value,
      isPublic: createIsPublic.value,
    });
  } catch {
    // 错误已通过 store.onlineView.lastError 与 toast 呈现
  } finally {
    isBusy.value = false;
  }
}

async function handleJoinRoom(codeOverride?: string): Promise<void> {
  if (isBusy.value) return;
  const code = (codeOverride ?? roomCodeInput.value).trim();
  if (!code) return;
  isBusy.value = true;
  try {
    await store.joinOnlineRoom({
      serverUrl: serverUrlInput.value,
      roomCode: code,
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

async function handleToggleMatchmaking(): Promise<void> {
  if (isBusy.value) return;
  if (matchmaking.value.queued) {
    store.cancelOnlineMatchmaking();
    return;
  }
  isBusy.value = true;
  try {
    await store.joinOnlineMatchmaking({
      serverUrl: serverUrlInput.value,
      nickname: nicknameInput.value,
      faction: draftFaction.value,
      lineup: draftLineup.value,
      balancePreset: draftBalance.value,
    });
  } catch {
    // 错误已呈现
  } finally {
    isBusy.value = false;
  }
}

async function handleSendChat(presetText?: string): Promise<void> {
  if (isSendingChat.value) return;
  const content = (presetText ?? chatInput.value).trim();
  if (!content) return;
  store.setOnlineNickname(nicknameInput.value);
  isSendingChat.value = true;
  try {
    await store.sendOnlineLobbyChat(content);
    if (!presetText) {
      chatInput.value = '';
    }
  } catch {
    // 错误已呈现
  } finally {
    isSendingChat.value = false;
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
  <div class="space-y-2.5">
    <!-- 顶部官方大厅/节点状态条 -->
    <div class="washi-recess space-y-1.5 px-2.5 py-2">
      <div class="flex items-center justify-between gap-1.5">
        <div class="flex min-w-0 items-center gap-1.5">
          <span
            class="font-display shrink-0 border px-1.5 py-0.5 text-[9.5px] font-bold"
            :class="
              store.onlineView.isCustomServerUrl
                ? 'border-[#cfa75b]/60 bg-[#2d2112] text-[#ffe29e]'
                : 'border-[#54d4a8]/55 bg-[#102c23] text-[#9ef5d4]'
            "
          >
            {{ store.onlineView.isCustomServerUrl ? '自建节点' : '官方大厅' }}
          </span>
          <span class="font-num truncate border px-1.5 py-0.5 text-[9.5px] font-bold" :class="transportBadge.cls">
            {{ transportBadge.text }}
          </span>
        </div>

        <div v-if="!room" class="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title="刷新大厅状态"
            class="lacquer-plaque-btn font-display px-1.5 py-0.5 text-[10px] text-[#e6d6b8] disabled:opacity-45"
            :disabled="isBusy || isConnecting"
            @click="handleRefreshLobby"
          >
            ↻
          </button>
          <button
            type="button"
            class="lacquer-plaque-btn font-display px-1.5 py-0.5 text-[10px]"
            :class="showAdvancedServer ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#cabba2]'"
            @click="showAdvancedServer = !showAdvancedServer"
          >
            ⚙ 节点
          </button>
        </div>
      </div>

      <!-- 全服实时在线情报（未入房且已拉取大厅快照时展示） -->
      <div
        v-if="!room && lobby"
        class="font-num flex items-center justify-between border-t border-[#99763a]/25 pt-1 text-[10px] text-[#cabba2]"
      >
        <span>在线 <strong class="text-[#f5df9e]">{{ lobby.onlineCount }}</strong></span>
        <span>匹配中 <strong class="text-[#9ef5d4]">{{ lobby.queueCount }}</strong></span>
        <span>公开房 <strong class="text-[#f5edd8]">{{ lobby.rooms.length }}</strong></span>
      </div>
    </div>

    <!-- 可折叠高级节点设置（默认收起，保持大厅开箱即用） -->
    <div v-if="!room && showAdvancedServer" class="washi-recess space-y-2 border-l-2 border-l-[#cfa75b] p-2.5">
      <div class="flex items-center justify-between">
        <span class="font-display text-[10.5px] font-bold text-[#f5df9e]">自定义联机节点 (WebSocket)</span>
        <button
          v-if="store.onlineView.isCustomServerUrl"
          type="button"
          class="text-[10px] text-[#9ef5d4] underline hover:text-[#d0ffea]"
          @click="handleResetServerUrl"
        >
          恢复官方节点
        </button>
      </div>
      <div class="flex items-stretch gap-1.5">
        <input
          v-model="serverUrlInput"
          type="text"
          placeholder="wss://你的域名/ws"
          class="min-w-0 flex-1 border border-[#99763a]/55 bg-[#120d15] px-2 py-1 font-mono text-[10.5px] text-[#f3ead8] outline-none focus:border-[#f5df9e]"
          @keyup.enter="handleApplyServerUrl"
        />
        <button
          type="button"
          class="brass-action-btn font-display shrink-0 px-2.5 py-1 text-[10.5px] text-[#f5df9e] disabled:opacity-45"
          :disabled="isBusy || isConnecting"
          @click="handleApplyServerUrl"
        >
          连接
        </button>
      </div>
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

    <!-- ==================== 态 A：官方联机大厅（未入房） ==================== -->
    <template v-if="!room">
      <!-- 若检测到上次断线缓存的会话，置顶提供一键恢复 -->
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

      <!-- 棋手名讳与当前预设出战阵容条 -->
      <div class="flex items-center gap-1.5">
        <input
          v-model="nicknameInput"
          type="text"
          maxlength="16"
          placeholder="棋手名讳"
          aria-label="棋手名讳"
          class="min-w-0 flex-1 border border-[#99763a]/55 bg-[#120d15] px-2 py-1 text-[11px] text-[#f3ead8] outline-none focus:border-[#f5df9e]"
          @blur="store.setOnlineNickname(nicknameInput)"
        />
        <button
          type="button"
          title="点击切换出战阵营与路线"
          class="lacquer-plaque-btn font-display shrink-0 px-2 py-1 text-[10px] text-[#f5df9e]"
          @click="activeTab = 'create'"
        >
          {{ PLAYABLE_FACTION_META[draftFaction].short }}·{{ draftLineup }}
        </button>
      </div>

      <!-- 大厅三叶导航：大厅房间 / 创建房间 / 约战公屏 -->
      <div class="grid grid-cols-3 gap-1">
        <button
          type="button"
          class="lacquer-plaque-btn font-display py-1.5 text-[10.5px] font-bold"
          :class="activeTab === 'rooms' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
          @click="activeTab = 'rooms'"
        >
          大厅房间
          <span v-if="openLobbyRoomCount > 0" class="font-num ml-0.5 text-[9.5px] text-[#9ef5d4]">
            ({{ openLobbyRoomCount }})
          </span>
        </button>
        <button
          type="button"
          class="lacquer-plaque-btn font-display py-1.5 text-[10.5px] font-bold"
          :class="activeTab === 'create' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
          @click="activeTab = 'create'"
        >
          创建/选阵
        </button>
        <button
          type="button"
          class="lacquer-plaque-btn font-display relative py-1.5 text-[10.5px] font-bold"
          :class="activeTab === 'chat' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
          @click="activeTab = 'chat'"
        >
          约战公屏
          <span
            v-if="unreadChat"
            class="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#ff5c72] shadow-[0_0_6px_#ff5c72]"
          />
        </button>
      </div>

      <!-- ---------- 页签 1：大厅房间（快速匹配 + 实时公开房 + 私密房号直连） ---------- -->
      <template v-if="activeTab === 'rooms'">
        <!-- 一键快速匹配卡片 -->
        <div class="urushi-plaque space-y-2 p-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-display text-[11px] font-bold text-[#f5df9e]">⚡ 一键快速匹配</span>
            <div class="flex items-center gap-1">
              <button
                type="button"
                class="border px-1.5 py-0.5 text-[9.5px]"
                :class="
                  draftBalance === 'equilibris_tuned'
                    ? 'border-[#f5df9e]/70 bg-[#2f2314] text-[#f5df9e]'
                    : 'border-[#7a684d]/40 bg-[#151018] text-[#9c8e7a]'
                "
                :disabled="matchmaking.queued"
                @click="draftBalance = 'equilibris_tuned'"
              >
                Equilibris
              </button>
              <button
                type="button"
                class="border px-1.5 py-0.5 text-[9.5px]"
                :class="
                  draftBalance === 'classic_h4'
                    ? 'border-[#f5df9e]/70 bg-[#2f2314] text-[#f5df9e]'
                    : 'border-[#7a684d]/40 bg-[#151018] text-[#9c8e7a]'
                "
                :disabled="matchmaking.queued"
                @click="draftBalance = 'classic_h4'"
              >
                原版 H4
              </button>
            </div>
          </div>

          <div
            v-if="matchmaking.queued"
            class="flex items-center justify-between gap-2 border border-[#54d4a8]/55 bg-[#102c23] px-2.5 py-1.5"
          >
            <div class="min-w-0">
              <div class="font-display animate-pulse text-[10.5px] font-bold text-[#9ef5d4]">
                正在寻找【{{ balanceShortLabel(matchmaking.balancePreset ?? draftBalance) }}】对手…
              </div>
              <div class="font-num mt-0.5 text-[9.5px] text-[#b4d9cb]">
                出战：{{ PLAYABLE_FACTION_META[draftFaction].short }}·{{ PLAYABLE_FACTION_META[draftFaction].heroName }} ({{ draftLineup }}) · 队列 {{ matchmaking.queueCount }} 人
              </div>
            </div>
            <button
              type="button"
              class="brass-action-btn font-display shrink-0 px-2.5 py-1 text-[10px] text-[#ffb8c2]"
              @click="handleToggleMatchmaking"
            >
              取消
            </button>
          </div>

          <button
            v-else
            type="button"
            class="jade-seal-btn font-display w-full py-1.5 text-[11px] font-bold text-[#eafff4] disabled:opacity-45"
            :disabled="isBusy || isConnecting"
            @click="handleToggleMatchmaking"
          >
            快速匹配对手（{{ PLAYABLE_FACTION_META[draftFaction].short }}·{{ draftLineup }} · {{ balanceShortLabel(draftBalance) }}）
          </button>
        </div>

        <!-- 实时公开房间列表 -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[10px] text-[#cabba2]">
            <span class="font-display font-bold text-[#e6d6b8]">公开对弈间</span>
            <span class="font-num text-[#9f917d]">
              {{ lobby ? `可加入 ${openLobbyRoomCount} / 共 ${lobby.rooms.length}` : '待连通' }}
            </span>
          </div>

          <!-- 未连接态提示 -->
          <div
            v-if="!isConnected"
            class="washi-recess space-y-2 px-3 py-4 text-center"
          >
            <div class="text-[11px] text-[#cabba2]">
              {{ isConnecting ? '正在连通官方联机大厅…' : '尚未连通大厅服务器，点击下方重试或点击右上「⚙ 节点」切换' }}
            </div>
            <button
              v-if="!isConnecting"
              type="button"
              class="brass-action-btn font-display px-3 py-1 text-[10.5px] text-[#f5df9e]"
              @click="handleRefreshLobby"
            >
              重新连接大厅
            </button>
          </div>

          <!-- 空列表态 -->
          <div
            v-else-if="!lobby || lobby.rooms.length === 0"
            class="washi-recess space-y-2 px-3 py-4 text-center"
          >
            <div class="text-[11px] text-[#cabba2]">大厅此刻暂无公开对弈间，来当第一位房主吧~</div>
            <button
              type="button"
              class="brass-action-btn font-display px-3 py-1 text-[10.5px] text-[#f5df9e]"
              @click="activeTab = 'create'"
            >
              创建公开对弈间
            </button>
          </div>

          <!-- 公开房间卡片列表 -->
          <div v-else class="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
            <div
              v-for="item in lobby.rooms"
              :key="item.roomCode"
              class="washi-recess border-l-2 p-2"
              :class="roomStatusBadge(item).joinable ? 'border-l-[#54d4a8]' : 'border-l-[#7a6b57]'"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <span class="font-display truncate text-[11.5px] font-bold text-[#f5edd8]">
                      {{ item.roomName }}
                    </span>
                    <span
                      class="font-num shrink-0 border px-1 py-0.2 text-[8.5px] font-bold"
                      :class="roomStatusBadge(item).cls"
                    >
                      {{ roomStatusBadge(item).text }}
                    </span>
                  </div>
                  <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] text-[#cabba2]">
                    <span>房主：{{ item.hostNickname }}</span>
                    <span class="text-[#f5df9e]">
                      {{ PLAYABLE_FACTION_META[item.hostFaction].short }}·{{ item.hostLineup }}
                    </span>
                    <span class="border border-[#99763a]/35 bg-[#1b141a] px-1 text-[8.5px] text-[#d9c8a8]">
                      {{ balanceShortLabel(item.balancePreset) }}
                    </span>
                    <span class="font-num text-[#8f8270]">#{{ item.roomCode }}</span>
                  </div>
                </div>

                <button
                  v-if="roomStatusBadge(item).joinable"
                  type="button"
                  class="jade-seal-btn font-display shrink-0 px-2.5 py-1 text-[10.5px] font-bold text-[#eafff4] disabled:opacity-45"
                  :disabled="isBusy || isConnecting"
                  @click="handleJoinRoom(item.roomCode)"
                >
                  加入
                </button>
                <span
                  v-else
                  class="font-display shrink-0 border border-[#6e604f]/40 bg-[#171219] px-2 py-1 text-[9.5px] text-[#8d806e]"
                >
                  已满
                </span>
              </div>
            </div>
          </div>
        </div>

        <OrnamentalFrame variant="divider" />

        <!-- 私密房号直连 -->
        <div class="space-y-1">
          <div class="font-display text-[10px] text-[#a99b87]">好友私密房号直连</div>
          <div class="flex items-stretch gap-1.5">
            <input
              v-model="roomCodeInput"
              type="text"
              maxlength="8"
              placeholder="输入 6 位房间号"
              class="font-num min-w-0 flex-1 border border-[#99763a]/55 bg-[#120d15] px-2.5 py-1.5 text-xs tracking-widest text-[#f5df9e] outline-none focus:border-[#f5df9e]"
              @keyup.enter="handleJoinRoom()"
            />
            <button
              type="button"
              class="brass-action-btn font-display shrink-0 px-3 py-1.5 text-[11px] font-bold text-[#f5df9e] disabled:opacity-45"
              :disabled="isBusy || isConnecting || !roomCodeInput.trim()"
              @click="handleJoinRoom()"
            >
              加入
            </button>
          </div>
        </div>
      </template>

      <!-- ---------- 页签 2：创建房间 & 预设出战阵容 ---------- -->
      <template v-else-if="activeTab === 'create'">
        <div class="space-y-2">
          <label class="block">
            <span class="font-display mb-1 block text-[10px] text-[#cabba2]">房间名称（可选，留空自动命名）</span>
            <input
              v-model="roomNameInput"
              type="text"
              maxlength="24"
              :placeholder="`${nicknameInput.trim() || '幻想乡棋手'}的对弈间`"
              class="w-full border border-[#99763a]/55 bg-[#120d15] px-2.5 py-1.5 text-[11px] text-[#f3ead8] outline-none focus:border-[#f5df9e]"
            />
          </label>

          <div>
            <div class="font-display mb-1 text-[10px] text-[#cabba2]">房间可见性</div>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
                :class="createIsPublic ? 'lacquer-plaque-btn-active text-[#9ef5d4]' : 'text-[#a89a86]'"
                @click="createIsPublic = true"
              >
                🌐 公开房（大厅可见）
              </button>
              <button
                type="button"
                class="lacquer-plaque-btn font-display py-1.5 text-[10.5px]"
                :class="!createIsPublic ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
                @click="createIsPublic = false"
              >
                🔒 私密房（凭房号）
              </button>
            </div>
          </div>
        </div>

        <!-- 初始阵营与编队路线（同时供快速匹配与加入房间使用） -->
        <div>
          <div class="font-display mb-1 flex items-center justify-between text-[10px] text-[#cabba2]">
            <span>出战阵营</span>
            <span class="text-[9px] text-[#9b8d7a]">同时用于快配与入房</span>
          </div>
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
          <div class="font-display mb-1 text-[10px] text-[#cabba2]">兵营路线</div>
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
          <div class="font-display mb-1 text-[10px] text-[#cabba2]">对局规则集</div>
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

        <button
          type="button"
          class="jade-seal-btn font-display w-full py-2 text-xs font-bold text-[#eafff4] disabled:opacity-45"
          :disabled="isBusy || isConnecting"
          @click="handleCreateRoom"
        >
          {{
            isBusy || isConnecting
              ? '正在连通服务端…'
              : createIsPublic
                ? '创建公开对弈间（执掌红方）'
                : '创建私密对弈间（执掌红方）'
          }}
        </button>
      </template>

      <!-- ---------- 页签 3：约战公屏 ---------- -->
      <template v-else>
        <div
          ref="chatListRef"
          class="washi-recess h-56 space-y-1.5 overflow-y-auto p-2.5 text-[10.5px]"
        >
          <div v-if="!isConnected" class="py-12 text-center text-[#9f917d]">
            连接大厅节点后即可查看并参与全服约战公屏~
          </div>
          <div v-else-if="lobbyChat.length === 0" class="py-12 text-center text-[#9f917d]">
            公屏还很安静，发一句招呼约一局幻想乡对弈吧！
          </div>
          <div
            v-for="msg in lobbyChat"
            :key="msg.id"
            class="border-b border-[#99763a]/15 pb-1.5 last:border-b-0 last:pb-0"
          >
            <div class="flex items-center justify-between gap-2 text-[9.5px]">
              <span class="font-display font-bold text-[#f5df9e]">{{ msg.nickname }}</span>
              <span class="font-num text-[#8d806e]">{{ formatChatTime(msg.ts) }}</span>
            </div>
            <div class="mt-0.5 break-words leading-snug text-[#eee3ce]">{{ msg.text }}</div>
          </div>
        </div>

        <!-- 快捷约战短语 -->
        <div class="flex flex-wrap gap-1">
          <button
            v-for="phrase in QUICK_CHAT_PHRASES"
            :key="phrase"
            type="button"
            class="lacquer-plaque-btn px-2 py-0.5 text-[9.5px] text-[#d9c8a8] disabled:opacity-45"
            :disabled="!isConnected || isSendingChat"
            @click="handleSendChat(phrase)"
          >
            {{ phrase }}
          </button>
        </div>

        <!-- 公屏发言输入条 -->
        <div class="flex items-stretch gap-1.5">
          <input
            v-model="chatInput"
            type="text"
            maxlength="100"
            placeholder="在大厅喊话约战（限 100 字）…"
            class="min-w-0 flex-1 border border-[#99763a]/55 bg-[#120d15] px-2.5 py-1.5 text-[11px] text-[#f3ead8] outline-none focus:border-[#f5df9e] disabled:opacity-50"
            :disabled="!isConnected || isSendingChat"
            @keyup.enter="handleSendChat()"
          />
          <button
            type="button"
            class="brass-action-btn font-display shrink-0 px-3 py-1.5 text-[11px] font-bold text-[#f5df9e] disabled:opacity-45"
            :disabled="!isConnected || isSendingChat || !chatInput.trim()"
            @click="handleSendChat()"
          >
            发送
          </button>
        </div>
      </template>
    </template>

    <!-- ==================== 态 B：房间整备厅（Lobby） ==================== -->
    <template v-else-if="room.status === 'lobby'">
      <!-- 房名、可见性与 6 位房号展示 -->
      <div class="urushi-plaque flex items-center justify-between gap-2 px-3 py-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="font-display truncate text-[11px] font-bold text-[#f5edd8]">
              {{ room.roomName || '联机对弈间' }}
            </span>
            <span
              class="shrink-0 border px-1 text-[8.5px] font-bold"
              :class="
                room.isPublic === false
                  ? 'border-[#cfa75b]/55 bg-[#2d2112] text-[#ffe29e]'
                  : 'border-[#54d4a8]/55 bg-[#103428] text-[#9ef5d4]'
              "
            >
              {{ room.isPublic === false ? '私密' : '公开' }}
            </span>
          </div>
          <div class="font-num mt-0.5 text-lg font-black tracking-[0.22em] text-[#f5df9e]">
            {{ room.roomCode }}
          </div>
        </div>
        <button
          type="button"
          class="brass-action-btn font-display shrink-0 px-2.5 py-1 text-[10.5px] text-[#f5df9e]"
          @click="copyRoomCode"
        >
          {{ copiedRoom ? '已复制 ✓' : '复制房号' }}
        </button>
      </div>

      <!-- 双席位卡片：红方 vs 蓝方 -->
      <div class="space-y-2">
        <div
          v-for="side in (['left', 'right'] as const)"
          :key="side"
          class="washi-recess border-l-2 p-2.5"
          :class="side === 'left' ? 'border-l-[#d44252]' : 'border-l-[#5e9ae0]'"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span
                class="whitespace-nowrap px-1.5 py-0.5 text-[9px]"
                :class="
                  side === 'right'
                    ? 'font-display inline-flex items-center justify-center border border-[#6ca6e8]/80 bg-[#143052] font-black text-[#d8ecff]'
                    : 'th-hanko'
                "
              >{{ sideLabel(side) }}</span>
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
          返回大厅
        </button>
      </div>
    </template>

    <!-- ==================== 态 B2：联机战前战术布阵阶段 ==================== -->
    <template v-else-if="room.status === 'deploying'">
      <div class="urushi-plaque space-y-1.5 px-3 py-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-1.5">
            <span
              v-if="localSide"
              class="whitespace-nowrap px-1.5 py-0.5 text-[9.5px]"
              :class="
                localSide === 'right'
                  ? 'font-display inline-flex items-center justify-center border border-[#6ca6e8]/80 bg-[#143052] font-black text-[#d8ecff]'
                  : 'th-hanko'
              "
            >
              {{ sideLabel(localSide) }}
            </span>
            <span class="font-num truncate text-xs font-bold text-[#f5df9e]">房号 {{ room.roomCode }}</span>
          </div>
          <span class="font-display shrink-0 border border-[#cfa75b]/60 bg-[#2d2112] px-1.5 py-0.5 text-[9.5px] font-bold text-[#ffe49e]">
            战术布阵中
          </span>
        </div>
        <div class="text-[10px] leading-relaxed text-[#cabba2]">
          双方同步暗摆位：在棋盘上点选己方部队调位或互换，右键英雄可查看技能并选择已解锁的职业，双方锁定后同时亮阵开战！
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
              <span
                class="whitespace-nowrap px-1.5 py-0.5 text-[9px]"
                :class="
                  side === 'right'
                    ? 'font-display inline-flex items-center justify-center border border-[#6ca6e8]/80 bg-[#143052] font-black text-[#d8ecff]'
                    : 'th-hanko'
                "
              >{{ sideLabel(side) }}</span>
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
          @click="store.closeDrawer(); store.openDeploymentHeroDetail()"
        >
          查看己方英雄档案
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
          @click="store.returnToHome()"
        >
          离开联机房间并返回首页
        </button>
      </div>
    </template>

    <!-- ==================== 态 C：联机对局中 / 战后面板 ==================== -->
    <template v-else>
      <div class="urushi-plaque space-y-1.5 px-3 py-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-1.5">
            <span
              v-if="localSide"
              class="whitespace-nowrap px-1.5 py-0.5 text-[9.5px]"
              :class="
                localSide === 'right'
                  ? 'font-display inline-flex items-center justify-center border border-[#6ca6e8]/80 bg-[#143052] font-black text-[#d8ecff]'
                  : 'th-hanko'
              "
            >
              {{ sideLabel(localSide) }}
            </span>
            <span class="font-num truncate text-xs font-bold text-[#f5df9e]">房号 {{ room.roomCode }}</span>
          </div>
          <span class="font-num shrink-0 text-[10px] text-[#a99b87]">
            同步步数 #{{ store.onlineAppliedSeq }}
          </span>
        </div>
        <div class="flex items-center justify-between text-[10px] text-[#cabba2]">
          <span>红方：{{ room.slots.left?.nickname ?? '—' }}（{{ room.slots.left?.connected ? '在线' : '掉线' }}）</span>
          <span>蓝方：{{ room.slots.right?.nickname ?? '—' }}（{{ room.slots.right?.connected ? '在线' : '掉线' }}）</span>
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
          @click="store.returnToHome()"
        >
          离开联机房间并返回首页
        </button>
      </div>
    </template>
  </div>
</template>
