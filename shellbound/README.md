# Shellbound

A small traveling village on a giant snail. **v2.2.0 · Bubble Reef.** [Milestones and resume point](ROADMAP.md) · route `/shellbound/`.

## Module boundaries

- `content/` — authored items, creatures, routes and blueprints. Stable IDs, no UI or runtime state.
- `core/` — JSON state transitions, time and randomness supplied by the caller. Solo and the online host use the very same rules. No DOM, sockets, database or wall clock.
- `server/` — public room directory, identity and persistence. Keep transient membership out of saves. Never send private browser identifiers to other players.
- `client/` — input, views, sound and rendering. Only the session adapter knows where commands run. Art reads state, never grants loot.
- `tests/` — Node tests for rules and adapters. `scripts/` holds the build and browser checks. Ship the build only, not these directories.

Use Node 24. Work from this folder. Make the smallest change at the appropriate boundary, test through a real action, then update the handoff in the same commit.

## Working with rules

`npm ci` then `npm test`. `play(state, seat, command, nowMs, draw)` either returns a fresh state or throws. A room holds `homes` in seat order. A home is the only durable unit. `fresh` and `restore` in `core/save.js` own the schema; for a change in shape, add an explicit migration and a test restoring the previous version. Never change the meaning of an ID in a released save.

`content/world.js` owns ingredients, routes and costs. Register new commands in the narrowest action table. Grant rewards in rules, never on a button click or after a network send. Seeds are free so spending the last meal cannot strand a traveler. Crops use elapsed time even while away; changing places ripens all beds. No hunger timer while offline.

## Lanternwake journals

Version 2 keeps the same localStorage key and SQLite table. `core/save.js` explicitly upgrades a valid v1 bag, assigns original spots, preserves timers and rejects incomplete journals. `core/workshop.js` remembers the last spot even for packed pieces; only displayed locations are reserved and public. At capacity new builds go into storage. `content/lantern.js` contains recipes, spots and dye costs; `core/kitchen.js` handles cooking and serving. The Hollow unlock comes from eating a pie on the travel map, never from opening a panel.

## Caravan lifecycle

`POST session` sets a path-scoped, HttpOnly same-browser key. `GET rooms` lists only single-seat caravans by public trail ID. `socket` accepts `start` with the journal version and optional room ID, then small commands. Stale clients must refresh. The server derives seat, time and rolls. One active socket per journal. `core/play.js` projects a player's own inventory, the other deck and only exposed stones. Offering something does not reserve it: spending the last copy closes the offer, even if you later restock. Trade IDs and both balances are checked on acceptance. The store commits changed homes together **before** publish. A departing player takes their save; pending trade and bridge disappear. The last player can finish the vault alone or let someone else join. The last departure drops the room, not the journals.

This is a bounded, single-writer room service (48 rooms × 2 seats configured; not a load benchmark). To scale beyond one process, first partition ownership of both rooms and active journals; never put independent writers behind round robin. Sessions are browser-local, not accounts. SQLite uses WAL. With the service identity, `node scripts/backup.mjs source.sqlite unused.sqlite` takes an online snapshot. Restore to a **separate** location and verify it before cutting over; never copy a live DB without its WAL or overwrite a running database.

`core/flight.js` generates one seven-row sky per room. Every board has a reachable 11-light path even without the gust. `steer` includes the launch ID, expected step and lane. Either linked pilot can move; a stale move is refused. Only pilots who steered get a payout, and both steering twice adds one silk each on a win. Departures re-index contributions before another member can join. Only the finish, dye collection and record persist, not the board.

## Play and test

`npm run build && npm start` → <http://127.0.0.1:18783/shellbound/>. Development uses `local.sqlite` (or `SAVE_DB=:memory:`) and a flat preview of `dist/`. No online endpoint is contacted when playing solo. `npm run test:browser` spins up its own in-memory service; install Playwright Chromium or set `CHROME` to a local Chromium binary. Use `CHECK=solo`, `touch` or `crew` for one scenario; use `BASE=https://zhnyr.dev/shellbound/` only for a deliberate live smoke with isolated profiles. Screenshots go to ignored `qa/` or `SHOTS`. The suite uses reduced motion for software GPUs. Test the moving scene separately.

