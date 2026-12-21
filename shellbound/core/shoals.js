import { species, rareEvery, milestones } from '../content/shoals.js';
import { check, spend } from './rules.js';

export function freshBook() {
  return { best: {}, last: null, bait: false, claimed: [] };
}

const prizeAt = (n) => milestones.find(({ count }) => count === n);

const record = (value) =>
  value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;

export function validBook(book) {
  if (
    !record(book) ||
    Object.keys(book).length !== 4 ||
    typeof book.bait !== 'boolean' ||
    !record(book.best) ||
    !Array.isArray(book.claimed)
  )
    return false;

  const ids = Object.keys(book.best);
  for (const id of ids) {
    if (!Object.hasOwn(species, id)) return false;
    const size = book.best[id];
    if (!Number.isInteger(size) || size < species[id].min || size > species[id].max) return false;
  }
  if (new Set(book.claimed).size !== book.claimed.length) return false;
  for (const count of book.claimed) if (!prizeAt(count) || count > ids.length) return false;

  const { last } = book;
  if (!ids.length) return last === null;
  return (
    record(last) &&
    Object.keys(last).length === 2 &&
    ids.includes(last.id) &&
    Number.isInteger(last.size) &&
    last.size >= species[last.id].min &&
    last.size <= book.best[last.id]
  );
}

// Called once per successful reel. Moonfin and Mochi's bonus belong to the reel itself.
export function logCatch({ place, book }, draw) {
  const pair = Object.keys(species).filter((key) => species[key].place === place);
  const common = pair.find((key) => !species[key].rare);
  const rare = book.bait || (book.best[common] && draw() >= 1 - 1 / rareEvery);
  const id = rare ? pair.find((key) => species[key].rare) : common;
  const { name, min, max } = species[id];
  const size = min + Math.floor(draw() * (max - min + 1));
  const best = book.best[id] || 0;
  book.best[id] = Math.max(best, size);
  book.last = { id, size };
  book.bait = false;
  const prefix = !best ? 'New! ' : size > best ? 'Best! ' : '';
  const prize = !best && prizeAt(Object.keys(book.best).length);
  return `${prefix}${name} · ${size} cm${prize ? ' · Prize ready!' : ''}`;
}

export const shoals = {
  claimPearls({ book, bag }, { id }) {
    const prize = prizeAt(id);
    check(prize && Object.keys(book.best).length >= id, 'Find more species first.');
    check(!book.claimed.includes(id), 'Already collected.');
    book.claimed.push(id);
    bag.pearl += prize.pearls;
    return `+${prize.pearls} ${prize.pearls === 1 ? 'Pearl' : 'Pearls'} for ${id} species!`;
  },
  bait(home) {
    check(!home.book.bait, 'Your line is already baited.');
    spend(home, { berry: 1 });
    home.book.bait = true;
    return 'Sunberry set! Your next catch will be rare.';
  },
};
