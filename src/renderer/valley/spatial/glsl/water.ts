import { grid, header, light } from './shared';

// 每条河段使用河床的颜色和深度折射。近景由临水的镜像相机提供倒影，远处水域沿反射射线查找岸边轮廓。
export const waterFragment = header + light + grid + `
in vec3 vPoint, vNormal;
in vec2 vUV;
in float vDepth;
uniform sampler2D uShore, uBottom, uReflection;
out vec4 frag;

vec3 reflection(vec2 uv, vec2 drift, vec3 V, vec3 sky) {
  if (abs(uMirror - vUV.y) < 1.0) {
    vec4 reflected = texture(uReflection, uv + drift);
    vec3 base = mix(sky, reflected.rgb, min(1.0, reflected.a / 0.34));
    if (uNight < 0.03 || uNearView < 0.06) return base;
    // 沿世界竖线的投影拉开灯影，水波把倒影切碎。岸墙和桥栏对镜像的遮挡也保留下来。
    vec4 tip = project(vPoint + vec3(0.0, 18.0, 0.0));
    vec2 rise = tip.xy / tip.w * 0.5 + 0.5 - uv;
    vec3 streak = vec3(0.0);
    for (int i = -3; i <= 3; i++) {
      float t = float(i) / 3.0;
      vec4 piece = texture(uReflection, uv + rise * t + drift * (0.56 + 0.44 * abs(t)));
      float fire = max(0.0, piece.a - 0.345);
      streak += piece.rgb * fire * (1.0 - 0.67 * abs(t));
    }
    return base + streak * (0.39 + 0.29 * uNearView) * uNight;
  }
  if (uNearView < 0.06) return sky;
  vec3 r = reflect(-V, vec3(0.0, 1.0, 0.0));
  for (int i = 1; i <= 6; ++i) {
    float len = float(i * i) * 2.85;
    vec4 p = project(vPoint + r * len);
    vec2 coast = p.xy / p.w * 0.5 + 0.5;
    if (max(abs(coast.x - 0.5), abs(coast.y - 0.5)) > 0.49) break;
    float distance = distanceFor(texture(uBottom, coast).r);
    if (distance < p.w && distance > p.w - 22.0) return texture(uShore, coast + drift).rgb;
  }
  return sky;
}

void main() {
  if (vUV.x > 1.0 || unexplored(vPoint)) discard;
  vec2 uv = gl_FragCoord.xy / uScreen;
  float thickness = max(0.0, distanceFor(texture(uBottom, uv).r) - vDepth);
  float depth = smoothstep(0.5, 11.0, thickness);
  float v = vPoint.z / SOUTH;
  bool lake = vPoint.x > 1030.0 && v < 250.0;
  bool fen = vPoint.x > 975.0 && v > 807.0;
  float rate = lake ? 0.8 : fen ? 0.54 : 4.6;
  vec2 p = floor(vPoint.xz * 1.7) / 1.7;
  float a = noise2(p * vec2(0.077, 0.37) + vec2(uTime * 0.38, -uTime * 0.36 * rate));
  float b = noise2(p * vec2(0.043, 0.14) + vec2(-uTime * 0.42, -uTime * 0.21 * rate));
  float sparkle = noise2(p * vec2(0.17, 0.86) + vec2(a, -uTime * rate * 0.57));
  // 波纹在河床坐标中传播。把同一组水面坡度投到镜头横轴与纵轴，倒影和折射不随转镜改流向。
  vec2 slope = vec2(b - 0.5, a - 0.5);
  vec2 drift = vec2(dot(slope, uRight.xz), dot(slope, uUp.xz)) * vec2(0.013, 0.032) * (0.22 + depth);
  vec2 st = uv + drift * 0.52;
  // 折射采样不能越过当前水面读到前景人物或栏杆。
  if (distanceFor(texture(uBottom, st).r) < vDepth) st = uv;
  vec3 behind = texture(uShore, st).rgb;
  vec3 V = normalize(uEye - vPoint);
  vec3 N = normalize(vNormal + vec3(slope.x * 0.33, 0.0, slope.y * 0.31));
  float vis = shade(vPoint, dot(N, uSun)) * (1.0 - clouds(vPoint) * 0.24);
  vec3 sky = mix(vec3(0.67, 0.79, 0.87), vec3(0.27, 0.39, 0.65), uNight);
  vec3 reflected = reflection(uv, drift, V, sky);
  float facing = max(dot(V, N), 0.0);
  float fresnel = 0.15 + 0.66 * pow(1.0 - facing, 2.4);
  vec3 shallow = fen ? vec3(0.32, 0.58, 0.44) : vec3(0.24, 0.69, 0.69);
  vec3 deep = fen ? vec3(0.07, 0.24, 0.31) : lake ? vec3(0.07, 0.37, 0.49) : vec3(0.06, 0.32, 0.48);
  vec3 color = mix(shallow, deep, smoothstep(1.0, 39.0, -vUV.x));
  color *= (0.61 + 0.47 * vis + (a - 0.5) * 0.15) * mix(vec3(1.0), vec3(0.32, 0.48, 0.69), uNight);
  color = mix(behind, color, depth * 0.65);
  color = mix(color, reflected, fresnel * (0.4 + depth * 0.6));
  float sunpath = pow(max(0.0, dot(normalize(V + uSun), N)), 13.0);
  float glint = smoothstep(0.735, 0.945, sparkle * 0.35 + a * 0.53 + b * 0.16);
  vec3 gleam = mix(vec3(1.0, 0.90, 0.61), vec3(0.51, 0.72, 1.0), uNight);
  color += gleam * vis * (0.68 * glint + sunpath * (0.09 + 0.56 * step(0.68, a))) * (1.0 - uNight * 0.36);
  vec4 field = environment(vPoint);
  color *= 1.0 - 0.26 * field.r;
  color += vec3(0.095, 0.036, 0.006) * field.g * (0.46 + 0.54 * b) * (1.0 - uNight);
  color += lamplight(vPoint, N) * (0.16 + b * 0.63);
  float rim = smoothstep(-4.0, 0.0, vUV.x + 1.7 * a - 1.0);
  float foam = rim * smoothstep(0.4, 0.74, a + sparkle * 0.27);
  if (!lake && !fen) {
    float fall = 1.0 - smoothstep(0.34, 0.95, vNormal.y);
    float toe = 1.0 - smoothstep(1.0, 15.0, min(abs(v - 302.0), abs(v - 775.0)));
    float sheet = noise2(vec2(floor(p.x * 1.3) * 0.34, (vPoint.y + uTime * 70.0) * 0.054));
    float thread = noise2(vec2(p.x * 0.73, vPoint.y * 0.016 + uTime * 1.74));
    vec3 spill = mix(vec3(0.13, 0.49, 0.71), vec3(0.94, 0.99, 1.0), smoothstep(0.22, 0.86, sheet * 0.57 + thread * 0.43));
    color = mix(color, spill * (0.74 + vis * 0.29) * (1.0 - 0.48 * uNight), fall);
    foam += toe * (0.53 + smoothstep(0.31, 0.65, b + sparkle * 0.29)) + 0.29 * fall * step(0.64, thread);
  }
  color = mix(color, vec3(0.80, 0.98, 0.98) * (1.0 - uNight * 0.48), min(foam * 0.76, 0.94));
  color = atmosphere(color, vDepth, vPoint);
  frag = vec4(gridOn(color, vPoint, vec3(0.49, 0.93, 0.94)), 1.0);
}
`;
