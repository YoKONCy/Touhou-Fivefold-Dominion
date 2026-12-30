import { type Loom, gold as g, navy as n, ice, blue as b, silk as w, frost, skin } from '../../../dot/loom';
import { gem, nib, fist } from '../../../dot/brush';
import { riderEyes } from './eyes';
import { spark } from '../../../dot/glints';

function hoof(p: Loom, x: number, y: number, back = false) {
  const a = nib(p, x, y, back);
  a.t(-4, -6, [n[0], n[1], n[3], w[3], g[0], g[2], g[4]], ['.445554..', '04666654.', '.455554..', '.0211110.', '012211110', '011111110', '.0000000.']);
}

function ridingWing(p: Loom) {
  // 前景翼由三排有重叠关系的飞羽组成，折处露出金色翼甲。
  p.shape(w[0], w[2], 42, 51, 33, 52, 25, 49, 18, 46, 12, 40, 18, 42, 10, 33, 16, 35, 8, 25, 13, 28, 8, 18, 11, 19, 9, 11, 18, 22, 27, 27, 35, 32, 40, 39);
  p.fill(w[4], 10, 14, 18, 23, 29, 30, 35, 36, 25, 31, 13, 24);
  p.fill(w[4], 11, 22, 18, 28, 25, 32, 33, 37, 25, 35, 16, 29);
  p.fill(w[4], 11, 29, 18, 33, 28, 38, 32, 42, 24, 39, 17, 35);
  p.fill(w[3], 13, 36, 23, 40, 31, 43, 35, 48, 27, 44, 20, 42);
  p.fill(w[3], 18, 43, 26, 46, 32, 50, 25, 48);
  p.line(w[1], 15, 35, 22, 39, 29, 42);
  p.line(w[1], 18, 42, 26, 45, 32, 49);
  p.line(g[2], 9, 12, 15, 19, 21, 24, 30, 29);
  p.line(g[4], 11, 15, 17, 22, 24, 27);
  p = p.part('plume', 10.5, -0.08, -0.1);
  p.shape(w[1], w[3], 21, 27, 30, 29, 37, 32, 42, 40, 41, 49, 32, 47, 25, 42, 30, 42, 18, 35, 26, 37, 18, 30, 25, 32);
  p.fill(frost, 23, 29, 30, 30, 37, 35, 38, 38, 32, 34, 28, 34);
  p.fill(frost, 24, 33, 30, 35, 34, 39, 30, 38);
  p.line(frost, 24, 38, 32, 41, 36, 45);
  p.line(w[1], 28, 38, 34, 42);
  p = p.part('mail', 11.7);
  p.shape(g[0], g[2], 33, 36, 39, 36, 45, 42, 45, 50, 40, 52, 35, 47, 29, 44, 36, 44, 31, 39, 37, 41);
  p.fill(g[4], 35, 37, 39, 37, 41, 40, 44, 46, 40, 42);
  p.line(g[4], 32, 45, 39, 47, 41, 51);
  gem(p, 40, 45, b);
}

