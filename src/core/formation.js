import { clamp, hash, mix, sample, smooth } from './math.js'

// One stable slot per illustrated figure. Store no playback state, so scrubbing
// and rendering out of order reproduce the same step, reaction and direction.
const slots = new WeakMap()
function roster(g) {
  const { group, cols, rows } = g
  if (slots.has(group)) return slots.get(group)
  const figures = Array.from({ length: group.weight }, (_, n) => {
    const seed = (group.seed ^ Math.imul(n + 1, 13913)) >>> 0
    const col = n % cols,
      row = Math.floor(n / cols)
    const width = Math.min(cols, group.weight - row * cols)
    const file = col - (width - 1) * 0.5
    const rank = row - (rows - 1) * 0.5
    const band = hash(group.seed + Math.floor(col / 4) * 913 + Math.floor(row / 3) * 47)
    const a = hash(seed),
      b = hash(seed + 249),
      c = hash(seed + 727)
    const mounted = group.kind === 'mixed' ? hash(seed + 88) > 0.48 : g.mounted
    return {
      a,
      b,
      c,
      band,
      mounted,
      x: file + (a - 0.5) * 0.55 + (band - 0.5) * 0.83 + 0.18 * Math.sin(row * 1.3),
      y: rank + (b - 0.5) * 0.59 + (band - 0.5) * 0.72 + 0.32 * Math.sin(file * 0.75 + band),
      phase: 6.28 * hash(seed + 10),
      delay: band * 0.55 + c * 0.45,
    }
  })
  slots.set(group, figures)
  return figures
}

export function encounterAt(group, t) {
  return group.encounters?.find((e) => t >= e.start && t < e.end)
}
const reachLimit = 265
// Bound the entire swept formation, including the trail, sprites, contact
// line and retreat. The final visibility test uses individual sprite bounds.
export function formationMargin(g, t) {
  const size = Math.max(g.w, g.h, g.flagH)
  if (g.detail <= 0.001) return size + 80
  const extra = (encounterAt(g.group, t) ? reachLimit : 0) + (g.spread > 0 ? 170 : 0)
  return 2 * size + (120 + extra) * g.scale + 80
}
// Fix the heading at contact so a turn cannot swap the two front ranks.
function heading(group, event, proj, dir) {
  const a = proj.project(sample(group.track, event.meet)),
    b = proj.project(sample(event.other, event.meet))
  const x = b[0] - a[0],
    y = b[1] - a[1],
    len = Math.hypot(x, y)
  return len ? { nx: x / len, ny: y / len } : { nx: dir, ny: 0 }
}
function contact(g, t, proj) {
  const { group, scale } = g
  const event = encounterAt(group, t)
  if (!event) return null
  const { start, meet, release, end, other } = event
  const { nx, ny } = heading(group, event, proj, g.dir)
  const target = proj.project(sample(other, t))
  const dx = (target[0] + g.here[0]) * 0.5 - g.x,
    dy = (target[1] + g.here[1]) * 0.5 - g.y
  const reach = Math.min(1, (reachLimit * scale) / Math.max(1, Math.hypot(dx, dy)))
  return { nx, ny, dx: dx * reach, dy: dy * reach, start, meet, release, end }
}

