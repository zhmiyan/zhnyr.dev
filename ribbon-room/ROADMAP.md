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

Run `npm run test:stars` for both dates through the planetarium, drafts, player-designed star paths and the two printed faces. Preserve the twelve star anchors and the first two chapters’ action order for replay. The separate album for alternate charts is included in The Atelier below.

## v0.5.0 · The Atelier

First numbered release, following Chapter III. The story and freestyle dressing room are still one game.

- [x] Add twelve dresses and eighteen mixable separates. Match a set in one step, preserve dyes under a dress, and reopen both v1 and v2 links.
- [x] Give both women dialogue for the new outfits, bring six story scenes into the mirror, and add six second-page style challenges. Clues must show the piece that solves them.
- [x] Rename and heart saved outfits. Make a three-look photo strip without altering the current fitting.
- [x] Keep restyled couple prints and alternate stars separately from the first ending. Reopen, download or delete a copy without rewriting the story.
- [x] Upgrade from real Chapter III browser data, including one earned ending and another paused romance. Use `npm run test:upgrade` with `PRIOR` and `npm run test:atelier` for the new controls. See the game README for test options.

Release gate: compare the isolated packed build to the public client and exercise the shelf and new controls on desktop and touch emulation. Physical devices and Safari require separate checks.

## v0.6.0 · A Sunday Special

- [x] Open the Sugarbell counter from a fresh dressing room. Serve six orders from clues, retry a wrong layer, and keep the order stamps across refresh. Make and name a free recipe, print it and try on a coordinated look with one-step undo.
- [x] Wear six new dyeable clips, use the Town backdrops and keep both outfit URL formats. Reuse the same topping artwork on the recipe and in the wardrobe.
- [x] Continue all eight planetarium endings to Chapter IV with the same woman, her history and the player's constellation. Offer four outcomes per woman including a choice based on the actual worn clip. Keep read-skip out of the maker and tasting.
- [x] Restore a partial recipe, revise the dessert from the tasting, rewind through the log and keep a double-sided café print in the album. Reopen a memory to play again without replacing its first saved version.
- [x] Test v0.5.0 histories and a suspended date on the same origin, plus portrait and rotated touch inputs. See `test:upgrade` and `test:cafe` in README.

Release gate: clean packed client, public version and shelf entry; verify a café order and the dated recipe on desktop and touch emulation. Physical-device testing remains separate.

## v0.7.0 · The Last Picture

- [x] Style a pair before the first date. Put a saved outfit beside the current one or choose one of five photo costumes for either partner. Add and move stickers by touch, pointer or keyboard, and zoom on a small screen.
- [x] Export a print and reopen an editable remix without changing the existing fitting or carrying over unrelated saves. Keep old single-look links compatible.
- [x] Continue every Sugarbell ending through Jubilee Pier. Bring the dessert name and star chart along, wear six dyeable charms, try both arcade branches and reach four different endings per woman.
- [x] Restore an unfinished photo, retake, rewind, check a matching clip and an unmatched print, and open the same print from the album. Verify an actual v0.6.0 save with four earned endings through the upgrade.

Release gate: packed client matches the isolated build; check homepage entry, phone rotation, both routes and downloadable prints. Physical device testing remains separate.