// 马步按前蹄探地、后蹄收腹、蹬地、腾空分相。远侧蹄比近侧早一拍着地。
function gallop(p: Loom, mount: Loom, fore: boolean, near: boolean) {
  const m = p.motion;
  p = p.part('leg', near ? 5.2 : -5.5, 0, (fore ? 1 : -1) * m.gait * 0.06);
  const [hip, y] = mount.point(fore ? near ? 59 : 54 : near ? 31 : 36, fore ? 52 : 54);
  const shift = near ? 0 : 1;
  let x: number, sole: number;
  if (m.striking) {
    x = fore ? (near ? m.attack(68, 66, 78, 89, 88, 81, 73, 69) : m.attack(61, 58, 69, 80, 77, 69, 64, 62))
      : hip + m.attack(-6, -4, -13, -21, -19, -10, -6, -5);
    sole = fore ? (near ? m.attack(67, 62, 62, 70, 77, 80, 75, 74) : m.attack(82, 76, 78, 83, 86, 87, 87, 87))
      : (near ? 87 : 84) - m.attack(0, 0, 2, 7, 5, 2, 0, 0);
  } else {
    x = hip + m.cycle(fore ? [21, 11, 1, -10, -13, -5, 8, 22] : [-18, -8, 5, 15, 12, 3, -8, -20], shift);
    sole = (near ? 87 : 84) - m.cycle(fore ? [1, 0, 0, 1, 7, 15, 14, 8] : [6, 11, 10, 6, 0, 0, 0, 3], shift);
  }
  const flex = Math.max(0, 83 - sole);
  const mid = Math.round(hip * 0.45 + x * 0.55) + (fore ? 3 + Math.round(flex * 0.42) : -5);
  const joint = Math.round((y + sole) / 2) - (fore ? 1 + Math.round(flex * 0.2) : -2);
  const knee = Math.round(hip * 0.7 + mid * 0.3) + (fore ? -2 : 5);
  const base = near ? w[3] : w[2], shine = near ? frost : w[3];
  p.shape(w[0], base, hip - 6, y, hip + 5, y - 2, knee + 5, y + 5, mid + 3, joint, x + 2, sole - 4,
    x - 2, sole - 4, mid - 3, joint + 2, knee - 5, y + 8);
  p.fill(shine, hip, y, knee + 3, y + 4, mid + 2, joint, mid - 1, joint, knee - 2, y + 6);
  p.line(shine, mid + 1, joint + 1, x + 1, sole - 4);
  p.line(w[1], mid - 2, joint, mid, joint + 2, mid + 2, joint + 1);
  hoof(p, x, sole, x < mid);
}

function helmet(head: Loom) {
  const m = head.motion;
  const plume = head.part('plume', -1.5, 0.06).turn(43, 10, 5 * m.wind + m.gait * 6);
  // 蓝缨、金冠、露出眼睛的护颊与白羽。
  plume.shape(b[0], b[2], 47, 10, 42, 4, 36, 2, 29, 3, 22, 8, 16, 7, 19, 11, 24, 12, 19, 14, 16, 13, 20, 17, 28, 15, 33, 10, 36, 11, 32, 16, 28, 19, 35, 19, 42, 14);
  plume.fill(b[3], 41, 8, 35, 5, 31, 6, 25, 10, 20, 10, 25, 8, 31, 4, 35, 4);
  plume.line(b[5], 25, 8, 31, 4, 35, 4);
  plume.line(b[4], 23, 14, 28, 12, 31, 9);
  head.shape(b[0], b[1], 37, 12, 49, 9, 57, 14, 57, 26, 60, 30, 55, 33, 49, 29, 39, 31, 32, 26, 36, 24);
  head.fill(b[4], 38, 16, 42, 18, 39, 27, 34, 27, 38, 24);
  const face = head.part('face'), guard = head.part('headdress', 10.2);
  face.shape(skin[0], skin[4], 42, 14, 55, 15, 56, 25, 52, 29, 47, 28, 43, 25);
  face.fill(skin[3], 42, 19, 45, 19, 46, 25, 48, 27, 44, 25);
  guard.shape(g[0], g[2], 36, 19, 35, 15, 38, 9, 43, 6, 51, 7, 56, 11, 58, 17, 52, 15, 47, 15, 43, 18, 42, 27, 38, 25);
  guard.fill(g[3], 38, 13, 42, 9, 47, 7, 53, 9, 56, 13, 47, 12, 42, 14, 37, 19);
  guard.line(g[5], 39, 13, 43, 9, 48, 8, 51, 9);
  guard.line(g[1], 45, 8, 47, 10, 49, 13);
  guard.line(g[0], 42, 17, 47, 14, 53, 14, 58, 17);
  guard.line(g[4], 44, 17, 48, 15, 52, 15, 56, 16);
  guard.shape(w[0], w[4], 42, 16, 37, 15, 32, 7, 33, 13, 30, 12, 33, 18, 39, 23);
  guard.line(w[2], 33, 13, 35, 17, 39, 17);
  gem(guard, 40, 19, b);
  guard.shape(b[0], b[3], 42, 17, 47, 15, 50, 15, 47, 17, 44, 18, 43, 24, 41, 23);
  guard.line(b[5], 43, 18, 46, 16);
  guard.line(b[2], 50, 15, 49, 16, 48, 17);
  guard.fill(b[3], 53, 15, 56, 17, 53, 16, 52, 17);
  guard.shape(g[0], g[2], 43, 7, 47, 3, 50, 7, 49, 8, 46, 7);
  guard.dot(g[5], 46, 5, 45, 6);
  guard.line(b[1], 45, 8, 50, 11, 51, 13, 54, 11);
  guard.line(ice[3], 47, 9, 51, 11, 52, 11);
  if (m.view === 2) {
    face.fill(skin[4], 49,17, 55,18, 56,24, 51,26, 49,24);
    if (m.pose.blink) face.line(n[0],49,21, 52,22, 54,21);
    else face.stamp(49,19,[n[0],b[1],b[3],ice[3],frost],['00000.','.04110','.04120','..233.']);
    face.line(skin[1], 54,25, 55,25);
  } else riderEyes(face, 49, 21);
  head.line(ice[1], 43, 26, 46, 29);
}

