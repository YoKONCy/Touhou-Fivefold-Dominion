<script setup lang="ts">
import { battlefieldViewer, hasPhysicalShot } from '@core/spells/orderTech';
import BattleMeter from './BattleMeter.vue';
import { resolveUnitSummonKind } from '@core/types';
import UnitShieldBar from '@ui/components/UnitShieldBar.vue';
/** 指令栏与战场情报，鼠标和触控共用战斗预估结果。 */
import { computed, ref, watch } from 'vue';
import { ALIGNMENT_META } from '@core/alignment';
import { BOULDER_THROW_TITLE, formatBattleSpellTitle } from '@core/spells/titles';
import { isRangedSealed } from '@core/combat/actionRestrictions';
import {
  getEffectiveSpellManaCost,
  getEffectiveSpellRange,
  previewSpellSummonForecast,
} from '@core/combatEngine';
import { computeUnitStats } from '@core/modifiers';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { getSpellIconDataUrl } from '@renderer/spellIcons';
import {
  getVoxelAvatarDataUrl,
  hasCustomAvatar,
  resolveUnitDisplayBlueprintId,
} from '@renderer/voxelSprites';
import { useBattleStore } from '@ui/battleStore';
import { formatUnitRange } from '@ui/semanticFormat';
import HudHoverTooltip from '@ui/components/HudHoverTooltip.vue';
import CommandHorizon from './CommandHorizon.vue';
import CommandSeal from './CommandSeal.vue';
import HudTool from './HudTool.vue';
import PixelBadgeIcon from '@ui/components/PixelBadgeIcon.vue';
import RichSemanticText from '@ui/components/RichSemanticText.vue';
import TierBadgeIcon from '@ui/components/TierBadgeIcon.vue';
import { useViewportInput } from '@ui/composables/useViewportInput';
import { buildUnitSpecialtyBadges, buildUnitStatusBadges } from '@ui/hudMetadata';
import { compactBattleMessage } from '@ui/metadata/spellsAndStats';

const store = useBattleStore();
const {
  isTouchMode,
  isTinyHeight,
  canCollapseSidebar,
  sidebarCollapsed,
  sidebarWidthPx,
  toggleSidebarCollapsed,
} = useViewportInput();

const isHeroActing = computed(
  () => Boolean(store.activeUnit && store.activeUnit.kind === 'hero' && store.isHumanTurn),
);

const canOpenSpellbook = computed(() =>
  Boolean(
    store.activeUnit &&
      store.isHumanTurn &&
      !store.activeUnit?.encoreNoCast && !store.battleState.pendingPostSpellActionUnitId &&
      !store.activeUnit.isIllusion &&
      (store.activeUnit.kind === 'hero' || store.activeUnit.knownSpellIds.length > 0),
  ),
);

const spellCardReady = computed(() => {
  const u = store.activeUnit;
  if (store.activeCastingRestriction) return false;
  if (!u || u.isIllusion || u.kind !== 'hero' || !u.signatureSpellCardId) return false;
  const card = TOUHOU_CATALOG.spellCards[u.signatureSpellCardId];
  if (!card) return false;
  return (u.mana ?? 0) >= card.manaCost && (u.spellCardCharge ?? 0) >= card.chargeCost;
});

const totalPotionCharges = computed(() => {
  const u = store.activeUnit;
  if (!u || u.kind !== 'hero') return 0;
  return u.potions.reduce((sum, p) => sum + p.charges, 0);
});

const heroUsedPotionThisRound = computed(() => {
  const u = store.activeUnit;
  return Boolean(u && u.kind === 'hero' && u.hasUsedPotionThisRound);
});

const statusWord = computed(() => {
  if (store.battleState.phase === 'finished') return '战局终结';
  if (store.isDeploying) return store.isLocalDeploymentLocked ? '已锁阵型' : '战术布阵';
  if (!store.activeUnit) return '';
  if (store.mode === 'online') {
    if (store.onlineView.transportState === 'reconnecting') return '正在重连';
    if (store.onlineView.transportState !== 'connected') return '网络断开';
    if (store.isOnlinePendingAck) return '指令同步';
    if (!store.isHumanTurn) return '对手思考';
  } else if (!store.isHumanTurn) {
    return '敌阵演算';
  }
  if (store.activePeaceRestriction) return '镇魂中';
  if (store.activeCastingRestriction) return '全场禁法';
  if (store.declaringSpellCard) return '符卡瞄准';
  if (store.areaRangedAimMode) return store.activeUnit?.abilities.cannonMinRange ? '破魔炮击' : '投岩瞄空';
  if (store.selectedSpell?.targetType === 'hex_path') return '拖动布界';
  if (store.selectedSpellId) return '术式选点';
  if (store.canToggleAttackMode && store.effectiveAttackMode === 'melee') return '近战模式';
  return '静候指令';
});

const attackModeTitle = computed(() => {
  if (store.activePeaceRestriction) return store.activePeaceRestriction.reason;
  if (store.rangedBlockedReason) {
    return `${store.rangedBlockedReason}（当前无法切回远程）`;
  }
  return store.effectiveAttackMode === 'melee'
    ? '当前：近战突击（点击或按 M 切回远程射击）'
    : '当前：远程射击（点击或按 M 切换近战突击）';
});

