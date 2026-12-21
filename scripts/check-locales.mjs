import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { copy, languages } from '../src/copy.js'
import { categories, products, extras } from '../src/data.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const errors = []
const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',')
function checkTranslations(label, values) {
  if (!Array.isArray(values) || values.length !== languages.length || values.some(v => typeof v !== 'string' || !v.trim())) {
    errors.push(label + ': expected a translation for each language')
    return
  }
  if (values.some(value => placeholders(value) !== placeholders(values[0]))) {
    errors.push(label + ': inconsistent placeholders')
  }
}
for (const [key, values] of Object.entries(copy)) checkTranslations('copy.' + key, values)
for (const product of products) {
  checkTranslations('product.' + product.id + '.name', product.name)
  checkTranslations('product.' + product.id + '.desc', product.desc)
}
for (const extra of extras) checkTranslations('extra.' + extra.id + '.name', extra.name)

const keys = new Set([...categories, ...products.map(p => p.badge).filter(Boolean)])
for (const file of readdirSync(join(root, 'src')).filter(f => /\.(jsx|js)$/.test(f) && !['copy.js', 'data.js'].includes(f))) {
  const source = readFileSync(join(root, 'src', file), 'utf8')
  for (const match of source.matchAll(/\bt\(['"]([\w]+)['"]\)/g)) keys.add(match[1])
}
for (const key of keys) if (!Object.hasOwn(copy, key)) errors.push('Missing copy.' + key)
for (let i = 1; i <= 3; i++) {
  for (const key of ['value' + i, 'value' + i + 'Text']) {
    if (!Object.hasOwn(copy, key)) errors.push('Missing copy.' + key)
  }
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('Localization OK: ' + languages.join(', ') + ' · ' + Object.keys(copy).length + ' messages')
}