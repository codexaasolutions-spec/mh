// Menu extracted ONLY from the supplied menu images. price:null => owner must configure in admin.
export const categories = [
  ['Regular Pizza', 'regular-pizza'], ['Special Pizza', 'special-pizza'], ['Burgers', 'burgers'],
  ['Rolls & Shawarma', 'rolls-shawarma'], ['Appetizers', 'appetizers'], ['Oven Bake Pasta', 'pasta'],
  ['Fried Items', 'fried-items'], ['Sandwiches', 'sandwiches'], ['Cakes', 'cakes'], ['Drinks', 'drinks'],
];
type P = { c: string; n: string; d?: string; p?: number | null; v?: [string, number | null][]; f?: boolean; pop?: boolean; review?: boolean; note?: string };
const reg = ['Hot & Spicy', 'Chicken Fajita', 'Chicken Tikka', 'Peri Peri Pizza'];
const spl = ['MH Special Pizza', 'Lazania Pizza', 'Bihari Kabab', 'Malai Boti', 'Crown Crust Pizza', 'Four Season Pizza', 'Special Kabab', 'Kabab Suffer', 'Chicken Supreme'];
const sizeNote = 'Size labels for this item are not stated on the menu; confirm and rename in admin.';
export const products: P[] = [
  ...reg.map((n): P => ({ c: 'regular-pizza', n, d: 'Regular pizza. Available in Small, Medium, Large and XL.', v: [['Small', 499], ['Medium', 899], ['Large', 1399], ['XL', 1750]], f: n === 'Chicken Tikka' })),
  ...spl.map((n): P => ({ c: 'special-pizza', n, d: 'Special pizza. Available in Medium, Large and XL.', v: [['Medium', 1199], ['Large', 1699], ['XL', 2250]], f: n === 'MH Special Pizza', pop: n === 'MH Special Pizza' })),
  { c: 'burgers', n: 'Tower Burger', p: 499, f: true }, { c: 'burgers', n: 'Double Decker Burger', p: 600 },
  { c: 'burgers', n: 'Zinger Cheese Burger', p: 450 }, { c: 'burgers', n: 'Zinger Burger', p: 380, pop: true, f: true },
  { c: 'burgers', n: 'Chicken Burger', p: 299 }, { c: 'burgers', n: 'Patty Burger', p: 299 },
  { c: 'burgers', n: 'Double Anda Burger', p: 220 }, { c: 'burgers', n: 'Shami Burger', p: 180 },
  { c: 'rolls-shawarma', n: 'Shawarma Platter', p: 499 }, { c: 'rolls-shawarma', n: 'Zinger Paratha Roll', p: 450 },
  { c: 'rolls-shawarma', n: 'Chicken Paratha Roll', p: 399 },
  { c: 'rolls-shawarma', n: 'Zinger Shawarma', v: [['Large', 299], ['Small', 220]] },
  { c: 'rolls-shawarma', n: 'Chicken Shawarma', v: [['Large', 199], ['Small', 150]], pop: true },
  { c: 'appetizers', n: 'Nuggets (6 Pcs)', p: 399 }, { c: 'appetizers', n: 'Nuggets (10 Pcs)', p: 699 },
  { c: 'appetizers', n: 'Peri Peri Wings', v: [['Small', 399], ['Large', 699]], note: sizeNote, f: true },
  { c: 'appetizers', n: 'Hot Wings Fried', v: [['Small', 350], ['Large', 599]], note: sizeNote },
  { c: 'appetizers', n: 'Hot Shots', v: [['Small', 299], ['Large', 550]], note: sizeNote, f: true },
  { c: 'pasta', n: 'MH Special Pasta', v: [['Small', 599], ['Large', 999]], f: true },
  { c: 'pasta', n: 'Crunchy Pasta', v: [['Small', 499], ['Large', 799]] },
  { c: 'pasta', n: 'Creamy Pasta', v: [['Small', 399], ['Large', 699]] },
  { c: 'fried-items', n: 'Pizza Fries', v: [['Small', 599], ['Large', 999]] },
  { c: 'fried-items', n: 'Chicken Cheese Fries', v: [['Small', 399], ['Large', 599]] },
  { c: 'fried-items', n: 'Cheese Mayo Fries', v: [['Small', 399], ['Large', 599]] },
  { c: 'fried-items', n: 'Loaded Mayo Fries', v: [['Small', 399], ['Large', 599]] },
  { c: 'fried-items', n: 'Garlic Mayo Fries', v: [['Small', 299], ['Large', 499]] },
  { c: 'fried-items', n: 'Masala Fries', v: [['Small', 299], ['Large', 499]] },
  { c: 'fried-items', n: 'Plain Fries', v: [['Small', 199], ['Large', 350]] },
  { c: 'sandwiches', n: 'Crunch Sandwich', p: 890 }, { c: 'sandwiches', n: 'Pizza Sandwich', p: 750 },
  // The sandwich names below are partly illegible in the supplied image. Prices are legible. Hidden until owner confirms.
  { c: 'sandwiches', n: 'Sandwich (line 1 – name unclear)', p: 899, review: true, note: 'Name unclear on menu image (reads like "Super Crust…"). Confirm and rename.' },
  { c: 'sandwiches', n: 'Sandwich (line 4 – name unclear)', p: 599, review: true, note: 'Name unclear on menu image. Confirm and rename.' },
  { c: 'sandwiches', n: 'Sandwich (line 5 – name unclear)', p: 599, review: true, note: 'Name unclear on menu image. Confirm and rename.' },
  { c: 'sandwiches', n: 'Sandwich (line 6 – name unclear)', p: 550, review: true, note: 'Name unclear on menu image. Confirm and rename.' },
  { c: 'sandwiches', n: 'Sandwich (line 7 – name unclear)', p: 499, review: true, note: 'Name unclear on menu image. Confirm and rename.' },
  { c: 'cakes', n: 'Pound Cake', p: null, note: 'Listed in Deal 8 only; no individual price on the menu.' },
  { c: 'drinks', n: 'Gourmet Drink 1.5L', p: null }, { c: 'drinks', n: 'Gourmet Drink 1L', p: null },
  { c: 'drinks', n: 'Gourmet Drink 0.5L', p: null }, { c: 'drinks', n: 'Gourmet Drink 345ml', p: null },
  { c: 'drinks', n: 'Purified Water', p: null },
];
export const deals = [
  ['Deal 1', '', 530, [['Small Pizza', 1], ['Drink 345ml', 1]]],
  ['Deal 2', '', 430, [['Zinger Burger', 1], ['Drink 345ml', 1]]],
  ['Deal 3', '', 1350, [['Medium Pizza', 1], ['Wings (pieces)', 5], ['Drink 1 Liter', 1]]],
  ['Deal 4', '', 1550, [['Special Medium Pizza', 1], ['Hot Shots (pieces)', 5], ['Drink 1 Liter', 1]]],
  ['Deal 5', '', 1450, [['Large Pizza', 1], ['Drink 1 Liter', 1]]],
  ['Deal 6', '', 1750, [['Special Large Pizza', 1], ['Drink 1 Liter', 1]]],
  ['Deal 7', '', 1699, [['Zinger Burger', 2], ['Wings (pieces)', 10], ['Fries', 1], ['Drink 1.5 Liter', 1]]],
  ['Deal 8', 'Birthday Deal', 3199, [['Pound Cake', 2], ['XL Pizza', 1], ['Fries', 2], ['Drink 1.5 Liter', 1]]],
  ['Deal 9', 'Family Deal', 3999, [['XL Pizza', 2], ['Fries', 2], ['Drink 1.5 Liter', 2]]],
  ['Deal 10', 'Student Deal', 2599, [['Large Pizza', 1], ['Wings (pieces)', 10], ['Fries', 2], ['Drink 1.5 Liter', 1]]],
] as [string, string, number, [string, number][]][];
export const settings = {
  key: 'main', name: "MH Food's Restaurant, Sahiwal", logo: '/logo.png', phone: '03058894159', whatsapp: '923058894159',
  complaintsPhone: '03310400882', address: 'Chowk Pakpattan, Pakpattan Road, Sahiwal', hours: '10:00 AM to 1:30 AM daily',
  deliveryCharge: 0, freeDeliveryOver: 0, heroTitle: "MH Food's", heroText: 'Pizza, burgers, shawarma, pasta and fried favourites from Chowk Pakpattan, Sahiwal. Home delivery available.',
  promo: 'Home delivery available', banners: [], gallery: [], reviews: [], social: {}, mapEmbedUrl: '',
};