function lance(rider: Loom) {
  const m = rider.motion;
  const z = m.rear ? -4 : 10.5 + 2 * m.swing;
  const tilt = (m.rear ? -1 : 1) * (m.axial ? 0.24 : 0.08);
  const spear = rider.offset(m.attack(-1, -2, 1, 0, 0, 0, -1, 0), m.attack(1, 3, 5, 7, 7, 5, 2, 0))
    .turn(48, 36, 2 * m.breath + m.run(13, 16, 17, 14, 10, 12, 14, 15)
      + m.guard(3, 12, 27, 25, 12, 2) + m.attack(3, 9, 29, 40, 45, 37, 19, 5) + m.hit(-14, -12, -6, 2))
    .part('blade', z, tilt, m.rear ? 0.04 : -0.04, [43, 40]);
  // 长枪斜贯画面，尖端上留出天蓝色刃口。
  spear.shape(g[0], g[2], 28, 49, 31, 52, 77, 15, 76, 12);
  spear.line(g[4], 30, 50, 77, 13);
  spear.line(g[3], 49, 36, 76, 14);
  spear.shape(ice[0], ice[2], 72, 15, 77, 8, 88, 2, 80, 15, 76, 17);
  spear.fill(ice[3], 74, 14, 77, 9, 86, 4, 79, 12);
  spear.line(frost, 76, 14, 86, 4);
  spear.line(w[3], 77, 16, 83, 10);
  const pennant = spear.attach('ribbon', 73, 17, -1.2, -0.13).turn(73, 17, m.wind * 12 + m.attack(0, 0, 22, 43, 53, 36, 8, 0));
  pennant.shape(b[0], b[2], 68, 21, 74, 16, 79, 20, 82, 19, 87, 25, 82, 23, 78, 24, 73, 21, 70, 24);
  pennant.line(g[4], 71, 22, 73, 20, 77, 23, 82, 22, 86, 23);
  spear.oval(g[0], 73, 16, 3);
  spear.oval(g[3], 73, 16, 2);
  spear.dot(frost, 72, 15);
  fist(spear.attach('hand', 43, 40, 1.1), 43, 40);
  fist(spear.attach('hand', 54, 32, 1.1), 54, 32, true);
  spear.line(g[1], 39, 40, 42, 44, 45, 43);
  spear.line(g[3], 40, 40, 43, 43);
  if (m.striking) {
    spark(spear, 86, 4, ice[3], m.attack(0, 1, 3, 4, 2, 1, 0, 0));
    if (m.frame >= 2 && m.frame <= 4) {
      spear.line(ice[3], 71, 10, 84, 0);
      spear.line(ice[4], 77, 17, 88, 7);
      spear.dot(frost, 69, 12, 74, 6, 90, 1);
    }
  }
}

