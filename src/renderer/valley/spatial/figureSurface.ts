import type { RigPart, RigVolume } from '../../sprites/voxel/types';
import { FIGURE_SCALE, FIGURE_STRIDE, Mesh, STRIDE, surface } from './mesh';
import { Geometry } from './device';
import type { Vec } from './camera';

// 保留原色在每格的左上顶点。两个三角形都用这个顶点作末点，像素之间不混色，
// 法线和深度则共享相邻格的边。被头发、武器等盖住的部分也有自己的曲面。
export interface Sculpture {
  aura?: RigVolume['aura'];
  geometry: Geometry;
  positions: Int16Array;
  triangles: Uint16Array | Uint32Array;
  bytes: number;
}

interface Skin {
  part: RigPart;
  stride: number;
  depthAtOrigin: number;
  heights: Float32Array;
  normals: Float32Array;
}

function profile(part: RigPart, image: RigVolume): Skin {
  const { left, right, top, bottom, radius, colors, depth, slopeX, slopeY } = part;
  const w = right - left + 1, h = bottom - top + 1, stride = w + 1;
  const px = part.pivot?.[0] ?? left + w / 2, py = part.pivot?.[1] ?? top + h / 2;
  const depthAtOrigin = depth - px * slopeX - py * slopeY;
  const heights = new Float32Array(stride * (h + 1));
  const normals = new Float32Array(heights.length * 2);
  // 单独的符光和斩击弧面没有实体厚度，不计算体积与边壁。
  if (!radius && !slopeX && !slopeY) {
    heights.fill(depth);
    return { part, stride, depthAtOrigin, heights, normals };
  }
  const sums = new Uint16Array(heights.length);
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let x = 0; x < w; x++) {
      if (colors[(y + top) * image.width + x + left]) sum++;
      const i = y * stride + x + 1;
      sums[i + stride] = sums[i] + sum;
    }
  }
  function mass(x: number, y: number, r: number) {
    const l = Math.max(0, x - r), t = Math.max(0, y - r) * stride;
    const b = Math.min(h, y + r) * stride, u = Math.min(w, x + r);
    return (sums[b + u] + sums[t + l] - sums[t + u] - sums[b + l]) / (4 * r * r);
  }
  const r = Math.max(1, Math.round(radius)), s = Math.max(1, Math.round(radius * 0.55));
  for (let y = 0; y <= h; y++) {
    for (let x = 0; x <= w; x++) {
      const dx = x - w * 0.5, dy = y - h * 0.5;
      // 大块使用缓弧，边缘另收一圈圆角。细线沿笔画自然减薄，避免刀尖鼓成圆球。
      const d = 4 * (dx * dx / (w * w) + dy * dy / (h * h));
      let relief: number;
      if (part.profile === 'sphere') {
        relief = Math.sqrt(Math.max(0, 1 - d)) - 0.36;
      } else if (part.profile === 'bore') {
        // 炮口的炮膛内陷，外圈铜箍略向前探。
        relief = Math.min(0.2, d * 2.4 - 0.85) - Math.max(0, d - 0.72) * 0.65;
      } else {
        const dome = Math.sqrt(Math.max(0, 1 - d * 0.8));
        relief = 0.39 * dome + 0.42 * mass(x, y, r) + 0.19 * mass(x, y, s) - 0.59;
      }
      heights[y * stride + x] = depthAtOrigin + (x + left) * slopeX + (y + top) * slopeY + radius * relief;
    }
  }
  // 先求每个部件本身的光滑法线，再处理接缝。衣领压住头发时不改变发丝的受光方向。
  for (let y = 0; y <= h; y++) {
    for (let x = 0; x <= w; x++) {
      const k = y * stride + x, dx = Math.min(2, w - x), l = Math.min(2, x);
      const dy = Math.min(2, h - y), t = Math.min(2, y);
      normals[k * 2] = (heights[k - l] - heights[k + dx]) / (dx + l);
      normals[k * 2 + 1] = (heights[k + dy * stride] - heights[k - t * stride]) / (dy + t);
    }
  }
  return { part, stride, depthAtOrigin, heights, normals };
}

// 原画中最后落笔的面拥有交叠处的优先权。只收回被覆盖的点，保留可从侧面看见的底色。
function seat(skins: (Skin | undefined)[], image: RigVolume) {
  const { width, owner } = image;
  const ceiling = new Float32Array(owner.length).fill(-Infinity);
  for (let i = 0; i < owner.length; i++) {
    if (!owner[i]) continue;
    const { part, stride, heights } = skins[owner[i] - 1]!;
    const at = (Math.floor(i / width) - part.top) * stride + (i % width - part.left);
    ceiling[i] = (heights[at] + heights[at + 1] + heights[at + stride] + heights[at + stride + 1]) * 0.25;
  }
  for (let id = 0; id < skins.length; id++) {
    const skin = skins[id];
    if (!skin) continue;
    const { part, stride, heights } = skin;
    for (let y = part.top; y <= part.bottom; y++) {
      for (let x = part.left; x <= part.right; x++) {
        const i = y * width + x;
        if (!part.colors[i] || owner[i] === id + 1) continue;
        const k = (y - part.top) * stride + x - part.left;
        // 远手和长柄有时最后落笔。仅在接触面压合，避免把整段躯干拉向背后的武器。
        const plane = skin.depthAtOrigin + (x + 0.5) * part.slopeX + (y + 0.5) * part.slopeY;
        const limit = Math.max(ceiling[i] - 0.48, plane - part.radius * 0.66 - 1.6);
        heights[k] = Math.min(heights[k], limit);
        heights[k + 1] = Math.min(heights[k + 1], limit);
        heights[k + stride] = Math.min(heights[k + stride], limit);
        heights[k + stride + 1] = Math.min(heights[k + stride + 1], limit);
      }
    }
  }
  return ceiling;
}

