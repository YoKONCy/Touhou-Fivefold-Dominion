import { Container, Graphics, Sprite } from 'pixi.js';
import { ease, progress, runTeleport, type Point, type TeleportAnimation, type TeleportScene } from './teleportTimeline';

const spectrum = [0x9bf9ff, 0xad92ff, 0xff8df3, 0xffe6aa, 0xaeabff, 0x70ebff];
const core = 0xf5f1ff;

function makeMirror(scene: TeleportScene, i: number, edge: Point[], center: Point) {
  const { root, node, scale } = scene;
  const part = root.addChild(new Container());
  part.pivot.copyFrom(center);
  const pane = part.addChild(new Container());
  const body = node.bodySprite;
  const copy = pane.addChild(new Sprite(body.texture));
  copy.anchor.copyFrom(body.anchor);
  copy.scale.set(body.scale.x / scale, body.scale.y / scale);
  copy.position.set(body.x / scale, body.y / scale);
  copy.tint = body.tint;
  copy.alpha = body.alpha;
  const glint = pane.addChild(new Sprite(body.texture));
  glint.anchor.copyFrom(copy.anchor);
  glint.scale.copyFrom(copy.scale);
  glint.position.copyFrom(copy.position);
  glint.blendMode = 'add';
  glint.tint = spectrum[i];
  // 六面镜各自保留角色的一片原图。蒙版随镜片移动，纹理沿用当前朝向。
  const p = edge[i], q = edge[(i + 1) % edge.length];
  const cut = part.addChild(new Graphics());
  cut.poly([center.x, center.y, p.x, p.y, q.x, q.y]).fill(0xffffff);
  pane.mask = cut;
  return { part, glint };
}

function drawAperture(g: Graphics, opening: number, angle: number, alpha: number) {
  g.clear();
  g.alpha = alpha;
  if (alpha <= 0) return;
  // 黑紫镜背由六片偏光透镜围合，两侧分别反出冰蓝和洋红的亮边。
  for (let i = 0; i < 6; i++) {
    const a = angle + i * Math.PI / 3, b = a + Math.PI / 3;
    const rx = 4 + opening * 23, ry = 32;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    const nx = Math.cos(b) * rx, ny = Math.sin(b) * ry;
    g.poly([x, y, nx, ny, nx * 0.73, ny * 0.73, x * 0.54, y * 0.54])
      .fill(i % 2 ? 0x31234e : 0x514070).stroke({ width: 1.1, color: spectrum[i] });
    g.moveTo(x, y).lineTo(x * 1.17, y * 1.12).lineTo(nx * 1.09, ny * 1.09)
      .stroke({ width: 1.3, color: spectrum[i], alpha: 0.8 });
  }
}

