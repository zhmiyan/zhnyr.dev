import { items } from '../content/world.js';
export class RuleError extends Error {}
export function check(ok, message = 'Try another action.') {
  if (!ok) throw new RuleError(message);
}
export function lookup(table, key) {
  check(typeof key === 'string' && Object.hasOwn(table, key));
  return table[key];
}
export function spend(home, cost) {
  for (const [key, n] of Object.entries(cost)) {
    check(home.bag[key] >= n, `Need ${n} × ${items[key]}.`);
    home.bag[key] -= n;
  }
}