/** 当前激活的法术瞄准信息条（含有效消耗与射程） */
const activeTargetingBanner = computed(() => {
  void store.stateVersion;
  const act = store.activeUnit;
  if (!act) return null;
  if (store.declaringSpellCard && act.signatureSpellCardId) {
    const card = TOUHOU_CATALOG.spellCards[act.signatureSpellCardId];
    if (card) {
      return {
        title: `符卡 · ${formatBattleSpellTitle(card)}`,
        meta: `${card.manaCost} MP · ${card.lineWidth === 2 ? '宽 2 格 × 长' : '直线'} ${card.lineLength ?? 14} 格`,
        iconUrl: null as string | null,
        accent: '#f5df9e',
      };
    }
  }
  if (store.areaRangedAimMode && act.abilities.areaRanged) {
    return {
      title: store.activeUnit?.abilities.cannonMinRange ? '破魔炮击' : formatBattleSpellTitle(BOULDER_THROW_TITLE),
      meta: `${act.abilities.cannonMinRange ? '内圈全伤 · 外圈六成' : '2 环全员 100% 物伤'} · 敌我不分 · 弹药 ${act.ammo}/${act.maxAmmo}`,
      iconUrl: null as string | null,
      accent: '#ffbc73',
    };
  }
  if (store.selectedSpell) {
    const sp = store.selectedSpell;
    const cost = getEffectiveSpellManaCost(store.battleState, act, sp);
    const range = getEffectiveSpellRange(store.battleState, act, sp);
    const forecast = previewSpellSummonForecast(store.battleState, act, sp, TOUHOU_CATALOG);
    return {
      title: formatBattleSpellTitle(sp),
      meta: `${cost} MP · ${range > 0 ? `射程 ${range} 格` : '全图施放'}${sp.ignoreLos ? ' · 无视视线' : ''}${forecast ? ` · ${forecast.shortLabel}` : ''}`,
      iconUrl: getSpellIconDataUrl(sp.id),
      accent: '#cfa8ff',
    };
  }
  return null;
});

/** 下方信息区展示的主单位：鼠标悬停任意单位时即时切过去，布阵期优先跟随选中调位部队，否则回到当前行动单位 */
const displayUnit = computed(() => {
  void store.stateVersion;
  if (store.isDeploying) {
    if (store.hoveredUnit) return store.hoveredUnit;
    if (store.selectedDeployUnitId && store.battleState.units[store.selectedDeployUnitId]) {
      return store.battleState.units[store.selectedDeployUnitId];
    }
    return store.inspectedUnit ?? store.activeUnit;
  }
  return store.hoveredUnit ?? store.activeUnit;
});

const displayUnitRelation = computed(() => {
  const u = displayUnit.value;
  if (!u) return '';
  if (store.isDeploying) {
    if (store.rehearsal && u.side !== store.deploymentSide) return '敌方部队';
    if (u.id === store.selectedDeployUnitId) return '准备调位';
    return u.kind === 'hero' ? '己方主将' : '布阵部队';
  }
  if (u.id === store.activeUnit?.id) return '当前行动';
  const viewer = store.mode === 'online' && store.onlineLocalSide ? store.onlineLocalSide : battlefieldViewer(store.battleState);
  return u.side === viewer ? '友军' : '敌军';
});

const displayStats = computed(() => {
  void store.stateVersion;
  const u = displayUnit.value;
  if (!u) return null;
  return computeUnitStats(u, store.battleState, TOUHOU_CATALOG);
});

const quickStats = computed(() => {
  const u = displayUnit.value;
  const s = displayStats.value;
  if (!u || !s) return [];
  return [
    { icon: 'atk', label: '攻击', value: s.attack, color: '#f8b59a' },
    { icon: 'def', label: '防御', value: s.defense, color: '#a8d6ff' },
    { icon: 'dmg', label: '伤害', value: s.minDamage === s.maxDamage ? s.minDamage : s.minDamage + '–' + s.maxDamage, color: '#ffdb90' },
    { icon: u.abilities.flying ? 'spd_fly' : 'spd_ground', label: u.abilities.flying ? '飞行' : '移动', value: s.speed, color: '#92e5c5' },
    { icon: 'range', label: '射程', value: formatUnitRange(u, s.range, '近战'), color: hasPhysicalShot(u) && !isRangedSealed(u) ? '#b0d8ff' : '#c5b69e' },
    { icon: 'graze', label: '擦弹', value: Math.round(s.grazeChance * 100) + '%', color: '#9de5e8' },
  ] as const;
});

const displayCreatureDef = computed(() => {
  const u = displayUnit.value;
  if (!u || u.kind !== 'creature') return null;
  return TOUHOU_CATALOG.creatures[u.defId] ?? null;
});

const displayAlignMeta = computed(() =>
  displayUnit.value ? ALIGNMENT_META[displayUnit.value.alignment] : null,
);

const displayPortraitUrl = computed(() => {
  void store.stateVersion;
  const u = displayUnit.value;
  if (!u) return '';
  return getVoxelAvatarDataUrl(resolveUnitDisplayBlueprintId(u), 56);
});

const displaySpecialties = computed(() => {
  void store.stateVersion;
  const u = displayUnit.value;
  if (!u) return [];
  return buildUnitSpecialtyBadges(u).slice(0, 5);
});

