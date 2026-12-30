import { LEFT, LENGTH, SPAN, TOP } from '../terrain';
import { mist } from './mist';
import { film, ground, header, noise, sceneColor, shadows } from './shared';

export const fullscreenVertex = header + `
out vec2 vST;
void main() {
  vST = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(vST * 2.0 - 1.0, 0.0, 1.0);
}
`;

// 先在低分辨率缓冲提取高光，保留发光材质本身的冷暖色，不给整幅画面蒙白。
export const bloomFragment = header + `
in vec2 vST;
uniform sampler2D uColor;
out vec4 frag;
vec3 bright(vec2 uv) {
  vec4 sampleColor = texture(uColor, uv);
  float value = dot(sampleColor.rgb, vec3(0.38, 0.51, 0.11));
  float lamp = smoothstep(0.75, 0.98, sampleColor.r) * smoothstep(0.48, 0.84, sampleColor.g);
  float weight = max(smoothstep(0.70, 0.95, value), lamp * 0.73);
  return sampleColor.rgb * weight * sampleColor.a;
}
void main() {
  vec2 d = 1.36 / uScreen;
  vec3 a = bright(vST + d) + bright(vST - d);
  vec3 b = bright(vST + vec2(d.x, -d.y)) + bright(vST + vec2(-d.x, d.y));
  frag = vec4((a + b + bright(vST) * 2.0) / 6.0, 1.0);
}
`;

