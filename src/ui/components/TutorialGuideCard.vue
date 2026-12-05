<script setup lang="ts">
/**
 * 战场左下角「博丽演武教习笺」（仅独立新手教程模式展示）
 * - 提供「演武目标（实时勾亮）」与「机制速查（高台加成、单位/法术等级、远程遮挡衰减、施法与蓝条）」双页签
 * - 支持一键收折为极简浮签，绝不遮挡战场中央与顶部行动条
 */
import { computed, ref, watch } from 'vue';
import { getVoxelAvatarDataUrl, hasCustomAvatar } from '@renderer/voxelSprites';
import { useBattleStore } from '@ui/battleStore';
import { useViewportInput } from '@ui/composables/useViewportInput';

const store = useBattleStore();
const { isCompactLandscape, isTinyHeight } = useViewportInput();

const activePanel = ref<'objectives' | 'notes'>('objectives');
const lesson = computed(() => store.currentTutorialLesson);
const reimuAvatarUrl = computed(() => getVoxelAvatarDataUrl('hero_reimu', 48));
const completedSet = computed(() => new Set(store.tutorialCompletedObjectives));
const completedCount = computed(() => store.tutorialCompletedObjectives.length);
const totalCount = computed(() => lesson.value.objectives.length);
const nextObjective = computed(() => store.currentTutorialNextObjective);

// 切换课程时自动切回目标指引页签
watch(
  () => store.tutorialLessonId,
  () => {
    activePanel.value = 'objectives';
  },
);
</script>

