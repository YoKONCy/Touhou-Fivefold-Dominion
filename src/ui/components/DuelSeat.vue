<script setup lang="ts">
import { computed } from 'vue';
import { PLAYABLE_FACTION_META, type PlayableFactionId, type LineupVariant } from '@data/battlePresets';
import { FACTION_HERO_BLUEPRINT } from '@ui/factionPortraits';
import { getVoxelAvatarDataUrl, hasCustomAvatar } from '@renderer/voxelSprites';

const props = defineProps<{
  side: 'left' | 'right';
  label: string;
  faction?: PlayableFactionId;
  lineup?: LineupVariant;
}>();
const hero = computed(() => props.faction && FACTION_HERO_BLUEPRINT[props.faction]);
const meta = computed(() => props.faction && PLAYABLE_FACTION_META[props.faction]);
</script>

<template>
  <div class="duel-seat" :data-side="side">
    <div class="duel-portrait">
      <img v-if="hero" :src="getVoxelAvatarDataUrl(hero, 96)" :class="hasCustomAvatar(hero) ? 'hd-avatar-art' : 'pixel-art'" alt="" />
      <span v-else class="font-display">待</span>
    </div>
    <div class="duel-text">
      <div class="seat-owner">
        <span class="side-pennant">{{ side === 'left' ? '红' : '蓝' }}</span>
        <b class="truncate" :title="label">{{ label }}</b>
        <slot />
      </div>
      <strong class="font-display">{{ meta?.heroName ?? '等待对手' }}</strong>
      <p v-if="meta && lineup">{{ meta.name }} · {{ lineup }} {{ meta[`variant${lineup}Name`] }}</p>
      <p v-else>可分享房号邀请好友</p>
    </div>
  </div>
</template>
