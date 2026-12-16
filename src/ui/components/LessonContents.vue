<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { TutorialLessonSpec, TutorialObjectiveKey } from '@data/tutorialLessons';

const props = defineProps<{ lesson: TutorialLessonSpec; done?: TutorialObjectiveKey[] }>();
const current = computed(() => props.lesson.objectives.find(item => !props.done?.includes(item.key)));
const panel = ref<'now' | 'plan' | 'notes'>(props.done ? 'now' : 'plan');
const expanded = ref(current.value?.key);
watch(current, step => { expanded.value = step?.key; });
</script>

<template>
  <div class="lesson-contents" :class="{ compact: done }">
    <div class="camp-choice" role="group" aria-label="教学内容">
      <button v-if="done" :aria-pressed="panel === 'now'" @click="panel = 'now'">当前指引</button>
      <button :aria-pressed="panel === 'plan'" @click="panel = 'plan'">实战目标</button>
      <button :aria-pressed="panel === 'notes'" @click="panel = 'notes'">机制速查</button>
    </div>
    <div :key="panel" class="lesson-text touch-scroll">
      <div v-if="panel === 'now'" class="instruction" aria-live="polite">
        <strong>{{ current?.title ?? '本课目标已完成' }}</strong>
        <p>{{ current?.hint ?? lesson.completionText }}</p>
      </div>
      <ol v-else-if="panel === 'plan'">
        <li v-for="(step, index) in lesson.objectives" :key="step.key"
          :class="{ cleared: done?.includes(step.key), active: expanded === step.key }">
          <button :aria-expanded="expanded === step.key" @click="expanded = expanded === step.key ? undefined : step.key">
            <b class="font-num">{{ done?.includes(step.key) ? '✓' : index + 1 }}</b>
            <span>{{ step.title }}</span>
            <i aria-hidden="true">{{ expanded === step.key ? '−' : '＋' }}</i>
          </button>
          <p v-if="expanded === step.key">{{ step.hint }}</p>
        </li>
      </ol>
      <dl v-else>
        <div v-for="note in lesson.keyNotes" :key="note.label">
          <dt class="font-display">{{ note.label }}</dt>
          <dd>{{ note.detail }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>

<style scoped>
.lesson-contents { --indent: 39px; display: flex; flex-direction: column; min-height: 0; font-size: 14px; }
.camp-choice { flex: none; }
.lesson-text { min-height: 0; overflow-y: auto; margin-top: 8px; scrollbar-width: thin; scrollbar-color: #936348 #23161e; }
li, dl > div { border-bottom: 1px solid var(--edge-ink); }
li button { display: flex; align-items: center; width: 100%; gap: 10px; padding: 10px 6px; text-align: left; }
li b { display: grid; place-items: center; width: 23px; height: 23px; flex: none; background: #4a2b2d; color: #edc385; border: 1px solid #ae794b; }
li i { margin-left: auto; color: #d7a971; font-style: normal; }
li.active { background: linear-gradient(90deg,#a448382f,transparent); }
li:hover button, li.active button, dt, .instruction strong { color: #ffdda0; }
li.active b { background: #902d37; color: #fff2bf; }
li.cleared b { background: #1c483d; border-color: #579780; color: #a4edbe; }
li p, dl > div { padding: 0 12px 12px var(--indent); }
dl > div { padding: 10px; }
dt { font-weight: 700; margin-bottom: 3px; }
li p, dd, .instruction p { font-size: 13px; color: #dbc7b0; line-height: 1.75; }
.instruction p { margin-top: 4px; }
.compact { --indent: 28px; font-size: 11px; }
.compact .camp-choice button { min-height: 26px; padding: 3px 1px; }
.compact li button { padding: 6px 2px; gap: 6px; }
.compact li b { width: 18px; height: 18px; }
.compact dl > div { padding: 5px 0; }
.compact :is(p, dd) { font-size: 11px; line-height: 1.6; }
@media (max-height: 630px), (max-width: 840px) {
  .lesson-contents:not(.compact) { --indent: 32px; font-size: 12px; }
  .camp-choice button { min-height: 28px; padding-block: 3px; }
  .lesson-text { margin-top: 4px; }
  li button { padding: 6px 4px; gap: 8px; }
  li b { width: 20px; height: 20px; }
  li p, dd { font-size: 11px; line-height: 1.55; }
  li p { padding-bottom: 6px; }
  dl > div { padding: 6px; }
}
</style>
