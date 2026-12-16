<script setup lang="ts">
import { computed, ref } from 'vue';
import { TUTORIAL_LESSONS, getTutorialLessonSpec, type TutorialLessonId } from '@data/tutorialLessons';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { getVoxelAvatarDataUrl, hasCustomAvatar } from '@renderer/voxelSprites';
import { useBattleStore } from '@ui/battleStore';
import CommandSeal from './CommandSeal.vue';
import LessonContents from './LessonContents.vue';

const store = useBattleStore();
const chapters = {
  basics: { name: '射程与反击', glyph: 'ranged' },
  hero_magic: { name: '高台与施法', glyph: 'spell' },
  deployment_class: { name: '布阵与协同', glyph: 'guard' },
} as const;
const cleared = computed(() => new Set(store.tutorialCompletedLessons));
const recommended = computed(() => TUTORIAL_LESSONS.find(item => !cleared.value.has(item.id)));
const selected = ref<TutorialLessonId>(recommended.value?.id ?? TUTORIAL_LESSONS[0].id);
const lesson = computed(() => getTutorialLessonSpec(selected.value));

// 演武有独立阵容，预览只读取本课初始兵力。
const troops = computed(() => lesson.value.leftSlots.filter(slot => slot.kind === 'creature').map(slot => {
  const def = TOUHOU_CATALOG.creatures[slot.defId];
  return { blueprint: def.voxelBlueprintId, label: def.name + ' × ' + (slot.count ?? 1) };
}));
</script>

<template>
  <div class="lesson-book">
    <div class="lesson-pages">
      <nav class="chapters touch-scroll" aria-label="演武课目">
        <h2 class="font-display"><span class="th-hanko">习</span>博丽神社演武课</h2>
        <button v-for="item in TUTORIAL_LESSONS" :key="item.id" type="button"
          :aria-pressed="selected === item.id" :title="item.subtitle" @click="selected = item.id">
          <CommandSeal :glyph="chapters[item.id].glyph" />
          <span>
            <small>{{ item.orderLabel }} · {{ item.estimatedTime }}</small>
            <strong class="font-display">{{ chapters[item.id].name }}</strong>
          </span>
          <em v-if="cleared.has(item.id)" class="passed">已通关</em>
          <em v-else-if="recommended?.id === item.id">推荐</em>
        </button>
        <div class="course-progress">
          <span>{{ recommended ? '修习进度' : '全课通关' }}</span>
          <i v-for="item in TUTORIAL_LESSONS" :key="item.id" :class="{ earned: cleared.has(item.id) }" />
          <b class="font-num">{{ cleared.size }} / {{ TUTORIAL_LESSONS.length }}</b>
        </div>
      </nav>
      <section :key="selected" class="lesson-page" :aria-label="lesson.title">
        <header class="lesson-mentor">
          <div class="duel-portrait">
            <img :src="getVoxelAvatarDataUrl('hero_reimu', 96)" alt="博丽灵梦" :class="hasCustomAvatar('hero_reimu') ? 'hd-avatar-art' : 'pixel-art'" />
          </div>
          <div>
            <h3 class="font-display">{{ lesson.title }}</h3>
            <p>{{ lesson.mentorQuote }}</p>
          </div>
        </header>
        <LessonContents :lesson="lesson" />
      </section>
    </div>
    <footer class="camp-foot">
      <span>{{ lesson.manualDeployment ? '战前布阵' : '直接开战' }}</span>
      <span class="lesson-squad">
        <img v-for="unit in troops" :key="unit.blueprint" :src="getVoxelAvatarDataUrl(unit.blueprint, 64)"
          :class="hasCustomAvatar(unit.blueprint) ? 'hd-avatar-art' : 'pixel-art'" :title="unit.label" :alt="unit.label" />
      </span>
      <button class="camp-primary" @click="store.startTutorialLesson(selected)">
        {{ cleared.has(selected) ? '重修' : '进入' }}{{ lesson.orderLabel }}
      </button>
    </footer>
  </div>
</template>

