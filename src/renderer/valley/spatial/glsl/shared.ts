import { projection } from '../../../../strategy/valley';
import { surface } from '../mesh';
import { flow } from '../../vapour';
import { COLS, LEFT, ROWS, SOUTH_UNIT, STEP, TOP } from '../terrain';

export const header = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
precision highp sampler2DShadow;

${Object.entries(surface).map(([key, value]) => 'const int ' + key.toUpperCase() + ' = ' + value + ';').join('\n')}
const float SOUTH = ${SOUTH_UNIT.toFixed(6)};
uniform vec3 uEye, uRight, uUp, uBack;
uniform vec4 uLens;
uniform vec2 uScreen;
uniform float uTime, uNight, uNearView, uFocus;
uniform float uMirror;
uniform int uPass;
const vec2 WIND = vec2(${flow.east}, ${flow.south});
float windStrength(vec2 p) {
  return 0.91 + 0.34 * sin(dot(p, vec2(0.016, -0.006)) - uTime * 0.69)
              + 0.17 * sin(dot(p, vec2(0.025, 0.018)) - uTime * 1.17);
}
vec4 project(vec3 p) {
  vec3 d = p - uEye;
  float w = -dot(d, uBack);
  return vec4(vec2(dot(d, uRight), dot(d, uUp)) * uLens.xy, w * uLens.z + uLens.w, w);
}
float distanceFor(float z) {
  return uLens.w / (z * 2.0 - 1.0 - uLens.z);
}
vec3 rayAt(vec2 st) {
  vec2 n = (st * 2.0 - 1.0) / uLens.xy;
  return uRight * n.x + uUp * n.y - uBack;
}
`;

// 主景颜色缓冲的第四通道仅在军团通过深度测试时置零。整像素读取，避免叶缘误判。
export const sceneColor = `
uniform sampler2D uColor;
vec4 surfaceColor() {
  return texelFetch(uColor, ivec2(gl_FragCoord.xy), 0);
}
bool showsArmy(vec4 surface) {
  return surface.a < 0.5;
}
`;

// 主景和军团使用同一条色调曲线，保持衣饰与地物的明暗关系。
export const film = `
vec3 filmColor(vec3 c) {
  c *= vec3(1.024, 1.007, 0.984);
  vec3 shoulder = max(c - 0.91, vec3(0.0));
  c += shoulder / (1.0 + 8.5 * shoulder) - shoulder;
  return mix(c, c * c * (3.0 - 2.0 * c), 0.115);
}

float lensEdge(vec2 st) {
  float vignette = smoothstep(0.18, 0.76, length(st - 0.5));
  return 1.0 - vignette * (0.17 + 0.045 * uNight);
}
`;

export const shadows = `
uniform vec3 uSun, uSunRight, uSunUp, uShadowOrigin;
uniform vec4 uShadow;
vec3 sunClip(vec3 p) {
  vec3 d = p - uShadowOrigin;
  return vec3(dot(d, uSunRight), dot(d, uSunUp), -dot(d, uSun)) * uShadow.xxy;
}
`;

export const noise = `
uniform sampler2D uVapour;
float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise2(vec2 p) {
  vec2 b = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(b), hash(b + vec2(1, 0)), f.x),
             mix(hash(b + vec2(0, 1)), hash(b + 1.0), f.x), f.y);
}
float clouds(vec3 p) {
  // 阴影沿太阳方向投下。体积光和地表在同一光线上取到相同云隙。
  vec2 q = p.xz - p.y * uSun.xz / uSun.y;
  vec4 layer = textureLod(uVapour, (q - WIND * uTime) / 985.0, 0.0);
  vec2 curl = vec2(layer.a, layer.r) - 0.5;
  float wisps = textureLod(uVapour, (q - WIND * uTime * 1.25) / 432.0 + curl * 0.18, 0.0).r;
  return smoothstep(0.355, 0.693, 0.75 * layer.r + 0.25 * wisps);
}
`;

export const ground = `
uniform sampler2D uGroundLight;
vec4 environment(vec3 p) {
  vec2 uv = (vec2(p.x, p.z / SOUTH) - vec2(${LEFT.toFixed(1)}, ${TOP.toFixed(1)})) /
    ${STEP.toFixed(1)} + 0.5;
  vec4 field = textureLod(uGroundLight, uv / vec2(${COLS.toFixed(1)}, ${ROWS.toFixed(1)}), 0.0);
  field.a = max(0.0, p.y - (field.a * 512.0 - 32.0));
  return field;
}
`;

export const light = shadows + noise + ground + `
uniform highp sampler2DShadow uSunMap;
uniform vec4 uLamps[10], uLampColors[10];
uniform int uLampCount;

float shade(vec3 p, float incidence) {
  vec3 sun = sunClip(p);
  float edge = max(max(abs(sun.x), abs(sun.y)), abs(sun.z));
  if (edge >= 1.0) return 1.0;
  vec3 q = (sun + 1.0) * 0.5;
  // 投影单位按阴影像素的世界大小计算，切换远近焦距时不改变接触位置。
  float slope = 1.0 - abs(incidence);
  q.z -= (0.22 + 1.35 * slope) * uShadow.z * uShadow.y / uShadow.x;
  vec2 d = vec2(0.68, 0.27) * uShadow.z;
  float lit;
  if (uShadow.w < 0.5) {
    lit = texture(uSunMap, q);
  } else {
    lit = (texture(uSunMap, q + vec3(d, 0.0)) + texture(uSunMap, q - vec3(d, 0.0))
      + texture(uSunMap, q + vec3(d.y, -d.x, 0.0)) + texture(uSunMap, q + vec3(-d.y, d.x, 0.0))) * 0.25;
  }
  return mix(lit, 1.0, smoothstep(0.78, 0.995, edge));
}

