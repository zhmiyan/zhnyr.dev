# Farlands · v0.2.1

[Play Windmill Vale](https://zhnyr.dev/farlands/) — an original browser sandbox for shared walks and foraging. A small bounded meadow, not the entire planned world. Walk the path toward the moving sails. Pick a sunberry, dewplum and bellpear in any order for a flower wreath. The hat remembers discoveries even if you eat the fruit. A bush is shared and grows back; a bag and its Gathering XP are personal.

## v0.2.1 · Mouse-look hotfix

A slight movement during a click no longer prevents capture. Click in the world or use L; Esc releases the mouse. This client fix is compatible with the v0.2.0 room server.

## v0.2.0 · Footfall

Walking, collision, turning and stops happen on your device. The server checks the same path and confirms accepted input. Nearby travelers are shown on a short playback buffer. Picking and eating give immediate feedback, but only the server grants or spends items. Refresh an old tab after the upgrade; the v1 save format and guest identity are unchanged. This is a movement and networking release, not a new region.

## Run from source

Node 24+, npm, WebGL 2. In `farlands/` run `npm ci` and `npm start`. Open **http://127.0.0.1:17991/farlands/** (the exact origin is checked). No TypeScript, bundler, build step, external CDN or runtime font provider. Edit a browser module and refresh. Restart Node for shared/server edits or new files. Visit with two browser profiles to play together; two tabs sharing a cookie cannot drive one character simultaneously.

- WASD to walk. Left-click the 3D world or press L to lock the mouse and turn without holding a button. Esc, L, B or focus loss releases it. No automatic recapture. Drag if the browser refuses; arrow keys also turn. Scroll into first person, or press C. Touch: left stick, drag right, eye button. Optional fullscreen.
- E or the gold prompt picks a nearby ripe fruit. The arrow points toward another. B / Satchel to see effects and eat. Use `?` for controls. Menus release the pointer and stop walking, not the live world.
- Guest identity uses a path-scoped HttpOnly cookie. Keep it to resume; clearing site data, a different browser or a private window means a new traveler. No account linking yet. A brief outage pauses input and retries the same profile. When disconnected for longer, use Try again. The field guide (`?`) displays a round-trip sample, including browser scheduling delay. Progress saves on each accepted action; position and hunger/thirst checkpoint periodically and on disconnect. These meters only decrease while online and have no death penalty.

## Verification

- `npm test` — headless logic, seeded world, scoped HTTP, SQLite and real WebSocket contention.
- `npx playwright install chromium --only-shell` once. `npm run test:browser` launches an ephemeral loopback server by default. Use `QA_OUTPUT=/absolute/output` for captures; `QA_DPR=0.65` to reduce software GPU cost. `BASE` overrides the server and performs real gameplay, so use a quiet world and fresh profiles. `SHOT_ONLY=1` stops at the first frame.
- `npm run test:look` — native browser capture while clicking with slight movement, unheld heading changes, first person, satchel, L, Esc, focus loss, denied-permission drag and touch. `BASE` exercises desktop controls on the unmodified public game with a fresh profile.
- `npm run test:response` — locally instruments the rendered camera, withholds actual replies, checks keyboard and simultaneous touch look/movement, stops, blur and disconnect. Uses only an in-memory server.
- `npm run test:lag` — ordered, varying delays in both directions on a real WebSocket. Triggers a pickup as predicted reach opens, cuts the connection after commit but before receipt, and checks reconnect without duplicating loot. This is not a WAN benchmark.
- `npm run test:extend` — loads an old save against a private content-only revision with a River fig; picks, eats and reloads in a touch browser. Does not modify source or the live database.

## Add an ordinary consumable

Change `content/vale.js`, not the inventory code. For example, in an isolated copy:

```js
vale.items.riverfig = {
  name: 'River fig', shape: 'plum', color: '#fc8b32', limit: 5,
  effects: [{stat: 'hunger', amount: 12}, {stat: 'thirst', amount: 18}]
};
vale.plants.figwood = {item: 'riverfig', skill: 'gathering', xp: 10, regrow: 30};
vale.trail.push(['fig-lane', 'figwood', 3, 8]);
```

New IDs must be unique. Choose an accessible unoccupied location in the region. Keep the existing `wild` order and seeded slot IDs stable. Add `riverfig` to `collection.goal` only if a new collection is intended: changing existing completion rules can unequip a wreath. A new interaction type or 3D form belongs in its own behavior or renderer. See [architecture](ARCHITECTURE.md), [design notebook](GAME_DESIGN.md), [contribution rules](CONTRIBUTING.md) and [roadmap](ROADMAP.md).

## Operations

The service binds loopback only. Use `PUBLIC_ORIGIN` without a trailing slash, `PORT`, `SAVE_DB` (default `state/vale.sqlite`), and `REVISION` (default `dev`). Use one process for the shared simulation. 32 live profiles is a configured cap, not measured capacity. Back up the live database with SQLite online backup, not a bare copy of a WAL database. No cross-server replication or persistent account recovery yet.

Browser-only releases: nginx serves `/farlands/` from `/opt/farlands/entry/index.html`. Publish the allowlisted assets first, replace both `./ui/dev/` prefixes in a copy of the tracked index with `./ui/<commit>/`, and atomically rename it into place. Retain the previous entry and assets for rollback. Verify the **public module URL** and live inputs. The health endpoint identifies the room server, which can be an earlier compatible revision; leave it running. For combined releases, publish the matching entry as well as updating the server.

Production: extract a reviewed Git tree into a fresh release, install with `npm ci --omit=dev --ignore-scripts`, write `REVISION=<commit>` to the release's `revision.env`. From there run `node scripts/stage.mjs <new-path>` with a **nonexistent** path and publish that directory under `/opt/farlands/web/<commit>`; the script only copies allowlisted native modules, fonts and licenses. Keep server source and state outside the webroot. Switch `/opt/farlands/current` atomically, keeping its previous target and assets; restart only `farlands.service` in a quiet window. See `deploy/` for the unit and narrow nginx include. Check `/farlands/health`, the entry module revision, the WebSocket and browser play before announcing. Roll back the symlink and restart if needed, checking save compatibility first.

Three.js (MIT) and Fraunces & Nunito Sans (OFL) are served from pinned npm packages with their license files under each revision's `vendor/`. All environment and character geometry is original. No third-party game assets.
