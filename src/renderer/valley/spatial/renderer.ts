import { cloudField, cloudSize } from '../vapour';
import type { Valley } from '../relief';
import type { MarchActor } from '../marchSprites';
import type { Camera } from './camera';
import { Company, type Orders } from './company';
import { bridges } from './crossings';
import { bind, Geometry, Program, Target, texture, uploadPages } from './device';
import { strata } from './strata';
import { forest } from './forest';
import { bloomFragment, finishFragment, fullscreenVertex } from './glsl/finish';
import { ordersFragment, ordersVertex } from './glsl/orders';
import { particleFragment, particleVertex } from './glsl/particles';
import { shadowFragment, shadowVertex, solidsFragment, solidsVertex } from './glsl/solids';
import { waterFragment } from './glsl/water';
import { waterfall } from './headwaters';
import { Irradiance } from './irradiance';
import { Season } from './life';
import { inFrame, Light } from './lighting';
import { Routes } from './orders';
import { village } from './settlements';
import { BoardMask, SoilTexture } from './surfaces';
import { workshops } from './workshops';
import { Landscape, relief, type Submit } from './world';

type GL = WebGL2RenderingContext;

export class Renderer {
  private readonly solid: Program;
  private readonly shadow: Program;
  private readonly water: Program;
  private readonly finish: Program;
  private readonly bloom: Program;
  private readonly routeShader: Program;
  private readonly route: Routes;
  private readonly dust: Program;
  private readonly sun: Light;
  private readonly land: Landscape;
  private readonly objects: Geometry[] = [];
  private readonly streams: Geometry[] = [];
  private readonly detail: Geometry[] = [];
  private readonly soil: SoilTexture;
  private readonly irradiance: Irradiance;
  private readonly cells: BoardMask;
  private readonly pages: WebGLTexture;
  private readonly vapour: WebGLTexture;
  private readonly season: Season;
  readonly company: Company;
  private readonly owned: { dispose(): void }[] = [];
  private readonly sunMap: Target;
  private readonly reduced: boolean;
  private readonly cap: number;
  private terrain?: Target;
  private wet?: Target;
  private reflection?: Target;
  private glow?: Target;
  private mirror = -900;
  private now = 0;
  private moon = 0;
  private ratio = 1;
  private useGrid = false;

