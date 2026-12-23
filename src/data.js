// Menu, prices and restaurant details for Texas Burger (Urgench).
// The menu follows the restaurant's Yandex Eda page (updated 19 December):
// 42 dishes in 9 categories, prices in UZS, weights in grams.
export const categories = ['burgers', 'hotdogs', 'lavash', 'sandwiches', 'sides', 'snacks', 'wok', 'waffles', 'drinks']

// Tags are shown on menu cards and drive the mood picker.
export const moods = [
  { id: 'hearty', name: ['Hearty', 'Сытно', 'To‘yimli'] },
  { id: 'light', name: ['Light', 'Легко', 'Yengil'] },
  { id: 'spicy', name: ['With a kick', 'С огоньком', 'Olovli'] },
  { id: 'share', name: ['To share', 'Для компании', 'Baham ko‘rish'] },
  { id: 'sweet', name: ['Something sweet', 'Сладкое', 'Shirin'] },
  { id: 'fresh', name: ['Refreshing', 'Освежиться', 'Salqin'] }
]

// Budget bands are inclusive from min and exclusive at max.
export const budgets = [
  { id: 'under30', max: 30000, short: ['Under 30k', 'До 30 тыс.', '30 minggacha'], name: ['Up to 30,000 UZS', 'До 30 000 сум', '30 000 so‘mgacha'] },
  { id: 'mid', min: 30000, max: 60000, short: ['30–60k', '30–60 тыс.', '30–60 ming'], name: ['30,000–60,000 UZS', '30 000–60 000 сум', '30 000–60 000 so‘m'] },
  { id: 'feast', min: 60000, short: ['60k+', 'От 60 тыс.', '60 mingdan'], name: ['60,000 UZS and up', 'От 60 000 сум', '60 000 so‘mdan'] }
]

const dishDefaults = { badge: '', available: true, availableUntil: '', objectPosition: '50% 45%' }
const dish = (item) => ({ ...dishDefaults, ...item })

