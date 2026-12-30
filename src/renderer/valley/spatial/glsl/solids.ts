import { traceInk } from '../../marchContour';
import { FIGURE_SCALE } from '../mesh';
import { crags } from './crags';
import { grid, header, hexes, light, shadows } from './shared';

const attributes = `
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=3) in vec3 aTint;
layout(location=4) in float aKind;
out vec2 vUV;
flat out int vKind;
uniform vec3 uFigureX, uFigureY, uFigureZ;
uniform vec4 uFigureAt;

vec3 partToWorld(vec3 v) {
  return uFigureX * v.x + uFigureY * v.y + uFigureZ * v.z;
}

// 静态几何与投影共用相同的顶点位移，树影和枝梢在风中同步。
vec3 windPosition() {
  vec3 p = aPosition;
  vKind = int(aKind);
  vUV = aUV;
  if (vKind == FIGURE) {
    p /= ${FIGURE_SCALE}.0;
    vec3 d = partToWorld(p);
    // 脚底、蹄铁和车轮接地处不随镜头倾斜，向上平滑过渡到上身的观察角度。
    d.y = mix(uFigureY.y * max(p.y, 0.0), d.y, smoothstep(0.0, 12.0, p.y));
    return uFigureAt.xyz + d;
  }
  float weight = fract(aKind);
  if (vKind == FABRIC) weight = 0.34 - weight;
  if (weight > 0.0) {
    float wave = sin(p.x * 0.038 - p.z * 0.014 - uTime * 1.86)
               + 0.31 * sin(p.z * 0.13 + p.y * 0.12 + uTime * 3.71);
    float force = windStrength(p.xz) * weight;
    float push = (wave + 0.26) * force * (vKind == GRASS ? 3.3 : 2.1);
    p.xz += normalize(WIND) * push;
    p.z += force * (vKind == FABRIC ? 3.0 : 0.46) * sin(p.y * 0.29 + uTime * 2.1);
    p.y -= abs(wave) * force * 0.48;
  }
  return p;
}
`;

export const solidsVertex = header + attributes + `
out vec3 vPoint, vNormal, vTint;
flat out vec4 vInk;
out float vDepth;
void main() {
  vec3 p = windPosition();
  // 遮挡提示只提交当前和悬停的队伍。其余整张绘谱移出裁剪范围。
  if (uPass == 2 && aTint.g == 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vPoint = p;
  vNormal = vKind == FIGURE ? normalize(partToWorld(aNormal)) : aNormal;
  vTint = vKind == FIGURE ? vec3(uFigureAt.w, 0.0, 1.0) : aTint;
  vInk = vec4(aTint, aUV.y);
  if (uPass == 1) p.y = 2.0 * uMirror - p.y;
  gl_Position = project(p);
  vDepth = gl_Position.w;
}
`;

export const shadowVertex = header + attributes + shadows + `
out vec3 vShadowPoint;
void main() {
  vShadowPoint = windPosition();
  gl_Position = vec4(sunClip(vShadowPoint), 1.0);
}
`;

const cutout = `
in vec2 vUV;
flat in int vKind;
uniform sampler2DArray uArt;
uniform sampler2D uSprites;
vec4 sampleArt() {
  if (vKind == ACTOR) return texture(uSprites, vUV);
  if (vUV.x < 0.0) return vec4(1.0);
  return texture(uArt, vec3(fract(vUV.x), vUV.y, floor(vUV.x)));
}
`;

export const shadowFragment = header + cutout + hexes + `
in vec3 vShadowPoint;
void main() {
  // 部件的孔洞和侧壁已体现在三角形中，投影不需要再读取二维图集。
  if (vKind == FIGURE) return;
  if (vKind != ACTOR && unexplored(vShadowPoint)) discard;
  if (vKind != GROUND && sampleArt().a < 0.48) discard;
}
`;

const active = traceInk('active', false), hover = traceInk('hover', false);
const tone = (color: number) => `(vec3(${color >> 16}.0, ${(color >> 8) & 255}.0, ${color & 255}.0) / 255.0)`;

