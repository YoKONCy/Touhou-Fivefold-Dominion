import type { DotId } from './dot';
import type { motes } from './aura/marks';
import { sampleKeys, travelProgress } from './motionCurves';

// 起飞、巡航、俯冲和收势各有自己的高度谱。起落时的负值只压低重心，不让脚穿地。
function flight<const T extends string>(
  kind: T, mote: keyof typeof motes, frequency: number, speed: number, pitch: number,
  stroke: number, heights: [number, number, number, number, number, number, number],
) {
  return { kind, mote, frequency, speed, pitch, stroke, heights: [0, ...heights, 0] };
}

// 频率为每秒的完整身体周期。高度按战场虚拟像素计，短途按实际距离收敛。
// 这里只登记天生的飞行形态，是否可以飞仍由当前战局的能力决定。
const flights = {
  hero_reimu: flight('shrine', 'scarlet', 1.8, 1.00, 3, 0.8, [5, 14, 21, 23, 21, 15, 6]),
  creature_hakurei_seraph: flight('seraph', 'sun', 2.5, 0.93, 6, 2.5, [-1, 17, 30, 36, 33, 22, 6]),
  creature_yinyang_turret: flight('orb', 'gem', 1.7, 0.87, 0, 1.0, [9, 18, 19, 17, 19, 17, 7]),
  creature_autonomous_drone: flight('rotor', 'bolt', 3.6, 1.19, 11, 0.3, [10, 16, 16, 16, 16, 17, 9]),

  hero_remilia: flight('scarlet', 'scarlet', 2.9, 1.08, 8, 2.3, [2, 20, 29, 26, 18, 11, 9]),
  creature_koakuma_imp: flight('imp', 'dream', 4.6, 1.05, 9, 2.1, [4, 17, 14, 21, 20, 13, 8]),
  creature_wraith_spirit: flight('wisp', 'spirit', 3.1, 1.03, 0, 2.3, [7, 17, 13, 9, 13, 20, 10]),
  creature_hell_raven: flight('raven', 'coal', 3.4, 1.14, 10, 2.5, [-1, 19, 30, 28, 16, 9, 6]),
  creature_crimson_vampire: flight('bat', 'scarlet', 4.4, 1.17, 8, 2.4, [6, 21, 16, 11, 22, 25, 9]),
  creature_bone_dragon: flight('bone', 'spirit', 1.95, 0.86, 5, 3.1, [-2, 10, 29, 34, 29, 23, 4]),

  hero_marisa: flight('broom', 'sun', 2.3, 1.22, 12, 0.8, [1, 10, 15, 16, 14, 10, 6]),
  creature_grimoire: flight('folio', 'dream', 3, 0.98, 6, 1.6, [6, 13, 19, 16, 19, 17, 9]),
  creature_efreet: flight('jet', 'coal', 2.8, 1.09, 9, 1.6, [8, 24, 27, 21, 17, 17, 5]),
  creature_crimson_dragon: flight('wyrm', 'fire', 2.2, 0.94, 8, 3.2, [-2, 16, 32, 39, 32, 17, 3]),

  creature_nature_sprite: flight('sprite', 'sun', 4.8, 1.14, 7, 2.0, [7, 17, 21, 15, 11, 18, 7]),
  creature_nature_sky_eagle: flight('soar', 'crystal', 2.25, 1.1, 8, 2, [1, 22, 32, 34, 31, 22, 7]),
  creature_nature_phoenix: flight('plume', 'fire', 2.45, 1.03, 6, 2.6, [4, 20, 31, 32, 36, 30, 12]),
  creature_nature_faerie_spirit: flight('faerie', 'water', 3.6, 0.98, 4, 1.5, [10, 21, 25, 23, 20, 23, 11]),
  creature_nature_tengu: flight('tengu', 'spirit', 3.2, 1.23, 13, 1.6, [-1, 21, 24, 17, 9, 6, 5]),
  creature_nature_air_elem: flight('vortex', 'crystal', 2.65, 1.19, 6, 1.9, [11, 24, 18, 13, 16, 24, 13]),
  creature_nature_fire_elem: flight('ember', 'fire', 3.15, 1.05, 9, 1.2, [4, 11, 17, 21, 19, 13, 4]),
  creature_might_crimson_thunderbird: flight('thunder', 'bolt', 2.85, 1.16, 11, 3.3, [-2, 23, 39, 35, 24, 11, 4]),
} satisfies Partial<Record<DotId, ReturnType<typeof flight>>>;

