import { clamp } from './math.js'
const R = Math.PI / 180
export const mercator = (lat) => Math.asinh(Math.tan(lat * R)) / R
export const latitude = (y) => Math.atan(Math.sinh(y * R)) / R
export const kmPerDegree = (lat) => 111.195 * Math.cos(lat * R)

// A camera is [longitude, latitude, pixels per degree]. The logical viewport
// excludes controls. Raster, vectors, labels and pointer gestures share this transform.
export function fitCamera(camera, view, bounds) {
  const [west, south, east, north] = bounds
  const low = mercator(south),
    high = mercator(north)
  const min = Math.max(view.w / (east - west), view.h / (high - low))
  const k = clamp(camera[2], min, Math.max(min, view.unit * 10500))
  const halfX = view.w / (2 * k),
    halfY = view.h / (2 * k)
  return [
    clamp(camera[0], west + halfX, east - halfX),
    latitude(clamp(mercator(camera[1]), low + halfY, high - halfY)),
    k,
  ]
}
export function projection(camera, view, bounds) {
  const fitted = fitCamera(camera, view, bounds)
  const [lon, lat, k] = fitted,
    my = mercator(lat)
  const { w, h } = view
  const project = ([x, y]) => [w / 2 + (x - lon) * k, h / 2 + (my - mercator(y)) * k]
  const unproject = ([x, y]) => [lon + (x - w / 2) / k, latitude(my - (y - h / 2) / k)]
  const corners = [...unproject([0, h]), ...unproject([w, 0])]
  return { project, unproject, corners, camera: fitted, lon, lat, k, view, bounds }
}
export function viewSize(w, h) {
  // Art direction is authored against the unobscured map, not the whole window.
  return { w, h, unit: Math.min(w / 1030, h / 740) }
}
export function gesture(proj, from, to, factor) {
  const [x, y] = proj.unproject(from)
  const { view, bounds } = proj
  const k = fitCamera([x, y, proj.k * factor], view, bounds)[2]
  return fitCamera(
    [x - (to[0] - view.w / 2) / k, latitude(mercator(y) + (to[1] - view.h / 2) / k), k],
    view,
    bounds
  )
}
export function scaleBar(proj, width = 105) {
  const pixels = proj.k / kmPerDegree(proj.lat),
    ideal = width / pixels
  const power = 10 ** Math.floor(Math.log10(ideal))
  const km = power * [1, 2, 5, 10].filter((n) => n * power <= ideal).at(-1)
  return { pixels: km * pixels, km }
}

// Keep the entire geographic extent inside the optional locator. It reuses the
// terrain projection. Only the viewport marker has a minimum screen size.
export function overview(bounds, width, height, padding = 3) {
  const [west, south, east, north] = bounds
  const dx = east - west,
    dy = mercator(north) - mercator(south)
  const k = Math.min((width - padding * 2) / dx, (height - padding * 2) / dy)
  const area = { x: (width - dx * k) / 2, y: (height - dy * k) / 2, w: dx * k, h: dy * k }
  const project = ([x, y]) => [area.x + (x - west) * k, area.y + (mercator(north) - mercator(y)) * k]
  function viewport(corners) {
    const [l, b, r, t] = corners
    const [x0, y0] = project([l, t]),
      [x1, y1] = project([r, b])
    const w = Math.min(area.w, Math.max(10, x1 - x0)),
      h = Math.min(area.h, Math.max(10, y1 - y0))
    return {
      x: clamp((x0 + x1 - w) / 2, area.x, area.x + area.w - w),
      y: clamp((y0 + y1 - h) / 2, area.y, area.y + area.h - h),
      w,
      h,
    }
  }
  return { project, area, viewport }
}
