<script setup lang="ts">
import UnitShieldBar from '@ui/components/UnitShieldBar.vue';
/** 英雄肖像、战斗资源与配装缩略图。 */
import type { BattleUnit, ComputedUnitStats } from '@core/types';
import { hasCustomAvatar } from '@renderer/voxelSprites';
import OrnamentalFrame from '@ui/components/OrnamentalFrame.vue';
import PixelBadgeIcon from '@ui/components/PixelBadgeIcon.vue';
import { useViewportInput } from '@ui/composables/useViewportInput';
import type { HudTooltipPayload } from '@ui/hudMetadata';
import type { HeroEquipmentSlotItem } from './helpers';

const props = defineProps<{
  /** 当前英雄单位 */
  unit: BattleUnit;
  /** 英雄实时计算属性 */
  stats: ComputedUnitStats;
  /** 动态像素立绘当前帧 DataURL */
  portraitUrl: string;
  /** 立绘悬停提示载荷 */
  portraitTooltip: HudTooltipPayload | null;
  equipSlots: HeroEquipmentSlotItem[];
}>();

const emit = defineEmits<{
  openEquipment: [];
  showTip: [payload: HudTooltipPayload, event: MouseEvent];
  hideTip: [];
  tapTip: [payload: HudTooltipPayload, event: MouseEvent];
}>();

const { isTinyHeight } = useViewportInput();
</script>

<template>
  <div class="washi-recess flex flex-col justify-between" :class="isTinyHeight ? 'gap-2 p-2' : 'gap-2.5 p-3'">
    <div class="flex flex-col items-center">
      <div class="relative flex items-center justify-center">
        <svg
          viewBox="0 0 164 164"
          class="pointer-events-none absolute opacity-25"
          :class="isTinyHeight ? 'h-[112px] w-[112px]' : 'h-[156px] w-[156px]'"
          fill="none"
        >
          <circle cx="82" cy="82" r="78" stroke="#cfa75b" stroke-width="0.7" stroke-dasharray="3 3" />
          <path d="M82 4L89 18L82 32L75 18Z" fill="#cfa75b" fill-opacity="0.35" />
        </svg>

        <div
          class="sacred-mirror-frame relative cursor-help overflow-hidden"
          :class="isTinyHeight ? 'h-[96px] w-[96px]' : 'h-[136px] w-[136px]'"
          :style="{ borderColor: props.unit.side === 'left' ? '#c93848' : '#588fd1' }"
          @mouseenter="props.portraitTooltip && emit('showTip', props.portraitTooltip, $event)"
          @mouseleave="emit('hideTip')"
          @click.stop="props.portraitTooltip && emit('tapTip', props.portraitTooltip, $event)"
        >
          <img
            :src="props.portraitUrl"
            :alt="props.unit.name"
            class="h-full w-full object-cover transition"
            :class="[
              hasCustomAvatar(props.unit.voxelBlueprintId) ? 'hd-avatar-art' : 'pixel-art',
              props.unit.isIllusion ? 'opacity-72 blur-[0.75px] saturate-125 brightness-110' : '',
            ]"
            :style="
              props.unit.isIllusion
                ? { filter: 'blur(0.75px) drop-shadow(0 0 6px rgba(72, 240, 255, 0.7)) hue-rotate(8deg)' }
                : undefined
            "
          />
          <span
            v-if="props.unit.status === 'knocked_out'"
            class="font-display absolute inset-x-0 bottom-0 bg-[#54141e]/92 py-0.5 text-center text-[10px] font-bold text-[#f7c1c9]"
          >
            重伤倒地
          </span>
        </div>
      </div>

      <!-- 标尺式 HP / MP / P点 / 符卡充能 -->
      <div class="mt-2.5 w-full space-y-1.5 text-[10px]">
        <div>
          <div class="font-num flex justify-between text-[#a0e6be]">
            <span class="tracking-widest">HP</span>
            <span>{{ props.unit.currentHp }} / {{ props.stats.maxHp }}</span>
          </div>
          <div class="relative mt-0.5 h-1.5 w-full bg-[#09070b] ring-1 ring-[#99763a]/40">
            <div
              class="h-full bg-gradient-to-r from-[#287a52] to-[#74db9f]"
              :style="{
                width: `${Math.min(100, Math.round((props.unit.currentHp / Math.max(1, props.stats.maxHp)) * 100))}%`,
              }"
            />
          </div>
        </div>

        <UnitShieldBar :unit="props.unit" />

        <div>
          <div class="font-num flex justify-between text-[#a3c7f0]">
            <span class="tracking-widest">MP</span>
            <span>{{ props.unit.mana ?? 0 }} / {{ props.stats.maxMana }}</span>
          </div>
          <div class="relative mt-0.5 h-1.5 w-full bg-[#09070b] ring-1 ring-[#99763a]/40">
            <div
              class="h-full bg-gradient-to-r from-[#3465ad] to-[#86bdf2]"
              :style="{
                width: `${Math.min(100, Math.round(((props.unit.mana ?? 0) / Math.max(1, props.stats.maxMana)) * 100))}%`,
              }"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-1.5 pt-0.5">
          <div class="border border-[#99763a]/35 bg-[#120e15] px-2 py-1 text-center font-num">
            <span class="text-[#d97784]">P </span>
            <strong class="text-[#f5df9e]">{{ (props.unit.powerPoints ?? 0).toFixed(1) }}</strong>
          </div>
          <div class="border border-[#99763a]/35 bg-[#120e15] px-2 py-1 text-center font-num">
            <span class="text-[#cfa75b]">符 </span>
            <strong class="text-[#f5df9e]">{{ props.unit.spellCardCharge ?? 0 }}%</strong>
          </div>
        </div>
      </div>
    </div>

    <OrnamentalFrame variant="divider" />

    <button
      type="button"
      data-equipment-preview
      class="group w-full cursor-pointer border border-[#99763a]/50 bg-[#17121a] p-2 text-left hover:border-[#d5b576] focus-visible:outline-[#e5ca8d]"
      :aria-label="`查看${unit.name}的详细配装`"
      @click.stop="emit('openEquipment')"
    >
      <span class="mb-2 flex items-center justify-between gap-1">
        <span class="font-display text-xs text-[#efd6a2]">英雄配装</span>
        <span class="text-[10px] text-[#c2ab85]">查看详情 ›</span>
      </span>
      <span aria-hidden="true" class="grid grid-cols-7 gap-1">
        <span
          v-for="s in equipSlots" :key="s.slot"
          class="flex aspect-square items-center justify-center border"
          :class="s.artifact ? 'border-[#b49657] bg-[#3b2c24]' : 'border-[#524537] bg-[#100e12]'"
        >
          <PixelBadgeIcon :name="s.icon" size-class="h-3.5 w-3.5" :class="{ 'opacity-30': !s.artifact }" />
        </span>
      </span>
    </button>
  </div>
</template>
