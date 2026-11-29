import type { ArtifactDef, ArtifactSetDef } from './types';

/** 同类物品依次使用第一个空位。双手武器同时占用主手和副手。 */
const POSITIONS = {
  head: ['head'], neck: ['neck'], shoulders: ['shoulders'], armor: ['armor'], feet: ['feet'],
  weapon: ['weapon'], offhand: ['offhand'], ranged: ['ranged'], ring: ['ring1', 'ring2'],
  accessory: ['pocket1', 'pocket2', 'pocket3', 'pocket4'],
} as const satisfies Record<Exclude<ArtifactDef['slot'], 'twoHands'>, readonly string[]>;

export type EquipmentPosition = (typeof POSITIONS)[keyof typeof POSITIONS][number];

/** 从英雄已有的神器编号列表分配实际占位，属性、套装与详情页共用同一结果。 */
export function resolveHeroEquipment(ids: readonly string[], artifacts: Record<string, ArtifactDef>) {
  const bySlot: Partial<Record<EquipmentPosition, ArtifactDef>> = {};
  const equipped: ArtifactDef[] = [];
  for (const id of ids) {
    const item = artifacts[id];
    if (!item) continue;
    if (item.slot === 'twoHands') {
      if (bySlot.weapon || bySlot.offhand) continue;
      bySlot.weapon = bySlot.offhand = item;
    } else {
      const position = POSITIONS[item.slot].find((slot) => !bySlot[slot]);
      if (!position) continue;
      bySlot[position] = item;
    }
    equipped.push(item);
  }
  return { bySlot, equipped };
}

export function getEquippedSets(equipped: readonly ArtifactDef[], sets: Record<string, ArtifactSetDef>) {
  const pieces = new Map<string, Set<string>>();
  for (const item of equipped) {
    if (!item.setId) continue;
    const ids = pieces.get(item.setId) ?? new Set<string>();
    ids.add(item.id);
    pieces.set(item.setId, ids);
  }
  return Array.from(pieces).flatMap(([id, ids]) => {
    const set = sets[id];
    return set && ids.size >= set.requiredCount ? [set] : [];
  });
}
