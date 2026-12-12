import { indexText, escape } from './dom.js'
import { timeText } from '../core/math.js'
import { icon } from './glyphs.js'
import { scaleBar, mercator, overview } from '../core/projection.js'

function replaceText(node, value) {
  if (node.textContent !== value) node.textContent = value
}
function toggleLabel(btn, label, glyph, size = 18) {
  if (btn.title === label && btn.dataset.icon === glyph) return
  btn.title = label
  btn.setAttribute('aria-label', label)
  btn.dataset.icon = glyph
  btn.innerHTML = icon(glyph, size)
}
function activated(el, yes, state = 'aria-pressed') {
  const value = String(yes)
  if (el.getAttribute(state) !== value) el.setAttribute(state, value)
}

function createLocator(canvas, model, terrain) {
  const [west, south, east, north] = model.map.bounds
  const w = canvas.width
  const ratio = (mercator(north) - mercator(south)) / (east - west)
  const h = Math.round(w * Math.min(1, Math.max(0.55, ratio)))
  canvas.height = h
  const c = canvas.getContext('2d')
  const { area, project, viewport } = overview(model.map.bounds, w, h)
  let background
  function drawBase() {
    const base = document.createElement('canvas')
    base.width = w
    base.height = h
    const paint = base.getContext('2d')
    paint.fillStyle = '#263c34'
    paint.fillRect(0, 0, w, h)
    paint.drawImage(terrain, area.x, area.y, area.w, area.h)
    paint.lineWidth = 2
    paint.strokeStyle = '#356c70'
    for (const river of model.map.rivers) {
      paint.beginPath()
      for (const point of river.path) paint.lineTo(...project(point))
      paint.stroke()
    }
    return base
  }
  return (state, frame) => {
    canvas.hidden = !state.layers.locator
    if (canvas.hidden) return
    background ??= drawBase()
    c.drawImage(background, 0, 0)
    const { x, y, w: vw, h: vh } = viewport(frame.proj.corners)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.rect(x, y, vw, vh)
    c.fillStyle = '#16312d42'
    c.fill('evenodd')
    c.strokeStyle = '#fff1bc'
    c.lineWidth = 6
    c.strokeRect(x, y, vw, vh)
    c.strokeStyle = '#932d18'
    c.lineWidth = 3
    c.strokeRect(x, y, vw, vh)
  }
}

