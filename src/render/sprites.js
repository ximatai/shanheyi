import { shade } from './brush.js'

// Pose atlases are shared by map miniatures and the roster. A commander
// is a role signified by a cloak and trim. There are no individual portraits.
export function createSprites(model) {
  const colors = model.factions.map((side) => [
    side.color,
    shade(side.color, -41),
    shade(side.color, 70),
  ])
  const atlas = new Map()
  function sprite(side, kind, frame, flip, variant = 0) {
    const key = [side, kind, frame, flip, variant].join('/')
    if (atlas.has(key)) return atlas.get(key)
    let el = document.createElement('canvas'),
      g = el.getContext('2d'),
      scale = kind > 1 ? 3 : 1.6
    el.width = 96 * scale
    el.height = 100 * scale
    g.scale(scale, scale)
    g.translate(48, 94)
    g.scale(flip ? -1 : 1, 1)
    let [cloth, deep, edge] = colors[side],
      gold = '#efc47a',
      black = '#241e1b',
      skin = '#e7a770',
      hero = kind === 2
    if (variant && !hero) {
      cloth = shade(cloth, -13)
      edge = shade(edge, 6)
    }
    let wave = frame < 0 ? 0 : Math.sin((frame * Math.PI) / 4),
      rise = frame < 0 ? 0 : Math.abs(wave) * 2
    function shape(d, col, w = 0, stroke = black) {
      let p = new Path2D(d)
      g.fillStyle = col
      g.fill(p)
      if (w) {
        g.strokeStyle = stroke
        g.lineWidth = w
        g.stroke(p)
      }
    }
    function ellipse(x, y, a, b, col, rot = 0) {
      g.fillStyle = col
      g.beginPath()
      g.ellipse(x, y, a, b, rot, 0, 7)
      g.fill()
    }
    function pen(p, col, w) {
      g.beginPath()
      p.forEach((q) => g.lineTo(...q))
      g.strokeStyle = col
      g.lineWidth = w
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.stroke()
    }
    ellipse(4, 0, kind ? 37 : 14, kind ? 6 : 3.6, '#32231445', -0.06)
    ellipse(0, 0, kind ? 23 : 8, kind ? 4 : 2, '#291b1648')
    if (kind) {
      let coat = hero ? (side ? '#493b36' : '#b1512d') : side ? '#72675b' : '#865033',
        light = hero ? (side ? '#897564' : '#dc8350') : '#bb855c'
      if (!hero && variant) {
        coat = side ? '#49403b' : '#614733'
        light = '#936b45'
      }
      for (let n = 0; n < 4; n++) {
        let x = (n < 2 ? -16 : 15) + (n % 2) * 5 - 2,
          u = x + wave * (n % 2 ? 8 : -8),
          v = x + wave * (n % 2 ? 13 : -13),
          y = -Math.max(0, wave * (n % 2 ? 1 : -1)) * 7
        pen(
          [
            [x, -24 - rise],
            [u, -12 + y * 0.6],
            [v, y],
          ],
          n % 2 ? coat : black,
          4.5
        )
        pen(
          [
            [v, y],
            [v + 3, y],
          ],
          black,
          3
        )
      }
      g.translate(0, -rise)
      shape(
        'M-19 -30 Q-36 -38 -42 ' + (-10 + wave * 4) + ' Q-34 -11 -31 -17 L-34 -10 Q-23 -13 -19 -30',
        black
      )
      shape(
        'M-22 -18 C-32 -36 -16 -37 -1 -33 Q13 -30 17 -43 L22 -53 L27 -58 L28 -52 L34 -56 L33 -49 L42 -40 Q41 -34 35 -36 L27 -40 Q26 -25 20 -19 Q10 -9 -10 -17 Z',
        coat,
        1.4
      )
      shape('M-23 -25 Q-20 -36 1 -30 L-10 -24 Z M13 -27 Q19 -47 27 -48 Q20 -38 19 -28 Z', light)
      shape('M8 -33 Q9 -50 25 -54 L20 -43 L20 -47 L15 -36 L14 -41 Z', black)
      ellipse(32, -46, 1.5, 1.5, '#111')
      pen(
        [
          [27, -51],
          [26, -42],
          [37, -38],
          [39, -42],
        ],
        gold,
        1.2
      )
      pen(
        [
          [36, -38],
          [24, -30],
          [10, -39],
        ],
        black,
        1.5
      )
      shape('M-16 -34 L11 -34 L10 -19 L-5 -15 L-16 -21 Z', deep, 1, gold)
      pen(
        [
          [-12, -29],
          [-11, -23],
          [-4, -20],
          [6, -23],
        ],
        gold,
        1.4
      )
      g.translate(0, -32)
    } else {
      for (let j of [-1, 1])
        pen(
          [
            [j * 5, -17],
            [j * (5 + wave * 3), -7],
            [j * (5 + wave * 5), 0],
            [j * (5 + wave * 5) + 3, 0],
          ],
          black,
          5
        )
      g.translate(0, -6 - rise)
    }
    if (hero) {
      let hem = -9 + wave * 5
      shape('M-3 -25 Q-19 -28 -37 ' + hem + ' L-27 ' + hem + ' L-35 -4 L-10 -6 L1 -15 Z', cloth, 1)
      pen(
        [
          [-8, -22],
          [-25, hem - 2],
        ],
        '#ecd18c',
        1.4
      )
    }
    shape('M-8 -23 L4 -24 L9 -8 L12 -1 L-10 0 L-7 -9 Z', cloth, 1.2)
    shape('M-9 -22 L5 -22 L5 -9 L-6 -9 Z', deep, 1, gold)
    for (let y = -20; y < -9; y += 4)
      pen(
        [
          [-7, y],
          [4, y],
        ],
        edge,
        1
      )
    pen(
      [
        [-8, -8],
        [7, -8],
      ],
      gold,
      2.5
    )
    if (kind)
      pen(
        [
          [-3, -3],
          [6, 1],
          [4, 10],
          [9, 10],
        ],
        black,
        4.5
      )
    pen(
      [
        [-5, -20],
        [1, -13],
        [13, -12],
      ],
      cloth,
      6
    )
    pen(
      [
        [9, -12],
        [13, -12],
      ],
      skin,
      3
    )
    ellipse(-6, -21, 5, 4, hero ? gold : edge)
    ellipse(1, -30, 7, 8, skin)
    ellipse(5, -30, 1, 1, black)
    {
      ellipse(0, -36, 8, 6, deep)
      pen(
        [
          [-8, -33],
          [9, -33],
        ],
        hero ? gold : edge,
        2
      )
      ellipse(0, -42, 2.7, 3, gold)
      if (hero) shape('M0 -43 Q-6 -54 -16 -43 L-7 -45 L-4 -40 Z', cloth)
    }
    if (hero) {
      pen(
        [
          [-11, -35],
          [10, -35],
        ],
        '#c49552',
        1.6
      )
      pen(
        [
          [-10, -7],
          [-1, -7],
          [8, -8],
        ],
        '#ffe7a6',
        1.4
      )
      ellipse(0, -42, 2.1, 2.8, '#ffe9af')
    }
    atlas.set(key, el)
    return el
  }

  // Downsample oversized poses in half steps. Each pass averages adjacent
  // texels before the final subpixel transform, even on low quality canvases.
  const levels = new WeakMap()
  function filtered(image, width) {
    while (image.width > Math.max(12, 2 * width)) {
      if (!levels.has(image)) {
        const half = document.createElement('canvas')
        half.width = Math.round(image.width / 2)
        half.height = Math.round(image.height / 2)
        half.getContext('2d').drawImage(image, 0, 0, half.width, half.height)
        levels.set(image, half)
      }
      image = levels.get(image)
    }
    return image
  }
  function paint(c, x, y, side, kind, z, t, moving, flip, variant = 0, density = 1) {
    const frame = moving ? Math.floor(t * (kind ? 14 : 11)) & 7 : -1
    const pic = sprite(side, kind, frame, flip, kind === 2 ? 0 : variant)
    const image = filtered(pic, 96 * z * density)
    c.drawImage(image, x - 48 * z, y - 94 * z, 96 * z, 100 * z)
    return image
  }
  function icon(side, kind) {
    const mounted = kind === 'rider'
    const el = document.createElement('canvas')
    el.width = 94
    el.height = 78
    paint(el.getContext('2d'), 47, 73, side, mounted ? 1 : 0, mounted ? 0.91 : 1.54, 0, false, false)
    return el.toDataURL()
  }
  return { paint, icon }
}

// Read only the small pose atlas, lazily on pointer input. Reuse each mask
// across figures and frames, including scaled poses on high-DPI displays.
const masks = new WeakMap()
export function paintedAt(p, x, y) {
  const { image, z } = p
  const u = ((x - p.x) / z + 48) / 96
  const v = ((y - p.y) / z + 94) / 100
  if (u < 0 || v < 0 || u >= 1 || v >= 1) return false
  if (!masks.has(image)) {
    const pixels = image.getContext('2d').getImageData(0, 0, image.width, image.height).data
    const mask = new Uint8Array(image.width * image.height)
    for (let i = 0; i < mask.length; i++) mask[i] = pixels[4 * i + 3]
    masks.set(image, mask)
  }
  const index = Math.floor(v * image.height) * image.width + Math.floor(u * image.width)
  return masks.get(image)[index] * p.alpha >= 64
}
