export const serif = '"Songti SC","STSong","Source Han Serif SC","Noto Serif CJK SC","SimSun",serif'
export const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
export const palette = { ink: '#20312b', gold: '#f2cf86', paper: '#ffefd0' }
export function sheet(w, h = w, scale = 1) {
  const el = document.createElement('canvas')
  el.width = Math.ceil(w * scale)
  el.height = Math.ceil(h * scale)
  const g = el.getContext('2d')
  g.scale(scale, scale)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  return g
}
export function oval(c, x, y, a, b, col, rot = 0) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, a, b, rot, 0, Math.PI * 2)
  c.fill()
}
export function rect(c, x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
export function path(c, points, fill, line, width = 1) {
  c.beginPath()
  c.moveTo(points[0][0], points[0][1])
  for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1])
  if (fill) {
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  if (line) {
    c.lineWidth = width
    c.strokeStyle = line
    c.stroke()
  }
}
export function shape(c, d, fill, line, width = 1) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (line) {
    c.lineWidth = width
    c.strokeStyle = line
    c.stroke(p)
  }
}
export function text(c, txt, x, y, size, color, options = {}) {
  const { weight = 600, font = serif, align = 'center', halo = null, outline = 3 } = options
  c.font = weight + ' ' + size + 'px ' + font
  c.textAlign = align
  c.textBaseline = 'middle'
  if (halo) {
    c.lineWidth = outline
    c.strokeStyle = halo
    c.strokeText(txt, x, y)
  }
  c.fillStyle = color
  c.fillText(txt, x, y)
}
export function light(c, x, y, r, colors) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r)
  for (const [stop, col] of colors) gradient.addColorStop(stop, col)
  rect(c, x - r, y - r, r * 2, r * 2, gradient)
}
export function plate(c, x, y, w, h, cut, color, edge, width = 1) {
  path(
    c,
    [
      [x + cut, y],
      [x + w - cut, y],
      [x + w, y + cut],
      [x + w, y + h - cut],
      [x + w - cut, y + h],
      [x + cut, y + h],
      [x, y + h - cut],
      [x, y + cut],
    ],
    color,
    edge,
    width
  )
}
export function shade(hex, amount) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) + amount)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}
