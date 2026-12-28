import { babies } from './scouts.js';
export const racers = { sprig: { id: 'sprig', name: 'Sprig', shell: 0x16bea5 }, ...babies };
export const moves = {
  g: { name: 'Glide', symbol: 'wind', meters: 2, energy: 1 },
  d: { name: 'Dash', symbol: 'bolt', meters: 5, energy: -2 },
  s: { name: 'Sip', symbol: 'tea', meters: 1, energy: 3 },
};
export const ground = {
  '.': { name: 'Open track', symbol: 'flag', clue: 'No terrain bonus', boost: {} },
  p: { name: 'Petals', symbol: 'meadow', clue: 'Glide +2 m', boost: { g: 2 } },
  b: { name: 'Dewdrops', symbol: 'tea', clue: 'Sip +2 m', boost: { s: 2 } },
  w: { name: 'Tailwind', symbol: 'wind', clue: 'Dash +2 m', boost: { d: 2 } },
  m: { name: 'Mud', symbol: 'boot', clue: 'Glide +1 · Dash −3 m', boost: { g: 1, d: -3 } },
};
// Terrain and recorded opponent plans are part of the scoring rules. Preserve them for existing IDs.
// Pacers commit to a legal sequence before the first player moves.
export const tracks = {
  meadow: { name: 'Daisy Dash', route: 'pbw.pbw', pace: 'dggdggg', gold: 29, flag: 0xf55549 },
  lake: { name: 'Raindrop Run', route: 'wbmppbw', pace: 'dggdssg', gold: 30, flag: 0x168dcc },
  grove: { name: 'Honeycomb Hill', route: 'bbwwwpm', pace: 'dggdggs', gold: 30, flag: 0xf98e1d },
  peak: { name: 'Comet Crest', route: 'mpwwbpw', pace: 'dggdggd', gold: 32, flag: 0x7363ce },
  hollow: { name: 'Firefly Bend', route: 'bwmwpbw', pace: 'dgsdgsd', gold: 33, flag: 0xdc5ba4 },
  cove: { name: 'Saltwind Sprint', route: 'wmwbwpw', pace: 'dgggdgd', gold: 35, flag: 0x0ca984 },
};
export const circuits = Object.keys(tracks);
