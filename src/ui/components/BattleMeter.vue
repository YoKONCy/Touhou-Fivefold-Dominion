<script setup lang="ts">
import { computed } from 'vue';
import type { SummonKind } from '@core/types';
import { SUMMON_KIND_HP_THEME } from '@ui/semanticFormat';

const props = defineProps<{
  kind: 'hp' | 'mana' | 'charge' | 'shield';
  label: string;
  value: number;
  max?: number;
  fraction?: number;
  summon?: SummonKind | null;
}>();

const ratio = computed(() => Math.max(0, Math.min(1,
  props.fraction ?? props.value / Math.max(1, props.max ?? 100),
)));
const tone = computed(() => {
  if (props.kind !== 'hp' || props.summon) return props.kind;
  return ratio.value > 0.55 ? 'hp' : ratio.value > 0.25 ? 'hurt' : 'critical';
});
</script>

<template>
  <div class="battle-meter" :data-tone="tone">
    <div class="meter-heading">
      <span>{{ label }}</span>
      <span class="font-num">
        <b>{{ value }}{{ kind === 'charge' ? '%' : '' }}</b>
        <span v-if="max !== undefined"> / {{ max }}</span>
      </span>
    </div>
    <div class="meter-groove" aria-hidden="true">
      <div :style="{
        width: ratio * 100 + '%',
        minWidth: ratio > 0 ? '1px' : '0',
        background: summon ? SUMMON_KIND_HP_THEME[summon].hpGradient : undefined,
      }" />
    </div>
  </div>
</template>

<style scoped>
.battle-meter {
  --base: #238768;
  --light: #8be5ac;
  --label: #bfe7d3;
  line-height: 1.25;
  min-width: 0;
}
[data-tone="hurt"] { --base: #b76b2f; --light: #ffd278; --label: #ffe0af; }
[data-tone="critical"] { --base: #af394c; --light: #ff8380; --label: #ffaba5; }
[data-tone="mana"] { --base: #3186ff; --light: #83e6ff; --label: #a9deff; }
[data-tone="charge"] { --base: #ca5068; --light: #ffcd76; --label: #ffd597; }
[data-tone="shield"] { --base: #ba7435; --light: #fff0a3; --label: #ffdc8f; }
.meter-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 5px;
  color: var(--label);
  white-space: nowrap;
  font-size: 11px;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
}
.meter-heading .font-num { color: #c5c1be; font-size: 12px; }
.meter-heading b { color: #fff6df; font-size: 1.11em; }
.meter-groove {
  position: relative;
  height: 7px;
  padding: 1px;
  background: #0c101a;
  box-shadow: 0 1px #ffffff22, inset 0 1px #080911;
  margin-top: 2px;
}
.meter-groove > div {
  height: 100%;
  background: linear-gradient(90deg, var(--base), var(--light));
  box-shadow: inset 0 1px #fffeed66, inset 0 -1px #160e2433;
}
[data-tone="mana"] .meter-groove {
  background: #142748;
  height: 7px;
}
[data-tone="mana"] .meter-groove > div {
  box-shadow: inset 0 1px #ccf6ff99, inset 0 -1px #1855d17a;
}
.meter-groove::after {
  content: "";
  position: absolute;
  inset: 1px;
  background: repeating-linear-gradient(90deg, transparent 0 calc(25% - 1px), #17162862 calc(25% - 1px) 25%);
}
[data-tone="shield"] .meter-groove::after {
  background: repeating-linear-gradient(-52deg, #ffefc247 0 2px, transparent 2px 6px);
}
@media (max-height: 540px) {
  .meter-heading { font-size: 10px; }
  .meter-heading .font-num { font-size: 11px; }
  .meter-groove { height: 6px; margin-top: 1px; }
}
</style>
