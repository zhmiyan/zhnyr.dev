// IDs are durable save keys. New fruit can reuse every rule below.
export const vale = {
  region: { name: 'Windmill Vale', zone: 'Blue', spawn: { x: 0, z: 6 }, reach: 2.85, radius: 112 },
  stats: {
    hunger: { label: 'Hunger', start: 48, max: 100, drain: 0.045, color: '#ffad69' },
    thirst: { label: 'Thirst', start: 54, max: 100, drain: 0.06, color: '#77dcec' },
  },
  skills: { gathering: { label: 'Gathering', cap: 100, first: 30, increment: 10 } },
  items: {
    sunberry: {
      name: 'Sunberry',
      color: '#ff4557',
      shape: 'berry',
      limit: 30,
      effects: [{ stat: 'hunger', amount: 18 }],
    },
    dewplum: {
      name: 'Dewplum',
      color: '#9285ff',
      shape: 'plum',
      limit: 30,
      effects: [{ stat: 'thirst', amount: 25 }],
    },
    bellpear: {
      name: 'Bellpear',
      color: '#ffba21',
      shape: 'pear',
      limit: 30,
      effects: [
        { stat: 'hunger', amount: 12 },
        { stat: 'thirst', amount: 12 },
      ],
    },
  },
  plants: {
    briar: { item: 'sunberry', skill: 'gathering', xp: 10, regrow: 32 },
    dew: { item: 'dewplum', skill: 'gathering', xp: 10, regrow: 38 },
    bell: { item: 'bellpear', skill: 'gathering', xp: 15, regrow: 46 },
  },
  wild: ['briar', 'dew', 'bell'],
  trail: [
    ['brook', 'briar', -1.42, 4.35],
    ['bend', 'dew', 2.05, -2.1],
    ['gate', 'bell', -1.6, -9.6],
    ['hill', 'bell', 7, 6],
    ['brook-east', 'briar', 6, -4],
    ['hedge', 'dew', -7, 1],
    ['lane', 'dew', 1, -14],
    ['stones', 'briar', -5.5, -12.5],
    ['crest', 'bell', -8, 10],
  ],
  collection: {
    name: 'Pick each fruit',
    goal: ['sunberry', 'dewplum', 'bellpear'],
    prize: 'Meadow wreath',
  },
};
