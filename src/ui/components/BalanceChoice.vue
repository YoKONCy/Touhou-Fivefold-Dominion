<script setup lang="ts">
import type { BalancePreset } from '@net/protocol';

defineProps<{ modelValue: BalancePreset; disabled?: boolean }>();
defineEmits<{ 'update:modelValue': [value: BalancePreset] }>();
</script>

<template>
  <div class="camp-choice" role="group" aria-label="对局规则">
    <button v-for="key in (['equilibris_tuned', 'classic_h4'] as const)" :key="key" type="button"
      :disabled="disabled" :aria-pressed="modelValue === key" @click="$emit('update:modelValue', key)">
      {{ key === 'equilibris_tuned' ? 'Equilibris' : '原版 H4' }}
    </button>
  </div>
</template>
