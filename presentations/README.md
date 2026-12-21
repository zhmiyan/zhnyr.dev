# Standalone web presentations

- [October Rose](https://zhnyr.dev/supernova-rose/) turns a three-dimensional number rose clockwise around its bare stem. `../supernova-rose/geometry.js` defines the curled petals and projection. `rose.js` hides digits behind nearer folds, keeping the visible numerals upright. Tap the scene or press Enter to play/pause [girl in red’s *we fell in love in october*](https://soundcloud.com/lyfsuxx/we-fell-in-love-in-buddyville) through SoundCloud. M reveals the official player, F toggles fullscreen where supported and Space pauses/resumes the motion. Reduced motion starts still. The presentation has no permanent labels or visible controls.
- [Pixel Rose](https://zhnyr.dev/supernova-rose/pixel/) is a separate, flat interpretation of the same flower. It shares the music, fullscreen and motion controls but uses its own 5×7 bitmap digits, six inks and a rotating spiral. The build shares the shell, not the original renderer. Serve only `supernova-rose/pixel/dist/index.html` and `supernova-rose/pixel/preview.jpg` in the nested `pixel/` directory; do not replace the parent page.
- [Counter](https://zhnyr.dev/counter/) is a single-screen 1v1 presentation, not a network game. Move with the arrow keys or choose a unit by name. Home and End jump to the opening matchup and the result. **Edit lineups** lets a presenter set both sides, including duplicates or empty defender slots. Try **Full defense** and then **One gap**. The difference is one missing Rogue, which leaves the Mage unanswered. Refresh restores the last lineup and slide on browsers with local storage.

`../counter/match.js` owns the original six-unit rules and their explanations. Each defender slot can answer one attacker. A maximum matching lets the presenter show the strongest possible defense rather than losing due to a bad ordering. Even one unmatched attacker causes a loss. The test compares every lineup with all six permutations of the defending slots.

## Build and preview

From the repository root with Python 3 and Node 20+:

```sh
node --test counter/tests/match.test.cjs supernova-rose/tests/turn.test.cjs supernova-rose/pixel/tests/sprite.test.cjs
python3 presentations/build.py
```

Each site's `dist/index.html` can be opened directly, even offline. The optional song requires internet and SoundCloud availability. The music script and embed load on demand; no audio is distributed with the site. Pass `supernova-rose`, `supernova-rose/pixel` or `counter` to build just one. Check both wide and narrow viewports. Test the rose's music progress, pause/resume, fullscreen, reduced motion and offline visual. Check a winning and losing example, try duplicate attackers with just one matching defender, and reload a custom slide.

For deployment, serve just the generated HTML as `index.html` and the site's `preview.jpg` at its corresponding path in `/var/www/zhnyr.dev/`. The existing nginx directory route serves both. Never publish the working tree. No new service, tunnel or DNS record is needed. The preview JPEG is for link cards only.

Art: the rose and star field are rendered procedurally. The six woodcut-style unit portraits were generated for Counter. The font files are Latin WOFF2 subsets of IBM Plex Mono, Anton and Manrope from Fontsource; SIL Open Font License notices are embedded in each build as well as included alongside the fonts.