Tap the garden, cottage or snail, or use the six toolbar actions. Drag to orbit; wheel zooms. The book hint leads to the next goal; the backpack holds a journal and inventory. Menu → Return to title leaves a caravan. Keyboard: Tab and Enter for buttons, Esc to close a page. In Play together, create or join a public two-player trail. Use the travelers button to bridge, visit and trade. Open Ruins on both devices. Misses cost light; losing never destroys a home. Solo saves and online saves are separate; clearing site data loses access to both.

`client/session.js` supplies the same projected state to `main.js` from storage or the network. `homestead.js` and `expedition.js` compose views, `guide.js` suggests the next task. `scene/` is a lazy, replaceable Three.js diorama; use `shapes.js` batches for geometry, `deck.js` for deck layout and `valley.js` for biome palettes. A new recipe using `plans` already has cost, journal, action and workshop support; add its visible model in `cottage.js` and exercise it in `tests/journey.test.js`. The data-only fixture there checks the boundary. Keep asset URLs relative. The title and Lanternwake postcard are original generated illustrations, separate from the playable meshes; the build includes the font, three.js and icon licenses.

## Lanternwake · how to play and verify

Open **Lanternwake → Kitchen**. Harvest a potato and a carrot, cook a pocket pie, then feed it to Puddle. Gather a glowcap and give one to Luma on the trail. Ask her to travel with you for double servings. Grow dewmint and sunberries for tea. Honey buns ripen beds and glow soup adds two sparks to the next vault you personally start. All bag items can be traded.

After one visit to Glowcap Hollow, launch a lantern from any biome. Tap the outlined row. Stars give two light, sparks one; storms take two. One gust allows a two-lane jump. At 5/8/11 light earn 1/2/3 silk. With a bridge a neighbor can help even before discovering the Hollow. Dye Puddle with silk, or save for the moon lily pond or wish balloon. Open **Build → Arrange**, pick a piece and tap any open spot. There are more pieces than spots. Pack one to make room. Tap a spot to preview your piece on the 3D deck, then confirm to move it.

Run the full reduced-motion set with `npm run test:browser` or isolate `CHECK=festival` (solo, touch, move and reload) and `CHECK=relay` (paired flight, bonus, dye, visitor and rejoin). Run `CHECK=motion npm run test:browser` separately for the moving scene and stable trail controls. `client/festival.js` owns the new pages; `client/scene/cottage.js` owns anchor coordinates and local models. The art and sky are bundled, no external requests required.

## Tidepost · seaside post

`content/post.js` holds the six local errands, postcard wishes, express rotation and hat prices. `core/post.js` verifies the address and costs before it awards a stamp. Each in-game day (a trip, not a real date) offers one express order after building a Gull postbox. A Saltbell light adds a pearl to express orders; Button adds one to every delivery while traveling with you. Packed buildings keep their perks. **Tidepost → Hats** spends pearls once per hat. You can wear purchased hats again for free.

`postcard` needs an active bridge, its current ID and a postmark the sender earned. Only fixed wishes from the catalog can cross. Each recipient keeps one card per port and earns one pearl per new card. Old bridge requests and duplicate deliveries are rejected. The owner’s book and inbox are private; the other traveler can see the equipped hat. Schema v3 upgrades in order, first v1 → v2 and then v2 → v3, without replacing any old bag balances.

Grow sweetcorn in the empty bed. A trip ripens it immediately. Feed it to Puddle to reach Saltbell Cove, then gather conches on the trail. One befriends Button and the other completes his delivery. Pier chowder adds a pearl to each of three successful reels. Honey taffy covers two return trips.

**Fish guide** records the best length of each of 12 regional species. Set a sunberry as bait for a guaranteed rare on the next successful reel. Claim rewards at 3, 6, 9 and 12 discoveries. `core/shoals.js` owns the journal and prizes. **Sandbar hunt** gives five digs. The clues count horizontal plus vertical steps. Tap a number to mark its range. A bridge lets both players dig; each active digger earns two pearls in the first three digs or one later. `core/sandbar.js` keeps the answer out of public views. Run `CHECK=tide` or `CHECK=post` with `npm run test:browser` for solo or paired coastal play.

