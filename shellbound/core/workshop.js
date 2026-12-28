import { plans } from '../content/world.js';
import { spots, dyes } from '../content/lantern.js';
import { check, lookup, spend } from './rules.js';
export function layout(home) {
  return Object.fromEntries(home.shown.map((id) => [id, home.positions[id]]));
}
export function canToggle(h, id) {
  return (
    h.built.includes(id) && (h.shown.includes(id) || h.shown.length < Object.keys(spots).length)
  );
}
function display(home, id) {
  const used = Object.values(layout(home));
  const slot = [home.positions[id], ...Object.keys(spots)].find((key) => !used.includes(key));
  if (!slot) return false;
  home.shown.push(id);
  home.positions[id] = slot;
  return true;
}
export const workshop = {
  dye(home, { id }) {
    const finish = lookup(dyes, id);
    check(home.dye !== id, 'Already wearing it.');
    if (!home.dyes.includes(id)) {
      check(!finish.unlock, finish.unlock);
      spend(home, finish.cost);
      home.dyes.push(id);
    }
    home.dye = id;
    return `Puddle wears ${finish.name}!`;
  },
  make(home, { id }) {
    const plan = lookup(plans, id);
    check(!home.built.includes(id), 'Already made.');
    spend(home, plan.cost);
    home.built.push(id);
    home.positions[id] = plan.spot ?? 'porch';
    return display(home, id)
      ? `${plan.name} built!`
      : `${plan.name} built and packed. Free a spot to display it.`;
  },
  toggle(home, { id }) {
    check(home.built.includes(id));
    const i = home.shown.indexOf(id);
    if (i < 0) check(display(home, id), 'Pack something first to make room.');
    else home.shown.splice(i, 1);
    return `${plans[id].name} ${i < 0 ? 'on deck' : 'packed away'}.`;
  },
  place(home, { id, slot }) {
    check(home.built.includes(id));
    const name = lookup(spots, slot);
    check(!Object.values(layout(home)).includes(slot), 'That spot is already taken.');
    home.positions[id] = slot;
    if (!home.shown.includes(id)) home.shown.push(id);
    return `${plans[id].name} moved to ${name}.`;
  },
};
