import test from 'node:test'
import assert from 'node:assert/strict'
import { model } from './load.js'
import { createPlanner } from '../src/core/continuity.js'
import { labelKey, overlaps, within, hitTest } from '../src/core/layout.js'
import { initialState, resolveFrame } from '../src/core/player.js'
import { viewSize } from '../src/core/projection.js'

function widgets(view) {
  const { w, h } = view
  if (w < 540)
    return [
      { x: 8, y: 8, w: 130, h: 42 },
      { x: w - 122, y: 8, w: 115, h: 42 },
      { x: 6, y: h - 56, w: 95, h: 50 },
      { x: w - 53, y: h - 62, w: 47, h: 56 },
    ]
  return [
    { x: 14, y: 14, w: 150, h: 46 },
    { x: w - 88, y: 14, w: 70, h: 83 },
    { x: 19, y: h - 67, w: 146, h: 49 },
    { x: w - 68, y: h - 147, w: 50, h: 130 },
  ]
}
function at(time, view) {
  return resolveFrame(model, { ...initialState(), time }, view)
}
test('冷启动、分段边界和乱序跳转不改变姓名牌坐标', () => {
  const view = viewSize(1112, 735),
    plan = createPlanner(model)
  for (const t of [0, 8, 15.35, 15.36, 21.9, 40.3, 41.2, 78, 96.1, 99, 105.7, 120]) {
    const f = at(t, view)
    const once = plan(f, widgets(view)).labels
    for (const j of [0, 12, 27, 42, 59, 74, 88, 104, 118, 35]) plan(at(j, view), widgets(view))
    assert.deepEqual(plan(f, widgets(view)).labels, once)
    assert.deepEqual(createPlanner(model)(f, widgets(view)).labels, once)
  }
})
for (const [w, h] of [
  [1112, 735],
  [754, 553],
  [390, 576],
  [320, 303],
]) {
  test(w + ' × ' + h + ' 带控件画面所有可见部队都可点选，标注互不遮挡', () => {
    const view = viewSize(w, h),
      blocks = widgets(view),
      plan = createPlanner(model)
    for (let n = 0; n <= 1200; n++) {
      const t = n / 10,
        f = at(t, view),
        result = plan(f, blocks)
      for (const [i, m] of result.labels.entries()) {
        assert(within(m.rect, view))
        assert(!blocks.some((b) => overlaps(m.rect, b)))
        if (m.id) assert.equal(hitTest(result, m.cx, m.cy), m.id)
        for (let j = 0; j < i; j++) assert(!overlaps(m.rect, result.labels[j].rect))
      }
      for (const g of result.groups) {
        if (!g.visible || g.opacity < 0.5) continue
        assert(
          result.labels.some((m) => m.id === g.group.person && m.type === 'group'),
          g.group.person + ' at ' + t
        )
      }
      for (const r of result.riders) {
        if (!r.identified || r.opacity < 0.5 || r.x < 0 || r.x > w || r.y < 0 || r.y > h) continue
        assert(
          result.labels.some((m) => m.id === r.id && m.type === 'leader'),
          r.id + ' at ' + t
        )
      }
    }
  })
}
test('常规自动镜头下，主将名牌全片不发生大幅跳位', () => {
  const view = viewSize(1112, 735),
    plan = createPlanner(model)
  let old = new Map(),
    jump = 0,
    chief = 0
  for (let i = 0; i <= model.duration * 24; i++) {
    const res = plan(at(i / 24, view)),
      now = new Map()
    for (const m of res.labels) {
      const key = labelKey(m),
        p = old.get(key)
      now.set(key, m)
      if (!p || m.alpha <= 0.9) continue
      const d = Math.hypot(m.cx - m.x - (p.cx - p.x), m.cy - m.y - (p.cy - p.y))
      if (d > 35 * res.style.ui) {
        jump++
        if (m.type === 'leader') chief++
      }
    }
    old = now
  }
  console.log('地图标注大幅跳位 ' + jump + ' 次，独立主将 ' + chief + ' 次')
  assert.equal(chief, 0)
  assert(jump < 55)
})

for (const fps of [24, 30]) {
  test('官渡成片 ' + fps + ' fps，检查短暂闪现和高不透明度标注跳位', () => {
    const view = viewSize(1528, 930)
    const blocks = [
      { x: 1407, y: 12, w: 105, h: 136 },
      { x: 20, y: 836, w: 185, h: 75 },
    ]
    const plan = createPlanner(model)
    const changed = new Map()
    let last = new Map(),
      observed = 0
    for (let i = 0; i < model.duration * fps; i++) {
      const result = plan(at(i / fps, view), blocks)
      const now = new Map()
      for (const m of result.labels) {
        const id = labelKey(m),
          prev = last.get(id)
        now.set(id, m)
        if (m.alpha > 0.7) observed++
        if (!prev || Math.min(prev.alpha, m.alpha) <= 0.7) continue
        const jump = Math.hypot(m.cx - m.x - (prev.cx - prev.x), m.cy - m.y - (prev.cy - prev.y))
        assert(jump <= 30, id + ' 换边未过渡 ' + i / fps)
      }
      for (const r of result.regions) now.set('region|' + r.name, r)
      for (const id of new Set([...last.keys(), ...now.keys()])) {
        if (now.has(id) === last.has(id)) continue
        const previous = changed.get(id)
        if (previous != null) assert(i - previous > 5, id + ' 短暂显隐 ' + i / fps)
        changed.set(id, i)
      }
      last = now
    }
    assert(observed > fps * model.duration * 9, '应保留主要标注的可读时间')
  })
}

for (const lens of [
  { mode: 'follow', id: 'guan-yu', zoom: 3950 },
  { mode: 'free', camera: [114.8, 35.47, 3950] },
]) {
  test(lens.mode + ' 白马段在控件避让和镜头切换后仍保持标注连续', () => {
    const view = viewSize(1030, 740),
      blocks = widgets(view),
      plan = createPlanner(model)
    const frame = (time) => resolveFrame(model, { ...initialState(), time, lens }, view)
    let old = new Map(),
      visible = 0,
      total = 0
    for (let i = 29 * 30; i < 51 * 30; i++) {
      const now = new Map()
      for (const m of plan(frame(i / 30), blocks).labels) {
        const id = labelKey(m),
          prev = old.get(id)
        now.set(id, m)
        total++
        if (m.alpha > 0.7) visible++
        if (!prev || Math.min(prev.alpha, m.alpha) <= 0.7) continue
        assert(
          Math.hypot(m.cx - m.x - prev.cx + prev.x, m.cy - m.y - prev.cy + prev.y) <= 30,
          id + ' 跳位 ' + i / 30
        )
      }
      old = now
    }
    assert(visible > total * 0.85 && visible > 1000)
    const before = plan(frame(31.63), blocks).labels
    plan(at(97, view), blocks)
    assert.deepEqual(plan(frame(31.63), blocks).labels, before)
  })
}
