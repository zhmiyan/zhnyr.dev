# Shellbound

A small traveling village on a giant snail. [Milestones and resume point](ROADMAP.md) · route `/shellbound/`.

## Module boundaries

- `content/` — authored items, creatures, routes, goals, blueprints. Stable IDs, no UI or runtime state.
- `core/` — JSON state transitions, time and randomness supplied by the caller. Solo and the online host use the very same rules. No DOM, sockets, database or wall clock.
- `server/` — public room directory, identity and persistence. Keep transient membership out of saves. Never send private browser identifiers to other players.
- `client/` — input, views, sound and rendering. Only the session adapter knows where commands run. Art reads state, never grants loot.
- `tests/` — Node tests for rules and adapters. `scripts/` holds the build and browser checks. Ship the build only, not these directories.

Use Node 24. Work from this folder. Make the smallest change at the appropriate boundary, test through a real action, then update the handoff in the same commit.

## Working with rules

`npm ci` then `npm test`. `play(state, seat, command, nowMs, draw)` either returns a fresh state or throws. A room holds `homes` in seat order. A home is the only durable unit. `fresh` and `restore` in `core/save.js` own the schema; for a change in shape, add an explicit migration and a test restoring the previous version. Never change the meaning of an ID in a released save.

`content/world.js` owns ingredients, routes and costs. Register new commands in the narrowest action table. Grant rewards in rules, never on a button click or after a network send. Seeds are free so spending the last meal cannot strand a traveler. Crops use elapsed time even while away; changing places ripens all beds. No hunger timer while offline.
