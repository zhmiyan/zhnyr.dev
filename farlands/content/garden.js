// Stable crop keys are bag, market, recipe and save IDs. No seed inventory.
export const field = {
  id: 'honeyfield',
  name: 'Honeyfield',
  kind: 'garden',
  x: 5.6,
  z: 20,
  w: 7.2,
  d: 3.6,
  reach: 4.5,
  actions: ['farm'],
};
export const garden = {
  station: field.id,
  album: ['radish', 'carrot', 'tomato', 'pumpkin'],
  seeds: {
    radish: { form: 'root', art: 0, ms: 36000, yield: 2, rounds: 1, xp: 15, level: 1 },
    carrot: { form: 'taper', art: 1, ms: 72000, yield: 3, rounds: 1, xp: 18, level: 1 },
    tomato: { form: 'vine', art: 2, ms: 115000, yield: 2, rounds: 2, xp: 20, level: 2 },
    pumpkin: { form: 'gourd', art: 3, ms: 240000, yield: 3, rounds: 1, xp: 34, level: 3 },
  },
};
const food = (name, color, hunger, stat, amount, shape = 'berry') => ({
  name,
  color,
  shape,
  limit: 30,
  effects: [
    { stat: 'hunger', amount: hunger },
    { stat, amount },
  ],
});
export const harvest = {
  radish: food('Ruby radish', '#dd3749', 10, 'thirst', 6),
  carrot: food('Honey carrot', '#f18827', 14, 'hp', 5),
  tomato: food('Sunset tomato', '#ef5231', 16, 'thirst', 14),
  pumpkin: food('Moon pumpkin', '#55aba2', 27, 'mp', 16),
  pickle: food('Quick pickles', '#d86263', 28, 'thirst', 16, 'bowl'),
  roots: food('Glazed roots', '#ed9e3e', 44, 'hp', 22, 'skewer'),
  skillet: food('Sprat skillet', '#bf4732', 55, 'hp', 32, 'bowl'),
  bisque: food('Moon bisque', '#f6b746', 78, 'mp', 50, 'bowl'),
};
const recipe = (output, needs, xp, level = 1) => ({
  output,
  needs,
  skill: 'cooking',
  level,
  ms: 2000 + xp * 55,
  xp,
  stations: level === 1 ? ['fire', 'stove'] : ['stove'],
});
export const gardenRecipes = {
  pickle: recipe('pickle', { radish: 2 }, 12),
  roots: recipe('roots', { carrot: 1, sunberry: 1 }, 16),
  skillet: recipe('skillet', { tomato: 1, sprat: 1 }, 23),
  bisque: recipe('bisque', { pumpkin: 1, carrot: 1 }, 32, 2),
};
export const produceOrders = {
  radish: { target: 8, price: 3, xp: 5, note: 'A little peppery crunch for the inn.' },
  carrot: { target: 6, price: 4, xp: 6, note: 'Leave the tops on for the rabbits.' },
  tomato: { target: 6, price: 7, xp: 10, note: 'Choose ripe fruit from the vines.' },
  pumpkin: { target: 4, price: 12, xp: 15, note: 'For the blue moon harvest table.' },
  pickle: { target: 5, price: 10, xp: 15, note: 'A jar of pickles for the road.' },
  roots: { target: 4, price: 15, xp: 18, note: 'Coat those carrots in sunberry glaze.' },
  skillet: { target: 5, price: 21, xp: 23, note: 'One sprat and a tomato from Honeyfield.' },
  bisque: { target: 3, price: 28, xp: 30, note: 'Simmer a pumpkin and carrot on a stove.' },
};
