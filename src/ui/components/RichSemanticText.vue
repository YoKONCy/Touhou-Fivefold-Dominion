<script setup lang="ts">
/**
 * 语义着色富文本渲染器（纯 Token 遍历，零 v-html）
 * 数值使用数字字体，战斗术语沿用正文字体，生物类型可附加像素微标。
 */
import { computed } from 'vue';
import PixelBadgeIcon from '@ui/components/PixelBadgeIcon.vue';
import { tokenizeSemanticText } from '@ui/semanticFormat';

const props = withDefaults(
  defineProps<{
    text: string;
    showInlineIcons?: boolean;
  }>(),
  {
    showInlineIcons: true,
  },
);

const tokens = computed(() => tokenizeSemanticText(props.text));
</script>

<template>
  <span>
    <template v-for="(tok, idx) in tokens" :key="idx">
      <template v-if="tok.kind === 'plain'">{{ tok.text }}</template>
      <span
        v-else
        class="font-semibold"
        :class="{
          'inline-flex items-center': showInlineIcons && tok.icon,
          'font-num': tok.kind === 'quantity' || tok.kind === 'deltaPos' || tok.kind === 'deltaNeg',
        }"
        :style="{ color: tok.color }"
      >
        <PixelBadgeIcon
          v-if="showInlineIcons && tok.icon"
          :name="tok.icon"
          size-class="mr-0.5 inline-block h-3 w-3 shrink-0"
        />{{ tok.text }}
      </span>
    </template>
  </span>
</template>
