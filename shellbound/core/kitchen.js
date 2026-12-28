import { bonus } from './camp.js';
import { recipes } from '../content/lantern.js';
import { lookup, spend, check } from './rules.js';
const servings = {
  chowder(h) {
    check(!h.chowder, 'Finish your chowder first.');
    h.chowder = 3;
    return 'Your next three catches carry a pearl.';
  },
  taffy(h) {
    check(!h.pass, 'Use your free rides first.');
    h.pass = 2;
    return 'Two free rides to familiar places!';
  },
  tea(home) {
    check(!home.tea, 'Finish your tea first.');
    home.tea = 3;
    return '+2 supplies for the next three gathers.';
  },
  soup(home) {
    check(!home.warm, 'Save this bowl for later.');
    home.warm = true;
    return '+2 sparks next time you open a vault.';
  },
  bun(home, now) {
    const growing = home.beds.filter((b) => b && b.ready > now);
    check(growing.length, 'Plant something first.');
    for (const bed of growing) bed.ready = now;
    return 'Every bed is ripe!';
  },
};
export const kitchen = {
  eat(home, { id }, now) {
    const use = lookup(servings, id);
    spend(home, { [id]: 1 });
    return use(home, now);
  },
  cook(home, { id }) {
    const recipe = lookup(recipes, id);
    spend(home, recipe.cost);
    const n = 1 + bonus(home, 'hollow');
    home.bag[id] += n;
    return `+${n} ${recipe.name}${n > 1 ? ' · Luma helped!' : ''}`;
  },
};
