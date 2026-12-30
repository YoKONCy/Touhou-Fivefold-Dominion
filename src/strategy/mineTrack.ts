import { sites } from './regions';

const silver = sites.find(site => site.kind === 'mine')!;
export const pits = [
  { x: 302, v: 357, snow: false, side: 1, lead: 39, radius: 51, siding: 29 },
  { x: silver.x, v: silver.v, snow: true, side: -1, lead: 6, radius: 21, siding: 31 },
] as const;

export type Pit = typeof pits[number];

export const railHead = 2.16;
export const bendEnd = (p: Pit) => p.lead + p.radius * Math.PI / 2;
export const wagonPosition = (p: Pit) => bendEnd(p) + p.siding - 17.7;

// 负里程位于洞内。直段、四分之一圆弧和卸车段处处相切，左右钢轨按法向等距偏移。
export function trackPoint(p: Pit, distance: number, offset = 0) {
  const angle = Math.max(0, Math.min(Math.PI / 2, (distance - p.lead) / p.radius));
  const c = Math.cos(angle), s = Math.sin(angle), extra = Math.max(0, distance - bendEnd(p));
  const x = p.side * (p.radius * (1 - c) + extra) + offset * c;
  const z = Math.min(distance, p.lead) + (p.radius - offset * p.side) * s;
  return { x, z, dx: p.side * s, dz: c };
}
