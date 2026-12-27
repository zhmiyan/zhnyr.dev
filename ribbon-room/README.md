# Ribbon Room

[Play the dress-up game](https://zhnyr.dev/ribbon-room/) · A single-player paper doll and a wardrobe of original illustrated pieces. No account, server process, or external asset requests required.

## Chapter I · A Wish for Two

A short, original sapphic romance. You play a woman getting ready for a date with another woman at the lantern festival. On first play, choose your outfit, then press **Go on a date** to open your invitations. The wardrobe remains available independently. Close an active style card first if the phone header is hidden. The Ribbon Room wordmark replays the opening.

- Choose Rina’s Lantern Walk or Lia’s Night Market. The opening greeting uses your top and dye. Another line references your accessory or, if removed, your bottoms. Tap the outfit portrait to check your snapshot.
- Tap Next, the speaker’s portrait or the dialogue to continue. Choose a response when prompted. The arrow beside the speaker returns one line. With the scene focused, Space, Enter or Right advances and Left rewinds.
- **Invitations** lets you resume the current date or start another one. Accepting another invitation replaces the in-progress date. Each route has three decisions and three possible endings. **Memories** keeps your first outfit and closing line for each discovered ending; **Dress again** returns to your wardrobe.
- The separate local journal `ribbon-room:lanterns:1` stores a validated action history and encoded outfits. A refresh resumes your screen. No accounts, network saves, or changes to existing outfit codes. A shared outfit URL takes priority over the journal screen, but does not replace a date.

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
```

The first two commands require no npm dependencies. Open `dist/index.html` directly or serve the output on loopback. File URL storage depends on the browser. The browser tests use Playwright, take `BASE=https://zhnyr.dev/ribbon-room/` for the public route instead of the file, and accept `CHROMIUM_EXECUTABLE_PATH` for an existing executable and `QA_OUTPUT` for screenshots. Tests use fresh browser profiles.

## Editing

- `core/date.js` reconstructs the current beat from a route, outfit, and past action IDs. Preserve the v1 action sequence or version the journal before adding steps. `client/story.js` and `story.css` handle the chapter, invitations, dialogue and memories. Backgrounds, alternate portraits and a gold ribbon divider use the same embedded asset pipeline as the wardrobe. Chapter typography: Cormorant Garamond (OFL).

- `core/studio.js`: immutable outfit edits, wearable IDs, clue definitions and strict v1 decoding. Keep the rack order and IDs stable for earlier saves. To add a card, add an unused ID with an existing pet icon and three needs, for example `{id:'tour', title:'On tour', icon:'pup', needs:{tops:'moto', bottoms:'denim', scenes:'paris'}}`. The same rules drive the clue buttons, claim and restore checks.
- `client/art.js`: shared scene compositor for stage, thumbnail, prints and lookbook. The six drawings per wearable sheet are three across, two down. Fit art to the existing neckline, waist and knee registration. The grayscale `mask.webp` stacks hair, tops, bottoms and shoes in that order. White accepts skin tone, black dye and middle gray neither. Check a contrasting dye and the darkest tone on mixed outfits, not only matching sets. The Blue hour room is a color variation.
- `client/app.js`, `game.css`, `index.html`: browser controls and responsive layout. The Python packer inlines named inputs into one ES module in dependency order; keep imports on single lines. Deploy only `dist/index.html` and `dist/preview.jpg` at `/var/www/zhnyr.dev/ribbon-room/`. The existing static location serves the game. Include `deploy/ribbon-room.conf` before the site catch-all only to keep the bare path redirect on HTTPS behind the tunnel; validate with `nginx -t` before a graceful reload.
- Original generated illustration sheets and backgrounds, cut and registered for this game. Fraunces and Nunito Latin fonts under OFL; subset of Lucide icons under their bundled licenses. Notices included in the build.
