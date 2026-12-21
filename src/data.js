// All products, prices, extras and availability are editable demo data.
export const categories = ['all', 'burgers', 'combos', 'snacks', 'drinks', 'desserts']
export const products = [
  { id: 'texas', category: 'burgers', image: 'hero', objectPosition: '50% 0%', price: 58000, badge: 'hit', available: true, availableUntil: '', name: ['Texas Double', 'Техасский двойной', 'Ikki kotletli Texas burgeri'], desc: ['Double beef, melted cheese, pickles and house sauce.', 'Две говяжьи котлеты, сыр, солёные огурцы и фирменный соус.', 'Ikki mol go‘shti kotleti, pishloq, tuzlangan bodring va maxsus sous.'] },
  { id: 'classic', category: 'burgers', image: 'classic', objectPosition: '50% 0%', price: 45000, badge: '', available: true, availableUntil: '', name: ['Diner Classic', 'Классический бургер', 'Klassik burger'], desc: ['Beef, crisp lettuce, tomato and creamy burger sauce.', 'Говядина, свежий салат, томат и сливочный соус.', 'Mol go‘shti, qarsildoq salat, pomidor va qaymoqli sous.'] },
  { id: 'smoke', category: 'burgers', image: 'smokehouse', objectPosition: '50% 0%', price: 52000, badge: 'new', available: true, availableUntil: '', name: ['Smokehouse', 'Смокхаус', 'Dudlangan burger'], desc: ['A rich beef patty with melted cheese and smoky sauce.', 'Сочная говяжья котлета с сыром и копчёным соусом.', 'Mol go‘shti kotleti, erigan pishloq va dudlangan sous.'] },
  { id: 'garden', category: 'burgers', image: 'diner', objectPosition: '70% 0%', price: 47000, badge: '', available: true, availableUntil: '', name: ['Diner Stack', 'Бургер «Дайнер»', 'Dayner burgeri'], desc: ['A classic stack with tomato, greens and cheddar.', 'Классический бургер с томатом, зеленью и чеддером.', 'Pomidor, ko‘katlar va cheddar bilan klassik burger.'] },
  { id: 'combo', category: 'combos', image: 'combo', objectPosition: '76% 0%', price: 69000, badge: 'hit', available: true, availableUntil: '', name: ['Burger & Fries', 'Бургер и фри', 'Burger va kartoshka fri'], desc: ['A double cheeseburger served with golden fries.', 'Двойной чизбургер с золотистым картофелем фри.', 'Qovurilgan kartoshka fri bilan qo‘sh pishloqli burger.'] },
  { id: 'sharing', category: 'combos', image: 'double-tray', objectPosition: '57% 70%', price: 98000, badge: '', available: true, availableUntil: '', name: ['Diner Duo', 'Дуэт бургеров', 'Ikki burgerli to‘plam'], desc: ['Two burgers and a side to share.', 'Два бургера и гарнир на двоих.', 'Ikki burger va birga baham ko‘rish uchun garnir.'] },
  { id: 'fries', category: 'snacks', image: 'fries', objectPosition: '50% 42%', price: 19000, badge: '', available: true, availableUntil: '', name: ['Golden Fries', 'Картофель фри', 'Qarsildoq kartoshka fri'], desc: ['Crisp fries with a sprinkle of salt.', 'Хрустящий картофель с солью.', 'Tuz sepilgan qarsildoq kartoshka.'] },
  { id: 'seasoned', category: 'snacks', image: 'seasoned-fries', objectPosition: '50% 30%', price: 23000, badge: '', available: true, availableUntil: '', name: ['Seasoned Fries', 'Фри со специями', 'Ziravorli kartoshka fri'], desc: ['Golden potato fries with a house seasoning.', 'Золотистый картофель с фирменными специями.', 'Maxsus ziravorli oltinrang kartoshka.'] },
  { id: 'cola', category: 'drinks', image: 'cola', objectPosition: '50% 40%', price: 12000, badge: '', available: true, availableUntil: '', name: ['Chilled Cola', 'Охлаждённая кола', 'Sovuq kola'], desc: ['A refreshing chilled cola.', 'Освежающая холодная кола.', 'Salqin, tetiklantiruvchi kola.'] },
  { id: 'lemon', category: 'drinks', image: 'lemonade', objectPosition: '48% 37%', price: 15000, badge: '', available: true, availableUntil: '', name: ['Citrus Lemonade', 'Цитрусовый лимонад', 'Sitrus limonadi'], desc: ['A bright, chilled citrus drink.', 'Освежающий цитрусовый напиток.', 'Salqin, tetiklantiruvchi sitrus ichimligi.'] },
  { id: 'sundae', category: 'desserts', image: 'sundae', objectPosition: '52% 42%', price: 26000, badge: 'new', available: true, availableUntil: '', name: ['Chocolate Sundae', 'Шоколадное мороженое', 'Shokoladli muzqaymoq'], desc: ['Vanilla ice cream with chocolate and crunchy crumbs.', 'Ванильное мороженое с шоколадом и хрустящей крошкой.', 'Shokolad va qarsildoq bo‘lakli vanil muzqaymoq.'] },
  { id: 'brownie', category: 'desserts', image: 'brownie', objectPosition: '55% 48%', price: 24000, badge: '', available: false, availableUntil: '', name: ['Chocolate Brownie', 'Шоколадный брауни', 'Shokoladli brauni'], desc: ['A rich chocolate brownie with a soft center.', 'Шоколадный брауни с мягкой серединой.', 'Yumshoq o‘rtali to‘q shokoladli brauni.'] }
]
export const extras = [
  { id: 'cheese', price: 6000, name: ['Extra cheese', 'Дополнительный сыр', 'Qo‘shimcha pishloq'] },
  { id: 'sauce', price: 3000, name: ['House sauce', 'Фирменный соус', 'Maxsus sous'] }
]

// Address and hours may be localized arrays in [en, ru, uz] order.
// Leave empty to display the demo placeholders.
export const restaurantDetails = {
  address: '',
  phone: '',
  hours: '',
  instagram: '',
  telegram: '',
  mapsEmbed: ''
}