// ---- Photos: cropped from the two supplied posters (docs/), enhanced, saved in client/public/img/menu ----
// Keyed by exact product / category / deal name. Admin uploads replace these at any time.
const I = (f: string) => `/img/menu/${f}.jpg`;
export const productImages: Record<string, string> = {
  // regular & special pizza
  ...Object.fromEntries(reg.map(n => [n, I('pizza-regular')])),
  ...Object.fromEntries(spl.map(n => [n, I('pizza-special')])), 'MH Special Pizza': I('pizza-mayo'),
  // burgers (poster shows a stacked burger and a zinger)
  'Tower Burger': I('burger'), 'Double Decker Burger': I('burger'), 'Zinger Cheese Burger': I('zinger'), 'Zinger Burger': I('zinger'),
  'Chicken Burger': I('burger'), 'Patty Burger': I('burger'), 'Double Anda Burger': I('burger'), 'Shami Burger': I('burger'),
  // rolls & shawarma
  'Shawarma Platter': I('shawarma-platter'), 'Zinger Paratha Roll': I('rolls'), 'Chicken Paratha Roll': I('rolls'),
  'Zinger Shawarma': I('shawarma-wrap'), 'Chicken Shawarma': I('shawarma-wrap'),
  // appetizers (poster order: nuggets, peri peri wings, hot shots)
  'Nuggets (6 Pcs)': I('nuggets'), 'Nuggets (10 Pcs)': I('nuggets'), 'Peri Peri Wings': I('wings'), 'Hot Wings Fried': I('hotshots'), 'Hot Shots': I('hotshots'),
  // pasta (three bowls on the poster, left to right)
  'MH Special Pasta': I('pasta-1'), 'Crunchy Pasta': I('pasta-2'), 'Creamy Pasta': I('pasta-3'),
  // fried items
  'Pizza Fries': I('fries-loaded'), 'Chicken Cheese Fries': I('fries-loaded'), 'Cheese Mayo Fries': I('fries-loaded'), 'Loaded Mayo Fries': I('fries-loaded'),
  'Garlic Mayo Fries': I('fries-loaded'), 'Masala Fries': I('fries-loaded'), 'Plain Fries': I('fries-plain'),
  // sandwiches, cakes, drinks
  'Crunch Sandwich': I('sandwich'), 'Pizza Sandwich': I('sandwich'), 'Pound Cake': I('cake'),
  'Gourmet Drink 1.5L': I('cola'), 'Gourmet Drink 1L': I('cola'), 'Gourmet Drink 0.5L': I('cola'), 'Gourmet Drink 345ml': I('cola'), 'Purified Water': I('water'),
};
export const categoryImages: Record<string, string> = {
  'regular-pizza': I('pizza-regular'), 'special-pizza': I('pizza-special'), burgers: I('burger'), 'rolls-shawarma': I('shawarma-platter'),
  appetizers: I('wings'), pasta: I('pasta-2'), 'fried-items': I('fries-loaded'), sandwiches: I('sandwich'), cakes: I('cake'), drinks: I('cola'),
};
export const dealImage = (i: number) => I(`deal-${i + 1}`);
export const heroBanner = I('banner');
