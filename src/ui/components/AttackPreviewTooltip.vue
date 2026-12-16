<script setup lang="ts">
/** 只在瞄准时给出一行即时反馈。身份、阻挡原因和反击明细由侧栏展示。 */
import { computed } from 'vue';
import { useBattleStore } from '@ui/battleStore';
import { useViewportInput } from '@ui/composables/useViewportInput';

const store = useBattleStore();
const { isTouchMode, sidebarWidthPx, viewportWidth, viewportHeight } = useViewportInput();

function range(min: number, max: number) {
  return min === max ? String(min) : min + '–' + max;
}

const cue = computed(() => {
  if (isTouchMode.value || !store.pointerPos || store.detailModal || store.isAnimating ||
      store.activeDrawer !== 'none' || store.battleState.phase !== 'active') return null;

  const spell = store.hoverSpellContext;
  if (spell) {
    if (!spell.canCast) return !sidebarWidthPx.value && spell.shortLabel ? { value: spell.shortLabel, tone: 'warn' } : null;
    if (!spell.targetUnit && !spell.trajectory) return null;
    return { value: spell.manaCost + ' MP', tone: 'magic' };
  }
  if (store.declaringSpellCard) {
    const cursor = store.tacticalCursor;
    return cursor.kind === 'blocked' && cursor.label ? { value: cursor.label, tone: 'warn' } : null;
  }
  const area = store.hoverAreaRangedPreview;
  if (area) {
    if (!area.valid) return area.blockedLabel ? { value: area.blockedLabel, tone: 'warn' } : null;
    if (!area.targets.length) return null;
    const friends = area.targets.filter(t => t.isFriendly).length;
    return friends ? { value: '友伤 ' + friends + ' 队', tone: 'warn' }
      : { value: '命中 ' + area.targets.length + ' 队', tone: 'strike' };
  }
  const ctx = store.hoverAttackContext;
  if (!ctx || !ctx.isCurrentTurnAttacker) return null;
  const p = ctx.preview;
  if (!p.valid) {
    const label = p.blockedLabel || (!sidebarWidthPx.value && '无法攻击');
    return label ? { value: label, tone: 'warn' } : null;
  }
  return { value: range(p.expectedMinDamage, p.expectedMaxDamage), tone: 'strike' };
});

const position = computed(() => {
  const pos = store.pointerPos;
  if (!pos) return {};
  const edge = viewportWidth.value - sidebarWidthPx.value;
  return {
    '--x': pos.x + 124 < edge ? pos.x + 20 + 'px' : 'calc(' + (pos.x - 16) + 'px - 100%)',
    '--y': pos.y > viewportHeight.value - 38 ? 'calc(' + (pos.y - 12) + 'px - 100%)' : pos.y + 9 + 'px',
    '--edge': edge + 'px',
  };
});
</script>

<template>
  <Teleport to="body">
    <div v-if="cue" class="aim-cue font-num" :class="cue.tone" :style="position" role="tooltip">{{ cue.value }}</div>
  </Teleport>
</template>

<style scoped>
.aim-cue {
  position: fixed;
  pointer-events: none;
  z-index: 50;
  left: 0;
  top: 0;
  width: max-content;
  max-width: min(9em, var(--edge));
  overflow-wrap: anywhere;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.35;
  color: #fff0ab;
  paint-order: stroke fill;
  -webkit-text-stroke: 3px #2b1821;
  text-shadow: 0 2px 2px #241321;
  transform: translate3d(clamp(5px, var(--x), calc(var(--edge) - 100% - 5px)), clamp(5px, var(--y), calc(100dvh - 100% - 5px)), 0);
}
.warn { color: #ffb29c; font-size: 12px; }
.magic { color: #c8efff; }
</style>