export const products = [
  // ── Burgers ────────────────────────────────────────────────────────────
  dish({
    id: 'cheeseburger', category: 'burgers', image: 'cheeseburger', objectPosition: '50% 58%', price: 44000, weight: 250, badge: 'hit', moods: ['hearty'],
    name: ['Cheeseburger', 'Чизбургер', 'Chizburger'],
    desc: [
      'Juicy beef patty, melted cheese, fresh tomato, pickles, lettuce and onion in a soft bun with house sauce.',
      'Сочная говяжья котлета, плавленый сыр, свежий помидор, маринованные огурцы, салат и лук в мягкой булочке с фирменным соусом.',
      'Sersuv mol go‘shti kotleti, erigan pishloq, yangi pomidor, tuzlangan bodring, salat va piyoz maxsus sous bilan yumshoq bulkada.'
    ]
  }),
  dish({
    id: 'double-cheeseburger', category: 'burgers', image: 'classic', objectPosition: '50% 58%', price: 62000, weight: 350, moods: ['hearty'],
    name: ['Double Cheeseburger', 'Чизбургер Двойной', 'Qo‘sh chizburger'],
    desc: [
      'Two juicy beef patties, double cheese, fresh vegetables, pickles and house sauce in a toasted bun.',
      'Две сочные говяжьи котлеты, двойной сыр, свежие овощи, маринованные огурцы и фирменный соус в ароматной булочке.',
      'Ikkita sersuv mol go‘shti kotleti, qo‘sh pishloq, yangi sabzavotlar, tuzlangan bodring va maxsus sous.'
    ]
  }),
  dish({
    id: 'chicken-burger', category: 'burgers', image: 'chicken-burger', price: 36000, weight: 250, moods: ['hearty'],
    name: ['Chicken Burger', 'Чикенбургер', 'Chikenburger'],
    desc: [
      'Tender chicken patty, crisp lettuce, ketchup and mayo in a soft sesame bun.',
      'Нежная куриная котлета, хрустящие листья салата, кетчуп и майонез в мягкой булочке с кунжутом.',
      'Yumshoq tovuq kotleti, qarsildoq salat barglari, ketchup va mayonez kunjutli yumshoq bulkada.'
    ]
  }),
  dish({
    id: 'chicken-burger-double', category: 'burgers', image: 'chicken-burger-double', price: 49000, weight: 350, moods: ['hearty'],
    name: ['Double Chicken Burger', 'Чикенбургер Двойной', 'Qo‘sh chikenburger'],
    desc: [
      'Double portion of juicy chicken, cheese slices, fresh tomato and cucumber in a soft bun with sauce and ketchup.',
      'Двойная порция сочной курицы, ломтики сыра, свежий помидор и огурец в мягкой булочке с соусом и кетчупом.',
      'Ikki barobar sersuv tovuq, pishloq bo‘laklari, yangi pomidor va bodring sous va ketchup bilan yumshoq bulkada.'
    ]
  }),
  dish({
    id: 'triple-cheeseburger', category: 'burgers', image: 'smokehouse', price: 75000, weight: 450, moods: ['hearty'],
    name: ['Triple Cheeseburger', 'Чизбургер Тройной', 'Uch qavatli chizburger'],
    desc: [
      'Three beef patties, three layers of cheese, tomato, pickles, onion and lettuce — a hefty burger for a real appetite.',
      'Три котлеты из говядины, три слоя сыра, помидор, огурец, лук и салат — сытный бургер для настоящего аппетита.',
      'Uchta mol go‘shti kotleti, uch qavat pishloq, pomidor, bodring, piyoz va salat — katta ishtaha uchun to‘yimli burger.'
    ]
  }),

  // ── Hot dogs, longers & twisters ───────────────────────────────────────
  dish({
    id: 'longer', category: 'hotdogs', image: 'longer', price: 41000, weight: 200, badge: 'hit', moods: ['hearty'],
    name: ['Longer', 'Лонгер', 'Longer'],
    desc: [
      'Crispy chicken fillet strips in a soft bun with tomato and mayo sauces, onion and pickles.',
      'Стрипсы из куриного филе в мягкой булочке с томатным и майонезным соусами, луком и маринованными огурцами.',
      'Yumshoq bulkada qarsildoq tovuq filesi bo‘laklari, pomidor va mayonez souslari, piyoz va tuzlangan bodring bilan.'
    ]
  }),
  dish({
    id: 'twister', category: 'hotdogs', image: 'twister', price: 41000, weight: 200, badge: 'new', moods: ['hearty', 'spicy'],
    name: ['Twister', 'Твистер', 'Twister'],
    desc: [
      'Crispy chicken fillet pieces with lettuce, tomato and mild sauce, wrapped in a flatbread and toasted.',
      'Кусочки куриного филе в хрустящей панировке с салатом, помидором и нежным соусом, завёрнутые в лепёшку и поджаренные в тостере.',
      'Qarsildoq panirovkadagi tovuq filesi bo‘laklari, salat, pomidor va mayin sous bilan yupqa non ichiga o‘ralib, tosterda qizartirilgan.'
    ]
  }),
  dish({
    id: 'tushyonka-hotdog', category: 'hotdogs', image: 'tushyonka-hotdog', price: 55000, weight: 400, moods: ['hearty'],
    name: ['Stewed Beef Hot Dog', 'Тушенка Хот-дог', 'Tushyonka xot-dog'],
    desc: [
      'Tender stewed beef with onion, fresh tomatoes and sauce in a toasted bun.',
      'Сочная тушёная говядина с луком, свежими помидорами и соусом в поджаренной булочке.',
      'Qovurilgan bulkada sersuv dimlangan mol go‘shti, piyoz, yangi pomidor va sous.'
    ]
  }),
  dish({
    id: 'tushyonka-mini', category: 'hotdogs', image: 'tushyonka-mini', price: 39000, weight: 250, moods: ['hearty'],
    name: ['Stewed Beef Hot Dog Mini', 'Тушенка Хот-дог мини', 'Tushyonka xot-dog mini'],
    desc: [
      'A compact bun filled with juicy beef and tomato sauce — a filling snack on the go.',
      'Компактная булочка с сочной говядиной и томатным соусом — сытный перекус на ходу.',
      'Sersuv mol go‘shti va pomidor sousi solingan ixcham bulka — yo‘lda to‘yimli gazak.'
    ]
  }),
  dish({
    id: 'huggy', category: 'hotdogs', image: 'huggy', price: 52000, weight: 400, moods: ['hearty'],
    name: ['Huggy', 'Хагги', 'Xaggi'],
    desc: [
      'Beef, juicy tomatoes and cucumbers, crispy onion and fresh lettuce with sauce in a large bun.',
      'Говядина, сочные помидоры и огурцы, хрустящий лук и свежий салат с соусом в большой булочке.',
      'Katta bulkada mol go‘shti, sersuv pomidor va bodring, qarsildoq piyoz va yangi salat sous bilan.'
    ]
  }),
  dish({
    id: 'hotdog-double', category: 'hotdogs', image: 'hotdog-double', price: 25000, weight: 200, moods: ['hearty', 'spicy'],
    name: ['Double Hot Dog', 'Хот-дог двойной', 'Ikki barobar xot-dog'],
    desc: [
      'Juicy sausage, crisp lettuce and ripe tomato in a soft bun with ketchup and house sauce.',
      'Сочная сосиска, хрустящие листья салата и спелый помидор в мягкой булочке с кетчупом и фирменным соусом.',
      'Yumshoq bulkada sersuv sosiska, qarsildoq salat barglari va pishgan pomidor ketchup va maxsus sous bilan.'
    ]
  }),
  dish({
    id: 'hotdog-triple', category: 'hotdogs', image: 'hotdog-triple', price: 31000, weight: 300, moods: ['hearty'],
    name: ['Triple Hot Dog', 'Хот-дог Тройной', 'Uch barobar xot-dog'],
    desc: [
      'Three juicy sausages in a soft bun with crunchy carrot strips.',
      'Три сочные сосиски в мягкой булочке с хрустящей морковью.',
      'Yumshoq bulkada uchta sersuv sosiska va qarsildoq sabzi.'
    ]
  }),
  dish({
    id: 'hotdog-signature', category: 'hotdogs', image: 'hotdog-signature', price: 37000, weight: 200, moods: ['hearty', 'spicy'],
    name: ['Signature Hot Dog', 'Хот-дог Фирменный', 'Maxsus xot-dog'],
    desc: [
      'Hot meat pudding with oats, onion and warm spices, topped with cheese.',
      'Горячий мясной пудинг с овсяной крупой, луком и пряными специями, дополненный сыром.',
      'Issiq go‘sht pudingi, suli yormasi, piyoz va xushbo‘y ziravorlar bilan, pishloq qo‘shilgan.'
    ]
  }),
  dish({
    id: 'hotdog-classic', category: 'hotdogs', image: 'hotdog-classic', price: 19000, weight: 150, moods: ['hearty'],
    name: ['Classic Hot Dog', 'Хот-дог обычный', 'Oddiy xot-dog'],
    desc: [
      'Classic sausage with pickled vegetables and lettuce, topped with ketchup and mayo.',
      'Классическая сосиска с маринованными овощами и салатом под кетчупом и майонезом.',
      'Klassik sosiska, tuzlangan sabzavotlar va salat, ketchup va mayonez bilan.'
    ]
  }),
  dish({
    id: 'hotdog-two', category: 'hotdogs', image: 'hotdog-double', price: 23000, weight: 250, moods: ['hearty'],
    name: ['Hot Dog with 2 Sausages', 'Хот-дог с 2 сосисками', '2 sosiskali xot-dog'],
    desc: [
      'Two juicy sausages in a soft bun with crunchy carrot.',
      'Две сочные сосиски в мягкой булочке с хрустящей морковью.',
      'Yumshoq bulkada ikkita sersuv sosiska va qarsildoq sabzi.'
    ]
  }),
  dish({
    id: 'hotdog-shashlik', category: 'hotdogs', image: 'longer', price: 31000, weight: 150, moods: ['hearty'],
    name: ['Hot Dog with Shashlik', 'Хот-дог с шашлыком', 'Shashlikli xot-dog'],
    desc: [
      'Juicy shashlik-style beef, onion and tomato sauce in a soft bun.',
      'Сочная говядина в стиле шашлыка, лук и томатный соус в мягкой булочке.',
      'Yumshoq bulkada shashlik uslubidagi sersuv mol go‘shti, piyoz va pomidor sousi.'
    ]
  }),
  dish({
    id: 'hotdog-shashlik-2', category: 'hotdogs', image: 'longer', price: 41000, weight: 250, moods: ['hearty'],
    name: ['Hot Dog with Two Portions of Shashlik', 'Хот-дог с двумя порциями шашлыка', 'Ikki porsiya shashlikli xot-dog'],
    desc: [
      'Double portion of juicy shashlik-style beef, onion and tomato sauce in a soft bun.',
      'Двойная порция сочной говядины в стиле шашлыка, лук и томатный соус в мягкой булочке.',
      'Yumshoq bulkada ikki porsiya shashlik uslubidagi mol go‘shti, piyoz va pomidor sousi.'
    ]
  }),
  dish({
    id: 'hotdog-shashlik-3', category: 'hotdogs', image: 'hotdog-triple', price: 52000, weight: 300, moods: ['hearty'],
    name: ['Hot Dog with Three Portions of Shashlik', 'Хот-дог с тремя порциями шашлыка', 'Uch porsiya shashlikli xot-dog'],
    desc: [
      'Triple portion of juicy shashlik-style beef, onion and tomato sauce in a soft bun.',
      'Тройная порция сочной говядины в стиле шашлыка, лук и томатный соус в мягкой булочке.',
      'Yumshoq bulkada uch porsiya shashlik uslubidagi mol go‘shti, piyoz va pomidor sousi.'
    ]
  }),
  dish({
    id: 'hotdog-shashlik-4', category: 'hotdogs', image: 'hotdog-triple', price: 65000, weight: 350, moods: ['hearty'],
    name: ['Hot Dog with Four Pieces of Shashlik', 'Хот-дог с четырьмя кусочками шашлыка', 'To‘rt bo‘lak shashlikli xot-dog'],
    desc: [
      'Generous portion of juicy shashlik-style beef, onion and tomato sauce in a soft bun.',
      'Щедрая порция сочной говядины в стиле шашлыка, лук и томатный соус в мягкой булочке.',
      'Yumshoq bulkada mo‘l-ko‘l shashlik uslubidagi mol go‘shti, piyoz va pomidor sousi.'
    ]
  }),
  dish({
    id: 'chicken-huggy', category: 'hotdogs', image: 'huggy', price: 30000, weight: 200, moods: ['hearty', 'light'],
    name: ['Chicken Huggy (small)', 'Чикен хагги маленький', 'Kichik tovuqli xaggi'],
    desc: [
      'Chicken pieces with vegetables and lettuce under sauce in a soft bun.',
      'Кусочки курицы с овощами и листьями салата под соусом в мягкой булочке.',
      'Yumshoq bulkada tovuq bo‘laklari, sabzavotlar va salat barglari sous bilan.'
    ]
  }),

  // ── Lavash & shawarma ──────────────────────────────────────────────────
  dish({
    id: 'lavash', category: 'lavash', image: 'lavash', price: 51000, weight: 350, moods: ['hearty'],
    name: ['Lavash with Grilled Beef', 'Лаваш с говядиной гриль', 'Grilda pishirilgan mol go‘shtili lavash'],
    desc: [
      'Juicy grilled beef, ripe tomatoes, golden potato chips, tomato sauce, onion and herbs.',
      'Сочные кусочки говядины гриль, спелые помидоры, золотистые картофельные чипсы, томатный соус, лук и зелень.',
      'Grilda pishirilgan sersuv mol go‘shti, pishgan pomidorlar, oltinrang kartoshka chipslari, pomidor sousi, piyoz va ko‘katlar.'
    ]
  }),
  dish({
    id: 'shawarma', category: 'lavash', image: 'shawarma', price: 33000, weight: 200, moods: ['light', 'fresh'],
    name: ['Classic Shawarma', 'Шаурма классическая', 'Klassik shaurma'],
    desc: [
      'Chicken pieces, tomatoes, bell pepper and pickled cucumber wrapped in lavash with unsweetened yoghurt sauce and spices.',
      'Кусочки курицы, помидоры, перец и маринованный огурец в лаваше с соусом из несладкого йогурта и специями.',
      'Lavashga o‘ralgan tovuq bo‘laklari, pomidor, bulg‘or qalampiri va tuzlangan bodring, shakarsiz yogurt sousi va ziravorlar bilan.'
    ]
  }),

  // ── Sandwiches ─────────────────────────────────────────────────────────
  dish({
    id: 'sandwich-beef', category: 'sandwiches', image: 'sandwich-beef', price: 44000, weight: 250, moods: ['hearty'],
    name: ['Beef Sandwich', 'Сэндвич с говядиной', 'Mol go‘shtili sendvich'],
    desc: [
      'Crisp toasted bread, juicy beef and house sauce.',
      'Хрустящий тостерный хлеб, сочная говядина и фирменный соус.',
      'Qarsildoq toster noni, sersuv mol go‘shti va maxsus sous.'
    ]
  }),
  dish({
    id: 'sandwich-chicken', category: 'sandwiches', image: 'sandwich-chicken', price: 36000, weight: 200, moods: ['hearty', 'light'],
    name: ['Chicken Sandwich', 'Сэндвич с курицей', 'Tovuqli sendvich'],
    desc: [
      'Tender chicken, melted cheese and sauce in toasted bread.',
      'Нежная курица, плавленый сыр и соус в поджаренном тостерном хлебе.',
      'Tosterda qizartirilgan nonda yumshoq tovuq, erigan pishloq va sous.'
    ]
  }),

  // ── Sides ──────────────────────────────────────────────────────────────
  dish({
    id: 'idaho', category: 'sides', image: 'idaho', price: 25000, weight: 100, moods: ['share', 'hearty'],
    name: ['Idaho Potatoes', 'Картофель айдахо', 'Aydaxo kartoshkasi'],
    desc: [
      'Potato wedges fried to a golden crust: crispy outside and soft inside. Great with any sauce.',
      'Дольки картофеля, обжаренные до золотистой корочки: хрустящие снаружи и мягкие внутри. Отлично сочетаются с соусами.',
      'Oltinrang qobiqqacha qovurilgan kartoshka bo‘laklari: tashqarisi qarsildoq, ichi yumshoq. Souslar bilan juda mos.'
    ]
  }),
  dish({
    id: 'fries', category: 'sides', image: 'fries', objectPosition: '50% 45%', price: 22000, weight: 100, moods: ['share', 'hearty'],
    name: ['French Fries', 'Картофель фри', 'Kartoshka fri'],
    desc: [
      'Golden crispy French fries with salt — the perfect side for a burger.',
      'Золотистый хрустящий картофель фри с солью — идеальный гарнир к бургеру.',
      'Tuz sepilgan oltinrang qarsildoq kartoshka fri — burger uchun ideal garnir.'
    ]
  }),

  // ── Snacks ─────────────────────────────────────────────────────────────
  dish({
    id: 'wings', category: 'snacks', image: 'wings', price: 39000, weight: 200, moods: ['share', 'hearty'],
    name: ['Chicken Wings', 'Крылышки', 'Tovuq qanotchalari'],
    desc: [
      'Fried chicken wings — great with sauces, vegetables or salads.',
      'Обжаренные куриные крылышки — отлично сочетаются с соусами, овощами и салатами.',
      'Qovurilgan tovuq qanotchalari — souslar, sabzavot va salatlar bilan juda mos.'
    ]
  }),
  dish({
    id: 'strips', category: 'snacks', image: 'strips', price: 39000, weight: 200, moods: ['share', 'hearty'],
    name: ['Chicken Strips', 'Стрипсы', 'Tovuq stripslari'],
    desc: [
      'Tender pieces of selected chicken fillet in a crispy coating.',
      'Нежные кусочки отборного куриного филе в хрустящей панировке.',
      'Qarsildoq panirovkadagi tanlangan tovuq filesining yumshoq bo‘laklari.'
    ]
  }),

  // ── Wok & pasta ────────────────────────────────────────────────────────
  dish({
    id: 'alfredo', category: 'wok', image: 'alfredo', price: 58000, weight: 400, moods: ['hearty'],
    name: ['Chicken Alfredo', 'Альфредо', 'Alfredo'],
    desc: [
      'Tender pasta with chicken and mushrooms in a creamy sauce.',
      'Нежная лапша с курицей и грибами в сливочном соусе.',
      'Qaymoqli sousda tovuq va qo‘ziqorinli yumshoq makaron.'
    ]
  }),
  dish({
    id: 'wok-veggie', category: 'wok', image: 'wok-veggie', price: 45000, weight: 400, moods: ['light', 'fresh'],
    name: ['Vegetable Wok', 'Вок овощной', 'Sabzavotli wok'],
    desc: [
      'Crunchy carrot, juicy bell pepper and onion with udon noodles.',
      'Хрустящая морковь, сочный перец и лук с лапшой удон.',
      'Qarsildoq sabzi, sersuv bulg‘or qalampiri va piyoz, udon makaroni bilan.'
    ]
  }),
  dish({
    id: 'wok-chicken', category: 'wok', image: 'wok-chicken', price: 45000, weight: 400, moods: ['hearty'],
    name: ['Chicken Wok', 'Вок с курицей', 'Tovuqli wok'],
    desc: [
      'Juicy chicken pieces with onion, carrot and bell pepper in soy sauce with udon noodles.',
      'Сочные кусочки курицы с луком, морковью и перцем в соевом соусе с лапшой удон.',
      'Soya sousida tovuq bo‘laklari, piyoz, sabzi va bulg‘or qalampiri, udon makaroni bilan.'
    ]
  }),
  dish({
    id: 'wok-beef', category: 'wok', image: 'wok-beef', price: 55000, weight: 400, moods: ['hearty'],
    name: ['Beef Wok', 'Вок с говядиной', 'Mol go‘shtili wok'],
    desc: [
      'Juicy beef pieces with bell pepper, onion and carrot, udon noodles.',
      'Сочные кусочки говядины с перцем, луком и морковью, лапша удон.',
      'Sersuv mol go‘shti bo‘laklari, bulg‘or qalampiri, piyoz va sabzi, udon makaroni.'
    ]
  }),

  // ── Waffles ────────────────────────────────────────────────────────────
  dish({
    id: 'waffle-mix', category: 'waffles', image: 'waffle-mix', price: 65000, weight: 300, moods: ['sweet', 'share'],
    name: ['Waffles Mix', 'Вафли Микс', 'Vafli Miks'],
    desc: [
      'Crispy waffles with strawberries, banana and melted chocolate.',
      'Хрустящие вафли с клубникой, бананом и растопленным шоколадом.',
      'Qarsildoq vaflilar, qulupnay, banan va eritilgan shokolad bilan.'
    ]
  }),
  dish({
    id: 'waffle-banana', category: 'waffles', image: 'waffle-banana', price: 58000, weight: 300, moods: ['sweet'],
    name: ['Banana Waffles', 'Вафли с бананом', 'Bananli vaflilar'],
    desc: [
      'Crispy waffles with ripe banana and melted chocolate.',
      'Хрустящие вафли со спелым бананом и растопленным шоколадом.',
      'Pishgan banan va eritilgan shokoladli qarsildoq vaflilar.'
    ]
  }),
  dish({
    id: 'waffle-strawberry', category: 'waffles', image: 'waffle-strawberry', price: 65000, weight: 300, moods: ['sweet'],
    name: ['Strawberry Waffles', 'Вафли с клубникой', 'Qulupnayli vaflilar'],
    desc: [
      'Crispy waffles with juicy strawberries and melted chocolate.',
      'Хрустящие вафли с сочной клубникой и растопленным шоколадом.',
      'Sersuv qulupnay va eritilgan shokoladli qarsildoq vaflilar.'
    ]
  }),
  dish({
    id: 'waffle-chocolate', category: 'waffles', image: 'waffle-chocolate', price: 58000, weight: 300, moods: ['sweet'],
    name: ['Chocolate Waffles', 'Шоколадные вафли', 'Shokoladli vaflilar'],
    desc: [
      'Crispy waffles with smooth Nutella paste and chocolate.',
      'Хрустящие вафли с нежной пастой Nutella и шоколадом.',
      'Yumshoq Nutella pastasi va shokoladli qarsildoq vaflilar.'
    ]
  }),

  // ── Drinks (mojitos) ───────────────────────────────────────────────────
  dish({
    id: 'mojito-classic', category: 'drinks', image: 'mojito-classic', price: 33000, weight: 0, moods: ['fresh', 'light'],
    name: ['Mojito Classic', 'Махито Классик', 'Maxito Klassik'],
    desc: ['Refreshing sparkling drink with lime and mint.', 'Освежающий газированный напиток с лаймом и мятой.', 'Laym va yalpizli tetiklantiruvchi gazli ichimlik.']
  }),
  dish({
    id: 'mojito-orange', category: 'drinks', image: 'mojito-orange', price: 33000, weight: 0, moods: ['fresh', 'light'],
    name: ['Mojito Orange', 'Махито Апельсин', 'Maxito Apelsin'],
    desc: ['Refreshing sparkling orange drink.', 'Освежающий газированный напиток с апельсином.', 'Apelsinli tetiklantiruvchi gazli ichimlik.']
  }),
  dish({
    id: 'mojito-raspberry', category: 'drinks', image: 'mojito-raspberry', price: 33000, weight: 0, moods: ['fresh', 'light'],
    name: ['Mojito Raspberry', 'Махито Малина', 'Maxito Malina'],
    desc: ['Refreshing sparkling raspberry drink.', 'Освежающий газированный напиток с малиной.', 'Malinali tetiklantiruvchi gazli ichimlik.']
  }),
  dish({
    id: 'mojito-ocean', category: 'drinks', image: 'mojito-ocean', price: 33000, weight: 0, moods: ['fresh', 'light'],
    name: ['Mojito Ocean', 'Махито Океан', 'Maxito Okean'],
    desc: ['Refreshing sparkling Ocean drink.', 'Освежающий газированный напиток «Океан».', '“Okean” tetiklantiruvchi gazli ichimlik.']
  }),
  dish({
    id: 'mojito-berry', category: 'drinks', image: 'mojito-berry', price: 33000, weight: 0, moods: ['fresh', 'light'],
    name: ['Mojito Berry', 'Махито Ягодный', 'Maxito Rezavorli'],
    desc: ['Refreshing sparkling drink with wild berries.', 'Освежающий газированный напиток с лесными ягодами.', 'O‘rmon rezavorlari bilan tetiklantiruvchi gazli ichimlik.']
  }),
  dish({
    id: 'mojito-strawberry', category: 'drinks', image: 'mojito-strawberry', price: 33000, weight: 0, moods: ['fresh', 'light'],
    name: ['Mojito Strawberry', 'Махито клубничный', 'Maxito Qulupnay'],
    desc: ['Refreshing sparkling strawberry drink.', 'Освежающий газированный напиток с клубникой.', 'Qulupnayli tetiklantiruvchi gazli ichimlik.']
  })
]