function skinMesh(mesh: Mesh, skin: Skin, image: RigVolume, front: Float32Array, ox: number, oy: number) {
  const { part, stride, heights, normals } = skin;
  const { left, right, top, bottom, colors, thickness, gloss } = part;
  const { width, height } = image;
  const used = new Uint32Array(heights.length);
  const has = (x: number, y: number) =>
    x >= left && x <= right && y >= top && y <= bottom && !!colors[y * width + x];
  const normal: Vec = [0, 0, 1];
  function corner(x: number, y: number, k: number) {
    if (used[k]) return used[k] - 1;
    const index = y * width + x, z = heights[k], ink = has(x, y) ? colors[index] : 0;
    const nx = normals[k * 2], ny = normals[k * 2 + 1], len = 1 / Math.hypot(nx, ny, 1);
    normal[0] = nx * len; normal[1] = ny * len; normal[2] = len;
    // 在前发下、衣袖边和甲片接缝形成轻微接触阴影。只取同一姿势中更靠前的邻面。
    let shade = 0;
    if (ink) {
      if (x >= 2) shade += Math.min(1, Math.max(0, (front[index - 2] - z - 1.4) * 0.22));
      if (x + 2 < width) shade += Math.min(1, Math.max(0, (front[index + 2] - z - 1.4) * 0.22));
      if (y >= 2) shade += Math.min(1, Math.max(0, (front[index - width * 2] - z - 1.4) * 0.22)) * 1.45;
      if (y + 2 < height) shade += Math.min(1, Math.max(0, (front[index + width * 2] - z - 1.4) * 0.22)) * 0.56;
    }
    const v = mesh.vertex(x - ox, oy - y, z, normal, 1 - shade * 0.064, ink >>> 24 === 2 ? -1 : gloss, ink, surface.figure);
    used[k] = v + 1;
    return v;
  }

  // 外沿向背面挤出。边壁沿用相邻衣料的色相，不另画黑边。
  function wall(x: number, y: number, dx: number, dy: number, i: number, j: number, ink: number) {
    const a = heights[i], b = heights[j];
    const x0 = x - ox, y0 = oy - y, x1 = x0 + dx, y1 = y0 - dy;
    const color = ink & 0xffffff;
    normal[0] = dy * 0.93; normal[1] = dx * 0.93; normal[2] = 0.367;
    const v = mesh.vertex(x0, y0, a, normal, 0.92, gloss, color, surface.figure);
    mesh.vertex(x1, y1, b, normal, 0.92, gloss, color, surface.figure);
    mesh.vertex(x1, y1, b - thickness, normal, 0.78, gloss, color, surface.figure);
    mesh.vertex(x0, y0, a - thickness, normal, 0.78, gloss, color, surface.figure);
    mesh.tri(v, v + 1, v + 2);
    mesh.tri(v, v + 2, v + 3);
  }
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const ink = colors[y * width + x];
      if (!ink) continue;
      const a = (y - top) * stride + x - left, b = a + 1, c = b + stride, d = a + stride;
      const tl = corner(x, y, a), tr = corner(x + 1, y, b);
      const bl = corner(x, y + 1, d), br = corner(x + 1, y + 1, c);
      mesh.tri(bl, br, tl);
      mesh.tri(br, tr, tl);
      if (!part.radius || ink >>> 24 === 2) continue;
      if (!has(x, y - 1)) wall(x, y, 1, 0, a, b, ink);
      if (!has(x + 1, y)) wall(x + 1, y, 0, 1, b, c, ink);
      if (!has(x, y + 1)) wall(x + 1, y + 1, -1, 0, c, d, ink);
      if (!has(x - 1, y)) wall(x, y + 1, 0, -1, d, a, ink);
    }
  }
}

export function sculpt(gl: WebGL2RenderingContext, image: RigVolume, ox: number, oy: number, mesh: Mesh): Sculpture {
  mesh.clear();
  const skins = image.parts.map(p => p.right < p.left ? undefined : profile(p, image));
  const front = seat(skins, image);
  for (const skin of skins) if (skin) skinMesh(mesh, skin, image, front, ox, oy);
  // 小范围局部坐标无需地图顶点的单精度范围。保留原色，法线和光照参数用有符号字节。
  const vertices = new Uint8Array(mesh.count * FIGURE_STRIDE);
  const coords = new Int16Array(vertices.buffer), bytes8 = new Int8Array(vertices.buffer);
  const positions = new Int16Array(mesh.count * 3);
  for (let i = 0; i < mesh.count; i++) {
    const k = i * STRIDE, u = i * FIGURE_STRIDE;
    for (let j = 0; j < 3; j++) {
      const p = Math.round(mesh.data[k + j] * FIGURE_SCALE);
      positions[i * 3 + j] = coords[u / 2 + j] = p;
      vertices[u + 12 + j] = Math.round(mesh.data[k + j + 8] * 255);
    }
    for (let j = 0; j < 5; j++) bytes8[u + 6 + j] = Math.round(mesh.data[k + j + 3] * 127);
    vertices[u + 11] = surface.figure;
  }
  const indices = mesh.faces.subarray(0, mesh.size);
  const triangles = mesh.count < 65535 ? new Uint16Array(indices) : indices.slice();
  const geometry = new Geometry(gl, 'figure');
  geometry.setFigure(vertices, triangles);
  const bytes = positions.byteLength + vertices.byteLength + triangles.byteLength * 2;
  return { geometry, positions, triangles, bytes, aura: image.aura };
}
