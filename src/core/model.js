import { seed, sample } from './math.js'
const finite = Number.isFinite
const text = (value) => typeof value === 'string' && value.trim().length > 0
function check(ok, path, reason) {
  if (!ok) throw new Error(path + ' · ' + reason)
}
function array(items, name, min = 1) {
  check(Array.isArray(items) && items.length >= min, name, '至少需要 ' + min + ' 项')
  return items
}
function table(items, name) {
  const map = new Map()
  for (const [i, item] of array(items, name).entries()) {
    check(
      text(item.id) && /^[a-z0-9-]+$/.test(item.id),
      name + '[' + i + ']',
      '标识应使用小写字母、数字与连字符'
    )
    check(!map.has(item.id), name, '重复标识 ' + item.id)
    map.set(item.id, item)
  }
  return map
}
function increasing(values, path) {
  values.forEach((v, i) =>
    check(finite(v) && (!i || values[i - 1] < v), path + '[' + i + ']', '时间需要严格递增')
  )
}
function frozen(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    for (const v of Object.values(obj)) frozen(v)
    Object.freeze(obj)
  }
  return obj
}

// This is the only place where raw JSON is joined. Rendering receives references
// resolved to stable ids, never uses a display name as a database key.
export function compile(input, geography) {
  const script = structuredClone(input),
    map = structuredClone(geography)
  const { duration } = script
  check(
    text(script.title) && text(script.id) && text(script.year) && text(script.era),
    '剧本',
    '标题、年代或标识缺失'
  )
  check(finite(duration) && duration > 0, 'duration', '总时长必须大于零')
  check(script.map === map.id && text(map.id), 'map', '剧本与地图标识不匹配')
  const [w, s, e, n] = array(map.bounds, 'bounds', 4)
  check(
    map.bounds.length === 4 && map.bounds.every(finite) && w < e && s < n && s > -85 && n < 85,
    'bounds',
    '地图边界无效'
  )
  function position(pos, path) {
    check(
      Array.isArray(pos) &&
        pos.length === 2 &&
        pos.every(finite) &&
        pos[0] >= w &&
        pos[0] <= e &&
        pos[1] >= s &&
        pos[1] <= n,
      path,
      '经纬度超出底图'
    )
  }
  for (const [place, pos] of Object.entries(map.places)) position(pos, 'places.' + place)
  for (const [place, kind] of Object.entries(map.landmarks ?? {})) {
    check(
      Object.hasOwn(map.places, place) && ['ford', 'granary', 'gate'].includes(kind),
      'landmarks.' + place,
      '无效地标'
    )
  }
  for (const region of map.regions) {
    check(
      text(region.name) && finite(region.angle) && ['land', 'water'].includes(region.kind),
      'regions',
      '区域文字、倾角或类型无效'
    )
    position(region.point, region.name)
  }
  for (const river of map.rivers) {
    check(finite(river.width) && river.width > 0, river.name, '河宽无效')
    for (const pos of array(river.path, river.name, 2)) position(pos, river.name)
  }
  const factions = table(script.factions, 'factions')
  check(factions.size === 2, 'factions', '这个版本采用两方图例')
  const persons = table(script.people, 'people')
  for (const p of persons.values()) check(text(p.name) && text(p.flag), p.id, '缺少姓名或旗号')
  for (const [index, faction] of script.factions.entries()) {
    check(text(faction.title) && /^#[0-9a-f]{6}$/i.test(faction.color), faction.id, '阵营名或颜色无效')
    faction.index = index
  }
  function span(item, path) {
    check(
      [item.start, item.end].every(finite) &&
        0 <= item.start &&
        item.start < item.end &&
        item.end <= duration,
      path,
      '起止秒超出范围'
    )
  }
  function track(keys, dim, path) {
    array(keys, path)
    for (const [i, key] of keys.entries()) {
      const loc = path + '[' + i + ']'
      check(Array.isArray(key) && key.length === dim && key.every(finite), loc, '关键帧维度或数值有误')
      check(key[0] >= 0 && key[0] <= duration, loc, '关键帧超出总时长')
      if (dim >= 3) position(key.slice(1, 3), loc)
      if (dim === 4) check(key[3] > 0, loc, '镜头倍率必须为正')
      if (dim === 2) check(key[1] >= 0 && key[1] <= 1, loc, '亮度范围为 0 至 1')
    }
    increasing(
      keys.map((k) => k[0]),
      path
    )
  }
  track(script.shots, 4, 'shots')
  track(script.light, 2, 'light')
  const sources = table(script.sources, 'sources')
  for (const item of sources.values()) {
    check(
      text(item.title) && text(item.url) && item.url.startsWith('https://'),
      'sources.' + item.id,
      '缺少篇名或 HTTPS 链接'
    )
    check(new URL(item.url).protocol === 'https:', item.id, '只支持 HTTPS 链接')
  }
  const chapters = script.chapters
  table(chapters, 'chapters')
  check(chapters[0].start === 0, 'chapters', '第一章必须从 0 秒开始')
  increasing(
    chapters.map((c) => c.start),
    'chapters'
  )
  const beats = []
  for (const [i, ch] of chapters.entries()) {
    ch.index = i
    ch.end = chapters[i + 1]?.start ?? duration
    span(ch, ch.id)
    check(text(ch.title) && text(ch.date), ch.id, '缺少章节名或日期')
    check(text(ch.note) && text(ch.summary), ch.id, '缺少本章摘要或解读')
    ch.reading = array(ch.refs, ch.id + '.refs').map((id) => {
      check(sources.has(id), ch.id, '未知史料 ' + id)
      return sources.get(id)
    })
    for (const place of ch.places) check(Object.hasOwn(map.places, place), ch.id, '未知地点 ' + place)
    const cues = array(ch.beats, ch.id + '.beats')
    check(cues[0].at === ch.start, ch.id, '首个段落必须对齐章首')
    increasing(
      cues.map((c) => c.at),
      ch.id + '.beats'
    )
    for (const [j, beat] of cues.entries()) {
      check(text(beat.body) && text(beat.title) && beat.at < ch.end, ch.id, '段落越界或缺少正文')
      beat.index = beats.length
      beat.end = cues[j + 1]?.at ?? ch.end
      beat.chapter = i
      beats.push(beat)
    }
  }
  const groupsById = table(script.groups, 'groups')
  const segments = new Map()
  for (const group of script.groups) {
    span(group, group.id)
    check(persons.has(group.person), group.id, '未知将领 ' + group.person)
    check(factions.has(group.faction), group.id, '未知阵营 ' + group.faction)
    check(['foot', 'rider', 'mixed'].includes(group.kind), group.id, '兵种配置有误')
    check(
      Number.isInteger(group.weight) && group.weight > 0 && group.weight <= 2048,
      group.id,
      '图示权重应为 1 至 2048 的整数'
    )
    track(group.track, 3, group.id + '.track')
    for (const field of ['disperse', 'tilt']) {
      const range = group[field]
      if (range)
        check(
          range.length === 2 &&
            range.every(finite) &&
            range[0] >= group.start &&
            range[1] > range[0] &&
            range[1] <= group.end,
          group.id,
          field + ' 区间无效'
        )
    }
    group.actor = persons.get(group.person)
    group.side = factions.get(group.faction)
    group.seed = seed(group.person)
    if (!segments.has(group.person)) segments.set(group.person, [])
    segments.get(group.person).push(group)
  }
  for (const schedule of segments.values()) {
    schedule.sort((a, b) => a.start - b.start)
    for (const [i, g] of schedule.entries()) {
      const prev = schedule[i - 1],
        next = schedule[i + 1]
      check(!prev || prev.end <= g.start, g.id, '同一人的出场时间重叠')
      g.enter = g.start > 0 && prev?.end !== g.start
      g.exit = g.end < duration && next?.start !== g.end
      if (prev?.end === g.start) {
        const last = sample(prev.track, prev.end),
          first = sample(g.track, g.start)
        check(
          last.every((n, k) => Math.abs(n - first[k]) < 1e-7),
          g.id,
          '连续编组的交接坐标不一致'
        )
        g.changedSide = g.faction !== prev.faction
        g.changedRole = g.kind !== prev.kind
      }
      g.aboutToChange = next?.start === g.end && next.kind !== g.kind
    }
  }
  // Each encounter binds two simultaneously visible group segments.
  if (script.engagements !== undefined) array(script.engagements, 'engagements', 0)
  for (const event of script.engagements ?? []) {
    const id = '接阵 ' + event.groups
    span(event, id)
    increasing([event.start, event.meet, event.release, event.end], id)
    const pair = array(event.groups, id, 2).map((k) => groupsById.get(k))
    check(
      pair.length === 2 &&
        pair.every((g) => g && g.start <= event.start && g.end >= event.end) &&
        pair[0].faction !== pair[1].faction,
      id,
      '需要同时在场的两方编组'
    )
    for (const [i, g] of pair.entries()) {
      g.encounters ??= []
      check(
        g.encounters.every((a) => a.end <= event.start || event.end <= a.start),
        id,
        '接阵时间重叠'
      )
      g.encounters.push({ ...event, other: pair[1 - i].track })
    }
  }
  for (const g of script.groups) g.encounters?.sort((a, b) => a.start - b.start)
  for (const event of script.leaders) {
    const id = event.person
    span(event, '人物 ' + id)
    track(event.track, 3, id + '.track')
    const parent = segments.get(id)?.find((g) => g.start <= event.start && g.end >= event.end)
    check(parent, id, '独立角色没有同期的所属队伍')
    check(!parent.leader, id, '一个出场段只能关联一条人物动画')
    check(
      Array.isArray(event.focus) &&
        event.focus.length === 2 &&
        event.focus.every(finite) &&
        event.focus[0] >= event.start &&
        event.focus[1] <= event.end &&
        event.focus[1] > event.focus[0],
      id,
      '人物焦点区间越界'
    )
    check(Number.isInteger(event.escort) && event.escort >= 0 && event.escort <= 32, id, '亲随数无效')
    parent.leader = event
  }
  for (const feature of script.features) {
    span(feature, feature.kind)
    if (feature.kind === 'meeting') {
      const members = array(feature.members, 'meeting.members', 2)
      check(
        members.length === 2 &&
          new Set(members).size === 2 &&
          members.every((id) =>
            script.leaders.some(
              (a) => a.person === id && a.start <= feature.start && a.end >= feature.end
            )
          ),
        'meeting',
        '交会必须引用同时在场的两个独立人物'
      )
      continue
    }
    if (feature.kind === 'convoy') {
      check(text(feature.title), 'convoy', '缺少车队名称')
      track(feature.track, 3, 'convoy.track')
      continue
    }
    position(feature.point, feature.kind)
    check(['glow', 'camp'].includes(feature.kind), feature.kind, '图层类型未知')
    if (feature.kind === 'camp') {
      check(
        factions.has(feature.faction) &&
          Number.isInteger(feature.size) &&
          feature.size > 0 &&
          feature.size <= 80,
        'camp',
        '营地数据无效'
      )
      feature.side = factions.get(feature.faction)
    }
  }
  for (const preset of script.presets) {
    check(
      text(preset.title) &&
        finite(preset.time) &&
        preset.time >= 0 &&
        preset.time < duration &&
        finite(preset.end) &&
        preset.end > preset.time &&
        preset.end <= duration,
      'presets',
      '无效回放入口'
    )
  }
  return frozen({ ...script, map, beats, maxWeight: Math.max(...script.groups.map((g) => g.weight)) })
}
