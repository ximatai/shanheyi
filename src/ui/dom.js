import { brand, motto } from '../brand.js'
import { hills } from './landscape.js'
import { icon, seal, compass } from './glyphs.js'
import { timeText } from '../core/math.js'

export const indexText = (i) => String(i + 1).padStart(2, '0')
export const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )
export function button(id, label, glyph, caption = false, extra = '') {
  return `<button type="button" id="${id}" title="${label}" aria-label="${label}" ${extra}>${icon(glyph)}${caption ? ' <span>' + label + '</span>' : ''}</button>`
}
export const layerNames = {
  units: '部队与车队',
  places: '城邑与地名',
  trails: '行军轨迹',
  landscape: '林丛与田畴',
  locator: '全图定位框',
}
export const rates = [0.5, 0.75, 1, 1.25, 1.5, 2, 3]
function toggle(action, id, name) {
  return `<button type="button" role="switch" aria-checked="false" data-${action}="${id}"><span>${name}</span><i class="switch"></i></button>`
}
function menus(model) {
  return `<div class="flyout" id="layers-menu" hidden aria-label="地图图层">
    <div class="menu-title">地图图层</div>
    ${Object.entries(layerNames)
      .map(([id, n]) => toggle('layer', id, n))
      .join('')}
  </div>
  <div class="flyout" id="rate-menu" hidden aria-label="选择播放速度">
    <div class="menu-title">播放速度</div>
    ${rates.map((r) => `<button type="button" data-rate="${r}" aria-pressed="false"><span>${r}×${r === 1 ? '　正常' : ''}</span>${icon('check', 16)}</button>`).join('')}
  </div>
  <div class="flyout" id="clips-menu" hidden aria-label="选择回看片段">
    <div class="menu-title">关键片段</div>
    ${model.presets.map((p, i) => `<button type="button" data-clip="${i}" aria-pressed="false"><span>${icon('play', 13)} ${escape(p.title)}</span><time>${timeText(p.time)} – ${timeText(p.end)}</time></button>`).join('')}
    ${toggle('repeat', 'toggle', '循环选中片段')}
    <button id="clearClip" type="button" hidden>退出片段，继续全片</button>
  </div>`
}
function timeline(model) {
  return `<div id="journey">
    <div class="rail"><div id="track"><i id="portion"></i><b></b>
    ${model.chapters
      .slice(1)
      .map((ch) => `<i class="cut" style="left:${(100 * ch.start) / model.duration}%"></i>`)
      .join('')}
    <i class="head"></i></div>
    <input type="range" id="progress" aria-label="战役进度" min="0" max="${model.duration}" step="0.01" value="0">
    <div id="bubble" hidden></div></div>
    <nav id="chapters" aria-label="按章节跳转">
      ${model.chapters.map((ch) => `<button type="button" data-chapter="${ch.index}" style="--span:${ch.end - ch.start}" title="${timeText(ch.start)}　${escape(ch.title)}"><b>${indexText(ch.index)}</b><span>${escape(ch.title)}</span></button>`).join('')}
    </nav>
  </div>`
}
export function scaffold(model) {
  return `<header class="mast">
   <div class="brand" title="${motto}">${seal}<span class="wordmark"><b>${brand}</b><small>${motto}</small></span></div>
   <h1>${escape(model.title)}</h1><span class="epoch">${escape(model.era)}<em>/</em>${escape(model.year)}</span>
   <button type="button" id="caption" title="展开解说与部队名册"></button>
   <nav class="tools" aria-label="地图工具">
    ${button('layers', '图层', 'layers', true, 'aria-expanded="false" aria-controls="layers-menu"')}
    ${button('archive', '史料', 'book', true)}
    ${button('help', '帮助', 'info', true)}
    <i></i>
    ${button('fullscreen', '进入全屏', 'fit')}
   </nav>
  </header>
  <main>
    <aside id="side" aria-label="战况与部队">
      <section id="story">
        <div class="chapter-small"><b id="chapterNo"></b><i></i><span id="date"></span>
          ${button('storyNote', '史料与演绎', 'book', true)}
        </div>
        <div class="titles"><h2 id="chapterTitle"></h2><button type="button" id="cueTitle" title="回到本段开头"></button>
          <button type="button" id="mobileRoster" title="查看部队">${icon('flag', 16)} 部队 <b></b></button>
        </div>
        <p id="body"></p>
        <nav id="cues" aria-label="本章解说节点"></nav>
      </section>
      <section id="roster" aria-label="出场部队">
        <div class="roster-head"><h3>出场部队 <b id="count"></b></h3><span>兵种</span><button type="button" id="weight" title="了解相对规模">相对规模 ${icon('info', 14)}</button>
        ${button('closeRoster', '收起部队名册', 'cross')}</div>
        <div id="groups"></div>
        <div class="horizon">${hills}</div>
        <div class="tip">点选将领跟随 <i></i> 箭头指向画外部队</div>
      </section>
    </aside>
    <section id="world" aria-label="战役地图">
      <canvas id="map" tabindex="0" aria-label="战役地图。拖动平移，滚轮或双指缩放，点选队伍跟随。"></canvas>
      <div id="observer" class="map-control">
        ${button('sidebar', '收起侧栏', 'panel')}
        <button type="button" id="mode" title="恢复自动运镜"></button>
      </div>
      ${compass}
      <div id="ruler"><span></span><i></i></div>
      <div id="zoom" class="map-control">
        ${button('plus', '放大地图', 'plus')}
        ${button('minus', '缩小地图', 'minus')}
        ${button('home', '恢复自动运镜', 'lens')}
      </div>
      <canvas id="locator" width="324" height="218" hidden aria-label="全图位置和当前视野"></canvas>
      <div id="following" class="map-control" hidden>
        <button type="button" id="personInfo" title="查看人物简记"></button>
        ${button('unfollow', '结束跟随', 'cross')}
      </div>
      <div id="clipTag" class="map-control" hidden><span></span>${button('exitClip', '退出片段', 'cross')}</div>
      <div id="endTag" class="map-control" hidden><button type="button" id="restart">${icon('rewind', 19)} 再看一遍</button></div>
      <div id="announce" class="sr" role="status"></div>
    </section>
  </main>
  <footer>
    <div id="transport">
      ${button('prev', '上一章', 'prev')}
      ${button('play', '播放', 'play')}
      ${button('next', '下一章', 'next')}
    </div>
    <div class="times"><time id="elapsed">00:00</time><span>/</span><time>${timeText(model.duration)}</time></div>
    ${timeline(model)}
    <div class="play-options">
      <button type="button" id="clips" aria-expanded="false" aria-controls="clips-menu" title="片段回看">${icon('rewind', 17)}<span>片段</span>${icon('down', 14)}</button>
      <button type="button" id="rate" aria-expanded="false" aria-controls="rate-menu" title="播放速度"><span>1×</span>${icon('down', 14)}</button>
    </div>
  </footer>
  ${menus(model)}
  <div id="backdrop" hidden></div>
  <dialog id="reader" aria-labelledby="readerTitle">
    <div class="reader-top"><h2 id="readerTitle"></h2>${button('closeReader', '关闭', 'cross')}</div>
    <div id="readerBody"></div>
  </dialog>`
}