  constructor(private gl: GL, private camera: Camera, valley: Valley) {
    const own = <T extends { dispose(): void }>(item: T) => { this.owned.push(item); return item; };
    this.cap = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    this.reduced = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 || this.cap < 4096;
    try {
      this.solid = own(new Program(gl, '地物', solidsVertex, solidsFragment));
      this.shadow = own(new Program(gl, '日影', shadowVertex, shadowFragment));
      this.water = own(new Program(gl, '水面', solidsVertex, waterFragment));
      this.bloom = own(new Program(gl, '高光', fullscreenVertex, bloomFragment));
      this.finish = own(new Program(gl, '景深', fullscreenVertex, finishFragment));
      this.dust = own(new Program(gl, '风物', particleVertex, particleFragment));
      this.routeShader = own(new Program(gl, '行军标记', ordersVertex, ordersFragment));
      this.route = own(new Routes(gl, camera));
      for (const shader of [this.solid, this.shadow, this.water, this.bloom, this.finish, this.routeShader, this.dust]) {
        shader.use();
        shader.int('uSoil', 0);
        shader.int('uArt', 1);
        shader.int('uSprites', 2);
        shader.int('uSunMap', 3);
        shader.int('uShore', 4);
        shader.int('uBottom', 5);
        shader.int('uReflection', 6);
        shader.int('uBloom', 6);
        shader.int('uCells', 7);
        shader.int('uVapour', 8);
        shader.int('uGroundLight', 9);
        shader.int('uColor', 4);
        shader.int('uDepth', 5);
      }
      this.sun = new Light(this.reduced ? 1024 : 2048, this.reduced);
      this.sunMap = own(new Target(gl, this.sun.resolution, this.sun.resolution, true));
      this.cells = own(new BoardMask(gl));
      this.vapour = texture(gl, true);
      own({ dispose: () => gl.deleteTexture(this.vapour) });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cloudSize, cloudSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, cloudField());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const land = this.land = new Landscape(camera.land);
      this.company = own(new Company(gl, camera, this.reduced, land.paints));
      this.season = own(new Season(gl));
      const submit: Submit = (mesh, group) => {
        const batch = own(new Geometry(gl));
        batch.set(mesh);
        if (group === 'water') this.streams.push(batch);
        else if (group === 'detail') this.detail.push(batch);
        else this.objects.push(batch);
      };
      this.solid.use();
      this.solid.quad('uStrata', ...strata(land.paints));
      relief(camera.land, submit);
      bridges(land);
      waterfall(land);
      village(land);
      workshops(land);
      land.flush(submit);
      const grow = forest(land, valley);
      land.flush(submit, grow);
      this.irradiance = own(new Irradiance(gl, camera.land, land.marks));
      this.soil = own(new SoilTexture(gl, camera.land, land.marks));
      this.pages = uploadPages(gl, land.paints.pages);
      own({ dispose: () => gl.deleteTexture(this.pages) });
      land.paints.pages.length = 0;
      if (gl.getError() !== gl.NO_ERROR) throw new Error('图形设备无法载入完整河谷');
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  resize(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement) {
    const { width, height } = this.camera;
    const budget = this.reduced ? 1170000 : 2880000;
    const ratio = Math.min(window.devicePixelRatio || 1, this.reduced ? 1.25 : 1.6,
      this.cap / Math.max(width, height), Math.sqrt(budget / (width * height)));
    const w = Math.max(1, Math.floor(width * ratio)), h = Math.max(1, Math.floor(height * ratio));
    if (this.terrain?.width === w && this.terrain.height === h && canvas.style.width === width + 'px' && canvas.style.height === height + 'px') return;
    this.ratio = w / width;
    this.releaseTargets();
    for (const element of [canvas, overlay]) {
      element.style.width = width + 'px';
      element.style.height = height + 'px';
      element.width = w;
      element.height = h;
    }
    this.terrain = new Target(this.gl, w, h);
    this.wet = new Target(this.gl, w, h);
    if (!this.reduced) this.glow = new Target(this.gl, Math.max(1, w >> 2), Math.max(1, h >> 2));
    const factor = this.reduced ? 0.33 : 0.52;
    this.reflection = new Target(this.gl, Math.max(1, Math.floor(w * factor)), Math.max(1, Math.floor(h * factor)));
  }

  private releaseTargets() {
    this.terrain?.dispose();
    this.wet?.dispose();
    this.reflection?.dispose();
    this.glow?.dispose();
    this.glow = undefined;
    this.terrain = this.wet = this.reflection = undefined;
  }

  dispose() {
    this.releaseTargets();
    for (const item of this.owned) item.dispose();
    this.owned.length = 0;
  }

  private setup(p: Program, pass = 0) {
    p.use();
    const c = this.camera, screen = this.terrain!;
    p.vector('uEye', c.eye);
    p.vector('uRight', c.right);
    p.vector('uUp', c.up);
    p.vector('uBack', c.back);
    p.quad('uLens', 2 * c.lens / c.width, 2 * c.lens / c.height,
      (c.far + c.near) / (c.far - c.near), -2 * c.far * c.near / (c.far - c.near));
    p.pair('uScreen', screen.width, screen.height);
    p.float('uTime', this.now);
    p.float('uNight', this.moon);
    p.float('uNearView', c.close);
    p.float('uFocus', c.distance);
    p.float('uMirror', this.mirror);
    p.float('uGrid', this.useGrid ? 1 : 0);
    p.float('uFog', +this.cells.enabled);
    p.float('uReveal', this.cells.reveal);
    p.pair('uCellsOrigin', this.cells.q, this.cells.r);
    p.float('uPixels', this.ratio);
    p.float('uQuality', this.reduced ? 0 : 1);
    p.int('uPass', pass);
    this.sun.apply(p);
  }

  private drawSun(moving: boolean) {
    const gl = this.gl, c = this.camera, sun = this.sun;
    if (sun.update(c, this.now, this.moon, moving)) {
      bind(gl, 3, null);
      this.sunMap.use();
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.setup(this.shadow);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.12, 1.25);
      for (const batch of this.objects) if (this.cells.covers(batch) && sun.inSun(batch)) batch.draw(c.scale < 0.74);
      this.season.moving.draw();
      this.company.cast(this.shadow, sun.across);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    bind(gl, 3, this.sunMap.depth);
  }

  private chooseMirror(streams: Geometry[]) {
    const c = this.camera;
    if (c.zoom < 0.9 || (this.reduced && c.zoom < 1.65)) return -900;
    let level = -900, best = Infinity;
    for (const water of streams) {
      const [x, h, z] = water.center;
      if (water.extent[1] > 8) continue;
      const d = (x - c.focus[0]) ** 2 + (z - c.focus[2]) ** 2;
      if (d >= best) continue;
      level = Math.round(h);
      best = d;
    }
    return level;
  }

  private opaque(target: Target, mirrored: boolean) {
    const gl = this.gl, c = this.camera;
    target.use();
    // 镜像用零标记天空，主景把零留给通过深度测试的人物像素。
    gl.clearColor(0.17, 0.17, 0.24, mirrored ? 0 : 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.setup(this.solid, mirrored ? 1 : 0);
    for (const batch of this.objects) if (this.cells.covers(batch) && inFrame(c, batch, mirrored ? this.mirror : undefined)) batch.draw(c.scale < 0.74);
    if (!mirrored && c.scale > (this.reduced ? 1.0 : 0.62)) {
      for (const batch of this.detail) if (this.cells.covers(batch) && inFrame(c, batch)) batch.draw();
    }
    this.season.moving.draw();
    if (mirrored) {
      this.company.reflect(this.solid, this.mirror);
      return;
    }
    if (!this.company.figures.length) return;
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    this.company.feet.draw();

    // 先在前景上勾出被挡住的内沿。只与地物比深度，不穿过前排军团，也不改变遮挡关系。
    gl.depthFunc(gl.GREATER);
    this.solid.int('uPass', 2);
    this.company.bodies.draw();
    this.company.silhouette.draw();

    // 只有真正露出的像素才写入颜色和深度。第四通道写零，供景深和路线识别。
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    this.solid.int('uPass', 0);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ZERO);
    this.company.draw(this.solid);
    if (this.company.auras.geometry.count) {
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      this.company.auras.geometry.draw();
      gl.depthMask(true);
    }
    gl.disable(gl.BLEND);
  }

  setVolume(enabled: boolean) {
    if (this.company.volumeEnabled === enabled) return;
    this.company.volumeEnabled = enabled;
    this.sun.time = -Infinity;
  }

  frame(t: number, night: number, march: number, orders?: Orders, unit?: MarchActor) {
    const gl = this.gl, c = this.camera;
    const frame = this.terrain, wet = this.wet, reflection = this.reflection;
    if (!frame || !wet || !reflection || gl.isContextLost()) return;
    this.now = t;
    this.moon = night;
    this.useGrid = !!orders?.view.grid;
    this.company.prepare(t, march, this.ratio, orders, unit);
    this.route.prepare(orders, unit ? march : undefined);
    const lights = this.company.lights.length ? this.company.lights.concat(this.land.lights) : this.land.lights;
    this.season.prepare(this.land, c, t, night, !orders && !unit, lights, orders?.view.sight);
    this.sun.lamps(c, lights, t, orders?.view.sight);
    this.irradiance.use();
    this.soil.use();
    if (this.cells.use(t, orders)) this.sun.time = -Infinity;
    bind(gl, 8, this.vapour);
    bind(gl, 1, this.pages, true);
    bind(gl, 2, this.company.cards.id);
    for (let i = 4; i <= 6; i++) bind(gl, i, null);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    this.drawSun(!!unit || !!orders?.view.travel);
    const streams = this.streams.filter(batch => this.cells.covers(batch) && inFrame(c, batch));
    this.mirror = this.chooseMirror(streams);
    if (this.mirror > -500) this.opaque(reflection, true);
    this.opaque(frame, false);

    // 水面从只读的岸边颜色和深度取样，写进另一对缓冲，避免纹理读写反馈。
    let composite = frame;
    if (streams.length) {
      bind(gl, 4, frame.color);
      bind(gl, 5, frame.depth);
      bind(gl, 6, reflection.color);
      wet.copyFrom(frame);
      this.setup(this.water);
      for (const stream of streams) stream.draw();
      composite = wet;
    }

    gl.depthMask(false);
    gl.enable(gl.BLEND);
    // 保留地物的材质标识，烟雾和灯晕不改写遮挡物类别。
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    this.setup(this.dust);
    this.season.motes.draw();
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.bindVertexArray(null);
    if (this.glow) {
      this.glow.use();
      this.setup(this.bloom);
      bind(gl, 4, composite.color);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, frame.width, frame.height);
    this.setup(this.finish);
    bind(gl, 4, composite.color);
    bind(gl, 5, composite.depth);
    bind(gl, 6, this.glow?.color ?? reflection.color);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!this.route.geometry.count) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.setup(this.routeShader);
    this.routeShader.float('uOrderAlpha', this.route.opacity);
    this.route.geometry.draw();
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
