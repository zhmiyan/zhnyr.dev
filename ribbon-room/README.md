# Ribbon Room

[Play the dress-up game](https://zhnyr.dev/ribbon-room/) · A single-player paper doll and a wardrobe of original illustrated pieces. No account, server process, or external asset requests required.

## Playing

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
```

The first two commands require no npm dependencies. Open `dist/index.html` directly or serve the output on loopback. File URL storage depends on the browser. The last test uses Playwright, takes `BASE=https://zhnyr.dev/ribbon-room/` for the public route instead of the file, and accepts `CHROMIUM_EXECUTABLE_PATH` for an existing executable and `QA_OUTPUT` for screenshots. Tests use fresh browser profiles.

## Editing

- `core/studio.js`: immutable outfit edits, wearable IDs, clue definitions and strict v1 decoding. Keep the rack order and IDs stable for earlier saves. To add a card, add an unused ID with an existing pet icon and three needs, for example `{id:'tour', title:'On tour', icon:'pup', needs:{tops:'moto', bottoms:'denim', scenes:'paris'}}`. The same rules drive the clue buttons, claim and restore checks.
- `client/art.js`: shared scene compositor for stage, thumbnail, prints and lookbook. The six drawings per wearable sheet are three across, two down. Fit art to the existing neckline, waist and knee registration. The grayscale `mask.webp` stacks hair, tops, bottoms and shoes in that order. White accepts skin tone, black dye and middle gray neither. Check a contrasting dye and the darkest tone on mixed outfits, not only matching sets. The Blue hour room is a color variation.
- `client/app.js`, `game.css`, `index.html`: browser controls and responsive layout. The Python packer inlines named inputs into one ES module in dependency order; keep imports on single lines. Deploy only `dist/index.html` and `dist/preview.jpg` at `/var/www/zhnyr.dev/ribbon-room/`. The existing static location serves the game. Include `deploy/ribbon-room.conf` before the site catch-all only to keep the bare path redirect on HTTPS behind the tunnel; validate with `nginx -t` before a graceful reload.
- Original generated illustration sheets and backgrounds, cut and registered for this game. Fraunces and Nunito Latin fonts under OFL; subset of Lucide icons under their bundled licenses. Notices included in the build.
