// The order in each rack is also the row-major layout in the art atlas.
// Save IDs never depend on that order. The last value is the fabric midtone.
function rack(name, rows, optional = false) {
  return { name, optional, items:rows.map(([id, label, mid], index) => ({ id, label, mid, index })) };
}
export const catalog = {
  hair: rack('Hair', [
    ['rose','Rose bob',173], ['buns','Space buns',93], ['curls','Honey curls',182],
    ['plum','Plum bob',82], ['puffs','Twin tails',198], ['maple','Side pony',123]
  ]),
  tops: rack('Tops', [
    ['knit','Berry knit',157], ['kitty','Kitty hoodie',159], ['milk','Milk tea',122],
    ['moto','Moto jacket',72], ['sailor','Sailor bow',177], ['daisy','Daisy day',191],
    ['ruby','Ruby bodice',137], ['cloudcoat','Cloud jacket',153], ['flurry','Snow knit',184],
    ['tux','Star tux',69], ['lop','Bunny hood',180], ['argyle','Argyle vest',137]
  ]),
  bottoms: rack('Bottoms', [
    ['check','Cherry plaid',93], ['shorts','Navy shorts',81], ['toffee','Toffee frills',145],
    ['chain','Chain pleats',71], ['tulle','Star tulle',157], ['denim','Denim shorts',149],
    ['royal','Ruby frills',113], ['skater','Cloud pleats',144], ['floss','Snow tulle',207],
    ['tailored','Suit shorts',72], ['jam','Jam ruffles',182], ['library','Book club',100]
  ]),
  shoes: rack('Shoes', [
    ['mary','Mary Janes',104], ['cloud','Cloud kicks',149], ['lace','Lace boots',149],
    ['rock','Stomp boots',73], ['ballet','Ballet flats',169], ['sun','Sunny kicks',181],
    ['pumps','Ruby heels',127], ['winged','Wing kicks',164], ['alpine','Snow boots',192],
    ['oxford','Oxfords',81], ['slippers','Bunny flats',184], ['loafer','Loafers',118]
  ]),
  bows: rack('Extras', [
    ['ribbon','Silk ribbon',106], ['beret','Heart beret',168], ['crown','Tiara',173],
    ['ears','Cat ears',64], ['star','Star bow',163], ['wings','Butterfly',153],
    ['blue','Forget-me-not',146], ['poppy','Poppy',109], ['daisy','Daisy',192],
    ['rose','Tea rose',162], ['sunflower','Sunflower',178], ['pansy','Pansy',124],
    ['crescent','Pearl moon',182], ['cherub','Heart wings',163], ['comet','Comet',137],
    ['saturn','Saturn',132], ['nova','Ruby nova',122], ['frost','Snow star',170],
    ['cherries','Cherries',108], ['macaron','Macaron',174], ['biscuit','Star cookie',174],
    ['mallow','Bunny puff',205], ['bonbon','Choco heart',86], ['catcookie','Cat cookie',169],
    ['locket','Heart charm',123], ['instant','Camera',170], ['pony','Carousel',165],
    ['wheel','Big wheel',135], ['pearlfan','Pearl shell',162], ['nap','Sleepy cat',142]
  ], true),
  pals: rack('Pets', [
    ['mochi','Mochi'], ['bun','Biscuit'], ['ginger','Marmalade'],
    ['hex','Jinx'], ['pup','Waffles'], ['duck','Pip']
  ], true),
  scenes: rack('Scenes', [
    ['room','Ribbon Room'], ['picnic','Petal park'], ['moon','Moon terrace'],
    ['paris','Café street'], ['sea','Shell beach'], ['twilight','Blue hour'],
    ['river','Lanterns'], ['market','Night stalls'], ['train','Sea train'],
    ['shore','Sundown'], ['dome','Star dome'], ['roof','Rooftop'],
    ['drizzle','Rainy tram'], ['parlor','Sundae bar'], ['afterglow','After rain'],
    ['walk','Bridge'], ['platform','Station'], ['hill','Starling Hill']
  ]),
  dresses: rack('Dresses', [
    ['midnight','Midnight',81], ['vow','Rose veil',205], ['velvet','Velvet',100],
    ['bat','Bat wing',70], ['lagoon','Sea glass',158], ['tutu','Ballet',186],
    ['sakura','Sakura',175], ['apron','Café lace',114], ['rain','Duck coat',192],
    ['tea','Tea party',177], ['bear','Bear plaid',129], ['marina','Sail away',104]
  ],true)
};
export const slots = Object.keys(catalog);
export const first = {
  ...Object.fromEntries(slots.map(key => [key,catalog[key].items[0].id])),
  dresses:null, tone:'peach', dye:{}
};
export const find = (key, id) => catalog[key]?.items?.find(item => item.id === id);

export const covered = (look,key) => Boolean(look.dresses) && (key==='tops' || key==='bottoms');
export function wear(look, key, id) {
  if (!slots.includes(key) || !(find(key,id) || (id===null && catalog[key].optional))) return look;
  // Keep both dyed separates under a dress. Choosing either brings them back.
  if (covered(look,key)) look=wear(look,'dresses',null);
  if (look[key]===id) return look;
  const dye = { ...look.dye };
  delete dye[key];
  return { ...look, [key]:id, dye };
}
export const colors = {
  original:null, berry:'#e0486b', honey:'#efaa49', mint:'#63bfa3',
  sky:'#649ce6', lilac:'#b07ce1', ink:'#3b344c', pearl:'#f2e3d8'
};
export const tones = {
  peach:'#fddccc', rose:'#ffceba', tan:'#eab28c', amber:'#ca845e', cocoa:'#a85e45', walnut:'#784335'
};

