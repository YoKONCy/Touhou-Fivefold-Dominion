import { type Bounds, FIGURE_STRIDE, PAGE, STRIDE, type Mesh } from './mesh';
import type { Vec } from './camera';

type GL = WebGL2RenderingContext;

function requireHandle<T>(resource: T | null): T {
  if (!resource) throw new Error('图形设备资源分配失败');
  return resource;
}

export class Program {
  readonly id: WebGLProgram;
  private readonly uniforms = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: GL, name: string, vertex: string, fragment: string) {
    const id = this.id = requireHandle(gl.createProgram());
    try {
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = requireHandle(gl.createShader(type));
        try {
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            throw new Error(name + '着色器编译失败，' + gl.getShaderInfoLog(shader));
          }
          gl.attachShader(id, shader);
        } finally {
          gl.deleteShader(shader);
        }
      }
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(name + '程序链接失败，' + gl.getProgramInfoLog(id));
    } catch (error) {
      gl.deleteProgram(id);
      throw error;
    }
  }

  use() { this.gl.useProgram(this.id); }
  location(name: string) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.id, name));
    return this.uniforms.get(name)!;
  }
  int(name: string, i: number) { this.gl.uniform1i(this.location(name), i); }
  float(name: string, value: number) { this.gl.uniform1f(this.location(name), value); }
  pair(name: string, x: number, y: number) { this.gl.uniform2f(this.location(name), x, y); }
  vector(name: string, p: Vec) { this.gl.uniform3f(this.location(name), ...p); }
  quad(name: string, x: number, y: number, z: number, w: number) { this.gl.uniform4f(this.location(name), x, y, z, w); }
  list(name: string, values: Float32Array) { this.gl.uniform4fv(this.location(name + '[0]'), values); }
  dispose() { this.gl.deleteProgram(this.id); }
}

// 常驻顶点的法线和底色用归一化字节存储。位置、图集层号与风力保留浮点精度。
// 临时物件直接用原始数组逐帧上传，避免在每一帧额外打包。
const packedStride = 32;
function pack(mesh: Mesh) {
  const buffer = new ArrayBuffer(mesh.count * packedStride);
  const f = new Float32Array(buffer), n = new Int8Array(buffer), c = new Uint8Array(buffer);
  const src = mesh.data;
  for (let i = 0, start = 0; i < mesh.count; i++, start += STRIDE) {
    const p = i * packedStride, k = p / 4;
    f[k] = src[start];
    f[k + 1] = src[start + 1];
    f[k + 2] = src[start + 2];
    for (let j = 0; j < 3; j++) {
      n[p + 12 + j] = Math.round(src[start + 3 + j] * 127);
      c[p + 24 + j] = Math.round(src[start + 8 + j] * 255);
    }
    f[k + 4] = src[start + 6];
    f[k + 5] = src[start + 7];
    f[k + 7] = src[start + 11];
  }
  return buffer;
}

export class Geometry {
  private readonly vao: WebGLVertexArrayObject;
  private readonly points: WebGLBuffer;
  private readonly indices: WebGLBuffer;
  count = 0;
  private coarse = 0;
  private small = false;
  center: Vec = [0, 0, 0];
  extent: Vec = [0, 0, 0];

