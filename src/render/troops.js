import { encounterAt, formationMembers } from '../core/formation.js'
import { paintedAt } from './sprites.js'
import { clamp, hash, sample, smooth } from '../core/math.js'
import { light, oval, path, rect, shade, text } from './brush.js'

function flag(c, g, t) {
  const { group, fx, fy, dir, flag, tilt, spread, opacity } = g
  const { side, actor } = group
  const width = 41
  c.save()
  c.globalAlpha = opacity
  c.translate(fx, fy)
  c.rotate((tilt * 1.28 + spread * 0.16) * dir)
  c.scale(flag, flag)
  c.lineCap = 'round'
  path(
    c,
    [
      [1, 0],
      [1, -73],
    ],
    null,
    '#fff3cbad',
    4.65
  )
  path(
    c,
    [
      [0, 0],
      [0, -74],
    ],
    null,
    '#563421',
    2.75
  )
  oval(c, 0, -74, 3.1, 3.1, '#633a20')
  oval(c, 0, -74.45, 2.2, 2.3, '#f8d679')
  c.save()
  c.scale(-dir, 1)
  const f = (i) => Math.sin(i * 0.119 - t * 3.75 + (group.seed % 29)) * i * 0.082
  const top = Array.from({ length: 12 }, (_, j) => [(j * width) / 11, -70 + f((j * width) / 11)])
  const low = top.map(([x, y]) => [x, y + 36])
  const col = c.createLinearGradient(0, 0, width, 0)
  col.addColorStop(0, shade(side.color, -34))
  col.addColorStop(0.38, shade(side.color, 15))
  col.addColorStop(0.78, side.color)
  col.addColorStop(1, shade(side.color, -25))
  path(c, [...top, ...low.slice().reverse()], col, '#59371f', 1.5)
  path(c, top, null, '#fbd589', 1.3)
  path(c, low, null, '#fbd589', 1.2)
  path(c, [top[11], low[11]], null, '#f1c26f', 2)
  for (let y of [-69, -37]) {
    const w = f(44)
    path(
      c,
      [
        [40, y + w],
        [47, y + w - 1],
        [54, y + w * 1.6 + 3],
        [47, y + w + 3],
        [40, y + w + 4],
      ],
      side.color
    )
  }
  c.restore()
  text(c, actor.flag, -dir * 20, -51 + f(21) * 0.65, 25, '#fff3cd', { weight: 800 })
  c.restore()
}
function trail(c, g, frame, style) {
  const { proj, t, dark } = frame,
    { ui, zoom } = style
  if (zoom > 2900 || t < g.group.start + 0.1 || g.opacity <= 0.01) return
  const pts = []
  for (let i = 0; i <= 20; i++)
    pts.push(proj.project(sample(g.group.track, Math.max(g.group.start, t - 3.15 + i * 0.1575))))
  const length = Math.hypot(pts[0][0] - g.here[0], pts[0][1] - g.here[1])
  if (length < 6) return
  c.save()
  c.globalAlpha = g.opacity * smooth(6, 24, length) * (1 - smooth(1250, 2900, zoom)) * 0.72
  path(c, pts, null, dark > 0.3 ? '#f9dfb68c' : '#fff2c8ef', 3.4 * ui)
  c.setLineDash([7 * ui, 4 * ui])
  c.lineDashOffset = -t * 8
  path(c, pts, null, dark > 0.35 ? shade(g.group.side.color, 79) : g.group.side.color, 2 * ui)
  c.restore()
}
export function routes(c, frame, plan) {
  if (frame.layers.trails && frame.layers.units) {
    for (const g of plan.all) trail(c, g, frame, plan.style)
  }
}
function distanceMark(c, g) {
  const { x, y, w, h, group, opacity, detail, turn } = g
  if (detail > 0.995) return
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.globalAlpha = opacity * (1 - detail) * g.turnover
  const a = group.side.color
  const rows = clamp(Math.round(g.rows * 0.67), 3, 12)
  const cols = clamp(g.cols, 2, 22)
  const height = h / rows,
    width = w / cols
  rect(c, -w * 0.5 - 1, -h * 0.5 - 1, w + 2, h + 2, '#faecc69c')
  rect(c, -w * 0.5 + 1, -h * 0.5 + 1, w, h, '#50331748')
  for (let i = 0; i < rows; i++) {
    if (h < 17) rect(c, -w * 0.5, -h * 0.5 + i * height, w, height * 0.8, i % 2 ? a : shade(a, -14))
    else
      for (let j = 0; j < cols; j++) {
        const px = -w * 0.5 + j * width,
          py = -h * 0.5 + i * height
        rect(c, px, py, Math.max(width * 0.8, 1), Math.max(height * 0.78, 1), i % 2 ? a : shade(a, -12))
        if (height > 4) rect(c, px, py, width * 0.62, 1, shade(a, 52))
      }
  }
  c.restore()
}
function dust(c, g, t, dark) {
  if (g.detail < 0.3 || g.speed < 4 || dark > 0.42) return
  const { w, h, scale, group, opacity, travelX: dx, travelY: dy } = g
  const a =
    opacity * smooth(4, 40, g.speed) * smooth(0.3, 0.72, g.detail) * (1 - smooth(0.2, 0.42, dark))
  const len = Math.hypot(dx, dy) || 1
  for (let i = 0; i < 14; i++) {
    const f = (t * 0.82 + hash(group.seed + i) * 10) % 1
    const u = g.x + (hash(group.seed + i * 83) - 0.5) * w - ((0.45 * w + 23 * scale * f) * dx) / len
    const v = g.y + (hash(group.seed - i * 217) - 0.5) * h - ((0.5 * h + 16 * scale * f) * dy) / len
    c.globalAlpha = a * smooth(0, 0.17, f) * (1 - f) * 0.2
    oval(c, u, v, (6 + f * 12) * scale, (3 + f * 7) * scale, '#eed6a4')
  }
  c.globalAlpha = 1
}
export function visibleMembers(plan, frame) {
  const list = []
  const { w, h } = frame.proj.view
  for (const g of plan.groups) {
    if (g.detail <= 0.001) continue
    for (const p of formationMembers(g, frame.t, frame.proj)) {
      const { x, y, z } = p
      if (x < -48 * z || x > w + 48 * z || y < -6 * z || y > h + 94 * z) continue
      p.id = g.group.person
      list.push(p)
    }
  }
  return list
}
// The last painted body is on top. Use the same list as the renderer.
export function pickFigure(bodies, x, y, margin = 0) {
  for (let i = bodies.length - 1; i >= 0; i--) {
    const p = bodies[i]
    if (!p.id || p.alpha <= 0.35) continue
    if (!margin && p.image) {
      if (paintedAt(p, x, y)) return p.id
    } else if (
      Math.abs(p.x - x) <= (p.kind ? 35 : 14) * p.z + margin &&
      Math.abs(p.y - 28 * p.z - y) <= 26 * p.z + margin
    )
      return p.id
  }
  return null
}
// A short-lived veil of dust follows the contact line, beneath both sides.
function contactDust(c, frame, plan) {
  const { t } = frame
  for (const g of plan.groups) {
    if (g.side !== 0 || g.detail < 0.01) continue
    const e = encounterAt(g.group, t)
    if (!e) continue
    const other = plan.groups.find((h) => h.group.track === e.other)
    if (!other) continue
    const x = (other.here[0] + g.here[0]) / 2,
      y = (other.here[1] + g.here[1]) / 2
    const theta = Math.atan2(other.y - g.y, other.x - g.x)
    const level =
      smooth(Math.max(e.start, e.meet - 0.4), e.meet, t) * (1 - smooth(e.release, e.end, t)) * g.detail
    c.save()
    c.translate(x, y)
    c.scale(g.scale, g.scale)
    c.rotate(theta)
    for (let i = 0; i < 24; i++) {
      const seed = g.group.seed + i * 713
      const f = (t * 1.24 + hash(seed)) % 1
      const u = (hash(seed + 2) - 0.5) * (30 + f * 52)
      const v = (hash(seed + 4) - 0.5) * 89 - f * 9
      c.globalAlpha = level * Math.sin(Math.PI * f) * 0.24
      oval(c, u, v, 9 + f * 17, 6 + f * 10, i % 2 ? '#b98750' : '#f7dfaa')
    }
    c.restore()
  }
}
function personal(c, list, r, frame) {
  const { t, proj } = frame
  const { x, y, z, event, opacity, side, moving, flip } = r
  const [a, b] = event.focus
  const emphasis =
    opacity * smooth(a - 0.45, a + 0.2, t) * (b === event.end ? 1 : 1 - smooth(b - 0.3, b + 0.5, t))
  if (emphasis > 0.001) {
    c.save()
    c.globalAlpha = emphasis
    c.fillStyle = r.group.side.color + '6c'
    c.lineWidth = 2.7 * z
    c.strokeStyle = '#fff3c7'
    c.beginPath()
    c.ellipse(x, y, 49 * z, 14 * z, 0, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.restore()
    for (let j = 0; j < event.escort; j++) {
      const [u, v] = proj.project(sample(event.track, t - 0.89 - j * 0.33))
      const ox = (j % 2 ? 8 : -13) * z,
        oy = (j % 2 ? 24 : 44) * z
      list.push({
        x: u + ox,
        y: v + oy,
        side,
        kind: 1,
        z: z * 0.49,
        t: t + j * 0.12,
        moving,
        flip,
        variant: j % 2,
        alpha: emphasis * (1 - smooth(a + (b - a) * 0.34, a + (b - a) * 0.48, t)),
      })
    }
  }
  list.push({ x, y, side, kind: 2, z, t, moving, flip, variant: 0, alpha: opacity })
}
function selected(c, g, style, t) {
  if (!g.selected) return
  const { x, y, w, h } = g
  c.save()
  c.lineWidth = 2 * style.ui
  c.strokeStyle = '#fff0be'
  c.fillStyle = '#fff3c32e'
  c.beginPath()
  c.ellipse(x, y, w * 0.62 + 7, h * 0.67 + 8, g.turn, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  c.setLineDash([10, 6])
  c.lineDashOffset = -t * 8
  c.strokeStyle = g.group.side.color
  c.stroke()
  c.restore()
}
export function drawTroops(c, frame, plan, sprites) {
  const { t, proj, dark } = frame
  const bodies = visibleMembers(plan, frame)
  contactDust(c, frame, plan)
  // A short pulse marks the scripted meeting. Its centre comes directly
  // from the two projected rider positions, even when the view is dragged.
  for (const event of frame.events) {
    if (event.kind !== 'meeting') continue
    const [a, b] = event.members.map((id) => plan.riders.find((r) => r.id === id))
    if (!a || !b) continue
    const phase = clamp((t - event.start) / (event.end - event.start))
    const midX = (a.x + b.x) / 2,
      midY = (a.y + b.y) / 2
    const radius = (24 + phase * 68) * plan.style.size
    c.save()
    c.globalAlpha = Math.sin(phase * Math.PI) * 0.81
    light(c, midX, midY - 22 * plan.style.size, radius * 1.55, [
      [0, '#fff9ce'],
      [0.55, '#ffdf7fcb'],
      [1, '#ffda8500'],
    ])
    c.beginPath()
    c.strokeStyle = '#fff4c8'
    c.lineWidth = 2.2 * plan.style.size
    c.ellipse(midX, midY, radius, radius * 0.35, 0, 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }
  for (const g of plan.groups) {
    if (Math.hypot(g.x - g.here[0], g.y - g.here[1]) > 9 * plan.style.ui) {
      c.globalAlpha = g.opacity * 0.65
      path(c, [g.here, [g.x, g.y]], null, g.group.side.color, 1.2)
      oval(c, ...g.here, 2.9, 2.9, g.group.side.color)
      c.globalAlpha = 1
    }
    dust(c, g, t, dark)
    selected(c, g, plan.style, t)
    if (g.switched) {
      c.save()
      c.globalAlpha = g.switched
      c.lineWidth = 2.4 * plan.style.ui
      c.strokeStyle = '#ffefb5'
      c.beginPath()
      const r = (1 - g.switched) * 29 * plan.style.ui
      c.ellipse(g.x, g.y, g.w * 0.59 + r, g.h * 0.62 + r * 0.65, g.turn, 0, Math.PI * 2)
      c.stroke()
      c.restore()
    }
    distanceMark(c, g)
  }
  for (const r of plan.riders) personal(c, bodies, r, frame)
  bodies.sort((a, b) => a.y - b.y)
  plan.pickFigure = (x, y, pad) => pickFigure(bodies, x, y, pad)
  const { a, b } = c.getTransform()
  const density = Math.hypot(a, b)
  for (const p of bodies) {
    c.globalAlpha = p.alpha
    p.image = sprites.paint(c, p.x, p.y, p.side, p.kind, p.z, p.t, p.moving, p.flip, p.variant, density)
  }
  c.globalAlpha = 1
  for (const g of plan.groups) flag(c, g, t)
}
