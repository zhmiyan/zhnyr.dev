# Afterbell · The Night Line

1. [ ] **Open the Night Line.** Expand the original single-station keeper game into a replayable route for solo players and small online crews. Keep the timing of catching a note at the heart of every station.
   - [x] **1.1 Classes.** Select a balanced Keeper, fast Courier or sturdy Bellguard before starting. Compare movement, hearts and reach in rules tests; make the choice visible on the platform.
   - [x] **1.2 Upgrades.** Replace one-off checks with a catalogue of equipment with distinct effects. Allow multiple compatible items, reject duplicates and keep descriptions tied to their rules.
   - [x] **1.3 Drops.** Moths leave collectible fares; tougher moths can leave repair drops. Show drops on both renderers, award once on contact, and guarantee income for non-combat players who ring bells.
   - [ ] **1.4 Shop.** Open a fare kiosk at the second bell. Show prices, balance and availability; allow a purchase or leave without buying. Recheck affordability and ownership in the rules, not just on the button.
   - [ ] **1.5 Stations.** Keep the original stop, author two more with different bell layouts and ring rhythms. Provide a line map, distinct landmarks, onward travel, and separate station records. Demonstrate that layouts and difficulty live in data.
   - [ ] **1.6 Shared simulation.** Two to four keepers move independently; each can catch and deliver a note. Share bells, purse, gear and arrival, revive a downed partner, and leave solo playable without a server.
   - [ ] **1.7 Online crews.** Public waiting crews, no codes/accounts. Host launches, selects shared gear and leads travel; hand over when the host leaves. Bound clients, rooms, input rate, idle lifetime and frame sizes.
   - [ ] **1.8 Play through.** Cover keyboard, touch, non-WebGL, purchases, two independent browser clients and host departure; ship from a verified revision without interrupting existing solo shifts. Document how to add content and what capacity was actually tested.

## How to revise this plan
These are acceptance checks, not a fixed design contract. If a mechanic is awkward or costly, keep the player outcome, record the reason and change its implementation before marking it done. Each feature gets its own commit, not one mega-commit at the end.

## Beyond this release (not prerequisites)
- Playtest class balance with friends before adding a fourth class.
- Measure frame time, bandwidth and concurrent crews under load before promising more seats or servers.
- Consider reconnectable crew seats and persistent campaign inventories only after seeing whether runs need them; no real-money economy.
