export const side = 6;
// Rows are part of the save contract: use new IDs rather than repaint a released route.
export function pond(name, spirit, par, rows) {
  const cells = rows.join('');
  const spots = (mark) => [...cells].flatMap((v, k) => (v === mark ? [k] : []));
  return {
    name,
    spirit,
    par,
    cells,
    dock: cells.indexOf('D'),
    stars: spots('*'),
    gates: spots('@'),
  };
}
export const lakes = {
  ripple: pond('First ripple', 'moth', 4, [
    '.#..+.',
    '.+.*+.',
    '.*....',
    '....*.',
    '.D..+.',
    '.+..#.',
  ]),
  plume: pond('Feather bed', 'moth', 5, [
    '.#....',
    '+*....',
    '...#.*',
    '....+.',
    '#..D*+',
    '....+.',
  ]),
  tea: pond('Teacup inlet', 'bun', 6, ['*...#.', '......', '*..+.#', '.D*..#', '...#+.', '.#...+']),
  thimble: pond('Thimble pool', 'bun', 7, [
    '.#....',
    '..D.**',
    '#..#..',
    '..#...',
    '......',
    '+.*..+',
  ]),
  bend: pond('Apricot bend', 'koi', 5, [
    '....+.',
    '.v*.D.',
    '*....#',
    '.*..#.',
    '.#..#.',
    '.+.+..',
  ]),
  mill: pond('Waterwheel', 'koi', 7, ['#..v+.', '#*#D..', '...+#.', '.....*', '...+#.', '*+...>']),
  mirror: pond('Mirror door', 'jelly', 6, [
    '.*+.+#',
    '..*...',
    '..D@.*',
    '......',
    '.+...@',
    '#+.#..',
  ]),
  tunnel: pond('Tunnel of rain', 'jelly', 8, [
    '...+#.',
    '+.*...',
    '......',
    '.D..*.',
    '#@...#',
    '+..@.*',
  ]),
  twin: pond('Twin comets', 'fox', 8, ['*.#.#.', '...+.+', '..^*.+', '.#@...', '..D...', '.*..@.']),
  comet: pond('Candle run', 'fox', 9, ['.v.#..', '.....*', '@.*.D.', '#..#..', '.*>.@+', '++.##+']),
  velvet: pond('Velvet narrows', 'whale', 11, [
    '..+.*.',
    '..+>..',
    '@<#...',
    '.*.D..',
    '..@...',
    '.#*#..',
  ]),
  lullaby: pond('Last lullaby', 'whale', 13, [
    '+@##..',
    '..#.<.',
    '..D.+.',
    '.*#v+@',
    '.<#*..',
    '..+#*.',
  ]),
};
export const chart = Object.keys(lakes);

// Find a spirit on either shore. Returning its twin light gives it a crown.
export const spirits = {
  moth: {
    name: 'Wick',
    kind: 'lantern moth',
    color: 0xffbc42,
    accent: 0xffeac1,
    story:
      'Wick tried to put out our lamp. Then she folded her wings around it. The wind went right past.',
  },
  bun: {
    name: 'Mallow',
    kind: 'cloud bunny',
    color: 0xff93bd,
    accent: 0xffedd5,
    story:
      'After the rain, a single cloud stayed on the clothesline. It had ears. We brought it in.',
  },
  koi: {
    name: 'Satsuma',
    kind: 'sunset koi',
    color: 0xff703c,
    accent: 0xffefad,
    story:
      'Satsuma sailed over the rail at breakfast. Puddle opened a sleepy eye and blew a bubble for him.',
  },
  jelly: {
    name: 'Dew',
    kind: 'moon jelly',
    color: 0x66e3ee,
    accent: 0xc4faff,
    story:
      'Dew caught a whole shower of falling stars in her skirt. Every time she sneezes, we get another wish.',
  },
  fox: {
    name: 'Soot',
    kind: 'comet fox',
    color: 0xbc94ff,
    accent: 0xffda95,
    story:
      'Two lights raced us down the canal. One was Soot. The other was the very tip of his tail.',
  },
  whale: {
    name: 'Pipkin',
    kind: 'sky whale',
    color: 0x629bff,
    accent: 0xbcf5ff,
    story:
      'Pipkin keeps the sea in a pocket under one fin. On nights when Puddle misses the coast, he lets us listen.',
  },
};
