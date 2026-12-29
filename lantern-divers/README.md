# Lantern Divers · Tideglass Harbor

**v1.8.0 · Foxfire** (browser release)

## Foxfire · guide Nori home

Choose **Foxfire** on shore for a solo dive. With friends, create and launch a crew first. Between requests each player chooses **Map → Foxfire → Follow Nori**. The tidefox is waiting east of the pier. Hold **G** or the compass to swim. Release to stop. You can also steer yourself.

1. At Nori’s cove, press **F** or tap **Call**. Nori follows the person who called her.
2. Swim to Cinder, Rainbell and First Moon. When Nori and her guide reach the ring, anyone inside can press **F** or tap **Light**. Every pulse in reach lights the shrine. Aim for the gold window for a star. You can wait for the next window without losing the light.
3. For a relay, let a different diver light the shrine. Nori goes with that diver next. If the leader recalls or leaves, call Nori at the last light. A request takes priority. You can still get her back after handing it in.
4. Open **Keepsake** or **Map → Foxfire** to save a print of the trip. Once ashore, choose **Pocket Reef → Friends → Nori → Add to reef**. She can visit a friend too. The print and resident are local to your browser. A visit doesn't unlock Nori.

The room supplies positions and accepted beacon times. Clients use those observations to track the escort, not new room commands or changes to pearls. The latest completed print and best gold result persist; an unfinished escort belongs to its boat. `npm run test:fox` checks solo recovery and the real print and `npm run test:fox-crew` checks two independent divers trading the lead.

## Pocket Reef · a little cove on shore

Open **Pocket Reef** below Open crews. Tap the water to call Marigold and Peach over. In **Friends**, pick a portrait to see how to meet that animal, invite it in or let it rest. You can keep one to six swimming. The original side trips and journal still count: you don’t have to repeat a finished trip to meet its animal on the same browser.

- **Feed friends:** memorize the snacks left to right, choose **Hide & serve**, then tap the matching snacks or use 1, 2 and 3. Each of the three orders gets a little longer. A peek or a mistake costs that order’s star, but you can always finish and meet Miso. Three stars in one supper unlock Aurora lighting. Nobody goes hungry while you’re away.
- **Decor:** pick a piece, then tap or drag on the sand. With the tank focused you can also press Enter to place it and use the arrows to move it. Undo reverses the last placement. Daylight and Moonrise are available immediately.
- **Share:** save a 1600 × 1000 PNG or send a visit link. The recipient can pick one of their own residents to join the picture and copy a return link. Keep one visit on this browser and reopen it from Share. Links contain only a snapshot of the art, not a room, journal, scores, photos or a live connection. A visit never replaces your reef or unlocks a guest at home.

