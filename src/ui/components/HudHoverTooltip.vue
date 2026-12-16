<script setup lang="ts">
/** 术式与特技详情随锚点靠边展开，长文可在原位置滚动。 */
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

const { viewportWidth, viewportHeight } = useViewportInput();
const panel = ref<HTMLElement | null>(null);

const boxStyle = computed(() => {
  const vw = viewportWidth.value;
  const width = Math.min(viewportHeight.value < 530 ? 266 : 288, Math.max(0, vw - 20));
  // 同一项内移动鼠标时，阅读位置固定在条目侧边。空间不足再选择空白较多的一侧。
  const rect = !props.pinned ? props.anchor?.getBoundingClientRect() : null;
  const start = rect?.left ?? props.x;
  const end = rect?.right ?? props.x;
  const preferRight = vw - end >= width + 22 || vw - end > start;
  const left = preferRight ? end + 12 : start - width - 12;
  return {
    left: `${Math.max(10, Math.min(vw - width - 10, left))}px`,
    width: `${width}px`,
    '--tip-y': props.pinned ? `calc(${props.y}px - 35%)` : `${rect?.top ?? props.y - 14}px`,
    '--accent': props.payload?.accent ?? '#efc98b',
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
      <div class="tip-title flex items-start justify-between gap-2 border-b border-[#99763a]/40 pb-1.5">
        <div class="min-w-0">
          <div
            class="font-display text-[15px] font-bold leading-snug"
          >
            {{ payload.title }}
          </div>
          <div v-if="payload.subtitle" class="mt-1 text-[11px] text-[#c3b4a5]">
            <RichSemanticText :text="payload.subtitle" :show-inline-icons="false" />
          </div>
        </div>
        <div class="flex max-w-[50%] shrink-0 items-center gap-1">
          <span
            v-if="payload.tag"
            class="tip-cost font-num"
            :data-tone="payload.tagTone"
          >
            {{ payload.tag }}
          </span>
          <button
            v-if="pinned"
            class="brass-action-btn flex h-7 w-7 items-center justify-center text-[15px] text-[#e6d6b8]"
            title="关闭详述"
            @click.stop="emit('close')"
          >
            ×
          </button>
        </div>
      </div>

      <!-- 阵营、极性和生物类型 -->
      <div v-if="payload.badges && payload.badges.length > 0" class="mt-1.5 flex flex-wrap items-center gap-1">
        <span
          v-for="(b, bIdx) in payload.badges"
          :key="bIdx"
          class="font-display inline-flex max-w-full items-center gap-1 pr-1.5 text-[10px] font-semibold leading-none"
          :style="{ color: b.color }"
        >
          <PixelBadgeIcon v-if="b.icon" :name="b.icon" size-class="h-3 w-3 shrink-0" />
          <span>{{ b.label }}</span>
        </span>
      </div>

      <!-- 一、简短简介 -->
      <div
        v-if="payload.summary && payload.summary !== payload.title"
        class="mt-2 font-medium leading-relaxed text-[#faecd5]"
      >
        <RichSemanticText :text="payload.summary" />
      </div>

      <!-- 二、客观效果（自动着色阵营/生物类型/数值） -->
      <div
        v-if="payload.lines.length > 0"
        class="space-y-1.5 leading-relaxed text-[#ded4c4]"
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
  font-size: 12px;
  border-top: 2px solid var(--accent);
  line-height: 1.65;
  padding: 9px 11px;
  max-height: calc(100dvh - 20px);
  /* 位移中的 100% 是提示框实际排版后的高度，长段落换行后也能避开底边。 */
  transform: translateY(clamp(10px, var(--tip-y), calc(100dvh - 10px - 100%)));
}
.tip-title .font-display { color: var(--accent); font-size: 14px; }
.tip-cost {
  color: #ffe3a0;
  padding: 2px 5px;
  background: linear-gradient(110deg, #6f352d, #45202b);
  font-size: 11px;
  font-weight: bold;
  line-height: 1.4;
}
.tip-cost[data-tone="danger"] { color: #ffb2a4; background: #6d2333; }
.tip-cost[data-tone="muted"] { color: #cfbda7; background: none; }
@media (max-height: 530px) {
  .hud-tooltip { font-size: 11px; padding: 8px 10px; }
}
</style>
