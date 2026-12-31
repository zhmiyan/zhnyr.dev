# Farlands · release ledger

## v0.11.0 · Starfall Quarry

- Follow a course south from the village to three shared crystal seams. Route light through a live puzzle alone or with a neighbor. Only contributors still in reach earn ore and Mining XP. Test duplicate turns, departure, full bags, failed writes and restart before publishing.
- Cut ore at Facet House to earn Refining XP, unlock the lamp and circlet, then set three different cut gems into wearable Starfall wings. Test mineral deposits, guided orders, sales, reload and a different data-only stone without changing the original setting.
- Revisit the crowded satchel. Check discovery and inventory filters, map framing and order guidance on desktop and touch. Preserve earlier plant sites, street rights and journals. Use personal progression only in the public smoke test; do not spend a shared market order.

## v0.10.0 · Honeyfield

Make farming playable without buying a deed. Give each traveler three personal beds on the south lane, four illustrated crops, a water action, an offline growth clock and room for help from another gardener. Connect the harvest to recipes, Nell, Wayfinder, a home planter and milestone clothing. Verify real timing, stale actions, consent, first harvest, restart, touch, bedroom privacy and the public route. No crop decay, paid seeds, idle auto-harvest or land claims in live QA.

- Harvest two watered radish beds, earn the Bloom bonnet and first vine, turn a pair into pickles and complete a tracked delivery. Match the bag, wardrobe, XP and copper after reload. Unlock the basket from four distinct crops, not a purchase.
- Reopen an older furnished home. Sow through its existing planter, restart the room and pick at Honeyfield. Confirm a visitor cannot use the planter. Have two present players help each other once per crop; leaving revokes the invitation.
- Also revisit cooking: separate the scrollable recipes from the action bar and stop a touch that opens a station from pressing Cook underneath it. Check portrait and short landscape before auto-scroll.

## v0.9.0 · Wayfinder

Replace the Village list with a full-screen, north-up map of the real valley and a live minimap. Make the player, heading, relative distances, sites, water, streets and doors understandable before choosing a destination. Let the player pan, zoom, filter, search and save their own pins. Trace a walkable course using current collision geometry without moving the player. Keep existing order tracking, pier directions, lots, keyboard, mouse and touch. Prove it with a real trip, not just a screenshot. Client release; keep room protocol 8 and all old saves.

Evidence: checked north-up geometry, live water placement, the inn entrance, both docks, locked plots and long courses. A second socket appeared at the expected map position and vanished on disconnect. Desktop and touch journeys saved and restored a personal pin and found Reed Pier. The hearth and market trips still worked with map tracking. A delayed disconnect reproducer now holds the last camera position.

## v0.8.0 · Stillwater

Fish together on two west pond piers. Read the float, hook and time each pull, record four species and personal bests, cook the catch or deliver a market order. Offer a relaxed bite window, a mastery reward and a journal that points to each species. Test valid and mistimed inputs, movement and disconnect, pier sharing, old saves, a data-only addition, the public shelf and desktop and touch gameplay. Keep the lake in the same valley; this is not swimming or a new combat zone.

Evidence: the previous server created a furnished cottage, outfit, bank and orders. The same profile upgraded and landed a sprat, then retained the catch, personal record and existing progress on cold restart. Two socket profiles shared one pier; the full four-species collection and visible rewards survived restart. Desktop and touch fishing runs earned the Reed hat and sold a smoked catch. A private Rain dace was caught, measured and seen on a new order after a content-only edit. The delayed Wear and dropped-receipt checks passed.

## v0.7.0 · Cottage Keys

Fit a two-room cottage on an existing street deed, turn the front room into a public workroom while keeping the bedroom private, issue or recall one persistent visitor key, sleep at home and pack the frame without erasing a build. Test both facings and the Birch seam, a blocked threshold, key expiry on release, old saves, guest cooking, shared bed occupancy and desktop and touch drawing desks. No new private instance or shared ownership.

Evidence: the v0.6.0 server created an occupied deed with a rotated bench, banked food, bakery sale and dressed character. It upgraded in place, kept the old objects, spent exactly the quoted price and restored the cottage after another restart. `test:keys` used two genuine WebSocket clients. Desktop and emulated phone/tablet journeys reached sleep and rebuilt a packed cottage. Both downloaded a PNG; the public route only previews the house.

## v0.6.0 · Workshop Row