const displayStatusBadges = computed(() => {
  void store.stateVersion;
  const u = displayUnit.value;
  if (!u) return [];
  return buildUnitStatusBadges(u, store.battleState).slice(0, 8);
});

const badgeTip = ref<{ id: string; x: number; y: number; pinned: boolean; anchor: HTMLElement } | null>(null);
const badgePayload = computed(() => {
  if (!badgeTip.value) return null;
  const id = badgeTip.value.id;
  const badge = displaySpecialties.value.find((item) => item.id === id)
    ?? displayStatusBadges.value.find((item) => item.id === id);
  return badge?.tooltip;
});

function showBadgeTip(id: string, event: Event, pin = false): void {
  if (!pin && (isTouchMode.value || badgeTip.value?.pinned)) return;
  if (pin && badgeTip.value?.pinned && badgeTip.value.id === id) {
    badgeTip.value = null;
    return;
  }
  const anchor = event.currentTarget as HTMLElement;
  const rect = anchor.getBoundingClientRect();
  badgeTip.value = { id, x: rect.left, y: rect.top + rect.height / 2, pinned: pin, anchor };
}

function hideBadgeTip(): void {
  if (!badgeTip.value?.pinned) badgeTip.value = null;
}

watch([() => displayUnit.value?.id, sidebarCollapsed, () => store.activeDrawer, () => store.detailModal], () => {
  badgeTip.value = null;
});
watch(badgePayload, (payload) => {
  if (!payload) badgeTip.value = null;
});

/** 交锋预测上下文（《圣女战旗》式双栏对比） */
const atkCtx = computed(() => store.hoverAttackContext);
const spellCtx = computed(() => store.hoverSpellContext);
const areaRangedCtx = computed(() => store.hoverAreaRangedPreview);

const atkAvatarLeft = computed(() =>
  atkCtx.value ? getVoxelAvatarDataUrl(resolveUnitDisplayBlueprintId(atkCtx.value.attacker), 36) : '',
);
const atkAvatarRight = computed(() =>
  atkCtx.value ? getVoxelAvatarDataUrl(resolveUnitDisplayBlueprintId(atkCtx.value.defender), 36) : '',
);
const retaliationGuard = computed(() => {
  const ctx = atkCtx.value;
  const id = ctx?.preview.retaliationTargetId;
  return ctx?.preview.willRetaliate && id && id !== ctx.attacker.id ? store.battleState.units[id] : null;
});

const attackKind = computed(() => {
  const p = atkCtx.value?.preview;
  if (!p?.valid) return '';
  if (!p.isRanged) return p.isLongWeaponPoke ? '长手' : '近战';
  return p.rangedPenaltyTier === 'full' ? '远射' : p.rangedPenaltyTier === 'half' ? '远射 ½' : '远射 ¼';
});

const exchangeModeLabel = computed(() => {
  const p = atkCtx.value?.preview;
  if (!p || !p.willRetaliate) return '';
  if (p.exchangeMode === 'attacker_first') return '攻方先手';
  if (p.exchangeMode === 'defender_first') return '守方先手';
  return '同时反击';
});

/** 鼠标悬停空地/障碍格时的地形战术情报 */
const showTerrainCard = computed(() => Boolean(store.hoveredTile && store.hoveredTileInfo && !store.hoveredUnit));

/** 贴底最新 2 条精简战报 */
const miniLogs = computed(() => {
  void store.stateVersion;
  return store.battleState.actionLog.slice(-2).reverse().map(compactBattleMessage);
});

function inspectDisplayUnit(e: MouseEvent): void {
  const u = displayUnit.value;
  if (!u) return;
  store.openUnitDetail(u.id, { x: Math.max(40, e.clientX - 420), y: Math.max(60, e.clientY - 220) });
}
function handleReturnHomeClick(): void {
  // 联机对局进行中避免误触直接退房，先展开联机对弈间确认离开或申请投降
  if (store.mode === 'online' && store.battleState.phase === 'active') {
    store.toggleDrawer('online');
    return;
  }
  store.returnToHome();
}
</script>

