<script setup lang="ts">
import { computed } from 'vue';
import { useBattleStore } from '@ui/battleStore';
import LessonContents from './LessonContents.vue';

const store = useBattleStore();
const lesson = computed(() => store.currentTutorialLesson);
</script>

<template>
  <aside v-if="store.isTutorialMode && store.activeScreen === 'battle'" aria-label="实战教习"
    class="tutorial-guide urushi-slip pointer-events-auto absolute left-2.5 z-30 select-none"
    :class="{ folded: store.tutorialGuideCollapsed, raised: store.touchActionSummary }">
    <button class="guide-head" :aria-expanded="!store.tutorialGuideCollapsed"
      :title="store.tutorialGuideCollapsed ? '展开教习' : '收起教习'" @click="store.toggleTutorialGuideCollapsed()">
      <span class="th-hanko">教</span>
      <b class="font-display">{{ lesson.orderLabel }}</b>
      <span class="steps" aria-hidden="true">
        <i v-for="item in lesson.objectives" :key="item.key"
          :class="{ cleared: store.tutorialCompletedObjectives.includes(item.key), current: store.currentTutorialNextObjective?.key === item.key }" />
      </span>
      <strong class="font-num">{{ store.tutorialCompletedObjectives.length }} / {{ lesson.objectives.length }}</strong>
      <span>{{ store.tutorialGuideCollapsed ? '展开' : '收起' }}</span>
    </button>
    <template v-if="!store.tutorialGuideCollapsed">
      <LessonContents :key="lesson.id" :lesson="lesson" :done="store.tutorialCompletedObjectives" />
      <footer>
        <button @click="store.restartCurrentTutorial()">重修</button>
        <button v-if="store.nextTutorialLessonId" @click="store.startTutorialLesson(store.nextTutorialLessonId)">下一课</button>
        <button @click="store.returnToHome()">回首页</button>
      </footer>
    </template>
  </aside>
</template>

<style scoped>
.tutorial-guide {
  bottom: 10px;
  display: flex;
  flex-direction: column;
  width: min(284px, calc(100% - 20px));
  max-height: min(57dvh, 352px);
  padding: 0 10px;
  font-size: 11px;
}
.tutorial-guide.raised { bottom: 64px; max-height: min(352px, calc(100% - 124px)); }
.guide-head, footer { flex: none; display: flex; align-items: center; gap: 9px; }
.guide-head { min-height: 34px; color: #e5c6a2; }
.guide-head b { color: #ffe19d; font-size: 12px; }
.guide-head strong { color: #f8ddaf; margin-left: auto; font-size: 12px; }
.th-hanko { width: 18px; height: 18px; }
.steps { display: flex; gap: 5px; }
.steps i { width: 6px; height: 6px; transform: rotate(45deg); border: 1px solid #ae8458; }
.steps .cleared { background: #93dbaf; border-color: #66b78c; }
.steps .current { background: #f2bc6f; }
.folded { width: max-content; max-width: calc(100% - 20px); }
footer { margin-top: 7px; border-top: 1px solid var(--edge-ink); }
footer button { min-height: 29px; padding-inline: 4px; color: #debf9b; }
footer button:hover, .guide-head:hover { color: #ffecb0; }
footer button:last-child { margin-left: auto; }
@media (max-height: 540px) {
  .tutorial-guide { bottom: 5px; width: min(244px, calc(100% - 20px)); max-height: min(230px, 65dvh); }
  .guide-head { min-height: 27px; }
  footer button { min-height: 25px; }
}
</style>
