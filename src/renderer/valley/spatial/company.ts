import { hexKey, pixelToHex } from '../../../core/hex';
import { own, type Army } from '../../../strategy/expedition';
import { projection, type ValleyWorld } from '../../../strategy/valley';
import { onInsignia, traceOf, type Destination, type OrdersView } from '../campaignMap';
import { distanceToBody, marchContour, type Contour, type Trace } from '../marchContour';
import { signalsOf } from '../marchLight';
import { position } from '../march';
import { models } from '../marchRoster';
import { flatFrame, marchDensity, marchFrame, marchLift, marchPose, type MarchActor } from '../marchSprites';
import type { RigView } from '../../sprites/voxel/types';
import { add, DEGREE, wrapAngle, type Camera, type Projected, type Vec } from './camera';
import { drawModel, ModelCache, outline, stand, type FigureModel } from './figureModel';
import { bind, Geometry, texture, type Program } from './device';
import { Mesh, type PaintBox, type Patch, surface } from './mesh';
import { FigureAuras, type FigureAura } from './auras';
import type { Lamp } from './world';
import { SOUTH_UNIT as S } from './terrain';

export interface Orders {
  view: OrdersView;
  world: ValleyWorld;
}

export function projectSignal(camera: Camera, fire: ReturnType<typeof signalsOf>[number]) {
  const { x, v, reference } = fire;
  const height = camera.land.walk(reference.x, reference.v);
  const p = camera.project([x, height + 13, v * S]);
  if (p.depth < camera.near || p.u < -40 || p.v < -40 || p.u > camera.width + 40 || p.v > camera.height + 40) return;
  return { u: p.u, v: p.v, scale: Math.max(0.9, Math.min(2.3, p.scale * 0.8)) };
}

export interface Figure extends Projected {
  army?: Army;
  slot: number;
  top: number;
  baseline: number;
  pixelScale: number;
  lift: number;
  contour?: Contour;
  first?: number;
  model?: FigureModel;
  aura?: FigureAura;
  mask?: ReturnType<typeof outline>;
}

// 队旗始终在人物上层。屏幕缩放后，绘制与拾取仍使用同一组取整坐标。
export function flagPosition(p: Figure) {
  const factor = Math.max(0.85, Math.min(1.7, p.scale * 0.74));
  return { u: Math.round(p.u), v: Math.round(p.v + 8.8 * factor), factor };
}

// 各军团复用固定的小块纹理。只在姿势变化时更新像素，不把整张地图传回处理器。
const columns = 6;
const eighth = Math.PI / 4;
const bridgeHeading = Math.atan2(1, Math.tan(projection.rotationRad) * projection.ySquash * S);
export class Cards {
  readonly id: WebGLTexture;
  private cell = 0;
  private rows = 0;
  get shadowStart() { return columns * this.rows / 2; }
  private pixels = new Uint8Array(0);
  private readonly cache = new Map<number, { frame: object; patch: Patch }>();
  constructor(private gl: WebGL2RenderingContext) {
    this.id = texture(gl, false);
  }

  // 提交首个图块前统一扩容。旧图块的纹理坐标不会被本帧中途到来的高清军团改变。
  reserve(density: number, slots: number) {
    // 最宽的长兵画布占 63 个地图单位，预留两侧轮廓与像素取整。六列高清图块的总宽仍低于 2048。
    const cell = Math.max(this.cell, 128, density * 76);
    const rows = Math.max(this.rows, 2 * Math.ceil(slots / columns));
    if (this.cell === cell && this.rows === rows) return;
    this.rows = rows;
    const gl = this.gl;
    bind(gl, 2, this.id);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cell * columns, cell * rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.cell = cell;
    this.pixels = new Uint8Array(cell * cell * 4);
    this.cache.clear();
  }