export const extras = [
  { id: 'cheese', price: 6000, name: ['Extra cheese', 'Дополнительный сыр', 'Qo‘shimcha pishloq'] },
  { id: 'sauce', price: 3000, name: ['House sauce', 'Фирменный соус', 'Maxsus sous'] }
]

// The burger build of the Build Your Own Texas counter. Option prices are added to the chosen base.
export const builder = {
  id: 'custom-texas',
  category: 'burgers',
  productName: ['Your Own Burger', 'Свой бургер', 'Sizning burgeringiz'],
  desc: [
    'A custom burger stacked the way you like it: patty, bun, cheese, sauce, heat and toppings.',
    'Бургер, собранный по вашему вкусу: котлета, булка, сыр, соус, острота и топпинги.',
    'O‘zingiz xohlagandek yig‘ilgan burger: kotleta, bulka, pishloq, sous, achchiqlik va qo‘shimchalar.'
  ],
  steps: [
    {
      id: 'base', type: 'single', defaultOption: 'double',
      label: ['Choose your patty', 'Выберите котлету', 'Kotletani tanlang'],
      options: [
        { id: 'single', price: 41000, name: ['Single beef patty', 'Одна говяжья котлета', 'Bitta mol go‘shti kotleti'] },
        { id: 'double', price: 53000, name: ['Double beef patty', 'Две говяжьи котлеты', 'Ikkita mol go‘shti kotleti'] },
        { id: 'smoky', price: 48000, name: ['Smoky beef patty', 'Копчёная говяжья котлета', 'Dudlangan mol go‘shti kotleti'] }
      ]
    },
    {
      id: 'bun', type: 'single', defaultOption: 'brioche',
      label: ['Pick a bun', 'Выберите булку', 'Bulka tanlang'],
      options: [
        { id: 'brioche', price: 0, name: ['Brioche bun', 'Булка бриошь', 'Briosh bulka'] },
        { id: 'sesame', price: 2000, name: ['Sesame bun', 'Булка с кунжутом', 'Kunjutli bulka'] },
        { id: 'pretzel', price: 4000, name: ['Pretzel bun', 'Булка претцель', 'Pretzel bulka'] }
      ]
    },
    {
      id: 'cheese', type: 'single', defaultOption: 'cheddar',
      label: ['Choose cheese', 'Выберите сыр', 'Pishloq tanlang'],
      options: [
        { id: 'cheddar', price: 0, name: ['Cheddar', 'Чеддер', 'Cheddar'] },
        { id: 'pepperjack', price: 3000, name: ['Pepper Jack', 'Перец Джек', 'Pepper Jack'] },
        { id: 'doublecheese', price: 6000, name: ['Double cheese', 'Двойной сыр', 'Qo‘sh pishloq'] }
      ]
    },
    {
      id: 'sauce', type: 'single', defaultOption: 'house',
      label: ['Sauce it up', 'Выберите соус', 'Sous tanlang'],
      options: [
        { id: 'house', price: 0, name: ['House sauce', 'Фирменный соус', 'Maxsus sous'] },
        { id: 'bbq', price: 2000, name: ['Smoky BBQ', 'Копчёный BBQ', 'Dudlangan BBQ'] },
        { id: 'chipotle', price: 3000, name: ['Chipotle mayo', 'Майонез чипотле', 'Chipotle mayonez'] }
      ]
    },
    {
      id: 'heat', type: 'single', defaultOption: 'mild',
      label: ['Set the heat', 'Выберите остроту', 'Achchiqlik darajasi'],
      options: [
        { id: 'mild', price: 0, name: ['Mild', 'Мягко', 'Yumshoq'] },
        { id: 'medium', price: 0, name: ['Medium', 'Средне', 'O‘rtacha'] },
        { id: 'hot', price: 2000, name: ['Texas hot', 'По-техасски остро', 'Texascha achchiq'] }
      ]
    },
    {
      id: 'toppings', type: 'multiple', defaultOptions: [],
      label: ['Add toppings', 'Добавьте топпинги', 'Qo‘shimchalar qo‘shing'],
      options: [
        { id: 'pickles', price: 2000, name: ['Pickles', 'Солёные огурцы', 'Tuzlangan bodring'] },
        { id: 'jalapenos', price: 3000, name: ['Jalapeños', 'Халапеньо', 'Xalapenyo'] },
        { id: 'onions', price: 4000, name: ['Caramelized onions', 'Карамелизированный лук', 'Karamellangan piyoz'] },
        { id: 'bacon', price: 7000, name: ['Crispy bacon', 'Хрустящий бекон', 'Qarsildoq bekon'] }
      ]
    }
  ]
}

