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

Run `npm run test:story` after building. Cover all 16 paths in `npm test`; exercise both romantic leads and their alternate expressions, dialogue rewind, a saved reply, portrait and landscape layouts, shared-look entry and opening replay in the browser. Keep a real pre-chapter lookbook fixture outside the release for the migration check.

## Chapter II · Two Seats to the Sea

- [x] Start from any of the festival endings, dress again, and have the next date recognize a specific choice and what the heroine wore. No changes to Chapter I path IDs.
- [x] Give both women a playable train trip with new clothes, a flower workshop, different choices, and distinct closings. Preserve slow-burn options.
- [x] Put flowers in the wardrobe as well as the gift. Frame both women together in downloadable keepsakes using their actual outfits.
- [x] Give replayers a conversation log and a shortcut for lines they already read. Check new and returning saves, desktop, touch, old links and the public shelf.

`npm run test:sea` plays the festival to a real ending, continues to the train, changes a decision, remakes a pin, rotates a touch viewport, reloads a gifted corsage, and saves both sides of a paired print. Next: allow custom layouts to be kept in a local album, separately from first-earned story memories.

## Original release checks

The packaged client passed the rules suite (including every stamp) and a clean install/build. Chromium completed the public dress → photograph → share → try on loop, collection and deletion, a picnic and a cat café card, and rotated phone and tablet touch emulation. The desktop and touch downloads of the same shared look matched. Both profiles entered the game from **To play**. Physical mobile browsers were not tested.

## Chapter III · A Sky of Our Own

- [x] Continue each coastal ending without losing earlier actions, gift, matching relationship or saved versions.
- [x] Dress for an after-hours planetarium visit. Use celestial clips and their dyes as projection colors.
- [x] Trace and name a constellation. Light the dome, replay the moment, choose the ending, and save a paired night photo and a personalized sky chart.
- [x] Verify replay and migration on real browser-earned histories and test touch, keyboard, rotation and the canonical public game.

Run `npm run test:stars` for both dates through the planetarium, drafts, player-designed star paths and the two printed faces. Preserve the twelve star anchors and the first two chapters’ action order for replay. Next possible addition: an album for alternate charts separate from the original ending keepsakes.