<style scoped>
.lesson-book, .lesson-page, .chapters { display: flex; min-height: 0; flex-direction: column; }
.lesson-book { flex: 1; }
.lesson-pages {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 31% minmax(0, 1fr);
}
.chapters {
  gap: 9px;
  padding: 22px 14px;
  overflow-y: auto;
  background: linear-gradient(#241720ed 45%,#27192080), url('../ink-ridge.svg') bottom right / 100% auto no-repeat;
  box-shadow: inset -1px 0 #bb885878, inset -7px 0 11px #11071270;
}
.chapters h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 17px;
  color: var(--gold-bright);
  padding: 0 8px 17px;
  background: var(--fine-gold) bottom / 100% 1px no-repeat;
}
.chapters .th-hanko { width: 24px; height: 24px; font-size: 14px; transform: rotate(-6deg); }
.chapters button {
  display: flex;
  align-items: center;
  text-align: left;
  gap: 11px;
  padding: 15px 9px;
  flex: none;
  border-left: 2px solid #99745a65;
  background: linear-gradient(90deg, #9c5c432b, transparent);
}
.chapters button:hover { background-color: #85493836; }
.chapters button[aria-pressed="true"] {
  background: var(--tex-asanoha), linear-gradient(90deg, #932e3b, #6d2233aa 77%,transparent);
  border-color: var(--gold-bright);
  color: #fff1c7;
}
.chapters .command-seal { width: 37px; flex: none; }
.chapters small { font-size: 11px; color: #e1bd8d; }
.chapters strong { display: block; font-size: 16px; }
.chapters em { margin-left: auto; font-style: normal; font-size: 11px; color: #ffdb91; }
.chapters .passed { color: #a5e2c5; }
.course-progress { display: flex; align-items: center; gap: 9px; margin: 8px; color: #dbbb92; font-size: 12px; }
.course-progress i { width: 8px; height: 8px; transform: rotate(45deg); border: 1px solid #cb955c; }
.course-progress i.earned { background: #ffdb91; box-shadow: 0 0 5px #eca25896; }
.course-progress b { margin-left: auto; color: #ffe2a6; font-size: 16px; }
.lesson-page { gap: 12px; padding: 18px var(--camp-gutter) 8px; }
.lesson-mentor {
  background: var(--fine-gold) bottom / 100% 1px no-repeat, radial-gradient(ellipse at 12% 50%, #aa4a3d44, transparent 72%);
  display: flex;
  gap: 19px;
  align-items: center;
  padding: 10px 12px 20px;
}
.lesson-mentor .duel-portrait { width: 68px; }
.lesson-mentor h3 { color: #ffe6ad; font-size: 19px; line-height: 1.35; }
.lesson-mentor p { margin-top: 6px; color: #eddbc4; line-height: 1.65; }
.lesson-squad { display: flex; align-items: center; gap: 5px; }
.lesson-squad img { width: 32px; height: 32px; object-fit: cover; box-shadow: 0 0 0 1px #b08855; }

@media (max-width: 900px), (max-height: 610px) {
  .chapters { gap: 5px; padding: 10px; }
  .chapters h2 { font-size: 14px; padding: 0 0 8px; }
  .chapters button { padding: 8px 5px; gap: 6px; }
  .chapters .command-seal { width: 28px; }
  .chapters small, .chapters em { font-size: 10px; }
  .chapters strong { font-size: 13px; }
  .course-progress { margin: 4px; gap: 6px; font-size: 11px; }
  .course-progress b { font-size: 13px; }
  .lesson-page { padding-block: 8px 3px; gap: 6px; }
  .lesson-mentor { gap: 12px; padding: 4px 6px 10px; }
  .lesson-mentor .duel-portrait { width: 42px; }
  .lesson-mentor h3 { font-size: 15px; }
  .lesson-mentor p { margin-top: 3px; line-height: 1.4; font-size: 11px; }
  .lesson-squad img { width: 25px; height: 25px; }
}
@media (max-height: 410px) {
  .chapters { padding-block: 6px; }
  .chapters button { padding-block: 5px; }
  .chapters h2 { display: none; }
}
@media (max-width: 620px) {
  .lesson-pages { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
  .chapters { display: grid; grid-template-columns: repeat(3,minmax(0, 1fr)); padding: 6px; }
  .chapters h2, .chapters .command-seal, .course-progress { display: none; }
  .chapters button { flex-direction: column; align-items: center; gap: 1px; padding: 4px 0; }
  .chapters small { font-size: 9px; }
  .lesson-mentor p { display: none; }
  .lesson-squad { display: none; }
}
</style>
