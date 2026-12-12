import { clamp } from '../core/math.js'
import { oval, rect, text, path, plate, shade, sans, serif } from './brush.js'

function drawLabel(c, m, ui, night, links) {
  const { type, cx, cy, x, y, font, name, rect: b, side } = m
  const leader = type === 'leader',
    town = type === 'town',
    place = type === 'place'
  const edge = leader || m.selected ? '#ffd780' : '#fff2cc'
  let fill = type === 'convoy' ? '#775431' : (side?.color ?? '#263932')
  const ink = night ? '#fff1ca' : '#253127'
  const halo = night ? '#172b38ee' : '#f4e4bed9'
  c.save()
  c.globalAlpha = m.alpha
  const corner = clamp(2.8 * ui, 2, 5)
  if (place && links) {
    c.restore()
    return
  }
  if (place) {
    text(c, name, cx, cy + 0.45, font, ink, { font: sans, halo, weight: 500, outline: 3.2 * ui })
    c.restore()
    return
  }
  const dist = Math.hypot(cx - x, cy - y)
  const away = Math.abs(cx - x) > 4 * ui || dist > (m.top || m.h / 2) + b.h / 2 + 11 * ui || leader
  if (away && links) {
    const a = clamp(Math.max(Math.abs((m.w * 0.39) / (cx - x || 0.001)), 0.001))
    const k = Math.min(a, Math.abs((m.h * 0.36) / (cy - y || 0.001)), 0.68)
    const dx = x + (cx - x) * k,
      dy = y + (cy - y) * k
    const link = [
      [dx, dy],
      [cx, cy],
    ]
    path(c, link, null, '#f7e7bece', 2.8 * ui)
    path(c, link, null, shade(fill, -19), 1.1 * ui)
    if (leader) oval(c, dx, dy, 2 * ui, 2 * ui, edge)
  }
  if (links) {
    c.restore()
    return
  }
  plate(c, b.x + 0.55, b.y + 1.45 * ui, b.w, b.h, corner, '#39260f59')
  if (leader) {
    plate(c, b.x - 1, b.y - 1, b.w + 2, b.h + 2, corner + 1, shade(fill, -30), '#6a431c', 0.9 * ui)
    plate(c, b.x, b.y, b.w, b.h, corner, fill, '#ffdd90', 1.9 * ui)
    const d = 2.45 * ui
    for (let v of [b.x + 7.2 * ui, b.x + b.w - 7.2 * ui]) {
      path(
        c,
        [
          [v, cy - d],
          [v + d, cy],
          [v, cy + d],
          [v - d, cy],
        ],
        '#ffe395'
      )
    }
  } else if (town) {
    plate(c, b.x, b.y, b.w, b.h, corner, night ? '#f1dbac' : '#263b33', '#ead7a2', ui)
    if (!night) rect(c, b.x + 3 * ui, b.y + 3 * ui, 1.25 * ui, b.h - 6 * ui, '#d9bc78')
  } else {
    plate(c, b.x, b.y, b.w, b.h, corner, fill, edge, m.selected ? 2.1 * ui : ui)
    if (m.selected)
      plate(c, b.x - 2.8, b.y - 2.8, b.w + 5.6, b.h + 5.6, corner + 1, null, side.color, 1.2)
  }
  text(c, name, cx + (town ? 0.45 : 0), cy + 0.52 * ui, font, night && town ? '#192b27' : '#fff2d6', {
    font: leader || town ? serif : sans,
    weight: leader || town ? 700 : 550,
  })
  c.restore()
}

export function labels(c, frame, plan) {
  const { ui } = plan.style
  const night = frame.dark > 0.42
  for (const r of plan.regions) {
    const water = r.kind === 'water'
    c.save()
    c.translate(...frame.proj.project(r.point))
    c.rotate(r.angle)
    c.globalAlpha = (r.alpha ?? 1) * (water ? 0.92 : 0.76)
    text(c, r.name, 0, 0, ui * (water ? 19 : 26), night ? '#e0d7b3' : water ? '#244e53' : '#4b452e', {
      halo: night ? '#0a2431a1' : '#f4dfb996',
      outline: 3 * ui,
    })
    c.restore()
  }
  for (const links of [true, false]) for (const m of plan.labels) drawLabel(c, m, ui, night, links)
}