  write(slot: number, frame: object, width: number, height: number, fill: (bytes: Uint8Array) => void): Patch {
    const prev = this.cache.get(slot);
    if (prev && prev.frame === frame) return prev.patch;
    const cell = this.cell;
    if (width > cell || height > cell || slot >= this.shadowStart * 2) throw new Error('行军绘谱超出预留图块');
    const x = (slot % columns) * cell, y = Math.floor(slot / columns) * cell;
    this.pixels.fill(0, 0, width * height * 4);
    fill(this.pixels);
    const gl = this.gl;
    bind(gl, 2, this.id);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, width, height, gl.RGBA, gl.UNSIGNED_BYTE,
      this.pixels.subarray(0, width * height * 4));
    const patch: Patch = [(x + 0.1) / (columns * cell), (y + 0.1) / (this.rows * cell),
      (x + width - 0.1) / (columns * cell), (y + height - 0.1) / (this.rows * cell)];
    this.cache.set(slot, { frame, patch });
    return patch;
  }

  sprite(slot: number, frame: ReturnType<typeof marchFrame>, outline: Contour) {
    const { x, y, width, height, edge } = outline;
    return this.write(slot, frame, width, height, bytes => {
      // 透明像素保留全零，实体和内沿共用同一张图，投影和倒影不会多出外圈。
      const { pixels } = frame;
      for (let i = 0; i < pixels.length; i++) {
        const dx = pixels.dx[i], dy = pixels.dy[i], rgb = pixels.rgb[i];
        const k = ((dy - y) * width + dx - x) * frame.density * 4;
        if (!edge[k / 4]) continue;
        bytes[k] = rgb >> 16;
        bytes[k + 1] = rgb >> 8;
        bytes[k + 2] = rgb;
        bytes[k + 3] = edge[k / 4];
      }
    });
  }
  dispose() { this.gl.deleteTexture(this.id); }
}

// 镜中与光源处看到的是竖立在地面的投影。使用同一帧的脚点和姿势，分别选取各自方向的轮廓。
interface Standing {
  nearby: boolean;
  foot: Vec;
  actor: MarchActor;
  key: number;
  time: number;
  moving: boolean;
  heading: number;
  alpha: number;
  lift: number;
}

function upright(m: Mesh, unit: Standing, right: Vec, patch: Patch, contour: Contour) {
  const { foot, lift, alpha } = unit;
  const { x, y, density, width, height } = contour;
  const at = (u: number, v: number): Vec =>
    [foot[0] + u * right[0], foot[1] + lift - v, foot[2] + u * right[2]];
  const end = x + width / density, bottom = y + height / density;
  m.quad(at(x,y), at(end,y), at(end,bottom), at(x,bottom), patch,
    [-right[2], 0.34, right[0]], surface.actor, Math.round(alpha * 255) << 16);
}

export class Company {
  readonly cards: Cards;
  readonly bodies: Geometry;
  readonly feet: Geometry;
  readonly silhouette: Geometry;
  readonly auras: FigureAuras;
  private readonly rims = new Mesh();
  private readonly models: ModelCache;
  private readonly nearby = new Set<number>();
  volumeEnabled = true;
  private resolution = 1;
  private readonly sprites = new Mesh();
  private readonly shade = new Mesh();
  private readonly pass: Geometry;
  private readonly uprights = new Mesh();
  private readonly standing: Standing[] = [];
  private readonly bearings = new Map<number, number>();
  readonly figures: Figure[] = [];
  readonly lights: Lamp[] = [];

  constructor(gl: WebGL2RenderingContext, private camera: Camera, reduced: boolean, paints: PaintBox) {
    this.models = new ModelCache(gl, reduced);
    this.auras = new FigureAuras(gl, paints);
    this.silhouette = new Geometry(gl, 'stream');
    this.cards = new Cards(gl);
    this.bodies = new Geometry(gl, 'stream');
    this.feet = new Geometry(gl, 'stream');
    this.pass = new Geometry(gl, 'stream');
  }

  // 方位以世界正南为零，向东递增。扇区交界处保留三度迟滞，避免缓慢绕行时反复换面。
  private facing(id: number, heading: number, yaw: number) {
    const angle = wrapAngle(heading - yaw);
    const last = this.bearings.get(id);
    const sector = last !== undefined && Math.abs(wrapAngle(angle - last * eighth)) < eighth / 2 + 3 * DEGREE
      ? last : Math.round(angle / eighth);
    this.bearings.set(id, sector);
    return { left: Math.sin(angle) < -1e-6, view: Math.abs(sector) as RigView, turn: wrapAngle(angle - sector * eighth) };
  }

