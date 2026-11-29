<script setup lang="ts">
import { computed } from 'vue';
import { getUnitShield } from '@core/combat/shields';
import type { BattleUnit } from '@core/types';
import { useBattleStore } from '@ui/battleStore';

const props = defineProps<{ unit: BattleUnit }>();
const store = useBattleStore();
const shield = computed(() => {
  void store.stateVersion;
  return getUnitShield(props.unit);
});
</script>

<template>
  <div v-if="shield.hp > 0" class="flex items-center gap-2 text-[10px] text-[#ffe0a2]">
    <span>护盾</span>
    <div class="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#302438]">
      <div class="h-full bg-[#f4c471]" :style="{ width: `${shield.fraction * 100}%` }" />
    </div>
    <span class="font-num tabular-nums">{{ shield.hp }}</span>
  </div>
</template>