export function paint(look,key,color) {
  if (key === 'tone' && Object.hasOwn(tones,color)) return { ...look, tone:color };
  if (covered(look,key) || !find(key,look[key])?.mid || !Object.hasOwn(colors,color)) return look;
  const dye = { ...look.dye };
  if (color === 'original') delete dye[key];
  else dye[key] = color;
  return { ...look, dye };
}

// The three parallel separates sheets double as the stylist’s matched outfits.
const trioKeys=['tops','bottoms','shoes'];
export function matchSet(look,key) {
  if (look.dresses || !trioKeys.includes(key)) return look;
  const index=find(key,look[key])?.index;
  if (!trioKeys.every(k=>catalog[k].items[index])) return look;
  return trioKeys.reduce((next,k)=>wear(next,k,catalog[k].items[index].id),look);
}

export function shuffle(look,locks,draw = Math.random) {
  for (const key of slots) {
    if (locks.includes(key) || covered(look,key) || (key==='dresses' && !look.dresses)) continue;
    const pool = catalog[key].items.filter(item => item.id !== look[key]);
    look = wear(look,key,pool[Math.floor(draw()*pool.length)].id);
  }
  return look;
}

// Each clue also links directly to the rack where it can be fulfilled.
export const cards = [
  {id:'picnic', title:'Bunny picnic', icon:'bun', needs:{ scenes:'picnic', tops:'daisy', pals:'bun' }},
  {id:'magic', title:'Midnight spell', icon:'hex', needs:{ scenes:'moon', bottoms:'tulle', pals:'hex' }},
  {id:'pastry', title:'Macaron date', icon:'ginger', needs:{ scenes:'paris', bows:'beret', shoes:'mary' }},
  {id:'sand', title:'Seashell hunt', icon:'duck', needs:{ scenes:'sea', bottoms:'denim', shoes:'sun' }},
  {id:'punk', title:'Garage band', icon:'pup', needs:{ tops:'moto', hair:'buns', shoes:'rock' }},
  {id:'kitten', title:'Cat café', icon:'mochi', needs:{ bows:'ears', tops:'kitty', pals:'mochi' }},
  {id:'debut', title:'Last waltz', icon:'ginger', needs:{dresses:'velvet',shoes:'pumps',bows:'crown'}},
  {id:'drizzle', title:'Puddle party', icon:'duck', needs:{dresses:'rain',pals:'duck',shoes:'winged'}},
  {id:'midway', title:'Wish booth', icon:'bun', needs:{dresses:'sakura',scenes:'market',bows:'poppy'}},
  {id:'supper', title:'Dinner for two', icon:'mochi', needs:{tops:'tux',bottoms:'tailored',scenes:'roof'}},
  {id:'dream', title:'Slumber club', icon:'pup', needs:{tops:'lop',shoes:'slippers',bottoms:'jam'}},
  {id:'orbit', title:'Moonlit gala', icon:'hex', needs:{dresses:'midnight',bows:'saturn',scenes:'dome'}}
];
export const checks = (card,look) => Object.entries(card.needs).map(([k,id]) => !covered(look,k) && look[k] === id);
export function claim(stamps,card,look) {
  if (stamps[card.id] || !checks(card,look).every(Boolean)) return stamps;
  return { ...stamps, [card.id]:look };
}

// Preserve the exact seven-field legacy links for all looks without a dress.
const separates=slots.filter(k=>k!=='dresses');
export function encode(look) {
  const parts = (look.dresses ? slots : separates).map(key => (look[key] ?? '-') + (look.dye[key] ? '~'+look.dye[key] : ''));
  return [look.dresses?'v2':'v1',look.tone,...parts].join('.');
}
export function decode(code) {
  if (typeof code !== 'string' || code.length > 256) return null;
  const [version,tone,...fields] = code.split('.');
  const keys=version==='v2' ? slots : separates;
  if (!Object.hasOwn(tones,tone) || fields.length!==keys.length) return null;
  let look = { ...first, tone };
  for (const [n,key] of keys.entries()) {
    const [id,dye] = fields[n].split('~');
    look = wear(look,key,id === '-' ? null : id);
    if (dye) look = paint(look,key,dye);
  }
  return encode(look) === code ? look : null;
}

export const maxLooks = 36;
export function saveLook(book,look) {
  if (book.some(entry => encode(entry) === encode(look)) || book.length >= maxLooks) return book;
  return [look,...book];
}
export function serialize({look,locks,stamps,book,active,tags}) {
  const wins = Object.fromEntries(Object.entries(stamps).map(([id,l]) => [id,encode(l)]));
  return JSON.stringify({ look:encode(look),locks,stamps:wins,tags,book:book.map(l => l?.dye ? encode(l) : null),active });
}
export function restore(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { data = null; }
  const state = { look:decode(data?.look) ?? first, locks:[], stamps:{}, book:[], active:null, tags:{} };
  if (Array.isArray(data?.locks)) state.locks = slots.filter(k => data.locks.includes(k));
  if (Array.isArray(data?.book)) {
    state.book = [...new Set(data.book)].slice(0,maxLooks).map(decode).filter(Boolean);
  }
  for (const entry of state.book) {
    const id=encode(entry), tag=data.tags?.[id];
    if (typeof tag?.name==='string' && tag.name.length<=24 && typeof tag.love==='boolean') {
      state.tags[id]={name:tag.name.trim(),love:tag.love};
    }
  }
  for (const card of cards) {
    const look = decode(data?.stamps?.[card.id]);
    if (look) state.stamps = claim(state.stamps,card,look);
    if (!state.stamps[card.id] && data?.active === card.id) state.active = card.id;
  }
  return state;
}
