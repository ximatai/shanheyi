// Local preflight only. Never print the raw Git identity or forward Git errors.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('..', import.meta.url))
for (const [role, label] of [
  ['AUTHOR', '作者'],
  ['COMMITTER', '提交者'],
]) {
  const result = spawnSync('git', ['var', 'GIT_' + role + '_IDENT'], { cwd, encoding: 'utf8' })
  if (result.status !== 0) {
    console.error('无法读取 Git ' + label + '信息，请检查仓库及本机 Git 配置。')
    process.exitCode = 1
  } else if (!/<[^<>\s]+@users\.noreply\.github\.com> \d+ [+-]\d{4}\s*$/i.test(result.stdout)) {
    console.error('当前' + label + '邮箱不符合 GitHub noreply 格式，提交前请确认是否愿意公开。')
    process.exitCode = 1
  }
}
if (!process.exitCode) console.log('作者与提交者邮箱均符合 GitHub noreply 格式。请另行确认公开署名。')
