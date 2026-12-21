# Afterbell · The Last Tram

**[Play Afterbell](https://zhnyr.dev/afterbell/)** solo or with **2–4 online keepers**. Dash through an outgoing sound ring to catch a note; carry it to the marked bell. The last bell calls the tram. In a crew, every standing keeper must reach the doors.

- **Solo:** choose a station and class, then **Play solo**. Pause stops the whole simulation. Winning times are saved separately per station in this browser; the original Mothline record still counts.
- **With friends:** **Online co-op → Create crew**. Friends select their classes and tap **Join** on the same page; the host selects **Launch shift**. No login or invite code. If a partner goes down, stand beside them to revive them. Gear and fares belong to the whole crew. The host chooses gear, shops and starts the next station. A local pause releases your controls, not the crew clock. If the host leaves, another keeper inherits the host role. Closing a tab releases its seat; mid-shift reconnect is not supported.
- **Controls:** WASD / arrows to walk, Space / Shift to dash, hold J or the left mouse button to swing. Press **E** or tap your named skill to use it; seconds show the cooldown. Touch has a separate stick, Swing and Dash. Fullscreen and sound are optional; the same rules work in illustrated mode without WebGL.

## What changes a run

- **Keeper** uses Peal to strike surrounding moths. **Courier** uses Express for a dash refill and short sprint. **Bellguard** uses Shelter to shield nearby keepers.
- **Pip** is a medic. Mend restores a heart to each nearby standing keeper, including Pip. **Nox** uses Hush to interrupt and freeze nearby moths for three seconds. Keep the fork handy: these moves do not replace catching a note.
- **Needlewing** locks onto a lane. Step sideways. **Cinder** marks the spot under your feet. Move out before the flash. Interrupt either with a well-timed swing.
- **Night pass** tracks boarding, speed and clean runs (or the Pier guardian) on this browser. Solo and crew stamps and times are separate. Select a station from the pass or consult its moth guide. The original solo times still count.
- At the first bell, take a free tool. Try the **Clockwork key** for quicker skills or the **Lodestone** to collect drops from further away. Tools stack with each other but not with themselves.

A defeated moth drops collectible brass fares. Velvet moths also drop a repair pickup. Each bell pays two fares, so there is a shopping choice even without fighting. At the second bell, the fare kiosk shows cost, ownership and purse balance. Buy another tool or leave without buying. Upgrades and fares start fresh at each station.

**Mothline Yard** teaches one clock’s steady rhythm. **Chime Exchange** alternates between clocks across the floor. **Glassroof Terminus** pairs a fast echo with a longer rest. **Lantern Pier** has three clocks, four bells and the optional **Lantern Regent**. Defeat it and board for the special stamp, or slip past it. Each stop has its own bell route and landmarks; choose a starting stop or take **Next station** after boarding.

## Extending it

- Start with the [working data-only example](tests/content.test.js). It adds a one-bell stop, a moth, a character and a skill in memory, then boards in **both** solo and crew simulations. Nothing in the test is shipped to players.
- `game/loadout.js`: give a class a stable ID, name, hint, color, skill ID and optional stat overrides or costume. The roster, shop and depot use the same data. `game/skills.js` pairs skill definitions with effects; reuse an effect with a new radius/cooldown or add a handler and test. Keep item effects on individual player copies.
- `game/bestiary.js`: combine an attack pattern with species stats, loot, wings and a counter hint. `game/moths.js` handles the windup, locked target and recovery; the 3D and illustrated views share the same warning geometry. `game/combat.js` resolves hits once.
- `game/station.js`: append a unique stop with a route, one repeating enemy list per bell, clock positions, intervals, speed, par time, colors, and optional scenery/guardian. The kit and shop occur after the first and second bells only when another delivery remains. The final bell always calls the tram. Keep existing IDs to preserve records. For a new visual motif see `client/platform.js` and `client/paper.js`.
- `game/shift.js` advances a single shared world. The depot receives controls and catalogue IDs, never client stats, purchases, cooldowns or results. `game/stamps.js` defines awards; `client/pass.js` keeps browser-local records. Solo runs without a socket.
- Run `npm test && npm run build`. `scripts/validate.mjs` catches missing references and off-platform placements before publishing. Add new public modules to the explicit allowlist in `scripts/build.mjs`; never add server or test files. Update `game/protocol.js` when older clients cannot interpret the new state.
- The [editable roadmap](TODO.md) distinguishes accepted features from later ideas. [Design reference](docs/reference-notes.md) · [operations and verification](docs/night-line-ops.md).

## Run locally

Use Node 24+, `npm ci --ignore-scripts`, `npm test`, then `npm run build`. Serve only `dist/`, never a repository or service checkout. With Playwright Chromium installed, `npm run test:browser` tests solo, mobile controls and the fallback through an ephemeral local web server. Set `FULL_LINE=1` for the full solo route. `npm run test:crew` starts a temporary local depot and plays through a real shared shift in two independent browsers. Set `BASE=https://zhnyr.dev/afterbell/` to exercise the public build instead; the tests create and close their own crew.
