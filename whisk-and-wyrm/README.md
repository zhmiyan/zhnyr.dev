# Whisk & Wyrm · v0.3.0 — Starfall Crossing

[Play in the browser](https://zhnyr.dev/whisk-and-wyrm/) · A single-player pixel idle RPG. No sign-in, server process, installation or taskbar companion.

## How to play

Pick **Pippa** (Baker) or **Mina** (Dressmaker) and press **Play**. This is the only required input. Each shop has its own local save. Only the selected shop runs. Menu → Home lets you switch without deleting a shift.

- A day has nine orders and one raid. The morning post, noon rush, smith’s visit, patrol and last call have different visitors, rewards or stock. A regular’s third visit gives +4 max HP. Stages count tickets and raids, not character levels.
- Orders give character and tool XP; raids give character and clothing XP. Hits, blocks and spare stock delivered after a win also train the outfit. There is no coin leveling. Base bonuses saturate at +12 damage, +30% work speed and 9 armor; XP ranks still track mastery after that.
- Throws, class bursts, retries and the next day are automatic. Smart selection prefers weaknesses, then piercing shots against echoes or healing when injured. Pick a different priority in **Inventory** if desired. A burst after three throws uses one item, deals quadruple damage and blocks a strike. Pippa heals; Mina delays the next strike. At 55% health the boss summons an echo and gains its own special effect; below 24% comes the last rush. A loss restores the starting stock and adds rally strength for a retry.
- Each new boss unlocks a little ally. The first joins automatically along with the Tailwind perk. Tap your portrait for **Journal → Gear / Village / Allies**. Only defeated allies can join, and not during combat. Perk and ally changes are free. Clear all six village raids to take the ferry to three island ports. The next six bosses have their own allies. Tap the calendar or open Atlas to see twelve stamps and each port’s letter. After a complete voyage you can book a one-use return ticket for the next morning. The cycle repeats without intervention.
- Click **1× / 2×** to change speed. `J` opens Journal, `I` opens Inventory, `Esc` opens Menu or closes a dialog. Sound effects are optional. The system reduced-motion preference is respected.
- A running shift catches up when its tab becomes visible (up to eight real hours per absence, using the selected speed). **Home, dialogs and a closed page do not earn progress.** A tab discarded by the OS counts as closed. Saves stay in this browser; use one tab per shop. An older tab yields to a changed save instead of blindly overwriting it.

- Tap the letter to select the daily courier reward. Every third paid order grants a seal. Completing the ninth pays once. Retrying a raid never duplicates it.

## Development

From `whisk-and-wyrm/`, run `node --test tests/*.cjs` and `python3 scripts/build.py` (Node 20+, Python 3). No dependency install for the game. `dist/index.html` embeds the scripts, sprites, backgrounds, fonts and OFL notices. It can run directly from disk, though browser storage on `file:` varies. For an optional end-to-end check, provide Playwright with Chromium via `NODE_PATH` and run `node scripts/browser.cjs` and `node scripts/crossing.cjs`. With `BASE=https://zhnyr.dev/whisk-and-wyrm/ SHELF=https://zhnyr.dev/` it starts from the public shelf in disposable browser contexts. The browser test uses controlled elapsed time and emulated touch and visibility, not physical devices.

- `core/town.js`: craft catalogs, stable atlas indexes, visitors, order rewards and raid data. The Baker and Dressmaker share a simulation but not materials or stock.
- `core/bakery.js`: deterministic 50 ms clock, orders, XP, battle, loading and validation. The browser supplies elapsed time. No saved real-time timestamp or fixed offline grant. `tests/legacy.json` contains actual simulation snapshots from the unversioned release, covering work, gate, battle, loss and victory.
- `client/`: shop and raid scenes, journal, sound effects and original sprite sheets. Browser saves use `whisk-and-wyrm:v3:baker` and `whisk-and-wyrm:v3:dresser`. Each empty slot can import its v2 predecessor. If neither is present for the Baker, the original `whisk-and-wyrm:v1` save is imported without altering it. Already earned orders and wins count toward XP. In a legacy raid the current boss retains its own HP scale.
- `scripts/build.py` accepts an explicit list of browser files and embeds only referenced assets. Publish **only** `index.html` and `preview.jpg` to `/var/www/zhnyr.dev/whisk-and-wyrm/`; preserve earlier files outside the webroot and replace the HTML last. Public shelf: `../homepage/index.html`.

Design references: [PokéSurvivor](https://pokesurvivor.com/) for the guest-to-play flow and self-directed attacks, [Anime Pixel Legends](https://www.roblox.com/games/127888232241302/Anime-Pixel-Legends) for the original auto versus manually timed special attacks. No characters, sprites or game code from either title are used.
