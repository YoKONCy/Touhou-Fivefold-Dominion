<script setup lang="ts">
/**
 * 雕版漆金鉴赏笺（Hover 统一悬浮详情浮窗）
 * 支持「双胶囊（阵营 + 极性/生物类型）+ 简介 + 语义着色客观效果 + 可选斜体小字彩蛋」排版，并自动防屏幕边缘裁切。
 */
import { computed, ref, watchPostEffect } from 'vue';
import PixelBadgeIcon from '@ui/components/PixelBadgeIcon.vue';
import RichSemanticText from '@ui/components/RichSemanticText.vue';
import { useViewportInput } from '@ui/composables/useViewportInput';
import type { HudTooltipPayload } from '@ui/hudMetadata';

const props = withDefaults(
  defineProps<{
    id?: string;
    payload: HudTooltipPayload | null;
    anchor?: HTMLElement | null;
    x: number;
    y: number;
    /** 触控点按钉住模式：启用关闭按钮与安全区居中防遮挡 */
    pinned?: boolean;
  }>(),
  {
    pinned: false,
  },
);

const emit = defineEmits<{
  close: [];
}>();

const { viewportWidth } = useViewportInput();
const panel = ref<HTMLElement | null>(null);

const boxStyle = computed(() => {
  const vw = viewportWidth.value;
  const width = Math.min(290, Math.max(0, vw - 20));
  const preferRight = props.pinned ? props.x < vw * 0.45 : props.x + 16 + width <= vw - 10;
  const left = preferRight ? props.x + 16 : props.x - width - 16;
  return {
    left: `${Math.max(10, Math.min(vw - width - 10, left))}px`,
    width: `${width}px`,
    '--tip-y': props.pinned ? `calc(${props.y}px - 35%)` : `${props.y - 14}px`,
  };
});

// 悬停时鼠标留在触发项上也能翻阅长文；到达边界后滚轮继续滚动原列表。
watchPostEffect((onCleanup) => {
  const el = panel.value;
  const anchor = props.anchor;
  if (!el || !anchor || props.pinned) return;
  function scrollTip(event: WheelEvent) {
    if (!el || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey || !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
    if (event.deltaY > 0 ? remaining <= 1 : el.scrollTop <= 0) return;
    let delta = event.deltaY;
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) delta *= parseFloat(getComputedStyle(el).lineHeight) || 16;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= el.clientHeight;
    event.preventDefault();
    el.scrollTop += delta;
  }
  anchor.addEventListener('wheel', scrollTip, { passive: false });
  onCleanup(() => anchor.removeEventListener('wheel', scrollTip));
});

const tagClass = computed(() => {
  if (props.payload?.tagTone === 'danger') {
    return 'border-[#d65a6c]/65 bg-[#31131a] text-[#ff9aa8]';
  }
  if (props.payload?.tagTone === 'muted') {
    return 'border-[#6d6375]/50 bg-[#1a1620] text-[#a9a0b2]';
  }
  return 'border-[#99763a]/50 bg-[#1c151c] text-[#e6d6b8]';
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="payload"
      :key="payload.title"
      ref="panel"
      :id="id"
      :role="pinned ? 'region' : 'tooltip'"
      :aria-label="pinned ? payload.title : undefined"
      class="hud-tooltip urushi-slip touch-scroll fixed top-0 z-[80] overflow-y-auto px-3.5 py-2.5 text-[11px]"
      :class="pinned ? 'pointer-events-auto shadow-[0_18px_48px_rgba(0,0,0,0.92)]' : 'pointer-events-none'"
      :style="boxStyle"
      @click.stop
    >
      <!-- 左侧朱砂/主题色垂直饰条 -->
      <span
        class="absolute inset-y-1.5 left-0 w-[2.5px]"
        :style="{ backgroundColor: payload.accent ?? '#cfa75b' }"
      />

      <!-- 极简四角黄铜微钉 -->
      <span v-if="!pinned" class="absolute right-1 top-1 h-1 w-1 rotate-45 bg-[#cfa75b]/65" />
      <span class="absolute bottom-1 right-1 h-1 w-1 rotate-45 bg-[#cfa75b]/65" />

      <div class="flex items-start justify-between gap-2 border-b border-[#99763a]/40 pb-1.5">
        <div class="min-w-0">
          <div
            class="font-display text-[12.5px] font-bold leading-snug"
            :style="{ color: payload.accent ?? '#f5df9e' }"
          >
            {{ payload.title }}
          </div>
          <div v-if="payload.subtitle" class="mt-0.5 text-[10px] text-[#a99b87]">
            <RichSemanticText :text="payload.subtitle" :show-inline-icons="false" />
          </div>
        </div>
        <div class="flex max-w-[50%] shrink-0 items-center gap-1">
          <span
            v-if="payload.tag"
            class="font-num border px-1.5 py-0.5 text-[9.5px] font-semibold"
            :class="tagClass"
          >
            {{ payload.tag }}
          </span>
          <button
            v-if="pinned"
            class="brass-action-btn flex h-5 w-5 items-center justify-center text-[10px] text-[#e6d6b8]"
            title="关闭详述"
            @click.stop="emit('close')"
          >
            ×
          </button>
        </div>
      </div>

      <!-- 阵营 / 极性 / 生物类型彩色胶囊行 -->
      <div v-if="payload.badges && payload.badges.length > 0" class="mt-1.5 flex flex-wrap items-center gap-1">
        <span
          v-for="(b, bIdx) in payload.badges"
          :key="bIdx"
          class="font-display inline-flex max-w-full items-center gap-1 border px-1.5 py-0.5 text-[9.5px] font-semibold leading-none"
          :style="{ color: b.color, backgroundColor: b.bg, borderColor: b.border }"
        >
          <PixelBadgeIcon v-if="b.icon" :name="b.icon" size-class="h-3 w-3 shrink-0" />
          <span>{{ b.label }}</span>
        </span>
      </div>

      <!-- 一、简短简介 -->
      <div
        v-if="payload.summary"
        class="mt-1.5 text-[11px] font-medium leading-snug text-[#f2e6cf]"
      >
        <RichSemanticText :text="payload.summary" />
      </div>

      <!-- 二、客观效果（自动着色阵营/生物类型/数值） -->
      <div
        v-if="payload.lines.length > 0"
        class="space-y-1 leading-relaxed text-[#cfc4b2]"
        :class="payload.summary ? 'mt-1' : 'mt-1.5'"
      >
        <div v-for="(line, idx) in payload.lines" :key="idx">
          <RichSemanticText :text="line" />
        </div>
      </div>

      <!-- 三、可选斜体小字彩蛋文本 -->
      <div
        v-if="payload.flavor"
        class="mt-2 border-t border-[#99763a]/28 pt-1.5 text-[10px] italic leading-snug text-[#9d8f79]"
      >
        <RichSemanticText :text="payload.flavor" :show-inline-icons="false" />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.hud-tooltip {
  box-sizing: border-box;
  overflow-wrap: anywhere;
  max-height: calc(100dvh - 20px);
  /* 位移中的 100% 是提示框实际排版后的高度，长段落换行后也能避开底边。 */
  transform: translateY(clamp(10px, var(--tip-y), calc(100dvh - 10px - 100%)));
}
</style>