// 散焦以镜头和深度共同决定，焦面不混入后景颜色。远眺时关闭散焦和体积采样。
export const finishFragment = header + shadows + noise + ground + film + sceneColor + `
uniform float uQuality, uPixels;
` + mist + `
in vec2 vST;
uniform sampler2D uDepth, uBloom;
uniform highp sampler2DShadow uSunMap;
out vec4 frag;
const vec2 disk[8] = vec2[8](
  vec2(0.92,0.38), vec2(0.38,-0.92), vec2(-0.92,-0.38), vec2(-0.38,0.92),
  vec2(0.52,-0.18), vec2(-0.18,-0.52), vec2(-0.52,0.18), vec2(0.18,0.52)
);

float focusBlur(float d) {
  float offset = d / uFocus - 1.0;
  float blur = offset < 0.0 ? smoothstep(0.13, 0.51, -offset) : smoothstep(0.21, 0.91, offset);
  return uNearView * uPixels * blur * (offset < 0.0 ? 4.1 : 3.2);
}

vec3 aperture(vec3 color, float depth) {
  float blur = focusBlur(depth);
  if (blur < 0.58) return color;
  float total = 1.0;
  for (int i = 0; i < 8; i++) {
    vec2 uv = vST + disk[i] * blur / uScreen;
    float d = distanceFor(texture(uDepth, uv).r);
    float weight = 1.0 - smoothstep(0.04, 0.28, abs(d - depth) / uFocus);
    color += texture(uColor, uv).rgb * weight;
    total += weight;
  }
  return color / total;
}

float contact(float depth) {
  float worldPixel = (2.0 * depth) / (uScreen.y * uLens.y);
  float stepSize = clamp(2.15 / worldPixel, 1.1, 6.8);
  float shade = 0.0;
  // 近圈收紧瓦当、墙角与树干的接缝，远圈补足檐下的软阴影。连续斜面两侧的高差相互抵消。
  for (int i = 0; i < 4; i++) {
    if (i > 1 && (uQuality < 0.5 || uNearView < 0.07)) break;
    float radius = stepSize * (i < 2 ? 1.0 : 2.55);
    vec2 d = disk[i < 2 ? i : i + 2] * radius / uScreen;
    float l = depth - distanceFor(texture(uDepth, vST - d).r);
    float r = depth - distanceFor(texture(uDepth, vST + d).r);
    float span = radius * worldPixel;
    float w = 1.0 - smoothstep(3.1, 10.0, max(abs(l),abs(r)) / span);
    shade += smoothstep(0.14, 1.63, (l + r) / span) * w * (i < 2 ? 0.096 : 0.054);
  }
  return 1.0 - min(0.255, shade);
}

// 从地物沿视线走到镜头前，分别求出空气中每段的日照、云层透光与密度。
// 光线沿树冠和山墙边缘透出。横穿谷底的光比高屋脊上方更浓。
vec2 shafts(vec3 point, vec3 ray, float depth) {
  float extent = min(depth * 0.49, 198.0);
  float jitter = hash(floor(gl_FragCoord.xy));
  float nearCloud = clouds(point), farCloud = clouds(point - ray * extent);
  float direct = 0.0, density = 0.0;
  for (int i = 0; i < 9; ++i) {
    float f = (float(i) + jitter) / 9.0;
    vec3 p = point - ray * extent * f;
    vec3 sun = sunClip(p);
    float edge = max(max(abs(sun.x), abs(sun.y)), abs(sun.z));
    if (edge >= 1.0) continue;
    float lit = texture(uSunMap, (sun + 1.0) * 0.5);
    float vapour = 1.0 - smoothstep(12.0, 144.0, environment(p).a);
    float weight = (1.0 - smoothstep(0.82, 1.0, edge)) * (0.12 + 0.88 * vapour);
    direct += lit * weight * (1.0 - 0.77 * mix(nearCloud, farCloud, f));
    density += weight;
  }
  return vec2(direct, density) / 9.0;
}

void main() {
  // 军团已按战役视野筛过。露出的衣饰不叠加散焦和雾层，挡在人物前的树冠仍走完整主景流程。
  vec4 image = surfaceColor();
  if (showsArmy(image)) {
    frag = vec4(filmColor(image.rgb) * lensEdge(vST), 1.0);
    return;
  }
  float raw = texture(uDepth, vST).r;
  float depth = distanceFor(raw);
  vec3 ray = rayAt(vST);
  vec3 p = uEye + depth * ray;
  vec3 c = image.rgb;
  float rim = min(min(p.x - (${LEFT.toFixed(1)}), ${(LEFT + SPAN).toFixed(1)} - p.x),
                  min(p.z / SOUTH - (${TOP.toFixed(1)}), ${(TOP + LENGTH).toFixed(1)} - p.z));
  if (raw < 0.999999) {
    if (uQuality > 0.0 && uNearView > 0.07) {
      c = aperture(c, depth);
      vec2 air = shafts(p, ray, depth);
      float angle = max(0.0, dot(normalize(ray), uSun));
      vec3 beam = mix(vec3(1.0, 0.76, 0.43), vec3(0.21, 0.47, 0.81), uNight);
      // 保留亮部层次和人物轮廓，空气散射只补足剩余亮度。
      vec3 headroom = 1.0 - 0.89 * smoothstep(vec3(0.57), vec3(0.96), c);
      float fog = 0.22 + 0.78 * uNearView;
      c *= 1.0 - fog * air.y * 0.044;
      c += beam * air.x * fog * (0.231 + 0.13 * angle * angle) * (1.0 - 0.52 * uNight) * headroom;
    }
    c *= contact(depth);
    if (uQuality > 0.0) {
      vec3 halo = texture(uBloom, vST).rgb * 2.0;
      for (int i = 0; i < 8; i++) {
        halo += texture(uBloom, vST + disk[i] * (7.0 * uPixels) / uScreen).rgb;
      }
      float spill = (0.012 + 0.027 * uNight) * (1.0 - 0.72 * smoothstep(0.56, 0.96, max(c.r, c.g)));
      c += halo * spill * (1.0 - 0.79 * c);
    }
    // 轻微胶片肩部压缩，保留瓦面、叶尖和白衣的暖亮细节。
    c = filmColor(c);
  }
  if (uFog > 0.5) {
    c = veilOfWar(c, ray, p, raw >= 0.999999);
  } else if (raw >= 0.999999 || rim < 105.0) {
    // 在连续的视线方向上采样远山和云气。向南跨过半圈时，云带没有经度接缝。
    vec3 sight = normalize(ray);
    vec2 sky = sight.xz * 8.0 + uEye.xz * 0.00027;
    vec2 wind = WIND * (uTime * 0.0011);
    float haze = 0.56 * noise2(sky - wind) + 0.31 * noise2(sky * 3.7 - wind * 2.0);
    float slope = 0.13 * noise2(sky * 2.6) + 0.055 * noise2(sky * 7.1);
    float peaks = smoothstep(0.25, 0.31, -sight.y + slope);
    float altitude = smoothstep(-0.86, -0.10, sight.y);
    vec3 mist = mix(vec3(0.27,0.29,0.39), vec3(0.75,0.70,0.68), altitude * 0.52 + haze * 0.53);
    mist *= 1.0 - 0.13 * peaks;
    mist = mix(mist, mist * vec3(0.31,0.39,0.63), uNight);
    vec3 edge = mix(vec3(0.102,0.093,0.158), mist, 0.22 + uNearView * 0.75);
    c = mix(edge, c, raw >= 0.999999 ? 0.0 : smoothstep(-2.0, 85.0, rim + 26.0 * (haze - 0.5)));
  }
  frag = vec4(c * lensEdge(vST), 1.0);
}
`;
