import { pits, type Pit } from '../../../strategy/mineTrack';
export { pits, bendEnd, railHead, trackPoint, type Pit } from '../../../strategy/mineTrack';

export function fromTrack(p: Pit, x: number, z: number) {
  const u = p.side * x;
  if (z < p.lead) return Math.hypot(u, Math.min(z + 29, 0));
  if (u > p.radius) return Math.hypot(Math.max(0, u - p.radius - p.siding), z - p.lead - p.radius);
  return Math.abs(Math.hypot(u - p.radius, z - p.lead) - p.radius);
}

export const railGrade = (p: Pit, z: number) => -Math.max(0, z) * (p.snow ? 0.021 : 0.043);

// 横坡取最近轨心的高程。内外弧不能各按自身的南北坐标降坡，否则同一根枕木两端落差过大。
export function bedGrade(p: Pit, x: number, z: number) {
  if (z <= p.lead) return railGrade(p, z);
  const u = Math.max(0, p.radius - x * p.side), w = z - p.lead;
  return railGrade(p, p.lead + w * p.radius / Math.hypot(u, w));
}

export function inYard(x: number, v: number, scale: number, margin: number) {
  for (const pit of pits) {
    const dx = x - pit.x;
    if (Math.abs(dx) > 100 + margin) continue;
    const z = (v - pit.v) * scale;
    if (z < -65 - margin || z > pit.lead + pit.radius + 12 + margin) continue;
    if ((Math.abs(dx + 5) < 54 + margin && z < 12 + margin) || fromTrack(pit, dx, z) < 10 + margin) return true;
  }
  return false;
}