// 正、背向的马身要收短，前后蹄错开落地。枪尖、骑手和马额分别按距离入画。
function headOn(root: Loom, mount: Loom, rider: Loom, head: Loom) {
  const m = root.motion, oblique = m.view === 3;
  const dx = oblique ? 14 : 0;
  const back = mount.part('mount', 5).offset(-dx, 0);
  const equine = mount.part('head', m.rear ? -4 : 10 + 2 * m.swing).offset(dx, m.run(1,1,0,-2,-2,-1,0,1) + m.attack(-2,-4,-1,3,3,1,0,0));
  function legs(near: boolean) {
    const fore = m.rear !== near;
    for (const s of [-1, 1]) {
      const shift = (s < 0 ? 4 : 0) + (fore ? 3 : 0);
      const x = 48 + s * (near ? 9 : 7) + (fore ? dx : -dx);
      const top = mount.point(x, 56)[1];
      const lift = m.moving ? m.cycle([0,0,3,8,16,14,9,1], shift) : fore ? m.attack(2,7,14,9,4,2,0,0) : 0;
      const y = (near ? 87 : 76) - lift - (s < 0 ? 1 : 0);
      const foot = x + (near ? 2 : -1) * s + (oblique && m.moving ? Math.round(m.gait * 10 * s) : 0);
      const u = x - s + (fore ? 1 : -1) * (oblique ? 6 : 1);
      const v = Math.max(top + 3, y - 13);
      const leg = root.part('leg', near ? 6.2 : -6, 0, m.gait * s * 0.15);
      leg.shape(w[0], near ? w[3] : w[2], x-5,top, x+5,top, u+3,v, foot+2,y-4, foot-3,y-4, u-4,v);
      leg.fill(near ? frost : w[3], x-2,top, x+2,top, u+2,v, foot,y-6, u-2,v);
      leg.line(g[1], u-4,v-2, u,v, u+3,v-2);
      leg.line(g[4], u-3,v-1, u,v+1, u+3,v-1);
      hoof(leg, foot, y, s < 0);
    }
  }
  function flight(flip: boolean) {
    const flap = m.run(-8,-16,-19,-16,-3,7,12,5) + 4*m.breath + m.attack(-2,-5,-19,-12,-2,6,4,1);
    const a = nib(mount.part('plume', oblique ? 7 : -3, (flip ? -1 : 1) * 0.14, -0.1).turn(48 + (flip ? -11 : 11), 48, flip ? -flap : flap), 48, 48, flip);
    a.b(w[0],w[2], 10,-5, 22,-12, 33,-19, 41,-29, 40,-18, 36,-12, 44,-18, 42,-11, 39,-7,
      45,-10, 43,-4, 35,2, 41,1, 36,7, 22,10, 13,7);
    a.f(frost, 13,-4, 28,-14, 38,-24, 34,-14, 27,-8, 36,-12, 30,-6, 19,1);
    a.f(w[4], 21,5, 34,-3, 42,-13, 36,-4, 40,-5, 30,3);
    a.l(w[1], 28,-4, 36,-9, 41,-15);
    a.l(w[1], 27,4, 36,0, 41,-4);
    a.b(g[0], g[2], 10,-8, 19,-10, 24,-14, 23,-6, 19,-1, 22,0, 14,7, 10,7);
    a.f(g[4],12,-7, 18,-8, 22,-11, 19,-6, 14,-3);
    a.d(g[5],15,-6,16,-7);
  }
  legs(false);
  if (m.rear) lance(rider);
  if (m.view === 0) {
    flight(false);
    flight(true);
  } else if (oblique) flight(false);
  mount.oval(w[0],48,54,16+dx,14);
  mount.oval(w[3],48,53,15+dx,13);
  mount.oval(w[4],49,50,14+dx,11);
  legs(true);
  if (oblique) {
    const a = nib(equine, 48, 39);
    a.b(w[0],w[3],-10,-3, -3,-11, 8,-10, 15,-6, 24,-1, 24,5, 19,8, 9,6, 3,12, -4,18);
    a.f(frost, 7,-7, 18,-3, 23,2, 19,4, 8,2);
    a.b(g[0],g[2], 2,-11, 7,-18, 9,-11, 16,-8, 20,-4, 16,-1, 8,-3);
    a.l(g[4],5,-11, 12,-8, 17,-4);
    a.l(n[0], 9,-3, 13,-1);
    a.l(b[2], 15,-2, 13,6);
    a.l(w[0], 21,3, 23,3);
  }
  // 肩甲、护腿和马鞍。
  rider.shape(n[0],b[1], 38,26, 57,26, 65,37, 62,49, 34,49, 30,37);
  for (const s of [-1,1]) {
    const a = nib(rider.part('mail', 6.4, s * 0.08), 48, 32, s < 0);
    a.b(g[0],g[3], 6,-1, 11,-4, 16,-1, 18,5, 10,4, 6,7);
    a.l(g[5],9,-1, 13,-2, 16,1);
    a.b(g[0],b[2], 12,11, 17,13, 17,25, 12,27, 10,25);
    a.l(g[4],12,19,16,17);
    a.l(g[2],12,23,16,21);
    a.l(w[2],12,14,12,17);
    gem(rider, 48 + s*13, 36, ice);
  }
  if (m.rear) {
    back.oval(w[0],48,56,16,13);
    back.oval(w[3],48,55,15,12);
    back.oval(frost,48,53,13,10);
    const tail = back.part('mane', 9.2, 0.05, 0.06).turn(48, 52, 11*m.wind + 6*m.gait + (oblique ? 21 : 0));
    tail.shape(w[0], w[2], 43,52, 51,52, 53,61, 50,70, 51,78, 47,75, 43,81, 43,76, 39,79, 39,69, 44,61);
    tail.fill(w[4], 45,53, 50,55, 48,66, 44,75, 44,68, 41,74, 42,68);
    tail.line(frost,46,53, 47,60, 44,67);
    const mantle = rider.part('skirt', 9, -0.05).turn(48,31, (oblique ? 15 : 0) + 6*m.wind + m.gait*5);
    mantle.shape(b[0], b[2], 39,29, 57,29, 58,42, 63,57, 54,55, 49,59, 44,56, 33,57, 38,42);
    mantle.fill(b[3], 42,32, 48,40, 46,53, 42,44, 37,54);
    mantle.fill(b[1], 53,36, 57,52, 51,50);
    mantle.line(g[3],35,55, 44,54, 49,57, 54,53, 61,55);
    gem(mantle,48,42,ice);
    flight(true);
    if (!oblique) flight(false);
    head.oval(b[0], 48, 19, 13, 12);
    head.oval(b[2], 48, 19, 12, 11);
    head.shape(g[0], g[2], 35,18, 38,10, 43,6, 52,6, 58,10, 61,18, 48,22);
    head.fill(g[3], 37,16, 40,11, 45,7, 51,7, 56,12, 47,11);
    head.line(g[5],39,13, 43,9, 47,8);
    for (const s of [-1,1]) {
      const a = nib(head,48,18,s < 0);
      a.b(w[0],frost, 10,2, 14,-3, 18,-10, 17,-3, 20,-5, 17,2, 11,5);
      a.l(w[2],12,3, 16,0);
      gem(head,48+s*11,20,b);
    }
    const plume = head.part('plume', 11, 0.07).turn(48, 10, 8*m.wind + 7*m.gait + (oblique ? 24 : 5));
    plume.shape(b[0],b[2], 43,10, 45,4, 50,3, 54,11, 51,19, 52,24, 48,21, 44,26, 44,22, 40,24, 43,16);
    plume.fill(b[3],45,8, 48,5, 51,9, 46,21, 46,14, 44,17);
    plume.line(b[5],45,8, 47,6, 49,6);
  } else {
    helmet(head);
    lance(rider);
    for (const s of [-1,1]) {
      const a = nib(equine,48,44,s < 0);
      a.b(w[0],w[3], 4,-8, 10,-17, 11,-15, 10,-6, 14,0, 11,10, 8,13, 2,12);
      a.l(w[4],8,-7, 10,-14);
      a.l(g[2], 3,11, 9,16, 14,11);
    }
    equine.shape(w[0],w[4], 39,39, 45,34, 51,34, 57,39, 54,51, 53,57, 48,59, 43,57, 42,51);
    equine.shape(g[0],g[2], 39,42, 42,36, 48,32, 54,36, 57,42, 51,41, 48,48, 45,41);
    equine.line(g[5],40,40, 44,36, 48,34, 54,38);
    gem(equine,48,38,b);
    equine.oval(w[2],48,54,6,4);
    equine.line(b[0],42,51, 48,52, 54,51);
    equine.line(b[3],43,50, 49,51, 54,50);
    equine.dot(n[0],45,54,46,55,51,54,50,55);
    if (!m.pose.blink) equine.dot(n[0],42,43,43,44,43,45,54,43,53,44,53,45);
    gem(equine,48,61,b);
  }
}

