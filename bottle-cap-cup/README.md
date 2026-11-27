# Bottle Cap Cup

[Play on zhnyr.dev](https://zhnyr.dev/bottle-cap-cup/). A turn-based café tabletop game for one or two–four players. Both modes run through the same in-memory Node service; solo needs **no partner**, not an offline installation. No account, code, or private-room mode.

## First flick

Press **Play solo**, or **Create party table** and have the others open the same page and tap **Join**. A host starts with 2–4 seats. Pull backwards anywhere on the wooden board and release. Direction and strength follow the drag, not the point where you started. A tap just aims; the direction/power controls and **Flick cap** work without dragging. With the board focused, left/right turn, up/down change strength, and Space or Enter flicks. A cancelled touch never spends a shot.

Cap centres score **1 / 3 / 5** in the three coaster rings. Solo gives up to three flicks to land on any ring; best points, then fewest flicks per course, stay only on that browser. In a party each cap gets three alternating turns and can bump others. **Hold position** spends a turn without moving. Highest final ring score wins; closer to the centre breaks ties (equal distances to the millimetre share the cup). A 45-second party timeout holds; solo is untimed. Rematches rotate the first player and cycle House Blend, Sugar Rush and Last Pour. Leaving mid-party reopens the table for those still connected; empty tables disappear. No match survives a full server restart.

## Structure

- `core/table.js`: dimensions, starter positions, tabletop layouts, cap flavours, rings and replay interpolation, shared with clients.
- `core/physics.js`: Rapier 2D fixed-step shot, including rails, actual clutter colliders, cap-to-cap contact and rolling drag. Every world is freed. `core/match.js`: authoritative turn keys, shot limits, timing, scoring and ties; no HTTP or DOM.
- `server/app.js`: an explicit asset allowlist, no-store lobby directory and same-origin WebSocket seats. `/tables` exposes only public waiting tables; solo and running matches are never listed. Publications happen on state changes, not every simulation tick. The server sends one compact trajectory per shot; clients interpolate between those samples locally, rather than waiting for a new position every frame.
- `client/art.js`, `metal.js`, `board.js`: café art, optional lazy Three.js cap renderer, replay and pointer/keyboard input. Local Three.js assets, capped pixel density, a fully playable Canvas 2D fallback, and no continuous render loop at rest. `client/main.js`: lobby, score slip, rematches and optional synthesized sounds.

## Run

Node 22+; `npm ci --ignore-scripts`, `npm test`, then `npm start`. Use two tabs at `http://127.0.0.1:17941/`. Set `PORT` or exact `PUBLIC_ORIGIN` for other deployments. `npx playwright install chromium --only-shell` and `npm run test:browser` run the optional three-viewport UI smoke test against your own running instance. `BASE` selects its URL, `QA_OUTPUT` the optional screenshot directory. Phone and tablet coverage is browser emulation, not physical iOS/Safari validation.

## Deploy and roll back

Stage the runtime files (`client`, `core`, `server`, `package*.json`) and `npm ci --omit=dev --ignore-scripts` dependencies in an immutable release under `/opt/bottle-cap-cup/releases/`, point `current` to it, then start the provided restricted systemd unit. It binds to `127.0.0.1:17941`. Install `deploy/nginx.conf` as `snippets/bottle-cap-cup.conf` inside the existing zhnyr.dev vhost; back up its config and use `nginx -t` before a graceful reload. Leave the tunnel, DNS, and Night Shift configuration unchanged. Once the game is verified live, publish its link under **To play** on the homepage, following the repository’s game-release checklist. Verify public HTTPS `/health`, `/tables`, and a full two-player match, not just the lobby HTML. Later releases: switch the symlink atomically and restart only `bottle-cap-cup.service` between matches. Roll back to the preceding release symlink and restart that same unit.
