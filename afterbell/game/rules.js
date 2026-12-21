// A room keeps one rule ID through replays, travel and host changes.
const defaults = {
  score: 1,
  speed: 1,
  spawn: 1,
  carry: 1,
  fragile: false,
  deadline: 0,
};
const rule = (id, name, detail, changes = {}) =>
  Object.freeze({ ...defaults, id, name, detail, ...changes });
export const rules = {
  standard: rule(
    "standard",
    "Standard night",
    "Four links raise your multiplier. Avoid hits to keep it.",
  ),
  tide: rule("tide", "High Tide", "Gold waves travel 35% faster.", {
    speed: 1.35,
    score: 1.15,
  }),
  cargo: rule(
    "cargo",
    "Heavy Mail",
    "Walk 35% slower with a note. Dashes stay fast.",
    { carry: 0.65, score: 1.2 },
  ),
  swarm: rule("swarm", "Rush Hour", "Moths arrive twice as often.", {
    spawn: 0.5,
    score: 1.35,
  }),
  static: rule(
    "static",
    "Static",
    "A hit drops your note. Dash through another ring to recover.",
    { fragile: true, score: 1.4 },
  ),
  lastcall: rule(
    "lastcall",
    "Last Call",
    "Board before time runs out. Gear menus stop the clock.",
    { deadline: 1.3, score: 1.5 },
  ),
};
export const knownRule = (id) =>
  typeof id === "string" && Object.hasOwn(rules, id);
export const ruleFor = (id) => (knownRule(id) ? rules[id] : rules.standard);
export const timeLimit = (level, rule) => Math.ceil(level.par * rule.deadline);
