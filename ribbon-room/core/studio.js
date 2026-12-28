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
    ['moto','Moto jacket',72], ['sailor','Sailor bow',177], ['daisy','Daisy day',191]
  ]),
  bottoms: rack('Bottoms', [
    ['check','Cherry plaid',93], ['shorts','Navy shorts',81], ['toffee','Toffee frills',145],
    ['chain','Chain pleats',71], ['tulle','Star tulle',157], ['denim','Denim shorts',149]
  ]),
  shoes: rack('Shoes', [
    ['mary','Mary Janes',104], ['cloud','Cloud kicks',149], ['lace','Lace boots',149],
    ['rock','Stomp boots',73], ['ballet','Ballet flats',169], ['sun','Sunny kicks',181]
  ]),
  bows: rack('Extras', [
    ['ribbon','Silk ribbon',106], ['beret','Heart beret',168], ['crown','Tiara',173],
    ['ears','Cat ears',64], ['star','Star bow',163], ['wings','Butterfly',153],
    ['blue','Forget-me-not',146], ['poppy','Poppy',109], ['daisy','Daisy',192],
    ['rose','Tea rose',162], ['sunflower','Sunflower',178], ['pansy','Pansy',124],
    ['crescent','Pearl moon',182], ['cherub','Heart wings',163], ['comet','Comet',137],
    ['saturn','Saturn',132], ['nova','Ruby nova',122], ['frost','Snow star',170]
  ], true),
  pals: rack('Pets', [
    ['mochi','Mochi'], ['bun','Biscuit'], ['ginger','Marmalade'],
    ['hex','Jinx'], ['pup','Waffles'], ['duck','Pip']
  ], true),
  scenes: rack('Scenes', [
    ['room','Ribbon Room'], ['picnic','Petal park'], ['moon','Moon terrace'],
    ['paris','Café street'], ['sea','Shell beach'], ['twilight','Blue hour']
  ])
};
export const slots = Object.keys(catalog);
export const first = {
  ...Object.fromEntries(slots.map(key => [key,catalog[key].items[0].id])),
  tone:'peach', dye:{}
};
export const find = (key, id) => catalog[key]?.items?.find(item => item.id === id);

export function wear(look, key, id) {
  if (!slots.includes(key) || look[key] === id) return look;
  if (!find(key,id) && !(id === null && catalog[key].optional)) return look;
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
  if (!find(key,look[key])?.mid || !Object.hasOwn(colors,color)) return look;
  const dye = { ...look.dye };
  if (color === 'original') delete dye[key];
  else dye[key] = color;
  return { ...look, dye };
}

export function shuffle(look,locks,draw = Math.random) {
  for (const key of slots) {
    if (locks.includes(key)) continue;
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
  {id:'kitten', title:'Cat café', icon:'mochi', needs:{ bows:'ears', tops:'kitty', pals:'mochi' }}
];
export const checks = (card,look) => Object.entries(card.needs).map(([k,id]) => look[k] === id);
export function claim(stamps,card,look) {
  if (stamps[card.id] || !checks(card,look).every(Boolean)) return stamps;
  return { ...stamps, [card.id]:look };
}

export function encode(look) {
  const parts = slots.map(key => (look[key] ?? '-') + (look.dye[key] ? '~'+look.dye[key] : ''));
  return ['v1',look.tone,...parts].join('.');
}
export function decode(code) {
  if (typeof code !== 'string' || code.length > 256) return null;
  const [version,tone,...fields] = code.split('.');
  if (version !== 'v1' || !Object.hasOwn(tones,tone) || fields.length !== slots.length) return null;
  let look = { ...first, tone };
  for (const [n,key] of slots.entries()) {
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
export function serialize({look,locks,stamps,book,active}) {
  const wins = Object.fromEntries(Object.entries(stamps).map(([id,l]) => [id,encode(l)]));
  return JSON.stringify({ look:encode(look),locks,stamps:wins,book:book.map(l => l?.dye ? encode(l) : null),active });
}
export function restore(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { data = null; }
  const state = { look:decode(data?.look) ?? first, locks:[], stamps:{}, book:[], active:null };
  if (Array.isArray(data?.locks)) state.locks = slots.filter(k => data.locks.includes(k));
  if (Array.isArray(data?.book)) {
    state.book = [...new Set(data.book)].slice(0,maxLooks).map(decode).filter(Boolean);
  }
  for (const card of cards) {
    const look = decode(data?.stamps?.[card.id]);
    if (look) state.stamps = claim(state.stamps,card,look);
    if (!state.stamps[card.id] && data?.active === card.id) state.active = card.id;
  }
  return state;
}
