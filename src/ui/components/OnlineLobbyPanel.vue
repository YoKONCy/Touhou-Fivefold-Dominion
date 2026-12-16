<script setup lang="ts">
/** 首页与战中侧卷共用的联机大厅、房间整备与同步指令。 */
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import {
  PLAYABLE_FACTION_META,
  type LineupVariant,
  type PlayableFactionId,
} from '@data/battlePresets';
import type { BalancePreset, LobbyRoomSummary, OnlinePlayerSlot } from '@net/protocol';
import { useBattleStore } from '@ui/battleStore';
import ArmyPicker from './ArmyPicker.vue';
import DuelSeat from './DuelSeat.vue';
import BalanceChoice from './BalanceChoice.vue';
import HudTool from './HudTool.vue';
import { FACTION_HERO_BLUEPRINT } from '@ui/factionPortraits';
import { getVoxelAvatarDataUrl, hasCustomAvatar } from '@renderer/voxelSprites';

const store = useBattleStore();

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

const openLobbyRoomCount = computed(() => lobby.value?.rooms.filter(canJoin).length ?? 0);

const transportLabel = computed(() => {
  const { transportState, latencyMs } = store.onlineView;
  if (isConnected.value) return latencyMs === null ? '已连接' : latencyMs + ' ms';
  if (transportState === 'reconnecting') return '重连中…';
  return isConnecting.value ? '连接中…' : '未连接';
});
const draftMeta = computed(() => PLAYABLE_FACTION_META[draftFaction.value]);
const slots = computed(() => (['left', 'right'] as const).map(side => {
  const player = room.value?.slots[side];
  return { side, player, status: seatStatus(player) };
}));

function seatStatus(player?: OnlinePlayerSlot | null) {
  if (!player) return '';
  if (!player.connected) return '掉线';
  if (room.value?.status === 'lobby') return player.ready ? '已就绪' : '整备中';
  if (room.value?.status === 'deploying') return player.deploymentLocked ? '已锁阵' : '布阵中';
  return '在线';
}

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

function canJoin(item: LobbyRoomSummary) {
  return item.status === 'lobby' && item.playerCount < item.maxPlayers;
}