## Wildflower Walks · v1.3.0

**Walk** or the wooden ladder opens the local clearing. Move the scarf cat along paw marks with taps, arrows or WASD. Visit all three flowers before reaching the friend on the orange stone. No crossing your path. Undo (Backspace) rewinds one step and its credit. Hint lights a possible next stone or suggests rewinding. Close keeps the board for this session; only the leader can abandon it. Walks are turn-based but either linked traveler may play the next step. You're guiding **one cat**, not two independent avatars. After a departure, the remaining linked player keeps the path. A replacement never inherits a former player's steps.

The **Flower press** in the field journal keeps your best step count for each biome. On a first finish each contributor receives two local supplies and a permanent flower on their own deck. An optimal route earns one pearl per person per biome, even if completed later. Collect all six blooms for a butterfly. The board and hints are transient; schema v4 only adds the personal `press` object. Visitors see flower IDs, not bests. `content/walks.js` defines the six 5×5 paths. For another route, give it one S, one H, three * tiles, a matched place and a tested minimum step count. `core/walk.js` owns the legal moves, step versions and completion. The server commits both homes before publishing the final move. `client/scene/clearing.js` draws the board through the existing renderer; if WebGL is unavailable the same buttons show symbols instead.

**Garden** centers your actual three beds. Tap a ripe crop to harvest or an empty bed to target a seed. Timers update in place. **Build** → tap a blueprint icon to pin its next missing supply to the trail hint for this session. Tap the pin again to clear it. **Arrange** → pick a piece, preview a spot, then confirm or cancel. The preview is a private projection, never a command. The 3D lens always shows your own garden or workshop, even while visiting.

`CHROME=/usr/bin/brave-browser CHECK=bloom npm run test:browser` tests the solo walk, rotation, gold and reload. Use `CHECK=duet` for the two-seat walk and both restored rewards, `CHECK=deck` for bed targeting, ingredient hints, previews and reload, `CHECK=fit` for compact screens. `FLAT=1 CHECK=all` exercises interaction without WebGL; do not substitute it for checking the actual 3D camera or motion.

## Fireside Friends · v1.4.0

Open **Camp → Bake biscuits → Start baking**. Choose three different ingredients; the third pick bakes a batch. Check = correct, arrows = in the recipe but misplaced, cross = not in it. Take up to five tries. Get one star biscuit for a win or two in three tries or fewer. There's no timer and the pantry never consumes your bag. With a bridge both cooks can add to the same bowl. Each contributing cook gets one more biscuit on a shared win. An undone ingredient doesn't count. Unfinished recipes belong to the session, not the save.

Harvest a carrot from your starter garden, befriend Pip on the trail and return to Camp. Each friend accepts one biscuit per **travel day**, not a calendar day. The first heart opens their story, the second adds a wearable charm, and the third improves their perk while called. There are six friends and eighteen chapters. Read them again from **Field journal → Stories**. A friend never loses affection. The biscuit tin is personal, not part of the trade bag.

`core/oven.js` owns the secret, ingredient order, awards and seat changes. `ovenView` withholds the solution until the end. The pocket oven and vault use a round ID plus a monotonic turn for stale input. `content/fireside.js` owns stories, perk text and the pantry. Schema v5 adds only `camp` to v4 homes: tin balance, lifetime successful batches and friendship records. `core/camp.js` validates the data and calculates bonus tiers. Visitors see the charm but not your biscuit balance or chapter log. `client/scene/campfire.js` borrows the stage renderer, and `client/fireside.js` uses the same controls in illustrated mode.

Use `CHECK=camp` for a fresh solo friendship and `CHECK=bake` for the shared bowl and both independent reloads. `CHECK=fit` covers camp controls as well as garden and walk sizes. Use `CHROME` and `BASE` as above. The public version label and the service package should match.

## Little Wanderers · v1.5.0

**Roam** starts a search in Puddle’s current region. **Walk** still opens the flower puzzle. Use WASD, arrows, the thumb stick, or tap the ground. Tap the compass to head toward the nearest lost snail or the flag. **Map** (M) shows the whole field. Tapping a name walks toward it; steer around water and trees if blocked. Press **E** or **Whistle** within reach. Lead one or more followers to the gold flag and use **Bring home**. All three need to get back to finish. Close to return to your village and pick up the same search later in that session. Use **Scout book → Leave this search** to drop out deliberately. Unfinished searches do not survive the last player disconnecting.