  private put(slot: number, actor: MarchActor, x: number, v: number, time: number, moving: boolean,
              heading: number, alpha: number, army?: Army, lit = false, trace?: Trace) {
    const c = this.camera, h = c.land.walk(x, v);
    const foot: Vec = [x, h + 0.6, v * S], screen = c.project(foot);
    const { u, v: y, scale, depth } = screen;
    if (!alpha) return;
    const id = typeof actor === 'string' ? actor : actor.id;
    const flying = models[id].flying;
    const key = army?.id ?? 0, lift = marchLift(actor, time, moving);
    // 以实际屏幕密度选择远近细节。缩到单颗像素无法稳定显示时沿用面积采样的远景绘谱。
    const pixels = scale * this.resolution;
    const nearby = this.volumeEnabled && depth >= 62 && c.sees(x, h, v * S, 96)
      && ((!army && c.zoom >= 1.9) || pixels >= (this.nearby.has(key) ? 1.86 : 2.12));
    if (nearby) this.nearby.add(key);
    else this.nearby.delete(key);
    const standing = { foot, actor, key, time, moving, heading, alpha, lift, nearby };
    this.standing.push(standing);
    const east = Math.sin(heading), south = Math.cos(heading);
    if (lit && army && c.sees(x, h, v * S, 70)) {
      // 手柄、灯芯与照亮地面的光源都固定在行军方向的同一侧。绕到背面时允许身体把灯挡住。
      const wave = Math.sin(time * (moving ? 9 : 2.3));
      const reach = 9.6 + wave * 0.55, arm = 6.4;
      const handle: Vec = [x + 2 * east + 4 * south, h + lift + 11.8, v * S + 2 * south - 4 * east];
      const at: Vec = [x + reach * east + arm * south, h + lift + 11.4 + wave * (moving ? 0.78 : 0.35),
        v * S + reach * south - arm * east];
      this.lights.push({ kind: 'torch', at, handle, size: 0.61, radius: 31, seed: army.id * 2.31 });
    }
    if (depth < c.near || u < -44 * scale || u > c.width + 44 * scale || y < -12 * scale || y > c.height + 62 * scale) return;
    const { left, view, turn } = this.facing(key, heading, c.yaw);
    const sample = marchPose(actor, time, moving, left, view);
    const sculpture = nearby ? this.models.get(sample) : undefined;
    const size = Math.max(1, Math.min(1.36, 0.83 / scale));
    const baseline = y - lift * scale, pixelScale = size * scale;
    const flags = (Math.round(255 * alpha) << 16) | (trace === 'active' ? 0xff00 : trace ? 0x8000 : 0);
    const tint = (dy: number) => flags | (flying ? 255 : Math.min(255, Math.max(0, 64 - dy * 4)));
    if (sculpture) {
      const model = stand(sculpture, sample, foot, lift, alpha, c.right, turn, c);
      const mask = trace ? outline(model, c, screen, lift, pixels > 3.3 ? 4 : 2) : undefined;
      if (mask) {
        // 每个外沿像素取最近的部件深度。被树遮住时只描整个人物的轮廓，不会透出眼睛和铠甲接缝。
        const { contour: edge, depths, border } = mask, m = this.rims;
        const step = 1 / edge.density, { right, up, eye } = c;
        // 按投影深度把细边移回射线上的实际位置。每个角直接写入共用缓冲。
        const corner = (x: number, y: number, f: number, mark: number, color: number) => m.vertex(
          (foot[0] + right[0] * x + up[0] * y) * (1 - f) + eye[0] * f,
          (foot[1] + up[1] * y) * (1 - f) + eye[1] * f,
          (foot[2] + right[2] * x + up[2] * y) * (1 - f) + eye[2] * f,
          c.back, mark, 0, color, surface.silhouette);
        for (const i of border) {
          const a = edge.x + i % edge.width * step, b = edge.y + Math.floor(i / edge.width) * step;
          const f = depths[i] / depth, mark = edge.edge[i] / 255, color = tint(b);
          const start = corner(a, lift - b, f, mark, color);
          corner(a + step, lift - b, f, mark, color);
          corner(a + step, lift - b - step, f, mark, color);
          corner(a, lift - b - step, f, mark, color);
          m.tri(start, start + 3, start + 1);
          m.tri(start + 1, start + 3, start + 2);
        }
      }
      const top = baseline + (mask ? mask.contour.y + 4 : -32) * scale;
      const aura = sculpture.aura && { frame: sculpture.aura, foot, spacing: sample.spacing, flip: sample.flip, alpha };
      this.figures.push({ ...screen, army, slot, top, baseline, pixelScale, model, mask, lift, aura });
    } else {
      const pose = flatFrame(sample, marchDensity(id, c.scale));
      const contour = marchContour(pose);
      const patch = this.cards.sprite(key, pose, contour);
      const { x: l, y: t, density } = contour;
      const r = l + contour.width / density, b = t + contour.height / density;
      // 保留旧稿的横向明暗渐变和地面遮挡阈值。
      const vertex = (dx: number, dy: number, u: number, v: number) => {
        const p = add(add(foot, c.right, dx * size), c.up, lift - dy * size);
        const n = add(add(c.back, c.right, dx === l ? -0.84 : 0.84), c.up, dy === t ? 0.43 : 0);
        n[1] += 0.25;
        return this.sprites.vertex(...p, n, u, v, tint(dy), surface.actor);
      };
      const first = vertex(l, t, patch[0], patch[1]);
      vertex(r, t, patch[2], patch[1]);
      vertex(l, b, patch[0], patch[3]);
      vertex(r, b, patch[2], patch[3]);
      const aura = pose.aura && { frame: pose.aura, foot, spacing: sample.spacing * size, flip: sample.flip, alpha };
      this.figures.push({ ...screen, army, slot, top: baseline + pose.y0 * pixelScale,
        baseline, pixelScale, contour, first, lift, aura });
    }
    const r = sample.scale * (flying ? 16 : 24);
    const base = (along: number, across: number): Vec => {
      const u = x + (along * east + across * 0.64 * south) * r;
      const w = v + (along * south - across * 0.64 * east) * r / S;
      return [u, c.land.walk(u, w) + 0.45, w * S];
    };
    for (let a = -1; a < 1; a++) {
      for (let b = -1; b < 1; b++) {
        this.shade.quad(base(a, b), base(a + 1, b), base(a + 1, b + 1), base(a, b + 1),
          [a, b, a + 1, b + 1], [0, 1, 0], surface.contact);
      }
    }
  }