// Every category has its own build. Bases cost what the matching dish costs in
// the menu, and shared options cost the same as in the burger build.
const menuPrice = (id) => products.find((product) => product.id === id).price
const baseOption = (id, name) => ({ id, price: menuPrice(id), name: name ?? products.find((product) => product.id === id).name })
const sharedStep = (id) => builder.steps.find((step) => step.id === id)
const baseStep = (label, options) => ({ id: 'base', type: 'single', defaultOption: options[0].id, label, options })
const cheeseStep = {
  id: 'cheese', type: 'single', defaultOption: 'none',
  label: ['Add cheese?', 'Добавить сыр?', 'Pishloq qo‘shilsinmi?'],
  options: [
    { id: 'none', price: 0, name: ['No cheese', 'Без сыра', 'Pishloqsiz'] },
    { id: 'cheese', price: extras.find((extra) => extra.id === 'cheese').price, name: ['With cheese', 'С сыром', 'Pishloqli'] }
  ]
}
const chooseFilling = ['Choose a filling', 'Выберите начинку', 'Ichiga nima solamiz?']
const berryPrice = menuPrice('waffle-strawberry') - menuPrice('waffle-chocolate')

export const builders = [
  builder,
  {
    id: 'custom-hotdog', category: 'hotdogs',
    productName: ['Your Own Hot Dog', 'Свой хот-дог', 'Sizning xot-dogingiz'],
    desc: ['A hot dog built to your taste.', 'Хот-дог, собранный по вашему вкусу.', 'O‘zingiz xohlagandek yig‘ilgan xot-dog.'],
    steps: [
      baseStep(chooseFilling, [
        baseOption('hotdog-classic', ['One sausage', 'Одна сосиска', 'Bitta sosiska']),
        baseOption('hotdog-two', ['Two sausages', 'Две сосиски', 'Ikkita sosiska']),
        baseOption('hotdog-triple', ['Three sausages', 'Три сосиски', 'Uchta sosiska']),
        baseOption('hotdog-shashlik', ['Beef shashlik', 'Шашлык из говядины', 'Mol go‘shtli shashlik'])
      ]),
      cheeseStep, sharedStep('sauce'), sharedStep('heat'), sharedStep('toppings')
    ]
  },
  {
    id: 'custom-lavash', category: 'lavash',
    productName: ['Your Own Lavash', 'Свой лаваш', 'Sizning lavashingiz'],
    desc: ['A lavash wrapped to your taste.', 'Лаваш, собранный по вашему вкусу.', 'O‘zingiz xohlagandek yig‘ilgan lavash.'],
    steps: [
      baseStep(chooseFilling, [
        baseOption('lavash', ['Grilled beef', 'Говядина гриль', 'Grildagi mol go‘shti']),
        baseOption('shawarma', ['Chicken', 'Курица', 'Tovuq'])
      ]),
      cheeseStep, sharedStep('sauce'), sharedStep('heat'), sharedStep('toppings')
    ]
  },
  {
    id: 'custom-sandwich', category: 'sandwiches',
    productName: ['Your Own Sandwich', 'Свой сэндвич', 'Sizning sendvichingiz'],
    desc: ['A toasted sandwich built to your taste.', 'Сэндвич, собранный по вашему вкусу.', 'O‘zingiz xohlagandek yig‘ilgan sendvich.'],
    steps: [
      baseStep(chooseFilling, [
        baseOption('sandwich-beef', ['Beef', 'Говядина', 'Mol go‘shti']),
        baseOption('sandwich-chicken', ['Chicken', 'Курица', 'Tovuq'])
      ]),
      cheeseStep, sharedStep('sauce'), sharedStep('heat'), sharedStep('toppings')
    ]
  },
  {
    id: 'custom-side', category: 'sides',
    productName: ['Your Own Potatoes', 'Своя картошка', 'Sizning kartoshkangiz'],
    desc: ['Potatoes with your choice of sauce and toppings.', 'Картофель с соусом и топпингами на ваш вкус.', 'Siz tanlagan sous va qo‘shimchali kartoshka.'],
    steps: [
      baseStep(['Choose potatoes', 'Выберите картофель', 'Kartoshkani tanlang'], [baseOption('fries'), baseOption('idaho')]),
      cheeseStep, sharedStep('sauce'), sharedStep('toppings')
    ]
  },
  {
    id: 'custom-snack', category: 'snacks',
    productName: ['Your Own Snack', 'Своя закуска', 'Sizning gazagingiz'],
    desc: ['Chicken with your choice of sauce and heat.', 'Курица с соусом и остротой на ваш вкус.', 'Siz tanlagan sous va achchiqlikdagi tovuq.'],
    steps: [
      baseStep(['Choose a snack', 'Выберите закуску', 'Gazakni tanlang'], [baseOption('wings'), baseOption('strips')]),
      sharedStep('sauce'), sharedStep('heat')
    ]
  },
  {
    id: 'custom-wok', category: 'wok',
    productName: ['Your Own Wok', 'Свой вок', 'Sizning vokingiz'],
    desc: ['Udon noodles with your choice of filling and heat.', 'Лапша удон с начинкой и остротой на ваш вкус.', 'Siz tanlagan masalliq va achchiqlikdagi udon.'],
    steps: [
      baseStep(chooseFilling, [
        baseOption('wok-chicken', ['Chicken', 'Курица', 'Tovuq']),
        baseOption('wok-beef', ['Beef', 'Говядина', 'Mol go‘shti']),
        baseOption('wok-veggie', ['Vegetables', 'Овощи', 'Sabzavotlar'])
      ]),
      sharedStep('heat'), sharedStep('toppings')
    ]
  },
  {
    id: 'custom-waffle', category: 'waffles',
    productName: ['Your Own Waffles', 'Свои вафли', 'Sizning vaflilaringiz'],
    desc: ['Crispy waffles with your choice of spread and fruit.', 'Хрустящие вафли с шоколадом и фруктами на ваш вкус.', 'Siz tanlagan shokolad va mevali qarsildoq vaflilar.'],
    steps: [
      baseStep(['Choose a spread', 'Чем полить?', 'Ustiga nima quyamiz?'], [
        { id: 'chocolate', price: menuPrice('waffle-chocolate'), name: ['Melted chocolate', 'Растопленный шоколад', 'Eritilgan shokolad'] },
        { id: 'nutella', price: menuPrice('waffle-chocolate'), name: ['Nutella', 'Паста Nutella', 'Nutella pastasi'] }
      ]),
      {
        id: 'fruit', type: 'single', defaultOption: 'none',
        label: ['Choose fruit', 'Выберите фрукты', 'Mevani tanlang'],
        options: [
          { id: 'none', price: 0, name: ['No fruit', 'Без фруктов', 'Mevasiz'] },
          { id: 'banana', price: menuPrice('waffle-banana') - menuPrice('waffle-chocolate'), name: ['Banana', 'Банан', 'Banan'] },
          { id: 'strawberry', price: berryPrice, name: ['Strawberries', 'Клубника', 'Qulupnay'] },
          { id: 'both', price: menuPrice('waffle-mix') - menuPrice('waffle-chocolate'), name: ['Banana and strawberries', 'Банан и клубника', 'Banan va qulupnay'] }
        ]
      }
    ]
  },
  {
    id: 'custom-mojito', category: 'drinks',
    productName: ['Your Own Mojito', 'Свой махито', 'Sizning maxitoyingiz'],
    desc: ['A mojito with your choice of flavour and ice.', 'Махито со вкусом и льдом по вашему выбору.', 'Siz tanlagan ta’m va muzli maxito.'],
    steps: [
      baseStep(['Choose a flavour', 'Выберите вкус', 'Ta’mni tanlang'],
        products.filter((product) => product.category === 'drinks').map((product) => baseOption(product.id))),
      {
        id: 'ice', type: 'single', defaultOption: 'regular',
        label: ['How much ice?', 'Сколько льда?', 'Muz qancha bo‘lsin?'],
        options: [
          { id: 'regular', price: 0, name: ['Regular ice', 'Обычный лёд', 'Odatdagi muz'] },
          { id: 'less', price: 0, name: ['Less ice', 'Меньше льда', 'Kamroq muz'] },
          { id: 'none', price: 0, name: ['No ice', 'Без льда', 'Muzsiz'] }
        ]
      }
    ]
  }
]
export const findBuilder = (id) => builders.find((item) => item.id === id)

