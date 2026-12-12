import { before, clamp, fade, mix, sample, smooth } from './math.js'

// Half-open intervals switch together at a boundary. The film's last visible
// frame is held at duration, including its roster, rather than returning blank.
export function activeAt(span, t, end) {
  return t >= span.start && (t < span.end || (span.end === end && t === end))
}
export function actorAt(event, t) {
  if (!event || t < event.start || t >= event.end) return null
  const [a, b] = event.focus
  const f = smooth(event.start, a, t) * (b === event.end ? 1 : 1 - smooth(b, event.end, t))
  return {
    event,
    point: sample(event.track, t),
    opacity: fade(event.start, event.end, t, 0.82),
    focus: f,
    identified: t >= a && t < b,
  }
}
export function unitAt(group, t) {
  const point = sample(group.track, t)
  const actor = actorAt(group.leader, t)
  const focus = actor ? point.map((x, i) => mix(x, actor.point[i], actor.focus)) : point
  return {
    group,
    point,
    actor,
    focus,
    opacity: Math.min(
      group.enter ? smooth(group.start, group.start + 0.56, t) : 1,
      group.exit ? 1 - smooth(group.end - 0.62, group.end, t) : 1
    ),
    turnover: Math.min(
      group.changedRole ? smooth(group.start, group.start + 0.46, t) : 1,
      group.aboutToChange ? 1 - smooth(group.end - 0.45, group.end, t) : 1
    ),
    switched: group.changedSide ? 1 - smooth(group.start, group.start + 1.3, t) : 0,
    spread: group.disperse ? smooth(...group.disperse, t) : 0,
    tilt: group.tilt ? smooth(...group.tilt, t) : 0,
  }
}
export function frameAt(model, time) {
  const t = clamp(time, 0, model.duration)
  const beat = model.beats[before(model.beats, t, (b) => b.at)]
  const chapter = model.chapters[beat.chapter]
  const units = model.groups
    .filter((g) => activeAt(g, t, model.duration))
    .map((g) => unitAt(g, t))
    .sort(
      (a, b) =>
        a.group.side.index - b.group.side.index ||
        b.group.weight - a.group.weight ||
        a.group.id.localeCompare(b.group.id)
    )
  const events = model.features.filter((f) => activeAt(f, t, model.duration))
  return {
    t,
    beat,
    chapter,
    units,
    events,
    dark: sample(model.light, t)[0],
    camera: sample(model.shots, t),
  }
}
