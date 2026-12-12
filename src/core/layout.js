import { formationMargin } from './formation.js'
import { clamp, hash, sample, smooth } from './math.js'

export function box(x, y, w, h) {
  return { x: x - w / 2, y: y - h / 2, w, h }
}
export function hasPoint(b, x, y, p = 0) {
  return x >= b.x - p && x <= b.x + b.w + p && y >= b.y - p && y <= b.y + b.h + p
}
export function overlaps(a, b, p = 0) {
  return a.x < b.x + b.w + p && a.x + a.w + p > b.x && a.y < b.y + b.h + p && a.y + a.h + p > b.y
}
export function within(b, view, p = 0) {
  return b.x >= p && b.y >= p && b.x + b.w <= view.w - p && b.y + b.h <= view.h - p
}
export function relativeDirection([x, y], view) {
  const angle = Math.atan2(y - view.h / 2, x - view.w / 2)
  return '→↘↓↙←↖↑↗'[(Math.round((angle * 4) / Math.PI) + 8) % 8]
}
function present(x, y, v, p = 0) {
  return x >= -p && y >= -p && x <= v.w + p && y <= v.h + p
}
export function geometry(proj) {
  const { view, k } = proj
  const zoom = k / view.unit,
    ui = clamp(view.unit, 0.82, 1.4)
  const piece = clamp(view.unit, 0.37, 1.58)
  const size = piece * clamp((zoom / 4200) ** 0.69, 0.267, 1.78)
  const detail = smooth(410, 1040, zoom)
  return { ui, piece, zoom, detail, size }
}

// Direction follows travel, including the last heading when a group halts.
export function motion(track, t, proj, side) {
  const here = proj.project(sample(track, t))
  const prior = proj.project(sample(track, t - 0.24))
  const next = proj.project(sample(track, t + 0.09))
  const dx = next[0] - prior[0],
    dy = next[1] - prior[1]
  const speed = Math.hypot(dx, dy) / 0.33
  let facing = side ? -1 : 1
  for (let i = 1; i < track.length && t >= track[i - 1][0]; i++) {
    const delta = track[i][1] - track[i - 1][1]
    if (Math.abs(delta) > 0.0003) facing = Math.sign(delta)
  }
  return { here, speed, flip: facing < 0, moving: speed > 1.8, dx, dy }
}
function formation(u, proj, t, style) {
  const { group: g } = u,
    side = g.side.index
  const m = motion(g.track, t, proj, side)
  const [x, y] = m.here
  const mounted = g.kind !== 'foot'
  const { size, piece, detail } = style
  const cols = Math.round(Math.sqrt(g.weight * (mounted ? 1.24 : 1.95)))
  const rows = Math.ceil(g.weight / cols)
  const dx = (mounted ? 20 : 10.5) * size,
    dy = (mounted ? 14.4 : 9.4) * size
  const w = Math.max(11, cols * dx),
    h = Math.max(7, rows * dy)
  const flag = clamp(size * 0.69, piece * 0.3, piece * 0.84)
  const dir = side ? -1 : 1
  const flagH = flag * (71 + 4 * detail)
  const leader = u.actor
  let rider = null
  if (leader) {
    const step = motion(leader.event.track, t, proj, side)
    const [rx, ry] = step.here
    const z = size * 0.66
    rider = {
      ...leader,
      ...step,
      z,
      x: rx,
      y: ry,
      side,
      id: g.person,
      group: g,
      opacity: leader.opacity * u.opacity * detail,
    }
  }
  return {
    ...u,
    ...m,
    travelX: m.dx,
    travelY: m.dy,
    x,
    y,
    w,
    h,
    dx,
    dy,
    cols,
    rows,
    mounted,
    side,
    dir,
    flag,
    flagH,
    rider,
    turn: dir * (0.071 + 0.034 * hash(g.seed)),
    scale: size,
    detail,
    visible: present(x, y, proj.view),
    real: proj.project(u.focus),
  }
}

