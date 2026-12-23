import { budgets, moods } from './data'

function budgetForPrice(price) {
  return budgets.find((budget) => {
    const aboveMin = price >= (budget.min ?? 0)
    const belowMax = budget.max == null || price < budget.max
    return aboveMin && belowMax
  })
}

export function productBudgetId(product) {
  return budgetForPrice(product.price)?.id ?? ''
}

export function productMoodIds(product) {
  const valid = new Set(moods.map((mood) => mood.id))
  return (product.moods || []).filter((id) => valid.has(id))
}

function normalized(value, language) {
  return String(value || '').trim().toLocaleLowerCase(language)
}

// Shared by the menu search sheet and the mood/budget picker.
export function filterMenuProducts(list, { mood = 'all', budget = 'all', query = '' } = {}, local = (values) => values?.[0] ?? '', language = 'en') {
  const needle = normalized(query, language)
  return list.filter((product) => {
    if (mood !== 'all' && !productMoodIds(product).includes(mood)) return false
    if (budget !== 'all' && productBudgetId(product) !== budget) return false
    if (!needle) return true
    const text = [
      local(product.name),
      local(product.desc),
      ...moods.filter((item) => productMoodIds(product).includes(item.id)).map((item) => local(item.name))
    ].join(' ').toLocaleLowerCase(language)
    return text.includes(needle)
  })
}
