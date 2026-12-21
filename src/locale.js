const formats = {
  en: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
  ru: new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }),
  uz: new Intl.NumberFormat('uz-Latn-UZ', { maximumFractionDigits: 0 })
}
const currency = { en: 'UZS', ru: 'сум', uz: 'so‘m' }

export function formatMoney(value, language = 'ru') {
  const lang = formats[language] ? language : 'ru'
  const amount = formats[lang].format(Math.round(value)).replace(/[ ,\u00a0\u202f]/g, '\u00a0')
  return amount + '\u00a0' + currency[lang]
}
