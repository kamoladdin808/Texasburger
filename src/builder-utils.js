import { builder } from './data'

// The builder state is a small object keyed by step id. Single-choice steps
// hold an option id, while multiple-choice steps hold an array of option ids.
// `source` is one of the builds from data.js, the burger by default.
export function defaultBuilderConfig(source = builder) {
  const config = {}
  for (const step of source.steps) {
    config[step.id] = step.type === 'multiple' ? [...(step.defaultOptions || [])] : step.defaultOption
  }
  return config
}

function stepById(source, id) {
  return source.steps.find((step) => step.id === id)
}

function optionById(step, id) {
  return step?.options.find((option) => option.id === id)
}

// Cart selections use stable "step.option" tokens, sorted for a deterministic key.
export function builderSelection(config, source = builder) {
  const tokens = []
  for (const step of source.steps) {
    if (step.type === 'multiple') {
      const picked = Array.isArray(config[step.id]) ? config[step.id] : (step.defaultOptions || [])
      for (const option of step.options) if (picked.includes(option.id)) tokens.push(step.id + '.' + option.id)
    } else {
      const picked = optionById(step, config[step.id]) ? config[step.id] : step.defaultOption
      if (picked) tokens.push(step.id + '.' + picked)
    }
  }
  return tokens.sort()
}

export function builderConfig(selected = [], source = builder) {
  const config = {}
  const multipleSeen = new Set()
  for (const token of selected) {
    const [stepId, optionId, ...rest] = String(token).split('.')
    if (rest.length) continue
    const step = stepById(source, stepId)
    if (!step || !optionById(step, optionId)) continue
    if (step.type === 'multiple') {
      multipleSeen.add(step.id)
      if (!Array.isArray(config[step.id])) config[step.id] = []
      if (!config[step.id].includes(optionId)) config[step.id].push(optionId)
    } else {
      config[step.id] = optionId
    }
  }
  for (const step of source.steps) {
    if (step.type === 'multiple') {
      if (!multipleSeen.has(step.id)) config[step.id] = [...(step.defaultOptions || [])]
    } else if (!optionById(step, config[step.id])) {
      config[step.id] = step.defaultOption
    }
  }
  return config
}

export function builderPrice(selected = [], source = builder) {
  const config = builderConfig(selected, source)
  return source.steps.reduce((total, step) => {
    if (step.type === 'multiple') {
      return total + step.options.reduce((sum, option) => sum + (config[step.id].includes(option.id) ? option.price : 0), 0)
    }
    return total + (optionById(step, config[step.id])?.price || 0)
  }, 0)
}

// Ordered list of the chosen options with their original localized names.
export function builderSummary(selected = [], source = builder) {
  const config = builderConfig(selected, source)
  return source.steps.flatMap((step) => step.options
    .filter((option) => step.type === 'multiple' ? config[step.id].includes(option.id) : config[step.id] === option.id)
    .map((option) => ({ stepId: step.id, option })))
}

export function toggleBuilderOption(config, stepId, optionId, source = builder) {
  const step = stepById(source, stepId)
  if (!step || !optionById(step, optionId)) return config
  if (step.type === 'multiple') {
    const current = Array.isArray(config[step.id]) ? config[step.id] : []
    return {
      ...config,
      [step.id]: current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId]
    }
  }
  return { ...config, [step.id]: optionId }
}
