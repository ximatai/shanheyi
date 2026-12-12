import { initialState, update, resolveFrame } from '../core/player.js'
import { viewSize } from '../core/projection.js'
import { clamp, timeText, before } from '../core/math.js'
import { createRenderer } from '../render/renderer.js'
import { gestures, glide } from './camera.js'
import { scaffold } from './dom.js'
import { createDisplay } from './display.js'
import { createReader } from './reader.js'
import { icon } from './glyphs.js'

export function mount(root, model, terrain) {
  const renderer = createRenderer(model, terrain)
  root.innerHTML = scaffold(model)
  const display = createDisplay(root, model, renderer, terrain)
  const { el } = display
  const canvas = el.map,
    c = canvas.getContext('2d', { alpha: false })
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const compact = matchMedia('(max-width: 895px), (max-height: 559px)')
  const landscape = matchMedia('(orientation: landscape)')
  let state = initialState()
  const start = Number(new URLSearchParams(location.search).get('t'))
  if (Number.isFinite(start) && start > 0) state = update(model, state, { type: 'seek', time: start })
  let activeMenu = null,
    drawer = false,
    raf = null,
    transition = null,
    last = 0
  let frame,
    plan,
    view,
    dpr = 1
  const app = {
    state: () => state,
    plan: () => plan,
    projection: () => frame?.proj,
    paintNow,
    dispatch,
    follow,
  }
  const reader = createReader(root, model, app)
  const zoom = gestures(canvas, app)
  function request() {
    if (!raf) raf = requestAnimationFrame(onFrame)
  }
  function dispatch(action) {
    const old = state
    state = update(model, state, action)
    if (
      old.playing !== state.playing ||
      action.type === 'seek' ||
      action.type === 'jump' ||
      action.type === 'clip'
    )
      last = 0
    const changed = old.lens.mode !== state.lens.mode || old.lens.id !== state.lens.id
    if (['seek', 'jump', 'free', 'clip', 'zoomFollow'].includes(action.type)) transition = null
    else if (changed && frame && !reduce.matches) {
      transition = { from: frame.proj, at: performance.now(), duration: 575 }
    }
    if (action.type === 'roster') layout()
    request()
  }
  function onFrame(stamp) {
    raf = null
    if (state.playing && !document.hidden) {
      if (last) {
        const old = state
        state = update(model, state, { type: 'tick', dt: clamp((stamp - last) / 1000, 0, 0.28) })
        if (old.lens.mode === 'follow' && state.lens.mode === 'auto') {
          el.announce.textContent = '跟随对象已退场，恢复自动运镜'
          if (!reduce.matches && frame) transition = { from: frame.proj, at: stamp, duration: 680 }
        }
        if (old.clip && state.time < old.time) transition = null
      }
      last = stamp
    } else last = 0
    paintNow(stamp)
    if ((state.playing && !document.hidden) || transition) request()
  }
  function paintNow(stamp = performance.now()) {
    if (!view) return
    frame = resolveFrame(model, state, view)
    if (transition) {
      const p = (stamp - transition.at) / transition.duration
      if (p >= 1 || p < -0.1) transition = null
      else frame = { ...frame, proj: glide(transition.from, frame.proj, p) }
    }
    display.timeline(state, frame)
    display.status(state, frame)
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    plan = renderer.draw(c, frame, display.reserved())
    display.roster(plan)
    if (!root.hasAttribute('data-ready')) root.dataset.ready = 'true'
  }
  function size() {
    const w = el.world.clientWidth,
      h = el.world.clientHeight
    if (!w || !h) return
    const pixels = clamp(window.devicePixelRatio || 1, 1, 2)
    if (view && view.w === w && view.h === h && pixels === dpr) return
    dpr = pixels
    view = viewSize(w, h)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    transition = null
    paintNow()
  }
  function layout() {
    root.classList.toggle('collapsed', !state.roster)
    root.classList.toggle('drawer', drawer)
    el.backdrop.hidden = !drawer
    const open = compact.matches ? drawer : state.roster
    const label = compact.matches
      ? drawer
        ? '收起部队名册'
        : '展开部队名册'
      : state.roster
        ? '收起侧栏'
        : '展开侧栏'
    el.sidebar.title = label
    el.sidebar.setAttribute('aria-label', label)
    el.sidebar.setAttribute('aria-expanded', open)
    el.mobileRoster.setAttribute('aria-expanded', drawer)
    if (compact.matches) {
      el.roster.inert = !drawer
      el.story.inert = drawer && !landscape.matches
    } else {
      el.roster.inert = false
      el.story.inert = false
    }
    size()
    request()
  }
  function toggleDrawer(force) {
    if (!compact.matches) {
      dispatch({ type: 'roster' })
      return
    }
    drawer = force ?? !drawer
    layout()
    if (drawer) el.closeRoster.focus({ preventScroll: true })
  }
  function follow(id) {
    if (drawer) toggleDrawer(false)
    const zoom = Math.min(6200, Math.max(3820, frame.proj.k / frame.proj.view.unit))
    dispatch({ type: 'follow', id, zoom })
  }
  function chapter(index) {
    const ch = model.chapters[clamp(index, 0, model.chapters.length - 1)]
    dispatch({ type: 'jump', time: ch.start })
  }
  function closeMenu(back = false) {
    if (!activeMenu) return
    const m = activeMenu
    el[m + '-menu'].hidden = true
    el[m].setAttribute('aria-expanded', 'false')
    activeMenu = null
    if (back) el[m].focus({ preventScroll: true })
  }
  function menu(name) {
    const opening = activeMenu !== name
    closeMenu()
    if (!opening) return
    if (drawer) toggleDrawer(false)
    activeMenu = name
    const btn = el[name],
      box = el[name + '-menu']
    box.hidden = false
    btn.setAttribute('aria-expanded', 'true')
    const anchor = btn.getBoundingClientRect()
    const max = innerWidth - box.offsetWidth - 9
    box.style.left = clamp(anchor.right - box.offsetWidth, 9, max) + 'px'
    const above = name !== 'layers'
    box.style.top =
      clamp(
        above ? anchor.top - box.offsetHeight - 10 : anchor.bottom + 10,
        8,
        innerHeight - box.offsetHeight - 8
      ) + 'px'
    if (document.activeElement === btn && btn.matches(':focus-visible'))
      box.querySelector('button').focus()
  }
  const full = () => !!(document.fullscreenElement || document.webkitFullscreenElement)
  function fullLabel() {
    const active = full() || root.classList.contains('immersive')
    const label = active ? '退出全屏' : '进入全屏'
    el.fullscreen.title = label
    el.fullscreen.setAttribute('aria-label', label)
    el.fullscreen.innerHTML = icon(active ? 'unfit' : 'fit')
    layout()
  }
  async function fullscreen() {
    const doc = document.documentElement
    try {
      if (root.classList.contains('immersive')) root.classList.remove('immersive')
      else if (full()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      else await (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc)
    } catch {
      root.classList.toggle('immersive')
      el.announce.textContent = '浏览器未提供全屏，已切换简洁视图'
    }
    fullLabel()
  }
  const actions = {
    play: () => dispatch({ type: 'toggle' }),
    restart: () => dispatch({ type: 'play' }),
    prev: () => chapter(frame.chapter.index - 1),
    next: () => chapter(frame.chapter.index + 1),
    sidebar: () => toggleDrawer(),
    caption: () => toggleDrawer(true),
    mobileRoster: () => toggleDrawer(true),
    closeRoster: () => toggleDrawer(false),
    plus: () => zoom(1.33),
    minus: () => zoom(1 / 1.33),
    fullscreen,
    cueTitle: () => dispatch({ type: 'jump', time: frame.beat.at }),
  }
  for (const name of ['mode', 'home', 'unfollow']) actions[name] = () => dispatch({ type: 'home' })
  for (const name of ['exitClip', 'clearClip']) actions[name] = () => dispatch({ type: 'clearClip' })
  for (const name of ['layers', 'rate', 'clips']) actions[name] = () => menu(name)
  for (const name of ['archive', 'help', 'storyNote', 'weight', 'personInfo'])
    actions[name] = () => reader.show(name, frame)
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (
        !activeMenu ||
        el[activeMenu].contains(e.target) ||
        el[activeMenu + '-menu'].contains(e.target)
      )
        return
      closeMenu()
    },
    true
  )
  document.addEventListener('focusin', (e) => {
    if (!activeMenu || el[activeMenu].contains(e.target) || el[activeMenu + '-menu'].contains(e.target))
      return
    closeMenu()
  })
  root.addEventListener('click', (e) => {
    if (e.target === el.backdrop) {
      toggleDrawer(false)
      return
    }
    const btn = e.target.closest('button')
    if (!btn || btn.closest('dialog')) return
    const d = btn.dataset
    if (d.follow) follow(d.follow)
    else if (d.chapter !== undefined) chapter(+d.chapter)
    else if (d.beat !== undefined) dispatch({ type: 'jump', time: model.beats[+d.beat].at })
    else if (d.layer) dispatch({ type: 'layer', key: d.layer })
    else if (d.repeat) dispatch({ type: 'repeat' })
    else if (d.rate) {
      dispatch({ type: 'rate', value: +d.rate })
      closeMenu(true)
    } else if (d.clip !== undefined) {
      dispatch({ type: 'clip', index: +d.clip })
      closeMenu(true)
    } else actions[btn.id]?.()
    if (btn === el.clearClip) closeMenu(true)
    if (e.detail > 0 && !btn.closest('.flyout') && btn.matches(':focus') && !reader.active()) btn.blur()
  })

  let scrubbing = false,
    dragPlay = false
  const bar = el.progress
  function hint(t) {
    const b = model.beats[before(model.beats, t, (beat) => beat.at)]
    el.bubble.hidden = false
    el.bubble.textContent = timeText(t) + '　' + b.title
    const hw = el.bubble.offsetWidth / 2
    el.bubble.style.left =
      clamp(
        el.track.offsetLeft + (t / model.duration) * el.track.clientWidth,
        hw,
        bar.clientWidth - hw
      ) + 'px'
  }
  bar.addEventListener('input', () => {
    dispatch({ type: 'seek', time: +bar.value })
    if (scrubbing) hint(+bar.value)
    paintNow()
  })
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    scrubbing = true
    dragPlay = state.playing
    dispatch({ type: 'pause' })
  })
  bar.addEventListener('pointermove', (e) => {
    const r = el.track.getBoundingClientRect()
    hint(scrubbing ? +bar.value : clamp((e.clientX - r.left) / r.width) * model.duration)
  })
  bar.addEventListener('pointerleave', () => {
    if (!scrubbing) el.bubble.hidden = true
  })
  function finishScrub() {
    if (!scrubbing) return
    scrubbing = false
    el.bubble.hidden = true
    bar.blur()
    if (dragPlay && state.time < model.duration) dispatch({ type: 'play' })
    dragPlay = false
  }
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, finishScrub)
  document.addEventListener('keydown', (e) => {
    if (reader.active() || e.ctrlKey || e.metaKey || e.altKey) return
    const key = e.key.toLowerCase()
    if (key === 'escape') {
      if (activeMenu) closeMenu(true)
      else if (drawer) toggleDrawer(false)
      else if (root.classList.contains('immersive')) fullscreen()
      else if (!full()) dispatch({ type: 'home' })
      return
    }
    if (e.target.matches('input,textarea,select,[contenteditable]')) {
      if (e.target === bar && key.startsWith('arrow')) {
        const sign = key === 'arrowleft' || key === 'arrowdown' ? -1 : 1
        e.preventDefault()
        dispatch({ type: 'seek', time: state.time + sign * (e.shiftKey ? 5 : 1) })
      }
      return
    }
    if (key === ' ' && e.target.closest('button,a,summary')) return
    const action = {
      ' ': actions.play,
      '[': actions.prev,
      ']': actions.next,
      arrowleft: () => dispatch({ type: 'seek', time: state.time - 5 }),
      arrowright: () => dispatch({ type: 'seek', time: state.time + 5 }),
      0: actions.home,
      '=': actions.plus,
      '+': actions.plus,
      '-': actions.minus,
      f: fullscreen,
      m: actions.sidebar,
    }[key]
    if (action) {
      e.preventDefault()
      if (!e.repeat || ['arrowleft', 'arrowright', '+', '=', '-'].includes(key)) action()
    }
  })
  document.addEventListener('visibilitychange', () => {
    last = 0
    if (!document.hidden) request()
  })
  for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
    document.addEventListener(type, fullLabel)
  window.addEventListener('resize', () => {
    closeMenu()
    size()
  })
  compact.addEventListener('change', () => {
    drawer = false
    layout()
  })
  landscape.addEventListener('change', () => {
    drawer = false
    layout()
  })
  new ResizeObserver(size).observe(el.world)
  layout()
  request()
}
