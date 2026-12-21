# Standalone web presentations

- [Supernova Rose](https://zhnyr.dev/supernova-rose/) is a moving picture. Each character in `../supernova-rose/assets/petals.txt` represents the light on a petal. A dot means transparent space. The renderer moves the glyph positions clockwise through one full turn every 120 seconds while keeping the actual numerals upright. No photo is drawn under the type. Use Space to pause/resume, M to toggle the movable lens and H or a tap on the scene to hide/restore the controls. Reduced motion starts paused.
- [Counter](https://zhnyr.dev/counter/) is a single-screen 1v1 presentation, not a network game. Move with the arrow keys or choose a unit by name. Home and End jump to the opening matchup and the result. **Edit lineups** lets a presenter set both sides, including duplicates or empty defender slots. Try **Full defense** and then **One gap**. The difference is one missing Rogue, which leaves the Mage unanswered. Refresh restores the last lineup and slide on browsers with local storage.

`../counter/match.js` owns the original six-unit rules and their explanations. Each defender slot can answer one attacker. A maximum matching lets the presenter show the strongest possible defense rather than losing due to a bad ordering. Even one unmatched attacker causes a loss. The test compares every lineup with all six permutations of the defending slots.

## Build and preview

From the repository root with Python 3 and Node 20+:

```sh
node --test counter/tests/match.test.cjs
python3 presentations/build.py
```

Each site's `dist/index.html` can be opened directly, even offline. Pass `supernova-rose` or `counter` as the argument to build just one. Check each presentation on both wide and narrow viewports. Exercise the rose's pause, zoom, fullscreen and clean view. Check a winning and losing example, try duplicate attackers with just one matching defender, and reload a custom slide.

For deployment, serve just the generated HTML as `index.html` and the site's `preview.jpg` at its corresponding path in `/var/www/zhnyr.dev/`. The existing nginx directory route serves both. Never publish the working tree. No new service, tunnel or DNS record is needed. The preview JPEG is for link cards only.

Art: the illustrated supernova, luminance study used for the digit map and six woodcut-style unit portraits were generated for these pages. The font files are Latin WOFF2 subsets of EB Garamond, IBM Plex Mono, Anton and Manrope from Fontsource; SIL Open Font License notices are embedded in each build as well as included alongside the fonts.
