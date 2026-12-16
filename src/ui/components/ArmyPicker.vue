<script setup lang="ts">
/** 战前与战中共用选阵。兵种和数量直接来自开战用的编队。 */
import { computed, ref, watch } from 'vue';
import { buildFactionArmySlots, PLAYABLE_FACTION_META, TOUHOU_CATALOG, type LineupVariant, type PlayableFactionId } from '@data/battlePresets';
import { getVoxelAvatarDataUrl, hasCustomAvatar } from '@renderer/voxelSprites';
import { FACTION_HERO_BLUEPRINT } from '@ui/factionPortraits';

const props = defineProps<{
  side: 'left' | 'right';
  faction: PlayableFactionId;
  lineup: LineupVariant;
  disabled?: boolean;
  compact?: boolean;
}>();
const emit = defineEmits<{
  'update:faction': [value: PlayableFactionId];
  'update:lineup': [value: LineupVariant];
}>();
const meta = computed(() => PLAYABLE_FACTION_META[props.faction]);
const troops = computed(() => buildFactionArmySlots(props.faction, props.side, props.lineup)
  .filter(slot => slot.kind === 'creature')
  .map(slot => {
    const def = TOUHOU_CATALOG.creatures[TOUHOU_CATALOG.creatureIdAliases?.[slot.defId] ?? slot.defId];
    return { name: def.name, blueprint: def.voxelBlueprintId, count: slot.count ?? 1 };
  }));
const inspected = ref<number | null>(null);
watch(() => troops.value, () => { inspected.value = null; });
</script>

<template>
  <div class="army-picker" :data-side="side">
    <div class="general-row" role="group" :aria-label="side === 'left' ? '红方阵营' : '蓝方阵营'">
      <button v-for="(id, f) in FACTION_HERO_BLUEPRINT" :key="f" type="button"
        :style="{ '--school': PLAYABLE_FACTION_META[f].themeColor }"
        :disabled="disabled" :aria-pressed="faction === f"
        :aria-label="PLAYABLE_FACTION_META[f].short + ' · ' + PLAYABLE_FACTION_META[f].heroName"
        :title="PLAYABLE_FACTION_META[f].name + ' · ' + PLAYABLE_FACTION_META[f].heroName"
        @click="emit('update:faction', f)">
        <img :src="getVoxelAvatarDataUrl(id, 64)" :class="hasCustomAvatar(id) ? 'hd-avatar-art' : 'pixel-art'" alt="" />
        {{ PLAYABLE_FACTION_META[f].short }}
      </button>
    </div>
    <div class="camp-choice army-paths" role="group" aria-label="兵营路线">
      <button v-for="v in (['A', 'B', 'C'] as const)" :key="v" type="button"
        :disabled="disabled" :aria-pressed="lineup === v" :title="meta[`variant${v}Summary`]"
        @click="emit('update:lineup', v)">
        <b class="font-num">{{ v }}</b> {{ meta[`variant${v}Name`] }}
      </button>
    </div>
    <div v-if="!compact" class="muster-line" role="group" aria-label="出战兵力">
      <button v-for="(troop, i) in troops" :key="troop.blueprint" type="button"
        :aria-label="troop.name + ' × ' + troop.count" :data-lit="inspected === i"
        @mouseenter="inspected = i" @focus="inspected = i" @click="inspected = i"
        @mouseleave="inspected = null" @blur="inspected = null">
        <img :src="getVoxelAvatarDataUrl(troop.blueprint, 64)" :class="hasCustomAvatar(troop.blueprint) ? 'hd-avatar-art' : 'pixel-art'" alt="" />
        <b class="font-num">{{ troop.count }}</b>
      </button>
    </div>
    <p class="army-note">
      <strong v-if="inspected !== null && troops[inspected]">{{ troops[inspected].name }} × {{ troops[inspected].count }}</strong>
      <template v-else>{{ meta[`variant${lineup}Summary`] }}</template>
    </p>
  </div>
</template>