export const playPrismFold: TeleportAnimation = (ctx, node, start, end) => runTeleport(ctx, node, start, end, {
  duration: 710, relocateAt: 0.52, arriveSoundAt: 0.49, depart: 'move_hexer_depart', arrive: 'move_hexer_arrive',
  prepare(scene) {
    const { root, dx, dy, scale } = scene;
    const from = root.addChild(new Graphics()), to = root.addChild(new Graphics());
    const trail = root.addChild(new Graphics());
    trail.blendMode = 'add';
    const body = node.bodySprite;
    const left = (body.x - body.anchor.x * body.width) / scale, top = (body.y - body.anchor.y * body.height) / scale;
    const right = left + body.width / scale, bottom = top + body.height / scale;
    const center = { x: body.x / scale, y: (body.y - node.visualHeadHeight * node.spriteScale * 0.51) / scale };
    const edge = [{ x: left, y: top }, { x: center.x + 3, y: top }, { x: right, y: top },
      { x: right, y: bottom }, { x: center.x - 4, y: bottom }, { x: left, y: bottom }];
    const mirrors = edge.map((_, i) => makeMirror(scene, i, edge, center));
    const sparks = root.addChild(new Graphics());
    sparks.blendMode = 'add';
    from.position.copyFrom(center);
    to.position.set(center.x + dx, center.y + dy);
    const length = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / length, ny = dx / length;

    // 每片镜子先沿自己的断面弹开，经不同折点折射，最后从另一侧嵌回。
    const sample = (t: number, i: number) => {
      const a = (i - 1.4) * Math.PI / 3;
      const split = ease(progress(t, 0.13 + i * 0.009, 0.38 + i * 0.009));
      const travel = ease(progress(t, 0.34 + i * 0.021, 0.59 + i * 0.021));
      const lock = ease(progress(t, 0.63 + i * 0.015, 0.80 + i * 0.015));
      const scatter = split * (1 - lock);
      const bend = (1 - Math.abs(2 * travel - 1)) * (i % 2 ? 1 : -1) * (13 + i * 4);
      return { x: center.x + dx * travel + nx * bend + Math.cos(a + travel * 1.7) * scatter * 22,
        y: center.y + dy * travel + ny * bend + Math.sin(a + travel * 1.7) * scatter * 26, scatter, travel };
    };
    return t => {
      drawAperture(from, 1 - ease(progress(t, 0.15, 0.47)), t * 2.4,
        ease(progress(t, 0, 0.15)) * (1 - ease(progress(t, 0.36, 0.55))));
      drawAperture(to, ease(progress(t, 0.51, 0.77)), -t * 2.7,
        ease(progress(t, 0.43, 0.61)) * (1 - ease(progress(t, 0.76, 0.99))));
      trail.clear(); sparks.clear();
      const visibility = 1 - ease(progress(t, 0.11, 0.19)) + ease(progress(t, 0.85, 0.93));
      for (const [i, { part, glint }] of mirrors.entries()) {
        const tip = sample(t, i);
        part.position.set(tip.x, tip.y);
        part.rotation = tip.scatter * (i % 2 ? 1 : -1) * (0.66 + i * 0.12);
        part.scale.set(1 - tip.scatter * 0.31, 1 + tip.scatter * 0.23);
        part.alpha = 1 - visibility;
        glint.alpha = tip.scatter * 0.78;
        glint.x = body.x / scale + tip.scatter * (i % 2 ? 2.4 : -2.4);
        if (tip.travel > 0 && tip.travel < 1) {
          const mid = sample(t - 0.026, i), tail = sample(t - 0.085, i);
          trail.poly([tail.x, tail.y, mid.x + nx * 1.8, mid.y + ny * 1.8, tip.x, tip.y,
            mid.x - nx * 1.8, mid.y - ny * 1.8]).fill({ color: spectrum[i], alpha: 0.69 });
          trail.moveTo(mid.x, mid.y).lineTo(tip.x, tip.y).stroke({ color: core, width: 1.1 });
        }
      }

      // 裂镜的一刀与落点的棱星分属两拍，先向外飞屑，再向内咬合。
      for (const arriving of [false, true]) {
        const u = arriving ? progress(t, 0.68, 1) : progress(t, 0.10, 0.42);
        if (u <= 0 || u >= 1) continue;
        const x = center.x + (arriving ? dx : 0), y = center.y + (arriving ? dy : 0);
        const flash = Math.sin(Math.PI * u);
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + (arriving ? 0.65 : -0.4);
          const r = (arriving ? 1 - ease(u) : ease(u)) * (21 + i % 5 * 5) + 3;
          const vx = Math.cos(a), vy = Math.sin(a), sx = x + vx * r, sy = y + vy * r;
          sparks.poly([sx, sy, sx + vx * 7 - vy * 2, sy + vy * 7 + vx * 2, sx + vx * 13, sy + vy * 13])
            .fill({ color: spectrum[i % 6], alpha: flash });
        }
        const d = (arriving ? 23 : 38) * flash;
        sparks.poly([x - d, y + d * 0.63, x - 2, y - 2, x + d, y - d * 0.63, x + 2, y + 2])
          .fill({ color: core, alpha: flash });
      }
      return visibility;
    };
  },
});
