import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { compose, cues, duration, title, bpm } from './guandu.js'
import { rate, synthesize } from './synth.js'
const story = JSON.parse(readFileSync(new URL('../data/guandu.json', import.meta.url)))
if (
  duration !== story.duration ||
  JSON.stringify(cues) !== JSON.stringify(story.chapters.map((c) => c.start))
)
  throw Error('请先按剧本调整配乐时长和章节位置')
const dir = new URL('../dist/', import.meta.url)
mkdirSync(dir, { recursive: true })
const events = compose()
function wav(pcm) {
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(pcm.length + 36, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(2, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 4, 28)
  header.writeUInt16LE(4, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}
// Standard MIDI File 1。鼓组共用通道 10，其他声部分轨。
function midi() {
  const parts = {
    zheng: 107,
    xiao: 77,
    bass: 43,
    silk: 48,
    bow: 45,
    horn: 60,
    bell: 14,
    wind: 119,
    drums: null,
  }
  const tick = (t) => Math.round((t * 480 * bpm) / 60)
  function vlq(x) {
    const bytes = [x & 127]
    while ((x >>= 7)) bytes.unshift((x & 127) | 128)
    return bytes
  }
  function label(type, name) {
    const bytes = Buffer.from(name)
    return [255, type, ...vlq(bytes.length), ...bytes]
  }
  function track(name, list) {
    const data = [0, ...label(3, name)]
    let now = 0
    for (const [time, ...msg] of list.sort((a, b) => a[0] - b[0])) {
      data.push(...vlq(time - now), ...msg)
      now = time
    }
    data.push(...vlq(tick(duration) - now), 255, 47, 0)
    const size = Buffer.alloc(4)
    size.writeUInt32BE(data.length)
    return Buffer.concat([Buffer.from('MTrk'), size, Buffer.from(data)])
  }
  const tempo = Math.round(60000000 / bpm)
  const tracks = [
    track(title, [
      [0, 255, 81, 3, tempo >> 16, (tempo >> 8) & 255, tempo & 255],
      [0, 255, 88, 4, 4, 2, 24, 8],
      ...story.chapters.map((c) => [tick(c.start), ...label(6, c.title)]),
    ]),
  ]
  for (const [name, program] of Object.entries(parts)) {
    const channel = program === null ? 9 : tracks.length - 1
    const notes = program === null ? [] : [[0, 192 + channel, program]]
    const lastOff = new Map()
    for (const e of events) {
      if ((Object.hasOwn(parts, e.part) ? e.part : 'drums') !== name) continue
      const start = tick(e.t),
        end = tick(e.t + e.len)
      const prev = lastOff.get(e.key)
      if (prev) prev[0] = Math.min(prev[0], start)
      const off = [end, 128 + channel, e.key, 0]
      notes.push([start, 144 + channel, e.key, Math.min(127, Math.round(e.v * 114))], off)
      lastOff.set(e.key, off)
    }
    tracks.push(track(name, notes))
  }
  return Buffer.concat([
    Buffer.from('MThd'),
    Buffer.from([0, 0, 0, 6, 0, 1, 0, tracks.length, 1, 224]),
    ...tracks,
  ])
}
writeFileSync(new URL('guandu.mid', dir), midi())
writeFileSync(new URL('guandu.wav', dir), wav(synthesize(events, duration)))
writeFileSync(new URL('guandu.score.json', dir), JSON.stringify({ story: story.title, track: title }))
console.log(title, events.length, '个音符与打击事件，已写入 dist/guandu.wav 和 dist/guandu.mid')