export type Flight = (typeof flights)[keyof typeof flights];

export function nativeFlight(id: string): Flight | undefined {
  return Object.hasOwn(flights, id) ? flights[id as keyof typeof flights] : undefined;
}

export function flightPlan(id: string, distance: number) {
  const style = nativeFlight(id);
  const travelMs = style
    ? (290 + Math.min(435, distance * 1.02)) / style.speed
    : Math.min(448, Math.max(224, distance * 2));
  // 化蝠、化灵在起终点各留一次短闪，短途也能完整演完至少一个飞行周期。
  const kind = style?.kind;
  const form = kind === 'bat' || kind === 'wisp' ? kind : undefined;
  const morphMs = form ? 42 : 0;
  const duration = travelMs + morphMs * 2;
  const cycles = Math.max(1, Math.round(travelMs * (style?.frequency ?? 2.75) / 1000));
  const size = Math.min(1, 0.48 + distance / 380);
  const peak = Math.min(34, 16 + distance * 0.08);
  const morph = morphMs / duration;
  const approach = morph ? 0 : Math.min(0.13, 54 / duration);
  return { style, duration, cycles, size, peak, form, morph, approach } as const;
}

export type FlightPlan = ReturnType<typeof flightPlan>;

function cruise(t: number, edge: number) {
  return Math.max(0, Math.min(1, (t - edge) / (1 - 2 * edge)));
}

export function flightCycle({ approach, morph, cycles }: FlightPlan, t: number) {
  return cycles * cruise(t, morph || approach);
}

export function flightProgress(plan: FlightPlan, t: number) {
  const kind = plan.style?.kind;
  if (!kind) return travelProgress(t, 0.5);
  if (plan.morph) t = cruise(t, plan.morph);
  // 旋翼先垂直拔高再平移，猛禽蹬离后加速，灵体没有蹬地的停顿。
  if (kind === 'rotor' || kind === 'orb') return travelProgress(Math.max(0, Math.min(1, (t - 0.09) / 0.82)), 0.18);
  if (kind === 'wisp' || kind === 'vortex' || kind === 'faerie') return travelProgress(t, 0.2);
  if (kind === 'tengu' || kind === 'broom' || kind === 'thunder') return travelProgress(Math.max(0, (t - 0.1) / 0.9), 0.27);
  return travelProgress(t, 0.32);
}

export function flightLift(plan: FlightPlan, t: number) {
  const style = plan.style;
  if (!style) return Math.sin(t * Math.PI) * plan.peak;
  // 翼尖下压稍后，躯干才被气流托起。
  const beat = Math.sin((flightCycle(plan, t) - 0.24) * Math.PI * 2);
  return plan.size * (sampleKeys(style.heights, t * 8) + beat * style.stroke * Math.sin(t * Math.PI));
}

export function flightPitch(plan: FlightPlan, t: number) {
  const style = plan.style;
  if (!style) return 0;
  const dive = flightLift(plan, Math.max(0, t - 0.04)) - flightLift(plan, Math.min(1, t + 0.04));
  const brake = style.kind === 'rotor' || style.kind === 'broom' ? 1.45 : 0.86;
  const lean = Math.sin(Math.PI * t) - brake * Math.sin(Math.max(0, t - 0.72) * Math.PI / 0.28);
  return (style.pitch * lean + dive * 0.48 * Math.sin(t * Math.PI)) * Math.PI / 180;
}
