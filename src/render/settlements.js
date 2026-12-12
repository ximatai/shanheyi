import { clamp, hash, smooth, sample } from '../core/math.js'
import { sheet, rect, oval, shape, path, light, shade } from './brush.js'

function roof(c, x, y, w, h) {
  c.save()
  c.translate(x, y)
  c.scale(w / 40, h / 12)
  shape(
    c,
    'M-22 -4 Q-16 -1 -7 -10 L-9 -12 Q0 -11 9 -12 L7 -10 Q14 -2 22 -4 L18 -1 L16 0 L-16 0 Z',
    '#213832',
    '#513f2b',
    0.64
  )
  path(
    c,
    [
      [-21, -4],
      [-15, -3],
      [-6, -10],
      [4, -10],
      [-4, -5],
      [-11, -2],
    ],
    '#496156'
  )
  for (let j = -3; j <= 3; j++)
    path(
      c,
      [
        [j * 1.9, -10],
        [j * 4.9, -2],
      ],
      null,
      '#cda96189',
      0.62
    )
  shape(c, 'M-22 -4 Q-12 -1 0 -2 Q12 -1 22 -4', null, '#d9b87b', 1.07)
  path(
    c,
    [
      [-9, -12],
      [-6, -11],
      [6, -11],
      [9, -12],
    ],
    null,
    '#2c3027',
    1.2
  )
  rect(c, -16, 0, 32, 1.55, '#462f20')
  c.restore()
}
function watch(c, x, y, z) {
  c.save()
  c.translate(x, y)
  c.scale(z, z)
  rect(c, -9, -9, 18, 10, '#84492e')
  rect(c, -8, -6, 16, 6, '#3e3024')
  for (let j = 0; j < 4; j++) rect(c, -8 + j * 5, -7, 1, 6, '#d1a56b')
  roof(c, 0, -7, 23, 6)
  c.restore()
}
function makeGate() {
  const c = sheet(108, 86, 3)
  c.translate(53, 68)
  oval(c, 3, 4, 43, 8, '#342a164a')
  oval(c, -1, 3, 37, 5, '#3f2e1945')
  path(
    c,
    [
      [31, 5],
      [42, -4],
      [42, -15],
      [31, -7],
    ],
    '#584b36',
    '#44351e',
    0.6
  )
  rect(c, -34, -11, 68, 15, '#886744')
  rect(c, -33, -9, 66, 10, '#b49461')
  rect(c, -33, 0, 66, 4, '#6d5035')
  path(
    c,
    [
      [-34, -11],
      [-24, -17],
      [40, -17],
      [34, -11],
    ],
    '#d6bc84'
  )
  for (let j = 0; j < 7; j++) {
    const a = j * 10
    rect(c, a - 34, -14, 5.6, 4.5, '#a4865e')
    rect(c, a - 34, -14, 5.6, 1.4, '#e5c695')
  }
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 10; i++)
      rect(c, -33 + i * 6.6 + (j % 2) * 3, -8 + j * 2.45, 5, 0.57, '#63483272')
  }
  rect(c, -16, -19, 32, 23, '#744029')
  rect(c, -14, -18, 28, 22, '#af6035')
  rect(c, -11, -14, 22, 18, '#6e3624')
  shape(c, 'M-7 4 L-7 -3 Q-7 -10 0 -10 Q7 -10 7 -3 L7 4 Z', '#251e19', '#d2a16c', 1)
  path(
    c,
    [
      [-7, 4],
      [-3, 0],
      [3, 0],
      [6, 4],
    ],
    '#a57a4c'
  )
  for (let x of [-13, 12]) rect(c, x, -16, 1, 20, '#d99f62')
  rect(c, -10, -28, 20, 9, '#4f2a1d')
  for (let j = 0; j < 5; j++) rect(c, -9 + 4.3 * j, -27, 1.2, 8, '#e4af65')
  roof(c, 0, -26, 31, 10)
  roof(c, 0, -16, 44, 11)
  rect(c, -4, -16, 8, 4, '#25352a')
  rect(c, -2, -14, 4, 0.7, '#e5c06e')
  watch(c, -28, -13, 0.74)
  watch(c, 29, -13, 0.74)
  return c.canvas
}
function granary() {
  const c = sheet(108, 86, 3)
  c.translate(53, 68)
  oval(c, 1, 3, 43, 9, '#4b32194f')
  const silo = (x, y, k) => {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    for (const u of [-11, -4, 4, 11]) rect(c, u, -5, 2.4, 7, '#502d1c')
    shape(c, 'M-14 -19 L-13 -3 Q0 1 13 -3 L14 -19 Z', '#bf8c4d', '#664329', 1)
    for (let i = -11; i < 14; i += 4) rect(c, i, -18, 1.3, 15, '#764426c0')
    for (let y of [-14, -6]) shape(c, 'M-13 ' + y + ' q12 3 26 0', null, '#71432b', 1.9)
    shape(c, 'M-18 -19 Q-9 -24 0 -34 Q9 -22 18 -19 Q1 -13 -18 -19Z', '#c29854', '#78522a', 1.1)
    shape(c, 'M-18 -19 Q-9 -24 0 -34 L-5 -18Z', '#edcc82')
    shape(c, 'M1 -33 18 -19 8 -18Z', '#8d602f')
    for (let i = -15; i < 16; i += 3)
      path(
        c,
        [
          [i * 0.26, -29],
          [i, -18],
        ],
        null,
        '#f8dd934d',
        0.94
      )
    rect(c, -2, -13, 5.5, 5.5, '#4c321f')
    c.restore()
  }
  silo(1, -14, 0.98)
  silo(-22, 3, 1.06)
  silo(18, 4, 1.14)
  path(
    c,
    [
      [-1, 4],
      [-3, -37],
    ],
    null,
    '#50331e',
    1.6
  )
  path(
    c,
    [
      [-3, -36],
      [12, -33],
      [-2, -29],
    ],
    '#973b26'
  )
  return c.canvas
}
function ford() {
  const c = sheet(108, 86, 3)
  c.translate(54, 64)
  oval(c, 0, 1, 43, 9, '#5b989786', -0.13)
  oval(c, -8, 4, 36, 2, '#f6f3d095', -0.06)
  shape(c, 'M-31 -4 Q-18 0 22 -6 L32 -10 L24 0 Q0 7 -24 1 Z', '#725132', '#442d1c', 1.4)
  shape(c, 'M-18 -3 L-17 -11 Q-14 -17 -6 -17 L9 -18 Q15 -17 15 -5 Z', '#d8aa60', '#67432a', 1.3)
  shape(c, 'M-18 -3 L-16 -11 Q-11 -16 -7 -11 L-6 -3Z', '#593e2c')
  for (let j = 0; j < 4; j++)
    path(
      c,
      [
        [-7 + 5 * j, -16],
        [-5 + 5 * j, -5],
      ],
      null,
      '#906431',
      1
    )
  path(
    c,
    [
      [19, -6],
      [16, -32],
    ],
    null,
    '#453122',
    2
  )
  path(
    c,
    [
      [16, -32],
      [32, -28],
      [17, -24],
    ],
    '#a3462a'
  )
  path(
    c,
    [
      [-37, 7],
      [-32, 6],
      [-29, -22],
    ],
    null,
    '#64432b',
    2.6
  )
  shape(c, 'M-38 -14L-34 -25 -19 -22 -22 -13Z', '#8d5932', '#51321d', 1)
  return c.canvas
}
function tent(color) {
  const c = sheet(39, 30, 2.35)
  c.translate(18, 22)
  oval(c, 3, 1, 16, 4.3, '#2f29165a')
  path(
    c,
    [
      [-13, -5],
      [-11, 1],
      [5, 3],
      [14, 0],
      [13, -5],
    ],
    '#eac991',
    '#705440',
    0.7
  )
  path(
    c,
    [
      [5, 3],
      [14, 0],
      [13, -6],
      [4, -6],
    ],
    '#9d7143'
  )
  path(
    c,
    [
      [-15, -5],
      [-6, -14],
      [6, -16],
      [15, -5],
      [4, -2],
    ],
    '#b59968',
    '#513820',
    0.85
  )
  path(
    c,
    [
      [-15, -5],
      [-6, -14],
      [4, -2],
    ],
    '#f4dca6'
  )
  path(
    c,
    [
      [-15, -5],
      [-6, -14],
      [3, -3],
    ],
    null,
    color,
    1.7
  )
  path(
    c,
    [
      [-5, -14],
      [6, -16],
      [15, -6],
    ],
    null,
    shade(color, -12),
    1.8
  )
  path(
    c,
    [
      [-9, 1],
      [-6, -7],
      [-2, 2],
    ],
    '#4b3420'
  )
  rect(c, -6.4, -18, 1, 4, '#654528')
  path(
    c,
    [
      [-6, -18],
      [0.5, -17],
      [-6, -15],
    ],
    color
  )
  return c.canvas
}
function wagon() {
  const c = sheet(54, 38, 2.4)
  c.translate(27, 25)
  oval(c, -1, 5, 24, 4, '#2d200e51')
  rect(c, -8, -1, 25, 2, '#4f3220')
  path(
    c,
    [
      [-16, -13],
      [5, -13],
      [4, 0],
      [-15, 0],
    ],
    '#82522c',
    '#3f291b',
    1.1
  )
  shape(c, 'M-16 -10 L-16 -14 Q-14 -21 -9 -21 L3 -21 Q8 -20 7 -12 L6 -9 Z', '#f4deb1', '#5a4023', 1.2)
  for (let i = 0; i < 3; i++) shape(c, 'M' + (-13 + 7 * i) + ' -10 q-1 -8 3 -10', null, '#a98858', 1.2)
  for (let i = 0; i < 3; i++) rect(c, -15, -9 + i * 3, 20, 0.8, '#d7ac67')
  oval(c, -5, 1, 6.5, 6.5, '#3b2b1c')
  oval(c, -5, 1, 4.6, 4.6, '#c59557')
  for (let j = -1; j < 2; j++) {
    path(
      c,
      [
        [-5 + j * 3, -2.8],
        [-5 - j * 3, 4.8],
      ],
      null,
      '#49331e',
      1.1
    )
  }
  path(
    c,
    [
      [-10, 1],
      [0, 1],
    ],
    null,
    '#49331e',
    1.3
  )
  path(
    c,
    [
      [11, 4],
      [15, -6],
      [18, 3],
    ],
    null,
    '#31281d',
    2.4
  )
  shape(c, 'M13 -12 L18 -12 L18 -3 L10 -3 Z', '#786747', '#443121', 1)
  oval(c, 16, -13.5, 2.9, 3.4, '#d79b62')
  path(
    c,
    [
      [10, -15],
      [15, -20],
      [21, -15],
    ],
    '#dbb36b',
    '#513e24',
    1
  )
  return c.canvas
}
function makeFires() {
  const c = sheet(128)
  light(c, 64, 64, 64, [
    [0, '#fffbd9'],
    [0.06, '#ffda7e'],
    [0.24, '#ff891998'],
    [0.52, '#ff6e1345'],
    [1, '#ff521100'],
  ])
  return c.canvas
}
function embers(c, event, frame, style, flame) {
  const { proj, t } = frame
  const [x, y] = proj.project(event.point)
  const { piece, zoom } = style
  const z = piece * clamp((zoom / 1175) ** 0.58, 0.44, 2.1)
  const a = smooth(event.start, event.start + 1.05, t) * (1 - smooth(event.end - 1, event.end, t))
  if (x < -250 * z || x > proj.view.w + 250 * z || y < -100 * z || y > proj.view.h + 200 * z) return
  c.save()
  c.globalAlpha = a
  c.translate(x, y)
  c.scale(z, z)
  c.globalCompositeOperation = 'screen'
  light(c, 0, -9, 127, [
    [0, '#ffbb49ef'],
    [0.21, '#ff720ed1'],
    [0.66, '#fa5a1b43'],
    [1, '#ff581000'],
  ])
  for (let i = 0; i < 8; i++) {
    const u = hash(i + 314) * 68 - 32,
      v = hash(i + 987) * 19 - 8
    const h = 28 + Math.sin(t * 4 + i * 7) * 12
    c.drawImage(flame, u - h, v - 1.22 * h, h * 2, h * 2)
  }
  for (let i = 0; i < 76; i++) {
    const age = (t * mixRate(i) + hash(i * 3 + 19)) % 1
    const u = hash(i * 7 + 583) * 68 - 32 + 12 * age * age + Math.sin(age * 6 + i) * 4
    const v = hash(i * 11 + 72) * 18 - 6 - age * (30 + hash(731 + i) * 65)
    c.globalAlpha = (1 - age) * a
    oval(c, u, v, (1 - age) * 2.4 + 0.35, (1 - age) * 3.9 + 1, i % 2 ? '#ff850e' : '#ffdb71', 0.2)
  }
  c.restore()
}
const mixRate = (i) => 0.24 + 0.69 * hash(i * 19 + 63)
export function createSettlements(model) {
  const marks = { gate: makeGate(), ford: ford(), granary: granary() }
  const flame = makeFires(),
    cart = wagon()
  const tents = model.factions.map((s) => tent(s.color))
  return function settlements(c, frame, plan) {
    const { proj, t, dark, events } = frame
    const { style, towns } = plan
    const { ui, zoom, piece } = style
    for (const town of towns) {
      if (town.hidden) continue
      const { x, y, citadel, key, z } = town
      if (citadel < 0.999) {
        c.globalAlpha = (town.alpha ?? 1) * (1 - citadel)
        if (key) {
          oval(c, x, y, 8.2 * ui, 8.2 * ui, '#fff1c887')
          oval(c, x, y, 5.25 * ui, 5.25 * ui, '#523e29')
        }
        oval(c, x, y, (key ? 3.6 : 3.4) * ui, (key ? 3.6 : 3.4) * ui, key ? '#ffdda0' : '#263731')
        oval(c, x, y, (key ? 1.75 : 1.55) * ui, (key ? 1.75 : 1.55) * ui, key ? '#794521' : '#fff0c2')
      }
      if (citadel > 0.01) {
        const a = z * (key ? 1 : 0.48)
        c.globalAlpha = (town.alpha ?? 1) * citadel
        c.drawImage(marks[town.kind], x - 53 * a, y - 68 * a, 108 * a, 86 * a)
        if (dark > 0.08) {
          c.globalAlpha *= smooth(0.08, 0.4, dark)
          c.drawImage(flame, x - 21 * a, y - 26 * a, 42 * a, 42 * a)
        }
      }
      c.globalAlpha = 1
    }
    for (const q of plan.convoys) {
      const { z, alpha, event, flip } = q
      c.save()
      c.globalAlpha = alpha
      for (let j = -1; j <= 1; j++) {
        const [u, v] = proj.project(sample(event.track, t - j * 0.09))
        const x = q.x + clamp(u - q.x, -10 * z, 10 * z) + j * (flip ? 23 : -23) * z
        const y = q.y + clamp(v - q.y, -7 * z, 7 * z) + j * 2.6 * z
        c.save()
        c.translate(x, y)
        c.scale(flip ? -z : z, z)
        c.drawImage(cart, -19, -17 + Math.sin(t * 10 + j) * 0.35, 38, 27)
        c.restore()
      }
      c.restore()
    }
    for (const f of events) {
      if (f.kind === 'meeting' || f.kind === 'convoy') continue
      if (f.kind === 'glow') {
        embers(c, f, frame, style, flame)
        continue
      }
      const [x, y] = proj.project(f.point)
      if (f.kind !== 'camp') continue
      const z = piece * clamp((zoom / 1300) ** 0.65, 0.4, 2.45)
      if (x < -160 * z || y < -110 * z || x > proj.view.w + 160 * z || y > proj.view.h + 100 * z)
        continue
      const dir = f.side.index ? -1 : 1
      const cols = Math.round(Math.sqrt(f.size * 1.58)),
        rows = Math.ceil(f.size / cols)
      const w = cols * 21,
        h = rows * 13
      c.save()
      c.translate(x, y)
      c.scale(z, z)
      c.transform(1, -dir * 0.11, dir * 0.16, 1, 0, 0)
      const a =
        (f.start === 0 ? 1 : smooth(f.start, f.start + 0.58, t)) * (1 - smooth(f.end - 0.55, f.end, t))
      c.globalAlpha = a
      rect(c, -w / 2, -h / 2, w, h, '#8d704331')
      for (let i = 0; i < f.size; i++) {
        const u = ((i % cols) - (cols - 1) * 0.5) * 21,
          v = (Math.floor(i / cols) - (rows - 1) * 0.5) * 13
        c.drawImage(tents[f.side.index], u - 15, v - 14, 31, 24)
        if (dark > 0) {
          c.globalAlpha = a * dark
          const r = 17 + Math.sin(i * 19 + t * 5) * 2.6
          c.drawImage(flame, u - r - 4, v - r + 2, r * 2, r * 2)
          c.globalAlpha = a
        }
      }
      c.restore()
    }
  }
}
