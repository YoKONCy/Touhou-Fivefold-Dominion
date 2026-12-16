<script setup lang="ts">
/** 仅列出正在生效的状态，保留原来的顺序和剩余轮数。 */
import { getSpellIconDataUrl } from '@renderer/spellIcons';
import PixelBadgeIcon from '@ui/components/PixelBadgeIcon.vue';
import { useViewportInput } from '@ui/composables/useViewportInput';
import type { HudIconBadge, HudTooltipPayload } from '@ui/hudMetadata';

const props = defineProps<{
  /** 当前生效的状态徽章列表（按进入顺序排布） */
  statusBadges: HudIconBadge[];
  /** 样式变体：兵种大窗 28px 高 / 英雄档案 27px 高 */
  variant: 'creature' | 'hero';
}>();

const emit = defineEmits<{
  showTip: [payload: HudTooltipPayload, event: MouseEvent];
  hideTip: [];
  tapTip: [payload: HudTooltipPayload, event: MouseEvent];
}>();

const { isTinyHeight } = useViewportInput();
</script>

<template>
  <div v-if="props.statusBadges.length" class="flex flex-wrap gap-1">
    <button
      v-for="badge in props.statusBadges"
      :key="badge.id"
      type="button"
      class="enamel-crest relative grid aspect-square cursor-help place-items-center border hover:brightness-125"
      :class="isTinyHeight ? 'w-[24px]' : props.variant === 'creature' ? 'w-[28px]' : 'w-[27px]'"
      :aria-label="badge.tooltip.title"
      :style="{ backgroundColor: badge.bg, borderColor: badge.border }"
      @mouseenter="emit('showTip', badge.tooltip, $event)"
      @mouseleave="emit('hideTip')"
      @click.stop="emit('tapTip', badge.tooltip, $event)"
    >
      <img
        v-if="badge.spellIconId"
        :src="getSpellIconDataUrl(badge.spellIconId)"
        alt=""
        class="pixel-art h-full w-full"
      />
      <PixelBadgeIcon v-else :name="badge.icon" size-class="h-4.5 w-4.5" />
      <span v-if="badge.roundsBadge" class="font-num absolute bottom-0 right-0 bg-[#201321]/90 px-0.5 text-[9px] font-bold leading-none text-[#ffe09d]">
        {{ badge.roundsBadge }}
      </span>
    </button>
  </div>
</template>
