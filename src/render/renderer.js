import { createPlanner } from '../core/continuity.js'
import { createTerrain } from './terrain.js'
import { createSprites } from './sprites.js'
import { createSettlements } from './settlements.js'
import { routes, drawTroops } from './troops.js'
import { labels } from './labels.js'

// The only drawing surface for the campaign. The same function is used for a
// paused preview, during playback and when compositing the exported frames.
export function createRenderer(model, image) {
  const planner = createPlanner(model)
  const land = createTerrain(image, model.map)
  const sprites = createSprites(model)
  const settlements = createSettlements(model)
  function draw(c, frame, reserved = []) {
    const { w, h } = frame.proj.view
    const plan = planner(frame, reserved)
    c.save()
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'medium'
    land(c, frame, plan.style)
    routes(c, frame, plan)
    settlements(c, frame, plan)
    drawTroops(c, frame, plan, sprites)
    labels(c, frame, plan)
    c.restore()
    return plan
  }
  return { draw, icon: sprites.icon, paint: sprites.paint }
}
