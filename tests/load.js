import { readFileSync } from 'node:fs'
import { compile } from '../src/core/model.js'
export const read = (name) =>
  JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'))
export const input = read('guandu')
export const map = read('central-plains')
export const model = compile(input, map)
