# Afterbell · The Last Tram

**[Play Afterbell](https://zhnyr.dev/afterbell/)** solo or with **2–4 online keepers**. Dash through an outgoing sound ring to catch a note; carry it to the marked bell. The third bell calls the tram. In a crew, every standing keeper must reach the doors.

- **Solo:** choose a station and class, then **Play solo**. Pause stops the whole simulation. Winning times are saved separately per station in this browser; the original Mothline record still counts.
- **With friends:** **Online co-op → Create crew**. Friends select their classes and tap **Join** on the same page; the host selects **Launch shift**. No login or invite code. If a partner goes down, stand beside them to revive them. Gear and fares belong to the whole crew. The host chooses gear, shops and starts the next station. A local pause releases your controls, not the crew clock. If the host leaves, another keeper inherits the host role. Closing a tab releases its seat; mid-shift reconnect is not supported.
- **Controls:** WASD / arrows to walk, Space / Shift to dash, hold J or the left mouse button to swing. Touch has a separate stick, Swing and Dash. Fullscreen and sound are optional; the same rules work in illustrated mode without WebGL.

## What changes a run

**Keeper** is balanced. **Courier** is faster but has three hearts. **Bellguard** has six hearts and a wider swing, but walks more slowly. The first bell offers one of six free upgrades: Spring heels, Choir fork, Ratchet grip, Padded coat, Express soles or Safety whistle. Gear stacks with other items, never with itself.

A defeated moth drops collectible brass fares. Velvet moths also drop a repair pickup. Each bell pays two fares, so there is a shopping choice even without fighting. At the second bell, the fare kiosk shows cost, ownership and purse balance. Buy another tool or leave without buying. Upgrades and fares start fresh at each station.

**Mothline Yard** teaches one clock’s steady rhythm. **Chime Exchange** alternates between clocks across the floor. **Glassroof Terminus** pairs a fast echo with a longer rest. Each has a distinct bell route and landmarks; choose a starting stop or take **Next station** after boarding.

## Extending it

- `game/loadout.js` owns class stats and the upgrade catalogue. To add a class, give it a stable ID, name, trade-off, color and stat overrides; the class picker and crew creation use the same catalogue. For a new item, define its effect and fare price once; the kit, shop and game server use it.
- `game/station.js` owns the ordered station catalogue: relay coordinates, source coordinates, beat pattern, palette and speed. The guide, simulation, station selector and renderer consume it. New scenery goes in `client/platform.js`; a genuinely new mechanic gets a rule and a test, not another condition in the menu.
- `game/shift.js`, `pulse.js`, `moths.js` and `fares.js` run without a DOM. Solo uses the same world step as online crews. The WebSocket process owns the shared state: clients send controls, never authoritative positions, purchases, fares or outcomes. `client/online.js` handles the transport and smooths remote drawings. No external art, script or audio service is needed.
- The [editable roadmap](TODO.md) distinguishes accepted features from later ideas. [Design reference](docs/reference-notes.md) · [operations and verification](docs/night-line-ops.md).

## Run locally

Use Node 24+, `npm ci --ignore-scripts`, `npm test`, then `npm run build`. Serve only `dist/`, never a repository or service checkout. With Playwright Chromium installed, `npm run test:browser` tests solo, mobile controls and the fallback through an ephemeral local web server. Set `FULL_LINE=1` for the full solo route. `npm run test:crew` starts a temporary local depot and plays through a real shared shift in two independent browsers. Set `BASE=https://zhnyr.dev/afterbell/` to exercise the public build instead; the tests create and close their own crew.
