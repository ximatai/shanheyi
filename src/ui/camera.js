import { clamp, mix, smooth } from '../core/math.js'
import { projection, gesture, mercator, latitude } from '../core/projection.js'
import { hitTest } from '../core/layout.js'

export function scaled(proj) {
  return [proj.lon, proj.lat, proj.k / proj.view.unit]
}
export function glide(from, to, p) {
  const a = scaled(from),
    b = scaled(to)
  const t = smooth(0, 1, p),
    y0 = mercator(a[1]),
    y1 = mercator(b[1])
  const dx = Math.hypot(a[0] - b[0], y0 - y1)
  const target = mix(Math.log(a[2]), Math.log(b[2]), t)
  const gap = Math.log(Math.max(1, (Math.min(a[2], b[2]) * dx) / 700))
  const k = Math.exp(target - gap * 4 * t * (1 - t)) * to.view.unit
  return projection([mix(a[0], b[0], t), latitude(mix(y0, y1, t)), k], to.view, to.bounds)
}
function pair(values) {
  const [a, b] = values
  return {
    center: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5],
    length: Math.hypot(b[0] - a[0], b[1] - a[1]),
  }
}

// Capture each pointer on the map. An active second touch cancels the pending tap.
// Subtract the viewport origin in CSS pixels, independent of device pixel ratio.
export function gestures(canvas, app) {
  const points = new Map()
  function xy(e) {
    const b = canvas.getBoundingClientRect()
    return [e.clientX - b.left, e.clientY - b.top]
  }
  function transform(from, to, factor) {
    const proj = app.projection()
    if (!proj) return
    const [x, y, k] = gesture(proj, from, to, factor)
    app.dispatch({ type: 'free', camera: [x, y, k / proj.view.unit] })
    app.paintNow()
  }
  function zoom(factor, at) {
    const proj = app.projection()
    if (!proj) return
    if (app.state().lens.mode === 'follow') {
      app.dispatch({ type: 'zoomFollow', zoom: (proj.k * factor) / proj.view.unit })
      app.paintNow()
      return
    }
    const pivot = at || [proj.view.w / 2, proj.view.h / 2]
    transform(pivot, pivot, factor)
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (!e.deltaY) return
      const unit = e.deltaMode === 1 ? 17 : e.deltaMode === 2 ? canvas.clientHeight : 1
      zoom(Math.exp(clamp(-e.deltaY * unit * (e.ctrlKey ? 0.009 : 0.0017), -0.52, 0.52)), xy(e))
    },
    { passive: false }
  )
  let start = null,
    moved = false,
    pinching = false
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const pos = xy(e)
    points.set(e.pointerId, pos)
    canvas.setPointerCapture(e.pointerId)
    if (points.size === 1) {
      start = pos
      moved = false
      pinching = false
    } else {
      moved = true
      pinching = true
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    const p = xy(e)
    const prev = points.get(e.pointerId)
    if (!prev) {
      if (e.pointerType === 'mouse')
        canvas.style.cursor = app.plan() && hitTest(app.plan(), ...p) ? 'pointer' : 'grab'
      return
    }
    if (points.size === 1) {
      // A trailing finger after a pinch must not accidentally detach a follow.
      if (pinching) return
      if (!moved && Math.hypot(start[0] - p[0], start[1] - p[1]) < 5) return
      moved = true
      canvas.style.cursor = 'grabbing'
      points.set(e.pointerId, p)
      transform(prev, p, 1)
    } else {
      const old = pair([...points.values()])
      points.set(e.pointerId, p)
      const next = pair([...points.values()])
      if (old.length > 5 && next.length > 5) {
        const factor = next.length / old.length
        if (app.state().lens.mode === 'follow') zoom(factor)
        else transform(old.center, next.center, factor)
      }
    }
  })
  function end(e) {
    if (!points.has(e.pointerId)) return
    points.delete(e.pointerId)
    canvas.style.cursor = 'grab'
    if (!moved && e.type === 'pointerup' && !points.size && app.plan()) {
      const target = hitTest(app.plan(), ...xy(e), e.pointerType === 'touch' ? 5 : 0)
      if (target) app.follow(target)
      else if (app.state().lens.mode === 'follow') app.dispatch({ type: 'home' })
    }
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, end)
  return zoom
}
