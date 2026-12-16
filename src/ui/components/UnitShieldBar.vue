<script setup lang="ts">
import { computed } from 'vue';
import { getUnitShield } from '@core/combat/shields';
import type { BattleUnit } from '@core/types';
import { useBattleStore } from '@ui/battleStore';
import BattleMeter from './BattleMeter.vue';

const props = defineProps<{ unit: BattleUnit }>();
const store = useBattleStore();
const shield = computed(() => {
  void store.stateVersion;
  return getUnitShield(props.unit);
});
</script>

<template>
  <BattleMeter v-if="shield.hp > 0" kind="shield" label="护盾" :value="shield.hp" :fraction="shield.fraction" />
</template>
