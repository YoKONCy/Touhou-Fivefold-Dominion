import { header, sceneColor } from './shared';

// 顶点仍在地表。投影后再按屏幕像素展开折线和行军路标，俯瞰时不会缩成细丝。
export const ordersVertex = header + `
layout(location=0) in vec3 aPoint;
layout(location=1) in vec3 aDirection;
layout(location=2) in vec2 aCorner;
layout(location=3) in vec3 aTint;
layout(location=4) in float aShape;
uniform float uPixels;
out vec3 vTint;
out vec2 vLocal;
out float vDepth;
out float vWidth;
flat out int vShape;

void main() {
  vShape = int(aShape);
  vTint = aTint;
  gl_Position = project(aPoint);
  vDepth = gl_Position.w;
  float scale = 0.5 * uScreen.y * uLens.y / max(vDepth, 1.0) / uPixels;
  vec2 offset;
  if (vShape == 0) {
    vec4 dst = project(aPoint + aDirection);
    vec2 delta = (dst.xy * vDepth - gl_Position.xy * dst.w) * uScreen;
    vec2 tangent = delta / max(length(delta), 0.00001);
    vWidth = 0.5 * clamp(0.73 * scale, 1.0, 2.1) + 1.0;
    offset = tangent * aCorner.x * 0.52 + vec2(-tangent.y, tangent.x) * aCorner.y * vWidth;
  } else {
    float size = clamp(1.31 * scale, 1.7, 4.3);
    vWidth = size * (vShape == 3 ? 1.13 : 0.53) + 1.0;
    offset = aCorner * vWidth;
    if (vShape >= 2) offset = vec2(offset.x + offset.y, offset.y - offset.x) * 0.70710678;
  }
  vLocal = aCorner;
  gl_Position.xy += offset * (2.0 * uPixels) * vDepth / uScreen;
}
`;

export const ordersFragment = header + sceneColor + `
in vec3 vTint;
in vec2 vLocal;
in float vDepth;
in float vWidth;
flat in int vShape;
uniform sampler2D uDepth;
uniform float uOrderAlpha;
out vec4 frag;
void main() {
  if (showsArmy(surfaceColor())) discard;
  vec2 coord = gl_FragCoord.xy / uScreen;
  float surface = distanceFor(texture(uDepth, coord).r);
  float unitPerPixel = (2.0 * vDepth) / (uLens.y * uScreen.y);
  float slack = 1.0 + clamp(unitPerPixel * 1.5, 0.3, 4.0);
  float cover = smoothstep(slack, slack + 3.6, vDepth - surface);
  float dist = vShape == 0 ? abs(vLocal.y) : max(abs(vLocal.x), abs(vLocal.y));
  float border = smoothstep(0.69, 1.14, (1.0 - dist) * vWidth);
  vec3 color = mix(vec3(0.127, 0.086, 0.165), vTint, border);
  // 路线被树冠和墙檐遮挡时留淡迹，回合停步点稍亮。
  float opacity = mix(1.0, vShape == 3 ? 0.43 : 0.24, cover);
  frag = vec4(color, opacity * uOrderAlpha);
}
`;
