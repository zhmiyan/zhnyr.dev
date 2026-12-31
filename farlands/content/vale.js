// IDs are durable save keys. New fruit can reuse every rule below.
import { outcrops, quarry, stones, jewelOrders } from './quarry.js';
import { field, garden, harvest, gardenRecipes, produceOrders } from './garden.js';
import { hearth, dishes } from './hearth.js';
import { threads } from './threads.js';
import { gestures } from './gestures.js';
import { market } from './market.js';
import { workshop } from './workshop.js';
import { fishing, catches, piers } from './stillwater.js';
export const vale = {
  workshop,
  market: { ...market, orders: { ...market.orders, ...produceOrders, ...jewelOrders } },
  gestures,
  threads,
  ...hearth,
  fishing,
  garden,
  quarry,
  recipes: { ...hearth.recipes, ...gardenRecipes },
  stations: [...hearth.stations, ...piers, field, ...outcrops],
  activities: {
    ...hearth.activities,
    quarry: { label: 'Starfall' },
    farm: { label: 'Garden' },
    fish: { label: 'Fishing', doing: 'Fishing' },
  },
  region: { name: 'Windmill Vale', zone: 'Blue', spawn: { x: 0, z: 6 }, reach: 2.85, radius: 112 },
  stats: {
    hp: {
      label: 'HP',
      start: 82,
      max: 100,
      drain: 0,
      color: '#fd8272',
      regen: 0.08,
      needs: 'hunger',
    },
    mp: {
      label: 'MP',
      start: 60,
      max: 100,
      drain: 0,
      color: '#839eff',
      regen: 0.12,
      needs: 'thirst',
    },
    hunger: { label: 'Hunger', start: 48, max: 100, drain: 0.045, color: '#ffad69' },
    sleep: { label: 'Sleep', start: 50, max: 100, drain: 0.025, color: '#cbabea' },
    thirst: { label: 'Thirst', start: 54, max: 100, drain: 0.06, color: '#77dcec' },
  },
  skills: {
    mining: { label: 'Mining', cap: 100, first: 30, increment: 10 },
    refining: { label: 'Refining', cap: 100, first: 30, increment: 10 },
    farming: { label: 'Farming', cap: 100, first: 30, increment: 10 },
    fishing: { label: 'Fishing', cap: 100, first: 30, increment: 10 },
    construction: { label: 'Construction', cap: 100, first: 30, increment: 10 },
    commerce: { label: 'Commerce', cap: 100, first: 30, increment: 10 },
    cooking: { label: 'Cooking', cap: 100, first: 30, increment: 10 },
    gathering: { label: 'Gathering', cap: 100, first: 30, increment: 10 },
  },
  items: {
    ...dishes,
    ...catches,
    ...harvest,
    ...stones,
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