**Together:** make a bridge and open Roam. The second player chooses **Join search**. Each cat walks independently; the first whistle in range gets the follower. Players who led at least one baby back earn the family on completion. An idle spectator receives nothing. A departing guide releases unreturned followers, and replacements do not inherit credit. A first clear in each region adds two pearls and one star biscuit. Pick one little passenger under **Field journal → Scout book**. The basket needs no free furniture spot and leaves your current companion alone. Finish all six families to wear **Aurora ribbon** under Build → Shell dyes. Replays do not pay twice.

`content/scouts.js` supplies map footprints, landmarks and stable passenger IDs. `core/stride.js` shares movement and collision between prediction and the server. Commands contain short, sequenced input batches; distance is bounded by a capped budget of elapsed server time, never a supplied position. Movement is transient. `core/scouts.js` owns pickup range, follower assignments, rewards and membership changes. Journal v6 adds only `rescues` and `rider` to v5. Peers see the selected rider, not the private collection. `client/ranging.js` replays unacknowledged movement plus unsent input. `client/scouting.js` keeps the controls mounted during motion. The 3D and illustrated views share one projection. Only the stage owns a WebGL context.

Use `CHECK=scout` for a solo chase, rotation and passenger reload, `CHECK=scout-touch` for stick cancellation and two fingers, `CHECK=scout-pair` for simultaneous players and delayed local updates, `CHECK=families` for all six trips and an earned dye. `FLAT=1` runs the illustrated path. Set `QA_DPR` to lower buffer resolution without changing hit sizes; use bounded browser scopes on shared machines. Run the local paired check without `BASE` to withhold motion replies. No fault injection is used on the public URL.

## Snailhaven · v1.6.0

Open **Haven** next to **Roam**. Each of the six plots is a home for one family. Tap a planter or use the arrows to choose it. The magnifying glass switches between the neighborhood and one household. The moon switches to dusk without changing travel days. Both buttons are local view settings.

- **Water first or rescue first.** Tap **Dewpath** to turn channels clockwise. Water leaves the blue spring and passes only between matching ends. Connect every square, then select **Let it flow**. **Hint** marks a square to turn once; **Reset** restores the starting layout. First success in each plot grows flowers and pays one pearl. Practice replays pay nothing. Unfinished boards survive closing the panel, not a reload.
- **Build.** Bring the matching trio home in Roam or use a family already in your Scout book. Your choice of Toadstool, Acorn or Bluebell is free. Change it later with **Roof**. It never takes a building slot or removes your passenger.
- **Light the cottages.** Pick a baby and bring the item in its wish. A missing item links to its source. Each gift costs one item, adds a flower and unlocks that snail’s reply. A watered home with all three wishes fulfilled earns the keeper a star biscuit. The first light unlocks Rosewater, the sixth Firefly dusk. Choose **Dyes** to wear one.
- **Visit.** In Play together, build a bridge and choose **Haven → Visit**. A guest sees the neighbor’s planters, not their bag, and can fulfill an open wish from their own bag. Guest flowers are blue. **Go home** crosses back. No partner is required for any reward.

Journal v7 adds `haven`, keyed by place. Only changed plots are stored. `core/dew.js` validates the orientation of every piece, the spring and full connectivity. The server derives the resident, required item, bag and garden from the command and current bridge. It commits both journals before broadcasting a gift. The 3D render and illustrated fallback use the same six target buttons. `CHECK=dew` turns all six puzzles using visible hints. `CHECK=haven` starts with an empty solo journal, earns a household and tests rotation, roof, dye and reload. `FLAT=1 CHECK=haven-pair` checks a gift and persistence from two separate profiles. Also run `CHECK=fit` and the original illustrated regression suite. See the play commands above for browser setup.

## Pocket Derby · v1.7.0

