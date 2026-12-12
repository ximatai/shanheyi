import { clamp } from './math.js'
import { frameAt } from './timeline.js'
import { projection } from './projection.js'

export const director = () => ({ mode: 'auto' })
export const defaultLayers = () => ({
  units: true,
  places: true,
  trails: true,
  landscape: true,
  locator: false,
})
export function initialState() {
  return {
    time: 0,
    playing: false,
    rate: 1,
    lens: director(),
    layers: defaultLayers(),
    roster: true,
    clip: null,
    repeat: false,
  }
}
function seek(model, state, time) {
  const position = clamp(time, 0, model.duration)
  const lens = state.lens
  const lost =
    lens.mode === 'follow' && !frameAt(model, position).units.some((u) => u.group.person === lens.id)
  const clip = state.clip && position >= state.clip.time && position < state.clip.end ? state.clip : null
  return {
    ...state,
    clip,
    time: position,
    playing: state.playing && position < model.duration,
    lens: lost ? director() : lens,
  }
}
// All inputs, including key events and timers, use this one transition function.
// It never reads the DOM or the system clock.
export function update(model, state, action) {
  switch (action.type) {
    case 'tick': {
      if (!state.playing) return state
      const next = state.time + Math.max(0, action.dt) * state.rate,
        clip = state.clip
      if (clip && next >= clip.end) {
        if (state.repeat) {
          const offset = (next - clip.end) % (clip.end - clip.time)
          return seek(model, state, clip.time + offset)
        }
        return seek(model, { ...state, playing: false, clip: null }, clip.end)
      }
      return seek(model, state, next)
    }
    case 'clip': {
      const clip = model.presets[action.index]
      if (!clip) return state
      return { ...state, time: clip.time, clip, playing: true, lens: director() }
    }
    case 'clearClip':
      return { ...state, clip: null }
    case 'repeat':
      return { ...state, repeat: !state.repeat }

    case 'play':
      return {
        ...state,
        playing: true,
        ...(state.time >= model.duration ? { time: 0, lens: director() } : null),
      }
    case 'pause':
      return { ...state, playing: false }
    case 'toggle':
      return update(model, state, { type: state.playing ? 'pause' : 'play' })
    case 'rate':
      return { ...state, rate: clamp(action.value, 0.25, 4) }
    case 'seek':
      return seek(model, state, action.time)
    case 'jump':
      return seek(
        model,
        { ...state, clip: null, lens: director(), playing: action.play ?? state.playing },
        action.time
      )
    case 'home':
      return { ...state, lens: director() }
    case 'free':
      return { ...state, lens: { mode: 'free', camera: action.camera } }
    case 'follow': {
      const already = state.lens.mode === 'follow' && state.lens.id === action.id
      const unit = frameAt(model, state.time).units.find((u) => u.group.person === action.id)
      if (already || !unit) return { ...state, lens: director() }
      return {
        ...state,
        lens: { mode: 'follow', id: action.id, zoom: clamp(action.zoom ?? 3950, 240, 10500) },
        layers: { ...state.layers, units: true },
      }
    }
    case 'zoomFollow':
      return state.lens.mode === 'follow'
        ? { ...state, lens: { ...state.lens, zoom: clamp(action.zoom, 240, 10500) } }
        : state
    case 'layer': {
      const on = !state.layers[action.key]
      if (!Object.hasOwn(state.layers, action.key)) return state
      const drop = action.key === 'units' && !on && state.lens.mode === 'follow'
      return {
        ...state,
        lens: drop ? director() : state.lens,
        layers: { ...state.layers, [action.key]: on },
      }
    }
    case 'roster':
      return { ...state, roster: !state.roster }
    default:
      throw new Error('未知播放动作 ' + action.type)
  }
}
export function resolveFrame(model, state, view) {
  const frame = frameAt(model, state.time)
  const { mode, id, zoom } = state.lens
  const target = mode === 'follow' ? frame.units.find((u) => u.group.person === id) : null
  const [x, y, k] = target ? [...target.focus, zoom] : mode === 'free' ? state.lens.camera : frame.camera
  const proj = projection([x, y, k * view.unit], view, model.map.bounds)
  return { ...frame, target, proj, layers: state.layers, directed: mode === 'auto' }
}
