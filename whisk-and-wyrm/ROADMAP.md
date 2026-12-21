# Whisk & Wyrm · roadmap

## Website — first release

- [x] Separate the baker simulation and recipe/battle data from the browser. Verify ingredient billing, nine orders, a level-10 battle using the tray, loss/retry, and repeat victories into a second boss cycle in Node.
- [x] Create a pixel kitchen, animated mixing and throwing poses, dusk stage, six bosses, ingredient and inventory icons. Keep Play, Menu, Inventory and level accessible without a login.
- [x] Verify touch and keyboard navigation, full-shift progression, local saves, burst and recovery in browser. A clean desktop run reached level 11 and resumed. A separate touch fixture from simulated orders verified manual defeat, stock restoration and victory after retry. Check portrait and landscape layouts independently.
- [x] Verified [public HTTPS](https://zhnyr.dev/whisk-and-wyrm/) and the homepage shelf on desktop and touch emulation, through the first unassisted order. Public desktop play reached level 11; public touch checks covered retry, manual burst, resume and reset confirmation. Only `index.html` and `preview.jpg` are served. Release source: `feat: open Whisk & Wyrm bakery with pastry boss battles` on `main` (see the Git history for this folder).

## Website — art pass

- [x] Keep the original characters and colors, but give the art a slightly coarser grid. Scenes use 480×270 textures; Pippa, bosses and items use 96, 120 and 48 px cells respectively. Check matching poses on desktop and portrait screens, with text and controls at browser resolution. Gameplay and the save format stay unchanged.

## Later — not started

Baker is the first playable class. The broader roster includes Coder, Dressmaker and Woodmaker. The other classes are design direction only; the bakery and pastry mechanics belong to the Baker.

Desktop taskbar mode needs its own brief. Do not install a desktop process, enable always-on-top behavior, or invent offline rewards as part of the website. Keep the baker rules portable for that discussion.
