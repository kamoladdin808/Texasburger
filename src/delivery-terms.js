import { deliveryTerms } from './data'
import { formatMoney } from './locale'

// The delivery terms as sentences: { time, price } in the current language.
export function deliveryTexts(t, language) {
  const { fee, freeFrom, minutes } = deliveryTerms
  return {
    time: t('deliveryTime').replace('{minutes}', minutes),
    price: t('deliveryNote').replace('{fee}', formatMoney(fee, language)).replace('{free}', formatMoney(freeFrom, language))
  }
}
