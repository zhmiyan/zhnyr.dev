# Ribbon Room · v0.5.0

[Play the dress-up game](https://zhnyr.dev/ribbon-room/) · A single-player paper doll and a wardrobe of original illustrated pieces. No account, server process, or external asset requests required.

## The Atelier · v0.5.0

- **Dress** opens Gala and Daywear, with six one-piece looks per page. **Separates** restores the exact top and bottoms you had on, including both dyes. Choosing any top or bottom also takes off a dress. Shuffle stays in the current mode. Hidden pieces never score on a style card or change during a shuffle.
- **New ›** on Tops, Bottoms or Shoes opens the second rack. Choose a separate and press **Match set** to fill in the coordinating pieces. It keeps the chosen dye, hair, accessories, pet and backdrop. It is an explicit outfit change, not a shuffle, and takes one Undo to revert. The classic six outfits also have matches. Open **Scenes → Dates** to pose in six locations from the story.
- The six additional **Style cards** bring the collection to twelve. A clue opens the exact rack page, including day dresses or stars. Rina and Lia notice the visible outfit even when you change only the dress dye.
- **Lookbook**: tap a saved name to edit it, heart a look, or pick Favorites. Save at least three looks to open **Make a photo strip**. Select three in order to print an 1800 × 792 PNG with your outfit names. Names and hearts are private to this browser, not part of shared outfit links.
- **Photo for two → Keep** adds a separate copy to **Lookbook → Postcards**. Keep up to 24 alternate outfits, locations, captions, side arrangements and constellations. Once you change your clothes, open a photo and try **Use current outfit**. Keep the new edition without rewriting the original ending. Open a saved print to see its other side where available or to download it. The album stores validated outfit codes and replay inputs under `ribbon-room:postcards:1`, never a gallery of PNG data. It only lives in the current browser. Download prints you want to keep elsewhere.

## Chapter I · A Wish for Two

A short, original sapphic romance. You play a woman getting ready for a date with another woman at the lantern festival. On first play, choose your outfit, then press **Go on a date** to open your invitations. The wardrobe remains available independently. Close an active style card first if the phone header is hidden. The Ribbon Room wordmark replays the opening.

- Choose Rina’s Lantern Walk or Lia’s Night Market. The opening greeting uses your top and dye. Another line references your accessory or, if removed, your bottoms. Tap the outfit portrait to check your snapshot.
- Tap Next, the speaker’s portrait or the dialogue to continue. Choose a response when prompted. The arrow beside the speaker returns one line. With the scene focused, Space, Enter or Right advances and Left rewinds.
- **Invitations** lets you resume the current date or start another one. Accepting another invitation replaces the in-progress date. Each route has three decisions and three possible endings. **Memories** keeps your first outfit and closing line for each discovered ending; **Dress again** returns to your wardrobe.
- The separate local journal `ribbon-room:lanterns:1` stores a validated action history and encoded outfits. A refresh resumes your screen. No accounts, network saves, or changes to existing outfit codes. A shared outfit URL takes priority over the journal screen, but does not replace a date.

## Chapter II · Two Seats to the Sea

- Finish any festival date and select **Chapter II**. Returning players can open **Go on a date → Chapters** or **My chapters** on the title screen, then open a festival memory to continue that particular evening. Choosing a new date replaces the active conversation, not the archive. Each ending keeps its first saved version.
- Dress again, then **Board train**. Your date recognizes that first outfit, even a different dye on the same top. **Trip info** takes you straight to the new flower clips under **Extras → Flowers** or lets you change plans. The six original extras are still under **Bows**.
- Share the window seat or sit opposite her. Each earlier ending brings a different conversation onto the train. On the florist’s cart, choose a center flower, left and right blooms in order, then tap any position to revise. Repeats are allowed. Look for her favorite, or match your clip to open a special response. Every arrangement can finish the trip. There are four coast endings per woman in addition to the three festival endings per woman.
- Use **Log** during a date to review and rewind. **Skip read** only appears on previously advanced lines and always stops at choices, the flower cart, changed dialogue and endings. Recent read lines use `ribbon-room:read:1` on this browser.
- The camera at a festival ending and **Photo** at a seaside ending open a print with both women and your pet, if worn. Pick the backdrop, swap sides and caption the front. Tap **Read her note** on a seaside print to turn it over. **Save PNG** saves the face you’re viewing. The custom caption stays in the editor only. Reopen the original outfit and pin from either chapter in Memories.

See [design notes and sources](DESIGN.md) for the research behind these interactions.

## Chapter III · A Sky of Our Own

- Choose **Chapter III** after a coast ending. If you have a previous save, open **Go on a date → Chapters → II · Coast** (or **My chapters** on the opening screen), choose an earned memory, and tap **Chapter III**. Your train gift, your relationship and your choice of partner carry over from that night.
- On the evening of the planetarium visit, choose **Star clips → Try on stars** in the dressing room, or cycle through **Extras** from Bows to Flowers to Stars. The six celestial clips have distinct lights. Dye an accessory to change the color of the projection, or leave it off for warm white starlight. Pick **Meet her** to go.
- Take the keys, choose who gets to see the show and follow the conversation. At the projector, select three to eight different stars in order, give the constellation a name, and tap **Light the dome**. Use **Undo**, **Clear** or tap a selected point to edit it. Choose **Close loop** or return to the first point to close the shape. Keyboard users can Tab to each star and activate it with Space or Enter. The unfinished map resumes after refresh if browser storage is available.
- **Redraw** returns to the same map. Your pattern affects what you can say on the roof. Each woman has four possible endings here. The **III · Stars** archive keeps the first version of each ending. Use **Photo → Star chart & note** to turn your print over. Download each side of a favorite variation before replaying. Your constellation name stays in the local story journal, saved postcards and prints, not in outfit links.

## Dressing room

- Tap a category, then a piece. Dye is specific to that item and returns to the original color when you swap it. Hair includes the skin palette. Use **Remove** on Extras or Pets to go without. **Lock** keeps the selected rack intact on shuffle. The top controls undo, redo and restore the opening look.
- Pick a **Style Card**. Tap a clue to open its rack, wear all three requested pieces, then claim the stamp. The winning outfit stays on the card. An ✕ leaves the challenge without removing the outfit.
- **Save look** adds up to 36 distinct outfits to the **Lookbook** in this browser. Reopen one with Wear. Deletion requires confirmation. The current fitting, locks and stamps also use local storage (`ribbon-room:1`); undo history is in memory only. With storage disabled use **Photo** for a keepsake.
- **Photo** exports a square 1080px PNG or a link containing only the outfit in the URL fragment. The receiver can preview then try on a copy. It is not a synchronized wardrobe. For example: [blue kitty look](https://zhnyr.dev/ribbon-room/#v1.peach.curls~sky.kitty.tulle.ballet.ears.hex.moon).

## Development

From this folder with Node 22+ and Python 3:

```sh
npm test
npm run build
npm ci --ignore-scripts
npx playwright install chromium
npm run test:browser
npm run test:story
npm run test:sea
npm run test:stars
npm run test:atelier
# Optional upgrade test: use the preceding packed release, not the candidate twice.
PRIOR=/absolute/path/to/previous/index.html npm run test:upgrade
```

The first two commands require no npm dependencies. Open `dist/index.html` directly or serve the output on loopback. File URL storage depends on the browser. The browser tests use Playwright, take `BASE=https://zhnyr.dev/ribbon-room/` for the public route instead of the file, and accept `CHROMIUM_EXECUTABLE_PATH` for an existing executable and `QA_OUTPUT` for screenshots. Tests use fresh browser profiles.

## Editing

- The packer reads the displayed version from `package.json`. `npm run test:atelier` covers outfit changes, try-on, stamps, the lookbook and photo copies. With `BASE` set to the canonical game and `SHELF` to the homepage, it also checks public navigation. `test:upgrade` uses an isolated loopback origin with a real look, style stamp, first ending and suspended second route. `test:stars` has its own older upgrade path for pre-III builds only.
- The outfit URL remains byte-identical v1 for separates. A dress adds one required eighth field under v2 and retains the underlying separates so they can be restored. Keep slot order stable. Parallel indices in the top, bottom and shoe sheets define matched trios. `client/album.js` controls the lookbook and strip maker. Never insert a user caption as HTML.
- `tailor`, `pleats`, `steps`, `gala` and `day` use the secondary `weave` mask, stacked in that order. Both 320 × 256 dress pages have the thigh registration built in; draw the shoes underneath and the hair above. The second scene page crops existing story backdrops. Preserve the original atlas and mask for saved looks.

- `core/stars.js` defines the planetarium routes, celestial lights, safe chart tokens and notes. The action journal accepts at most three related dates. A Chapter III run must be backed by a completed Chapter II and I from the same woman. `client/observatory.js` shares one point layout between the interactive slide, projected map and printed cards. Night portraits use 4/5, with matching chibis. The archived run is the source of truth, not the current wardrobe.
- For a local compatibility check set `BASE` to a loopback URL and pass `PRIOR` and `CANDIDATE` as absolute paths to the previous and new packed HTML files. `npm run test:stars` serves the builds via Playwright request interception on that origin, earns both earlier dates using the UI and checks their recorded data before entering the new one. `QUICK=1` runs the desktop path only. Omit the file overrides for actual HTTPS tests.

- `core/coast.js`: train encounters, flower order, reactions, second endings and postcard text. `core/date.js` checks the original festival run before restoring a trip. Never recover a second chapter from a display name, outfit or ending label alone. `scripts/sea.mjs` tests this through actual play. The partner sprites are keyed by the original save IDs; alternate train looks are poses 2 and 3. `client/art.js` shares the flower compositor between the editing table, portrait and printed photo. Keep the Caveat OFL notice with the local handwriting font.
- `core/date.js` reconstructs the current beat from a route, outfit, and past action IDs. Preserve the v1 action sequence or version the journal before adding steps. `client/story.js` and `story.css` handle the chapter, invitations, dialogue and memories. Backgrounds, alternate portraits and a gold ribbon divider use the same embedded asset pipeline as the wardrobe. Chapter typography: Cormorant Garamond (OFL).

- `core/studio.js`: immutable outfit edits, wearable IDs, clue definitions and strict v1 decoding. Keep the rack order and IDs stable for earlier saves. To add a card, add an unused ID with an existing pet icon and three needs, for example `{id:'tour', title:'On tour', icon:'pup', needs:{tops:'moto', bottoms:'denim', scenes:'paris'}}`. The same rules drive the clue buttons, claim and restore checks.
- `client/art.js`: shared scene compositor for stage, thumbnail, prints and lookbook. The six drawings per wearable sheet are three across, two down. Fit art to the existing neckline, waist and knee registration. The grayscale `mask.webp` stacks hair, tops, bottoms and shoes in that order. White accepts skin tone, black dye and middle gray neither. Check a contrasting dye and the darkest tone on mixed outfits, not only matching sets. The Blue hour room is a color variation.
- `client/app.js`, `game.css`, `index.html`: browser controls and responsive layout. The Python packer inlines named inputs into one ES module in dependency order; keep imports on single lines. Deploy only `dist/index.html` and `dist/preview.jpg` at `/var/www/zhnyr.dev/ribbon-room/`. The existing static location serves the game. Include `deploy/ribbon-room.conf` before the site catch-all only to keep the bare path redirect on HTTPS behind the tunnel; validate with `nginx -t` before a graceful reload.
- Original generated illustration sheets and backgrounds, cut and registered for this game. Fraunces and Nunito Latin fonts under OFL; subset of Lucide icons under their bundled licenses. Notices included in the build.
