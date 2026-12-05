<script setup lang="ts">
/**
 * 顶部「符札先手序列轨」（极简纯头像行动序 + 结界符札横幅）
 * - 摒弃通用毛玻璃圆胶囊，改为切角玄漆黄铜导轨 + 切角八边漆木肖像札
 * - 直接复用纯代码精雕像素立绘头像（零静态资源，画风 100% 一体化）
 */
import { computed } from 'vue';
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

const store = useBattleStore();
const { isCompactLandscape, isTinyHeight, isTouchMode } = useViewportInput();

const deployPeerSummary = computed(() => {
  const draft = store.onlineDeploymentDraft;
  const localSide = store.onlineLocalSide;
  if (!draft || !localSide) return null;
  const peerSide = localSide === 'left' ? 'right' : 'left';
  const peer = draft[peerSide];
  const meta = PLAYABLE_FACTION_META[peer.faction];
  const variantName = meta[`variant${peer.lineup}Name`];
  return {
    sideLabel: peerSide === 'left' ? '红方' : '蓝方',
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
</script>

<template>
  <header
    class="pointer-events-none absolute left-0 right-0 z-20 flex flex-col items-center select-none"
    :class="isCompactLandscape ? 'top-1 gap-1 px-2' : 'top-2 gap-1.5 px-4'"
  >
    <!-- 当前布阵方与布阵操作 -->
    <div
      v-if="store.isDeploying"
      class="urushi-slip pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 border-[#cfa75b] px-3 py-1.5"
    >
      <div class="flex items-center gap-1.5">
        <span
          class="shrink-0 whitespace-nowrap px-1.5 py-0.5 text-[9.5px]"
          :class="
            store.deploymentSide === 'right'
              ? 'font-display inline-flex items-center justify-center border border-[#6ca6e8]/80 bg-[#143052] font-black text-[#d8ecff]'
              : 'th-hanko'
          "
        >
          {{ store.deploymentSide === 'right' ? '蓝方' : '红方' }}
        </span>
        <span class="font-display text-xs font-black tracking-wider text-[#f5df9e]">
          战术布阵
        </span>
      </div>

      <!-- 对手明牌阵容与锁阵态 -->
      <div
        v-if="deployPeerSummary"
        class="flex items-center gap-1.5 border-l border-[#cfa75b]/35 pl-2 text-[10.5px]"
      >
        <span class="text-[#b8aa96]">对手</span>
        <span class="font-display font-bold text-[#f3ead8]">
          {{ deployPeerSummary.factionName }}·{{ deployPeerSummary.lineup }}（{{ deployPeerSummary.variantName }}）
        </span>
        <span
          class="font-display border px-1.5 py-0.5 text-[9px] font-bold"
          :class="
            deployPeerSummary.locked
              ? 'border-[#54d4a8]/65 bg-[#103428] text-[#9ef5d4]'
              : 'border-[#cfa75b]/45 bg-[#201816] text-[#d9c8a8]'
          "
        >
          {{ deployPeerSummary.locked ? '对手已锁阵 ✓' : '对手布阵中…' }}
        </span>
      </div>

      <!-- 操作引导文案 -->
      <span
        v-if="!isCompactLandscape"
        class="border-l border-[#cfa75b]/30 pl-2 text-[10.5px]"
        :class="store.isLocalDeploymentLocked ? 'text-[#9ef5d4]' : selectedDeployUnitName ? 'text-[#ffe899]' : 'text-[#cabba2]'"
      >
        {{
          store.isLocalDeploymentLocked
            ? '己方阵型已锁定 · 静候对手确认开战'
            : selectedDeployUnitName
              ? `已选「${selectedDeployUnitName}」· 点空地落位或点友军互换`
              : isTouchMode
                ? '轻触部队调位/互换 · 长按查档案'
                : '点选部队调位/互换 · 右键英雄查看档案'
        }}
      </span>

      <!-- 布阵操作按钮组 -->
      <div class="flex items-center gap-1.5 border-l border-[#cfa75b]/30 pl-2">
        <button
          v-if="!store.isTutorialMode"
          type="button"
          class="brass-action-btn font-display px-2 py-0.5 text-[10.5px] text-[#ffe0a3]"
          title="在开战前随时更换己方阵营与 A/B/C 兵营路线"
          @click="store.toggleDrawer(store.isOnlineDeploying ? 'online' : 'settings')"
        >
          更换阵容
        </button>
        <button
          type="button"
          class="brass-action-btn font-display px-2 py-0.5 text-[10.5px] text-[#bfe0ff] disabled:opacity-40"
          :disabled="store.isLocalDeploymentLocked"
          title="查看己方英雄的技能与进阶职业"
          @click="store.openDeploymentHeroDetail()"
        >
          英雄档案
        </button>
        <button
          type="button"
          class="brass-action-btn font-display px-2 py-0.5 text-[10.5px] text-[#e6d6b8] disabled:opacity-40"
          :disabled="store.isLocalDeploymentLocked"
          title="恢复默认经典阵型（保留已选职业）"
          @click="store.resetDeployment()"
        >
          恢复默认
        </button>
        <button
          v-if="!store.isLocalDeploymentLocked"
          type="button"
          class="jade-seal-btn font-display px-2.5 py-0.5 text-[10.5px] font-bold text-[#eafff4]"
          @click="store.confirmDeployment()"
        >
          {{ store.isOnlineDeploying ? '锁定布阵' : store.mode === 'hotseat' && store.deploymentSide === 'left' ? '确认并交给蓝方' : '开始战斗' }}
        </button>
        <button
          v-else
          type="button"
          class="brass-action-btn font-display px-2.5 py-0.5 text-[10.5px] font-bold text-[#ffe29e]"
          @click="store.unlockOnlineDeployment()"
        >
          取消锁定
        </button>
      </div>
    </div>

    <!-- 符札先手序列轨主体 -->
    <div v-else class="relative flex max-w-full items-center">
      <!-- 左右两端装饰黄铜箭簇 -->
      <svg
        viewBox="0 0 14 34"
        class="shrink-0"
        :class="isTinyHeight ? 'h-[28px] w-2.5' : 'h-[34px] w-3.5'"
        fill="none"
      >
        <path d="M14 1H7L1 17L7 33H14" fill="#141016" stroke="#99763a" stroke-width="1.2" />
        <path d="M11 17L7 13L3 17L7 21Z" fill="#cfa75b" />
      </svg>

      <div
        class="urushi-slip touch-scroll-x pointer-events-auto relative flex max-w-full items-center overflow-x-auto border-x-0"
        :class="isTinyHeight ? 'gap-1 px-1.5 py-1' : 'gap-1.5 px-2.5 py-1.5'"
      >
        <!-- 贯穿队列背后的古金先手丝线 -->
        <div
          class="pointer-events-none absolute inset-x-3 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-[#cfa75b]/55 via-[#99763a]/30 to-transparent"
        />

        <button
          v-for="item in store.turnStripUnits.slice(0, 12)"
          :key="item.unit.id"
          class="group relative z-10 flex shrink-0 flex-col items-center transition-transform duration-150 hover:-translate-y-0.5"
          :title="`${item.unit.name}${item.unit.kind === 'hero' ? ` Lv.${item.unit.level}` : ` ×${item.unit.count}`}${item.unit.roundMoraleState === 'good' ? ' · 高士气（先手梯队 / 伤害+25%）' : item.unit.roundMoraleState === 'bad' ? ' · 低士气（末位梯队 / 伤害-20%）' : ''}${item.isWaiting ? '（等待中）' : ''} · ${isTouchMode ? '轻触查看详情' : '点击或右击查看详情'}`"
          @click="store.openUnitDetail(item.unit.id, { x: $event.clientX, y: $event.clientY })"
          @contextmenu.prevent.stop="store.openUnitDetail(item.unit.id, { x: $event.clientX, y: $event.clientY })"
        >
          <!-- 当前行动者顶部古金倒三角冠饰 -->
          <svg
            v-if="item.isCurrent"
            viewBox="0 0 12 6"
            class="mb-0.5 h-1.5 w-3 drop-shadow-[0_0_4px_rgba(245,223,158,0.8)]"
            fill="none"
          >
            <path d="M1 0.5H11L6 5.5Z" fill="#f5df9e" />
          </svg>

          <!-- 切角漆木头像札 -->
          <div
            class="enamel-crest relative flex items-center justify-center overflow-hidden border transition"
            :class="[
              item.isCurrent
                ? isTinyHeight
                  ? 'h-8 w-8 border-[#f5df9e] bg-[#2a1f24] shadow-[0_0_10px_rgba(245,223,158,0.45)]'
                  : 'h-10 w-10 border-[#f5df9e] bg-[#2a1f24] shadow-[0_0_12px_rgba(245,223,158,0.45)]'
                : isTinyHeight
                  ? 'h-7 w-7 border-[#99763a]/75 bg-[#151118]'
                  : 'h-8 w-8 border-[#99763a]/75 bg-[#151118] group-hover:border-[#f5df9e]',
              item.isWaiting ? 'opacity-65' : '',
            ]"
          >
            <img
              :src="getVoxelAvatarDataUrl(resolveUnitDisplayBlueprintId(item.unit), item.isCurrent ? 40 : 32)"
              :alt="item.unit.name"
              class="h-full w-full object-cover"
              :class="[
                hasCustomAvatar(resolveUnitDisplayBlueprintId(item.unit)) ? 'hd-avatar-art' : 'pixel-art',
                item.unit.isIllusion ? 'opacity-72' : '',
              ]"
              :style="item.unit.isIllusion ? { filter: 'blur(0.65px) drop-shadow(0 0 4px rgba(72, 240, 255, 0.75))' } : undefined"
            />
            <!-- 底端阵营朱砂/青金珐琅细条（召唤/幻象/复生单位在左侧附加对应身份色小点标识） -->
            <span
              class="absolute inset-x-0 bottom-0 h-[3px]"
              :style="{ backgroundColor: item.unit.side === 'left' ? '#c93647' : '#568fd6' }"
            />
            <span
              v-if="getSummonTheme(item.unit)"
              class="absolute bottom-[3px] inset-x-0 h-[2px]"
              :style="{ background: getSummonTheme(item.unit)!.hpGradient }"
            />
            <!-- 等待态右上角极小靛蓝「待」字微印 -->
            <span
              v-if="item.isWaiting"
              class="font-display absolute right-0 top-0 bg-[#13223b]/92 px-0.5 text-[7.5px] leading-tight text-[#9ac8ff]"
            >
              待
            </span>
            <!-- 正统 HoMM4 回合士气梯队左上角微印（昂=先手+25% / 沮=后手-20%） -->
            <span
              v-if="item.unit.roundMoraleState === 'good'"
              class="font-display absolute left-0 top-0 bg-[#3a2a0a]/92 px-0.5 text-[7.5px] leading-tight text-[#ffe466]"
            >
              昂
            </span>
            <span
              v-else-if="item.unit.roundMoraleState === 'bad'"
              class="font-display absolute left-0 top-0 bg-[#2a1638]/92 px-0.5 text-[7.5px] leading-tight text-[#d2b3ff]"
            >
              沮
            </span>
          </div>
        </button>
      </div>

      <svg
        viewBox="0 0 14 34"
        class="shrink-0 -scale-x-100"
        :class="isTinyHeight ? 'h-[28px] w-2.5' : 'h-[34px] w-3.5'"
        fill="none"
      >
        <path d="M14 1H7L1 17L7 33H14" fill="#141016" stroke="#99763a" stroke-width="1.2" />
        <path d="M11 17L7 13L3 17L7 21Z" fill="#cfa75b" />
      </svg>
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

    <!-- 施法 / 符卡瞄准态令条（触控模式下底部已有专属确认栏，此处仅在非触控或未锁定目标时精简展示） -->
    <div
      v-if="(store.selectedSpellId || store.declaringSpellCard) && (!isTouchMode || store.windmillCenter)"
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
        取消（右击）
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