For a direct link to your own lagoon, open [Pocket Reef](https://zhnyr.dev/lantern-divers/#pocket). Use `npm run test:pocket` and `npm run test:pocket-access` with the local test server running for two separate profiles, touch rotation, a supper retry and a perfect run, return visits, decor placement and a real download. `npm run test:pilot` also checks an earned turtle after a bell delivery and reload. Use `POCKET_TRIP=1 npm run test:twins` to launch from the locked moth portrait and invite it back to the lagoon after the expedition.

## Twin Lights · wake the moon moth

Choose **Twin Lights** on shore to play solo. For a duet, one player creates a crew and the others join the same boat. Launch together and each use **Map → Twin Lights → Follow Twin Lights** between harbor requests. No equipment or chapter unlock is required.

- Hold the compass or **G** to swim; release to stop. The compass assigns opposite lanterns to partners. Try either side first. Within 2.65 m, tap **Light** or press **F** to pulse. A second pulse at the same post does not count.
- Two lit lanterns open an arch. Swim into its glowing center to cross. Anyone can cross for the crew. Light Daybreak, Saltglass and Vesper this way. Two **different** divers lighting a pair earn a duet star. There’s no timer: one person can do both sides, including after a disconnect.
- Switching routes or taking a request leaves the lights intact for that boat. Air detours still take priority. A new boat means a fresh flight. After the third arch, open **Flight card** or **Map → Twin Lights**. Save a PNG of the most recent flight with each player’s seat number, and turn the moon moth companion on or off. The last card, completion count, best duet tally and moth setting live in this browser (`lantern-divers/twin-lights-v1`). These are not pearl awards or server equipment.
- `shared/twins.js` derives the shared route from ordered room signals and positions. `client/skyloom.js` renders the lanterns, bridges and moth; `client/twin-ui.js` renders map progress and the flight card. Run `npm run test:twins` and `npm run test:twins-crew` through the normal browser test harness.


## Start here

Choose **Dive solo** to play the first chapter now, or have one friend **Create crew**. Everyone else selects **Join** under the same boat name before the host launches. Start with **Take request** at the gold ring. In a crew, only one person needs to accept.

- Follow the numbered compass. Hold **G** or press and hold the compass when offered to swim along the marked route, including turns and depth. Release to stop. Manual movement takes over. The guide stops at a pickup or delivery; it never takes a request or spends pearls. For manual swimming, tap the compass or press **R** to aim, then push the stick up or hold **W**. In level mode use **Dive / Up** or **C / Space** to change depth.
- Use **E** or the gold action to recover the bell within 2 m. Bring it back to the gold ring and hand it in. The carrier delivers. Others can signal home with **Pulse**. Fit the Amber lens in the workshop with your three pearls, then take the next request.
- **Map → Course** shows the current step and a button that faces the marker. Choose **Back to story** there to clear a side pin. Use the numbered dots or Meet rows to find a crewmate. Optional solo trips start on shore. For co-op coral, both divers open Map → Bloomtide between requests.
- **How to play** on shore, **Logbook → Controls & help** or **?** explains the controls. Choose optional extra keyboard keys there. Original controls still work. Logbook also shows the latest results for this dive. The shore recap is only a local reminder of the last confirmed chapter progress. The server owns your journal, lenses and pearls.
- Run `npm run test:pilot` and `npm run test:pilot-crew` with BASE pointing to an isolated instance for the guided chapter and a two-player hand-in with the other map open.

## Bloomtide · bring the reef to life

Choose **Bloomtide** on shore for a solo swim, or launch a crew and open **Map → Bloomtide**. Open the same layer on both devices to see relay directions. Pick a garden between requests; any leg can be replayed, even when two divers have different gardens in bloom.

- Aim with **R** or the compass. Swim to **Sun Cup** until **Gather** lights up. Pulse with **F** or the button within 3.4 m. Follow the colored sparks to **Emberlace** and swim within 2.5 m of its heart to plant them automatically. No time limit. The pollen lasts beyond the sonar flash.
- The first two gardens are also sources. Pulse at Emberlace to start the trip to **Moon Bells**. Pulse at Moon Bells to carry the final light to **Dawn Fan**. Bring all three back to life to unlock **Sea sparks**. Switch your firefly halo off or on in the map.
- One pollen trail travels with the crew. To take over, come within 3.4 m of the carrier in clear water and press **Take pollen**. Everyone aboard sees and keeps the restored garden. Recalling, losing the carrier or starting a harbor request drops unplanted pollen. Recollect it at the source. Gardens and the spark setting are browser-local (`lantern-divers/bloomtide-v1`); the server still decides movement, crew beacons, pearls and story progress.
- On any map layer, tap a **Meet** row for a bearing to your buddy. Their distance and remaining air are live. Your previous route resumes when you meet, stop following or they leave. Low air always overrides a meetup. An explicit new destination cancels a manual air detour, not an emergency.


## Starfall · midnight skiff

Choose **Starfall** on shore, or **Logbook → Play Starfall** while breathing at the mooring between requests. In a crew, a new shared request puts your tide on hold, even mid-streak. Finish the request and return to the mooring on the same dive. If you handed in a keepsake underwater, close the logbook and hold **Up** or **Space** to surface first. Choose **Logbook → Resume Starfall**, then **Resume** to keep your stars, score and pulse charge. Leaving the dive or choosing **Back to dive** in the skiff ends the round. No pearls or equipment are required. Catch the next star by steering to the gold ripple. Watch where it will land, especially when the wind picks up. Beat all three tides to collect Rose, Seafoam and Iris. Pick a glow in the logbook; it changes your own lamp and the ordinary guiding lights, not the strength of the crew lantern.

- Tap the water, drag, or move one lane with A/D or the arrow keys. **Pulse** (F) briefly widens your catch. Chains earn bonus points. **P** pauses or resumes. Escape pauses a run; Escape again or **Back to dive** leaves. Losing focus pauses the skiff.
- Choose **Calm pace** before you cast off for slower stars and a wider catch. The same colors are available. Local bests, colors and pace stay under `lantern-divers/starfall-v1`. Your journal and crew rewards are separate.
- `npm run test:stars` plays through using visible landing marks. It covers keyboard, pointer, portrait-to-landscape touch, replay, save restoration, and an ordinary bell request.


- `npm run test:helm` checks the Map shortcut down to 320 px wide, and that a quick pulse followed immediately by an interaction sends both actions without doubling a pickup.

## Ghost Nets · the kite ray nursery

Pick **Ghost Nets** on shore or **Map → Ghost Nets** on a solo or crew dive between requests. Three pups are stuck in drifting fishing lines. Pick any spring, tap the compass (R) to face the next turn and swim into the bubbles. The air pocket refills your supply while you work.

- **Rescue** (E) opens a real rope puzzle. Swap two bottom floats by tapping, dragging or pressing their left-to-right position keys (1–6). The top row stays fixed. Free the ray once every strand runs straight. Hint shows a helpful pair. Undo and Reset are free; backing out keeps your arrangement for this dive.
- A crewmate can **Pulse** within 4 m of the spring. While that beacon shines, **Use crew pull** swaps a helpful pair for you once per board. It counts as one move. The last swap is yours. Each diver keeps an individual rescue book; helping does not award someone else’s rescue.
- Each new rescue brings that pup alongside. Switch companions or choose Off on the rescue map. Revisit a cleared net to practise. Match par at all three to unlock golden wing tips. Rescues, best scores and companions stay in this browser under `lantern-divers/ghost-nets-v1`, separate from banked pearls and journal progress.
- `npm run test:nets` runs all three sites, rope controls, reload and the handoff to Whalesong. `npm run test:nets-crew` uses independent browser profiles, real beacons and touch emulation in both orientations.

**Air detour:** tap the air gauge or press **H** while submerged. The compass points to a refill; tap again to cancel. Reaching air returns you to your original destination without discarding a request or a personal pin. Below 25% the emergency bearing takes priority and cannot be dismissed.

## The first chapter

First dive: choose **Dive solo**, take Mina’s request with **E** and face the compass with **R**. Swim with **W** until you can recover the bell. Face the compass again, then take the bell to the golden ring. On a phone, tap the compass and push the swim stick forward. The little trail of lights marks one clear leg of the course at a time. Turn it off in Logbook. At the pier, each returned keepsake lights another lantern. A wildlife pin can be cleared under Field guide.

[Play](https://zhnyr.dev/lantern-divers/) · [Adding content and changing saves](docs/expansion.md) · [Operating and backing up the game](docs/operations.md)

A third-person 3D browser diving RPG. The lobby uses an illustrated harbor postcard; live WebGL loads when you choose a voyage, and drawing pauses when you return to shore. Sustained slow frames reduce only the render resolution; simulation and input coordinates stay unchanged. In Chapter I, return three villagers’ lost keepsakes: the ferry bell, tide compass and glass star chart. Fit the Amber and Moon lenses at the mooring to illuminate deeper landmarks. The water surface and air pockets replenish air. Exhausting it or recalling to the dock resets your position and any unreturned cargo, **not** banked rewards. Once the chapter is complete, you can still explore and help other divers.

**Solo** launches immediately. For a **crew**, create a public boat; others open the same page and click Join before the host launches with 2–4 divers. Everyone sees the same request and carrier, can signal an air pocket, and benefits from the strongest lens aboard. The carrier must bring the object back. Each eligible guest gets its reward once. If a carrier disconnects, the object returns to its site; remaining divers keep their expedition. Empty boats close.

## Homecoming · the Night Ferry

With the bell, compass and chart returned, choose **Guide Night Ferry** at the mooring or open **Logbook → Night Ferry** between requests. The pilot's route runs from the outer star to the east needle and back to the bell. Each lamp appears as a halo in the water and a star on the chart.

- Swim within **6 m** in clear water. Pulse (**F** or **Light**) and pass into the bright halo within **8 seconds**. Missed it? Pulse again. A crewmate can send the pulse or swim through. Everyone following the same leg can advance. Accepting another request pauses the crossing.
- Return to the dock and choose **Ring the bell** to bring the night ferry home. Close the view with Escape or **Back to dive**. You can revisit the ending from Logbook at the mooring, sail again, or start the Starwake time trial. Camera and other routes are separate; pause the crossing in Logbook to switch.
- Completed lamps on your first crossing and the arrival are stored in this browser (`lantern-divers/crossing-v1`); an unfinished glow expires and does not survive recall, a pause or disconnect. This never spends or awards pearls. The original server journal still decides whether the chapter is complete.

## Afterglow · night photography

Choose **Afterglow** on shore to take the first assignment. In any ordinary solo or crew dive, take out your **Camera** (`V`) and use **Album** (`B`) to pick a subject. Track between requests. Tap the compass (`R`) to aim, swim to about 4 m and stop. If it reads “Clear passage”, swim to the turn and aim again. Stowing the camera ends the photo course and brings back the normal action button.

- **Snap** (`E` or left click while steering) takes the photo. Zoom (`Z`) changes the actual lens. Read the live distance beside the stars. You slow down on a direct approach to a tracked animal, and a new assignment starts at 1×. A visible subject within 7 m earns a star. Center it at a good size for two. For three, use **Pulse** (`F`) in clear water within 6 m and catch its glowing pose before the beacon fades. A crewmate can light the scene for you. The shutter and album are yours alone.
- Three different portraits reveal a fourth subject. Photograph all four to unlock the **aurora wake**. Stow the camera and swim to see it. You can switch it off in the album. Low air or recall puts the camera away. The dive continues while you read.
- The album keeps the best rating per subject and one rolling postcard. **Protect** keeps a portrait when another shot ties its rating; the retake becomes the postcard. A higher score replaces even a protected portrait. Unprotected ties still replace the original. Choose **Download postcard** for a framed print or **Original JPEG** for the exact saved image without re-encoding. The camera only reads game pixels. Nothing is uploaded. Photos and the wake live in this browser, separately from server journals. If storage is unavailable, download your pictures before leaving the tab.

## Whalesong · an optional voyage

Choose **Whalesong** on shore to begin or continue solo. To play together, create or join a crew, launch and choose **Map** (`M`, also in Logbook) between requests. Each diver can pick a different pin. The chart shows the crew, the dock, air pockets and your next bearing. Clear the pin to resume normal commissions. Opening the map releases the mouse but does not pause air use.

- Follow the compass to the **Rose Organ**, **Kelp Harp** and **Nightglass** in any order. Use `R` (or tap the compass) to face the next bearing, then swim. Pulse with `F` or tap **Record** within 3 m in clear water. A real beacon shares that call with everyone currently aboard. You can revisit a recorded site to help a friend.
- Once you have the three calls, surface at the **Moonwell** on the northern edge. Choose **Answer song**. Watch the keys light up, then repeat the phrase with `1`, `2`, `3` or the on-screen keys. **Hear again** replays it. **Show notes** works even with sound off. There is no time limit at the surface. A miss only resets the current phrase. Each diver answers individually.
- Finish all three verses to unlock **Pip**, a little moonwhale who swims alongside you. Two longer encores unlock Peach and Eclipse. Pick a color or switch Pip off on the map. Recordings, completed verses and Pip are local to this browser (`lantern-divers/whalesong-v1`), separate from the field guide and server journal. No pearls or upgraded lens required.

## Lanternsong

- **F / Pulse** sends a crew beacon. Between requests it can also point you to an uncharted animal. Swim within 3.4 m with an unobstructed view and pulse again to record it for everyone aboard. Look in **Logbook → Field guide** to track or unpin a habitat. A quest takes priority over a habitat, and below 25% air the compass temporarily points to air instead.
- **Starwake** unlocks at the solo mooring after all three returns. Swim to start the clock, light seven gates in order and finish at the dock. Recall or running out of air ends the attempt. Use **Logbook → Stop Starwake** to go back to exploring. The clock uses server snapshots; this is a personal challenge, not a competitive ranking.
- Sound can be muted on shore or in the logbook. Field notes, best time, mouse sensitivity and sound preference are stored in this browser only, separate from the guest journal. No additional currency, server commands, or save migration.

**Dive view:** the water fills the browser viewport in portrait, landscape and desktop. The compass label faces your objective. The gold action appears in reach; everything else (quest clues, workshop, crew tools and leaving the voyage) lives in **Logbook**. Opening the log stops your controls, not the shared simulation. On browsers with native fullscreen support, **Logbook → Fullscreen** enters fullscreen and **Exit fullscreen** returns to the window; shore restores normal browser mode.

**Controls:** Click open water once for native mouse look. The pointer disappears and a small aim dot appears. No button hold is needed; the first click never uses an action. Esc, focus loss and the logbook release the cursor. Click the water to resume. Drag to look or use the arrows if the browser denies capture. Touch never requests mouse capture.

- **W/S** follow your view forward/backward. **A/D** strafe horizontally. **Shift** swims fast, up to the normal server speed cap. **Space** rises, **C** or **Q** dives. Manual depth takes priority over camera pitch. Turn off **Logbook → Swim where I look** to keep a level course. The browser saves this setting and mouse sensitivity.
- **E** or left click while steering uses the gold action; **F** or right click while steering pulses the lantern. **J** toggles the logbook. **R** faces the marker, so you can hold W to swim toward it. Use R again at a bend.
- Touch: left stick to swim, drag the water to steer, Up/Dive for depth, compass to face the marker. Keep one thumb on the stick and tap Chart, the compass or the gold action with the other. The center dead zone prevents drift; push to the rim for full speed. Requires WebGL 2 and first-party cookies.

**Save boundary:** completed requests, pearls and fitted lenses are stored server-side. An opaque, HTTP-only guest cookie reconnects this browser to its logbook. No account or cross-device recovery yet. Clearing the cookie loses access. Active room state and unbanked finds are intentionally transient.

## Run and verify

Node 24+ (built-in `node:sqlite`), `npm ci --ignore-scripts`, `npm test`, `npm start`. Open `http://127.0.0.1:17951/`; by default the database is `.local/voyages.sqlite`. Separate browser profiles represent separate divers; a guest may participate in only one active dive at once.

For visual/interaction QA: `npx playwright install chromium --only-shell`, then `npm run test:browser` against a running game. `npm run test:survey` follows the compass, charts each animal while the swim stick is held, and checks the notes after a reload. `npm run test:mouse` checks actual pointer lock, button-free steering, release and menu focus, and drag fallback when permission is denied. `CHROMIUM_EXECUTABLE_PATH` optionally selects a full Chromium-family browser (useful if the headless shell sends synthetic recentering movements during lock). `BASE` selects the game URL; `QA_OUTPUT` saves screenshots. The playthrough uses normal keyboard, pointer and touch controls, completes all three quests, brings the Night Ferry home, reloads the saved journal, replays the arrival, performs a cooperative recovery and checks that a first-time bellkeeper can light a veteran’s route. It checks the actual canvas area, thumb targets, opening/dismissing the log, and rotating a phone mid-dive without losing its boat. Mobile and tablet tests are Chromium emulations, not physical Safari certification.

On a CPU-only test host, `QA_DPR=0.65 npm run test:browser` reduces drawing buffer demand for the full playthrough without changing the CSS viewport, touch targets or quest assertions. Default pixel ratio is 1. The map and logbook keep a still backdrop, but air and crew positions remain live. The concert still animates.

Focused browser checks against a running game:

- `npm run test:reentry` leaves and rejoins solo dives on the same page, checks changing and clearing a course, and compares WebGL buffer and vertex array counts after warm-up.
- `npm run test:photo` uses the camera through a full night route, checks the saved frames, downloads a postcard and returns to normal quests.
- `npm run test:photo-crew` takes a crew-lit photo on an emulated phone and checks separate albums after rotating and leaving the boat.
- `npm run test:song` follows the instruments with normal swimming controls, retries a missed note, switches from clicking the keys to playing by number, completes the concert and verifies the companion settings after a reload.
- `npm run test:song-crew` uses two separate profiles. It verifies independent map pins, shared recordings, two-thumb input, host departure and resuming the missing call from a tab that was open before either discovery. Use a local test server by default; a crew in the live game is public.

## Code map

- `shared/afterglow.js` defines subjects, beacon range, composition and bounded photo storage. `client/viewfinder.js` copies a rendered frame on demand. `client/album.js` handles the prints. `client/flashfin.js` and `client/nightreef.js` build the animals and their gardens.

- `shared/bloom.js` derives a pollen relay from room events. `client/gardens.js` renders the gardens and moving sparks. `client/bloom-ui.js` supplies the garden and buddy map controls. `npm run test:bloom` and `npm run test:bloom-crew` use normal browser controls to test both journeys.
- `shared/starfall.js` owns the star shower and unlocks. `client/star-ui.js` handles controls, `client/skiff.js` the 3D pilot and the night sky shared with the ferry. `shared/nets.js` owns the tangled permutations, buddy help and rescue records; `client/net-ui.js` and `client/kites.js` are the rope board and the kite rays.
- `shared/notebook.js` refreshes browser notes and rewards when joining a boat. Idle tabs also follow changes on shore. A private tab can play without storage, but its in-memory discoveries cannot travel to another tab.
- `content/soundings.js` defines the sites, motifs and coat colors. `shared/whalesong.js` handles recordings and verse checkpoints. `client/chart.js` draws the map, `song-ui.js` runs playback and input, and `sanctuary.js` renders the instruments and moonwhales.

- `content/tideglass.js` — authored district data, measured in metres. `shared/world.js` validates it and shares collision, line-of-sight, depth and air-pocket rules with clients.
- `domain/progress.js`, `expedition.js` — journal version, rewards and upgrades, runtime mission and crew state. No sockets, SQLite, Three.js or DOM in the rules.
- `server/store.js` — SQLite boundary and atomic crew rewards. `fleet.js` binds seats to sockets, simulates movement and fans out snapshots. `app.js` handles same-origin sessions, HTTP allowlist, cookie policy and the waiting-crew directory.
- `client/scene.js`, `scenery.js`, `reef.js`, `models.js` — perspective camera, interpolated actors, batched village/wreck/reef art and lighting. `input.js` combines desktop and touch movement; `look.js` owns camera gestures, pointer lock and sensitivity. `shared/navigation.js` handles clearance and camera limits; `shared/lantern.js` tracks sonar and the gate course; `sound.js` synthesizes the soundscape. `hud.js` handles bearings and contextual actions; `dive.css` and `logbook.js` keep the full-viewport play surface independent of the shore menu; `main.js` handles connection lifecycle.
