import test from 'node:test'
import assert from 'node:assert/strict'
import { initialState, update, resolveFrame } from '../src/core/player.js'
import { model } from './load.js'
import { viewSize } from '../src/core/projection.js'
import { glide } from '../src/ui/camera.js'
const run = (...a) => a.reduce((s, action) => update(model, s, action), initialState())

test('自由镜头跨章节快进仍固定，点章节返回自动', () => {
  const state = run({ type: 'free', camera: [114, 35, 800] }, { type: 'seek', time: 95.1 })
  assert.equal(state.lens.mode, 'free')
  assert.equal(update(model, state, { type: 'jump', time: 17 }).lens.mode, 'auto')
})
test('重看一次在区间结尾停下，继续后放映后续正片', () => {
  const s = run({ type: 'clip', index: 0 }, { type: 'tick', dt: 35.1 })
  assert.equal(s.time, 54)
  assert.equal(s.playing, false)
  assert.equal(s.clip, null)
  assert.equal(update(model, s, { type: 'play' }).time, 54)
})
test('倍速循环保留越过终点的帧间余量，拖出区间即解除', () => {
  let s = run(
    { type: 'repeat' },
    { type: 'rate', value: 2 },
    { type: 'clip', index: 2 },
    { type: 'tick', dt: 27.25 }
  )
  assert.equal(s.time, 88.5)
  assert(s.playing)
  s = update(model, s, { type: 'seek', time: 12 })
  assert.equal(s.clip, null)
  assert.equal(s.time, 12)
})
test('跟随时改变倍率不丢人，隐藏部队回到自动', () => {
  let s = run(
    { type: 'seek', time: 98 },
    { type: 'follow', id: 'cao-cao' },
    { type: 'zoomFollow', zoom: 5200 }
  )
  const f = resolveFrame(model, s, viewSize(1030, 740))
  assert.equal(f.proj.k, 5200)
  assert.equal(f.proj.lon, f.target.actor.point[0])
  s = update(model, s, { type: 'layer', key: 'units' })
  assert.equal(s.lens.mode, 'auto')
  assert(!s.layers.units)
  assert(update(model, s, { type: 'follow', id: 'cao-cao' }).layers.units)
})
test('缩放倍率有限，手动跟随移动可平滑到达且不越界', () => {
  const a = run({ type: 'seek', time: 41 })
  const b = update(model, a, { type: 'follow', id: 'yuan-shao', zoom: 99000 })
  assert.equal(b.lens.zoom, 10500)
  const v = viewSize(990, 670)
  const start = resolveFrame(model, a, v).proj,
    end = resolveFrame(model, b, v).proj
  for (let i = 0; i <= 60; i++) {
    const step = glide(start, end, i / 60)
    assert(step.camera.every(Number.isFinite))
    if (i === 0 || i === 60)
      step.camera.forEach((x, j) => assert(Math.abs(x - (i ? end : start).camera[j]) < 1e-7))
  }
})