  // 光源方位和水中镜像各自取对应角度的部件，竖立在地面，不带主镜头的俯仰补偿。
  private secondary(shader: Program, right: Vec, mirror?: number) {
    const c = this.camera, m = this.uprights;
    m.clear();
    const yaw = Math.atan2(-right[2], right[0]);
    for (const body of this.standing) {
      const [x, y, z] = body.foot;
      if (mirror !== undefined) {
        if (y < mirror - 48 || !c.sees(x, 2 * mirror - y, z, 67)) continue;
      } else if (body.alpha < 0.43) continue;
      const shadow = mirror === undefined;
      const { left, view, turn } = this.facing(shadow ? -body.key - 2 : body.key, body.heading, yaw);
      const sample = marchPose(body.actor, body.time, body.moving, left, view);
      const sculpture = body.nearby ? this.models.get(sample) : undefined;
      if (sculpture) {
        drawModel(shader, stand(sculpture, sample, body.foot, body.lift, body.alpha, right, turn));
      } else {
        const pose = flatFrame(sample, shadow ? 1 : marchDensity(body.actor, c.scale));
        const shape = marchContour(pose);
        const patch = this.cards.sprite((shadow ? this.cards.shadowStart : 0) + body.key, pose, shape);
        upright(m, body, right, patch, shape);
      }
    }
    this.pass.set(m);
    this.pass.draw();
  }

  cast(shader: Program, right: Vec) { this.secondary(shader, right); }
  reflect(shader: Program, level: number) { this.secondary(shader, this.camera.right, level); }

  draw(shader: Program) {
    this.bodies.draw();
    for (const figure of this.figures) if (figure.model) drawModel(shader, figure.model);
  }