Tap **Derby** next to Tidepost for a free seven-turn race. Sprig can enter any course immediately. The rescued snails in your Scout book can race too. They have the same speed and do not change your passenger. Race a local pacer, use **Race echo** to challenge your best sequence of moves on that course, or use **Play together → Build bridge → Derby → Challenge**. The invited player opens Derby to pick a snail and accept. No timed input: both players commit secretly, then see both moves and distances at once.

- **Glide** (1): 2 m and +1 energy. If your rival dashes on that turn, catch their draft for another 2 m.
- **Dash** (2): 5 m for 2 energy. **Sip** (3): 1 m and +3 energy. Start with 2, carry up to 4. The buttons already include the terrain effect but not the possible draft.
- Read left to right: petals add 2 m to Glide, dewdrops add 2 m to Sip, tailwind adds 2 m to Dash. Mud gives Glide 1 m and takes 3 m off Dash. Open track has no modifier. Most meters after the last leg wins. Equal distances tie. Choose **Review** at the finish to step through the revealed splits without changing the result.
- The first finish per course gives one pearl. Gold is a distance goal, independent of placing. First gold per course pays one star biscuit and its pennant. Fly a flag from **Trophies**; the first one is raised automatically. Six gold flags unlock **Victory lap** under Shell dyes. A best plan is replaced only on improvement. An echo uses those same moves, not a fixed score: drafting can change both distances.
- Closing the panel keeps the race open for this session. **Retire** twice to abandon it. Leaving a caravan cancels an unfinished head-to-head race and any sealed moves. A different player cannot take over. Independent solo races stay with each remaining traveler. Journals store completed best runs and flag choice, never a pending challenge.

`content/derby.js` defines the six courses, terrain, pace plans and targets. Existing routes and scoring affect saved records; use new IDs for different rules. `core/sprint.js` replays both move tapes for the UI, rewards and v8 validation. `core/derby.js` controls the challenge and projections. `raceView` filters locked choices before any publish. The runner camera reuses the stage and frames both competitors on each resolution. `CHECK=derby` covers a fresh solo race, review, echo, touch rotation, keyboard moves and flag restoration. `CHECK=derby-motion` uses normal motion. `FLAT=1 CHECK=derby-tour` rescues Purl and plays all six courses. `FLAT=1 CHECK=derby-pair` tests simultaneous choices, reversed host roles, disconnect and persistence. Keep `CHECK=crew` for the trade and departure regression.

## Moonlit Drift · v1.8.0

Open **Drift** on the village rail. All twelve lakes are free from the first day. Swipe anywhere on the pond, tap in the boat’s row or column, use the four arrows or press WASD / arrow keys. One push glides until a lily or the lamp, or just short of a rock or the shore. Currents change your direction during that same move. A violet whirlpool sends you to its twin and stops. Sweep through all three stars, then return to the lamp. No timer. **Hint** (H) highlights the next push on a shortest way home from here, not necessarily a par finish. **Undo** (Z) restores the stars as well as the position. At 64 moves rewind or restart.

- A lake’s first return pays a pearl; matching its par pays one silk, even on a later visit. **Sky atlas** lets you call or rest a spirit without replacing a pet or passenger. Each spirit lives on two lakes. Finish either to meet it, both to earn its crown and story. The first rescue flies above Puddle automatically. Completing all lakes unlocks **Opal tide**. Matching all pars unlocks **Solar eclipse**.
- **Play together → build a bridge → Drift → Invite**. Your neighbor opens Drift and chooses **Hop aboard**. The inviter paddles first and the oar changes hands every stroke. Only the current rower can undo or restart. Both players keep their own rewards. Closing the panel leaves the boat on the lake. Choosing Shore or disconnecting lets the remaining rower finish solo; a replacement cannot take the empty seat. Only completed best routes and your choice of spirit are saved.
- `content/moon.js` owns the charts. `core/pond.js` simulates each push and finds hints. `core/atlas.js` validates the tapes on journal v9 restore; never edit an existing layout in place. `core/drift.js` owns ferry membership, turn checks and payouts. The client uses the same push trace for the wake and touch hints, not a separate scoring system.
- Run `CHECK=moon` for solo controls, rotation, recovery and the first whirlpool; `CHECK=moon-motion` for normal glides. `FLAT=1 CHECK=moon-tour` follows visible hints around every lake, reads a story, tries both dyes and restores a crowned spirit. `FLAT=1 CHECK=moon-pair` uses two independent profiles and a mid-journey departure. Use the same browser setup as above. `scripts/version.mjs` supplies the expected title to all modes.

