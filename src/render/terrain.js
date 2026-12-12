import { clamp, hash, smooth } from '../core/math.js'
import { mercator } from '../core/projection.js'
import { sheet, rect, oval, path } from './brush.js'

// Small reusable illustrations anchored in geographic space. They are visual texture,
// not surveyed fields or settlements. All noise comes from stable integer hashes.
function tree(c, x, y, z, s) {
  c.save()
  c.translate(x, y)
  c.scale(z, z)
  oval(c, 2, 1, 6, 2.15, '#423b1f40', -0.12)
  rect(c, -0.62, -7, 1.45, 7, '#4e3d28')
  if (hash(s) < 0.48) {
    for (let j = 0; j < 3; j++) {
      const d = j * 3.25
      path(
        c,
        [
          [-4 + j, -2 - d],
          [-1.7, -5 - d],
          [-2.6 + j * 0.7, -5 - d],
          [0, -11 - d],
          [2.4 - j * 0.5, -6 - d],
          [1.7, -6 - d],
          [4 - j, -2 - d],
        ],
        j ? '#566337' : '#404e2d'
      )
      path(
        c,
        [
          [0, -10 - d],
          [0, -5 - d],
          [-3 + j * 0.6, -3 - d],
        ],
        j === 2 ? '#99a25a' : '#808843'
      )
    }
  } else {
    const warm = hash(s + 77) < 0.18
    oval(c, 0.6, -6, 5.4, 4.2, warm ? '#805429' : '#3e5435')
    for (let i = 0; i < 8; i++) {
      const u = hash(s * 19 + i),
        v = hash(s * 55 - i)
      const k = 4 * u + v * 1.2
      const shade = warm ? ['#ca9743', '#aa7436', '#8d5d26'] : ['#97a251', '#75843d', '#596e3d']
      oval(c, 7 * u - 3.5, -8.5 + v * 4, 1.7 + v, 2 + u, shade[k < 1.9 ? 0 : k < 3.4 ? 1 : 2])
    }
  }
  c.restore()
}
function grove(seed) {
  const c = sheet(172, 112, 1.6)
  const items = []
  for (let i = 0; i < 32; i++) {
    const k = seed * 3991 + 11 * i
    const d = hash(k),
      a = hash(k + 1) * 6.28
    const x = 85 + Math.cos(a) * d * 69,
      y = 61 + Math.sin(a) * d * 29
    items.push({ x, y: y + 0.18 * (x - 85), z: 0.57 + 0.88 * hash(k + 2), k })
  }
  items.sort((a, b) => a.y - b.y)
  for (let p of items) oval(c, p.x, p.y - 1, 11, 6, '#82763723')
  for (let p of items) tree(c, p.x, p.y, p.z, p.k)
  return c.canvas
}
function fields(seed) {
  const c = sheet(282, 200, 1.45)
  c.translate(141, 100)
  c.rotate(hash(seed + 2) * 0.55 - 0.28)
  c.transform(1, 0.04, 0.24, 0.9, 0, 0)
  const colors = [
    '#ac9648',
    '#ae8a54',
    '#a39955',
    '#839557',
    '#9a894e',
    '#d1a651',
    '#d8ac5f',
    '#c3a962',
    '#a9a56b',
  ]
  const count = 3 + Math.floor(hash(128 * seed) * 3)
  for (let j = 0; j < count; j++) {
    let x = -95 + 18 * hash(j + seed * 73)
    const y = (j - (count - 1) / 2) * 25
    for (let i = 0; i < 4; i++) {
      const v = seed * 89 + j * 37 + i * 7
      const w = 29 + hash(v) * 17
      if (hash(v + 1) > 0.19) {
        const a = hash(v + 2) * 2
        const arr = [
          [x, y - 11],
          [x + w, y - 11 + a],
          [x + w - 2, y + 12],
          [x - 1, y + 12 - a],
        ]
        c.globalAlpha = 0.19 + hash(v + 4) * 0.31
        path(c, arr, colors[Math.floor(hash(v + 6) * 9)], '#b19961', 0.86)
        c.globalAlpha = 0.44
        for (let u = 1; u < 7; u++)
          path(
            c,
            [
              [x + (u * w) / 7, y - 9 + a],
              [x - 1 + (u * w) / 7, y + 11 - a],
            ],
            null,
            '#f7ddb1',
            0.85
          )
        path(
          c,
          [
            [x, y + 12],
            [x + w, y + 12],
          ],
          null,
          '#876d3e',
          0.5
        )
      }
      x += w + 2
    }
  }
  c.globalAlpha = 0.85
  for (let j = 0; j < 9; j++) {
    const x = hash(j + seed * 121) * 167 - 88
    tree(c, x, 35 + hash(j + seed * 71) * 19, 0.5 + 0.25 * hash(j + 55 * seed), seed + j * 11)
  }
  c.resetTransform()
  return c.canvas
}
function grass(seed) {
  const c = sheet(286, 228, 1.1)
  for (let i = 0; i < 155; i++) {
    const s = seed * 3989 + i * 13
    const x = hash(s) * 274 + 5,
      y = hash(s + 1) * 216 + 7
    const col = hash(s + 2) > 0.4 ? '#8975456e' : '#f8e7b395'
    oval(c, x, y, 1 + hash(s + 8) * 2.7, 0.34 + hash(s + 3) * 0.75, col, hash(s + 2) * 0.4)
    if (i % 7 === 0) {
      for (let j = 0; j < 3; j++)
        path(
          c,
          [
            [x + 0.4 * j, y],
            [x + (j - 1) * 2.8, y - 2.4 - hash(s - j) * 3],
          ],
          null,
          '#7977359b',
          0.85
        )
    }
  }
  return c.canvas
}
function weave() {
  const c = sheet(384)
  const im = c.createImageData(384, 384)
  for (let i = 0; i < im.data.length; i += 4) {
    const a = hash(i + 3)
    im.data[i] = a < 0.5 ? 65 : 255
    im.data[i + 1] = a < 0.5 ? 45 : 253
    im.data[i + 2] = a < 0.5 ? 21 : 216
    im.data[i + 3] = Math.floor(hash(i + 7) * 28)
  }
  c.putImageData(im, 0, 0)
  return c.canvas
}
function riverPath(river) {
  const points = river.path.map(([x, y]) => [x, mercator(y)])
  const p = new Path2D()
  const spans = []
  const multi = river.width / 5
  const at = (i) => points[clamp(i, 0, points.length - 1)]
  for (let i = 0; i < points.length - 1; i++) {
    const a = at(i - 1),
      b = at(i),
      d = at(i + 1),
      e = at(i + 2)
    const len = Math.hypot(d[0] - b[0], d[1] - b[1])
    const nx = (d[1] - b[1]) / len,
      ny = -(d[0] - b[0]) / len
    const steps = Math.max(16, Math.round(len * 230))
    const line = new Path2D()
    const v = (j, t) =>
      0.5 *
      (2 * b[j] +
        (-a[j] + d[j]) * t +
        (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t +
        (-a[j] + 3 * b[j] - 3 * d[j] + e[j]) * t * t * t)
    for (let s = 0; s <= steps; s++) {
      const t = s / steps,
        f = t * len + i * 0.979
      const w =
        (0.008 * Math.sin(f * 58) +
          0.0028 * Math.sin(f * 127) +
          0.0011 * Math.sin(f * 319) +
          0.00048 * Math.cos(f * 598)) *
        Math.sin(t * Math.PI) *
        multi
      const x = v(0, t) + nx * w,
        y = v(1, t) + ny * w
      if (!s) line.moveTo(x, y)
      else line.lineTo(x, y)
      if (!s && !i) p.moveTo(x, y)
      else p.lineTo(x, y)
    }
    spans.push({
      line,
      x: Math.min(b[0], d[0]) - 0.12,
      y: Math.min(b[1], d[1]) - 0.12,
      right: Math.max(b[0], d[0]) + 0.12,
      top: Math.max(b[1], d[1]) + 0.12,
    })
  }
  return { path: p, spans, width: river.width }
}
function waterways(c, paths, proj, style) {
  const {
    k,
    lat,
    lon,
    view: { w, h },
  } = proj
  const north = mercator(lat)
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(k, -k)
  c.translate(-lon, -north)
  const nw = lon - w / 2 / k,
    se = lon + w / 2 / k,
    bottom = north - h / 2 / k,
    top = north + h / 2 / k
  for (const river of paths) {
    const width = river.width * (0.84 * Math.pow(style.zoom / 220, 0.6) + 0.12) * style.piece
    const path = new Path2D()
    let active = false
    for (const s of river.spans)
      if (s.x <= se && s.right >= nw && s.y <= top && s.top >= bottom) {
        path.addPath(s.line)
        active = true
      }
    if (!active) continue
    const stroke = (color, size) => {
      c.strokeStyle = color
      c.lineWidth = size / k
      c.stroke(path)
    }
    stroke('#6751202a', width * 1.48 + 2)
    stroke('#ede2bc', width * 1.17 + 1.8)
    stroke('#4c726b', width * 1.07 + 0.48)
    stroke('#689697', width)
    stroke('#93b6ab', width * 0.64)
    if (width > 7) {
      c.setLineDash([0.003, 0.002, 0.008, 0.004, 0.002, 0.008])
      stroke('#e9e3b980', Math.min(1.45, width * 0.1))
      c.setLineDash([])
    }
  }
  c.restore()
}
function scatter(c, images, proj, spec) {
  const {
    k,
    view: { w, h },
    lon,
    lat,
  } = proj
  const { step, scale, seed, opacity, chance } = spec
  if (opacity < 0.01) return
  const my = mercator(lat)
  const l = lon - (w * 0.5) / k,
    r = lon + (w * 0.5) / k,
    top = my + (h * 0.5) / k,
    btm = my - (h * 0.5) / k
  const firstX = Math.floor(l / step) - 1,
    lastX = Math.ceil(r / step) + 1
  const firstY = Math.floor(btm / step) - 1,
    lastY = Math.ceil(top / step) + 1
  c.save()
  for (let j = lastY; j >= firstY; j--)
    for (let i = firstX; i <= lastX; i++) {
      const s = (Math.imul(i, 49669) ^ Math.imul(j, 27551) ^ seed) >>> 0
      if (hash(s) > 0.001 + chance) continue
      const u = (i + hash(s + 1)) * step,
        v = (j + hash(s + 2)) * step
      if (spec.flat && u < spec.flat) continue
      const x = (u - lon) * k + w / 2,
        y = (my - v) * k + h / 2
      const el = images[Math.floor(hash(s + 3) * images.length)]
      const dw = scale * k * (0.65 + 0.67 * hash(s + 4)),
        dh = (dw * el.height) / el.width
      if (x < -0.5 * dw || x > w + 0.5 * dw || y < -0.5 * dh || y > h + 0.5 * dh) continue
      c.globalAlpha = opacity * (0.78 + hash(s + 5) * 0.22)
      c.drawImage(el, x - dw * 0.5, y - dh * 0.5, dw, dh)
    }
  c.restore()
}
export function createTerrain(image, map) {
  const { bounds } = map
  const [w, s, e, n] = bounds,
    top = mercator(n),
    bottom = mercator(s)
  const waters = map.rivers.map(riverPath)
  const farm = Array.from({ length: 10 }, (_, i) => fields(i + 1))
  const copse = Array.from({ length: 9 }, (_, i) => grove(i + 1))
  const dry = Array.from({ length: 5 }, (_, i) => grass(i + 1))
  const noise = weave()
  let pattern
  return function drawLand(c, frame, style) {
    const { proj, dark, layers } = frame
    const { k, lat, lon, view } = proj
    const { zoom } = style
    const sw = image.naturalWidth / (e - w),
      sh = image.naturalHeight / (top - bottom)
    const sx = (lon - w - view.w / (2 * k)) * sw,
      sy = (top - mercator(lat) - view.h / (2 * k)) * sh
    c.drawImage(image, sx, sy, (view.w / k) * sw, (view.h / k) * sh, 0, 0, view.w, view.h)
    const near = smooth(650, 2400, zoom)
    if (layers.landscape) {
      const mid = smooth(625, 1710, zoom)
      const flat = map.farmEast
      scatter(c, farm, proj, {
        step: 0.068,
        scale: 0.058,
        seed: 9123,
        opacity: mid * 0.7,
        chance: 0.56,
        flat,
      })
      scatter(c, dry, proj, { step: 0.051, scale: 0.06, seed: 913, opacity: near * 0.69, chance: 0.98 })
      scatter(c, copse, proj, {
        step: 0.049,
        scale: 0.028,
        seed: 857,
        opacity: mid * 0.84,
        chance: 0.54,
      })
      scatter(c, copse, proj, {
        step: 0.034,
        scale: 0.012,
        seed: 7138,
        opacity: near * 0.82,
        chance: 0.34,
      })
    }
    waterways(c, waters, proj, style)
    if (!pattern) pattern = c.createPattern(noise, 'repeat')
    c.globalAlpha = 0.18 + near * 0.32
    rect(c, 0, 0, view.w, view.h, pattern)
    c.globalAlpha = 1
    const x = view.w * 0.5,
      y = view.h * 0.49,
      r = Math.hypot(x, y)
    const wash = c.createRadialGradient(x, y, 0.14 * r, x, y, r * 1.04)
    wash.addColorStop(0, '#fff9df0d')
    wash.addColorStop(0.6, '#795c2303')
    wash.addColorStop(1, '#4e36166e')
    rect(c, 0, 0, view.w, view.h, wash)
    if (dark > 0) {
      const dusk = c.createLinearGradient(0, 0, view.w * 0.42, view.h)
      dusk.addColorStop(0, '#0c253b')
      dusk.addColorStop(0.65, '#0c2432')
      dusk.addColorStop(1, '#1c2434')
      c.globalAlpha = dark
      rect(c, 0, 0, view.w, view.h, dusk)
      c.globalAlpha = 1
    }
  }
}
