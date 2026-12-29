# Afterbell · The Night Line

1. [x] **Open the Night Line.** Expand the original single-station keeper game into a replayable route for solo players and small online crews. Keep the timing of catching a note at the heart of every station.
   - [x] **1.1 Classes.** Select a balanced Keeper, fast Courier or sturdy Bellguard before starting. Compare movement, hearts and reach in rules tests; make the choice visible on the platform.
   - [x] **1.2 Upgrades.** Replace one-off checks with a catalogue of equipment with distinct effects. Allow multiple compatible items, reject duplicates and keep descriptions tied to their rules.
   - [x] **1.3 Drops.** Moths leave collectible fares; tougher moths can leave repair drops. Show drops on both renderers, award once on contact, and guarantee income for non-combat players who ring bells.
   - [x] **1.4 Shop.** Open a fare kiosk at the second bell. Show prices, balance and availability; allow a purchase or leave without buying. Recheck affordability and ownership in the rules, not just on the button.
   - [x] **1.5 Stations.** Keep the original stop, author two more with different bell layouts and ring rhythms. Provide a line map, distinct landmarks, onward travel, and separate station records. Demonstrate that layouts and difficulty live in data.
   - [x] **1.6 Shared simulation.** Two to four keepers move independently; each can catch and deliver a note. Share bells, purse, gear and arrival, revive a downed partner, and leave solo playable without a server.
   - [x] **1.7 Online crews.** Public waiting crews, no codes/accounts. Host launches, selects shared gear and leads travel; hand over when the host leaves. Bound clients, rooms, input rate, idle lifetime and frame sizes.
   - [x] **1.8 Play through.** Cover keyboard, touch, non-WebGL, purchases, two independent browser clients and host departure; ship from a verified revision without interrupting existing solo shifts. Document how to add content and what capacity was actually tested.

## v1.7.0 · Clockwork Workshop

- [x] **Two keepers.** Mica's wind-up sentry hits nearby moths; Echo's double attracts ordinary moths without distracting guardians. One device per owner. Obey masks, loot limits, timeouts, knockouts and crew departure.
- [x] **Six gear pairs.** Earn both pieces normally in either order, activate the bonus across the crew, and reconstruct it when gear travels. No extra fare cost.
- [x] **Workshop.** Pin both pieces from Plan kit, identify completing purchases and track boarded pairs in separate solo and crew collections. Draw both devices in 3D and illustrated mode.
- [x] **Ship.** Verify both keepers in play, mobile, co-op, old saves, clean package, idle protocol 11 switch and live release.

**Local evidence:** A real v1.6.0 save kept 2,534 points, its time, four stamps, Biscuit and two pins with zero unearned blueprints. Mica boarded in 3D (2,488 pts at reduced render density). Echo deployed while steering in touch emulation and bought Gyro in landscape. Two illustrated clients shared Orbit and scored 2,409 each. An illustrated Overtime run carried the bonus to its next stop. Five planner sizes checked, including 320px portrait and 844×390 landscape. No physical device or sustained load test.