## Honeybell Café · v1.9.0

Tap **Café** on the village rail. No building required. Pick a request, then **Open counter**. Choose a base, sauce and finish in any order. Number keys 1–3 select the corresponding choice in the first empty row. **Taste** checks the plate for free. Keep the checks and change the crosses. **Serve** uses one named ingredient. Pick a ripe bed right at the counter or visit Garden or Honeywood and reopen Café. Closing the panel leaves the plate intact for this session.

- First service of a ticket earns one pearl, two with the Tea shop (even packed). Match the whole order on the first taste for a star biscuit once per ticket, including a later improvement. Solo repeats are free. Finish a guest’s three dishes for an extra unit whenever you harvest their crop or gather their honey. This stacks with a companion bonus.
- **Guestbook** holds regulars, four awnings and rewards. Stripes unlock at 0, 1, 6 and 12 distinct orders and apply to both the counter and your displayed Tea shop. Wear Puddle’s Honeybell toque after three orders. Collect all 18 stamps for Honeybell cream, all 18 first-taste stars for Berry truffle.
- **Play together → Build bridge → Café → Invite**. The other cook opens Café and taps **Tie on apron**. Each must choose at least one final layer. Either can taste. Only the inviter can serve, spending one ingredient even on shared repeats. Tips and stars are personal and committed together. Leaving hands the remaining cook a private tray. They can serve from their own bag or discard it. A replacement does not inherit the ticket. Finished orders, hats, colors and dyes persist, not unfinished trays.

`content/cafe.js` defines the menu. Keep ticket IDs and pantry groups stable. `core/cafe.js` checks seats, turns and payment. `core/guestbook.js` owns stamp upgrades, perks and journal v10 validation. Run `CHECK=cafe` for a fresh kitchen through tasting, harvest, three orders, hat, awning and reload; `FLAT=1 CHECK=cafe` also exercises nine viewport sizes. `FLAT=1 CHECK=cafe-pair` checks shared layers, host-only spending and both books after a host exit.

## The Skywilds · v2.0.0

Tap **Skywilds** from your village. No building, ticket, fuel or profile reset is needed. Fly the village you decorated, not a different save. The flight starts at Bellspire or the last island where you completed a beacon. Close the sky and return at any time in the current session. Reopening the game returns you to the last lit checkpoint with all collected rings, letters, bonds, outfits and records. Positions and unfinished puzzles are not saved.

### Flight and beacons

- Drag anywhere, use the stick, tap a point in open sky, or steer with WASD / arrows. Choose a flag under **Map** (M). **Fly trail** (E) follows that island’s remaining gold rings automatically. Steer to interrupt it. Each of the 18 rings awards a regional material once. Day, dusk and night are local views; Bellspire’s ending adds the aurora.
- Get all three rings on one trail and fly to its island. **Tune beacon** (E) opens nine stars. Light every star: a press changes the chosen star and its side (+) or diagonal (×) neighbors. Hints (H) show the next press on a shortest route from here. Number keys 1–9 go from top left to bottom right. Reset restores the starting pattern. First light gives two pearls and a dragon, first par gives a silk. Each cleared outer island speeds up flight. Bring all six lights back to Bellspire for the last board, five pearls and the ending. Free flight and improved records remain available.
- **Play together → Build bridge → Skywilds**. Each player steers and collects their own rings. Tune the same island together and take at least one press each before the final light. Only participating pilots receive personal rewards. The server commits both saves together. A departed pilot loses contribution credit; the other keeps the current pattern. Replacements must gather their own rings and participate. Without a bridge, the two pilots cannot see or join each other’s flight.

### The log

