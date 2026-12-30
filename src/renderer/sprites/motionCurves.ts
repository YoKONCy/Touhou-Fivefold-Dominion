/** 分段三次插值。在抬脚、刀尖等极值处把速度降为零，避免补间穿过原画的关节极限。 */
function slope(a: number, b: number) {
  return a * b <= 0 ? 0 : 2 * a * b / (a + b);
}

export function sampleKeys(keys: readonly number[], phase: number, loop = false) {
  const n = keys.length;
  const x = loop ? phase - Math.floor(phase / n) * n : Math.max(0, Math.min(n - 1, phase));
  const i = Math.floor(x), t = x - i;
  if (t === 0) return keys[i];
  const a = keys[i], b = keys[(i + 1) % n], d = b - a;
  const left = i > 0 ? keys[i - 1] : loop ? keys[n - 1] : a;
  const right = i + 2 < n ? keys[i + 2] : loop ? keys[(i + 2) % n] : b;
  return a + t * t * (3 - 2 * t) * d +
    t * (1 - t) * ((1 - t) * slope(a - left, d) - t * slope(d, right - b));
}

/** 两端匀加减速，中间匀速。长度按整段路程计算，经过普通格时不刹车。 */
export function travelProgress(t: number, ramp: number) {
  if (t < ramp) return t * t / (2 * ramp * (1 - ramp));
  if (t > 1 - ramp) return 1 - (1 - t) ** 2 / (2 * ramp * (1 - ramp));
  return (t - ramp * 0.5) / (1 - ramp);
}
