# Shellbound · handoff

Read this and [README](README.md) first. Keep this as the **one** progress file. From the repo root, check `git fetch origin main`, `git log --oneline origin/main -- shellbound`, `git status -sb` and `git log origin/main..HEAD`. Use milestone tags in commit subjects. Update this page alongside the work, verify the remote tree after each push, and drop obsolete notes.

**Resume: Gemfall Grotto v2.3.0 live at `11fc0fb`.** [Play](https://zhnyr.dev/shellbound/) · [Push history](https://github.com/zhmiyan/zhnyr.dev/commits/main/shellbound/). Start new work from current `origin/main`. Saves use schema v14. Prior Bubble Reef release: `4fc102b`. Prior Moonlit Drift release: `8efb6eb`. Prior Pocket Derby release: `091b8c3`. Prior Snailhaven release: `7c294ae`. Prior Little Wanderers release: `b2b1060`. Prior Fireside release: `1d79225`. Prior Wildflower Walks release: `cea9044`. Never downgrade to a reader that cannot open the live journals. Earlier Tidepost release: `272de57`.

## First journey
- [x] S1 · `da86204` Rules. Tested a first harvest → meal → new biome → picnic bench. One command engine, no server or renderer imports.
- [x] S2 · `1a81e33` Caravan. Two real sockets traded and solved a shared vault. Tested rollback of both journals on a failed write and an independent SQLite backup restore.
- [x] S3 · `7b83690` Play. Full-window diorama, farming, fishing, feeding, friends, decorating and trail goals. Tested all companions and beacon from a fresh solo save. A new recipe fixture needs no engine edits.
- [x] S4 · [Release and shelf](https://github.com/zhmiyan/zhnyr.dev/commits/main/shellbound/deploy/). Public HTTPS: solo reload retained the bench without opening a socket. Two browser profiles exchanged crops; after host reload the visiting player turned another stone. Both balances survived rejoining. Checked fishing and rotation on an emulated phone and tablet, and followed the public shelf link on desktop and emulated phone. 12 automated tests passed; physical devices and load capacity are untested.

## Lanternwake · 1.1
- [x] S5 · `b92a394` Travel kitchen and deck. Verified v1 migration, cooking from starter crops, Glowcap Hollow and Luma. Covered packing, moving, collision refusal and what visitors can see.
- [x] S6 · `46d21fb` Lantern flight. Solo and shared play, silk rewards and dyes. Verified stale inputs, departures, rejoining and the old-client refresh prompt.
- [x] S7 · `200516c` Playable update. Emulated phone solo trip, seven moves, dye, bench relocation and reload. Two profiles shared a flight and retained their dyes and balances. Existing solo, touch and crew flows passed. Checked the animated Hollow on reload after a reduced-motion trip.
- [x] S8 · Release. All 24 tests passed. Verified the private SQLite snapshot and round-tripped every journal with the v2 reader. No players were connected at cutover. Verified S5–S7 on GitHub, all public assets against the build, the homepage link and the HTTPS solo and two-pilot flights. Both pilots kept their silk and dye after reconnecting; the visitor saw the moved bench. Phone checks used emulation.

## Tidepost · 1.2
- [x] S9 · `f7204a0` Seaside post. Tested a fresh solo journey through all six deliveries to the Tide crown. Two real sockets exchanged mail and reopened the inbox.
- [x] S10 · `1631f86` Fish guide and sandbar. Tested the twelve species, bait, records, pearl claims, clue visibility, contributions, departures and replay protection.
- [x] S11 · `272de57` Saltbell Cove, Button, clothing, buildings and Tidepost panels. Emulated phone: grew sweetcorn, visited the cove, earned a hat, solved a dig and caught a rare fish.
- [x] S12 · Release. 51 automated tests passed. Verified every journal in the private pre-release snapshot through the v3 reader. Switched the service when empty. After a local preview reload failed, two independent browsers on public HTTPS completed a shared dig and the recipient kept the postcard after reloading and changing rooms.

## Wildflower Walks · 1.3.0
- [x] S13 · `f2fb655` Path rules, journal v4 and supply-aware goals. Verified an existing v3 journey, one-time prizes, rewind, late join and mid-walk host departure. All six routes have a reachable gold path.
- [x] S14 · `b98cc46` Playable clearings. Verified touch, keyboard, rotation, hints, undo and a gold delivery. Two independent browser profiles kept their flower, supplies and pearl after changing rooms.
- [x] S15 · `cea9044` Tended individual beds, pinned a bench through the trip and both gathers, cancelled a 3D preview, moved it and reloaded. Both mobile orientations and the reduced-graphics path were exercised.
- [x] S16 · All 63 tests passed on a clean archive. The isolated build matched the release. The private snapshot passed integrity and v4 round-trip checks for all eight journals. No players at cutover. Matched every public file, server version, shelf navigation on desktop and emulated phone. On HTTPS: 3D harvest, replant, gold path, travel, solo reload; two separate profiles in low-graphics mode shared a walk and retained both rewards, and a separate caravan traded and recovered after departure. 3D co-op, placement preview, animated Hollow and the full low-graphics suite passed locally. See the linked push history for the documentation commit.

**Later:** Try the controls on real phones. Walks are authored routes rather than free roaming, and a partially traced walk ends with the session. Keep the flower press and other earned progress durable.

## Fireside Friends · 1.4.0
- [x] S17 · `ea9a7a3` Journal v5, individual friendships and an untimed shared oven. Check recipe visibility, round and turn staleness, both rewards, undo, leavers and old home data. Reject stale co-op vault taps.
- [x] S18 · `e7ae10d` 3D fireside camp, stories, keepsakes, pantry and new title artwork. Used visible recipe clues only. Tested both independent cooks, with both journals restored, then Pip through three stories, reload and mastery. Checked nine viewport sizes in low-graphics mode.
- [x] S19 · `fcef590` Withdraw an offer when its last promised item is used, refuse equal swaps in the UI, route full-deck builds to Arrange, and only play puzzle cues for actual moves. Reproduced each regression, ran the low-graphics solo and paired suite, and verified all 75 rule and adapter tests.
- [x] S20 · Clean archive at `1d79225` passed all 75 tests and reproduced the build. The private SQLite backup passed integrity checks and all twelve journals upgraded and round-tripped. Nobody connected at cutover. All twelve live files matched. Verified the service and title version, the shelf link at desktop and phone sizes, a live 3D three-heart journey with solo reload, and separate low-graphics HTTPS players baking and trading with independent restores. Two-player 3D was tested locally. Emulation is not a physical device check. See push history for the final ledger commit.

## Little Wanderers · 1.5.0
- [x] S21 · `39ede80` Journal v6, six free-roam fields, server-checked motion and rescues. Tested all 18 targets, a contested pickup, simultaneous guides, an escort disconnect, one-time rewards, passenger selection, boundaries and migration from a real Fireside journey.
- [x] S22 · `1be6264` On-foot controls, map and Scout book. In the illustrated client tested blur, rotation, cancelling the stick, second-thumb whistle, leaving, rejoining and two guides moving independently while host acknowledgments were withheld. Edge labels yield to the controls in close-up.
- [x] S23 · `a25b2e1` Six outdoor scenes, following baby snails and a passenger basket. Verified the 3D meadow with a solo rescue, the guest deck, movement replay, field projection, and disposal. Completed all 18 rescues in one fresh illustrated browser run, then equipped Aurora ribbon and verified it after reload. Checked the overview’s waypoint hit areas at nine viewport sizes.
- [x] S24 · Clean archive at `b2b1060` reproduced the release with 87 tests passing. All 16 journals in the private pre-release snapshot upgraded and round-tripped. Switched while empty. Verified all 13 public files, the shelf link on desktop and an emulated phone, service version and a 3D solo rescue with Purl riding after reload. Two separate live profiles in illustrated mode split up, returned the family and restored both rewards. A second pair verified trading and departure. Local illustrated regression suite and two-finger cancellation and whistle checks passed. See linked history for the release ledger commit.

**Later:** Try the thumb controls on physical devices and test twin WebGL views off the shared host. The compass aims directly; steer around obstacles. Finished families and passenger selections persist. Active searches are not saved across sessions.

## Snailhaven · 1.6.0
- [x] S25 · `8b19593` Journal v7 adds `haven`. Verified a v6 journey with Purl, all six irrigation layouts, unique gifts, grants, a failed two-journal save and bridge replacement.
- [x] S26 · `0531933` Garden controls and guest view. Played all six Dewpaths by rotating tiles, settled Daisy Lane, restyled a roof, equipped Rosewater and tested two separate illustrated sessions before and after a visit. Checked gift notices clear the navigation.
- [x] S27 · `b314e02` 3D planters, 18 residents, three roof models, close-up and dusk. Verified grid centers, scene cleanup, a 3D family rescue through lighting and reload, the illustrated regression suite and nine emulated touch layouts. Highlighted Wear dye after the first light.
- [x] S28 · Shipped `7c294ae` after a clean export reproduced the build and passed 96 tests. All 20 journals in the private pre-switch backup passed integrity, migration and round-trip checks. Switched with zero players. Matched all 13 HTTPS files and checked the shelf at 1180px and 390px. Live 3D solo: water, rescue the Downs family, build, light, change roof, equip Rosewater, rotate and reload. Two illustrated clients: cross, give Purl driftwood, return, reopen both journals. Separate live trade and departure passed.

**Later:** Try physical phone input and paired 3D rendering off the shared host. Finished irrigation, gifts and cottages persist. Unfinished tile turns are session-only; the daylight and close-up buttons affect the local view only.

## Pocket Derby · 1.7.0
- [x] S29 · `1827fde` Journal v8 adds personal Derby records and a selected flag. Verified v7 Rosewater migration, six beatable pace plans, stamina, drafting, sealed turns, atomic dual rewards and replacement behavior.
- [x] S30 · `55e2efa` In illustrated mode rescued Purl and earned six golds, restored a Cove flag and Victory lap, reviewed splits and challenged a best plan. Two profiles saw the same 34–33 result and both restored their records after a second challenge was interrupted.
- [x] S31 · `ab0ef5e` Rendered a complete 3D solo run in reduced motion, checked a separate normal-motion sprint and tested camera bounds, review, disposal, six pennant styles and both owner and guest decks. Checked touch targets at nine viewport sizes.
- [x] S32 · Published build `091b8c3`. The clean export reproduced the client and passed 106 tests. Verified all 24 saved journals in the private pre-switch backup, switched with zero players, and matched 14 public files. Followed the shelf link at 1180px and 390px. The public 3D solo race finished with 36 m and a gold flag, review and echo worked, and the flag was restored. Two illustrated clients finished a 34–33 duel, dropped a rival mid-rematch and recovered both records. A separate trade and departure test passed.

**Later:** Check paired WebGL views and physical touch devices off the shared VPS. Active races are session-only; best plans, selected pennants and prizes persist. Race echo replays inputs, not a fixed result.

## Moonlit Drift · v1.8.0
- [x] S33 · `d22380d` Journal v9 replays completed stroke records and preserves the v8 Derby pennant. Twelve lakes checked for par and safe returns, six spirits, two dyes. Alternating strokes, stale input, joint payout retry, undo, departure and replacement covered.
- [x] S34 · `255de3e` Drift on the village rail. Illustrated browser checks: all twelve par voyages, both dyes and six crowns, a bridged pair and a survivor landing alone. Tested swipe, cancel, undo and keys. One shared title assertion now covers every browser journey.
- [x] S35 · `df4dcbf` 3D paper boat and night garden. Checked all projected cells, motion, two kitten seats, portal, full solo voyage in reduced motion and a separate moving glide. Wick flew above Puddle after reload.
- [x] S36 · Published and verified `8efb6eb` on main. A clean export reproduced all 15 HTTPS files and passed 120 tests. Private switch snapshot: 28 journals migrated and round-tripped. No players at cutover. Live illustrated browsers exchanged the oar, both earned rewards, then one continued solo after a disconnect. Restored both journals independently. Separate public WebSocket checks covered harvest, crossing, trade, vault, host exit and a one-rower par voyage. Followed the homepage link in mobile and desktop HTTP responses and checked the title and controls.

**Later:** Repeat the shelf click and the full 3D walkthrough on public HTTPS when the shared machine has memory for another renderer. The 3D walkthrough used the matching local build and emulated touch, not a physical device. In-progress boats are session-only.

## Honeybell Café · v1.9.0
- [x] S37 · `d161405` Journal v10 preserves Moonlit Drift. Eighteen different tickets, six regulars, two cooks. Tested free samples, first-try stars, repeat rewards, crop boosts, chef hat, dual commit retry and departure.
- [x] S38 · `ce3989f` 3D pancakes, tarts and sundaes. A solo run earned a chef hat and green canopy, then restored both. Two illustrated profiles shared a ticket and finished a second after host departure. Checked all 18 plate models and both decks. The harvest message now uses the activity’s own status line.
- [x] S39 · Clean export passed 128 tests, 32 private journals migrated and round-tripped, zero players at switch. Verified all 16 public files and GitHub tree `6fec980`. Opened the public shelf at 390 and 1180px. A solo player earned the pancake star and a pair shared Garden party and reloaded separate books. Trade, vault and survivor Drift passed over WSS. The public playthrough exposed an invitation toast covering the order: the S39 client clears stale banners on entry to a focused activity. Tested both profiles again, including host departure. Keep the v1.9.0 room process for this client-only finish.

**Later:** Check two simultaneous WebGL clients and physical phones off the shared host. Solo WebGL and emulated touch were checked locally; the public browser checks used illustrated mode.

## The Skywilds · v2.0.0
- [x] S40 · `46aac0f` Tested v10 → v11, a first flight through every ring and all seven beacons, six bonded dragons, five wing styles, both dyes and the Bellspire ending. The v10 Matcha counter and supplies survive migration.
- [x] S41 · `3fa0e17` Reused the movement journal with separate air physics. Tested withheld replies, partial inputs, bounded movement, shared boards, a missing contributor, replacement and both receipts after a failed save.
- [x] S42 · `38e4f63` Fly the village in 3D, navigate from a live chart, recover six off-trail letters for a sixth wing style, visit the roost and wake Morrow. Checked WebGL solo, normal movement, illustrated full campaign, touch stick cancel, mail reload, joint rewards and departure. Added an aim arrow, elevated the village clear of the cliffs and enlarged the wings after the first phone review.
- [x] S43 · Published `09a67eeac11d`. Clean archive: 142 tests passed and all 17 files matched the public HTTPS build. Both private backups passed integrity, migration and round-trip for 38 journals. Switched while empty. Followed the homepage link at 390px and 1180px. Live WebGL solo: night flight, reset, first hatch, two gifts, village and wings restored. Live illustrated pair: a shared light, a departure mid-second beacon, survivor finish and independent restores. Live WebSocket regression: swap, vault, host exit and Drift.

**Later:** Check two simultaneous WebGL devices and physical touch. Full campaign through the ending ran locally in illustrated mode. The latest lit island is a checkpoint; unfinished puzzles and precise flight positions are session-only.

## Cottage Lights · v2.1.0
- [x] S44 · `88ef96e` Journal v12 retains a v11 pilot’s earned dragon and wings. Tested furniture placement, stale edits, eight stories, owner-only decisions, gift spending, dual save retry and bridge replacement.
- [x] S45 · `c8e7e83` A 3D cottage, six traveling window scenes, four poses, sixteen furnishings and illustrated mode. Solo preview, cancel, save, story, first color, crafting, trip and reload; nine touch layouts including short landscape. In a local pair a WebGL keeper took day and night photos with a waving illustrated visitor. Delivered a toy and checked both homes after the visit. Moved the fire out from behind the bookcase, added a sightline test and cleared the resting portrait. Older bridge, vault, trade and survivor paths passed. 150 tests passed locally including the v11 pilot.
- [x] S46 · Published `7669ec3f1d33` on GitHub and verified the service directory. The clean export passed 150 tests. Both private snapshots passed integrity, migration and round-trip for all 42 journals before switching with zero players. All 18 public HTTPS files matched. Shelf → cottage passed at 390px and 1180px. Live illustrated solo saved a story, made tea furniture and moved to Ripplemere. The public WebGL keeper took day and night pictures with an illustrated visitor. Verified both journals after the gift and disconnect; separate WSS trade, vault, departure, Drift and restore passed. Local illustrated Skywilds restored Thistle and Wild rose wings after two gifts.

**Later:** Test two simultaneous 3D devices on physical touch. In illustrated mode the poses and toys have a live caption, not a rendered photo. Downloaded photos stay on the device, not in the journal.

## Bubble Reef · v2.2.0
- [x] S47 · `188b1ef` Six solvable dive charts, mobile rescues, oxygen vents, relics and two-seat helm. Sonar returns a complete route for each chart. Tested v12 furniture, stale turns, dual write failure, rewards, disconnect and rejoin. 157 tests passed.
- [x] S48 · `9ba16b3` 3D submarine and aquarium, shared cottage photo control, sea album, hull colors and dyes. Local WebGL: first dive, album, photo and reload, plus two Cottage Lights downloads. Illustrated: all 18 friends and six relics, both dyes, nine sizes, shared sonar and receipts, pilot departure and independent restores. Crew trade and vault passed. 159 automated tests.
- [x] S49 · Published `4fc102b37f74`, both game service and client. Clean archive: 159 tests passed. All 19 public files matched. Both private backups passed integrity, migration and round-trip for 46 journals; service switched while empty. Clicked the public shelf into Reef on phone and desktop. Live 3D: Apricot Bay, sonar, reset, chest, aquarium lineup, featured shark, downloaded PNG and reload. Live illustrated pair: shared sonar, relay, both receipts, captain left mid-second dive, survivor finished and both journals restored. WSS regression: trade, vault, host exit, par ferry and Wick. GitHub game tree matched the release.

**Later:** Test simultaneous WebGL devices and physical touch. The full collection tour used local illustrated mode; only completed dive results persist across reloads.

## Gemfall Grotto · v2.3.0
- [x] S50 · `e510af0` Crystal gravity, chained blasts, all twelve chambers solvable at par, two-pick co-op and v14 saves. Verified an actual v13 reef journal, duplicate and stale picks, dual save retry and departure. 167 tests passed.
- [x] S51 · `11d573d` 169 tests, including animated gravity, rewind and disposal. Local WebGL tour: 12 chambers, both dyes, mixed ruby/sapphire/moonstone chain, star-spotted Inkwell, portrait download and reload. Nine illustrated viewport layouts plus two-player locks, same and separate clusters, disconnect, receipts and restore. Repeated the cottage journey.
- [x] S52 · Published `11fc0fb8c3e7` on GitHub and the site. Clean archive passed 169 tests. All 20 public files matched. Both private snapshots passed integrity, migration and round-trip for 50 journals before the empty-room switch. Public shelf → Gems verified at 390px and 1180px. Live WebGL solo: 12 chambers at par via visible hints, both dyes, studio download, mixed chain, Inkwell and reload. Live illustrated pair: guest invited, both picks resolved together, same seam counted once, departure cleared the unfinished pick and survivor finished. Both records restored. Separate trade, vault and ferry verified over WSS.

**Later:** Test simultaneous WebGL devices and physical touch. A chamber lasts in the current session; only the results and equipped items persist.

## Decisions
- Shared simulation, separate solo and online journals. Online clients send intent, never inventory. No account required. Never discard an unreadable save to start fresh.
- Keep identifiers stable. Add examples and checks before abstracting a new system. No new TODO files; operational instructions belong in the README.
