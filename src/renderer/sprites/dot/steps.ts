import { type Loom, type Ramp, silk as w, gold, navy, frost, red } from './loom';
import { shoes } from './brush';

// 单腿走完撑地、蹬离、屈膝、探脚四段，再错开半周期合成两腿。裤腿和袜带随膝盖折转。
function leg(p: Loom, x: number, y: number, colors: Ramp, near: boolean, style: 'tabi' | 'boots' | 'hakama' | 'skip') {
  const m = p.motion, shift = near ? 0 : 4;
  const full = style === 'hakama', hop = style === 'skip';
  const reach = full ? 1.13 : hop ? 0.77 : 1;
  const hip = x + (near ? 3 : -4), top = y + m.y;
  const lateral = m.axial ? 0 : m.view === 3 ? 0.74 : 1;
  const spread = (near ? 1 : -1) * (m.axial ? (full ? 9 : 6) : 2 + 8 * (1 - m.travel));
  const knee = x + spread + Math.round(m.cycle([10, 9, 6, 1, -3, 0, 8, 13], shift) * reach * lateral);
  const high = Math.round(m.cycle([0, 1, 0, -1, -3, -6, -9, -6], shift));
  const bend = Math.round((top + 81) / 2) + high;
  const foot = x + spread + Math.round(m.cycle([16, 8, -1, -10, -17, -18, -8, 8], shift) * reach * lateral);
  // 朝镜头或背向镜头跑时，以落脚远近、抬膝高度表现纵深，脚不在水平方向劈开。
  const lift = m.axial ? Math.round((1 - (m.rear ? -1 : 1) * (near ? 1 : -1) * m.gait) * 3) : near ? 0 : 2;
  const sole = 87 - lift - Math.round(m.cycle([0, 0, 0, 1, 5, 12, 15, 9], shift)
    + (hop ? m.cycle([0, 0, 0, 2, 4, 4, 1, 0], shift) : 0));
  const ankle = sole - 4;
  const step = (m.rear ? -1 : 1) * (near ? 1 : -1) * m.gait;
  p = p.part('leg', m.axial ? step * 3.2 : near ? 1.8 : -2.8, 0, m.axial ? step * 0.24 : 0);
  const shade = near ? w[3] : w[2], shine = near ? frost : w[3];
  p.shape(w[0], shade, hip - 5, top, hip + 5, top, knee + 4, bend - 1, knee + 3, bend + 3,
    foot + 3, ankle, foot - 3, ankle, knee - 4, bend + 1);
  p.fill(shine, hip, top, hip + 3, top, knee + 3, bend, knee, bend, hip, top + 2);
  p.fill(shine, knee + 1, bend, knee + 3, bend, foot + 2, ankle - 1, foot, ankle - 1);
  const band = Math.round((knee + foot) / 2), level = Math.round((bend + ankle) / 2);
  p.line(colors[1], band - 3, level, band + 2, level - 1);
  p.line(near ? gold[3] : red[2], band - 2, level - 1, band + 2, level - 2);
  if (full) {
    const cuff = Math.round(knee * 0.76 + foot * 0.24), edge = bend + 6;
    p.shape(navy[0], navy[1], hip - 8, top - 4, hip + 8, top - 4, knee + 8, bend - 5,
      cuff + 8, edge - 1, cuff + 2, edge + 2, cuff - 10, edge, cuff - 8, edge - 4, cuff - 11, edge - 3);
    p.fill(navy[2], hip - 3, top + 1, knee + 4, bend - 4, cuff + 6, edge - 3, cuff + 3, edge - 2,
      knee, bend - 3, cuff - 3, edge - 1, cuff - 6, edge - 3);
    p.line(navy[3], hip + 1, top + 1, knee + 3, bend - 3, cuff + 5, edge - 4);
    p.line(gold[2], cuff - 8, edge - 1, cuff + 1, edge, cuff + 6, edge - 2);
    p.dot(gold[4], cuff + 2, edge);
  }
  if (m.axial) {
    const heel = [colors[0], colors[1], colors[2], colors[3], w[0], w[2], w[3], w[4], gold[3]];
    p.stamp(foot - 3, sole - 5, heel, m.rear
      ? ['.45664.', '.45664.', '.01210.', '0122210', '0111110', '.00000.']
      : ['.45664.', '.45764.', '.02620.', '0238320', '0122210', '.00000.']);
  } else shoes(p, foot, sole, colors, false, style !== 'tabi');
}

export function walk(p: Loom, x: number, y: number, colors: Ramp, style: 'tabi' | 'boots' | 'hakama' | 'skip' = 'tabi') {
  leg(p, x, y, colors, false, style);
  leg(p, x, y, colors, true, style);
}
