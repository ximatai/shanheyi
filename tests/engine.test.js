import test from 'node:test'
import assert from 'node:assert/strict'
import { arrange, hitTest, overlaps, within } from '../src/core/layout.js'
import { sample } from '../src/core/math.js'
import {
  projection,
  gesture,
  mercator,
  viewSize,
  scaleBar,
  kmPerDegree,
} from '../src/core/projection.js'
import { initialState, resolveFrame } from '../src/core/player.js'
import { model } from './load.js'

const normal = viewSize(1030, 740)
const camera = [114.2, 35.5, 1350]
function close(a, b, epsilon = 1e-7) {
  assert(Math.abs(a - b) < epsilon, a + ' vs ' + b)
}
const at = (t, v = normal) => resolveFrame(model, { ...initialState(), time: t }, v)

test('地图共用同一投影，任意缩放与拖动的锚点可逆', () => {
  for (let view of [normal, viewSize(300, 580), viewSize(1950, 450)]) {
    const cam = projection(camera, view, model.map.bounds)
    for (let point of [
      [70, 185],
      [view.w / 2, view.h / 2],
      [view.w - 10, 41],
    ]) {
      const p = cam.unproject(point),
        back = cam.project(p)
      point.forEach((n, i) => close(n, back[i]))
      const to = point.map((v) => v + 51)
      const zoom = projection(gesture(cam, point, to, 1.9), view, model.map.bounds)
      zoom.project(p).forEach((v, i) => close(v, to[i]))
    }
    const bar = scaleBar(cam, 115)
    assert(bar.pixels <= 115)
    close((bar.km * cam.k) / kmPerDegree(cam.lat), bar.pixels)
  }
})
test('极端画幅缩放也不会露出底图外的空白', () => {
  for (let v of [normal, viewSize(355, 688), viewSize(2048, 322), viewSize(2560, 1280)]) {
    for (let cam of [
      [0, -10, 1],
      [200, 52, 9e5],
      [112, 34, 23],
    ]) {
      const p = projection(cam, v, model.map.bounds)
      const [l, b, r, t] = p.corners
      const [w, s, e, n] = p.bounds
      assert(l >= w - 1e-9 && b >= s - 1e-9 && r <= e + 1e-9 && t <= n + 1e-9)
      close((r - l) * p.k, v.w)
      close((mercator(t) - mercator(b)) * p.k, v.h)
    }
  }
})
test('关键帧形状保真，保持非停顿航点的连续速度', () => {
  for (let track of [
    model.shots,
    ...model.groups.map((g) => g.track),
    ...model.leaders.map((a) => a.track),
  ]) {
    for (let i = 0; i < track.length - 1; i++) {
      const a = track[i],
        b = track[i + 1]
      for (let n = 0; n <= 80; n++) {
        const pos = sample(track, a[0] + ((b[0] - a[0]) * n) / 80)
        for (let j = 0; j < pos.length; j++) {
          assert(
            pos[j] >= Math.min(a[j + 1], b[j + 1]) - 1e-7 &&
              pos[j] <= Math.max(a[j + 1], b[j + 1]) + 1e-7
          )
        }
      }
    }
  }
  const waypoints = [
    [0, 0, 1],
    [2, 3, 3],
    [3, 4, 3],
  ]
  const l = sample(waypoints, 1.99999)[0],
    r = sample(waypoints, 2.00001)[0]
  close(3 - l, r - 3, 1e-8)
  assert((r - l) / 0.00002 > 0.6)
})
test('交会时两骑确实相遇，非原地擦过', () => {
  const meet = model.features.find((e) => e.kind === 'meeting')
  const distances = []
  const order = []
  for (let i = Math.ceil(meet.start * 24); i < meet.end * 24; i++) {
    const frame = at(i / 24)
    const [a, b] = meet.members.map((id) =>
      frame.proj.project(frame.units.find((u) => u.group.person === id).actor.point)
    )
    distances.push(Math.hypot(a[0] - b[0], a[1] - b[1]))
    order.push(Math.sign(a[0] - b[0]))
  }
  assert(Math.min(...distances) < 23)
  assert.notEqual(order[0], order.at(-1))
})
for (let view of [normal, viewSize(900, 600), viewSize(360, 420)]) {
  test(view.w + ' × ' + view.h + ' 标注无碰撞，人物与队伍可分别点选', () => {
    for (let i = 0; i <= 1200; i++) {
      const frame = at(i / 10, view)
      const plan = arrange(model, frame)
      for (const [j, m] of plan.labels.entries()) {
        assert(within(m.rect, view))
        if (m.id) assert.equal(hitTest(plan, m.cx, m.cy), m.id)
        for (let k = 0; k < j; k++) assert(!overlaps(m.rect, plan.labels[k].rect))
      }
      for (const g of plan.groups) {
        if (!g.visible || g.opacity < 0.5) continue
        assert(
          plan.labels.some((m) => m.id === g.group.person && m.type === 'group'),
          i + ' ' + g.group.actor.name
        )
      }
      for (const a of plan.riders) {
        if (!a.identified || a.opacity < 0.5 || a.x < 0 || a.x > view.w || a.y < 0 || a.y > view.h)
          continue
        assert(plan.labels.some((m) => m.id === a.id && m.type === 'leader'))
      }
    }
  })
}
test('关掉地名与部队均不改变地理锚点，队伍图层关闭不会遗留命中框', () => {
  const a = at(41),
    b = arrange(model, a)
  const hidden = arrange(model, { ...a, layers: { ...a.layers, units: false, places: false } })
  assert.equal(hidden.labels.length, 0)
  assert.equal(hidden.hits.length, 0)
  assert.equal(hidden.groups.length, 0)
  assert.equal(hidden.riders.length, 0)
  assert.deepEqual(
    b.all.map((g) => g.here),
    hidden.all.map((g) => g.here)
  )
})