<template>
  <aside
    v-if="store.isTutorialMode && store.activeScreen === 'battle'"
    aria-label="新手教程指引卡"
    class="pointer-events-auto absolute left-2.5 z-30 select-none sm:left-3"
    :class="store.touchActionSummary ? 'bottom-16' : 'bottom-2.5 sm:bottom-3'"
  >
    <!-- 收折态：极简漆金教习小签 -->
    <button
      v-if="store.tutorialGuideCollapsed"
      type="button"
      class="urushi-slip flex items-center gap-2 border-[#e0b868] px-2.5 py-1.5 text-left transition hover:border-[#fff0bd]"
      @click="store.toggleTutorialGuideCollapsed()"
    >
      <span class="th-hanko px-1.5 py-0.5 text-[9.5px]">教</span>
      <span class="font-display text-[11px] font-bold text-[#f5df9e]">
        {{ lesson.orderLabel }} · {{ lesson.title }}
      </span>
      <span class="font-num border border-[#54d4a8]/55 bg-[#103428] px-1.5 py-px text-[9.5px] font-bold text-[#9ef5d4]">
        {{ completedCount }}/{{ totalCount }}
      </span>
      <span class="text-[10px] text-[#cabba2]">▴</span>
    </button>

    <!-- 展开态：完整演武教习卡片 -->
    <div
      v-else
      class="urushi-slip flex max-h-[min(78dvh,470px)] flex-col overflow-hidden border-[#cfa75b]"
      :class="isCompactLandscape || isTinyHeight ? 'w-[274px] p-2.5' : 'w-[322px] p-3'"
    >
      <!-- 顶部课号与收折按钮 -->
      <div class="flex items-center justify-between gap-2 border-b border-[#99763a]/35 pb-1.5">
        <div class="flex min-w-0 items-center gap-1.5">
          <span class="th-hanko shrink-0 px-1.5 py-0.5 text-[9.5px]">教</span>
          <div class="font-display truncate text-xs font-bold text-[#f5df9e]">
            {{ lesson.orderLabel }} · {{ lesson.title }}
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-1.5">
          <span class="font-num border border-[#54d4a8]/55 bg-[#103428] px-1.5 py-px text-[9.5px] font-bold text-[#9ef5d4]">
            {{ completedCount }}/{{ totalCount }}
          </span>
          <button
            type="button"
            class="brass-action-btn px-1.5 py-0.5 text-[9.5px] text-[#cabba2]"
            title="收折教习笺"
            @click="store.toggleTutorialGuideCollapsed()"
          >
            收起
          </button>
        </div>
      </div>

      <!-- 双页签切换：实战目标 / 机制速查 -->
      <div class="mt-2 grid grid-cols-2 gap-1">
        <button
          type="button"
          class="lacquer-plaque-btn font-display py-1 text-[10.5px] font-bold"
          :class="activePanel === 'objectives' ? 'lacquer-plaque-btn-active text-[#f5df9e]' : 'text-[#a89a86]'"
          @click="activePanel = 'objectives'"
        >
          实战目标 ({{ completedCount }}/{{ totalCount }})
        </button>
        <button
          type="button"
          class="lacquer-plaque-btn font-display py-1 text-[10.5px] font-bold"
          :class="activePanel === 'notes' ? 'lacquer-plaque-btn-active text-[#ffe49e]' : 'text-[#a89a86]'"
          @click="activePanel = 'notes'"
        >
          📘 机制速查 ({{ lesson.keyNotes.length }})
        </button>
      </div>

      <!-- 主体滚动区 -->
      <div class="touch-scroll mt-2 min-h-0 flex-1 overflow-y-auto pr-0.5">
        <!-- 页签 1：实战目标与当前重点指引 -->
        <template v-if="activePanel === 'objectives'">
          <div class="urushi-plaque flex items-start gap-2 p-2">
            <img
              :src="reimuAvatarUrl"
              alt="博丽灵梦"
              class="h-9 w-9 shrink-0 border border-[#cfa75b]/70 object-cover"
              :class="hasCustomAvatar('hero_reimu') ? 'hd-avatar-art' : 'pixel-art'"
            />
            <div class="min-w-0 flex-1 text-[10.5px] leading-relaxed text-[#ece0ca]">
              <template v-if="nextObjective">
                <div class="font-display text-[10.5px] font-bold text-[#ffe29e]">
                  当前指引 · {{ nextObjective.title }}
                </div>
                <p class="mt-0.5 text-[10px] leading-snug text-[#cabba2]">
                  {{ nextObjective.hint }}
                </p>
              </template>
              <template v-else>
                <div class="font-display text-[10.5px] font-bold text-[#9ef5d4]">
                  本课全部目标已达成 ✓
                </div>
                <p class="mt-0.5 text-[10px] leading-snug text-[#cabba2]">
                  {{ lesson.completionText }}
                </p>
              </template>
            </div>
          </div>

          <ul class="mt-2 space-y-1 text-[10.5px]">
            <li
              v-for="obj in lesson.objectives"
              :key="obj.key"
              class="flex items-start gap-1.5 border px-2 py-1 transition"
              :class="
                completedSet.has(obj.key)
                  ? 'border-[#54d4a8]/40 bg-[#0e261f]/80 text-[#9ef5d4]'
                  : nextObjective?.key === obj.key
                    ? 'border-[#e6be6a]/70 bg-[#2d2114]/90 text-[#fff0c4]'
                    : 'border-[#99763a]/25 bg-[#120d15]/70 text-[#9d8f7b]'
              "
            >
              <span class="font-num mt-px shrink-0 text-[10px] font-bold">
                {{ completedSet.has(obj.key) ? '✓' : nextObjective?.key === obj.key ? '▸' : '○' }}
              </span>
              <span
                class="min-w-0 leading-snug"
                :class="completedSet.has(obj.key) ? 'line-through opacity-85' : ''"
              >
                {{ obj.title }}
              </span>
            </li>
          </ul>
        </template>

        <!-- 页签 2：本课核心机制数值速查 -->
        <div v-else class="space-y-1.5">
          <div
            v-for="note in lesson.keyNotes"
            :key="note.label"
            class="washi-recess border-l-2 border-l-[#cfa75b] px-2.5 py-2"
          >
            <div class="font-display text-[10.5px] font-bold text-[#ffe29e]">
              {{ note.label }}
            </div>
            <p class="mt-0.5 text-[10px] leading-relaxed text-[#d9ccb6]">
              {{ note.detail }}
            </p>
          </div>
        </div>
      </div>

      <!-- 底部快捷控制条 -->
      <div class="mt-2 flex items-center gap-1.5 border-t border-[#99763a]/30 pt-2">
        <button
          type="button"
          class="brass-action-btn font-display flex-1 py-1 text-[10px] text-[#e6d6b8]"
          @click="store.restartCurrentTutorial()"
        >
          重修本课
        </button>
        <button
          v-if="store.nextTutorialLessonId"
          type="button"
          class="brass-action-btn font-display flex-1 py-1 text-[10px] text-[#9ef5d4]"
          @click="store.startTutorialLesson(store.nextTutorialLessonId)"
        >
          跳至下一课
        </button>
        <button
          type="button"
          class="brass-action-btn font-display px-2.5 py-1 text-[10px] text-[#cabba2]"
          @click="store.returnToHome()"
        >
          回首页
        </button>
      </div>
    </div>
  </aside>
</template>
