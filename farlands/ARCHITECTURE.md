# Farlands · architecture

Farlands has one playable path through a shared world. Native JavaScript modules run without a build. No game rule imports Three, a DOM node, a socket or SQLite.

- `content/` is authored data. Stable IDs, stat bounds, starting values, mastery curve, replenishment, appearance and effects live here. Persist IDs, not copies of definitions or indices into a menu. Validate cross-references before serving.
- `core/` contains components (position, stats, bag, discoveries and mastery XP), pure progression and interaction rules. The server supplies position, clock and cooldowns. An action yields a new player and a result, or a refusal with no mutation.
- `world/` is a deterministic map. Chunks are loading units, not boundaries for proximity or zone rules. The browser builds and disposes local scenery; the server uses the same coordinate geometry, not mesh data. This first region is bounded and peaceful.
- `server/` owns authoritative movement, occupancy, action range, player identity, serialized writes, clock and interest management. SQLite commits a pick and the plant delay together before publishing the result. Only the owner receives private bag/stats. No client-supplied quantities, XP or absolute positions. A proposed movement duration is charged against a bounded allowance earned from server monotonic time, never a trusted client clock.
- `client/` translates controls to intent, renders snapshots and labels, and projects content into views. The camera is local. The network and visual layers cannot grant inventory. Local smoothing is presentation only.

## Contracts

Use named messages with a `type`. A single server process serializes commands, then broadcasts nearby snapshots. A missing or duplicate session cannot take over a live character. Saves are versioned independently of the release. Never silently replace an incompatible save. Player identity is a same-site, path-scoped browser cookie; there are no accounts in this version. Do not put it in a URL, UI or log.

## Movement protocol 2 · save format 1

1. `client/controls.js` samples keyboard, camera-relative headings and touch axes. Changes, a 25 ms timer and animation frames all feed one monotonic timeline. Integrate the **old** direction up to the input edge before changing it, so even a short tap between frames survives. Release, blur, cancel, pointer unlock or opening a menu clears held inputs. The camera follows the rendered local pose, without the old second position filter.
2. `client/predict.js` runs `core/walk.js` against the exact `world/terrain.js` map used by the server. A `walk` message carries sequential `seq`, `spans` of `[x,z,ms]`, and `stop`. Flush around 40 ms, on stop and before interaction. Each packet covers at most 100 ms / 12 spans. Subdivide to at most 10 ms per collision step. Discard excess sleep time; do not turn a long frame into a teleport.
3. `server/stride.js` accepts the next sequence only. Every connection starts without travel credit. At most 160 ms can be banked for short delivery bursts, bounded by elapsed monotonic server time. `map.step` normalizes overlength direction. The server never keeps walking on silence. The old movement command requires a refresh. Positions, not input history, are saved.
4. State packets include owner-only `ack`, the last consumed batch, even if the server clipped its budget. Rebase on confirmed position and replay only later batches plus the unsent tail. Ignore stale acknowledgements. Decay small visual offsets, but snap large corrections and never draw a correction inside a solid. `client/peers.js` plays remote snapshots about 130 ms behind the estimated server clock, without extrapolation, and drops departed peers. Nameplates share those poses.
5. `client/stream.js` ranks chunks by proximity, keeps a bounded warm cache, and constructs at most one missing group per frame after the loading screen. Geometry is visual only; movement and range work even before the next render. The HUD predicts range and shows pending actions. Only accepted snapshots change XP, stats, collection, bag and plant clocks. One action can be in flight; the movement flush precedes it on the same ordered socket.
6. `client/session.js` samples round trip, pauses on a stalled connection and retries a dropped socket with the same cookie. It never reissues a pickup or consumption. Fresh connection means fresh sequence and peer buffers. A second tab cannot take over. Long outages may require a manual retry. `server/store.js` and the SQLite schema are unchanged.

## Extension gate

Start a test with an ordinary item whose ID the engine has never seen, combining existing effects. Earn, display, use and reload it against an older save. That change must require no new branch in core, UI, network or storage. A genuinely new mechanic gets a focused rule and test, not a generic scripting engine. Avoid placeholder systems for unshipped mechanics.
