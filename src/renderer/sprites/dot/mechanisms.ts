import { gold, hoop, steel, ice, nib, stud, tube, type Loom, type Ramp } from './ink';

// 大齿轮露出轮辐，小轮用铆钉收口。齿尖与轴心共用相位。
export function wheel(root: Loom, x: number, y: number, r: number, c: Ramp = gold, spin = 1) {
  const a = root.offset(x, y).turn(0, 0, root.motion.phase * spin * 57.3);
  const count = r > 9 ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const tooth = a.turn(0, 0, i * 360 / count);
    tube(tooth, c, 0, -r + 1, 0, -r - 2, 1.9, 1.3);
    if (i % 2 === 0) tube(tooth, c, 0, -r + 2, 0, -1, 1.3);
  }
  hoop(a, 0, 0, r, r, c, Math.max(2, Math.round(r * 0.32)));
  stud(a, 0, 0, steel, r > 9 ? 4 : 2);
}

export function goggles(root: Loom, c: Ramp = gold, lens: Ramp = ice) {
  const q = root.part('headdress', 11, -0.05, 0, [-2, -9]);
  const m = q.motion;
  q.line(c[0], -14, -8, 0, -9, 14, -10);
  q.line(c[3], -14, -9, 0, -10, 14, -11);
  if (m.rear) { stud(q, -3, -10, c); return; }
  for (const d of [-1, 1]) {
    if (d === 1 && m.view === 2) continue;
    const x = (m.view === 2 ? 13 : m.axial ? 0 : 2) + d * 5;
    const a = nib(q, x, -10);
    a.t(-4, -4, [c[0], c[1], c[3], c[4], lens[0], lens[2], lens[3], lens[4]], [
      '..00000..', '.0322220.', '034556420', '027675540', '025665540', '016555520', '014555420', '.0122210.', '..00000..',
    ]);
  }
}

export function dial(p: Loom, x: number, y: number, r: number, c: Ramp, lens: Ramp) {
  const disk = p.offset(x, y);
  disk.oval(c[0], 0, 0, r);
  hoop(disk, 0, 0, r, r, c, Math.min(3, r - 2));
  disk.oval(lens[1], 0, 0, r - 3);
  disk.oval(lens[3], 1, 0, Math.max(1, r - 4));
  disk.bar(lens[4], 0, -r + 4, 1, (r - 4) * 2 + 1);
  disk.dot(lens[4], -2, -2, -1, -2, -2, -1);
}
