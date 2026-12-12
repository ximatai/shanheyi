import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import { compile } from '../src/core/model.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const { values: opt } = parseArgs({
  options: {
    story: { type: 'string', default: 'data/guandu.json' },
    map: { type: 'string', default: 'data/central-plains.json' },
    terrain: { type: 'string', default: 'assets/land.webp' },
    out: { type: 'string', default: 'dist/index.html' },
  },
})
const file = (name) => readFile(resolve(root, name))
const readJSON = async (name) => JSON.parse(await file(name))
const story = await readJSON(opt.story),
  map = await readJSON(opt.map)
const model = compile(story, map)
const data = JSON.stringify({ story, map }).replaceAll('<', '\\u003c')
const terrain = 'data:image/webp;base64,' + (await file(opt.terrain)).toString('base64')
const bundle = async (entry) =>
  (
    await build({
      absWorkingDir: root,
      entryPoints: [entry],
      write: false,
      bundle: true,
      minify: true,
      legalComments: 'none',
      target: ['chrome104', 'safari16', 'firefox103'],
      charset: 'utf8',
    })
  ).outputFiles[0].text
const [js, css, base] = await Promise.all([
  bundle('src/main.js'),
  bundle('src/ui/theme.css'),
  file('src/shell.html'),
])
const license = [
  (await file('LICENSE')).toString().trim(),
  'Original scenarios, annotations and artwork © 2026 Ximatai · CC BY 4.0',
  'https://creativecommons.org/licenses/by/4.0/',
  'https://github.com/ximatai/shanheyi · Shanheyi',
  'Mapzen Terrain Tiles (AWS Open Data, 2026-12-12). SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. ETOPO1 courtesy of NOAA, National Geophysical Data Center. Resampled, shaded and colorized.',
].join('\n')
const tokens = { LICENSE: license, DATA: data, TERRAIN: terrain, JS: js, CSS: css }
const page = base.toString().replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!Object.hasOwn(tokens, key)) throw new Error('未知模板字段 ' + key)
  return tokens[key]
})
const dest = resolve(root, opt.out)
await mkdir(dirname(dest), { recursive: true })
await writeFile(dest, page)
console.log('生成 ' + dest + '  ·  ' + (Buffer.byteLength(page) / 1048576).toFixed(2) + ' MiB')
console.log(
  model.title +
    '  ·  ' +
    model.chapters.length +
    ' 章  ·  ' +
    model.beats.length +
    ' 段  ·  ' +
    model.groups.length +
    ' 条编组记录'
)
