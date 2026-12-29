// Six stations clockwise around the rug. Never renumber released stations or story IDs.
export const positions = [
  'West window',
  'Bay window',
  'East window',
  'Hearth',
  'Doorstep',
  'Reading corner',
];
export const themes = {
  honey: {
    name: 'Honey pine',
    need: 0,
    wall: 0xf2bb74,
    wood: 0x95502f,
    fabric: 0x238882,
    accent: 0xe8563a,
    rug: 0xea8353,
  },
  milk: {
    name: 'Berry milk',
    need: 1,
    wall: 0xffcad0,
    wood: 0xa66355,
    fabric: 0xd95478,
    accent: 0xb13d63,
    rug: 0x789e7a,
  },
  lagoon: {
    name: 'Sea glass',
    need: 3,
    wall: 0x94ddd3,
    wood: 0x376472,
    fabric: 0x177598,
    accent: 0xff8a52,
    rug: 0x42bfa7,
  },
  dusk: {
    name: 'Starry plum',
    need: 6,
    wall: 0x73659e,
    wood: 0x443054,
    fabric: 0x667bea,
    accent: 0xe89936,
    rug: 0xb8659e,
  },
};
const piece = (name, icon, cost) => ({ name, icon, cost });
export const pieces = {
  books: piece('Bookcase', 'book'),
  sofa: piece('Quilt sofa', 'bench'),
  plant: piece('Potted fern', 'Leaf'),
  lamp: piece('Reading lamp', 'lamp'),
  plush: piece('Puddle plush', 'snail'),
  tea: piece('Tea table', 'cafe', { wood: 2 }),
  scope: piece('Telescope', 'focus', { wood: 1, reed: 1 }),
  globe: piece('Star globe', 'Star', { opal: 1 }),
  tank: piece('Fish tank', 'fish', { fish: 1, reed: 1 }),
  shell: piece('Shell chair', 'conch', { conch: 1 }),
  shrooms: piece('Glow garden', 'hollow', { cap: 1 }),
  clock: piece('Cuckoo clock', 'time', { wood: 2, honey: 1 }),
  ship: piece('Airship model', 'sky', { silk: 1, wood: 1 }),
  cloud: piece('Cloud bed', 'Cloud', { mint: 1, berry: 1 }),
  cake: piece('Cake stand', 'bun', { honey: 1, potato: 1 }),
  bunting: piece('Party balloons', 'wind', { pearl: 1, silk: 1 }),
};
export const starters = Object.keys(pieces).filter((k) => !pieces[k].cost);
const story = (name, pair, night, body) => ({ name, pair, night, body });
export const scenes = {
  read: story(
    'One more page',
    ['books', 'lamp'],
    true,
    'The lamp blinked twice. We took that to mean one more page. By the last chapter Puddle was snoring so hard the bookmark slid out.',
  ),
  rain: story(
    'A very small guest',
    ['sofa', 'plush'],
    false,
    'We sat the little snail on the biggest cushion. Outside, Puddle pressed a curious eye to the window. Two very different sizes of home.',
  ),
  leaves: story(
    'Tea for three',
    ['plant', 'tea'],
    false,
    'We poured two cups and set out a saucer. The fern leaned over. We filled the saucer with water, just in case.',
  ),
  moon: story(
    'The missing star',
    ['scope', 'globe'],
    true,
    'A speck on the globe was missing from the sky. We looked again through the telescope. A tiny dragon was sitting on the lens.',
  ),
  cove: story(
    'Low tide',
    ['tank', 'shell'],
    false,
    'The little fish followed the waves in the shell. For a moment, even halfway up a mountain, our floor was the bottom of the sea.',
  ),
  forest: story(
    'Twelve little lights',
    ['shrooms', 'clock'],
    true,
    'The clock struck midnight. Each glowcap lit up in turn, and then the smallest one did it again for an encore.',
  ),
  loft: story(
    'A practice flight',
    ['ship', 'cloud'],
    false,
    'We lined the bed with pillows and launched the airship from the quilt. Its maiden voyage ended in a very soft shipwreck.',
  ),
  party: story(
    'The day we moved in',
    ['cake', 'bunting'],
    true,
    'We couldn’t remember the date. So we put candles on the cake, tied balloons to the chairs and decided home could have a birthday whenever we liked.',
  ),
};
export const tokens = {
  bunny: { name: 'Carrot bunny', item: 'carrot' },
  pot: { name: 'Potato bear', item: 'potato' },
  berry: { name: 'Berry cat', item: 'berry' },
};

export const poses = { sit: 'Sit', wave: 'Wave', cocoa: 'Cocoa', doze: 'Nap' };
