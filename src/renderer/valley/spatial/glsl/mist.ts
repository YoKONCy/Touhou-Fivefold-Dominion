import { hexes } from './shared';

// 轴坐标平行四边形分成两个等边三角形。只读相邻的三个格心，视野交叠时不叠加雾的浓度。
export const mist = hexes + `
vec2 history(ivec2 id) {
  vec4 cell = intel(id);
  vec2 before = step(vec2(0.25, 0.75), vec2(cell.a));
  return mix(before, cell.gb, smoothstep(0.0, 1.0, uReveal));
}

vec2 survey(vec3 p) {
  vec2 xy = boardPoint(p);
  vec2 qr = vec2(xy.x / 1.732050808 - xy.y / 3.0, xy.y / 1.5) - uCellsOrigin;
  ivec2 cell = ivec2(floor(qr));
  vec2 w = fract(qr);
  bool upper = w.x + w.y > 1.0;
  if (upper) {
    w = 1.0 - w;
    cell += 1;
  }
  int s = upper ? -1 : 1;
  return (1.0 - w.x - w.y) * history(cell) + w.x * history(cell + ivec2(s, 0)) + w.y * history(cell + ivec2(0, s));
}

// 沿视线穿过不同高度的雾层。底色不读取任何未探索地形的颜色或深度，山脊、屋顶不会在雾中勾出轮廓。
vec3 cloudBank(vec3 ray) {
  vec2 span = ray.xz / max(0.18, -ray.y);
  vec2 base = uEye.xz + span * uEye.y;
  float lod = clamp(log2(0.52 * uFocus / (uScreen.y * uLens.y)), 0.0, 2.5);
  vec2 drift = WIND * uTime;
  vec4 billow = textureLod(uVapour, (base - span * 33.0 - drift * 0.43) / 1180.0, lod);
  vec2 warp = vec2(billow.a - 0.5, billow.r - 0.5);
  vec2 low = (base - span * 47.0 - drift * 0.61) / 660.0;
  vec4 body = textureLod(uVapour, low + warp * 0.22, lod);
  vec2 high = (base - span * 82.0 - drift * 0.87) / 424.0;
  vec4 veil = textureLod(uVapour, high * vec2(0.86, 1.0) + warp.yx * 0.37, lod);
  float height = body.r * 0.68 + billow.r * 0.32;
  float crest = smoothstep(0.36, 0.69, veil.r + (height - 0.5) * 0.44);
  vec2 slope = mix(body.gb - 0.5, veil.gb - 0.5, crest * 0.67);
  float incidence = dot(slope, -uSun.xz);
  float luma = smoothstep(0.19, 0.89, height + (veil.r - 0.5) * 0.38 + incidence * 0.20);
  vec3 shade = mix(vec3(0.153, 0.171, 0.281), vec3(0.058, 0.064, 0.132), uNight);
  vec3 pearl = mix(vec3(0.576, 0.609, 0.690), vec3(0.208, 0.277, 0.425), uNight);
  vec3 rim = mix(vec3(1.0, 0.831, 0.64), vec3(0.405, 0.669, 0.885), uNight);
  vec3 bank = mix(shade, pearl, luma);
  if (uQuality > 0.5) {
    // 在日照方向再取一次云层高度，较高的云头会在下层雾海中投下冷色阴影。
    vec4 lightward = textureLod(uVapour, high * vec2(0.86, 1.0) + warp.yx * 0.37 + uSun.xz * 0.068, lod);
    float cover = smoothstep(0.14, 0.43, lightward.r - veil.r);
    bank = mix(bank, shade, cover * 0.24);
    float fringe = smoothstep(0.035, 0.36, veil.r - lightward.r) * (0.2 + 0.8 * crest);
    bank = mix(bank, rim, fringe * 0.22);
  }
  return bank + rim * max(0.0, incidence) * (0.11 + 0.09 * crest);
}

vec3 veilOfWar(vec3 c, vec3 ray, vec3 p, bool sky) {
  if (sky) return cloudBank(ray);
  vec2 knowledge = survey(p);
  if (knowledge.y > 0.999) return c;
  vec4 trail = textureLod(uVapour, (p.xz - WIND * uTime * 0.81) / 183.0, 0.0);
  float ripples = (trail.r - 0.5) * 0.28 + (trail.a - 0.5) * 0.10;
  float seen = smoothstep(0.57, 0.94, knowledge.x + ripples);
  float now = smoothstep(0.14, 0.86, knowledge.y + ripples);
  // 曾经到过的地块保留明暗与地貌，色彩沉入青灰。旧雾和遮蔽整片地形的云海相互独立。
  float value = dot(c, vec3(0.28, 0.59, 0.13));
  vec3 silver = mix(vec3(0.65, 0.81, 1.0), vec3(0.48, 0.65, 0.89), uNight);
  vec3 memory = mix(value * silver, c, 0.21) * 0.60 + silver * (0.049 + 0.057 * trail.r);
  c = mix(memory, c, now);
  if (seen > 0.999) return c;
  vec3 bank = cloudBank(ray);
  vec3 lining = mix(vec3(0.91, 0.76, 0.61), vec3(0.54, 0.73, 0.95), uNight);
  float fringe = seen * (1.0 - seen) * (0.18 + max(0.0, trail.g - 0.5) * 0.63);
  return mix(bank, c, seen) + lining * fringe;
}
`;
