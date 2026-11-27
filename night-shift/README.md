# Prop Hunt: Night Shift

A two-player first-person browser game in one after-hours convenience store. [Play](https://zhnyr.dev/night-shift/). Create a private room, copy its invite link, and have your friend tap **Join**. No accounts or public room directory. Desktop and touch controls; the hunter view requires WebGL 2.

## A shift

The creator hides first. Pick a shelf item on the private stock ledger and lock in, or wait 12 seconds. The hunter gets 60 seconds and three foam darts. Walk with WASD (touch: directional buttons), drag or use the arrows to look, and click/tap a product or press Space to tag. A disguise hop makes the new item wobble and needs six seconds to recharge. A meow and a caption give away the aisle at 20 and 40 seconds. A hit wins for the hunter; three misses or time running out wins for the prop. Both players choose **Swap roles & play again** for another shift.

Rooms live in memory. A refresh or disconnect ends the round rather than counting it as a loss; the remaining player keeps the room code. Empty and abandoned rooms are reclaimed. Share the invite privately: anyone with the code can take an open seat.

## Change the smallest relevant file

- `core/shop.js`: store dimensions, stands, product placement and packaging vocabulary. The renderer, disguise ledger, movement and selection share this data.
- `core/room.js`: deadlines, turns, darts, area hints, rematches and player-specific views. No networking, browser APIs or scheduled timers; pass a timestamp to advance the game. `core/space.js` owns walking and line-of-sight product picking.
- `server/app.js`: real WebSocket seats and an allowlist of static assets. `server/main.js` binds only to loopback. The server checks actions and builds the two views independently; the hunter doesn't receive the chosen ID as normal state.
- `client/scene.js` draws the shop; `controls.js` unifies mouse, keyboard and touch; `ledger.js` draws the private hider board; `app.js` wires the screens to the socket. No framework, CDN, database, build step, or accounts.

## Run and test

Requires Node 22+ and npm. From this directory:

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open `http://127.0.0.1:17931/` in two tabs. Set `PORT` and `PUBLIC_ORIGIN` for another origin (scheme and hostname, not the path). For browser QA, `npx playwright install chromium --only-shell`, start the server, then run `node scripts/browser-smoke.mjs`. Set `BASE` to your own game route, `QA_OUTPUT` for screenshots or `LONG_QA=1` to wait for a real meow. The script uses two isolated browser contexts and the actual UI; `npm test` runs fast fake-clock, geometry, asset and real-socket tests without installing a browser.

## Deployment

`deploy/prop-hunt-night-shift.service` runs a read-only release as a restricted dynamic user. Install runtime files (`core`, `client`, `server`, package and lockfile) plus `npm ci --omit=dev --ignore-scripts` dependencies in a release under `/opt/prop-hunt-night-shift/releases/`; point `current` at it. For later revisions, test the staged release first, switch the symlink atomically and restart **only** `prop-hunt-night-shift.service`. A service restart ends in-memory shifts. To roll back, point `current` back at the previous tested release and restart that unit.

Include `deploy/nginx.conf` as `snippets/night-shift.conf` inside the existing zhnyr.dev server, then `nginx -t` before reloading nginx. It proxies just `/night-shift/` and the WebSocket upgrade; the Cloudflare tunnel, DNS, homepage and other services don't need changes. Verify `/night-shift/health` and the two-browser playthrough over HTTPS, not just the landing page.
