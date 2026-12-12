import { arrange, labelKey } from './layout.js'
import { mix, smooth } from './math.js'
import { frameAt } from './timeline.js'
import { projection } from './projection.js'

const STEP = 0.24
function compact(plan) {
  const guide = new Map()
  for (const g of plan.groups) {
    guide.set('offset|' + g.group.id, [g.x - g.here[0], g.y - g.here[1]])
  }
  for (const m of plan.labels) {
    if (m.type === 'place') continue
    guide.set(labelKey(m), [m.cx - m.x, m.cy - m.y])
  }
  return guide
}
function tween(lhs, rhs, f) {
  const out = new Map(lhs)
  for (const [id, r] of rhs) {
    const l = lhs.get(id)
    if (!l) {
      out.set(id, r)
      continue
    }
    const [a, b] = l,
      [x, y] = r
    let dx = mix(a, x, f),
      dy = mix(b, y, f)
    // When opposite sides exchange, travel around the anchor instead of
    // passing through the person or flag.
    const radius = Math.hypot(a, b),
      right = Math.hypot(x, y)
    if (a * x + b * y < -0.36 * radius * right) {
      const d = Math.atan2(a * y - b * x, a * x + b * y)
      const angle = Math.atan2(b, a) + f * d
      dx = mix(radius, right, f) * Math.cos(angle)
      dy = mix(radius, right, f) * Math.sin(angle)
    }
    out.set(id, [dx, dy])
  }
  return out
}

// Sample the current camera mode at absolute times, including when following a unit.
// Jumping to a moment generates the same guide as walking through all earlier
// frames. Independent windows bound cold work for a long campaign.
export function createPlanner(model) {
  let key = '',
    table = new Map()
  const samples = new Map()
  function plan(frame, reserved = []) {
    const { view } = frame.proj
    const follow = frame.target?.group.person
    const fixed = !frame.directed && !follow
    const { k, lon, lat } = frame.proj
    const mode = follow ? ['follow', follow, k] : fixed ? ['free', lon, lat, k] : ['auto']
    function sampleFrame(time) {
      const f = frameAt(model, time)
      const target = follow ? f.units.find((u) => u.group.person === follow) : null
      const camera = target ? [...target.focus, k] : [f.camera[0], f.camera[1], f.camera[2] * view.unit]
      const proj = fixed ? frame.proj : projection(camera, view, model.map.bounds)
      return { ...f, target, proj, layers: frame.layers }
    }
    const params = JSON.stringify([
      mode,
      view.w,
      view.h,
      !!frame.layers.units,
      !!frame.layers.places,
      reserved,
    ])
    if (params !== key) {
      table = new Map()
      samples.clear()
      key = params
    }

    // Interactive camera changes must not replay an entire campaign on each wheel event.
    const bound = frame.directed ? 640 : 12
    const get = (n) => {
      if (table.has(n)) return table.get(n)
      const offset = Math.max(0, Math.floor(n / bound) * bound - 5)
      const start = Math.floor(n / bound) * bound
      let first = n
      while (first > start && !table.has(first - 1)) first--
      if (first === start) first = offset
      let last = first > start ? table.get(first - 1) : null
      for (let j = first; j <= n; j++) {
        last = compact(arrange(model, sampleFrame(j * STEP), reserved, last, true))
        if (j >= Math.floor(n / bound) * bound) table.set(j, last)
      }
      if (table.size > bound * 2)
        for (const k of table.keys()) if (Math.abs(n - k) > bound) table.delete(k)
      return last
    }

    function layout(f) {
      const at = f.t / STEP,
        i = Math.floor(at)
      return arrange(model, f, reserved, tween(get(i), get(i + 1), at - i))
    }
    // Use a short window on the timeline, never the last rendered frame.
    // A seek, a dropped frame and a sequential export must give identical results.
    const result = layout(frame)
    const clock = frame.t * 24
    const window = []
    for (let n = Math.max(0, Math.ceil(clock - 6)); n <= Math.min(model.duration * 24, clock + 6); n++) {
      if (!samples.has(n)) {
        // During an animated camera transition the drawn frame may not be
        // at the target projection yet. Never put that transient pose in the cache.
        const p = layout(sampleFrame(n / 24))
        const marks = new Map(p.labels.map((m) => [labelKey(m), [m.cx - m.x, m.cy - m.y]]))
        for (const r of p.regions) marks.set('region|' + r.name, true)
        for (const town of p.towns) if (!town.hidden) marks.set('site|' + town.name, true)
        samples.set(n, marks)
      }
      window.push([n - clock, samples.get(n)])
    }
    if (samples.size > 64)
      for (const n of samples.keys()) if (Math.abs(n - clock) > 12) samples.delete(n)
    // Require clearance on both sides of a minor annotation before showing it.
    function opacity(key) {
      let distance = 7
      for (const [d, marks] of window) if (!marks.has(key)) distance = Math.min(distance, Math.abs(d))
      return smooth(3.5, 6, distance)
    }
    for (const town of result.towns) if (!town.key) town.alpha = opacity('site|' + town.name)
    result.regions = result.regions
      .map((r) => ({ ...r, alpha: opacity('region|' + r.name) }))
      .filter((r) => r.alpha > 0)
    result.labels = result.labels.filter((m) => {
      const key = labelKey(m)
      if (m.type === 'place') {
        m.alpha *= opacity(key)
        return m.alpha > 0
      }
      // Keep hit geometry intact. Quiet the label during an unavoidable side change.
      let distance = 4
      let previous
      const limit = 22 * result.style.ui
      for (const [dt, marks] of window) {
        const pos = marks.get(key)
        if (!pos) distance = Math.min(distance, Math.abs(dt))
        else {
          if (previous && Math.hypot(pos[0] - previous[0], pos[1] - previous[1]) > limit)
            distance = Math.min(distance, Math.abs(dt - 0.5))
          if (Math.abs(dt) < 1 && Math.hypot(m.cx - m.x - pos[0], m.cy - m.y - pos[1]) > limit)
            distance = Math.min(distance, Math.abs(dt) * 0.5)
        }
        previous = pos
      }
      m.alpha *= smooth(0, 3.5, distance)
      return true
    })
    return result
  }
  return plan
}