export function createDisplay(root, model, renderer, terrain) {
  const q = (selector) => root.querySelector(selector)
  const el = Object.fromEntries([...root.querySelectorAll('[id]')].map((n) => [n.id, n]))
  const modeIcons = { follow: 'lens', auto: 'auto', free: 'free' }
  const modes = { follow: '跟随中', auto: '自动运镜', free: '自由观察' }
  const listNodes = new Map(),
    icons = new Map()
  const locate = createLocator(el.locator, model, terrain)
  for (const side of model.factions)
    for (const kind of ['foot', 'rider']) icons.set(side.id + kind, renderer.icon(side.index, kind))
  let chapter = -1,
    beat = -1,
    cast = '',
    mode = '',
    flags = '',
    focus = '',
    lastClip
  function roster(plan) {
    const key = plan.all.map((g) => g.group.id).join('/')
    if (cast !== key) {
      const scroll = el.groups.scrollTop
      const old = document.activeElement?.dataset?.follow
      const count = plan.all.length
      replaceText(el.count, String(count))
      replaceText(q('#mobileRoster b'), String(count))
      listNodes.clear()
      el.groups.innerHTML = model.factions
        .map((side) => {
          const active = plan.all.filter((g) => g.side === side.index)
          if (!active.length) return ''
          const rows = active
            .map((g) => {
              const p = g.group
              const name = escape(p.actor.name)
              const kind = p.kind === 'mixed' ? '步骑' : p.kind === 'rider' ? '骑' : '步'
              return `<button class="unit" type="button" data-follow="${p.person}" aria-pressed="false" aria-label="跟随${name}，${escape(side.title)}，${kind}兵">
            <span class="name"><i></i>${name}</span>
            <span class="kind"><img alt="" src="${icons.get(side.id + (p.kind === 'mixed' ? 'rider' : p.kind))}">${kind}</span>
            <span class="amount" aria-hidden="true"><i style="width:${(100 * p.weight) / model.maxWeight}%"></i></span>
            <span class="direction" aria-hidden="true"></span></button>`
            })
            .join('')
          return `<div class="army" style="--side:${side.color}"><div class="team"><span>${icon('flag', 15)} ${escape(side.title)}</span><i></i><small>${active.length} 部</small></div>${rows}</div>`
        })
        .join('')
      for (const row of el.groups.querySelectorAll('button')) {
        listNodes.set(row.dataset.follow, row)
        if (old === row.dataset.follow) row.focus({ preventScroll: true })
      }
      el.groups.scrollTop = scroll
      cast = key
    }
    for (const g of plan.all) {
      const row = listNodes.get(g.group.person)
      if (!row) continue
      const status = g.selected ? 'follow' : g.arrow || ''
      if (row.dataset.status === status) continue
      row.dataset.status = status
      const share = Math.round((100 * g.group.weight) / model.maxWeight)
      const scale =
        g.group.weight === model.maxWeight
          ? '为全片最大'
          : share
            ? '约为最长横条的 ' + share + '%'
            : '小于最长横条的 1%'
      const heading = g.arrow && !g.selected ? '画外 ' + g.arrow + '　' : ''
      const identity =
        g.group.actor.name + '，' + g.group.side.title + '，' + (g.mounted ? '骑兵' : '步兵')
      const action = g.selected ? '结束跟随' : '跟随'
      row.title = heading + action + g.group.actor.name + '　·　图示规模' + scale
      row.setAttribute('aria-label', heading + action + identity + '，图示规模' + scale)
      row.classList.toggle('offscreen', !!g.arrow)
      activated(row, g.selected)
      row.lastElementChild.innerHTML = g.selected ? icon('lens', 15) : g.arrow
    }
  }
  function timeline(state, frame) {
    const ch = frame.chapter,
      b = frame.beat
    if (ch.index !== chapter) {
      replaceText(el.chapterNo, '第 ' + indexText(ch.index) + ' 章')
      replaceText(el.date, ch.date)
      replaceText(el.chapterTitle, ch.title)
      el.cues.innerHTML = ch.beats
        .map(
          (item) =>
            `<button type="button" data-beat="${item.index}" title="${timeText(item.at)}　${escape(item.title)}" aria-label="跳到${escape(item.title)}"></button>`
        )
        .join('')
      for (const step of el.chapters.children) {
        if (+step.dataset.chapter === ch.index) step.setAttribute('aria-current', 'step')
        else step.removeAttribute('aria-current')
      }
      el.prev.disabled = ch.index === 0 && frame.t < 0.15
      el.next.disabled = ch.index === model.chapters.length - 1
      chapter = ch.index
    }
    if (!ch.index) el.prev.disabled = frame.t < 0.15
    if (b.index !== beat) {
      replaceText(el.cueTitle, b.title)
      replaceText(el.body, b.body)
      replaceText(el.caption, b.body)
      for (const n of el.cues.children) {
        n.classList.toggle('past', +n.dataset.beat < b.index)
        if (+n.dataset.beat === b.index) n.setAttribute('aria-current', 'step')
        else n.removeAttribute('aria-current')
      }
      beat = b.index
    }
    const pos = timeText(state.time)
    replaceText(el.elapsed, pos)
    el.progress.value = state.time.toFixed(2)
    const desc = pos + '　' + ch.title + '　' + b.title
    if (el.progress.getAttribute('aria-valuetext') !== desc)
      el.progress.setAttribute('aria-valuetext', desc)
    el.journey.style.setProperty('--pct', (state.time / model.duration) * 100 + '%')
    toggleLabel(
      el.play,
      state.playing ? '暂停' : state.time >= model.duration ? '重新播放' : '播放',
      state.playing ? 'pause' : state.time >= model.duration ? 'rewind' : 'play',
      24
    )
    el.endTag.hidden = state.time < model.duration || !!frame.target
    const clip = state.clip,
      tag = model.presets.indexOf(clip) + ':' + state.repeat
    if (lastClip !== tag) {
      el.clipTag.hidden = !clip
      el.clearClip.hidden = !clip
      el.portion.hidden = !clip
      if (clip) {
        el.portion.style.left = (100 * clip.time) / model.duration + '%'
        el.portion.style.width = (100 * (clip.end - clip.time)) / model.duration + '%'
        el.clipTag.firstElementChild.innerHTML =
          icon(state.repeat ? 'repeat' : 'rewind', 15) +
          ' ' +
          escape(clip.title) +
          (state.repeat ? ' · 循环' : '')
      }
      for (const n of el['clips-menu'].querySelectorAll('[data-clip]'))
        activated(n, model.presets[+n.dataset.clip] === clip)
      activated(el['clips-menu'].querySelector('[data-repeat]'), state.repeat, 'aria-checked')
      el.clips.classList.toggle('active', !!clip)
      lastClip = tag
    }
  }
  function status(state, frame) {
    const lens = state.lens.mode
    const dusk = frame.dark > 0.39
    if (root.dataset.mode !== lens) root.dataset.mode = lens
    if (root.dataset.night !== String(dusk)) root.dataset.night = dusk
    if (lens !== mode) {
      el.mode.innerHTML = icon(modeIcons[lens], 16) + '<span>' + modes[lens] + '</span>'
      el.mode.title = lens === 'auto' ? '正在按剧本自动运镜' : '点此恢复自动运镜'
      el.mode.setAttribute('aria-label', modes[lens] + '，恢复自动运镜')
      mode = lens
    }
    const target = frame.target
    const current = target?.group.id + (target?.actor?.identified ? '-actor' : '')
    if (focus !== current) {
      el.following.hidden = !target
      if (target) {
        const { group: g, actor: a } = target
        el.personInfo.innerHTML = `<i style="background:${g.side.color}"></i><span>${escape(g.actor.name)}${a?.identified ? '' : '部'}</span><small>${a?.identified ? '主将' : g.kind === 'mixed' ? '步骑' : g.kind === 'rider' ? '骑兵' : '步兵'}</small>${icon('forward', 14)}`
      }
      focus = current
    }
    const menuKey = JSON.stringify(state.layers) + '/' + state.rate
    if (flags !== menuKey) {
      for (const n of el['layers-menu'].querySelectorAll('[data-layer]'))
        activated(n, state.layers[n.dataset.layer], 'aria-checked')
      for (const n of el['rate-menu'].querySelectorAll('[data-rate]'))
        activated(n, +n.dataset.rate === state.rate)
      replaceText(el.rate.firstElementChild, state.rate + '×')
      el.locator.hidden = !state.layers.locator
      flags = menuKey
    }
    const bar = scaleBar(frame.proj, frame.proj.view.w < 380 ? 68 : frame.proj.view.w < 520 ? 76 : 118)
    replaceText(el.ruler.firstElementChild, '约 ' + Number(bar.km.toFixed(2)) + ' 公里')
    el.ruler.lastElementChild.style.width = bar.pixels + 'px'
    const z = frame.proj.k / frame.proj.view.unit
    el.plus.disabled = z > 10499.99
    const [w, s, e, n] = model.map.bounds
    el.minus.disabled =
      frame.proj.k <
        Math.max(frame.proj.view.w / (e - w), frame.proj.view.h / (mercator(n) - mercator(s))) +
          0.0001 ||
      (lens === 'follow' && z <= 240.001)
    locate(state, frame)
  }
  // CSS pixels are also the canvas's logical drawing coordinates. Reserve every
  // permanent widget before solving labels, including controls added on touch.
  function reserved() {
    const world = el.world.getBoundingClientRect()
    const list = [
      el.zoom,
      el.observer,
      el.ruler,
      el.locator,
      el.following,
      el.endTag,
      el.clipTag,
      q('.compass'),
    ]
    const blocks = []
    for (const n of list) {
      if (n.hidden) continue
      const r = n.getBoundingClientRect()
      if (!r.width || !r.height) continue
      blocks.push({
        x: r.left - world.left - 4,
        y: r.top - world.top - 4,
        w: (n === el.ruler ? Math.min(138, world.width * 0.27) : r.width) + 8,
        h: r.height + 8,
      })
    }
    return blocks
  }
  return { el, roster, timeline, status, reserved }
}
