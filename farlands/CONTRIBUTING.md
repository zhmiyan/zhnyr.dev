# Changing Farlands

## Version every shipped revision

Read the latest entry in `ROADMAP.md`. Every release, including a browser-only fix, gets a new `major.minor.patch` version. Minor fix: increment the last field (`0.2.0` → `0.2.1`). Semi-minor revision: increment the middle field and reset the last (`0.2.1` → `0.3.0`). A major release resets both lower fields; keep the first at 0 until Mirai explicitly approves one.

Run `npm version <version> --no-git-tag-version --ignore-scripts`, update the loading screen, field guide, README and newest ledger entry without renumbering older releases, and run `npm test`. Verify the public label and include the new number in the release message. A compatible room server need not restart for a client patch.

Browser journeys should call `checkRelease(page, tap)` from `scripts/trip.mjs` to check the loading label and the visible guide footer against `package.json`. Keep the protocol check separate: client-only patches need not change the room protocol.

## Adding a seam

Add two stable mineral items, a matching vein station, and one `quarry.seams` entry. Reuse an illustration slot or extend the art contract explicitly. Do not expand the original three-gem setting when adding optional minerals. See `scripts/agate.mjs` for a data-only example. Check terrain, marker spacing, camera clearance and an unobstructed route. Run `test:quarry-crew` before changing credit rules. Verify that a failed second journal write leaves both miners unpaid and the board retryable. In browser tests wait for the wardrobe canvas’s `data-painted` to match the draft, not just a pressed swatch. Check the rotated back piece at its real pixel edges and selected-label contrast under hover.

## Growing the catalog

A crop needs a stable edible item in `harvest` and an entry in `garden.seeds` (`content/garden.js`). Use an existing 3D form (`root`, `taper`, `vine`, `gourd`) and illustration slot. Optional recipes and orders use that same key. Do not expand the original four-crop reward album automatically; it is an earned wardrobe entitlement. See `scripts/turnip.mjs` for an isolated, content-only addition on a saved profile. Run `test:garden-crew` on a disposable room before changing deadlines, visit permissions or payouts.

Test touch actions through the real browser. A station opens on pointer-down, so an unhandled compatibility click can press a second button inside the new dialog. Run `TOUCH=1 npm run test:market` and `TOUCH=1 npm run test:hearth`. Check Close, quantity and Cook before a locator can scroll, including a narrow phone and short landscape.

## Implementation

Use Node 24 and plain ES modules. Keep authored definitions serializable and validate at startup. Pick stable, descriptive lowercase IDs; never reuse a released ID. Increment the save schema and add a fixture before a breaking change. Server rules have final say. Never grant rewards from an animation or trust a duration from the client.

For each behavior: reproduce in a small failing test, implement only that behavior, run it and refactor. No item-name switches or per-item SQL columns. Add a second contrasting example before claiming a system is reusable. Keep interactions atomic and UI state derived. Exercise two sessions, reconnect, keyboard, mouse and touch when relevant. Verify raw client edits with refresh. Keep a playable checkpoint and update ROADMAP.md; do not publish saves, dev tools or server source via HTTP.
