import type { Army, Faction, Phase, Troop } from './expedition';
import { surveyGround, type Survey } from './encounterSurvey';
import type { ValleyTile } from './valley';
import type { Reconnaissance } from './visibility';

export type Battlefield = 'bridge' | 'grove' | 'ridge' | 'marsh';
export type Detachment = { faction: Faction; troops: readonly Pick<Troop, 'unit' | 'count'>[] };
export interface Encounter {
  title: string;
  field: Battlefield;
  phase: Phase;
  seed: number;
  left: Detachment;
  right: Detachment;
  source: 'scouted' | 'local' | 'study';
  survey?: Survey;
  // 以进攻方向为横轴。负值落在上翼，正值落在下翼。
  bank: -1 | 0 | 1;
  heights: number;
  woods: number;
  crags: number;
  // 两环内林地和岩壁偏向的侧翼。零表示两翼匀称。
  woodBias: number;
  cragBias: number;
}

export const locations = {
  bridge: { name: '红枫大桥', feature: '隔河列阵，争夺桥面',
    enemy: { faction: '力量', troops: [{ unit: 'creature_might_oni_vanguard', count: 12 }, { unit: 'creature_red_chain_warrior', count: 4 }] },
    seed: 1143, bank: 0, heights: -0.4, woods: 0.4, crags: 0.12 },
  grove: { name: '枫林参道', feature: '林间交锋，借树丛掩护',
    enemy: { faction: '自然', troops: [{ unit: 'creature_nature_white_wolf', count: 16 }, { unit: 'creature_nature_wind_ranger', count: 6 }] },
    seed: 811, bank: 0, heights: 0.23, woods: 0.9, crags: 0.08 },
  ridge: { name: '霜松古道', feature: '山口对垒，抢占两翼高地',
    enemy: { faction: '秩序', troops: [{ unit: 'creature_combat_mk2', count: 4 }, { unit: 'creature_lunar_slinger', count: 18 }] },
    seed: 287, bank: 0, heights: -0.8, woods: 0.36, crags: 0.76 },
  marsh: { name: '苇洲浅滩', feature: '沿泽布阵，绕开深水',
    enemy: { faction: '死亡', troops: [{ unit: 'creature_ferryman', count: 7 }, { unit: 'creature_headless_knight', count: 1 }] },
    seed: 528, bank: 1, heights: 0.25, woods: 0.23, crags: 0.1 },
} as const satisfies Record<Battlefield, Pick<Encounter, 'seed' | 'bank' | 'heights' | 'woods' | 'crags'> &
  { name: string; feature: string; enemy: Detachment }>;

function detach({ faction, troops }: Detachment): Detachment {
  return { faction, troops: troops.map(({ unit, count }) => ({ unit, count })) };
}

// 典型地貌配独立假想敌，不借用或透露未侦察的营地。
export function fieldStudy(army: Army, phase: Phase, field: Battlefield): Encounter {
  const { name, enemy, seed, bank, heights, woods, crags } = locations[field];
  return { title: name, phase, field, seed, bank, heights, woods, crags, woodBias: 0, cragBias: 0,
    left: detach(army), right: detach(enemy), source: 'study' };
}

export function localEncounter(army: Army, phase: Phase, sight: Reconnaissance<ValleyTile>, key: string,
  arrivedFrom?: string): Encounter | undefined {
  const info = sight.inspect(key);
  const origin = (arrivedFrom ? sight.tiles.get(arrivedFrom) : undefined) ?? sight.tiles.get(army.tile);
  if (!origin || info.level === 'unknown' || info.level === 'light') return;
  const center = info.tile;
  const defending = info.level === 'scouted' && info.contact && info.contact.faction !== army.faction
    ? info.report : undefined;
  const ground = surveyGround(sight.tiles, center, origin);
  const study = fieldStudy(army, phase, ground.field);
  return {
    ...study, ...ground, source: defending ? 'scouted' : 'local', right: defending ? detach(defending) : study.right,
    seed: ((Math.imul(center.q, 73856093) ^ Math.imul(center.r, 19349663) ^ 1143) >>> 0) % 65521,
  };
}
