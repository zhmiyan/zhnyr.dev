# Ribbon Room

- [x] Freestyle: dress the doll straight away, combine the seven wardrobes, recolor pieces, lock favorites for a shuffle, and undo a change.
- [x] Collect six illustrated style stamps; make a look, see which clues fit, keep the result and try another.
- [x] Reopen a saved look after refresh, download a PNG and open a shared outfit without overwriting an existing fitting.
- [x] Verify desktop and touch layouts, then publish the static game and check its link on the live game shelf.

## Chapter I · A Wish for Two

- [x] Reveal the chapter over the river. The first action leads directly to the wardrobe. Keep freestyle, cards and existing share links usable.
- [x] Take the chosen outfit to a lantern festival. Let Rina and Lia react differently, with decisions and later callbacks on both dates.
- [x] Finish, revisit a keepsake, and replay from the dressing room. Check that an interrupted date resumes and that old lookbooks still open.
- [x] Play the packaged and live chapter on desktop and touch layouts, including reduced motion and rotation.

The heroine and both love interests are women. Keep this true of character art, dialogue and future chapters. Retain the original route keys (`ren` for Rina, `leo` for Lia) as internal identifiers for saves, art and action histories.

## Chapter checks

Run `npm run test:story` after building. Cover all 16 paths in `npm test`; exercise both romantic leads and their alternate expressions, dialogue rewind, a saved reply, portrait and landscape layouts, shared-look entry and opening replay in the browser. Keep a real pre-chapter lookbook fixture outside the release for the migration check. Next possible addition: a new chapter that remembers the chosen ending, without changing Chapter I’s replay actions.

## Original release checks

The packaged client passed the rules suite (including every stamp) and a clean install/build. Chromium completed the public dress → photograph → share → try on loop, collection and deletion, a picnic and a cat café card, and rotated phone and tablet touch emulation. The desktop and touch downloads of the same shared look matched. Both profiles entered the game from **To play**. Physical mobile browsers were not tested.
