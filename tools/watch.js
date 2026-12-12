import { readdirSync, statSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'

const root = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
const { values } = parseArgs({
  args,
  options: {
    story: { type: 'string' },
    map: { type: 'string' },
    terrain: { type: 'string' },
    out: { type: 'string' },
  },
})
const output = resolve(root, values.out || 'dist/index.html')
let child,
  pending = false,
  stopping = false

// A new process reloads the compiler itself as well as the bundled modules.
// Invalid edits leave the last successfully built offline page in place.
function rebuild() {
  if (stopping) return
  if (child) {
    pending = true
    return
  }
  pending = false
  child = spawn(process.execPath, ['tools/build.js', ...args], { cwd: root, stdio: 'inherit' })
  child.on('error', (error) => console.error(error.message))
  child.on('close', (code) => {
    child = null
    if (stopping) return
    if (pending) return rebuild()
    console.log(
      code === 0
        ? '已构建。刷新本地 HTML 查看，按 Ctrl+C 停止监听。'
        : '构建失败。修正文件并保存后会重试。'
    )
  })
}

// Poll a small source tree so the command also works on volumes without
// filesystem events. Never scan outputs, dependencies, or the tile cache.
function snapshot() {
  const files = new Set(['package.json', 'LICENSE'].map((name) => resolve(root, name)))
  for (const dir of ['src', 'data', 'assets', 'tools']) {
    const base = resolve(root, dir)
    for (const name of readdirSync(base, { recursive: true })) {
      if (/\.(?:js|css|html|json|webp)$/i.test(name)) files.add(resolve(base, name))
    }
  }
  for (const key of ['story', 'map', 'terrain']) {
    if (values[key]) files.add(resolve(root, values[key]))
  }
  files.delete(output)
  return [...files].sort().map((file) => {
    const stat = statSync(file, { throwIfNoEntry: false })
    return [file, stat?.mtimeMs, stat?.size, stat?.ino]
  })
}
let previous
function check() {
  try {
    const next = JSON.stringify(snapshot())
    if (next === previous) return
    previous = next
    rebuild()
  } catch (error) {
    if (previous !== error.message) console.error(error.message)
    previous = error.message
  }
}
const timer = setInterval(check, 600)
function stop() {
  stopping = true
  clearInterval(timer)
  child?.kill()
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
check()