  prepare(time: number, march: number, resolution: number, orders?: Orders, unit?: MarchActor) {
    this.resolution = resolution;
    this.models.trim();
    this.rims.clear();
    this.sprites.clear();
    this.shade.clear();
    this.standing.length = 0;
    this.figures.length = 0;
    this.lights.length = 0;
    const scale = this.camera.scale;
    let density = unit ? marchDensity(unit, scale) : 2, slots = 1;
    if (orders) {
      for (const army of orders.world.armies) {
        if (!orders.view.sight.canSee(army.tile)) continue;
        slots = Math.max(slots, army.id + 1);
        density = Math.max(density, marchDensity(army.troops[0].unit, scale));
      }
    }
    this.cards.reserve(density, slots);
    if (orders) {
      const { world, view } = orders;
      let slot = 0;
      for (const army of world.armies) {
        if (!view.sight.canSee(army.tile)) continue;
        const step = view.travel?.army === army ? view.travel : undefined;
        const a = world.tiles.get(army.tile)!, b = step?.to ?? a, t = step?.fraction ?? 0;
        const from = step?.from ?? view.arrivedFrom.get(army);
        let heading = from ? Math.atan2(b.x - from.x, (b.v - from.v) * S) : army.left ? -eighth : eighth;
        const prior = view.arrivedFrom.get(army);
        if (step?.continued && prior && t < 0.38) {
          const last = Math.atan2(a.x - prior.x, (a.v - prior.v) * S);
          const u = t / 0.38;
          heading = last + wrapAngle(heading - last) * u * u * (3 - 2 * u);
        }
        this.put(own(army) ? slot++ : -1, army.troops[0].unit, a.x + (b.x - a.x) * t,
          a.v + (b.v - a.v) * t, step?.elapsed ?? time + army.id * 0.23, !!step, heading, 1, army,
          world.phase === 'night' && army.torch, traceOf(view, army));
      }
    } else if (unit) {
      const a = position(march);
      this.put(0, unit, a.x, a.v, march, a.moving, bridgeHeading, a.alpha, undefined, false, 'active');
    }
    // 远队先画，隆起的衣甲还会逐片参与深度判断。
    this.figures.sort((a, b) => b.depth - a.depth || +(a.army === orders?.view.active) - +(b.army === orders?.view.active));
    this.auras.begin();
    for (const { first, aura, army, model, lift, scale } of this.figures) {
      if (aura) this.auras.add(aura, this.camera, model, lift, scale * this.resolution, time + (army?.id ?? 0) * 0.47);
      if (first === undefined) continue;
      this.sprites.tri(first, first + 2, first + 1);
      this.sprites.tri(first + 1, first + 2, first + 3);
    }
    this.silhouette.set(this.rims);
    this.auras.finish();
    this.bodies.set(this.sprites);
    this.feet.set(this.shade);
  }

  pick({ world, view }: Orders, u: number, v: number): Destination | undefined {
    for (let i = this.figures.length - 1; i >= 0; i--) {
      const p = this.figures[i];
      if (!p.army || !view.sight.canSee(p.army.tile)) continue;
      const flag = flagPosition(p);
      if (onInsignia((u - flag.u) / flag.factor, (v - flag.v) / flag.factor, p.slot)) return view.sight.tiles.get(p.army.tile);
    }
    let best = 3.5, closest = Infinity, chosen: Army | undefined;
    for (let i = this.figures.length - 1; i >= 0; i--) {
      const p = this.figures[i];
      if (!p.army || !view.sight.canSee(p.army.tile)) continue;
      const y = (v - p.baseline) / p.pixelScale, x = (u - p.u) / p.pixelScale;
      if (p.model && !p.mask && Math.abs(x) < 44 && y >= -62 && y < 18) {
        p.mask = outline(p.model, this.camera, p, p.lift, p.scale * this.resolution > 3.3 ? 4 : 2);
      }
      const contour = p.mask?.contour ?? p.contour;
      if (!contour) continue;
      const gap = distanceToBody(contour, x, y) * p.pixelScale;
      if (!gap) {
        const at = Math.floor((y - contour.y) * contour.density) * contour.width + Math.floor((x - contour.x) * contour.density);
        const depth = p.depth - (p.mask?.depths[at] ?? 0);
        if (depth < closest) { chosen = p.army; closest = depth; best = 0; }
      } else if (gap < best) { chosen = p.army; best = gap; }
    }
    if (chosen) return view.sight.tiles.get(chosen.tile);
    for (const fire of signalsOf(view.sight)) {
      const p = projectSignal(this.camera, fire);
      if (p && (u - p.u) ** 2 + (v - p.v) ** 2 < (p.scale * 11) ** 2) return fire.cell;
    }
    const pt = this.camera.hit(u, v);
    if (pt) {
      const t = view.sight.tiles.get(hexKey(pixelToHex(pt[0], pt[2] / S, projection)));
      if (t) return t;
    }
    const here = view.sight.tiles.get(view.active.tile)!;
    const ray = this.camera.onPlane(u, v, this.camera.land.walk(here.x, here.v));
    const cell = pixelToHex(ray[0], ray[2] / S, projection), key = hexKey(cell);
    if (!view.sight.tiles.has(key) && world.tiles.has(key)) return { ...cell, key };
  }

  dispose() {
    this.models.dispose();
    this.auras.geometry.dispose();
    this.silhouette.dispose();
    this.cards.dispose();
    this.bodies.dispose();
    this.feet.dispose();
    this.pass.dispose();
  }
}
