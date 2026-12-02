import { Graphics } from 'pixi.js';
import { ease, progress, runTeleport, type TeleportAnimation } from './teleportTimeline';

const soot = 0x211725, red = 0xd23c35, vermilion = 0xff6241, gold = 0xf7c96a, ivory = 0xffebac;

// 宽笔锋沿弧线翻卷，末端分成浓墨与飞白两道笔触。
function brush(g: Graphics, angle: number, radius: number, width: number, lift: number, color: number) {
  const outer: number[] = [], inner: number[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16, a = angle + u * 3.9, r = radius * (0.55 + 0.45 * u);
    const w = width * Math.sin(Math.PI * u) * (0.3 + 0.7 * u);
    outer.push(Math.cos(a) * (r + w), Math.sin(a) * r * 0.36 - lift * u + w * 0.6);
    inner.unshift(Math.cos(a) * (r - w), Math.sin(a) * r * 0.36 - lift * u - w * 0.6);
  }
  g.poly([...outer, ...inner]).fill(color);
}

function warrant(g: Graphics, x: number, y: number, angle: number, size: number) {
  const sx = Math.cos(angle) * size, sy = Math.sin(angle) * size;
  const xy = (u: number, v: number) => [x + u * sx - v * sy, y + u * sy + v * sx];
  g.poly([...xy(-2, -6), ...xy(2.6, -6), ...xy(2, 5.5), ...xy(-2.4, 6.8)])
    .fill(0xffde94).stroke({ width: 0.75, color: 0x85432b });
  const [a, b] = xy(0, -4), [c, d] = xy(0, 2.5), [e, f] = xy(-1.3, -1), [h, j] = xy(1.5, -1);
  g.moveTo(a, b).lineTo(c, d).moveTo(e, f).lineTo(h, j).stroke({ width: size, color: red });
}

function carveSeal(g: Graphics) {
  g.rect(-19, -17, 38, 34).fill(0x862431).stroke({ width: 2.4, color: soot });
  g.rect(-16, -14, 32, 28).stroke({ width: 2, color: gold });
  // 朱文“判”：左右笔画共用印边，四角各留一道崩口。
  g.moveTo(-12,-10).lineTo(-9,-6).moveTo(-2,-10).lineTo(-5,-6)
    .moveTo(-13,-3).lineTo(-1,-3).moveTo(-14,3).lineTo(0,3)
    .moveTo(-7,-11).lineTo(-7,11).moveTo(4,-7).lineTo(4,5)
    .moveTo(10,-11).lineTo(10,9).lineTo(7,11).stroke({ width: 2.6, color: ivory });
  g.rect(-16, 8, 3, 2).rect(8, -15, 2, 2).fill(0x842334);
}

export const playVerdict: TeleportAnimation = (ctx, node, start, end) => runTeleport(ctx, node, start, end, {
  duration: 840, relocateAt: 0.52, arriveSoundAt: 0.45, impact: { at: 0.66, strength: 2.5 },
  depart: 'move_yama_depart', arrive: 'move_yama_arrive',
  prepare({ root, dx, dy }) {
    const vortex = root.addChild(new Graphics());
    const trail = root.addChild(new Graphics());
    const ground = root.addChild(new Graphics());
    const print = root.addChild(new Graphics());
    const seal = root.addChild(new Graphics());
    const splatter = root.addChild(new Graphics());
    ground.position.set(dx, dy);
    splatter.position.set(dx, dy);
    // 印纽、左右斜面和印面共用透视，坠落时露出金属厚度。
    seal.poly([-18,-17,-12,-24,22,-24,18,-17]).fill(gold).stroke({ width: 1.5, color: soot });
    seal.poly([18,-17,22,-24,22,10,18,17]).fill(0x81422b).stroke({ width: 1.5, color: soot });
    seal.poly([-8,-24,-11,-31,-3,-29,0,-38,5,-29,12,-33,9,-23]).fill(0xa84d29).stroke({ width: 2, color: gold });
    carveSeal(seal);
    carveSeal(print);
    print.position.set(dx, dy + 1);
    print.skew.x = -0.48;
    print.scale.set(1.55, 0.53);
    return t => {
      vortex.clear(); trail.clear(); ground.clear(); splatter.clear();
      const wind = ease(progress(t, 0, 0.24)), close = ease(progress(t, 0.23, 0.52));
      vortex.alpha = wind * (1 - ease(progress(t, 0.4, 0.71)));
      const radius = (14 + 27 * wind) * (1 - 0.68 * close);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + t * 8;
        brush(vortex, a, radius, 9, 28 + i * 5, soot);
        brush(vortex, a + 0.09, radius + 2, 3.4, 30 + i * 5, i === 1 ? gold : red);
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 - t * 8;
        warrant(vortex, Math.cos(a) * radius, -15 + Math.sin(a) * 14 - close * 16, a + 0.4, 0.7 + (i % 3) * 0.15);
      }
      for (let i = 0; i < 5; i++) {
        const u = progress(t, 0.29 + i * 0.027, 0.56 + i * 0.028);
        if (u <= 0 || u >= 1) continue;
        const v = ease(u), arc = Math.sin(Math.PI * u);
        const x = dx * v + arc * (i - 2) * 4, y = dy * v - 20 - arc * (11 + i * 5);
        warrant(trail, x, y, Math.atan2(dy, dx) - 1.3 + arc * i, 0.6 + arc * 0.5);
      }

      const fall = progress(t, 0.45, 0.66), burst = progress(t, 0.66, 1);
      const landing = ease(progress(t, 0.37, 0.56)) * (1 - ease(burst));
      ground.alpha = landing;
      ground.ellipse(0, 1, 9 + 28 * fall, 3 + 8 * fall).fill({ color: soot, alpha: 0.7 });
      brush(ground, 2.8 + fall * 1.8, 29 + 9 * fall, 4, 1, red);
      seal.position.set(dx - 9 * (1 - fall), dy - 65 + 63 * fall ** 2);
      seal.rotation = -(1 - fall) * 0.28;
      seal.scale.set(0.74 + fall * 0.42, (1.12 - 0.68 * fall ** 3) * (1 - burst * 0.2));
      seal.alpha = ease(progress(t, 0.40, 0.48)) * (1 - ease(progress(t, 0.66, 0.75)));
      print.alpha = progress(t, 0.65, 0.68) * (1 - ease(progress(t, 0.76, 1)));
      if (burst > 0 && burst < 1) {
        const shock = 1 - (1 - burst) ** 3;
        splatter.alpha = 1 - ease(burst);
        for (let i = 0; i < 24; i++) {
          const a = i * 2.4, reach = (24 + (i * 13 % 28)) * shock;
          const x = Math.cos(a) * reach, y = Math.sin(a) * reach * 0.36;
          const fly = Math.sin(Math.PI * burst) * (i % 5) * 4;
          splatter.poly([x * 0.5, y * 0.5, x - 2, y - fly, x + 2, y - fly - 1])
            .fill(i % 4 === 0 ? gold : i % 3 === 0 ? soot : vermilion);
          splatter.circle(x * 1.13, y * 1.13 - fly, 0.9 + i % 3 * 0.5).fill(i % 2 ? red : soot);
        }
        splatter.ellipse(0, 0, 12 + shock * 36, 3 + shock * 12)
          .stroke({ width: 2.5 * (1 - burst) + 0.5, color: ivory, alpha: 1 - burst });
      }
      const reveal = ease(progress(t, 0.65, 0.83));
      node.modelLayer.y = t < 0.52 ? -close * 7 : -Math.sin(Math.PI * reveal) * 4;
      return 1 - close + reveal;
    };
  },
});
