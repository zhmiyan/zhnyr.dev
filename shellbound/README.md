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

## Caravan lifecycle

`POST session` sets a path-scoped, HttpOnly same-browser key. `GET rooms` lists only single-seat caravans by public trail ID. `socket` accepts `start` with an optional ID, then small commands. The server derives seat, time and rolls. One active socket per journal. `core/play.js` projects a player's own inventory, the other deck and only exposed stones. Trade IDs and both balances are checked on acceptance. The store commits changed homes together **before** publish. A departing player takes their save; pending trade and bridge disappear. The last player can finish the vault alone or let someone else join. The last departure drops the room, not the journals.

This is a bounded, single-writer room service (48 rooms × 2 seats configured; not a load benchmark). To scale beyond one process, first partition ownership of both rooms and active journals; never put independent writers behind round robin. Sessions are browser-local, not accounts. SQLite uses WAL. With the service identity, `node scripts/backup.mjs source.sqlite unused.sqlite` takes an online snapshot. Restore to a **separate** location and verify it before cutting over; never copy a live DB without its WAL or overwrite a running database.
