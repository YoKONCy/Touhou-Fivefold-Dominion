<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { ArtifactSetDef, BattleUnit } from '@core/types';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import OrnamentalFrame from '@ui/components/OrnamentalFrame.vue';
import PixelBadgeIcon from '@ui/components/PixelBadgeIcon.vue';
import RichSemanticText from '@ui/components/RichSemanticText.vue';
import type { HeroEquipmentSlotItem } from './helpers';

const props = defineProps<{
  unit: BattleUnit;
  slots: HeroEquipmentSlotItem[];
  artifactSets: ArtifactSetDef[];
}>();
const emit = defineEmits<{ back: [] }>();
const backButton = ref<HTMLButtonElement | null>(null);
onMounted(() => backButton.value?.focus({ preventScroll: true }));

function keepFocusOnPage(event: KeyboardEvent) {
  const focusable = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('button, [tabindex="0"]');
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && event.target === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && event.target === last) {
    event.preventDefault();
    first.focus();
  }
}

const chosen = ref<HeroEquipmentSlotItem['slot']>();
const selected = computed(() => props.slots.find((s) => s.slot === chosen.value) ??
  props.slots.find((s) => s.artifact) ?? props.slots[0]);
const groups = computed(() => Array.from(new Set(props.slots.map((s) => s.group)), (name) => ({
  name, slots: props.slots.filter((s) => s.group === name),
})));
const selectedSet = computed(() => {
  const id = selected.value?.artifact?.setId;
  return id ? TOUHOU_CATALOG.artifactSets[id] : undefined;
});
</script>

<template>
  <section
    role="dialog" aria-modal="true" aria-labelledby="equipment-page-title"
    class="urushi-frame relative flex max-h-[94dvh] w-[780px] max-w-[97vw] flex-col overflow-hidden p-3 text-xs sm:p-5"
    @click.stop @contextmenu.prevent.stop="emit('back')" @keydown.tab="keepFocusOnPage"
  >
    <OrnamentalFrame variant="corners" />
    <header class="relative mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-[#99763a]/50 pb-2">
      <h2 id="equipment-page-title" class="font-display text-base text-[#f1d9a5]">{{ unit.name }} · 详细配装</h2>
      <button ref="backButton" type="button" class="brass-action-btn shrink-0 px-3 py-1.5" @click="emit('back')">‹ 返回英雄详情</button>
    </header>

    <div class="relative grid min-h-0 gap-3 overflow-hidden max-sm:grid-rows-[minmax(0,1fr)_auto] sm:grid-cols-[3fr_2fr]">
      <div class="touch-scroll min-h-0 space-y-3 overflow-y-auto pr-1">
        <section v-for="group in groups" :key="group.name" :aria-label="group.name">
          <h3 class="mb-1.5 font-display text-[11px] tracking-widest text-[#cab68d]">{{ group.name }}</h3>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="s in group.slots" :key="s.slot" type="button"
              class="flex min-w-0 items-center gap-2 border px-2 py-1.5 text-left focus-visible:outline-[#edd49d]"
              :class="selected?.slot === s.slot ? 'border-[#d9b878] bg-[#362a28]' : 'border-[#665339]/60 bg-[#17131a] hover:border-[#ac915f]'"
              :aria-pressed="selected?.slot === s.slot" @click="chosen = s.slot"
            >
              <PixelBadgeIcon :name="s.icon" size-class="h-5 w-5 shrink-0" :class="{ 'opacity-35': !s.artifact }" />
              <span class="min-w-0">
                <span class="block text-[10px] text-[#beaa87]">{{ s.slotName }}</span>
                <span class="block break-words" :class="s.artifact ? 'text-[#f6deb1]' : 'text-[#91877c]'">
                  {{ s.artifact?.name ?? '空位' }}
                </span>
              </span>
            </button>
          </div>
        </section>
      </div>

      <aside v-if="selected" tabindex="0" class="washi-recess touch-scroll min-h-0 overflow-y-auto p-3 max-sm:max-h-[36dvh]" aria-live="polite">
        <p class="mb-2 text-[11px] text-[#c7af80]">{{ selected.slotName }}<span v-if="selected.artifact?.slot === 'twoHands'"> · 双手占用</span></p>
        <h3 class="flex items-center gap-2 font-display text-sm text-[#ffe3a1]">
          <PixelBadgeIcon :name="selected.icon" size-class="h-6 w-6 shrink-0" />
          {{ selected.artifact?.name ?? '未装备' }}
        </h3>
        <template v-if="selected.artifact">
          <p class="mt-2 leading-relaxed text-[#d0c3af]"><RichSemanticText :text="selected.artifact.description" /></p>
          <ul class="mt-2 space-y-1 text-[#ead9b9]">
            <li v-for="line in selected.modifiers" :key="line"><RichSemanticText :text="line" /></li>
          </ul>
          <p v-if="selectedSet" class="mt-2 text-[11px] text-[#9ed7e2]">套装部件 · {{ selectedSet.name.replace(/\s*\(\d+\/\d+\)$/, '') }}</p>
        </template>
        <section v-if="artifactSets.length" class="mt-4 border-t border-[#99763a]/40 pt-3">
          <h3 class="mb-2 font-display text-xs text-[#a6e4ed]">已激活的套装</h3>
          <div v-for="set in artifactSets" :key="set.id" class="mb-2">
            <strong class="font-medium text-[#d3e9df]">{{ set.name }}</strong>
            <p class="mt-1 leading-relaxed text-[#c1b9ac]"><RichSemanticText :text="set.description" /></p>
          </div>
        </section>
      </aside>
    </div>
  </section>
</template>
