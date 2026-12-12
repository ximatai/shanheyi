import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compose, duration, cues } from '../music/guandu.js'
import { synthesize, rate } from '../music/synth.js'

test('官渡配乐与六章时间对齐，音符在片内', () => {
  const story = JSON.parse(readFileSync(new URL('../data/guandu.json', import.meta.url)))
  assert.equal(duration, story.duration)
  assert.deepEqual(
    cues,
    story.chapters.map((c) => c.start)
  )
  const events = compose()
  for (const e of events) {
    assert.ok(e.t >= 0 && e.len > 0 && e.t + e.len <= duration)
    assert.ok(Number.isInteger(e.key) && e.key >= 0 && e.key <= 127 && e.v > 0)
  }
  const meeting = story.features.find((f) => f.kind === 'meeting')
  const glow = story.features.find((f) => f.kind === 'glow')
  const scatter = (id) => story.groups.find((g) => g.id === id).disperse[0]
  // 主鼓与画面事件相差不超过一帧，火光在 1.05 秒内升至最大。
  for (const t of [
    (meeting.start + meeting.end) / 2,
    scatter('wen-chou-1'),
    glow.start + 1.05,
    scatter('yuan-shao-1'),
  ]) {
    assert.ok(
      events.some((e) => e.part === 'gu' && e.v > 0.9 && Math.abs(e.t - t) < 1 / 24),
      '缺少主鼓 ' + t
    )
  }
  assert.ok(!events.some((e) => e.part === 'bow' && e.t >= scatter('wen-chou-1') && e.t < 67))
  assert.ok(!events.some((e) => e.t < 41.25 && e.t + e.len > 40.59))
})
test('短音频可重复合成，输出双声道 PCM', () => {
  const notes = compose()
    .filter((e) => e.t < 0.5)
    .map((e) => ({ ...e, len: 0.2 }))
  const pcm = synthesize(notes, 1)
  assert.equal(pcm.length, rate * 4)
  assert.ok(pcm.some((x) => x !== 0))
  assert.deepEqual(pcm, synthesize(notes, 1))
})
