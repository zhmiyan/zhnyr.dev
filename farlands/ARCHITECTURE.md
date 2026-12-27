# Farlands · architecture

v0.1.0 is one playable path through a shared world. Native JavaScript modules run without a build. No game rule imports Three, a DOM node, a socket or SQLite.

- `content/` is authored data. Stable IDs, stat bounds, starting values, mastery curve, replenishment, appearance and effects live here. Persist IDs, not copies of definitions or indices into a menu. Validate cross-references before serving.
- `core/` contains components (position, stats, bag, discoveries and mastery XP), pure progression and interaction rules. The server supplies position, clock and cooldowns. An action yields a new player and a result, or a refusal with no mutation.
- `world/` is a deterministic map. Chunks are loading units, not boundaries for proximity or zone rules. The browser builds and disposes local scenery; the server uses the same coordinate geometry, not mesh data. This first region is bounded and peaceful.
- `server/` owns authoritative movement, occupancy, action range, player identity, serialized writes, clock and interest management. SQLite commits a pick and the plant delay together before publishing the result. Only the owner receives private bag/stats. No client-supplied quantities, XP, elapsed times or absolute positions.
- `client/` translates controls to intent, renders snapshots and labels, and projects content into views. The camera is local. The network and visual layers cannot grant inventory. Local smoothing is presentation only.

## Contracts

Use named messages with a `type`. A single server process serializes commands, then broadcasts nearby snapshots. A missing or duplicate session cannot take over a live character. Saves are versioned independently of the release. Never silently replace an incompatible save. Player identity is a same-site, path-scoped browser cookie; there are no accounts in this version. Do not put it in a URL, UI or log.

## Extension gate

Start a test with an ordinary item whose ID the engine has never seen, combining existing effects. Earn, display, use and reload it against an older save. That change must require no new branch in core, UI, network or storage. A genuinely new mechanic gets a focused rule and test, not a generic scripting engine. Avoid placeholder systems for unshipped mechanics.