export function steed(p: Loom) {
  const m = p.motion;
  const mount = p.part('mount').offset(m.attack(-2, -4, 2, 6, 5, 3, 1, 0), m.run(1, 2, 1, 0, -1, -3, -5, -3)
    + m.attack(0, -2, -3, -2, 0, 1, 0, 0));
  const rider = mount.part('mail', 5.5).offset(Math.round(m.x * 0.35), m.run(-1, 0, 1, 1, 0, -1, 0, 1) + m.hit(-2, 2, 2, 1) + m.guard(0, 1, 2, 2, 1, 0) + m.breath * -0.85);
  const head = rider.part('head').offset(Math.round(m.x * 0.4), m.attack(-1, -1, 1, 3, 4, 3, 1, 0));
  if (m.rear || m.axial) return headOn(p, mount, rider, head);
  const cape = head.part('trail', -8, 0.09, -0.05).turn(38, 25, m.wind * 9 + m.gait * 5);
  // 披风与尾鬃在最远一层。四蹄一收一放。
  cape.shape(b[0], b[2], 39, 20, 32, 22, 25, 20, 16, 21, 18, 24, 10, 32, 17, 32, 12, 40, 9, 42, 21, 42, 30, 39, 42, 37);
  cape.fill(b[3], 18, 25, 24, 23, 32, 24, 36, 23, 29, 28);
  cape.line(g[3], 14, 35, 21, 28, 29, 27);
  const tail = mount.part('mane', -3.5, 0, 0.09).turn(26, 49, 7 * m.wind + m.run(11, 17, 23, 31, 28, 22, 14, 10) + m.attack(-6, -9, 4, 13, 17, 12, 7, 0));
  tail.shape(b[0], b[2], 29, 47, 20, 44, 15, 46, 10, 52, 10, 61, 7, 66, 13, 64, 17, 60, 14, 67, 10, 71, 16, 70, 22, 65, 25, 58, 28, 58);
  tail.fill(b[4], 12, 53, 17, 48, 22, 47, 25, 50, 21, 50, 17, 52, 14, 58, 10, 63);
  tail.fill(b[3], 17, 58, 20, 52, 25, 52, 22, 56, 18, 64, 13, 68);
  tail.line(b[5], 13, 54, 17, 49, 21, 49);
  tail.line(w[4], 15, 54, 17, 51, 20, 50);
  if (m.moving || m.striking) {
    gallop(p, mount, false, false);
    gallop(p, mount, true, false);
    mount.shape(w[0], w[3], 25, 53, 28, 46, 32, 42, 42, 43, 51, 41, 57, 33, 63, 28, 71, 31, 73, 37,
      67, 43, 66, 51, 64, 59, 57, 63, 46, 64, 37, 61, 31, 63, 26, 59);
    mount.fill(w[2], 36, 59, 45, 61, 56, 60, 63, 56, 58, 62, 47, 63);
    mount.fill(frost, 27, 51, 32, 46, 53, 47, 61, 36, 65, 38, 63, 46, 57, 54, 42, 50, 30, 56);
    gallop(p, mount, false, true);
    gallop(p, mount, true, true);
  } else {
    const farBack = p.part('leg', -5.6), farFront = p.part('leg', -4.6);
    farBack.shape(w[0], w[2], 34, 52, 45, 56, 44, 61, 37, 70, 38, 74, 43, 80, 38, 82, 31, 72, 32, 66);
    farBack.fill(w[3], 34, 70, 35, 69, 36, 73, 40, 79, 38, 79);
    hoof(farBack, 41, 84);
    farFront.shape(w[0], w[2], 48, 55, 59, 54, 61, 65, 60, 72, 64, 82, 59, 84, 54, 72, 54, 67, 51, 65);
    farFront.fill(w[3], 56, 62, 59, 63, 59, 70, 57, 71);
    farFront.line(w[1], 56, 73, 58, 72, 60, 72);
    hoof(farFront, 62, 87);
    // 马身的高光沿肩胛和后腿走。
    const trunk = p.part('mount', 2.5);
    trunk.shape(w[0], w[3],
      26, 50, 31, 42, 42, 43, 51, 41, 57, 33, 63, 28, 71, 31, 73, 37, 67, 43, 66, 51,
      64, 59, 57, 63, 46, 64, 37, 61, 34, 64, 28, 72, 26, 83, 21, 82, 22, 71, 25, 67,
      25, 60,
    );
    trunk.fill(w[2], 28, 51, 38, 57, 46, 61, 55, 61, 58, 58, 61, 59, 57, 62, 46, 63, 36, 60, 28, 69, 27, 72, 24, 80, 24, 72, 28, 67);
    trunk.fill(frost, 28, 51, 32, 47, 34, 50, 33, 57, 29, 63, 28, 59);
    trunk.fill(frost, 57, 44, 64, 35, 67, 37, 65, 48, 62, 53, 62, 47, 58, 54, 55, 52);
    trunk.line(w[1], 36, 58, 35, 62, 29, 69);
    hoof(trunk, 23, 87, true);
    const raised = p.part('leg', 5.4 + m.swing * 1.5).turn(58, 52, 4 * m.breath + m.guard(2, 14, 22, 22, 12, 2) + m.hit(-23, -15, -7, 4));
    raised.shape(w[0], w[3], 57, 50, 62, 50, 73, 52, 78, 56, 78, 60, 71, 71, 66, 68, 72, 58, 62, 59, 55, 56);
    raised.fill(frost, 59, 51, 65, 51, 72, 53, 76, 56, 69, 56, 60, 55);
    raised.fill(w[2], 74, 58, 77, 58, 77, 60, 71, 68, 69, 67);
    raised.line(w[1], 70, 58, 73, 57, 74, 58);
    hoof(raised, 69, 73, true);
  }
  const saddle = mount.part('mail', 5);
  saddle.shape(g[0], g[2], 28, 51, 31, 43, 42, 46, 45, 55, 42, 59, 33, 55, 29, 57);
  saddle.fill(b[1], 29, 51, 32, 46, 40, 47, 43, 55, 40, 57, 33, 53, 30, 55);
  saddle.line(g[4], 29, 52, 33, 51, 41, 55);
  saddle.line(g[4], 29, 50, 31, 46);
  helmet(head);
  // 骑手胸甲和单侧护腿。
  rider.shape(n[0], b[2], 36, 29, 43, 27, 50, 29, 53, 37, 50, 40, 52, 47, 45, 51, 35, 46, 39, 38);
  rider.fill(b[3], 40, 31, 44, 29, 48, 31, 44, 36);
  rider.line(frost, 38, 29, 43, 31, 48, 31, 51, 29);
  rider.line(g[3], 39, 35, 47, 39, 53, 35);
  rider.shape(g[0], g[3], 34, 33, 35, 29, 40, 27, 44, 30, 45, 34, 39, 33, 35, 35);
  rider.line(g[5], 35, 32, 38, 29, 42, 29);
  const boot = mount.part('mail', 7);
  boot.shape(n[0], b[2], 40, 40, 47, 40, 53, 44, 51, 51, 47, 61, 42, 58, 44, 51, 38, 47);
  boot.line(g[4], 40, 46, 45, 48, 48, 45);
  boot.shape(g[0], g[2], 46, 46, 51, 46, 48, 54, 52, 56, 51, 59, 42, 60, 42, 57);
  boot.line(g[4], 48, 48, 45, 56, 45, 58, 50, 57);
  boot.line(g[0], 45, 53, 48, 53);
  const wing = mount.part('plume', 9, -0.1, -0.11 - m.gait * 0.08).turn(41, 47, 5 * m.breath + m.run(-12, -21, -29, -25, -12, -2, 8, 3)
    + m.guard(-4, -13, -24, -22, -6, 0) + m.attack(6, 13, 2, -19, -29, -20, -8, -2) + m.hit(8, -17, -12, -3));
  ridingWing(wing);
  const neck = mount.part('face', 6.6, 0.08).offset(m.run(2, 1, 0, -1, -2, -1, 0, 1) + m.attack(-2, -3, 2, 4, 3, 2, 1, 0) + m.hit(-4, -6, -3, -1),
    m.run(1, 2, 3, 1, -1, -2, -2, 0) + m.attack(-2, -4, 1, 4, 5, 3, 1, 0) + m.hit(-5, -2, 1, 1) + m.guard(1, 3, 5, 5, 2, 0) + m.breath);
  // 马的颈甲、长鬃与额饰。
  const mane = neck.part('mane', 4.8, -0.08);
  mane.shape(b[0], b[2], 68, 29, 65, 25, 57, 26, 53, 30, 53, 35, 48, 39, 53, 40, 51, 46, 59, 42, 63, 35);
  mane.fill(b[4], 63, 27, 59, 27, 56, 31, 55, 36, 52, 38, 57, 37, 59, 31);
  mane.line(w[4], 59, 30, 57, 36, 54, 38);
  mane.line(b[5], 59, 38, 57, 42, 53, 44);
  neck.shape(w[0], w[4], 62, 37, 65, 31, 64, 24, 69, 28, 74, 27, 77, 24, 77, 30, 80, 35, 87, 40, 85, 45, 82, 47, 72, 42, 67, 41, 65, 48, 61, 49);
  neck.fill(w[2], 65, 38, 71, 41, 81, 45, 82, 43, 85, 42, 85, 45, 82, 46, 73, 41, 67, 41, 64, 46);
  neck.line(n[1], 83, 41, 85, 40);
  if (m.hurt || (m.idle && m.frame === 6)) {
    neck.line(n[1], 72, 35, 75, 37, 78, 36);
  } else {
    neck.stamp(72, 34, [n[0], n[1], ice[1], ice[3], frost], ['1000..', '.04001', '..123.', '...1..']);
  }
  const tack = neck.part('headdress', 9.4);
  tack.shape(g[0], g[3], 63, 33, 66, 28, 72, 28, 78, 31, 80, 35, 74, 32, 68, 32, 64, 37);
  tack.line(g[4], 65, 31, 69, 29, 73, 29, 77, 31);
  gem(tack, 74, 31, b);
  tack.line(g[1], 66, 32, 69, 39, 76, 42, 80, 38);
  tack.line(g[3], 68, 38, 75, 41, 79, 37);
  tack.oval(g[0], 69, 39, 2);
  tack.oval(g[4], 69, 39, 1);
  const [bridleX, bridleY] = neck.point(69, 39), [handX, handY] = rider.point(47, 37);
  const reins = p.part('ribbon', 9.8, -0.024);
  reins.line(n[0], bridleX, bridleY, bridleX - 8, bridleY + 6, handX + 6, handY + 9, handX, handY);
  reins.line(g[2], bridleX, bridleY + 1, bridleX - 8, bridleY + 7, handX + 6, handY + 10, handX, handY + 1);
  saddle.line(g[1], 54, 50, 59, 55, 64, 49);
  saddle.line(g[3], 55, 50, 59, 54, 63, 49);
  gem(saddle, 59, 53, b);
  lance(rider);
}
