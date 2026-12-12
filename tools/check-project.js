import assert from 'node:assert/strict'
import { readFile, readdir, access } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { brand, motto } from '../src/brand.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFile(resolve(root, path), 'utf8')
const json = async (path) => JSON.parse(await read(path))

for (const [story, page] of [
  ['guandu', 'index'],
  ['baima', 'baima'],
]) {
  const output = await read('dist/' + page + '.html')
  assert.ok(output.includes((await read('LICENSE')).trim()) && output.includes('CC BY 4.0'))
  assert.ok(output.includes((await json('package.json')).version))
  const data = output.match(/<script[^>]+id="scenario"[^>]*>([\s\S]*?)<\/script>/)
  assert.ok(data, 'Missing embedded scenario in ' + page)
  const model = JSON.parse(data[1])
  assert.deepEqual(model.story, await json('data/' + story + '.json'))
  assert.deepEqual(model.map, await json('data/central-plains.json'))
  assert.ok(output.includes(brand) && output.includes(motto))
  // Only static markup has resource attributes at load time. Inline script
  // strings also contain templates that create the troop icons at runtime.
  const shell = output.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>')
  const terrain = (await readFile(resolve(root, 'assets/land.webp'))).toString('base64')
  assert.ok(shell.includes('src="data:image/webp;base64,' + terrain + '"'), '缺少内嵌地形图 ' + page)
  assert.ok(
    !/<(?:script|img|link)\b[^>]*\b(?:src|href)\s*=\s*["'](?!data:)/i.test(shell),
    '静态资源未内嵌 ' + page
  )
}
const files = (await readdir(root)).filter((f) => f.endsWith('.md'))
for (const dir of ['docs', 'music', '.github']) {
  for (const name of await readdir(resolve(root, dir), { recursive: true })) {
    if (name.endsWith('.md')) files.push(dir + '/' + name)
  }
}
for (const file of files) {
  const body = await read(file)
  for (const [, link] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^https?:/i.test(link)) continue
    const [path, anchor] = link.split('#')
    const dest = path ? resolve(root, dirname(file), decodeURIComponent(path)) : resolve(root, file)
    await access(dest)
    if (anchor && dest.endsWith('.md')) {
      // ATX headings used by this project's Markdown documents.
      const headings = [...(await read(dest)).matchAll(/^#{1,6}\s+(.+)$/gm)]
      const ids = headings.map(([, title]) =>
        title
          .trim()
          .toLowerCase()
          .replace(/[^\p{L}\p{N}_ -]/gu, '')
          .replaceAll(' ', '-')
      )
      assert.ok(ids.includes(decodeURIComponent(anchor)), file + ' 找不到标题 ' + link)
    }
  }
}
console.log('两份离线页面的数据、题签、嵌入资源及 ' + files.length + ' 份文档的相对链接检查通过。')