  constructor(private readonly gl: GL, private readonly kind: 'static' | 'stream' | 'particles' | 'figure' = 'static') {
    this.vao = requireHandle(gl.createVertexArray());
    this.points = requireHandle(gl.createBuffer());
    this.indices = requireHandle(gl.createBuffer());
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices);
    const stride = kind === 'static' ? packedStride : kind === 'figure' ? FIGURE_STRIDE : kind === 'particles' ? 36 : STRIDE * 4;
    const attr = (i: number, size: number, offset: number, type: number = gl.FLOAT, normalized = type !== gl.FLOAT) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, type, normalized, stride, offset);
    };
    if (kind === 'static') {
      attr(0, 3, 0);
      attr(1, 3, 12, gl.BYTE);
      attr(2, 2, 16);
      attr(3, 3, 24, gl.UNSIGNED_BYTE);
      attr(4, 1, 28);
    } else if (kind === 'figure') {
      attr(0, 3, 0, gl.SHORT, false);
      attr(1, 3, 6, gl.BYTE);
      attr(2, 2, 9, gl.BYTE);
      attr(3, 3, 12, gl.UNSIGNED_BYTE);
      attr(4, 1, 11, gl.UNSIGNED_BYTE, false);
    } else {
      const layout = kind === 'particles' ? [3, 1, 4, 1] : [3, 3, 2, 3, 1];
      let offset = 0;
      for (let i = 0; i < layout.length; i++) {
        attr(i, layout[i], offset);
        offset += layout[i] * 4;
      }
    }
    gl.bindVertexArray(null);
  }

  private bounds({ low, high }: Bounds) {
    for (let i = 0; i < 3; i++) {
      this.center[i] = (high[i] + low[i]) * 0.5;
      this.extent[i] = (high[i] - low[i]) * 0.5 + 3;
    }
  }

  set(mesh: Mesh) {
    const dynamic = this.kind === 'stream';
    const gl = this.gl, usage = dynamic ? gl.STREAM_DRAW : gl.STATIC_DRAW;
    this.count = mesh.size;
    if (!this.count) return;
    this.bounds(mesh);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
    gl.bufferData(gl.ARRAY_BUFFER, dynamic ? mesh.data.subarray(0, mesh.count * STRIDE) : pack(mesh), usage);
    this.coarse = mesh.coarse;
    this.small = !dynamic && mesh.count < 65535;
    const indices = mesh.faces.subarray(0, mesh.size);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.small ? new Uint16Array(indices) : indices, usage);
    gl.bindVertexArray(null);
  }

  setFigure(vertices: Uint8Array, triangles: Uint16Array | Uint32Array) {
    const gl = this.gl;
    this.count = triangles.length;
    this.small = triangles instanceof Uint16Array;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  setParticles(points: Float32Array, count: number) {
    this.count = count;
    if (!count) return;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
    gl.bufferData(gl.ARRAY_BUFFER, points.subarray(0, count * 9), gl.STREAM_DRAW);
  }

  draw(distant = false) {
    if (!this.count) return;
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    if (this.kind === 'particles') gl.drawArrays(gl.POINTS, 0, this.count);
    else {
      const start = distant ? this.coarse : 0;
      const count = start ? this.count - start : this.coarse || this.count;
      gl.drawElements(gl.TRIANGLES, count, this.small ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, start * (this.small ? 2 : 4));
    }
  }

  dispose() {
    this.gl.deleteVertexArray(this.vao);
    this.gl.deleteBuffer(this.points);
    this.gl.deleteBuffer(this.indices);
  }
}

export function bind(gl: GL, unit: number, image: WebGLTexture | null, array = false) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(array ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, image);
}

export function texture(gl: GL, linear: boolean) {
  const t = requireHandle(gl.createTexture());
  bind(gl, 0, t);
  const kind = gl.TEXTURE_2D;
  gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(kind, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(kind, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

export function uploadPages(gl: GL, pages: Uint8Array[]) {
  const t = requireHandle(gl.createTexture()), target = gl.TEXTURE_2D_ARRAY;
  if (pages.length > gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS)) throw new Error('地物纹理层数超出设备能力');
  bind(gl, 1, t, true);
  gl.texStorage3D(target, 4, gl.RGBA8, PAGE, PAGE, pages.length);
  for (let i = 0; i < pages.length; i++) {
    gl.texSubImage3D(target, 0, 0, 0, i, PAGE, PAGE, 1, gl.RGBA, gl.UNSIGNED_BYTE, pages[i]);
  }
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(target, gl.TEXTURE_MAX_LEVEL, 3);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(target);
  return t;
}

export class Target {
  readonly id: WebGLFramebuffer;
  readonly color: WebGLTexture | null;
  readonly depth: WebGLTexture;

  constructor(private readonly gl: GL, readonly width: number, readonly height: number, sun = false) {
    this.id = requireHandle(gl.createFramebuffer());
    this.use();
    this.depth = texture(gl, sun);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, width, height);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    if (sun) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      this.color = null;
    } else {
      this.color = texture(gl, true);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.color, 0);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      this.dispose();
      throw new Error('设备无法建立完整的颜色或深度缓冲');
    }
    bind(gl, 0, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  use() {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.id);
    this.gl.viewport(0, 0, this.width, this.height);
  }
  copyFrom(other: Target) {
    const gl = this.gl;
    this.use();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, other.id);
    gl.blitFramebuffer(0, 0, other.width, other.height, 0, 0, this.width, this.height,
      gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.id);
  }
  dispose() {
    this.gl.deleteFramebuffer(this.id);
    this.gl.deleteTexture(this.color);
    this.gl.deleteTexture(this.depth);
  }
}