// Drop of the week: Double Cheeseburger + French Fries + a glass bottle of Coca-Cola.
// The cola is not on the menu yet, so its price is not part of the regular price below.
// Regular price 62,000 + 22,000 = 84,000 UZS, drop price 69,000 UZS (save 15,000 UZS, ~18%).
export const weeklyDrop = {
  id: 'weekly-drop',
  productId: 'double-cheeseburger',
  price: 69000,
  endsAt: '2026-12-28T23:59:00+05:00',
  stockTotal: 40,
  stockLeft: 14
}

const dropSource = products.find((product) => product.id === weeklyDrop.productId)
const friesSource = products.find((product) => product.id === 'fries')

const builderProducts = builders.map((item) => ({
  id: item.id,
  category: item.category,
  price: 0,
  weight: 0,
  badge: '',
  available: true,
  availableUntil: '',
  moods: [],
  name: item.productName,
  desc: item.desc
}))

export const dropProduct = {
  ...dropSource,
  id: weeklyDrop.id,
  category: 'burgers',
  image: 'combo',
  objectPosition: '50% 55%',
  name: ['Double Cheeseburger + Fries + Coke', 'Чизбургер Двойной + Фри + Кола', 'Qo‘sh chizburger + Fri + Kola'],
  desc: [
    'A double cheeseburger with two beef patties and melted cheese, a portion of golden French fries and a bottle of cold Coca-Cola — the week’s best deal.',
    'Двойной чизбургер с двумя говяжьими котлетами и сыром, порция золотистого картофеля фри и бутылка холодной Coca-Cola — главная выгода недели.',
    'Ikkita mol go‘shti kotleti va pishloqli qo‘sh chizburger, bir porsiya oltinrang kartoshka fri va bir shisha muzdek Coca-Cola — haftaning eng foydali taklifi.'
  ],
  weight: dropSource.weight + friesSource.weight,
  price: weeklyDrop.price,
  regularPrice: dropSource.price + friesSource.price,
  badge: '',
  available: true,
  availableUntil: '',
  moods: ['hearty', 'share']
}

