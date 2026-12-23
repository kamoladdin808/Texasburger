// Poster colours of the menu: every dish has its own ground, neighbours never share one.
const tones = {
  red: { ground: '#d3200f', ink: '#ffffff', word: '#ffffff' },
  gold: { ground: '#ffc400', ink: '#1c0f0a', word: '#d3200f' },
  cream: { ground: '#fff0d8', ink: '#1c0f0a', word: '#d3200f' },
  green: { ground: '#14613f', ink: '#ffffff', word: '#ffc400' },
  teal: { ground: '#0b7674', ink: '#ffffff', word: '#fff0d8' },
  cocoa: { ground: '#3a1a0e', ink: '#ffffff', word: '#ffc400' },
  night: { ground: '#0b2430', ink: '#ffffff', word: '#ffc400' },
  pink: { ground: '#ffb3c1', ink: '#1c0f0a', word: '#c2123e' },
  sky: { ground: '#8fdcf0', ink: '#0b2430', word: '#0b3a8c' },
  lime: { ground: '#c7e86b', ink: '#12301c', word: '#14613f' }
}
const byDish = {
  'weekly-drop': 'red', 'cheeseburger': 'gold', 'double-cheeseburger': 'green', 'chicken-burger': 'red', 'chicken-burger-double': 'teal', 'triple-cheeseburger': 'cocoa',
  'longer': 'gold', 'twister': 'teal', 'tushyonka-hotdog': 'cream', 'tushyonka-mini': 'green', 'huggy': 'gold', 'hotdog-double': 'teal', 'hotdog-triple': 'cream', 'hotdog-signature': 'red', 'hotdog-classic': 'gold', 'hotdog-two': 'night', 'hotdog-shashlik': 'cream', 'hotdog-shashlik-2': 'green', 'hotdog-shashlik-3': 'gold', 'hotdog-shashlik-4': 'red', 'chicken-huggy': 'teal',
  'lavash': 'gold', 'shawarma': 'green', 'sandwich-beef': 'cream', 'sandwich-chicken': 'red', 'idaho': 'teal', 'fries': 'night', 'wings': 'gold', 'strips': 'teal',
  'alfredo': 'cocoa', 'wok-veggie': 'gold', 'wok-chicken': 'red', 'wok-beef': 'cream', 'waffle-mix': 'pink', 'waffle-banana': 'cocoa', 'waffle-strawberry': 'cream', 'waffle-chocolate': 'gold',
  'mojito-classic': 'green', 'mojito-orange': 'cream', 'mojito-raspberry': 'pink', 'mojito-ocean': 'sky', 'mojito-berry': 'lime', 'mojito-strawberry': 'gold'
}
// Colours of the guest's own builds and of the sheets that belong to no dish.
const byBuild = { 'custom-texas': 'teal', 'custom-hotdog': 'green', 'custom-lavash': 'gold', 'custom-sandwich': 'red', 'custom-side': 'night', 'custom-snack': 'teal', 'custom-wok': 'red', 'custom-waffle': 'pink', 'custom-mojito': 'cream' }
export const sheetLooks = { language: tones.red, cart: tones.gold, empty: tones.teal, checkout: tones.red, done: tones.green, finder: tones.night }
export const lookOf = (dish) => tones[byDish[dish.id] ?? byBuild[dish.id]] ?? tones.gold
export const spriteOf = (dish) => '/images/3d/' + dish.id + '.webp'
