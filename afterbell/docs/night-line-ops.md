# Night Line release notes for operators

## Two independent pieces

The solo game is a static entry under `/var/www/zhnyr.dev/afterbell/` pointing to an immutable, content-hashed asset directory. Install the new directory before atomically replacing `index.html`; retain previous directories for open tabs. Home remains `/afterbell/` in the existing “To play” shelf. No DNS or tunnel change.

The loopback-only `afterbell-crew.service` uses `/opt/afterbell-crew/current`, Node, the `game/` and `server/` directories and the pinned production `ws` dependency. Install the supplied unit from a clean revision. The existing game nginx snippet gains exact `/afterbell/socket`, `/afterbell/crews` and `/afterbell/health` routes. For first install, save the existing entry and snippet, start the depot and check its loopback health, validate/reload nginx, verify the public route, then switch the entry. Staging or release checks never reuse a player's waiting crew.

**Rollback:** restore the previous entry first; keep all referenced asset versions. Restore the saved Afterbell snippet, validate nginx and gracefully reload. When updating an already-running depot, drain rooms before a restart; they are intentionally in memory. A first-release rollback can stop the new depot once the routes and clients no longer use it. Solo needs no socket or account.

## Capacity and verification

Four seats per crew. The initial admission limits are 12 rooms and 48 connections across the depot, not a measured concurrency promise. The room clock runs at a fixed step; clients receive bounded snapshots and render locally. Held input expires, idle rooms have a lifetime and a slow connection is dropped rather than letting writes queue without bound. The service has explicit memory and CPU limits.

`npm test` checks role trade-offs, kit changes, collectible drops, kiosk affordability/ownership, station rhythms, crew movement and revival, and four real socket clients including public-room removal on full/launch and host departure. `FULL_LINE=1 npm run test:browser` walks all twelve solo stations; the touch path catches and delivers a note and chooses gear, then rotates and resumes. `npm run test:crew` boards the same tram with two independent browsers, chooses and buys shared gear, starts the next station and leaves in host-handoff order. A four-client test is not a sustained multi-crew load test; touch emulation is not a physical-phone benchmark.

## Clockwork Workshop · v1.7.0

Use protocol 11 for both client and depot. Keep the protocol 10 target, HTML and assets for rollback. Check an empty `/crews` directory and zero established gameplay sockets before activating the new package. Verify `/health` on loopback and HTTPS. Open solo tabs can finish; an old crew client needs to reload.

After `npm run build`, `PAPER=1 WORKSHOP=crew npm run test:crew` uses two independent browsers for Sentry and Double, a host-only Orbit purchase and a shared blueprint. `WORKSHOP=touch` checks the second finger on Double, rotates at the kiosk, buys a pair and reloads the Solo seal. `WORKSHOP=overtime` checks the pair on the next Cruise leg. For 3D unset `PAPER` and use `QA_DPR=0.63 WORKSHOP=solo npm run test:crew`. `BASE` selects an existing public game. `SHOTS` records the blueprint board, gadgets and checkout. Unset `WORKSHOP` before running earlier crew checks.

## One More Stop · v1.6.0

Publish matching protocol 10 depot and assets. Keep the protocol 9 v1.5.0 service target, previous HTML and assets. Immediately before switching, check for both an empty `/crews` list and zero established connections on the depot port. A crew choosing at a route board is still playing. Check loopback health and version before replacing the entry. An older solo game can finish, but an older multiplayer tab must reload.

After building, run `PAPER=1 OT=solo npm run test:crew` for an illustrated pickup and early bank. Use `OT=full` for six Cruise stops and an automatic Daybreak reward, `OT=loss` for a failed Dare and restart, and `OT=touch` for emulated tap targets and rotation. Unset `PAPER` to exercise 3D (use `QA_DPR=0.58` under software rendering). The `OT=crew` check plays a two-seat Dare then banks and reloads both records. `OT=handoff` has the host leave on the decision board. Set `BASE=https://zhnyr.dev/afterbell/` only for public tests. The harness creates its own crew. Unset `OT` before running earlier suites.

## Firefly Festival · v1.5.0

Use matching protocol 9 browser and depot packages. Keep the v1.4.0 entry and protocol 8 service for rollback. Check both `/crews` and established connections on port 17961 immediately before switching. Wait for an idle depot; a launched room is absent from the public list. Verify loopback `/health` reports 1.5.0 and protocol 9 before the entry swap. Old solo tabs can finish. Old crew clients must refresh.

Run `npm run build` first. For these checks the crew harness also supports solo and rejects unexpected solo sockets. Use one browser run at a time:

- `PAPER=1 GLOW=express npm run test:crew` links each pair on the three-stop trip, verifies the receipt controls, equips Honeydew, reloads and checks stamps. `GLOW=solo` plays just Lilypond Landing.
- `PAPER=1 GLOW=crew npm run test:crew` sends two independent keepers to opposite lanterns. Both must finish and restore matching crew scores and stamps without solo credit. Add `BASE=https://zhnyr.dev/afterbell/` to exercise the public build.
- `PAPER=1 GLOW=touch npm run test:crew` checks the new pass entries, casting while moving, rotation and restart. Unset `PAPER` for 3D. On a shared software renderer use `QA_DPR=0.55 GLOW=grove npm run test:crew` for Clover’s stop. Set `SHOTS` to save captures. Unset `GLOW` for earlier checks.

