export function clamp(x, lo = 0, hi = 1) {
  return Math.min(hi, Math.max(lo, x))
}
export function mix(a, b, f) {
  return a + (b - a) * f
}
export function smooth(a, b, t) {
  if (a === b) return t >= b ? 1 : 0
  const f = clamp((t - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export function fade(start, end, time, seconds = 0.65) {
  return Math.min(smooth(start, start + seconds, time), 1 - smooth(end - seconds, end, time))
}
// Integer hashing keeps the layout stable across seeks, device pixel ratios and exports.
export function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function seed(text) {
  let value = 2166136261
  for (const ch of text) value = Math.imul(value ^ ch.codePointAt(0), 16777619)
  return value >>> 0
}
export function timeText(seconds) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}
export function before(list, time, at = (key) => key[0]) {
  let lo = 0,
    hi = list.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (at(list[mid]) <= time) lo = mid + 1
    else hi = mid
  }
  return Math.max(0, lo - 1)
}
// Keyframes use seconds; the third camera component is pixels per degree.
export function sample(keys, time) {
  const i = before(keys, time),
    a = keys[i],
    b = keys[i + 1]
  if (!b || time <= a[0]) return a.slice(1)
  // Shape-preserving cubic Hermite. Zero velocity at genuine stops, with a
  // shared tangent at waypoints. For zoom the interpolated quantity is log(k).
  const dt = b[0] - a[0],
    f = (time - a[0]) / dt
  const l = keys[i - 1],
    r = keys[i + 2],
    result = []
  for (let j = 1; j < a.length; j++) {
    const val = (key) => (j === 3 ? Math.log(key[j]) : key[j])
    const y0 = val(a),
      y1 = val(b),
      d = (y1 - y0) / dt
    if (!d) {
      result.push(a[j])
      continue
    }
    const slope = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q))
    const m0 = l ? slope((y0 - val(l)) / (a[0] - l[0]), d) : 0
    const m1 = r ? slope(d, (val(r) - y1) / (r[0] - b[0])) : 0
    const y = mix(y0, y1, f * f * (3 - 2 * f)) + dt * f * (1 - f) * ((1 - f) * m0 - f * m1)
    result.push(j === 3 ? Math.exp(y) : y)
  }
  return result
}
