import { brand } from './brand.js'
import { compile } from './core/model.js'
import { mountFilm } from './render/film.js'
import { mount } from './ui/app.js'

async function boot() {
  const terrain = document.querySelector('#terrain')
  const script = document.querySelector('#scenario')
  const { story, map } = JSON.parse(script.textContent)
  const model = compile(story, map)
  document.title = brand + ' · ' + model.title
  await terrain.decode()
  script.remove()
  terrain.remove()
  if (location.hash === '#film') return mountFilm(document.querySelector('#app'), model, terrain)
  mount(document.querySelector('#app'), model, terrain)
}
boot().catch((error) => {
  console.error(error)
  document.querySelector('#app').textContent =
    '无法展开地图。请确认文件完整，并使用新版浏览器打开。' + error.message
})