## Pawprint Club · v1.4.0

Use protocol 8 for both pieces. For an upgrade from v1.3.0 (protocol 7), stage the package and production dependencies with the new `server/` and `game/` trees. Immediately before switching, check `/crews` is empty and there are **zero** established sockets on port 17961. Switch the private service first. Verify loopback `/health` reports 1.4.0 and protocol 8 before swapping the entry. Keep the v1.3.0 target and entry for rollback. Open solo tabs can finish; an old co-op client must reload.

The job checks use the crew harness even in solo mode. Start from `npm run build`. Run one Chromium session at a time:

- `CLUB=solo PAPER=1 npm run test:crew` rescues Biscuit through play, visits Apricot Café, completes his job and equips, reloads and removes the Shortbread trail. For 3D unset `PAPER`; `QA_DPR=0.55` reduces software rendering load without shrinking the CSS viewport.
- `CLUB=crew PAPER=1 npm run test:crew` uses two independent contexts and a room it creates. The host walks, the guest swings and the host brings the note. Check equal receipts, crew badges and no borrowed rescue. Set `BASE` for the published build.
- `CLUB=touch PAPER=1 npm run test:crew` checks the Cat Car at four screen sizes, reduced motion, rotation and restart. `PAPER=1 npm run test:browser` covers ordinary simultaneous movement and touch actions. Unset `CLUB` for the older crew checks.

## Midnight Post · v1.3.0

Both browser and depot use protocol 7. Wait for an empty public directory **and** no established connections on the depot port before replacing the active server. Install the matching package, game, server and production dependencies; check version and protocol on loopback before swapping the entry. Keep the prior service target and HTML. The prior client was 1.2.0 and the previous compatible service was 1.1.0 (protocol 6).

Use `POST=1 PAPER=1 npm run test:browser` for a delivery with Mark and Return, the fare award, boarding and a restored postcard. Omit `PAPER` for WebGL, or set `POST=touch PAPER=1` to check the two taps and rotation. `POST=1 PAPER=1 npm run test:crew` checks two seats with one dispatch and one receipt each. With `POST` unset, `TOUR=post ROLE=wren PAPER=1 npm run test:browser` checks the three-stop ticket and Airmail paint. Use the ordinary browser check for simultaneous touch input. `BASE` selects a real published game instead of the local test server.

## Signal Lights · v1.2.0 (client only)

The browser entry and release package say v1.2.0. The unchanged v1.1.0 depot reports its own installed version and protocol 6. No restart, nginx edit or new storage on the service is needed. Keep the previous asset directory for existing tabs. Verify a keeper connected before the entry swap can still act after it. Restore the previous entry alone for rollback.

Run `PAPER=1 POLISH=1 npm run test:browser` for pins, reload, pass navigation, the Regent’s flare and independent dash and skill availability on desktop and touch. The Curtain Call commands below now verify local-only favorites in a real crew, the completed split receipt, immediate paint choice and last ride after reload. Keep the earlier version’s build to check existing records on one origin.

## Curtain Call · v1.1.0

`TOUR=curtain ROLE=bellguard PAPER=1 npm run test:browser` plays all three duels and selects Velvet Rose after boarding. `TOUR=curtain PAPER=1 npm run test:crew` checks a Vesper/Bellguard pair from the public lobby through a two-mask knockout, Tiger and Owl carryover, and host departure. Omit `BASE` to run against a private, temporary depot and the local build. The health check reports the installed package version. Keep `package.json` with the service.

Use matching assets and depot rules (protocol 6). An old solo tab can finish its run; an old crew client must reload before creating/joining. Check loopback established WebSockets as well as the directory before replacing the in-memory service: full and playing crews are absent from the directory. Keep the last service target and entry for rollback. No nginx change is needed to update this installation.

On a shared CPU, `PAPER=1 npm run test:crew` uses two illustrated clients with the real depot and input path; verify WebGL separately with the solo test. With `PAPER=1 FULL_LINE=1 npm run test:browser` the solo route uses the illustrated view too. Check 3D separately. Leave `SHOTS` unset for gameplay checks. `scripts/night-check.mjs` uses a separate software browser with a controlled clock to verify five viewport sizes, an actual Last Call loss and no score saved from that loss. A local profile or browser reset removes pass data.
Set `TOUR=star ROLE=rook PAPER=1 npm run test:browser` for all three Starfall connections, stars and a paint selection across reload. `TOUR=milk PAPER=1 npm run test:crew` checks crew listing, a shared passenger, packed gear at the next stop and host handoff. Unset `TOUR` to exercise the original local-ticket checks. The server receives only the named ticket, never a station index or packed state. Tool selection and shop purchases use the same host-only rules throughout. A restart discards the trip. Browser records contain completed tickets, not resumable room state.