export function formationMembers(g, t, proj) {
  const { group, cols, rows, side, dx, dy, scale, turn, opacity, flip } = g
  const front = contact(g, t, proj)
  // Sample a short history of the actual route. The back follows the bend
  // after the lead files have already started changing direction.
  const wake = Array.from({ length: 5 }, (_, j) => {
    const [x, y] = proj.project(sample(group.track, t - j * 0.145))
    const vx = x - g.here[0],
      vy = y - g.here[1]
    const k = Math.max(1, Math.hypot(vx, vy) / (scale * 48))
    return [vx / k, vy / k]
  })
  const length = Math.hypot(g.travelX, g.travelY)
  const ux = g.travelX / (length || 1),
    uy = g.travelY / (length || 1)
  // Gradually shorten the tail before contact, keeping the leading body clear
  // of adjacent formations during the final approach.
  const approach = group.encounters?.find((e) => t >= e.start - 1.4 && t <= e.end)
  const column = approach
    ? 1 -
      0.74 *
        smooth(approach.start - 1.4, approach.start + 0.2, t) *
        (1 - smooth(approach.release, approach.end, t))
    : 1
  const march = smooth(6, 92, g.speed / scale) * column
  const disorder = group.disperse
  // Only the retreat direction survives the event. Later encounters must
  // never inherit the previous opponent or the previous contact clock.
  const prior = disorder && t >= disorder[1] && group.encounters?.find((e) => e.end === disorder[1])
  const retreat = front || (prior && heading(group, prior, proj, g.dir))
  const away = retreat ? Math.atan2(-retreat.ny, -retreat.nx) : Math.atan2(-0.82, -g.dir)
  const size = Math.max(g.w, g.h)
  const figures = []
  for (const slot of roster(g)) {
    const { a, b, c, band, phase, delay, mounted } = slot
    const stride = t * (mounted ? 10.8 : 8.6) * (0.91 + 0.18 * c) + phase
    const beat = Math.sin(stride)
    // Breaking ranks propagates across the formation. Several neighbouring
    // figures share a drift, but each has its own delay and stride.
    const run = disorder
      ? smooth(0.39 * delay, 0.67 + 0.33 * delay, (t - disorder[0]) / (disorder[1] - disorder[0]))
      : 0
    const progress = front
      ? smooth(
          front.start + (front.meet - front.start) * 0.35 * delay,
          front.meet + Math.min(0.18, front.meet - front.start) * (c - 0.5),
          t
        )
      : 0
    const returnToFlag = front
      ? smooth(front.release + (front.end - front.release) * delay * 0.22, front.end, t)
      : 0
    const clash = progress * (1 - returnToFlag)
    const walking = march * (1 - clash) * (1 - run)
    const x = slot.x * dx,
      y = slot.y * dy
    const along = x * ux + y * uy
    const lag = (0.16 + delay * 1.1) * scale
    // Lengthen the moving column, vary file spacing and lag the rear.
    const trail = clamp(0.5 - along / size + 0.22 * (band - 0.5)) * 3.99
    const index = Math.floor(trail)
    const [lagX, lagY] = wake[index].map((v, k) => mix(v, wake[index + 1][k], trail - index))
    const advance =
      walking * (along * 0.46 - lag * (11 + 5 * band) + scale * (beat * 1.6 + 6 * Math.sin(phase)))
    let u =
      x -
      y * turn +
      lagX * column * (1 - clash) * (1 - run) * 0.71 +
      advance * ux -
      (x - along * ux) * walking * 0.34
    let v =
      y +
      x * turn +
      lagY * column * (1 - clash) * (1 - run) * 0.71 +
      advance * uy -
      (y - along * uy) * walking * 0.34
    let facing = flip
    const idle = Math.sin(t * 1.6 + phase)
    u += scale * (idle * 0.87 + walking * 3 * Math.sin(t * 2 + band * 6))
    v += scale * (0.58 * Math.cos(phase + t * 1.9) + walking * beat * 1.29)
    if (front) {
      const { nx, ny } = front
      const half = (Math.abs(nx) * cols * dx + Math.abs(ny) * rows * dy) * 0.5
      const rawDepth = clamp(
        0.5 - (x * nx + y * ny) / (2 * half) + 0.12 * (band - 0.5) + 0.06 * (a - 0.5)
      )
      // A diagonal projects the rectangle into a diamond. Equalize its depth
      // so a whole first rank reaches the line, not just the nearest corner.
      const slope = Math.min(Math.abs(nx) * cols * dx, Math.abs(ny) * rows * dy) / (2 * half)
      const q = Math.min(rawDepth, 1 - rawDepth)
      const area = q < slope ? (q * q) / (2 * slope * (1 - slope)) : (q - 0.5 * slope) / (1 - slope)
      const depth = rawDepth < 0.5 ? area : 1 - area
      const line = -x * ny + y * nx
      const push = Math.sin((t - front.meet) * 6.4 + band * 3.1 + 0.74 * phase)
      const recoil =
        scale * (-5 + depth * 85 + push * 8 + (a - 0.5) * 14 - 9 * Math.sin(line / (scale * 18)))
      const lateral = line * 1.14 + scale * (4 * idle + (b - 0.5) * 9)
      const weight = (1 - smooth(0.32, 0.67, depth)) * clash
      u = mix(u, front.dx - nx * recoil - ny * lateral, weight)
      v = mix(v, front.dy - ny * recoil + nx * lateral, weight)
      if (clash > 0.14 + 0.26 * c) facing = nx < 0
    }
    if (run > 0) {
      const angle = away + (band - 0.5) * 1.68 + (b - 0.5) * 1.62
      const distance = run * (size * 0.21 + scale * (41 + 118 * a))
      u += distance * Math.cos(angle) + run * scale * 6 * Math.sin(phase + t * 3)
      v += distance * Math.sin(angle) + run * scale * 5 * beat
      if (run > 0.08 + 0.16 * b) facing = Math.cos(angle) < 0
    }
    const moving = g.speed > 1.2 + delay * 6 || run > 0.01 || clash > 0.06
    figures.push({
      x: g.x + u,
      y: g.y + v,
      side,
      kind: mounted ? 1 : 0,
      z: scale * (mounted ? 0.339 : 0.406) * (0.94 + 0.12 * b),
      t: t * (0.94 + 0.12 * c) + phase * 0.37,
      moving,
      flip: facing,
      variant: b > 0.61 ? 1 : 0,
      alpha: opacity * g.detail * g.turnover,
    })
  }
  return figures
}