Spend market copper to set up one of eight street workshops. Expand from a central deck, place and turn supported walls, furnish, dye and pack pieces, let a nearby decorator help, and share real cooking and resting facilities. Test land contention, interrupted saves, old inventories, neighbor permissions, occupied footprints, seam crossings, restart and the whole route from an empty satchel. Workshop access is separate from edit rights. This slice is not private islands, full homes or PvP.

## v0.5.0 · Market Day

Build one village exchange beside the orchard lane. Deposit and withdraw private stock, follow and fill funded bakery orders from the satchel, then spend copper on permanent wardrobe and gear purchases. Keep Commerce independent and preserve every old unlock. Acceptance: test real two-traveler last-unit contention, stale receipts and reorders, a v0.4.0 upgrade and restart, a new data-only order, keyboard and touch, discovery via the village and the public shelf.

Local evidence: a v0.4.0 guest kept the same cookie, outfit, hanger, gear, movement, discoveries, fruit and XP. The market restored the vault, wallet and partial order on a second restart. Two independent profiles contested the last berry; only one got paid. An aborted SQLite write rolled back both sides. Desktop and touch routes followed an orchard tea order, delivered two products, earned Commerce 2, bought a pack and wore both rewards. `test:extend` earned 22 copper on a private data-only order. The public route deliberately leaves shared inventory untouched.

## v0.4.0 · Threads & Gestures

Change display name and features, dye and layer clothes, switch three outfits independently of utility gear, earn rewards, wave and dance with nearby players. Test schema-1 compatibility, the shared 3D mirror on keyboard and touch, peer privacy and invite expiry. Only an explicit acceptance starts the Maypole step. Bank orders and housing remain separate future projects.

Local evidence: the v0.3.0 room granted fruit and XP, then the v0.4.0 room restored that traveler and the same bush cooldown from disk. A second restart kept the edited name, worn look and hanger without changing food or XP. `test:threads` used one rendered guest with another WebSocket player on desktop and in touch emulation. `test:commons` checked a paired start and disconnect in the inn; `test:extend` restored a new dye and fruit from a data-only change. The batch interruption, hearth route, mouse look, response and lag checks passed.

## v0.3.0 · Hearth & Home

Release scope: an enterable inn and communal cookhouse near the mill; two fires, a well, beds and an innkeeper. Gather, choose a recipe and quantity, cook over time, eat, rest and sleep in one shared day/night cycle. Validate with a migrated traveler, keyboard and touch, competing sleepers, multiple cooks, a data-only recipe, a canceled batch and a full reconnect. Keep housing, trading and combat for later. No offline drain or global time skip.

Local evidence: the orchard route (`npm run test:hearth`) reached Cooking 2 with tea and compote on desktop and a touch layout. `BATCH=1` canceled a real two-portion order with both sunberries intact. `test:commons` finished two portions, shared a fire and released an occupied bed on disconnect. A legacy fixture keeps its inventory after a reconnect; an extra recipe works by changing only data.

## v0.2.1 · Mouse-look hotfix

Capture on a primary mouse press in the world or L, not on a perfectly stationary click. Preserve the browser cursor for UI and touch; verify `document.pointerLockElement` and rendered heading rather than relying on CSS. Browser-only release, no save or wire changes. Run `npm run test:look` for the regression.

## v0.2.0 · Footfall

Local gates: hold inbound frames and observe the actual rendered pivot and camera walking before replies; change direction, stop, cancel and blur. Check identical paths, collision, short taps, capped movement, stale acknowledgements, bounded queues, lag, lost receipt and same-cookie recovery. Check the old collection, multiplayer visibility and extension fixture. See README for reproducible commands. A passing synthetic test does not guarantee a particular device's frame rate.

Deployment: use a quiet window for the protocol change, verify a SQLite online backup, keep the previous target and client assets, verify the public health revision and open via the homepage. Next: compare feel on a physical phone and a real player connection before tuning the interpolation delay.

## v0.1.0 · Windmill Vale

Acceptance gates: native modules; two browsers can see each other and contend for one harvest; crossing a chunk does not create a new world; gathering advances mastery; a second consumable works via data only; rejoining restores personal progress and the shared plant timers. Inspect first/third person, touch, keyboard, bag, errors and release paths.

## Next candidates · not promised in this build

1. More home options: furnishings, addresses beyond the first street and a plan for reclaiming abandoned plots. Never silently erase a deed.
2. More regions: cross a zone boundary within one chunk and a chunk within one zone. Preview and enforce risk consistently before introducing PvP.