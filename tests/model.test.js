import test from 'node:test'
import assert from 'node:assert/strict'
import { compile } from '../src/core/model.js'
import { frameAt } from '../src/core/timeline.js'
import { initialState, update, resolveFrame } from '../src/core/player.js'
import { viewSize } from '../src/core/projection.js'
import { input, map, model } from './load.js'

test('源数据不被污染，编译结果只读，识别相同姓名用 id', () => {
  assert(!('side' in input.groups[0]))
  assert.throws(() => {
    model.groups[0].weight = 22
  })
  const renamed = structuredClone(input)
  renamed.people.forEach((p) => (p.name = '匿名'))
  const alt = compile(renamed, map)
  const x = frameAt(alt, 41)
  assert.equal(x.units.length, 8)
  assert.equal(x.units.filter((u) => u.actor).length, 2)
  assert.equal(new Set(x.units.map((u) => u.group.person)).size, 8)
})
test('从内容推导最大条长和章节总时长', () => {
  let raw = structuredClone(input)
  raw.groups[0].weight = 391
  raw.duration = 145
  const other = compile(raw, map)
  assert.equal(other.maxWeight, 391)
  assert.equal(other.chapters.at(-1).end, 145)
  assert.equal(other.beats.at(-1).end, 145)
})
for (const [label, mutate, expected] of [
  ['越界地点', (x) => (x.groups[0].track[0][1] = 50), /底图/],
  ['镜头乱序', (x) => (x.shots[1][0] = 0), /递增/],
  ['标识冲突', (x) => (x.groups[0].id = x.groups[1].id), /重复/],
  ['同期重叠', (x) => x.groups.push({ ...x.groups[0], id: 'bad' }), /重叠/],
  ['遗漏演员', (x) => x.people.shift(), /未知将领/],
  ['章节越界', (x) => (x.chapters[0].beats[1].at = 16), /段落/],
  ['引用地点失效', (x) => x.chapters[0].places.push('虚构点'), /未知地点/],
  ['剧本地图不符', (x) => (x.map = 'unbound'), /不匹配/],
  ['退场时间逆序', (x) => (x.groups[3].end = 2), /起止/],
  ['人物没有本部', (x) => (x.leaders[0].person = 'absent'), /所属队伍/],
  ['权重非法', (x) => (x.groups[1].weight = 0), /权重/],
  ['主角镜头非法', (x) => (x.leaders[0].focus = [48, 35]), /焦点/],
])
  test('拒绝' + label, () => {
    const invalid = structuredClone(input)
    mutate(invalid)
    assert.throws(() => compile(invalid, map), expected)
  })
test('每帧都可独立复现且队伍不重名，无漏章或空档', () => {
  for (let n = 0; n <= model.duration * 24; n++) {
    const x = frameAt(model, n / 24)
    assert(x.beat.at <= x.t && x.t <= x.beat.end)
    assert(x.chapter.start <= x.t && x.t <= x.chapter.end)
    assert(x.units.length > 0)
    assert.equal(new Set(x.units.map((u) => u.group.person)).size, x.units.length)
    assert(x.camera.every(Number.isFinite))
    if (n % 51 === 0) {
      frameAt(model, model.duration - x.t)
      assert.deepEqual(x, frameAt(model, x.t))
    }
  }
})
test('到片尾后暂停，重新播放恢复自动镜头', () => {
  let s = initialState()
  for (const a of [
    { type: 'follow', id: 'cao-cao' },
    { type: 'play' },
    { type: 'rate', value: 2 },
    { type: 'tick', dt: 61 },
  ])
    s = update(model, s, a)
  assert.equal(s.time, 120)
  assert.equal(s.playing, false)
  const r = update(model, s, { type: 'toggle' })
  assert.equal(r.time, 0)
  assert.equal(r.lens.mode, 'auto')
})
test('跟随本人、退场与切换阵营', () => {
  const view = viewSize(1030, 740)
  let s = update(model, initialState(), { type: 'seek', time: 41 })
  const hero = update(model, s, { type: 'follow', id: 'guan-yu' })
  const frame = resolveFrame(model, hero, view)
  assert.deepEqual(frame.target.focus, frame.target.actor.point)
  assert.deepEqual(frame.proj.project(frame.target.focus), [515, 370])
  s = update(model, s, { type: 'follow', id: 'yan-liang' })
  assert.equal(update(model, s, { type: 'seek', time: 46 }).lens.mode, 'auto')
  const zh = (t) => frameAt(model, t).units.find((u) => u.group.person === 'zhang-he')
  assert.notEqual(zh(104.99).group.faction, zh(105).group.faction)
  assert.equal(zh(105).opacity, 1)
})
