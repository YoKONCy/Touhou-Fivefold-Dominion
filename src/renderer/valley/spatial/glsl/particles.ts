import { header, hexes } from './shared';

export const particleVertex = header + hexes + `
layout(location=0) in vec3 aCenter;
layout(location=1) in float aSize;
layout(location=2) in vec4 aColor;
layout(location=3) in float aStyle;
out vec4 vColor;
flat out int vStyle;
out float vAngle;
void main() {
  gl_Position = unexplored(aCenter) ? vec4(4.0, 4.0, 4.0, 1.0) : project(aCenter);
  gl_PointSize = clamp(aSize * uScreen.y * uLens.y * 0.5 / max(gl_Position.w, 1.0), 1.0, 226.0);
  vColor = aColor;
  vStyle = int(aStyle);
  vAngle = fract(aStyle) * 6.28318;
}
`;

export const particleFragment = header + `
in vec4 vColor;
flat in int vStyle;
in float vAngle;
out vec4 frag;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p,p);
  float alpha;
  if (vStyle == 0) {
    alpha = pow(max(0.0, 1.0 - sqrt(d)), 2.2);
  } else if (vStyle == 1) {
    vec2 turn = vec2(cos(vAngle), sin(vAngle));
    vec2 leaf = abs(vec2(dot(p,turn), dot(p,vec2(-turn.y,turn.x))));
    alpha = step(leaf.x + leaf.y * 1.76, 0.98);
  } else {
    alpha = (1.0 - smoothstep(0.14, 1.0, d)) * (0.83 + 0.17 * cos(p.x * 11.0 + vAngle));
  }
  frag = vec4(vColor.rgb, vColor.a * alpha);
}
`;
