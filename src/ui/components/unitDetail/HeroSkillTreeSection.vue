<script setup lang="ts">
/**
 * 英雄九系 36 技能树面板（9 大主技能 × 27 项二级专精）
 */
import PixelBadgeIcon from '@ui/components/PixelBadgeIcon.vue';
import type { HudTooltipPayload } from '@ui/hudMetadata';
import type { HeroSkillTreeItem } from './helpers';

const props = defineProps<{
  skillTrees: HeroSkillTreeItem[];
}>();

const emit = defineEmits<{
  showTip: [payload: HudTooltipPayload, event: MouseEvent];
  hideTip: [];
  tapTip: [payload: HudTooltipPayload, event: MouseEvent];
}>();
</script>

<template>
  <div class="washi-recess flex min-h-0 flex-1 flex-col p-2.5">
    <div class="mb-2 flex items-center justify-between border-b border-[#99763a]/30 pb-1">
      <div class="flex items-center gap-2">
        <span class="font-display text-[10.5px] text-[#a3c7f0]">
          九系技能树 · 主技能与 27 项二级专精
        </span>
        <span class="font-num text-[9px] text-[#7e7060]">
          {{ props.skillTrees.length }} 系展示
        </span>
      </div>
    </div>

    <div class="touch-scroll grid max-h-[168px] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2 lg:max-h-[205px] lg:grid-cols-3">
      <div
        v-for="tree in props.skillTrees"
        :key="tree.id"
        class="flex flex-col border bg-[#151018] p-1.5 transition"
        :class="tree.rank > 0 ? 'border-[#99763a]/45' : 'border-[#544638]/30 opacity-70'"
      >
        <!-- 主技能顶行 -->
        <div
          class="flex cursor-help items-center justify-between gap-1"
          @mouseenter="emit('showTip', tree.tooltip, $event)"
          @mouseleave="emit('hideTip')"
          @click.stop="emit('tapTip', tree.tooltip, $event)"
        >
          <div class="flex min-w-0 items-center gap-1.5">
            <PixelBadgeIcon :name="tree.icon" size-class="h-4.5 w-4.5 shrink-0" />
            <div class="min-w-0">
              <div class="flex items-center gap-1">
                <span class="font-display truncate text-[10.5px] font-bold" :style="{ color: tree.color }">
                  {{ tree.short }}
                </span>
                <span class="font-num text-[8.5px] text-[#8d7f6e]">总{{ tree.total }}</span>
              </div>
              <div class="mt-0.5 flex items-center gap-0.5">
                <span
                  v-for="pip in 5"
                  :key="pip"
                  class="inline-block h-1.5 w-1.5 rotate-45 border"
                  :class="
                    pip <= tree.rank
                      ? 'border-[#f5df9e] bg-[#cfa75b]'
                      : 'border-[#57462d] bg-transparent'
                  "
                />
              </div>
            </div>
          </div>

        </div>

        <!-- 下属 3 项二级子技能 -->
        <div class="mt-1.5 space-y-1 border-t border-[#99763a]/20 pt-1">
          <div
            v-for="sub in tree.subItems"
            :key="sub.id"
            class="flex cursor-help items-center justify-between gap-1 text-[9.5px]"
            :class="sub.locked ? 'opacity-38' : ''"
            @mouseenter="emit('showTip', sub.tooltip, $event)"
            @mouseleave="emit('hideTip')"
            @click.stop="emit('tapTip', sub.tooltip, $event)"
          >
            <div class="flex min-w-0 items-center gap-1">
              <span class="font-display w-[26px] shrink-0 truncate text-[#d8cbb8]">{{ sub.short }}</span>
              <div class="flex items-center gap-0.5">
                <span
                  v-for="p in 5"
                  :key="p"
                  class="inline-block h-1.5 w-2 rounded-[1px]"
                  :class="p <= sub.rank ? 'bg-[#86c9a5]' : 'bg-[#2a2430]'"
                />
              </div>
            </div>

            <span class="font-num text-[8.5px] text-[#9b8c78]">{{ sub.rank }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