export const solidsFragment = header + cutout + light + grid + crags + `
in vec3 vPoint, vNormal, vTint;
flat in vec4 vInk;
in float vDepth;
uniform sampler2D uSoil;
out vec4 frag;

// 仅在深度比地物更远时执行。图块的透明度区分轮廓亮线、内衬和实体内部。
// 不取人物颜色，任何位置都不会透过前景看见完整的衣饰。
vec4 occludedEdge(float mark) {
  if (mark < 0.43 || mark > 0.9) discard;
  float hem = smoothstep(64.0, 77.0, vTint.b * 255.0);
  vec3 gold = mix(${tone(active.light)}, ${tone(traceInk('active', true).light)}, uNight);
  vec3 tint = vTint.g > 0.75 ? gold : ${tone(hover.light)};
  float weight = vTint.g > 0.75 ? ${active.strength} : ${hover.strength};
  bool keyline = mark > 0.62;
  return vec4(keyline ? ${tone(active.dark)} : tint, weight * (keyline ? 0.54 : 1.0) * hem * vTint.r);
}

void main() {
  vec3 dx = dFdx(vPoint), dy = dFdy(vPoint);
  if (uPass == 1 && vPoint.y < uMirror - 0.1) discard;
  // 未探明的屋檐和树冠不能盖住前方军队，水中的镜像也必须遵循相同的边界。
  if (vKind == SILHOUETTE) {
    frag = occludedEdge(vUV.x);
    return;
  }
  bool model = vKind == FIGURE;
  bool actor = model || vKind == ACTOR;
  if (!actor && vKind != CONTACT && unexplored(vPoint)) discard;
  if (vKind == AURA) {
    // 光屑只在主景实体之后混合，沿用深度遮挡，不写入军团遮罩。
    vec4 ink = sampleArt();
    frag = vec4(ink.rgb, ink.a * vNormal.x);
    return;
  }
  if (vKind == CONTACT) {
    float weight = max(0.0, 1.0 - dot(vUV, vUV));
    frag = vec4(0.043, 0.047, 0.114, weight * weight * 0.66);
    return;
  }
  vec4 paint = model ? vec4(vInk.rgb, 1.0) : vKind == GROUND ? texture(uSoil, vUV) : sampleArt();
  if (uPass == 2) {
    frag = occludedEdge(paint.a);
    return;
  }
  if (vKind != GROUND && paint.a < 0.43) discard;
  bool crown = vKind == CROWN;
  bool plant = crown || vKind == LEAVES || vKind == GRASS;
  vec3 base = paint.rgb * (actor ? vec3(1.0) : vKind == GROUND ? vTint.rrr : vTint);
  vec3 n = normalize(vNormal);
  if (vKind == CRAG || (vKind == GROUND && n.y < 0.83 && vTint.g > 0.0)) {
    base = bedrock(base, n, vPoint, dx, dy, vTint, vKind == GROUND);
  }
  vec3 view = normalize(uEye - vPoint);
  float nl = dot(n, uSun);
  float vis = shade(vPoint + n * 0.29, nl);
  // 叶团本身已画出背光面，透光部分只保留柔和的自投影。
  if (crown) vis = 0.40 + 0.60 * vis;
  float weather = 1.0 - 0.42 * clouds(vPoint);
  vec4 field = environment(vPoint);
  float shelter = field.r * (1.0 - smoothstep(1.0, 21.0, field.a));
  float diffuse = clamp(nl * 0.81 + 0.25, 0.0, 1.0);
  if (plant) diffuse = 0.49 + 0.51 * max(0.0, nl);
  if (crown) diffuse = 0.39 + 0.44 * max(0.0, nl);
  if (model) diffuse = 0.32 + 0.68 * smoothstep(-0.36, 0.96, nl);
  else if (actor) diffuse = 0.58 + 0.23 * diffuse;
  float sun = vis * weather * diffuse;
  // 天光偏蓝，树下和檐下有冷反射，迎光面呈现偏琥珀色的阶调。
  vec3 ambient = mix(vec3(0.43, 0.34, 0.43), vec3(0.64, 0.71, 0.84), smoothstep(-0.7, 1.0, n.y));
  ambient *= (0.80 + 0.20 * vis) * (1.0 - 0.24 * shelter);
  vec3 lit = ambient + vec3(0.72, 0.574, 0.347) * sun;
  vec3 moon = vec3(0.26, 0.34, 0.53) * (0.57 + 0.36 * max(0.0, n.y) + sun * 0.57);
  vec3 illum = mix(lit, moon * (1.0 - 0.19 * shelter), uNight);
  if (model) illum = mix(illum, vec3(1.04, 1.02, 1.0), 0.23 + uNight * 0.16);
  else if (actor) illum = mix(illum, vec3(1.06, 1.025, 0.99), 0.41 + uNight * 0.06);
  vec3 bounce = vec3(0.014, 0.025, 0.054) * (1.0 - 0.8 * sun);
  bounce += reflectedLight(field, n, sun) * (0.38 + 0.59 * base);
  if (plant) {
    // 逆光下暖色穿过叶缘，林阴里的蓝紫仍由天光主导。
    float through = pow(max(0.0, dot(-view, uSun)), 2.0) * (1.0 - 0.68 * abs(nl));
    bounce += vec3(1.0, 0.57, 0.14) * through * vis * weather * (1.0 - uNight) * base * 0.51;
  }
  vec3 pool = lamplight(vPoint, n);
  vec3 color = base * illum + bounce + (base * 0.72 + 0.23) * pool;
  if (vKind == GROUND) color *= mix(vec3(0.50, 0.57, 0.72), vec3(1.0), clamp(2.0 * paint.a - 1.0, 0.0, 1.0));
  float rim = pow(max(0.0, 1.0 - abs(dot(view, n))), 3.0);
  color += vec3(0.97, 0.65, 0.31) * rim * vis * max(0.0, nl) * (plant ? 0.32 : 0.16) * (1.0 - uNight);
  if (model) {
    // 色块沿用原稿。衣褶和发丝有柔光，金属只在朝向光源的细窄一侧出现亮棱。
    float gloss = max(0.0, vInk.a);
    float facing = max(0.0, dot(n, normalize(uSun + view)));
    float shine = smoothstep(0.70 + gloss * 0.23, 0.995, facing);
    vec3 glint = mix(vec3(1.0, 0.84, 0.6), vec3(0.48, 0.69, 0.98), uNight);
    color *= vUV.x;
    color += glint * gloss * vis * weather * (shine * 0.22 + rim * 0.12);
    color += gloss * pool * (0.14 + 0.42 * rim);
    if (vInk.a < 0.0) color = max(color, base * (1.08 + 0.2 * uNight));
  }
  if (vKind == GLOW) {
    vec3 core = base.b > base.r ? vec3(0.78, 1.0, 1.0) : vec3(1.0, 0.94, 0.63);
    color = mix(base, core, 0.17 + 0.32 * uNight) + pool * 0.07;
  }
  bool windowLight = vKind == GLASS && base.r > 0.87 && base.g > 0.34 && base.b < 0.53;
  if (windowLight) {
    color = mix(color, base * vec3(1.19, 1.15, 1.0), 0.54 + uNight * 0.46);
  }
  // 为衣料与叶缘留出高光余量。灯芯、窗纸仍能穿过泛光阈值。
  if (plant || actor || vKind == CRAG) {
    vec3 white = max(color - 0.77, vec3(0.0));
    color += white / (1.0 + 4.45 * white) - white;
  }
  if (actor && uPass == 0) {
    // 可见的军团参与场景遮挡和投影，缩减空气透视，使像素衣饰在远景保持可读。
    frag = vec4(mix(color, atmosphere(color, vDepth, vPoint), 0.18), vTint.r);
    return;
  }
  color = atmosphere(color, vDepth, vPoint);
  if (uPass == 0 && (vKind == GROUND || vKind == PATH)) color = gridOn(color, vPoint, vec3(1.0, 0.92, 0.77));
  // 镜像的第四通道区分天空、普通物体与发光表面。只有水中实际可见的灯火才会拉出倒影。
  if (uPass == 1) frag = vec4(color, vKind == GLOW || windowLight ? 1.0 : 0.34 * (actor ? vTint.r : 1.0));
  else frag = vec4(color, crown ? 0.72 : 1.0);
}
`;
