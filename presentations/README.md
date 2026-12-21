# Standalone web presentations

- [October Rose](https://zhnyr.dev/supernova-rose/) shows an upright rose under a starry sky. The glyphs follow gentle clockwise orbits while the stem stays planted. In `../supernova-rose/assets/petals.txt`, 0–9 mark petal light, a–j mark green light and dots are transparent. Both color ranges render as digits; no photo sits behind the type. Tap the scene or press Enter to play/pause [girl in red’s *we fell in love in october*](https://soundcloud.com/lyfsuxx/we-fell-in-love-in-buddyville) through SoundCloud. M reveals the official player, F toggles fullscreen where supported and Space pauses/resumes the motion. Reduced motion starts still. The presentation has no permanent labels or visible controls.
- [Counter](https://zhnyr.dev/counter/) is a single-screen 1v1 presentation, not a network game. Move with the arrow keys or choose a unit by name. Home and End jump to the opening matchup and the result. **Edit lineups** lets a presenter set both sides, including duplicates or empty defender slots. Try **Full defense** and then **One gap**. The difference is one missing Rogue, which leaves the Mage unanswered. Refresh restores the last lineup and slide on browsers with local storage.

`../counter/match.js` owns the original six-unit rules and their explanations. Each defender slot can answer one attacker. A maximum matching lets the presenter show the strongest possible defense rather than losing due to a bad ordering. Even one unmatched attacker causes a loss. The test compares every lineup with all six permutations of the defending slots.

## Build and preview

From the repository root with Python 3 and Node 20+:

```sh
node --test counter/tests/match.test.cjs
python3 presentations/build.py
```

Each site's `dist/index.html` can be opened directly, even offline. The optional song requires internet and SoundCloud availability. The music script and embed load on demand; no audio is distributed with the site. Pass `supernova-rose` or `counter` to build just one. Check both wide and narrow viewports. Test the rose's music progress, pause/resume, fullscreen, reduced motion and offline visual. Check a winning and losing example, try duplicate attackers with just one matching defender, and reload a custom slide.

For deployment, serve just the generated HTML as `index.html` and the site's `preview.jpg` at its corresponding path in `/var/www/zhnyr.dev/`. The existing nginx directory route serves both. Never publish the working tree. No new service, tunnel or DNS record is needed. The preview JPEG is for link cards only.

Art: the front-view botanical study used for the digit map and six woodcut-style unit portraits were generated for these pages. The font files are Latin WOFF2 subsets of IBM Plex Mono, Anton and Manrope from Fontsource; SIL Open Font License notices are embedded in each build as well as included alongside the fonts.