- **Log → Dragon roost.** Visit a dragon, call it to fly with you or let it rest. It does not displace your companion, passenger or spirit. Each of the 18 gifts uses a real village supply, adds a heart and a little cruise speed, and earns a star biscuit. A fully bonded dragon wears a golden crest. The first hatchling follows you automatically. You can also tap your dragon at home.
- **Morrow’s lost mail.** Use the clues in Log, look for the red envelopes on the chart, then steer off the gold paths to the balloons. Six letters carry six actual kitchen treats. Read the letters again in Log. Find all six for Love letters wings.
- **Wings & keepsakes** holds Daybreak, Wild rose, Kingfisher, Nightfall, Whalesong and Love letters. Wear the Cloud pilot hat after three beacons. First horizon dye requires Bellspire. Dragon opal requires every heart. Cosmetic choices never change handling.

### Extending and testing the sky

Journal v11 adds `air`. Keep ring indices, island IDs, past beacon patterns and gift sequences stable. `content/sky.js` and `content/lost.js` hold the campaign; `core/airspace.js` and `core/sun.js` implement shared flight physics and star boards. `core/sky.js` owns proximity, participation and receipts; `core/roost.js` validates and upgrades the ledger. `soar` reuses the bounded movement packet and local prediction journal, not the resource update path. Never accept client positions, timers or credit. `client/helm.js` supplies one projection to the camera, controls and fallback. The WebGL stage reuses village models and the current renderer. No additional canvas per island.

`CHECK=sky` covers a first night route, reset, hatch, feeding, wing and restore. `FLAT=1 CHECK=sky-fit` exercises nine sizes. `CHECK=sky-motion` checks a live keypress, rendered movement and stop. `FLAT=1 CHECK=sky-mail` verifies stick cancellation, manual mail pickup and restore. `FLAT=1 CHECK=sky-tour` checks every beacon, outfit and ending from a fresh profile via visible hints. `FLAT=1 CHECK=sky-pair` checks two pilots, shared credit, interrupted duet and independent reloads. Keep `CHECK=crew`, `CHECK=scout` and older journal fixtures when changing transport.

## Cottage Lights · v2.1.0

### Come inside

Tap **Cottage** on the village screen or tap the cottage on Puddle. **Build** still handles the village outside. Each home starts with a bookcase, quilt sofa, potted fern, reading lamp and Puddle plush. The window follows your destination. The kitten on the rug can wave, nap or hold cocoa. Your current pet and hatchling visit too. In 3D, **Photo** (`P`) saves a 1250 × 950 PNG to your device without the controls, room details or an upload. Illustrated mode has the same activities and rewards, but no 3D photo.

**Arrange** (`A`): pick a piece or the storage option, then tap one of six spots or use the number keys outside the selection menu. Preview the change and press **Save**. Moving swaps two pieces. Bringing a piece from storage returns any occupant to the cupboard. **Cancel**, **Done** or leaving the room without saving discards a preview. **Craft** makes eleven more pieces from the supplies you gather outside. A recipe is paid just once per home.

**Scrapbook** tells you which two pieces belong together. Place them on adjacent spots, including 6 and 1, then switch between day and night (`L`) and save the memory in the book. For your first one, put the lamp in spot 6 at night, next to the bookcase at 1. Each new story pays one pearl and one star biscuit. Memories unlock Berry milk, Sea glass and Starry plum at 1, 3 and 6. All eight earn the Patchwork quilt shell under Build → Shell dyes.

**Play together**: create and join the same caravan, build the bridge, then have one player tap **Visit** in the cottage. The other stays home. Both can choose poses; only the keeper redecorates. The visitor can spend a carrot, potato or sunberry to leave a matching toy and earn a pearl once per toy per receiving home. Going back across or disconnecting ends the visit. Layout, lighting, colors, toys, crafts and stories persist; poses and previews do not.

### Extend and verify

Journal v12 adds `nook` to v11 flight journals. Keep the clockwise spot order, story IDs and piece IDs stable. Define pieces and stories in `content/nook.js`, furniture shapes in `client/scene/furnishings.js` and window scenery in `client/scene/parlor.js`. The stage and the tap grid share `client/roomframe.js`. Only `core/nook.js` changes the room: revisions reject old edits, bridge IDs scope the gifts and the guest receives no private cupboard or scrapbook. The directory commits both affected journals before publishing.

