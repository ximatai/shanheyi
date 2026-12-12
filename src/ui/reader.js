import pkg from '../../package.json' with { type: 'json' }
import { brand, motto } from '../brand.js'
import { escape, indexText } from './dom.js'
import { icon } from './glyphs.js'
import { timeText } from '../core/math.js'

function source(ch) {
  return `<article class="entry">
    <div class="folio"><b>${indexText(ch.index)}　${escape(ch.title)}</b><small>${escape(ch.date)}</small></div>
    <p>${escape(ch.note)}</p>
    <div class="sources">${ch.reading.map((ref) => `<a href="${escape(ref.url)}" target="_blank" rel="noreferrer noopener">${escape(ref.title)} ${icon('external', 13)}</a>`).join('')}</div>
    <button class="jump-reading" type="button" data-go="${ch.start}">${icon('play', 13)} ${timeText(ch.start)}　从本章观看</button>
  </article>`
}
function about(model) {
  return `<article class="entry">
    <h3>怎样读这张图</h3>
    <p><strong style="color:${model.factions[0].color}">${escape(model.factions[0].title)}</strong>与<strong style="color:${model.factions[1].color}">${escape(model.factions[1].title)}</strong>的旗色与名册一致。各阵营先列较大的队伍。名册区分步兵、骑兵和步骑混编。兵俑比例与接阵动作均为演绎。</p>
    <p>所有横条使用同一标尺。鼠标停在名册上，可查看该队与全片最长横条的比例。骑兵占地较宽，比较规模请看横条。独立主将与亲随属于本部，图中车队单独标识。</p>
    <p>队形大小只表示推演中的相对规模。它不能用来推算历史人数、伤亡或两军总兵力。部队不在画面中时，名册箭头指向它所在的方向。</p>
    <h3>时间与地理</h3>
    <p>剧本按史事先后压缩时间。月份沿用农历，史书未详的走位、兵种和行程由创作设定。比例尺只适用于地表，人物与城楼按辨识需要放大。</p>
    <p>地貌以现代高程为底。古黄河、地点、林丛、田畴和营地均为示意，不能用于遗址定位。地名和部队共享同一张底图，放大只改变视野。</p>
    <h3>资料与版本</h3>
    <p>${brand} ${pkg.version}　·　${escape(model.title)}　·　${model.chapters.length} 章 ${model.beats.length} 段</p>
    <p>页面可离线保存。各章均列出取材篇目和演绎说明。</p>
    <p>© 2026 Ximatai · 引擎 MIT · 原创内容 CC BY 4.0。现代高程来自 Mapzen，SRTM 与 GMTED2010 数据由美国地质调查局提供，ETOPO1 来自 NOAA，经过重采样、晕渲和设色。</p>
    <p><a href="https://github.com/ximatai/shanheyi/blob/main/NOTICE.md" target="_blank" rel="noreferrer noopener">项目与署名</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer noopener">CC BY 4.0</a></p>
    <div class="sources"><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer noopener">Mapzen Terrain Tiles · 现代高程 ${icon('external', 13)}</a><a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer noopener">Mapzen 数据署名及许可 ${icon('external', 13)}</a></div>
  </article>`
}
function help() {
  const keys = [
    ['空格', '播放或暂停'],
    ['← / →', '后退或前进 5 秒'],
    ['[ / ]', '上一章或下一章'],
    ['＋ / −', '缩放地图'],
    ['0', '回到自动镜头'],
    ['M', '显示或收起侧栏'],
    ['F', '切换全屏'],
    ['Esc', '关闭当前浮层或结束自由观察'],
  ]
  return `<article class="entry">
   <p class="signature"><b>${brand}</b>　${motto}</p><h3>从地图出发</h3>
   <p>拖动地图自由观察，滚轮或双指缩放。点地图上的姓名、旗帜或名册中的将领跟随。再次点选，或点地图上的定位键，就能恢复自动运镜。</p>
   <p>跟随时用滚轮或双指调整远近，镜头仍会跟着主将。主将离开本队时，镜头随主将移动。拖拽地图进入自由观察，目标离场后自动恢复运镜。</p>
   <h3>回看关键时刻</h3>
   <p>拖动底部时间轴可保留当前视角。点章节名或解说下方的小段可跳转并恢复自动运镜。打开「片段」可选一段重看，开启循环后会反复播放。拖到片段外即可退出。</p>
   <h3>键盘操作</h3>
   <div class="keys">${keys.map(([a, b]) => `<div><kbd>${a}</kbd><span>${b}</span></div>`).join('')}</div>
  </article>`
}
function profile(model, unit) {
  const { group, actor } = unit
  const spans = model.groups.filter((g) => g.person === group.person).sort((a, b) => a.start - b.start)
  return `<article class="entry">
    <div class="folio"><b style="color:${group.side.color}">${escape(group.side.title)} · ${group.kind === 'mixed' ? '步骑混编' : group.kind === 'rider' ? '骑兵' : '步兵'}</b><small>${actor?.identified ? '主将离队' : '本部'}</small></div>
    <p>${escape(group.actor.note || '')}</p>
    <h3>本片出场</h3>
    <div class="appearances">${spans.map((g) => `<button type="button" data-go="${g.start}" data-person="${g.person}"><span style="color:${g.side.color}">${escape(g.side.title)} · ${g.kind === 'mixed' ? '步骑' : g.kind === 'rider' ? '骑' : '步'}</span><time>${timeText(g.start)} – ${timeText(g.end)}</time>${icon('forward', 14)}</button>`).join('')}</div>
  </article>`
}
export function createReader(root, model, app) {
  const dialog = root.querySelector('#reader'),
    heading = root.querySelector('#readerTitle')
  const body = root.querySelector('#readerBody')
  let resume = false,
    original
  function close() {
    if (!dialog.open) return
    dialog.close()
    if (original?.isConnected) original.focus({ preventScroll: true })
    if (resume) app.dispatch({ type: 'play' })
    resume = false
  }
  function show(kind, frame) {
    original = document.activeElement
    resume = app.state().playing
    if (resume) app.dispatch({ type: 'pause' })
    let title = '',
      html = ''
    if (kind === 'archive') {
      title = '史料与演绎'
      html = `<p class="reader-intro">${escape(model.title)} · 章节索引　　原文链接需联网</p><div class="disclosures">${model.chapters.map((ch) => `<details ${ch === frame.chapter ? 'open' : ''}><summary><span>${indexText(ch.index)}</span> ${escape(ch.title)} <small>${escape(ch.date)}</small> ${icon('down', 15)}</summary>${source(ch)}</details>`).join('')}</div>${about(model)}`
    } else if (kind === 'storyNote') {
      title = '本章史料与演绎'
      html = source(frame.chapter)
    } else if (kind === 'help') {
      title = '操作指南'
      html = help()
    } else if (kind === 'personInfo' && frame.target) {
      title = frame.target.group.actor.name
      html = profile(model, frame.target)
    } else {
      title = '读图说明'
      html = about(model)
    }
    heading.textContent = title
    body.innerHTML = html
    dialog.showModal()
    body.scrollTop = 0
  }
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    close()
  })
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const b = dialog.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close()
      return
    }
    const target = e.target.closest('button')
    if (!target) return
    if (target.id === 'closeReader') {
      close()
      return
    }
    if (target.dataset.go !== undefined) {
      resume = false
      close()
      app.dispatch({ type: 'jump', time: +target.dataset.go, play: true })
      if (target.dataset.person) app.follow(target.dataset.person)
    }
  })
  return { show, close, active: () => dialog.open }
}
