export const crags = `
uniform vec4 uStrata;

vec3 chipAt(vec2 uv, vec2 dx, vec2 dy) {
  vec2 origin = uStrata.xy + fract(uv) * uStrata.w;
  return textureGrad(uArt, vec3(origin, uStrata.z), dx * uStrata.w, dy * uStrata.w).rgb;
}

// 崖面不再沿地表向下拉长。按坡向混合断层、侧岩和台面，层理始终锁定世界高度。
vec3 bedrock(vec3 base, vec3 n, vec3 point, vec3 dx, vec3 dy, vec3 tint, bool cliff) {
  vec3 w = n * n;
  w *= w;
  w /= w.x + w.y + w.z;
  const vec3 scale = vec3(0.0087, -0.0094, 0.0087);
  vec3 samplePoint = point * scale;
  dx *= scale;
  dy *= scale;
  vec3 chip = vec3(0.0);
  if (w.x > 0.008) chip += w.x * chipAt(samplePoint.zy, dx.zy, dy.zy);
  if (w.y > 0.008) chip += w.y * chipAt(samplePoint.xz, dx.xz, dy.xz);
  if (w.z > 0.008) chip += w.z * chipAt(samplePoint.xy, dx.xy, dy.xy);
  float lightness = chip.r - 0.51;
  float patchiness = noise2(floor(point.xz + point.y * vec2(0.27, 0.57)) * 0.039);
  vec3 rock = cliff ? mix(vec3(0.31,0.32,0.46), vec3(0.54,0.51,0.58), patchiness) * tint.r : base;
  rock *= 1.0 + lightness * 1.38;
  rock += vec3(0.13,0.08,0.03) * max(0.0, lightness);
  float frost = smoothstep(251.0, 316.0, point.y);
  float moss = smoothstep(0.72, 1.04, chip.g + 0.39 * patchiness + 0.30 * n.y);
  float snow = smoothstep(0.82, 1.01, n.y * 0.97 + 0.38 * (chip.b - 0.36));
  vec3 lichen = mix(vec3(0.22,0.315,0.299), vec3(0.61,0.62,0.25), 0.24 + 0.66 * n.y + lightness);
  rock = mix(rock, lichen, moss * (1.0 - frost) * (cliff ? 0.82 : 0.50));
  rock = mix(rock, mix(vec3(0.60,0.67,0.79), vec3(0.98,0.96,0.91), chip.b), snow * frost);
  return cliff ? mix(base, rock, tint.g * (1.0 - smoothstep(0.61, 0.83, n.y))) : rock;
}
`;
