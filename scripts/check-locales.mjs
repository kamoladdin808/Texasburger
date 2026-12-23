import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { copy, languages } from '../src/copy.js'
import { categories, products, extras, moods, budgets, builders, weeklyDrop, restaurantDetails, deliveryTerms } from '../src/data.js'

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
for (const category of categories) {
  if (!Object.hasOwn(copy, category)) errors.push('copy.' + category + ': missing category label')
  else checkTranslations('copy.' + category, copy[category])
}
for (const key of ['address', 'hours']) checkTranslations('restaurantDetails.' + key, restaurantDetails[key])
if (!restaurantDetails.phone || !restaurantDetails.phoneDigits || !restaurantDetails.mapsEmbed) errors.push('restaurantDetails: phone and map are required')
const productIds = new Set()
for (const product of products) {
  if (productIds.has(product.id)) errors.push('product.' + product.id + ': duplicate id')
  productIds.add(product.id)
  checkTranslations('product.' + product.id + '.name', product.name)
  checkTranslations('product.' + product.id + '.desc', product.desc)
  if (!Number.isFinite(product.price) || product.price <= 0) errors.push('product.' + product.id + ': invalid price')
  if (!existsSync(join(root, 'public', 'images', product.image + '.webp'))) errors.push('product.' + product.id + ': missing image ' + product.image + '.webp')
  if (!existsSync(join(root, 'public', 'images', '3d', product.id + '.webp'))) errors.push('product.' + product.id + ': missing 3D picture ' + product.id + '.webp')
}
for (const extra of extras) checkTranslations('extra.' + extra.id + '.name', extra.name)
for (const mood of moods) checkTranslations('mood.' + mood.id + '.name', mood.name)
for (const budget of budgets) {
  checkTranslations('budget.' + budget.id + '.name', budget.name)
  checkTranslations('budget.' + budget.id + '.short', budget.short)
}
for (const builder of builders) {
  const label = 'builder.' + builder.id + '.'
  checkTranslations(label + 'productName', builder.productName)
  checkTranslations(label + 'desc', builder.desc)
  for (const step of builder.steps) {
    checkTranslations(label + step.id + '.label', step.label)
    for (const option of step.options) checkTranslations(label + step.id + '.' + option.id + '.name', option.name)
  }
}
const moodIds = new Set(moods.map(mood => mood.id))
for (const product of products) {
  for (const mood of product.moods || []) if (!moodIds.has(mood)) errors.push('product.' + product.id + ': unknown mood ' + mood)
}
const budgetIds = new Set(budgets.map(budget => budget.id))
if (!budgetIds.size) errors.push('budgets: expected at least one budget band')

for (const builder of builders) {
  const stepIds = new Set()
  for (const step of builder.steps) {
    if (stepIds.has(step.id)) errors.push(builder.id + '.' + step.id + ': duplicate step')
    stepIds.add(step.id)
    if (!['single', 'multiple'].includes(step.type)) errors.push(builder.id + '.' + step.id + ': unknown type ' + step.type)
    const optionIds = new Set()
    for (const option of step.options) {
      if (optionIds.has(option.id)) errors.push(builder.id + '.' + step.id + '.' + option.id + ': duplicate option')
      optionIds.add(option.id)
      if (!Number.isFinite(option.price) || option.price < 0) errors.push(builder.id + '.' + step.id + '.' + option.id + ': invalid price')
    }
    if (step.type === 'single' && !optionIds.has(step.defaultOption)) errors.push(builder.id + '.' + step.id + ': unknown default option')
    if (step.type === 'multiple') for (const id of step.defaultOptions || []) if (!optionIds.has(id)) errors.push(builder.id + '.' + step.id + ': unknown default option ' + id)
  }
}
if (!products.some(product => product.id === weeklyDrop.productId)) errors.push('weeklyDrop: unknown product ' + weeklyDrop.productId)
if (!Number.isFinite(Date.parse(weeklyDrop.endsAt))) errors.push('weeklyDrop: invalid endsAt')
if (!Number.isFinite(weeklyDrop.price) || weeklyDrop.price <= 0) errors.push('weeklyDrop: invalid price')
if (!Number.isInteger(weeklyDrop.stockTotal) || weeklyDrop.stockTotal < 0) errors.push('weeklyDrop: invalid stockTotal')
if (!Number.isInteger(weeklyDrop.stockLeft) || weeklyDrop.stockLeft < 0 || weeklyDrop.stockLeft > weeklyDrop.stockTotal) errors.push('weeklyDrop: invalid stockLeft')

const keys = new Set([...categories, ...products.map(p => p.badge).filter(Boolean)])
for (const product of [...products, ...builders]) {
  if (!categories.includes(product.category)) errors.push(product.id + ': unknown category ' + product.category)
}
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
for (const key of ['fee', 'freeFrom', 'minutes']) if (!(deliveryTerms[key] > 0)) errors.push('deliveryTerms.' + key + ': expected a positive number')
if (deliveryTerms.placeholder) console.warn('ВНИМАНИЕ: условия доставки в src/data.js (deliveryTerms) — заглушка, замените перед публикацией')
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('Localization OK: ' + languages.join(', ') + ' · ' + Object.keys(copy).length + ' messages')
}