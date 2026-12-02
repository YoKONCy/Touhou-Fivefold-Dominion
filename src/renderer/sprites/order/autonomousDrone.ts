import { SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawHollowRing64, HD_BASE } from './helpers';
import { alloy as c, drawOptic } from './techBrigade';

function drawFan(p: HdPixelPainter, x: number, y: number, phase: number, near: boolean) {
  const rx = near ? 9 : 7.4, ry = near ? 4.3 : 3.4;
  // 桨叶旋入护圈；只绘制圈壁，桨叶之间可以看到地形。
  drawHollowRing64(p, x, y + 2, rx, ry, 0.76, c.iron, c.steel, c.rim, false);
  for (let i = 0; i < 3; i++) {
    const angle = phase + i * Math.PI * 2 / 3;
    const blade = (length: number, offset: number): [number, number] =>
      [x + Math.cos(angle + offset) * length, y + Math.sin(angle + offset) * length * 0.43];
    p.poly([[x, y], blade(rx - 2, -0.4), blade(rx - 1, 0.04), blade(3, 0.45)], near ? c.rim : c.steel);
    p.line(...blade(2, -0.1), ...blade(rx - 2, -0.27), near ? c.silver : c.steelBlue);
  }
  drawHollowRing64(p, x, y, rx, ry, 0.83, c.steel, near ? c.silver : c.rim, near ? c.white : c.silver, false);
  p.ellipse(x, y, 2.1, 1.5, c.cobalt);
  p.px(x, y - 1, c.rim);
  if (near) p.hline(x - 2, y + ry, 3, c.green);
}

export const droneRig: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#182432', backdropBottom: '#354352', backdropGlow: c.rim,
  // 以机腹为离地基准，悬浮高度由战场统一施加；头像沿用完整画幅。
  originY: 51, renderScale: 0.66,
  avatarCrop: { x: 2, y: 10, size: 59 }, portraitCrop: { x: 0, y: 6, w: 64, h: 59 },
  hdDraw(p, pose) {
    const moving = pose.state === 'move', firing = pose.state === 'attack';
    const x = 31 + Math.round(pose.leanX * 0.45);
    const y = 36 + Math.round(pose.breathY * 1.5 - pose.stepLift + pose.flutter);
    const bank = moving ? 3 : firing ? [0, 2, 1, 0][pose.frame] : Math.round(pose.flutter);
    const spin = pose.frame * 1.49;
    p.setPart(PART.BACK_ACC);
    // 远侧一对涵道抬高，近侧低压。短翼从机腹伸至各自的轮毂。
    for (const [dx, dy] of [[-12, -13], [15, -9]]) {
      const rotorX = x + dx, rotorY = y + dy + (dx < 0 ? -bank : bank);
      p.line(x + dx * 0.35, y, rotorX, rotorY, c.iron, 4);
      p.line(x + dx * 0.35, y - 1, rotorX, rotorY - 2, c.rim, 2);
      drawFan(p, rotorX, rotorY, spin + dx, false);
    }
    p.poly([[x - 12, y - 2], [x - 22, y - 10 - bank], [x - 20, y - 12 - bank], [x - 11, y - 9], [x - 5, y - 3]], c.rim);
    p.line(x - 20, y - 11 - bank, x - 15, y - 9, c.blue);
    p.setPart(PART.TORSO);
    p.poly([[x - 17, y - 2], [x - 9, y - 8], [x + 2, y - 8], [x + 12, y - 4], [x + 18, y + bank], [x + 12, y + 7], [x, y + 9], [x - 11, y + 5]], c.iron);
    p.poly([[x - 15, y - 3], [x - 8, y - 7], [x + 2, y - 7], [x + 12, y - 3], [x + 16, y + bank], [x + 5, y + 1], [x - 7, y + 1]], c.rim);
    p.poly([[x - 13, y - 3], [x - 6, y - 6], [x + 1, y - 6], [x + 9, y - 3], [x, y - 3], [x - 7, y - 1]], c.silver);
    p.line(x - 11, y - 4, x - 6, y - 6, c.white);
    p.poly([[x - 13, y], [x - 6, y + 2], [x + 11, y + 2], [x + 7, y + 5], [x - 3, y + 6]], c.steelBlue);
    p.line(x - 4, y + 2, x + 5, y + 2, c.silver);
    p.poly([[x - 7, y - 4], [x - 1, y - 6], [x + 5, y - 4], [x + 3, y - 2], [x - 5, y - 2]], c.cobalt);
    p.hline(x - 4, y - 4, 5, c.blue);
    p.line(x + 9, y - 2, x + 13, y - 1, c.white);
    drawOptic(p, x + 12, y + 3 + bank, 3.1);

    p.setPart(PART.WEAPON);
    const recoil = firing ? [0, -3, -1, 0][pose.frame] : 0;
    p.rect(x + 1, y + 6, 12, 4, c.steel);
    p.hline(x + 6 + recoil, y + 8, 12, c.iron);
    p.hline(x + 9 + recoil, y + 7, 10, c.silver);
    // 腹下有独立的双联弹舱，朝前的一面露出两颗弹头。
    p.poly([[x - 6, y + 7], [x, y + 6], [x + 7, y + 9], [x + 5, y + 15], [x - 4, y + 14], [x - 7, y + 11]], c.iron);
    p.poly([[x - 6, y + 8], [x, y + 7], [x + 3, y + 9], [x - 1, y + 12], [x - 5, y + 11]], c.silver);
    p.stamp(x + 1, y + 10, ['.nsnn', 'noron', '.nono', '..nn.'], { n: c.steel, s: c.silver, o: c.blue, r: c.white });
    p.setPart(PART.FRONT_ARM);
    for (const [dx, dy] of [[-19, 5], [16, 12]]) {
      const rotorX = x + dx, rotorY = y + dy + (dx < 0 ? -bank : bank);
      p.line(x + dx * 0.42, y + 3, rotorX, rotorY, c.steel, 4);
      p.line(x + dx * 0.42, y + 2, rotorX, rotorY - 1, c.silver, 2);
      drawFan(p, rotorX, rotorY, -spin + dx, true);
    }
  },
};
