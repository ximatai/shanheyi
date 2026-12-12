import test from 'node:test'
import assert from 'node:assert/strict'
import { compile } from '../src/core/model.js'
import { frameAt } from '../src/core/timeline.js'
import { input, map, model } from './load.js'

const person = (id, time) => frameAt(model, time).units.find((a) => a.group.person === id)

test('每章有阅读材料和演绎说明，解说段落有足够阅读时间', () => {
  assert.equal(model.chapters.length, 6)
  assert.equal(model.beats.length, 21)
  for (let c of model.chapters) {
    assert(c.reading.length >= 2)
    assert(c.reading.every((r) => r.url.startsWith('https://zh.wikisource.org/')))
    for (let b of c.beats) {
      assert(b.end - b.at >= 4)
      assert(b.body.length / (b.end - b.at) <= 6)
    }
  }
  assert.equal(new Set(model.beats.map((b) => b.body)).size, model.beats.length)
})
test('开场曹军位置、两军相对规模和白马先锋', () => {
  assert(Math.hypot(...person('cao-cao', 0).point.map((x, i) => x - map.places['官渡'][i])) < 0.07)
  assert(person('yuan-shao', 0).group.weight > person('cao-cao', 0).group.weight)
  assert.equal(person('guan-yu', 36).group.kind, 'rider')
  assert.equal(person('zhang-liao', 36).group.kind, 'foot')
  assert(person('guan-yu', 36).actor.identified)
  assert(!person('yan-liang', 44))
})
test('百姓和粮车单列，乌巢有带队者，留营者持续在场', () => {
  assert(frameAt(model, 55).events.some((e) => e.title === '白马百姓'))
  assert(frameAt(model, 78).events.some((e) => e.title === '粮车'))
  assert(frameAt(model, 92).events.some((e) => e.title === '乌巢粮车'))
  for (const t of [94, 96, 98, 99.75]) {
    assert(person('cao-cao', t).actor.identified)
    assert(person('cao-hong', t))
  }
  assert(frameAt(model, 94).dark > frameAt(model, 101).dark)
})
test('两将原位置易帜，袁氏父子轻骑渡河，片尾仍有队伍', () => {
  for (const id of ['gao-lan', 'zhang-he']) {
    const a = person(id, 104.99999),
      b = person(id, 105)
    assert.notEqual(a.group.faction, b.group.faction)
    assert.equal(b.switched, 1)
    assert.deepEqual(a.point, b.point)
  }
  assert(person('yuan-shao', 120).group.weight < person('yuan-shao', 0).group.weight)
  assert(person('yuan-tan', 120))
  assert.equal(person('yuan-shao', 120).group.kind, 'rider')
})
for (let [name, mutate, why] of [
  ['失效引文', (s) => s.chapters[3].refs.push('none'), /史料/],
  ['链接协议', (s) => (s.sources[0].url = 'file:bad'), /HTTPS/],
  ['角色跳跃', (s) => (s.groups.find((g) => g.id === 'cao-cao-2').track[0][1] += 0.3), /交接坐标/],
  [
    '交会人物无效',
    (s) => (s.features.find((f) => f.kind === 'meeting').members[0] = 'yuan-shao'),
    /交会/,
  ],
  ['复播倒序', (s) => (s.presets[0].end = s.presets[0].time), /回放入口/],
])
  test('内容校验拒绝' + name, () => {
    const bad = structuredClone(input)
    mutate(bad)
    assert.throws(() => compile(bad, map), why)
  })

test('延津的小队与前后编组连续衔接，图例和地标一致', () => {
  const before = person('cao-cao', 58),
    during = person('cao-cao', 62),
    after = person('cao-cao', 69)
  assert.equal(before.group.kind, 'foot')
  assert.equal(during.group.kind, 'rider')
  assert.equal(after.group.kind, 'foot')
  assert(during.group.weight < person('wen-chou', 62).group.weight)
  assert.equal(model.map.landmarks['延津'], 'ford')
  assert.equal(model.map.landmarks['乌巢'], 'granary')
})
test('交会起点可与独立表演起点重合，首帧镜头依然有效', () => {
  const raw = structuredClone(input),
    lead = raw.leaders[0]
  lead.focus[0] = lead.start
  const alt = compile(raw, map)
  const first = frameAt(alt, lead.start).units.find((u) => u.group.person === lead.person)
  assert(first.focus.every(Number.isFinite))
})
