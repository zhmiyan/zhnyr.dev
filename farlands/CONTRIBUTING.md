# Changing Farlands

## Version every shipped revision

Read the latest entry in `ROADMAP.md`. Every release, including a browser-only fix, gets a new `major.minor.patch` version. Minor fix: increment the last field (`0.2.0` → `0.2.1`). Semi-minor revision: increment the middle field and reset the last (`0.2.1` → `0.3.0`). A major release resets both lower fields; keep the first at 0 until Mirai explicitly approves one.

Run `npm version <version> --no-git-tag-version --ignore-scripts`, update the loading screen, field guide, README and newest ledger entry without renumbering older releases, and run `npm test`. Verify the public label and include the new number in the release message. A compatible room server need not restart for a client patch.

Browser journeys should call `checkRelease(page, tap)` from `scripts/trip.mjs` to check the loading label and the visible guide footer against `package.json`. Keep the protocol check separate: client-only patches need not change the room protocol.

## Implementation

Use Node 24 and plain ES modules. Keep authored definitions serializable and validate at startup. Pick stable, descriptive lowercase IDs; never reuse a released ID. Increment the save schema and add a fixture before a breaking change. Server rules have final say. Never grant rewards from an animation or trust a duration from the client.

For each behavior: reproduce in a small failing test, implement only that behavior, run it and refactor. No item-name switches or per-item SQL columns. Add a second contrasting example before claiming a system is reusable. Keep interactions atomic and UI state derived. Exercise two sessions, reconnect, keyboard, mouse and touch when relevant. Verify raw client edits with refresh. Keep a playable checkpoint and update ROADMAP.md; do not publish saves, dev tools or server source via HTTP.