// Projected markers cannot literally occupy the same pixels at a shared ford.
// Separate just their screen footprints. Keep original anchors for navigation.
function avoidWidgets(g, blocks, view, style) {
  if (!g.visible) return
  const ex = Math.min(g.w * 0.52 + g.h * 0.051, view.w * 0.165) + 2
  const ey = Math.min(g.h * 0.5 + g.w * 0.05 + 6 * style.size, view.h * 0.15) + 3
  const maxShift = Math.max(22, Math.min(90, view.w * 0.21))
  for (const b of blocks) {
    if (!overlaps(box(g.x, g.y, ex * 2, ey * 2), b)) continue
    const choices = [
      [b.x - ex, g.y],
      [b.x + b.w + ex, g.y],
      [g.x, b.y - ey],
      [g.x, b.y + b.h + ey],
    ]
    let best = Infinity,
      to
    for (const [x, y] of choices) {
      if (!present(x, y, view, -4)) continue
      const dx = x - g.x,
        dy = y - g.y
      const bad = blocks.some((other) => other !== b && hasPoint(other, x, y, 4))
      const cost = dx * dx + dy * dy + (bad ? 100000 : 0)
      if (cost < best) {
        best = cost
        to = [x, y]
      }
    }
    if (to) {
      const [x, y] = g.here
      g.x = x + clamp(to[0] - x, -maxShift, maxShift)
      g.y = y + clamp(to[1] - y, -maxShift, maxShift)
    }
  }
}
function separate(groups, style, view, blocks) {
  const max = style.piece * (36 + 19 * (1 - style.detail))
  for (let pass = 0; pass < 9; pass++) {
    for (let i = 0; i < groups.length; i++) {
      const a = groups[i]
      for (let j = i + 1; j < groups.length; j++) {
        const b = groups[j]
        let rx = a.x - b.x,
          ry = a.y - b.y
        const gap = (5 + 5 * (1 - style.detail)) * style.piece
        const wx = (a.w + b.w) / 2 + gap - Math.abs(rx)
        const wy = (a.h + b.h) / 2 + gap + Math.min(a.flagH, b.flagH) * 0.31 - Math.abs(ry)
        if (wx <= 0 || wy <= 0) continue
        const amount = Math.min(a.opacity, b.opacity)
        const alpha = amount * 0.53
        if (wx < wy * 1.18) {
          const push = (rx < 0 ? -1 : 1) * wx * alpha
          a.x += push
          b.x -= push
        } else {
          const push = (ry < 0 ? -1 : 1) * wy * alpha
          a.y += push
          b.y -= push
        }
      }
    }
    for (const g of groups) {
      const [x, y] = g.here
      g.x = x + clamp(g.x - x, -max, max)
      g.y = y + clamp(g.y - y, -max, max)
      if (g.visible) {
        const px = Math.min(style.piece * 9, view.w / 3)
        g.x = clamp(g.x, px, view.w - px)
        g.y = clamp(g.y, px, view.h - px)
        avoidWidgets(g, blocks, view, style)
      }
    }
  }
}
export function labelKey(m) {
  return m.type + '|' + (m.id || m.name)
}
export function arrange(model, frame, reserved = [], guide = null, seeding = false) {
  const { t, proj, chapter, layers } = frame
  const { view } = proj
  const style = geometry(proj),
    { ui, size, piece, zoom } = style
  const all = frame.units.map((unit) => formation(unit, proj, t, style))
  for (const g of all) {
    const [x, y] = g.real
    g.arrow =
      present(x, y, view) && !reserved.some((b) => hasPoint(b, x, y))
        ? ''
        : relativeDirection(g.real, view)
    g.selected = frame.target?.group.person === g.group.person
  }
  const groups = layers.units
    ? all.filter((g) => g.opacity > 0.001 && present(g.x, g.y, view, formationMargin(g, t)))
    : []
  separate(groups, style, view, reserved)
  if (guide && !seeding)
    for (const g of groups) {
      const offset = guide.get('offset|' + g.group.id)
      if (!offset) continue
      g.x = g.here[0] + offset[0]
      g.y = g.here[1] + offset[1]
    }
  const riders = layers.units
    ? all
        .map((g) => g.rider)
        .filter((r) => r && r.opacity > 0.005 && present(r.x, r.y, view, 120 * size))
    : []
  const obstacles = [...reserved]
  const markers = []
  for (const e of frame.events)
    if (e.kind === 'glow') {
      const [x, y] = proj.project(e.point)
      const z = piece * clamp((zoom / 1175) ** 0.58, 0.44, 2.1)
      obstacles.push(box(x, y - 8 * z, 66 * z, 41 * z))
    }
  const hits = []
  for (const r of riders) {
    r.rect = box(r.x, r.y - 38 * r.z, 80 * r.z, 86 * r.z)
    obstacles.push(r.rect)
    if (r.identified)
      markers.push({
        type: 'leader',
        id: r.id,
        x: r.x,
        y: r.y - 30 * r.z,
        w: 86 * r.z,
        h: 100 * r.z,
        alpha: r.opacity,
        side: r.group.side,
        name: r.group.actor.name,
        rank: 0,
        prefer: r.side ? 1 : -1,
      })
    hits.push({ rect: r.rect, id: r.id, priority: 1 })
  }
  for (const g of groups) {
    const { x, y, w, h, dir, flag, flagH, group } = g
    const top = Math.max(h * 0.58 + 10 * size, flagH)
    g.fx = x + dir * w * 0.19
    g.fy = y - h * 0.085
    g.rect = box(x, y, (w + h * 0.1) * 1.035, h + w * 0.1 + 11 * size)
    g.flagRect = box(g.fx - dir * flag * 18, g.fy - flagH / 2, flag * 42, flagH)
    obstacles.push(g.rect, g.flagRect)
    hits.push(
      { rect: g.rect, id: group.person, priority: 0 },
      { rect: g.flagRect, id: group.person, priority: 1 }
    )
    if (!g.visible || g.opacity < 0.12) continue
    const suffix = (zoom >= 1700 && view.w > 355) || g.rider?.identified ? '部' : ''
    markers.push({
      type: 'group',
      id: group.person,
      x,
      y,
      w: w + size * 9,
      h: h + w * 0.1,
      top: top + h * 0.085,
      alpha: g.opacity,
      side: group.side,
      name: group.actor.name + suffix,
      rank: g.selected ? 0.5 : 1,
      selected: g.selected,
    })
  }
  const convoys = []
  if (layers.units)
    for (const event of frame.events) {
      if (event.kind !== 'convoy') continue
      const m = motion(event.track, t, proj, 0)
      const [x, y] = m.here
      if (!present(x, y, view, 170 * piece)) continue
      const z = piece * clamp((zoom / 1960) ** 0.58, 0.48, 1.75)
      const alpha =
        smooth(event.start, event.start + 0.52, t) * (1 - smooth(event.end - 0.55, event.end, t))
      const w = 78 * z,
        h = 28 * z
      convoys.push({ ...m, x, y, z, event, alpha })
      obstacles.push(box(x, y, w, h))
      if (present(x, y, view) && alpha > 0.05) {
        markers.push({ name: event.title, type: 'convoy', x, y, w, h, top: h * 0.62, rank: 2.1, alpha })
      }
    }
  const towns = []
  const primary = new Set(chapter.places)
  if (layers.places)
    for (const [name, pos] of Object.entries(model.map.places)) {
      const [x, y] = proj.project(pos)
      if (!present(x, y, view, 100 * size)) continue
      const key = primary.has(name)
      const z = piece * clamp(Math.pow(zoom / 3500, 0.55), 0.26, 1.6)
      const citadel = smooth(490, 1160, zoom) * (key ? 1 : 0.53)
      const w = key ? Math.max(ui * 10, z * 68 * citadel) : Math.max(ui * 5, z * 30 * citadel),
        h = key ? Math.max(ui * 10, z * 46 * citadel) : w * 0.65
      const kind = model.map.landmarks?.[name] ?? 'gate'
      const town = { name, x, y, w, h, key, citadel, z, kind }
      towns.push(town)
      const rect = box(x, y - h * 0.32, w, h)
      if (!key && ((view.w < 470 && zoom < 380) || obstacles.some((a) => overlaps(rect, a, 3)))) {
        town.hidden = true
        continue
      }
      obstacles.push(rect)
      if (!present(x, y, view, 0)) continue
      const rank = key ? 2 : 3
      const type = key ? 'town' : 'place'
      markers.push({ name, type, x, y, w, h, top: h * 0.86, rank, alpha: 1 })
    }
  markers.sort((a, b) => a.rank - b.rank)
  const labels = []
  for (const marker of markers) {
    const label = locate(marker, style, view, obstacles, guide?.get(labelKey(marker)), seeding)
    if (!label) continue
    labels.push(label)
    obstacles.push(label.rect)
    if (marker.id) hits.push({ rect: label.rect, id: marker.id, priority: 2 })
  }
  const regions = layers.places
    ? model.map.regions.filter((r) => {
        const [x, y] = proj.project(r.point)
        return present(x, y, view) && !obstacles.some((o) => overlaps(o, box(x, y, 98 * ui, 45 * ui), 3))
      })
    : []
  hits.sort((a, b) => b.priority - a.priority)
  return { style, all, groups, riders, labels, towns, convoys, regions, hits }
}
export function hitTest(layout, x, y, margin = 0) {
  // Exact targets precede touch padding. Broad group rectangles are a
  // fallback only, particularly where two fronts overlap.
  for (const pad of margin > 0 ? [0, margin] : [0]) {
    const hit = layout.hits.find((h) => h.priority > 0 && hasPoint(h.rect, x, y, pad))
    if (hit) return hit.id
    const figure = layout.pickFigure?.(x, y, pad)
    if (figure) return figure
  }
  return layout.hits.find((h) => h.priority === 0 && hasPoint(h.rect, x, y, margin))?.id ?? null
}
function locate(m, style, view, blocked, guide, seeding) {
  const { ui, zoom } = style
  const { type, x, y } = m
  const personal = type === 'leader',
    unit = type === 'group',
    place = type === 'place'
  const font = Math.round(
    (personal ? 17 : unit ? (zoom < 650 ? 13.6 : 14.4) : place || type === 'convoy' ? 13.5 : 17) * ui
  )
  const w = Math.ceil(
    Array.from(m.name).length * font + (place ? 5 : personal ? 27 : unit ? 18 : 14) * ui
  )
  const h = Math.ceil(font + (place ? 6 : personal ? 12 : unit ? 10 : 9) * ui)
  const side = m.prefer || 1
  const top = -((m.top ?? m.h / 2) + h / 2 + 5 * ui)
  const bottom = m.h * (unit ? 0.56 : personal ? 0.62 : 0.3) + h / 2 + 5 * ui
  const d = (m.w + w) * 0.5 + ui * 5
  const choices = personal
    ? [
        [d * side, side < 0 ? top * 0.77 : bottom * 0.85],
        [d * side, 0],
        [0, top],
        [0, bottom],
      ]
    : unit
      ? [
          [0, top],
          [0, bottom],
        ]
      : [
          [0, bottom],
          [0, top],
        ]
  choices.push([d, 0], [-d, 0], [w * 0.5, top], [-w * 0.5, top], [w * 0.6, bottom], [-w * 0.6, bottom])
  if (!place) {
    for (let j = 1; j <= (unit || personal ? 4 : 2); j++) {
      const step = (h + 5 * ui) * j
      choices.push(
        [0, top - step],
        [0, bottom + step],
        [d, -step],
        [-d, -step],
        [d, step],
        [-d, step],
        [d + j * ui * 16, 0],
        [-d - j * ui * 16, 0]
      )
    }
  }
  const pref = choices[0]
  const prior = guide ?? pref
  const tx = x + prior[0],
    ty = y + prior[1]
  const gap = 2.5 * ui
  let best = Infinity,
    winner
  const score = (u, v) => {
    const stay = (u - tx) ** 2 + (v - ty) ** 2
    const initial = (u - x - pref[0]) ** 2 + (v - y - pref[1]) ** 2
    const leash = (u - x) ** 2 + (v - y) ** 2
    const long = Math.max(0, Math.sqrt(leash) - (personal ? Math.max(66 * ui, 1.34 * d) : 2 * d))
    return stay + (seeding ? 0.135 : 0) * initial + (seeding ? 0.27 : 0) * leash + 3 * long * long
  }
  // Push a label to the closest free edge. A small continuous adjustment to
  // one axis costs much less than switching from top to bottom.
  const attempt = (ux, vy, depth = 0) => {
    const snap = place ? (v) => v : Math.round
    const u = snap(clamp(ux, w / 2 + 6, view.w - w / 2 - 6))
    const v = snap(clamp(vy, h / 2 + 6, view.h - h / 2 - 6))
    const cost = score(u, v)
    if (cost >= best) return
    const rect = box(u, v, w, h)
    if (!within(rect, view, 3)) return
    const obstacle = blocked.find((o) => overlaps(rect, o, gap))
    if (!obstacle) {
      best = cost
      winner = { ...m, rect, cx: u, cy: v, font }
    } else if (depth > 0) {
      attempt(obstacle.x - w * 0.5 - gap - 1, v, depth - 1)
      attempt(obstacle.x + obstacle.w + w * 0.5 + gap + 1, v, depth - 1)
      attempt(u, obstacle.y - h * 0.5 - gap - 1, depth - 1)
      attempt(u, obstacle.y + obstacle.h + h * 0.5 + gap + 1, depth - 1)
    }
  }
  if (place) {
    attempt(x, y + bottom)
    return winner ?? null
  }
  attempt(tx, ty, 2)
  if (seeding && guide) attempt(tx * 0.82 + (x + pref[0]) * 0.18, ty * 0.82 + (y + pref[1]) * 0.18, 2)
  if (winner && best < 1) return winner
  for (const [dx, dy] of choices) {
    attempt(x + dx, y + dy)
  }
  if (winner) return winner
  // Only dense portrait views normally reach this pass. Use free space
  // next to an occupied edge, keeping the closest valid candidate.
  if (unit || personal) {
    const ux = new Set([x, w / 2 + 5, view.w - w / 2 - 5]),
      vy = new Set([y, h / 2 + 5, view.h - h / 2 - 5])
    for (const a of blocked) {
      ux.add(a.x - 4 - w / 2)
      ux.add(a.x + a.w + 4 + w / 2)
      vy.add(a.y - 4 - h / 2)
      vy.add(a.y + a.h + 4 + h / 2)
    }
    let best = Infinity,
      choice
    for (const u of ux)
      for (const v of vy) {
        const cost = (u - x) ** 2 + (v - y) ** 2
        if (cost >= best) continue
        const rect = box(Math.round(u), Math.round(v), w, h)
        if (!within(rect, view, 3) || blocked.some((o) => overlaps(rect, o, 2))) continue
        best = cost
        choice = { ...m, rect, cx: Math.round(u), cy: Math.round(v), font }
      }
    if (choice) return choice
  }
  return null
}
