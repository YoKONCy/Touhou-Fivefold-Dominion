<script setup lang="ts">
import { computed } from 'vue';
import { getUnitShield } from '@core/combat/shields';
import { computeUnitStats } from '@core/modifiers';
import { resolveUnitSummonKind, type BattleUnit } from '@core/types';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { useBattleStore } from '@ui/battleStore';
import { SUMMON_KIND_HP_THEME } from '@ui/semanticFormat';

const props = defineProps<{ unit: BattleUnit }>();
const store = useBattleStore();
const info = computed(() => {
  void store.stateVersion;
  const { unit } = props;
  const kind = resolveUnitSummonKind(unit);
  const stats = computeUnitStats(unit, store.battleState, TOUHOU_CATALOG);
  return { kind, label: kind && SUMMON_KIND_HP_THEME[kind].label, shield: getUnitShield(unit).hp, maxHp: stats.maxHp };
});
</script>

<template>
  <div class="readout">
    <div class="readout-title">
      <span class="side-pennant" :data-side="unit.side">{{ unit.side === 'left' ? '红' : '蓝' }}</span>
      <strong class="font-display">{{ unit.name }}</strong>
      <span v-if="info.label" class="origin">{{ info.label }}</span>
      <span class="font-num size-mark">{{ unit.kind === 'hero' ? 'Lv.' + (unit.level ?? 1) : '×' + unit.count }}</span>
    </div>
    <div v-if="unit.status === 'alive'" class="vitals">
      <span>{{ unit.kind === 'hero' ? '生命' : '队首' }}</span>
      <b class="font-num">{{ unit.currentHp }} / {{ info.maxHp }}</b>
      <span v-if="info.shield" class="font-num">盾 {{ info.shield }}</span>
    </div>
    <span v-else class="text-[#ffada7]">倒地</span>
  </div>
</template>

<style scoped>
.readout-title { display: flex; gap: 6px; align-items: center; margin-bottom: 2px; }
.vitals { display: flex; align-items: baseline; gap: 5px; color: #b6eaca; }
.vitals b { font-size: 12px; }
.vitals .font-num:last-child:not(b) { color: #ffdd94; }
strong { font-size: 12px; line-height: 1.35; color: #fff1d6; overflow-wrap: anywhere; }
.size-mark { margin-left: auto; font-size: 14px; color: #ffd892; font-weight: bold; }
.origin { color: #d8bfde; font-size: 10px; flex-shrink: 0; }
</style>
