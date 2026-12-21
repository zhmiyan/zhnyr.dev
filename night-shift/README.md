# Prop Hunt: Night Shift

A first-person browser hunt for one or two people in an after-hours convenience store. [Play](https://zhnyr.dev/night-shift/). Desktop and touch controls; the hunter view requires WebGL 2.

**Play solo → Catch Miso.** Follow the aisle caption and turning cue. Every 12 seconds the shop cat switches counters and meows. Watch for the ears, then tap the package or aim and press Space. Three darts, 60 seconds. **Hunt again** starts a fresh hunt. Your fastest catch stays in this browser when storage is available. Solo runs locally after the game loads, using the same room rules and shot geometry as multiplayer without opening a socket or listing a seat.

**Two players.** Anyone can **Create room** or tap **Join** next to a waiting till under **Open rooms**. No account, code, invite link, or private-room mode.

## Hunter controls

- **Mouse and keyboard:** click the shop once to capture the mouse, without spending a dart. Move to turn, left-click to tag at the crosshair, hold right-click to zoom. WASD walks and Shift sprints. Arrows, Space and Z still look, tag and toggle zoom. Drag-and-click remains available if mouse capture is unsupported, denied or switched off.
- **Phones and tablets:** steer with the left stick; push it to the rim to sprint. Swipe the shop to look while moving. Tap a product directly or use **Tag** to fire at the crosshair. Tap **Zoom** to toggle.
- **Esc / P / Menu:** release the mouse and adjust look sensitivity, sound, fullscreen (if available), or mouse look. **Resume** returns to the shop without grabbing the mouse; click inside to aim again. Leaving focus also releases controls. Solo pauses the clock and Miso. Online only your controls stop; the shift carries on.

## Reading the shop

The 12 products on **gold pads** are playable. Aim to see the stock code and product name. The rest of the groceries are scenery: tapping a fridge, a shelf or the floor does not spend a dart. Three wrong product shots still end the hunt. Use **Zoom** or **Z** to check a far counter, drag or use the arrows to look, and click, tap or press Space to tag. Desktop and touch hunters get a viewport-sized shop. **Fullscreen** is optional on browsers that support it.

`client/store.js` batches the stationary stock, produce, fixtures and signage. `client/surfaces.js` prepares the six local WebP textures (original illustrated stock, packaging, ads and rainy street), tile shading and labels. `core/shop.js` defines the fixture footprints used for the map, movement and shots. Only the game client, shared rules and named assets are available over HTTP.

## A shift

The creator hides first. Pick a shelf item on the private stock ledger and lock in, or wait 12 seconds. The hunter gets 60 seconds and three foam darts. Walk with WASD (touch: directional buttons), drag or use the arrows to look, and click/tap a product or press Space to tag. A disguise hop makes the new item wobble and needs six seconds to recharge. A meow and a caption give away the aisle at 20 and 40 seconds. A hit wins for the hunter; three misses or time running out wins for the prop. Both players choose **Swap roles & play again** for another shift.

Rooms live in memory. A refresh or disconnect ends the round rather than counting it as a loss; the remaining player’s till reappears under **Open rooms**. Full rooms are hidden, empty rooms are removed, and abandoned seats expire. If two visitors tap the last seat at once, only one gets in; the other stays in the lobby with an updated list.

## Change the smallest relevant file

- `core/shop.js`: store dimensions, stands, product placement and packaging vocabulary. The renderer, disguise ledger, movement and selection share this data.
- `core/room.js`: deadlines, turns, darts, area hints, rematches and player-specific views. No networking, browser APIs or scheduled timers; pass a timestamp to advance the game. `core/space.js` owns walking and line-of-sight product picking.
- `server/app.js`: real WebSocket seats, a no-store `GET /rooms` directory of joinable tills (room label, internal ID, occupancy and capacity only), and an allowlist of static assets. `server/main.js` binds only to loopback. The server checks actions and builds the two views independently; the hunter doesn't receive the chosen ID as normal state.
- `client/scene.js` draws the shop; `controls.js` unifies mouse, keyboard and touch; `ledger.js` draws the private hider board; `lobby.js` refreshes the directory while the lobby is visible; `app.js` wires the screens to the socket. No framework, CDN, database, build step, or accounts.

## Run and test

Requires Node 22+ and npm. From this directory:

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open `http://127.0.0.1:17931/` in two tabs. Set `PORT` and `PUBLIC_ORIGIN` for another origin (scheme and hostname, not the path). For browser QA, `npx playwright install chromium --only-shell`, start the server, then run `node scripts/browser-smoke.mjs`. Set `BASE` to your own game route, `QA_OUTPUT` for screenshots or `LONG_QA=1` to wait for a real meow. The script uses two players and a third lobby visitor using the actual UI; `npm test` runs fast fake-clock, geometry, asset and real-socket tests without installing a browser.

`node scripts/solo-smoke.mjs` uses the same `BASE` and `QA_OUTPUT` as the multiplayer smoke test. It checks a catch, a three-miss replay, the saved record after reload and no WebSocket on desktop and touch.

`node scripts/controls-smoke.mjs` checks browser input on the same `BASE`, including actual mouse capture and release, unheld turns and a clock check. Use the optional `QA_OUTPUT` directory for viewport captures.

## Deployment

`deploy/prop-hunt-night-shift.service` runs a read-only release as a restricted dynamic user. Install runtime files (`core`, `client`, `server`, package and lockfile) plus `npm ci --omit=dev --ignore-scripts` dependencies in a release under `/opt/prop-hunt-night-shift/releases/`; point `current` at it. For later revisions, test the staged release first, switch the symlink atomically and restart **only** `prop-hunt-night-shift.service`. A service restart ends in-memory shifts. To roll back, point `current` back at the previous tested release and restart that unit.

Include `deploy/nginx.conf` as `snippets/night-shift.conf` inside the existing zhnyr.dev server, then `nginx -t` before reloading nginx. It proxies just `/night-shift/` and the WebSocket upgrade; the Cloudflare tunnel, DNS, homepage and other services don't need changes. Verify `/night-shift/health` and public room discovery and the multiplayer playthrough over HTTPS, not just the landing page.