**Live evidence:** [Clockwork Workshop v1.7.0](https://github.com/zhmiyan/zhnyr.dev/commit/8b289b3c583d0f441b8a63ae73110c2cda0e7c62), bundle `v-6b468f7ad4375941`, protocol 11. All 187 tests passed on a clean package. No waiting crews or established gameplay sockets at switchover. All 58 assets and the entry matched over HTTPS. Opened the public shelf, pinned a pair and cast Sentry on desktop and Double on emulated touch. Two independent illustrated clients deployed both devices, shared a host purchase, boarded for 2,475 points each and restored their Crew Orbit seals without Solo credit.

## v1.6.0 · One More Stop

- [x] **Overtime.** Start at Mothline Yard. Board for a choice between banking, a roomier route or a risky rule and bonus. No repeat stops. Carry gear and four fares, bank automatically after six stops and keep prior records on a loss.
- [x] **Beat the clock.** Every bell buys time. Place a single collectible hourglass at each station, show it in both views, and share its time and points. No farmable pickups or timing during kit decisions.
- [x] **Crew and keepsakes.** Let guests signal their pick. Only the host takes the branch or banks the pot. Keep the plan on handoff. Record solo and crew bests separately and unlock three tram paints by clocking out.
- [x] **Release.** Test a whole run, an early bank, an expired timer, old progress, touch controls and two clients. Only switch protocol 10 with an idle depot.

**Local evidence:** The illustrated six-stop run finished at Lantern Pier with 22,618 points and Daybreak restored after reload. A 3D run banked 2,705 points and restored Brass Fox. The loss path left the pot unbanked and restarted at Mothline. Two illustrated clients signalled, took a Dare to Glassroof and banked 6,584 points each. Another guest inherited the board and banked after the host left. Verified decision buttons at 844×390, 390×844 and 320×640. A v1.5.0 save kept its time, 2,520 points, four stamps and Biscuit invitation. No physical device or sustained load benchmark.

**Live evidence:** [One More Stop v1.6.0](https://github.com/zhmiyan/zhnyr.dev/commit/ea01a26e5105b57855a6cf9cc5416308cb0b48bf), bundle `v-de92aca898bedfbb`, protocol 10. The clean package passed 172 tests. The depot had no waiting crews or established connections when switched. All 54 assets and the HTML entry matched over HTTPS. Desktop and emulated touch entered Overtime from the public shelf. Two live illustrated clients signalled a Dare from Mothline Yard to Moonrail Overpass, then banked 14,323 points. Both restored Brass Fox and their crew record without receiving solo credit.

## v1.5.0 · Firefly Festival

- [x] **Two garden stops.** Visit Lilypond Landing and Glimmer Grove. Rescue Dew and Clover, collect their letters and take their Cat Car jobs. Meet the Glowmoth and the Monarch.
- [x] **Lantern pairs.** Light both ends of a timed link by racing across the platform or splitting a crew. Allow boarding without a link. No repeated awards. Take the Firefly Express from Lantern Pier for Honeydew paint.
- [x] **Fern.** Plant a temporary field of light with a team dash benefit. Draw the field, lamps, countdown and scenery on both renderers, including reduced motion.
- [x] **Release.** Check saves, touch controls, the express route, separate crew clients and a clean package. Only switch protocol 9 with an idle depot.

**Local evidence:** an actual v1.4.0 rescue kept its time, 2,532 points, four stamps and Biscuit invitation. Fern rescued Dew in illustrated mode (4,281 pts) and Clover in 3D (4,249 pts at reduced rendering density). Two independent illustrated clients lit opposite lanterns and each received 3,743 points. A three-star Firefly Express run finished in 60.033 seconds with 11,019 points, all three rescues and all three links. Honeydew and the stamps survived reload. Emulated touch covered Foxfire while steering, rotation and restart. No physical phone or sustained load benchmark.

**Live evidence:** [Firefly Festival v1.5.0](https://github.com/zhmiyan/zhnyr.dev/commit/44a8f6c656300927f6a79fc25e3495b3a0ade863), bundle `v-4433e5cdb7c6b968`, protocol 9. The clean export passed 160 tests. The depot had no waiting crews or established gameplay sockets at switchover. All 50 assets and the entry matched over HTTPS. Opened the public shelf, Cats and Post on desktop and emulated touch, cast Foxfire at Lilypond and resumed. Two independent illustrated browsers lit opposite lamps, rescued Dew and boarded without losing a heart. Both restored the crew stamp and scored 4,110 points each without earning solo credit.

## v1.4.0 · Pawprint Club

- [x] **Ten jobs.** Each rescued cat invites the player to a different station. Use three ordered walk, dash, swing or note clues. Anyone in the crew can help. A job is optional: no score farming, no blocking bells and no rescuing a cat just by joining.
- [x] **Cat Car.** Recognize existing rescue stamps, launch a job from a cat’s window or rescue result, and save completed jobs separately in solo and crew. A completed ride unlocks its wearable paw trail.
- [x] **Read the route.** Show the guide cat and next action on both renderers, keep the ordinary target visible and make the job easy to track or skip. Respect reduced motion.
- [x] **Ship.** Play from a real older save, verify separate clients and mobile controls, and deploy protocol 8 only when the depot is idle.

**Local evidence:** a real v1.3.0 run kept its time, 2,533 points and four stamps after an in-place upgrade, including Biscuit’s invitation. Baker’s dozen finished in both 3D (4,231 points at reduced rendering density) and illustrated mode (4,256 points). Two independent illustrated clients took turns on the clues, boarded for 5,176 points each and restored crew badges without a guest rescue. Touch emulation covered four Cat Car sizes, restart and rotation. No physical device or sustained load test.

**Live evidence:** [Pawprint Club v1.4.0](https://github.com/zhmiyan/zhnyr.dev/commit/3568e402352fc40ddd9b1a00ac2a1dff233c4b1d), bundle `v-d648ea17ffedc9de`, protocol 8. The clean export passed 143 tests. No waiting crews or established gameplay connections at the switch. All 46 assets and the entry matched over HTTPS. Opened the public shelf, Cat Car and Post on desktop and emulated touch. Two independent public clients completed Baker’s dozen together, earned 4,122 shared points each and kept their crew badge and trail after reload. The guest did not inherit the host’s rescue.

## v1.3.0 · Midnight Post

- [x] **Cloudpost.** Reach Cloudpost Office as stop ten, bring Smudge aboard, and ride the new Night Mail ticket for its Airmail paint.
- [x] **Delivery.** After the first bell, a letter waits on each platform. Bring it to the striped box before the tram arrives. Share one carrier, dropped mail and a single reward in solo or crew. Save the illustrated letter only on boarding.
- [x] **Return address.** Wren marks a spot, then returns with a second skill press within eight seconds. Keep a real carried note, kitten or letter, never a client position. Show the remaining window and marker in both views.
- [x] **Release.** Check ordinary and express rides, existing saves, keyboard, phone and shared play. Verify protocol 7 and only switch services between crews.

**Local evidence:** Wren posted Smudge’s letter and read it after reload in 3D and illustrated mode. Two independent browsers earned 5,416 shared points, both receiving the crew card and no solo credit. Night Mail finished in 35.933s with 9,341 points, two rescues and Airmail applied after reload. The touch check covered Mark, Return and rotation. An actual v1.2.0 trip kept 2,537 points, its time and four stamps across the update without inventing mail. No physical-phone or load benchmark.

**Live evidence:** [Midnight Post v1.3.0](https://github.com/zhmiyan/zhnyr.dev/commit/fdccf8812f8af1ddf113c320ab1ac7eb5ef04d71), bundle `v-eb9314a48a11187b`, protocol 7. Clean package passed 129 tests. The depot was empty immediately before the switch. All 43 assets and the entry matched over HTTPS, and the published source tree matched the clean build. Verified the public shelf, Post chapter, Wren’s Mark and Return, pause and resume on desktop and emulated touch. Two public illustrated clients delivered a shared letter, earned identical 3,300-point receipts and both opened the crew-only postcard.

## v1.2.0 · Signal Lights

- [x] **Read the fight.** Show the next warning that reaches this keeper, distinguish a moving spotlight from a locked one, respect the safe center of a Halo and keep dash recovery separate from skill cooldowns.
- [x] **Pack a kit.** Pin up to four items. Keep the quick shelf local, preview actual stat changes and preserve host-only gear selection. Reach pass sections without scrolling past all the previous ones.
- [x] **Know the result.** Separate stop and ticket totals, show rescue and par results for each stop, compare personal bests and put earned paint on the tram from the final ticket.
- [x] **Publish the client only.** Preserve old records and a connected crew through cutover. Verify the game on the public shelf, phone-sized screens and GitHub.

**Local evidence:** A complete illustrated Boss rush produced a three-stop receipt with 7,755 points, two stars and Velvet Rose. The selected paint and splits survived reload; switching to crew hid the solo breakdown. Two independent clients checked the host’s pinned masks, equal scores and travel to the Observatory. A v1.1.0 rescue, 2,536 points and four solo stamps survived a real client change on one origin. Checked the ordinary shift, Last Call and touch controls separately. No physical phone or load benchmark.

**Live evidence:** [Signal Lights v1.2.0](https://github.com/zhmiyan/zhnyr.dev/commit/3362f119aaca2f9485409e98189f82b3a8dbc5a4) · `v-9e81d297ece892f6`. Clean export: 115 tests. The release entry and 39 assets matched over HTTPS. The original protocol 6 guest cast Hush in the same room after publication, without restarting the v1.1.0 service. Opened from the public shelf on desktop and emulated touch, pinned Owl, reloaded, saw the Regent’s flare prompt and used Riposte. Two illustrated clients beat the Regent for 2,513 points each on the same shared receipt, carried Tiger and Owl onward and left host first. The co-op check now waits for automatic continuation after the last affordable purchase. WebGL warnings and independent timers were verified locally.

## v1.1.0 · Curtain Call

- [x] **Theatre.** Reach Roseglass Theatre as a normal ninth stop, rescue Purl, dodge a tracking spotlight and bypass or defeat Prima. Check the illustrated and WebGL stages.
- [x] **Boss rush.** Three stops. A guardian wears a mask at the opening and again at half health. Deliver one note to break each mask, fight in between, board only after the knockout. Share progress in co-op; keep the other tickets unchanged. Unlock an exclusive tram paint.
- [x] **Dressing room.** Vesper counters an incoming blow. Add four masks to the kiosk and test ownership, perks and resets.
- [x] **Release.** Play the ticket from scratch, replay a normal shift, test touch and two independent clients. Verify the visible version, public service and GitHub tree.

**Local checks:** 104 tests passed. Bellguard finished all three illustrated duels in 32.6s with two stars and 9,467 points. Velvet Rose survived reload. Two independent illustrated clients earned 2,414 shared points at the Pier and carried Tiger and Owl into the Observatory. In WebGL, Vesper got Purl aboard at Roseglass in 16.0s without a kill. Ordinary Mothline, Last Call, the Night pass and emulated multi-touch were checked separately. No physical-device or load benchmark.

**Live checks:** [v1.1.0 release](https://github.com/zhmiyan/zhnyr.dev/commit/2acad71d1dbeab395dd5cd9191ce095cc6005c29), bundle `v-2fccf086400e2564`, depot protocol 6. No lobbies or active gameplay connections at the switch. GitHub matched the tested subtree, and all 36 public assets and the entry matched over HTTPS. Opened via the shelf on desktop and emulated touch, used Riposte, paused and resumed. Two illustrated clients beat the Regent with one rescue, got identical 2,756-point receipts, took Tiger and Owl to Crown Observatory and left in host-first order.

## Starfall Express · acceptance checks

- [x] **Express tickets.** Three optional three-stop runs for solo or crew. Carry gear and up to four fares, restore keepers between stops, collect one total. No skipping a stop or smuggling gear into a regular trip. A restart begins a new ticket.
- [x] **Souvenirs.** Earn a tram paint job for each finished ticket. Track three stars per route for finishing, all three rescues and aggregate par. Keep route scores separate from ordinary records. Save rescued passengers, even on a short trip.
- [x] **New crew.** Add Lumi, Rook, two active skills and a fourth shelf of four relics. Use the same rules for every seat and test owned items on a through trip.
- [x] **Sky line.** Add Kite Market and Crown Observatory with two new passengers. Read the Halo moth’s safe center and circle the Eclipse Queen, an optional new guardian. Play in both projections.
- [x] **Release.** Exercise real browser trips and mobile layouts, verify the server controls the itinerary, ship only Afterbell with an empty depot, then play through HTTPS and compare the GitHub tree.

**Starfall checks:** 84 tests passed on a clean build. Rook finished the illustrated Starfall Express in 53.6s with 10,968 points and two stars. Blue Comet stayed selected after reload. Lumi boarded at Crown Observatory in 3D in 16.4s. Local two-client Milk Run checked the first connection and host departure. Five emulated layouts passed the ticket check. The broader ordinary browser check stopped at an empty initial role hint; a focused packaged check showed Peal, seven classes, and a working Starfall cast.

## Whisker Line · acceptance checks

- [x] **Strays.** A keeper with a note can take an optional detour for one named cat per stop. Escort until the next bell; the team earns two fares and one score bonus. Damage or a departing escort lets another keeper retry. A missed cat never blocks boarding.
- [x] **Charms.** Four new tools trigger on dash, catch, bell and a fatal hit. Test stacked items, guards, per-keeper limits, shared purchases and run resets.
- [x] **Apricot Café.** Reach a sixth, four-bell stop with a pair of clocks chiming together. Either wave works, including two simultaneous catches by different keepers. Validate authored content before publishing.
- [x] **Cat Car.** Completing a rescue and boarding unlocks a portrait, a story and a stamp in the right solo or crew pass. Preserve old saves. Show the same detour, escort, gear choices and rewards in 3D and illustrated play.
- [x] **Playthrough.** Check all routes, a rescue with a saved record, reachable gear and exit buttons on touch, real two-player co-op and public HTTPS. Ship only Afterbell, with an empty depot and verified remote tree.

**Whisker Line release checks:** All 58 tests passed. The illustrated browser completed all six stations and the touch checks used phone emulation. The long 3D route check timed out at boarding, so we checked Apricot Café on its own in 3D: Nox escorted Soufflé, rang four bells and kept the portrait after a reload. On public HTTPS, a solo rescue from the homepage saved Biscuit in the Cat Car. Two independent illustrated clients (Pip and Nox) brought Biscuit aboard under Heavy Mail, shared 2,938 points, used the kiosk, travelled onward and handed off the host seat. No physical phone or load test.

## Moonrail update · acceptance checks

- [x] **Score.** Catches, defeats and bells build a chain that expires or breaks when any keeper is hurt. Score is shared in solo and crew, awarded by rules, shown on HUD and results, and saved per station and mode.
- [x] **Tallow and Moonrail.** Add a self-centred burst enemy and a fifth, five-bell station through catalogues, scenery and tests. Existing records and stamps still work.
- [x] **Night rules.** Offer five data-driven rules in solo and crew. The depot accepts only known rule IDs; the host choice is visible to every keeper; scoring reflects the risk.
- [x] **Feel.** Add hurt feedback, chain cues and clear touch/desktop HUD while honouring reduced motion.
- [x] **Playthrough.** Run unit and transport tests, all stations solo, touch, illustrated two-browser crew and the public HTTPS release.

**Moonrail release checks:** 44 automated tests passed on a clean build. The local 3D browser finished all five stations. On HTTPS, Nox reached the Moonrail tram in 19.2s on Last Call (7,150 points, 12 links, no hearts lost). The 3D reload check timed out; a separate illustrated trip verified all four Moonrail stamps and its score after a reload. Two independent illustrated clients (Pip and Nox) shared 2,578 points under Heavy Mail, bought gear, boarded, advanced and changed hosts. A controlled Last Call loss left no record. Five browser layouts passed; these were not physical phone or multiplayer load tests.

## Lantern Pier · expansion checks

- [x] **Encounters.** Spawn from a station score. Keep the Yard gentle; telegraph locked lanes and ground strikes. Dodging or interrupting must work. Pay each defeat once.
- [x] **Extension.** Board a fourth, four-bell station, with three clocks, its own scenery and an optional final guardian. No fixed third-bell ending or compulsory kills.
- [x] **Keepers.** Give all five roles a distinct skill. Show the effect, recovery, costume and input in solo and co-op. Introduce two gear choices and keep the shop exit reachable.
- [x] **Night pass.** Earn permanent station stamps on this browser. Preserve original solo records, keep crew results separate and teach enemy counters without pausing the crew.
- [x] **Authoring.** Prove data-only additions run on the real simulation. Fail the build on invalid references; document extension points.
- [x] **Playthrough.** Complete the route, exercise touch and illustrated mode, board as a two-browser crew, check host departure and verify the release on HTTPS.

**Release checks:** 29 rules, content, model and network tests passed. Local 3D play completed all four stops. On HTTPS, Nox boarded the Pier tram in 15.9s with zero moth kills; the two stamps survived reload. Two independent illustrated browser clients (Pip and Nox) used their own skills, took shared gear, spent fares, boarded together, earned crew credit and changed host at Chime Exchange. A touch-emulated phone used Hush while moving and rotated. The Regent defeat path was checked in simulation; physical phones and sustained multiplayer load have not been tested.

## Original Night Line · release evidence

- All 14 automated rules and transport tests passed, including a four-client crew and host handoff.
- On the public game, a desktop browser boarded at all three stations, and two independent browser players boarded together, shopped from one purse, advanced to Chime Exchange, and continued after the original host left.
- A touch-emulated phone moved and swung together, delivered a note, selected an upgrade, rotated, and resumed. The illustrated fallback also started, paused, and restarted without WebGL. Physical-phone latency and large simultaneous crew counts have not been measured.
- Class, upgrade, drop, shop, station, shared-simulation, and public-crew changes have separate commits. [Release code](https://github.com/zhmiyan/zhnyr.dev/tree/c6ee48bcee22c62ce30ae012327e662eacf2fb2f/afterbell) · [extension and operations guide](README.md).

## How to revise this plan
These are acceptance checks, not a fixed design contract. If a mechanic is awkward or costly, keep the player outcome, record the reason and change its implementation before marking it done. Each feature gets its own commit, not one mega-commit at the end.

## Open playtest reports

- [ ] **Blue crystals:** a player reported seeing blue crystals they could not collect. Identify the object in a separate playthrough before changing pickup rules. Not investigated as part of the fare-shop fix.

## Beyond this release (not prerequisites)
- Gather player feedback on skill balance and the Pier’s final encounter.
- Measure frame time, bandwidth and concurrent crews under load before promising more seats or servers.
- Consider reconnectable crew seats and persistent campaign inventories only after seeing whether runs need them; no real-money economy.