vec3 lamplight(vec3 p, vec3 n) {
  vec3 flame = vec3(0.0);
  for (int i = 0; i < 10; ++i) {
    if (i >= uLampCount) break;
    vec3 d = uLamps[i].xyz - p;
    float r = uLamps[i].w;
    float d2 = dot(d, d);
    if (d2 >= r * r) continue;
    float s = d2 / (r * r);
    float face = max(dot(n, d) * inversesqrt(d2 + 0.18), 0.0);
    float falloff = (1.0 - s) * (1.0 - s) / (1.0 + 6.1 * s);
    float aperture = smoothstep(-0.52, 0.03, d.y / r);
    flame += uLampColors[i].rgb * falloff * (0.25 + 0.74 * face) * mix(uLampColors[i].w, 1.0, aperture);
  }
  return flame * mix(0.32, 1.96, uNight);
}

// 谷底返光主要落在背阴面。高度按当地地面计算，水边的蓝光不会染上远处屋脊。
vec3 reflectedLight(vec4 field, vec3 n, float direct) {
  vec3 soil = mix(vec3(0.57, 0.68, 0.31), vec3(1.0, 0.48, 0.16), field.g);
  vec3 reflected = mix(soil, vec3(0.19, 0.74, 0.92), field.b);
  float reach = 1.0 - smoothstep(2.0, 43.0, field.a);
  float wrap = (0.79 - 0.42 * n.y) * (1.0 - 0.71 * direct);
  return reflected * reach * wrap * (0.125 - 0.093 * uNight);
}

vec3 atmosphere(vec3 c, float depth, vec3 point) {
  float back = max(0.0, depth / uFocus - 0.90);
  float air = smoothstep(0.03, 0.97, back) * (0.53 + 0.23 * uNearView);
  float ridge = smoothstep(125.0, 385.0, point.y);
  float valley = 1.0 - smoothstep(45.0, 199.0, point.y);
  float haze = textureLod(uVapour, (point.xz - WIND * uTime * 0.52) / 485.0, 1.0).a;
  air += ridge * 0.092 + valley * haze * smoothstep(0.02, 0.39, back) * 0.19;
  vec3 day = mix(vec3(0.96, 0.815, 0.67), vec3(0.63, 0.70, 0.845), ridge);
  vec3 fog = mix(day, vec3(0.178, 0.243, 0.413), uNight);
  return mix(c, fog, clamp(air, 0.0, 0.79));
}
`;

// 网格边界以棋盘相同的轴坐标和旋角解算，按实际地形深度参与遮挡。
export const hexes = `
uniform float uFog, uReveal;
uniform sampler2D uCells;
uniform vec2 uCellsOrigin;
vec2 boardPoint(vec3 p) {
  vec2 a = vec2(p.x - ${projection.originX.toFixed(6)}, (p.z / SOUTH - ${projection.originY.toFixed(6)}) / ${projection.ySquash.toFixed(8)});
  const vec2 rot = vec2(${Math.cos(projection.rotationRad).toFixed(9)}, ${Math.sin(projection.rotationRad).toFixed(9)});
  return vec2(dot(a, rot), dot(a, vec2(-rot.y, rot.x))) / ${projection.radius.toFixed(9)};
}

vec4 intel(ivec2 id) {
  if (any(lessThan(id, ivec2(0))) || any(greaterThanEqual(id, textureSize(uCells, 0)))) return vec4(0.0);
  return texelFetch(uCells, id, 0);
}

ivec2 tileAt(vec2 coord, out vec2 delta) {
  const vec2 cell = vec2(1.732050808, 3.0);
  vec2 d1 = mod(coord + cell * 0.5, cell) - cell * 0.5;
  vec2 d2 = mod(coord, cell) - cell * 0.5;
  delta = dot(d1,d1) < dot(d2,d2) ? d1 : d2;
  vec2 center = coord - delta;
  float row = round(center.y / 1.5);
  return ivec2(vec2(round(center.x / cell.x - 0.5 * row), row) - uCellsOrigin);
}

bool unexplored(vec3 p) {
  if (uFog < 0.5) return false;
  vec2 offset;
  return intel(tileAt(boardPoint(p), offset)).g < 0.5;
}
`;

export const grid = hexes + `
uniform float uGrid;
vec3 gridOn(vec3 c, vec3 p, vec3 line) {
  if (uGrid == 0.0) return c;
  vec2 coord = boardPoint(p), delta;
  ivec2 id = tileAt(coord, delta);
  vec2 b = abs(delta);
  float dist = 0.8660254 - max(b.x, dot(b, vec2(0.5, 0.8660254)));
  float pixel = max(0.001, length(fwidth(coord)) * 0.49);
  float mask = intel(id).r;
  c = mix(c, vec3(0.055, 0.07, 0.16), mask * 0.46 * (1.0 - smoothstep(pixel, pixel * 2.1, dist)));
  return mix(c, line, mask * 0.52 * (1.0 - smoothstep(0.0, pixel * 1.25, dist)));
}
`;
