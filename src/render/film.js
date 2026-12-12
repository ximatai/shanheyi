import { brand, motto } from '../brand.js'
import { createRenderer } from './renderer.js'
import { initialState, resolveFrame } from '../core/player.js'
import { scaleBar, viewSize } from '../core/projection.js'
import { clamp, smooth, timeText } from '../core/math.js'
import { path, plate, rect, sans, serif, text } from './brush.js'
import { seal, compass } from '../ui/glyphs.js'
import { hills } from '../ui/landscape.js'

const W = 1920,
  H = 1080,
  SIDE = 392,
  MAP = 930
const ink = '#1b332d',
  muted = '#766749',
  red = '#a23e24',
  paper = '#f7f0df',
  gold = '#ebcc8e'
const index = (i) => String(i + 1).padStart(2, '0')
const view = viewSize(W - SIDE, MAP)
const controls = [
  { x: view.w - 121, y: 12, w: 105, h: 136 },
  { x: 20, y: MAP - 94, w: 185, h: 75 },
]

async function picture(code) {
  const image = new Image()
  image.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(code.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
  await image.decode()
  return image
}
function writing(c, string, x, y, size, color, options = {}) {
  return text(c, string, x, y, size, color, { align: 'left', font: sans, weight: 500, ...options })
}
function stroke(c, x, y, x1, y1, color, width = 1) {
  path(
    c,
    [
      [x, y],
      [x1, y1],
    ],
    null,
    color,
    width
  )
}
function diamond(c, x, y, r, color) {
  path(
    c,
    [
      [x - r, y],
      [x, y - r],
      [x + r, y],
      [x, y + r],
    ],
    color
  )
}

function roster(c, model, plan, paint, art) {
  const base = 377
  const active = model.factions
    .map((f) => plan.all.filter((g) => g.side === f.index))
    .filter((groups) => groups.length)
  const n = plan.all.length
  const dy = Math.min(49, (856 - base - active.length * 43) / Math.max(n, 1))
  const font = clamp(dy * 0.48, 15, 24)
  let y = base
  for (const groups of active) {
    const side = groups[0].group.side
    y += 18
    path(
      c,
      [
        [31, y + 10],
        [31, y - 10],
        [48, y - 8],
        [46, y + 3],
        [31, y + 1],
      ],
      side.color,
      side.color,
      1.2
    )
    writing(c, side.title, 58, y, 20, side.color, { weight: 650 })
    stroke(c, 140, y, 299, y, '#ae986775')
    writing(c, groups.length + ' 部', 354, y, 17, muted, { align: 'right' })
    y += 25
    for (const g of groups) {
      const cy = y + dy * 0.5
      const who = g.group
      rect(c, 32, cy - font * 0.43, 3.7, font * 0.86, side.color)
      writing(c, who.actor.name, 49, cy, font, ink, { font: serif, weight: 700 })
      paint(
        c,
        161,
        cy + Math.min(14, dy * 0.37),
        side.index,
        g.mounted ? 1 : 0,
        Math.min(1, dy / 44) * (g.mounted ? 0.43 : 0.632),
        0,
        false,
        false
      )
      writing(c, who.kind === 'mixed' ? '步骑' : g.mounted ? '骑' : '步', 188, cy, 18, '#4c4d40')
      rect(c, 233, cy - 4, 99, 8, '#d8cfb9')
      rect(c, 233, cy - 4, (99 * who.weight) / model.maxWeight, 8, side.color)
      if (g.arrow) writing(c, g.arrow, 342, cy, 19, side.color, { weight: 700 })
      y += dy
    }
  }
  if (y < 782) {
    const h = Math.min(159, 845 - y)
    c.save()
    c.globalAlpha = 0.61
    c.beginPath()
    c.rect(0, 840 - h, SIDE, h)
    c.clip()
    c.drawImage(art.hills, 0, 840 - 164, SIDE, 164)
    c.restore()
  }
}

function ledger(c, frame, model, plan, paint, art) {
  const { chapter } = frame
  const wash = c.createLinearGradient(0, 0, 0, MAP)
  wash.addColorStop(0, '#fff8e8')
  wash.addColorStop(1, '#f1e7ce')
  rect(c, 0, 0, SIDE, MAP, wash)
  rect(c, 0, 0, SIDE, 89, '#142f2d')
  c.drawImage(art.seal, 31, 14, 61, 61)
  writing(c, [...brand].join(' '), 110, 30, 34, paper, { font: serif, weight: 800 })
  writing(c, motto, 111, 65, 19, gold, { font: serif, weight: 600 })
  rect(c, 0, 89, SIDE, 2, '#bd9f69')
  writing(c, model.title, 30, 142, 52, ink, { font: serif, weight: 800 })
  writing(c, model.era + '   /   ' + model.year, 33, 193, 18, muted)
  stroke(c, 33, 226, 359, 226, '#a1916999')
  plate(c, 33, 258, 44, 42, 2, red)
  text(c, index(chapter.index), 55, 280, 24, paper, { font: 'Georgia,serif', weight: 600 })
  writing(c, chapter.title, 91, 279, 35, ink, { weight: 800, font: serif })
  writing(c, chapter.date, 359, 281, 18, red, { align: 'right', weight: 600 })
  stroke(c, 33, 326, 359, 326, '#aa916468')
  writing(c, '出场部队', 32, 351, 22, ink, { font: serif, weight: 800 })
  writing(c, '兵种', 149, 352, 17, muted)
  writing(c, '相对规模', 233, 352, 17, muted)
  roster(c, model, plan, paint, art)
  stroke(c, 32, 862, 359, 862, '#a48d5b88')
  const note = plan.riders.some((r) => r.identified)
    ? '主将走位与规模均为演绎'
    : '箭头指向画外，规模为示意'
  text(c, note, SIDE / 2, 894, 18, muted, { font: sans, weight: 500 })
  rect(c, SIDE - 2, 0, 2, MAP, '#8f774d')
}
function bearing(c, frame, art) {
  const night = frame.dark > 0.4
  c.drawImage(night ? art.northNight : art.north, W - 111, 25, 85, 105)
  const { km, pixels } = scaleBar(frame.proj, 136)
  const x = SIDE + 35,
    y = MAP - 44
  const ink = night ? '#f8e9bf' : '#25372e'
  plate(c, x - 11, y - 38, pixels + 24, 56, 3, night ? '#172f34bb' : '#fcf2d6bc')
  text(c, '约 ' + km + ' 公里', x + pixels / 2, y - 18, 17, ink, { font: sans, weight: 600 })
  path(
    c,
    [
      [x, y - 3],
      [x, y + 4],
      [x + pixels, y + 4],
      [x + pixels, y - 3],
    ],
    null,
    ink,
    2.2
  )
}
function caption(c, frame, model) {
  const { t, beat, chapter } = frame
  rect(c, 0, MAP, W, H - MAP, '#112c2a')
  rect(c, 0, MAP, W, 1.8, '#c4a56d')
  const alpha = t < 0.5 ? 1 : 0.85 + 0.15 * smooth(beat.at, beat.at + 0.16, t)
  c.save()
  c.globalAlpha = alpha
  diamond(c, 43, MAP + 54, 7, gold)
  writing(c, beat.title, 68, MAP + 54, 35, gold, { font: serif, weight: 700 })
  stroke(c, 264, MAP + 32, 264, MAP + 76, '#dec37980', 1.2)
  const maxWidth = W - 350
  c.font = '550 34px ' + sans
  const size = Math.min(34, Math.floor((34 * maxWidth) / c.measureText(beat.body).width))
  writing(c, beat.body, 307, MAP + 54, size, '#fff4d7', { weight: 550 })
  c.restore()
  writing(c, timeText(t) + '  /  ' + timeText(model.duration), 34, MAP + 118, 21, '#e9d4a8')
  const x0 = 282,
    span = (W - x0 - 35) / model.chapters.length
  for (const ch of model.chapters) {
    const x = x0 + ch.index * span,
      active = ch === chapter
    const elapsed = clamp((t - ch.start) / (ch.end - ch.start))
    rect(c, x + 4, MAP + 93, span - 8, 3, '#48615b')
    if (elapsed) rect(c, x + 4, MAP + 93, (span - 8) * elapsed, 3, active ? '#ffdd91' : '#b79b65')
    if (active) diamond(c, x + 4 + (span - 8) * elapsed, MAP + 94, 6, '#ffdd91')
    text(
      c,
      index(ch.index) + '　' + ch.title,
      x + span / 2,
      MAP + 121,
      20,
      active ? '#ffdf9a' : '#b9c0ae',
      { font: sans, weight: active ? 650 : 450 }
    )
  }
}

export async function mountFilm(root, model, image) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  canvas.id = 'movie'
  const c = canvas.getContext('2d', { alpha: false })
  const engine = createRenderer(model, image)
  const [logo, north, northNight, ranges] = await Promise.all([
    picture(seal),
    picture(compass.replaceAll('currentColor', ink)),
    picture(compass.replaceAll('currentColor', paper)),
    picture(hills),
  ])
  const art = { seal: logo, north, northNight, hills: ranges }
  const state = initialState()
  function draw(time) {
    const frame = resolveFrame(model, { ...state, time }, view)
    c.save()
    c.translate(SIDE, 0)
    const plan = engine.draw(c, frame, controls)
    c.restore()
    c.save()
    c.lineJoin = 'round'
    c.lineCap = 'round'
    ledger(c, frame, model, plan, engine.paint, art)
    bearing(c, frame, art)
    caption(c, frame, model)
    c.restore()
    return frame.t
  }
  root.replaceChildren(canvas)
  root.classList.add('film')
  draw(0)
  window.ShanheFilm = Object.freeze({
    draw,
    duration: model.duration,
    width: W,
    height: H,
    chapters: model.chapters.map(({ start, end, title }) => ({ start, end, title })),
    subtitles: model.beats.map(({ at, end, body }) => ({ start: at, end, body })),
  })
  root.dataset.ready = 'true'
}