<template>
  <!-- 移动端紧凑横屏折叠态：右侧边缘悬浮展开把手，释放 100% 棋盘视野 -->
  <button
    v-if="canCollapseSidebar && sidebarCollapsed"
    class="urushi-slip fixed right-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-1.5 border-r-0 px-1.5 py-3 text-[#f5df9e] shadow-[-6px_0_20px_rgba(0,0,0,0.8)] select-none"
    style="margin-right: env(safe-area-inset-right, 0px);"
    title="展开右侧战术指令栏"
    @click="toggleSidebarCollapsed()"
  >
    <span
      v-if="spellCardReady"
      class="h-2 w-2 rounded-full bg-[#ffe46b] shadow-[0_0_8px_#ffe46b]"
    />
    <span class="font-display text-[10px] font-bold leading-tight">◂</span>
    <span class="font-display text-[10px] font-bold leading-tight [writing-mode:vertical-rl]">
      指令栏
    </span>
    <span class="font-num text-[9px] text-[#cbb898]">{{ store.battleState.round }}巡</span>
  </button>

  <aside
    v-else
    class="command-panel relative z-30 flex h-full shrink-0 flex-col justify-between overflow-hidden select-none"
    :style="{ width: `${sidebarWidthPx}px` }"
  >
    <div class="command-head shrink-0">
      <div class="round-title" :class="{ moon: !store.springScene }">
        <CommandHorizon />
        <div class="round-label font-display">
          <b class="font-num">{{ store.battleState.round }}</b>巡
        </div>
        <div class="round-actor">
          <strong class="font-display">{{ store.activeUnit?.name ?? '战局' }}</strong>
          <span :title="store.activePeaceRestriction?.reason">
            {{ store.rehearsal ? (store.rehearsal.phase === 'night' ? '夜演' : '昼演') : store.mode === 'online' ? '联机' : store.mode === 'tutorial' ? '教程' : store.mode === 'vs_ai' ? '人机' : '热座' }} · {{ statusWord }}
          </span>
        </div>
        <button v-if="canCollapseSidebar" title="折叠指令栏" class="fold-hud" @click="toggleSidebarCollapsed()">»</button>
      </div>

      <!-- 只列出行动者具备的指令。悬停其他角色时不改变指令位置。 -->
      <div class="battle-orders font-display" role="group" aria-label="行动指令">
        <button
          v-if="store.canToggleAttackMode"
          :disabled="store.isAnimating || Boolean(store.rangedBlockedReason || store.activePeaceRestriction)"
          :title="attackModeTitle"
          @click="store.toggleAttackMode()"
        >
          <CommandSeal :glyph="store.effectiveAttackMode === 'melee' ? 'melee' : 'ranged'" />
          {{ store.activePeaceRestriction ? '禁攻' : store.effectiveAttackMode === 'melee' ? '近战' : '远程' }}
          <small v-if="!store.rangedBlockedReason && !store.activePeaceRestriction">⇄</small>
        </button>
        <button
          v-if="store.activeUnit?.abilities.areaRanged && !canOpenSpellbook"
          :aria-pressed="store.areaRangedAimMode"
          :disabled="store.isAnimating || !store.canAreaRangedAim"
          :title="store.activePeaceRestriction?.reason ?? store.rangedBlockedReason ?? (store.activeUnit.abilities.cannonMinRange ? '选择敌军，再选迎炮一侧的落点' : '开启后可瞄准全图任意格，包括移动范围内空地')"
          @click="store.toggleAreaRangedAimMode()"
        >
          <CommandSeal glyph="aim" />
          {{ store.areaRangedAimMode ? '取消' : store.activeUnit.abilities.cannonMinRange ? '炮击' : '投岩' }}
        </button>
        <button
          v-else-if="store.activeUnit && (store.activeUnit.kind === 'hero' || store.activeUnit.knownSpellIds.length > 0)"
          :aria-pressed="store.activeDrawer === 'spells' || Boolean(store.selectedSpellId)"
          :disabled="!canOpenSpellbook || store.isAnimating"
          :title="store.activeCastingRestriction?.reason ?? (store.battleState.pendingPostSpellActionUnitId ? '本次行动已施法' : '展开魔导折本与专属术式')"
          @click="store.toggleDrawer('spells')"
        >
          <CommandSeal glyph="spell" />
          魔导
          <small v-if="spellCardReady" class="card-ready">符</small>
        </button>
        <button
          :disabled="!store.isHumanTurn || store.isAnimating || Boolean(store.battleState.pendingOniThrow)"
          :title="store.battleState.pendingPostSpellActionUnitId ? '放弃施法后的移动或攻击' : '防御姿态 (+35% 防御)'"
          @click="store.defendTurn()"
        >
          <CommandSeal :glyph="store.battleState.pendingPostSpellActionUnitId ? 'finish' : 'guard'" />
          {{ store.battleState.pendingPostSpellActionUnitId ? '结束' : '防御' }}
        </button>
        <button
          :disabled="!store.isHumanTurn || store.isAnimating || Boolean(store.activeUnit?.hasWaitedThisRound || store.battleState.controlledPuppetId || store.battleState.pendingOniThrow || store.battleState.pendingPostSpellActionUnitId)"
          title="等待至本巡末尾行动"
          @click="store.waitTurn()"
        >
          <CommandSeal glyph="wait" />
          等待
        </button>
        <button
          v-if="store.activeUnit?.kind === 'hero'"
          :aria-pressed="store.activeDrawer === 'potions'"
          :disabled="!isHeroActing || store.activeUnit.encoreNoCast || store.isAnimating || totalPotionCharges <= 0 || heroUsedPotionThisRound"
          :title="heroUsedPotionThisRound ? '本回合已饮用秘药' : '饮用秘药不消耗行动，每回合限一次'"
          @click="store.toggleDrawer('potions')"
        >
          <CommandSeal glyph="potion" />
          秘药
          <small class="font-num">{{ heroUsedPotionThisRound ? '✓' : totalPotionCharges }}</small>
        </button>
      </div>

      <!-- 施法 / 符卡瞄准态快捷取消横条 -->
      <div
        v-if="activeTargetingBanner"
        class="aim-line flex items-center justify-between gap-1.5 px-2 py-1"
      >
        <div class="flex min-w-0 items-center gap-1.5">
          <img
            v-if="activeTargetingBanner.iconUrl"
            :src="activeTargetingBanner.iconUrl"
            alt=""
            class="pixel-art h-5 w-5 shrink-0 border border-[#b488ff]/50 bg-[#120b1c]"
          />
          <div class="min-w-0">
            <div
              class="font-display truncate text-[10.5px] font-bold leading-tight"
              :style="{ color: activeTargetingBanner.accent }"
            >
              {{ activeTargetingBanner.title }}
            </div>
            <div class="font-num text-[10px] leading-snug text-[#d5c1e6]">
              <RichSemanticText :text="activeTargetingBanner.meta" :show-inline-icons="false" />
            </div>
          </div>
        </div>
        <button
          class="shrink-0 border border-[#d66d7e]/60 bg-[#36111a] px-1.5 py-0.5 text-[9.5px] text-[#ffd1d9] transition hover:border-[#ffa3b2]"
          title="取消施法 (Esc / 右键)"
          @click="store.clearTargeting()"
        >
          取消
        </button>
      </div>
    </div>

    <div class="ink-divider" aria-hidden="true"><i /></div>

    <!-- ==================== 下半区：战术信息区（悬停情报 + 双栏交锋/施法预测） ==================== -->
    <div
      class="sidebar-info-scroll touch-scroll flex min-h-0 flex-1 flex-col overflow-y-auto"
      :class="isTinyHeight ? 'gap-1.5' : 'gap-2'"
    >
      <section v-if="areaRangedCtx" class="forecast">
        <div v-if="!areaRangedCtx.valid" class="foiled">
          <RichSemanticText :text="areaRangedCtx.reason || '无法瞄准'" :show-inline-icons="false" />
        </div>
        <template v-else>
          <div class="forecast-head">
            <span>{{ store.activeUnit?.abilities.cannonMinRange ? '破魔炮击' : '投岩' }}
              {{ areaRangedCtx.rangedPenaltyTier === 'full' ? '' : areaRangedCtx.rangedPenaltyTier === 'half' ? '½' : '¼' }}
            </span>
            <span>{{ areaRangedCtx.targets.length ? '波及 ' + areaRangedCtx.targets.length + ' 队' : '空地' }}</span>
          </div>
          <div v-for="t in areaRangedCtx.targets" :key="t.unitId" class="forecast-row" :class="{ friendly: t.isFriendly }">
            <span>{{ t.isFriendly ? '友军 · ' : '' }}{{ t.unitName }}</span>
            <b class="font-num">{{ t.minDamage }}–{{ t.maxDamage }}</b>
          </div>
        </template>
      </section>

      <section v-else-if="spellCtx" class="forecast">
        <div class="forecast-head">
          <span>{{ spellCtx.targetUnit?.name || formatBattleSpellTitle(spellCtx.spell) }}</span>
          <span>{{ spellCtx.effRange > 0 ? spellCtx.distance + '/' + spellCtx.effRange + ' 格' : '全图' }}</span>
        </div>
        <div v-if="!spellCtx.canCast" class="foiled">
          <RichSemanticText :text="spellCtx.reason || spellCtx.shortLabel" :show-inline-icons="false" />
        </div>
        <template v-else>
          <RichSemanticText v-if="spellCtx.forecastDetail" :text="spellCtx.forecastDetail" :show-inline-icons="false" />
          <div v-if="isTouchMode || !spellCtx.forecastDetail" class="text-[#a6e9bb]">{{ isTouchMode ? '再触或点确认施放' : '可施放' }}</div>
        </template>
      </section>

      <section v-else-if="atkCtx" class="forecast">
        <div v-if="!atkCtx.preview.valid" class="foiled">
          <RichSemanticText :text="atkCtx.preview.reason || atkCtx.preview.blockedLabel || '无法攻击'" :show-inline-icons="false" />
        </div>
        <template v-else>
          <div class="forecast-head">
            <span>{{ atkCtx.isCurrentTurnAttacker ? '交锋' : '试算' }} · {{ attackKind }}</span>
            <span>{{ exchangeModeLabel }}</span>
          </div>
          <div v-if="!atkCtx.preview.isRanged && atkCtx.preview.rangedBlockReason" class="text-[#ffc395]">
            <RichSemanticText :text="atkCtx.preview.rangedBlockReason" :show-inline-icons="false" />，已切近战
          </div>
        </template>

        <!-- 双栏攻守对称预测（有伤害推演数据时展示） -->
        <div
          v-if="atkCtx.preview.valid"
          class="exchange-grid mt-1.5 grid grid-cols-2 gap-1.5"
        >
          <!-- 各列都只展示该单位承受的伤害与减员。 -->
          <div class="exchange-team" :data-side="atkCtx.attacker.side">
            <div class="flex items-center gap-1">
              <img
                :src="atkAvatarLeft"
                alt=""
                class="h-5 w-5 shrink-0 border border-[#d44252]/70 bg-[#0d0a10] object-cover"
                :class="hasCustomAvatar(resolveUnitDisplayBlueprintId(atkCtx.attacker)) ? 'hd-avatar-art' : 'pixel-art'"
              />
              <span class="font-display truncate text-[9.5px] text-[#e6d3b3]">
                {{ atkCtx.attacker.name }}
              </span>
            </div>
            <div class="exchange-label">受到反击</div>
            <b v-if="atkCtx.preview.willRetaliate && !retaliationGuard" class="font-num text-[#ffaba4]">
              {{ atkCtx.preview.retaliationMinDamage }}–{{ atkCtx.preview.retaliationMaxDamage }}
            </b>
            <b v-else class="text-[#98e2c3]">{{ retaliationGuard ? '前卫替伤' : '无反击' }}</b>
            <div v-if="atkCtx.attacker.kind === 'creature'" class="exchange-loss">
              减员
              <template v-if="atkCtx.preview.willRetaliate && !retaliationGuard">{{ atkCtx.preview.retaliationMinKills }}–{{ atkCtx.preview.retaliationMaxKills }}</template>
              <template v-else>0</template>
            </div>
          </div>

          <!-- 受击目标 -->
          <div class="exchange-team" :data-side="atkCtx.defender.side">
            <div class="flex items-center gap-1">
              <img
                :src="atkAvatarRight"
                alt=""
                class="h-5 w-5 shrink-0 border border-[#5e9ae0]/70 bg-[#0d0a10] object-cover"
                :class="hasCustomAvatar(resolveUnitDisplayBlueprintId(atkCtx.defender)) ? 'hd-avatar-art' : 'pixel-art'"
              />
              <span class="font-display truncate text-[9.5px] text-[#c7d8ee]">
                {{ atkCtx.defender.name }}
              </span>
            </div>
            <div class="exchange-label">受到伤害</div>
            <b class="font-num text-[#ffe39a]">
              {{ atkCtx.preview.expectedMinDamage }}–{{ atkCtx.preview.expectedMaxDamage }}
            </b>
            <div v-if="atkCtx.defender.kind === 'creature'" class="exchange-loss">
              减员 {{ atkCtx.preview.expectedMinKills }}–{{ atkCtx.preview.expectedMaxKills }}
            </div>
          </div>
          <div v-if="retaliationGuard" class="col-span-2 flex items-center gap-1.5 border border-[#99763a]/40 bg-[#140f17] p-1.5">
            <img
              :src="getVoxelAvatarDataUrl(resolveUnitDisplayBlueprintId(retaliationGuard), 36)"
              alt=""
              class="h-5 w-5 shrink-0 object-cover"
              :class="hasCustomAvatar(resolveUnitDisplayBlueprintId(retaliationGuard)) ? 'hd-avatar-art' : 'pixel-art'"
            />
            <div>
              <div class="font-display text-[#e6d3b3]">{{ retaliationGuard.name }} · 替伤 {{ atkCtx.preview.retaliationMinDamage }}–{{ atkCtx.preview.retaliationMaxDamage }}</div>
              <div v-if="retaliationGuard.kind === 'creature'" class="font-num text-[9.5px] text-[#f0a5ad]">
                受反击折损 {{ atkCtx.preview.retaliationMinKills }}–{{ atkCtx.preview.retaliationMaxKills }}
              </div>
            </div>
          </div>
        </div>

        <div v-if="atkCtx.preview.valid" class="forecast-notes">
          <span
            v-if="atkCtx.preview.isRanged && atkCtx.preview.targetGrazeChance > 0"
            class="font-num border border-[#62d6ff]/45 bg-[#0f2430] px-1 py-px text-[#9eeaff]"
          >
            擦弹 {{ Math.round(atkCtx.preview.targetGrazeChance * 100) }}%
          </span>
          <span
            v-if="atkCtx.preview.highGroundBonus"
            class="border border-[#e08a58]/60 bg-[#361b12] px-1 py-px text-[#ffc8a6]"
          >
            敌处高台 -25%
          </span>
          <span
            v-for="(note, nIdx) in atkCtx.preview.notes.slice(0, 3)"
            :key="nIdx"
            class="border border-[#78654b]/40 bg-[#17121a] px-1 py-px text-[#bca98c]"
          >
            <RichSemanticText :text="compactBattleMessage(note)" :show-inline-icons="false" />
          </span>
        </div>
      </section>

      <!-- 保持肖像与生命读数的起始位置固定，交锋详情排在其后。 -->
      <section v-if="displayUnit && displayStats" class="unit-sheet" :data-side="displayUnit.side">
        <div class="sheet-heading font-display">
          <span>{{ displayUnitRelation }}</span>
          <button @click="inspectDisplayUnit" :title="'查看' + displayUnit.name + '完整档案'">档案</button>
        </div>

        <div class="sheet-profile flex items-center">
          <button
            class="unit-portrait shrink-0"
            :title="'查看' + displayUnit.name + '完整档案'"
            @click="inspectDisplayUnit"
          >
            <img
              v-if="displayPortraitUrl"
              :src="displayPortraitUrl"
              :alt="displayUnit.name"
              class="h-full w-full object-cover"
              :class="hasCustomAvatar(resolveUnitDisplayBlueprintId(displayUnit)) ? 'hd-avatar-art' : 'pixel-art'"
            />
          </button>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <div class="sheet-name font-display font-black text-[#f5ecd6]">
                {{ displayUnit.name }}
              </div>
              <TierBadgeIcon
                v-if="displayUnit.kind === 'creature'"
                :tier="displayCreatureDef?.tier ?? 1"
                size="xs"
              />
              <span
                v-else
                class="font-num shrink-0 border border-[#f0c34a]/65 bg-[#362510] px-1 py-px text-[9px] font-bold text-[#ffe699]"
              >
                Lv.{{ displayUnit.level ?? 1 }}
              </span>
            </div>

            <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-[9.5px]">
              <span v-if="displayAlignMeta" :style="{ color: displayAlignMeta.textColor }">
                {{ displayAlignMeta.factionName }}
              </span>
              <span class="font-num text-[#a99b87]">
                {{ displayUnit.footprint.replace('x', '×') }}
              </span>
              <span
                v-if="displayUnit.kind === 'creature'"
                class="font-num font-bold text-[#f5df9e]"
              >
                ×{{ displayUnit.count }} 兵
              </span>
              <span v-else-if="displayUnit.status === 'knocked_out'" class="text-[#e06a78]">
                倒地
              </span>
            </div>
          </div>
        </div>

        <!-- HP / MP / 弹药 / 符卡充能进度条 -->
        <div class="sheet-vitals mt-2 space-y-1">
          <BattleMeter
            kind="hp"
            :label="displayUnit.kind === 'hero' ? '生命' : '队首生命'"
            :value="displayUnit.currentHp"
            :max="displayStats.maxHp"
            :summon="resolveUnitSummonKind(displayUnit)"
          />
          <UnitShieldBar :unit="displayUnit" />
          <BattleMeter v-if="displayStats.maxMana > 0" kind="mana" label="灵力" :value="displayUnit.mana ?? 0" :max="displayStats.maxMana" />

          <!-- 弹药 / 符卡充能紧凑双槽 -->
          <div
            v-if="hasPhysicalShot(displayUnit) || displayUnit.kind === 'hero'"
            class="flex items-center justify-between gap-2 pt-0.5 text-[9.5px]"
          >
            <div v-if="hasPhysicalShot(displayUnit)" class="flex items-center gap-1 text-[#d9c8a8]">
              <span class="text-[#9b8c78]">弹药</span>
              <span
                class="font-num font-bold"
                :class="
                  displayUnit.abilities.unlimitedShots
                    ? 'text-[#dfc4ff]'
                    : displayUnit.ammo <= 0
                      ? 'text-[#ff6b81]'
                      : 'text-[#f5df9e]'
                "
              >
                {{
                  displayUnit.abilities.unlimitedShots
                    ? '∞ 无限'
                    : `${displayUnit.ammo} / ${displayUnit.maxAmmo}`
                }}
              </span>
            </div>

            <div v-if="displayUnit.kind === 'hero'" class="flex items-center gap-1 text-[#d9c8a8]">
              <span class="text-[#9b8c78]">符卡</span>
              <span
                class="font-num font-bold"
                :class="(displayUnit.spellCardCharge ?? 0) >= 100 ? 'text-[#ffe46b]' : 'text-[#f0b884]'"
              >
                {{ displayUnit.spellCardCharge ?? 0 }}%
              </span>
            </div>
          </div>
        </div>
      </section>

      <section v-if="displayUnit && displayStats" class="unit-features">
        <!-- 图标与数值保持和详细档案相同的顺序。 -->
        <dl class="sheet-stats">
          <div v-for="stat in quickStats" :key="stat.icon" :title="stat.label">
            <dt>
              <PixelBadgeIcon :name="stat.icon" size-class="h-4 w-4" />
              <span>{{ stat.label }}</span>
            </dt>
            <dd class="font-num" :style="{ color: stat.color }">{{ stat.value }}</dd>
          </div>
        </dl>

        <div v-if="displaySpecialties.length > 0" class="sheet-skills mt-2 flex flex-wrap gap-1">
          <button
            v-for="badge in displaySpecialties"
            :key="badge.id"
            type="button"
            :style="{ color: badge.accent }"
            :aria-label="badge.tooltip.title"
            :aria-describedby="badgeTip?.id === badge.id ? 'sidebar-badge-tip' : undefined"
            @mouseenter="showBadgeTip(badge.id, $event)"
            @focus="showBadgeTip(badge.id, $event)"
            @mouseleave="hideBadgeTip"
            @blur="hideBadgeTip"
            @click.stop="showBadgeTip(badge.id, $event, true)"
            @keydown.esc.stop="badgeTip = null"
          >
            <PixelBadgeIcon :name="badge.icon" size-class="h-2.5 w-2.5 shrink-0" />
            <span>{{ badge.shortLabel }}</span>
          </button>
        </div>

        <!-- 当前生效 Buff/Debuff 像素图标微栏 -->
        <div v-if="displayStatusBadges.length > 0" class="mt-1.5 border-t border-[#99763a]/25 pt-1.5">
          <div class="mb-1 text-[8.5px] text-[#9b8c78]">当前状态</div>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="st in displayStatusBadges"
              :key="st.id"
              type="button"
              class="relative flex h-6 w-6 items-center justify-center border"
              :style="{ backgroundColor: st.bg, borderColor: st.border }"
              :aria-label="st.tooltip.title"
              :aria-describedby="badgeTip?.id === st.id ? 'sidebar-badge-tip' : undefined"
              @mouseenter="showBadgeTip(st.id, $event)"
              @focus="showBadgeTip(st.id, $event)"
              @mouseleave="hideBadgeTip"
              @blur="hideBadgeTip"
              @click.stop="showBadgeTip(st.id, $event, true)"
              @keydown.esc.stop="badgeTip = null"
            >
              <img
                v-if="st.spellIconId"
                :src="getSpellIconDataUrl(st.spellIconId)"
                :alt="st.shortLabel"
                class="pixel-art h-5 w-5"
              />
              <PixelBadgeIcon v-else :name="st.icon" size-class="h-3.5 w-3.5" />
              <span
                v-if="st.roundsBadge"
                class="font-num absolute bottom-0 right-0 bg-[#0b0910]/90 px-0.5 text-[7px] font-bold leading-none text-[#f5df9e]"
              >
                {{ st.roundsBadge }}
              </span>
            </button>
          </div>
        </div>
      </section>

      <!-- 空地与障碍物的通行和视野信息 -->
      <section v-if="showTerrainCard && store.hoveredTileInfo" class="terrain-note">
        <div class="flex items-center justify-between gap-1">
          <span class="font-display text-[11px] font-bold text-[#d2f5fa]">
            地形 · {{ store.hoveredTileInfo.name }}
          </span>
          <span class="font-num border border-[#6fc7d4]/45 bg-[#0e2026] px-1 py-px text-[8.5px] text-[#9fe8f2]">
            {{ store.hoveredTileInfo.elevationLabel }}
          </span>
        </div>
        <div class="mt-1 space-y-0.5 text-[9.5px] leading-snug text-[#b9c7cc]">
          <div>通行：<RichSemanticText :text="store.hoveredTileInfo.moveDesc" :show-inline-icons="false" /></div>
          <div>视野：<RichSemanticText :text="store.hoveredTileInfo.losDesc" :show-inline-icons="false" /></div>
        </div>
      </section>
    </div>

    <!-- ==================== 贴底：紧凑最新战报条 + 挂轴底杆 ==================== -->
    <div class="log-footer mt-1.5 shrink-0">
      <button
        class="w-full text-left"
        title="查看完整战录"
        @click="store.toggleDrawer('logs')"
      >
        <div class="mb-0.5 flex items-center justify-between text-[8.5px] text-[#9b8c78]">
          <span class="font-display">战录</span><span aria-hidden="true">▸</span>
        </div>
        <div
          v-for="(line, idx) in miniLogs"
          :key="idx"
          class="truncate text-[9.5px] leading-snug"
          :class="idx === 0 ? 'text-[#f2dfa8]' : 'text-[#9a8d7a]'"
        >
          <RichSemanticText :text="line" :show-inline-icons="false" />
        </div>
        <div v-if="miniLogs.length === 0" class="text-[#c8a988]">尚无战报</div>
      </button>

    </div>
    <nav class="toolbelt" aria-label="战局操作">
      <template v-if="store.rehearsal">
        <button class="valley-tool home" title="返回河谷 · Esc" @click="store.returnToHome()">回河谷</button>
        <button class="valley-tool" title="另选战场与时段" @click="store.returnToHome(true)">换景</button>
      </template>
      <button v-else title="返回首页" aria-label="返回首页" @click="handleReturnHomeClick"><HudTool name="home" /></button>
      <button v-if="!store.rehearsal"
        title="联机对弈间" aria-label="联机对弈间"
        :aria-pressed="store.activeDrawer === 'online'" :data-connection="store.onlineView.transportState"
        @click="store.toggleDrawer('online')"
      ><HudTool name="online" /></button>
      <button :title="'切换音乐 · ' + store.bgmState.currentTrack.title" aria-label="切换音乐" @click="store.nextBgmTrack(true)">
        <HudTool name="next" />
      </button>
      <button :title="store.audioSettings.muted ? '恢复声音' : '静音'" aria-label="静音" :aria-pressed="store.audioSettings.muted" @click="store.toggleAudioMute()">
        <HudTool :name="store.audioSettings.muted ? 'mute' : 'sound'" />
      </button>
      <button v-if="store.rehearsal" class="valley-tool" title="切换六边形网格" @click="store.cycleGridMode()">格线</button>
      <button v-else title="规仪 · 规则、网格与音乐" aria-label="规仪" :aria-pressed="store.activeDrawer === 'settings'" @click="store.toggleDrawer('settings')">
        <HudTool name="settings" />
      </button>
      <button v-if="!store.rehearsal" class="surrender" title="投降" aria-label="投降" :disabled="!store.canSurrender || store.isAnimating" @click="store.openSurrenderConfirm()">
        <HudTool name="surrender" />
      </button>
      <button v-if="store.mode !== 'online'" :disabled="!!store.rehearsal && store.isAnimating" :title="store.mode === 'tutorial' ? '重修本课程' : '重新开始战斗'" aria-label="重新开始" @click="store.restartBattle()">
        <HudTool name="restart" />
      </button>
    </nav>
    <HudHoverTooltip
      v-if="badgeTip && badgePayload"
      id="sidebar-badge-tip"
      :payload="badgePayload"
      :anchor="badgeTip.anchor"
      :x="badgeTip.x"
      :y="badgeTip.y"
      :pinned="badgeTip.pinned"
      @close="badgeTip = null"
    />
  </aside>
</template>