const phaseLabels = { lobby: '满员', deploying: '布阵中', playing: '对战中', finished: '已结束' };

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
  <div class="net-hall">
    <header class="net-ether">
      <span class="link-status" :data-state="store.onlineView.transportState">
        {{ store.onlineView.isCustomServerUrl ? '自建节点' : '官方大厅' }} · {{ transportLabel }}
      </span>
      <div v-if="!room && lobby" class="net-census">
        <span>在线 <b>{{ lobby.onlineCount }}</b></span>
        <span>匹配 <b>{{ lobby.queueCount }}</b></span>
        <span>公开房 <b>{{ lobby.rooms.length }}</b></span>
      </div>
      <div v-if="!room" class="net-tools">
        <button class="camp-tool" title="刷新大厅" aria-label="刷新大厅" :disabled="isBusy || isConnecting" @click="handleRefreshLobby"><HudTool name="restart" /></button>
        <button class="camp-tool" :aria-expanded="showAdvancedServer" @click="showAdvancedServer = !showAdvancedServer"><HudTool name="settings" />节点</button>
      </div>
      <b v-else>{{ balanceShortLabel(room.balancePreset) }}</b>
    </header>
    <div v-if="!room && showAdvancedServer" class="net-section">
      <div class="net-row">
        <h3>联机节点</h3>
        <button v-if="store.onlineView.isCustomServerUrl" class="camp-tool" @click="handleResetServerUrl">恢复官方节点</button>
      </div>
      <div class="net-row">
        <input v-model="serverUrlInput" aria-label="联机节点地址" placeholder="wss://你的域名/ws" @keyup.enter="handleApplyServerUrl" />
        <button class="camp-tool" :disabled="isBusy || isConnecting" @click="handleApplyServerUrl">连接</button>
      </div>
    </div>
    <p v-if="store.onlineView.lastError" class="net-warning" role="alert">{{ store.onlineView.lastError }}</p>
    <p v-else-if="store.onlineView.connectionDetail && !isConnected" role="status">{{ store.onlineView.connectionDetail }}</p>

    <template v-if="!room">
      <div v-if="store.onlineView.savedResume" class="net-row net-rejoin">
        <span>可恢复对局 · {{ store.onlineView.savedResume.roomCode }} · {{ sideLabel(store.onlineView.savedResume.side) }}</span>
        <button class="camp-tool" :disabled="isBusy || isConnecting" @click="handleReconnect">重连</button>
      </div>
      <div class="net-nav">
        <div class="net-identity">
          <button title="切换出战阵营与路线" @click="activeTab = 'create'">
            <img :src="getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT[draftFaction], 64)"
              :class="hasCustomAvatar(FACTION_HERO_BLUEPRINT[draftFaction]) ? 'hd-avatar-art' : 'pixel-art'" alt="" />
            {{ draftMeta.short }} · {{ draftLineup }}
          </button>
          <input v-model="nicknameInput" maxlength="16" placeholder="棋手名讳" aria-label="棋手名讳" @blur="store.setOnlineNickname(nicknameInput)" />
        </div>
        <nav class="camp-choice" aria-label="大厅功能">
          <button :aria-pressed="activeTab === 'rooms'" @click="activeTab = 'rooms'">对弈间 <b v-if="openLobbyRoomCount">{{ openLobbyRoomCount }}</b></button>
          <button :aria-pressed="activeTab === 'create'" @click="activeTab = 'create'">建房选阵</button>
          <button :aria-pressed="activeTab === 'chat'" @click="activeTab = 'chat'">约战公屏 <i v-if="unreadChat" aria-label="未读消息" /></button>
        </nav>
      </div>

      <div v-if="activeTab === 'rooms'" class="net-columns">
        <div class="net-actions">
          <div class="net-section net-match">
            <h3>快速匹配</h3>
            <BalanceChoice v-model="draftBalance" :disabled="matchmaking.queued" />
            <template v-if="matchmaking.queued">
              <p role="status">正在寻找 {{ balanceShortLabel(matchmaking.balancePreset ?? draftBalance) }} 对手 · 队列 {{ matchmaking.queueCount }} 人</p>
              <button class="camp-tool" @click="handleToggleMatchmaking">取消匹配</button>
            </template>
            <template v-else>
              <p>{{ draftMeta.heroName }} · {{ draftLineup }} {{ draftMeta[`variant${draftLineup}Name`] }}</p>
              <button class="camp-primary" :disabled="isBusy || isConnecting" @click="handleToggleMatchmaking">开始匹配</button>
            </template>
          </div>
          <div class="net-section">
            <h3>凭房号加入</h3>
            <div class="net-row">
              <input v-model="roomCodeInput" maxlength="8" aria-label="房间号" placeholder="输入 6 位房号" @keyup.enter="handleJoinRoom()" />
              <button class="camp-tool" :disabled="isBusy || isConnecting || !roomCodeInput.trim()" @click="handleJoinRoom()">加入</button>
            </div>
          </div>
        </div>
        <div class="net-section public-rooms">
          <div class="net-row">
            <h3>公开对弈间</h3>
            <span v-if="isConnected && lobby">可加入 {{ openLobbyRoomCount }} / {{ lobby.rooms.length }}</span>
          </div>
          <div v-if="!isConnected" class="net-empty">
            <HudTool name="online" />
            <p>{{ isConnecting ? '正在连接大厅…' : '连接已断开，可重试或切换节点。' }}</p>
            <button v-if="!isConnecting" class="camp-tool" @click="handleRefreshLobby">重新连接</button>
          </div>
          <div v-else-if="!lobby?.rooms.length" class="net-empty">
            <HudTool name="online" />
            <p>暂无公开房间</p>
            <button class="camp-tool" @click="createIsPublic = true; activeTab = 'create'">创建公开房</button>
          </div>
          <ul v-else class="net-list touch-scroll">
            <li v-for="item in lobby.rooms" :key="item.roomCode">
              <img :src="getVoxelAvatarDataUrl(FACTION_HERO_BLUEPRINT[item.hostFaction], 64)" alt=""
                :class="hasCustomAvatar(FACTION_HERO_BLUEPRINT[item.hostFaction]) ? 'hd-avatar-art' : 'pixel-art'" />
              <div class="min-w-0 flex-1">
                <strong class="block truncate" :title="item.roomName">{{ item.roomName }}</strong>
                <p>{{ item.hostNickname }} · {{ PLAYABLE_FACTION_META[item.hostFaction].short }} {{ item.hostLineup }}
                  · {{ balanceShortLabel(item.balancePreset) }} · #{{ item.roomCode }}</p>
              </div>
              <div class="room-admit">
                <small>{{ item.playerCount }}/{{ item.maxPlayers }}</small>
                <button v-if="canJoin(item)" class="camp-tool" :disabled="isBusy || isConnecting" @click="handleJoinRoom(item.roomCode)">加入</button>
                <span v-else>{{ phaseLabels[item.status] }}</span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <div v-else-if="activeTab === 'create'" class="net-columns net-create">
        <div class="net-section">
          <div class="net-row"><h3>出战阵容</h3><span>同时用于快配和入房</span></div>
          <ArmyPicker side="left" v-model:faction="draftFaction" v-model:lineup="draftLineup" />
        </div>
        <div class="net-section">
          <label class="grid gap-2">
            <span>房间名称 · 可选</span>
            <input v-model="roomNameInput" maxlength="24" :placeholder="(nicknameInput.trim() || '幻想乡棋手') + '的对弈间'" />
          </label>
          <div class="camp-choice" role="group" aria-label="房间可见性">
            <button :aria-pressed="createIsPublic" @click="createIsPublic = true">公开房</button>
            <button :aria-pressed="!createIsPublic" @click="createIsPublic = false">私密房</button>
          </div>
          <p>{{ createIsPublic ? '大厅玩家可以看到并加入房间。' : '仅凭房号加入，不在大厅展示。' }}</p>
          <h3>对局规则</h3>
          <BalanceChoice v-model="draftBalance" />
          <button class="camp-primary" :disabled="isBusy || isConnecting" @click="handleCreateRoom">
            {{ isBusy || isConnecting ? '连接中…' : createIsPublic ? '创建公开房' : '创建私密房' }}
          </button>
        </div>
      </div>

      <div v-else class="net-section">
        <div ref="chatListRef" class="net-chat touch-scroll" role="log" aria-label="约战公屏">
          <p v-if="!isConnected">连接大厅后即可发言。</p>
          <p v-else-if="!lobbyChat.length">暂无消息，发一句约战邀请吧。</p>
          <article v-for="msg in lobbyChat" :key="msg.id">
            <b>{{ msg.nickname }}</b> <time class="font-num">{{ formatChatTime(msg.ts) }}</time>
            <p>{{ msg.text }}</p>
          </article>
        </div>
        <div class="net-phrases">
          <button v-for="phrase in QUICK_CHAT_PHRASES" :key="phrase" class="camp-tool" :disabled="!isConnected || isSendingChat" @click="handleSendChat(phrase)">{{ phrase }}</button>
        </div>
        <div class="net-row">
          <input v-model="chatInput" maxlength="100" placeholder="发送约战消息" aria-label="约战消息" :disabled="!isConnected || isSendingChat" @keyup.enter="handleSendChat()" />
          <button class="camp-tool" :disabled="!isConnected || isSendingChat || !chatInput.trim()" @click="handleSendChat()">发送</button>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="net-row room-title">
        <div class="min-w-0">
          <h3 class="truncate" :title="room.roomName">{{ room.roomName || '联机对弈间' }}</h3>
          {{ room.isPublic === false ? '私密' : '公开' }} · <b class="font-num">{{ room.roomCode }}</b>
        </div>
        <button class="camp-tool" @click="copyRoomCode">{{ copiedRoom ? '已复制' : '复制房号' }}</button>
      </div>
      <div class="duel-pair">
        <DuelSeat v-for="{ side, player, status } in slots" :key="side" :side="side" :faction="player?.faction" :lineup="player?.lineup"
          :label="player ? player.nickname + (side === localSide ? '（我）' : '') : sideLabel(side)">
          <span v-if="player" class="seat-status" :data-connected="player.connected"
            :data-ready="room.status === 'lobby' ? player.ready : player.deploymentLocked">{{ status }}</span>
        </DuelSeat>
      </div>
      <button v-if="!isConnected" class="camp-tool w-full" :disabled="isBusy || isConnecting" @click="handleReconnect">
        {{ isBusy || isConnecting ? '重连中…' : '重连并恢复战局' }}
      </button>

      <template v-if="room.status === 'lobby' || room.status === 'deploying'">
        <div class="net-columns net-create net-setup">
          <div v-if="mySlot" class="net-section">
            <div class="net-row">
              <h3>己方阵容</h3>
              <span v-if="room.status === 'deploying'">换阵会解除双方锁阵</span>
              <span v-else>{{ isHost ? '房主' : '客方' }} · {{ sideLabel(mySlot.side) }}</span>
            </div>
            <ArmyPicker :side="mySlot.side" :faction="mySlot.faction" :lineup="mySlot.lineup" :disabled="!isConnected"
              @update:faction="store.updateOnlineRoomSetup({ faction: $event })" @update:lineup="store.updateOnlineRoomSetup({ lineup: $event })" />
          </div>
          <div class="net-section net-rules">
            <template v-if="isHost">
              <h3>对局规则</h3>
              <BalanceChoice :model-value="room.balancePreset" :disabled="!isConnected" @update:model-value="store.updateOnlineRoomSetup({ balancePreset: $event })" />
            </template>
            <p v-if="room.status === 'lobby'">双方就绪后进入布阵。锁阵前，对方看不到你的站位。</p>
            <template v-else>
              <p>点选部队后可调位或互换。双方锁阵后同时亮阵。</p>
              <div class="net-row">
                <button class="camp-tool" @click="store.closeDrawer()">返回棋盘</button>
                <button class="camp-tool" :disabled="store.isLocalDeploymentLocked" @click="store.closeDrawer(); store.openDeploymentHeroDetail()">英雄档案</button>
              </div>
            </template>
          </div>
          <div class="net-orders">
            <template v-if="room.status === 'lobby'">
              <button v-if="mySlot" class="camp-primary" :disabled="!isConnected" @click="store.setOnlineReady(!mySlot.ready)">
                {{ mySlot.ready ? '取消准备' : '准备布阵' }}
              </button>
              <button class="camp-tool" @click="store.leaveOnlineRoom(false)">返回大厅</button>
            </template>
            <template v-else>
              <button v-if="!store.isLocalDeploymentLocked" class="camp-primary" :disabled="!isConnected" @click="store.lockOnlineDeployment()">锁定布阵</button>
              <button v-else class="camp-primary" :disabled="!isConnected" @click="store.unlockOnlineDeployment()">取消锁定</button>
              <button class="camp-tool leave-room" @click="store.returnToHome()">离房回首页</button>
            </template>
          </div>
        </div>
      </template>

      <div v-else class="net-section">
        <p>同步步数 #{{ store.onlineAppliedSeq }}</p>
        <div v-if="store.onlineView.desync" class="net-warning" role="alert">
          <b>双方战局不同步</b>
          <p>第 {{ store.onlineView.desync.seq }} 步 · 本机 {{ store.onlineView.desync.localHash }} ≠ 对手 {{ store.onlineView.desync.peerHash }}</p>
        </div>
        <button v-if="isConnected" class="camp-tool" @click="store.requestOnlineResync()">{{ store.onlineView.desync ? '从服务端重演对齐' : '校准战局' }}</button>
        <button v-if="isConnected && store.battleState.phase === 'active'" class="camp-tool leave-room"
          :disabled="!store.canSurrender || store.isAnimating" @click="store.openSurrenderConfirm()">申请投降</button>
        <button v-if="isConnected && (store.battleState.phase === 'finished' || store.onlineView.rematchRequestedBySide)" class="camp-primary"
          @click="store.requestOnlineRematch()">
          {{ store.onlineView.rematchRequestedBySide && store.onlineView.rematchRequestedBySide !== localSide
            ? '接受重赛邀请' : store.onlineView.rematchRequestedBySide === localSide ? '等待对手确认重赛' : '再来一局' }}
        </button>
        <button class="camp-tool leave-room" @click="store.returnToHome()">离房并返回首页</button>
      </div>
    </template>
  </div>
</template>