Run `npm test` then `npm run build` and `CHECK=nook node scripts/play.mjs` for 3D swaps, scrollable crafts, photos, day/night, travel and reload. `FLAT=1 CHECK=nook-fit` runs touch and keyboard paths across portrait, tablet and short landscape sizes. `CHECK=nook-pair` uses a 3D keeper and an illustrated visitor so one WebGL context suffices; `FLAT=1` runs both in illustrated mode. Check `crew` for the shared bridge and `sky` for a returning pilot. Use separate QA outputs and no public `BASE` for disposable saves.

## Bubble Reef · v2.2.0

Open **Reef** from the village or the fishing page. A fresh home can dive immediately. The Little Diver carries either one kitten or two. Choose one of six sites and tap **Dive**. The fish advance one beat per move, not on a timer. Tap an adjacent space, use WASD or press an arrow. Tap the sub or press Space to wait. Swim onto a creature’s current spot or intercept its next step. Arrows show where each one is going. Rocks are impassable.

Each move uses one air. A vent gives five air once. Collect all three friends, then return to the red surface ring. An optional chest contains a relic. **Sonar** (`H`) marks the next step toward a return with the chest if possible, otherwise a safe rescue. Undo (`Z`) restores the exact previous air, catches and patrol phase. Retry (`R`) starts the chart again. Both are free, even at zero air. Closing the sheet keeps the dive in this session. End dive, returning to title or reloading abandons an unfinished solo run.

For two seats, join the same caravan, build a bridge and press **Duo**. The second keeper opens **Reef** and climbs aboard. The wheel changes paws after each rescue. Either keeper can ping sonar. The pilot can pass the wheel (`P`) without spending air. A departure hands the current trip to the survivor alone. Only a successful return saves a result. Both keepers get independent first-clear and first-relic rewards, committed together. Replay for fewer moves, not duplicate payouts.

**Sea album** collects 18 friends and the six pieces of Little North’s story. The first return from a site gives a pearl, and its first treasure gives silk. Complete all sites for Coral sunrise and find all relics for Deep starlight under Shell dyes. Relics also unlock hull paint. The aquarium keeps up to five active residents. Rest, Swim and Feature change the lineup. The featured animal also appears in a displayed Cottage Lights fish tank. Try three lighting schemes and a free feed animation. In WebGL, Photo downloads the tank as a PNG; the illustrated fallback shows the school by name. Nothing is uploaded.

`content/reef.js` defines patrols, sites, species, paints and light. `core/tides.js` replays the position tape; the same step rules power reachability and sonar. `core/diving.js` arbitrates seats, stale turns and departure. `core/reef.js` validates journal v13 and awards discoveries. Keep old site and animal IDs stable. Test first with `npm test`, then build and run `CHECK=reef node scripts/play.mjs` for WebGL, real controls, the album, photo download and restore. Use `FLAT=1` for `CHECK=reef-fit` (nine layouts), `CHECK=reef-tour` (all six charts with visible sonar, two dyes and reload) and `CHECK=reef-pair` (guest invites, shared rescue, second trip after departure). Repeat `nook` for the shared photo path and `crew` for the room lifecycle.

## Operations

[Play on zhnyr.dev](https://zhnyr.dev/shellbound/) · `deploy/nginx.conf` is scoped to this route; `deploy/shellbound.service` binds a room worker to loopback port 17981. `health` returns the installed server version and player count; do not restart occupied rooms for static changes.

1. Build and test from a reviewed revision. Only `dist/` is public. Install its hashed files and licenses into `/var/www/zhnyr.dev/shellbound/` first; replace `index.html` by a same-filesystem rename last. Keep the last entry and hashed assets available for rollback and already open pages.
2. For server changes, stage `core/`, `content/`, `server/`, the package manifests and production-only dependencies (`npm ci --omit=dev --ignore-scripts` in a separate staging directory) in `/opt/shellbound/releases/<revision>/`. Keep each release read-only to the service. Snapshot `/var/lib/shellbound/villages.sqlite` first. Change the `current` symlink atomically when empty. Keep the previous release; roll back the link only with a compatible schema. If the schema changed, test a restore before releasing.
3. Validate nginx before reload. Verify the slash redirect, public headers, `health`, a solo trip and an isolated two-profile trade with reload. Update the handoff and compare the shipped source against the pushed game tree. Never publish QA, dependencies or save files through nginx.