// Resolve regular products plus custom builds and the weekly drop.
export function findProduct(id) {
  if (id === weeklyDrop.id) return dropProduct
  return products.find((product) => product.id === id) ?? builderProducts.find((product) => product.id === id)
}

// Real restaurant details (address, phone and hours are also localized for [en, ru, uz]).
// ЗАГЛУШКА: примерные условия доставки, ресторан их не подтверждал.
// Впишите настоящие суммы (в сумах) и минуты, затем поставьте placeholder: false.
// Район («по всему Ургенчу») написан в src/copy.js, ключ deliveryNote.
export const deliveryTerms = { placeholder: true, fee: 10000, freeFrom: 100000, minutes: 40 }

export const restaurantDetails = {
  name: 'Texas Burger',
  address: [
    '42 Pakhlavon Makhmud St, Urgench, Khorezm Region, Uzbekistan',
    'Ургенч, ул. Пахлавана Махмуда, 42',
    'Urganch, Pahlavon Mahmud ko‘chasi, 42'
  ],
  phone: '+998 88 187 86 88',
  phoneDigits: '+998881878688',
  hours: ['Daily 11:00 – 00:00', 'Ежедневно 11:00 – 00:00', 'Har kuni 11:00 – 00:00'],
  instagram: 'https://www.instagram.com/texasburger_urgench/',
  instagramHandle: '@texasburger_urgench',
  telegram: '',
  rating: '4.9',
  reviews: 227,
  coordinates: { lat: 41.559327, lng: 60.619432 },
  mapsEmbed: 'https://maps.google.com/maps?q=41.559327,60.619432&hl=ru&z=17&output=embed',
  routeUrl: 'https://yandex.uz/maps/21105/urgench/routes/?text=41.559327%2C60.619432',
  yandexUrl: 'https://yandex.uz/maps/org/texas_burger/239766029985/',
  yandexMenuUrl: 'https://yandex.uz/maps/org/texas_burger/239766029985/menu/'
}
