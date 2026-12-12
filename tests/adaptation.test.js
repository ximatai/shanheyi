import test from 'node:test'
import assert from 'node:assert/strict'
import { compile } from '../src/core/model.js'
import { frameAt } from '../src/core/timeline.js'
import { viewSize, projection, overview } from '../src/core/projection.js'
import { createPlanner } from '../src/core/continuity.js'
import { initialState, resolveFrame, update } from '../src/core/player.js'
import { map, read } from './load.js'

test('自由拖动到地图四角时，定位框始终可见并留足描边空间', () => {
  for (const bounds of [map.bounds, [115, 35, 115.2, 35.1], [-117, 38, -105, 52]]) {
    const [west, south, east, north] = bounds
    const { area, project, viewport } = overview(bounds, 324, 274)
    assert.deepEqual(project([west, north]), [area.x, area.y])
    for (const w of [320, 1112, 1920]) {
      for (const k of [1, 650, 10000]) {
        for (const lon of [west, east]) {
          for (const lat of [south, north]) {
            const p = projection([lon, lat, k], viewSize(w, 735), bounds)
            const b = viewport(p.corners)
            assert(b.w >= 10 && b.h >= 10)
            assert(b.x >= 2.999 && b.x + b.w <= 321.001)
            assert(b.y >= 2.999 && b.y + b.h <= 271.001)
            const [x, y] = project([p.lon, p.lat])
            assert(x >= b.x - 1e-6 && x <= b.x + b.w + 1e-6)
            assert(y >= b.y - 1e-6 && y <= b.y + b.h + 1e-6)
          }
        }
      }
    }
  }
})

test('短剧本共用一套时间轴、跟随和名牌排版，编号与官渡长片相互独立', () => {
  const story = compile(read('baima'), map)
  assert.equal(story.duration, 12)
  assert.equal(story.chapters.length, 1)
  assert.equal(story.beats.length, 2)
  assert.equal(story.maxWeight, 72)
  const plan = createPlanner(story)
  const view = viewSize(1030, 740)
  for (let n = 0; n <= 288; n++) {
    const time = n / 24
    const frame = resolveFrame(story, { ...initialState(), time }, view)
    const output = plan(frame)
    assert.equal(output.all.length, 2)
    assert.equal(output.all[0].group.person, 'first')
    assert.equal(frame.chapter.index, 0)
    assert.equal(frame.beat.index, time < 5 ? 0 : 1)
    if (time >= 7 && time <= 11)
      assert(output.labels.some((l) => l.type === 'leader' && l.id === 'first'))
  }
  let s = update(story, initialState(), { type: 'clip', index: 0 })
  s = update(story, s, { type: 'follow', id: 'first' })
  s = update(story, s, { type: 'tick', dt: 4 })
  const frame = resolveFrame(story, s, view)
  assert.equal(frame.t, 8)
  assert.deepEqual(frame.target.focus, frameAt(story, 8).units[0].actor.point)
  s = update(story, s, { type: 'tick', dt: 6 })
  assert.equal(s.time, 11.5)
  assert.equal(s.playing, false)
})
