# Whisk & Wyrm — browser edition

[Play](https://zhnyr.dev/whisk-and-wyrm/) · Single-player pastry RPG. No installation, sign-in, server process or desktop integration. Original character and monster sprites. The taskbar companion is **not** part of this release.

## Play

Choose Play to open Pippa’s kitchen. She collects the quantities on her ticket, mixes, bakes, then packs the order into her bag. Whisk three times during an order for one extra pastry. Inventory shows the ingredients, baked items and their damage. Set a pastry to use it first; smart selection prefers weaknesses, then high power. The bakery stops when the tab is hidden, the menu or inventory is open, or you go home. A browser-local save lets you return.

Every tenth level is a boss. Bring your stock, check the weakness, and start the fight. The baker throws a pastry automatically. After three throws, Whisk burst uses another pastry for quadruple damage and blocks the next enemy attack. Leave it on Auto or time it yourself. A loss returns the original tray for another try. Choose one perk after a win, replacing the previous perk. The six dessert bosses recur with stronger health in later chapters. There is no map exploration.

## Project

- `core/bakery.js`: recipes, the deterministic shift and battle rules, local save validation.
- `client/`: browser shell, animations, original art, audio and local storage adapter. Sprite sheets are grouped by activity. Fontsource Latin Pixelify Sans and Nunito subsets include their OFL notices.
- `tests/`: Node rule tests. `scripts/build.py`: packs explicit client inputs and local assets into `dist/index.html`. Run from here with `node --test tests/*.cjs` and `python3 scripts/build.py` (Node 20+, Python 3). No npm install or external services. The result can be opened directly as a file, though browser storage for local files varies.
- A static directory at `/var/www/zhnyr.dev/whisk-and-wyrm/` serves only the built `index.html` and `preview.jpg` via the existing site. Preserve the previous release outside the document root before replacing the HTML. Test menu, progress, reload, inventory, boss and continuation through the public URL. The shelf link is in `../homepage/index.html`.

Design references: [PokéSurvivor](https://pokesurvivor.com/) for the guest-to-play flow and self-directed attacks, [Anime Pixel Legends](https://www.roblox.com/games/127888232241302/Anime-Pixel-Legends) for auto versus manually timed special attacks. No characters, sprites or game code from either title are used.
