import test from 'node:test'
import assert from 'node:assert/strict'
import { model, input, map } from './load.js'
import { compile } from '../src/core/model.js'
import { initialState, resolveFrame } from '../src/core/player.js'
import { viewSize } from '../src/core/projection.js'
import { createPlanner } from '../src/core/continuity.js'
import { visibleMembers, pickFigure } from '../src/render/troops.js'
import { hitTest } from '../src/core/layout.js'
import { formationMembers, encounterAt } from '../src/core/formation.js'

const view = viewSize(1528, 930)
const plan = createPlanner(model)
function army(id, time) {
  const f = resolveFrame(model, { ...initialState(), time }, view)
  const g = plan(f).groups.find((g) => g.group.id === id)
  const people = formationMembers(g, time, f.proj)
  assert.equal(people.length, g.group.weight)
  assert(people.every((p) => Number.isFinite(p.x + p.y + p.t + p.z)))
  return { g, people }
}

test('固定兵点，跳转和倒放后位置、步态相同，乌巢步骑并见', () => {
  const first = army('cao-cao-2', 99).people
  assert.deepEqual(new Set(first.map((p) => p.kind)), new Set([0, 1]))
  army('wen-chou-1', 62)
  army('yan-liang-1', 42)
  assert.deepEqual(army('cao-cao-2', 99).people, first)
})

test('行军有纵深，后队沿原路跟进', () => {
  const { g, people } = army('guan-yu-1', 25)
  const d = Math.hypot(g.travelX, g.travelY)
  const offsets = people.map((p) => ((p.x - g.x) * g.travelX + (p.y - g.y) * g.travelY) / d)
  assert(Math.max(...offsets) - Math.min(...offsets) > g.w * 1.2)
  assert(offsets.reduce((a, b) => a + b) / people.length < 0)
})

for (const e of model.engagements) {
  test('两军接阵后分离，保持各自兵点数量 ' + e.groups.join(' / '), () => {
    function closePairs(t) {
      const [a, b] = e.groups.map((id) => army(id, t).people)
      return a.filter((p) => b.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 18)).length
    }
    assert(closePairs(e.meet) >= 2)
    assert.equal(closePairs(e.end - 0.04), 0)
  })
}

test('文丑部溃散后，个体离开原有阵形并朝不同方向行动', () => {
  const { people, g } = army('wen-chou-1', 64.45)
  assert(people.filter((p) => Math.hypot(p.x - g.x, p.y - g.y) > g.w * 0.6).length > 10)
  assert.equal(new Set(people.map((p) => p.flip)).size, 2)
})

for (const [name, mutate] of [
  ['同阵营', (events) => (events[0].groups[1] = 'guan-yu-1')],
  ['引用失效', (events) => (events[0].groups[1] = 'invalid')],
  ['离场后接阵', (events) => (events[0].end = 47)],
  ['时间倒置', (events) => (events[0].release = 34)],
  ['重复接阵', (events) => events.push(events[0])],
]) {
  test('拒绝无效接阵数据 ' + name, () => {
    const story = structuredClone(input)
    mutate(story.engagements)
    assert.throws(() => compile(story, map), /接阵/)
  })
}

test('平移至张辽部旗帜出画，仍绘制全部可见前排', () => {
  const view = viewSize(1030, 740)
  for (const lon of [114.87, 114.871]) {
    const frame = resolveFrame(
      model,
      { ...initialState(), time: 41, lens: { mode: 'free', camera: [lon, 35.47, 8000] } },
      view
    )
    const r = plan(frame)
    const g = r.all.find((g) => g.group.person === 'zhang-liao')
    assert(g.x < 0)
    const expected = formationMembers(g, 41, frame.proj).filter(
      (p) => p.x >= 0 && p.x < view.w && p.y >= 0 && p.y < view.h
    )
    assert(expected.length >= 31)
    const visible = visibleMembers(r, frame).filter((p) => p.id === 'zhang-liao' && p.x >= 0)
    assert.equal(visible.length, expected.length)
  }
})
test('延津重叠区域优先点选实际兵俑，保留姓名牌和触控命中', () => {
  const f = resolveFrame(model, { ...initialState(), time: 63.5 }, viewSize(1030, 740))
  const r = plan(f)
  const bodies = visibleMembers(r, f).sort((a, b) => a.y - b.y)
  r.pickFigure = (x, y, pad) => pickFigure(bodies, x, y, pad)
  const x = 454.3,
    y = 488
  assert.equal(hitTest({ ...r, pickFigure: null }, x, y), 'wen-chou')
  for (const pad of [0, 5]) assert.equal(hitTest(r, x, y, pad), 'cao-cao')
  for (const m of r.labels) if (m.id) assert.equal(hitTest(r, m.cx, m.cy), m.id)
})
test('上层兵俑透明区域可点到下层，实色区域按绘制顺序选择', () => {
  function body(id, opacity) {
    const data = Uint8Array.of(0, 0, 0, opacity)
    const image = { width: 1, height: 1, getContext: () => ({ getImageData: () => ({ data }) }) }
    return { x: 10, y: 40, z: 1, id, image, alpha: 1 }
  }
  const first = body('first', 255)
  assert.equal(pickFigure([first, body('last', 0)], 10, 10), 'first')
  assert.equal(pickFigure([first, body('last', 255)], 10, 10), 'last')
})
test('接阵结束后只保留溃散朝向，两方都能进入下一段接阵', () => {
  const story = structuredClone(input)
  story.engagements.unshift({
    groups: ['chunyu-qiong-2', 'cao-cao-2'],
    start: 101.86,
    meet: 101.9,
    release: 101.95,
    end: 102,
  })
  const m = compile(story, map)
  for (const id of story.engagements[0].groups) {
    const g = m.groups.find((g) => g.id === id)
    assert.equal(encounterAt(g, 101.84).meet, 98.75)
    assert.equal(encounterAt(g, 101.85), undefined)
    assert.equal(encounterAt(g, 101.9).meet, 101.9)
    assert.equal(encounterAt(g, 102), undefined)
  }
})
