# Born a Mob · v0.3.0 — Little Lanterns

[Play the game](https://zhnyr.dev/born-a-mob/) · One player · An open-world monster RPG with an optional roguelite dungeon. 3D and illustrated views.

## Little Lanterns

Enter Mosswild and talk to Tilla → **Little Lanterns**, or find the same journal in **Pack**. Pick a trail to Pipkin, Nori or Briar. Stand beside a snare and press E or the gold prompt. Turn off all nine stars. Each tile also flips its edge neighbors. Tap, press 1–9, undo, reset or ask for a hint. Seal progress stays in your valley save.

**Lead home** walks the little slime to the arch south of Tilla. You can steer instead. Escort one at a time, without Recall; falling in battle keeps your escort. Use **Tend nursery** to settle the little one and receive four shells. No house, previous rescue or raid victory required.

- Feed a favorite snack in the nursery to unlock a travelling talent. Pipkin wants a Glowberry and adds one to wild harvests. Nori wants Star moss and regenerates three extra MP per second. Briar wants a Honeycap and halves the time between dashes. Switch buddies in the journal; only one talent can be active. They are distinct from your fighting companions.
- Give each friend Brood soup at the nursery after its snack. Each lights one hanging lantern. Once all three glow, start the repeatable lantern parade at the arch.
- **Grow food** plants one ingredient in a bed and yields three after 24 seconds of active world play. Drink from Dew spring to ripen all planted beds immediately. Settling, feeding and harvesting earn Nurturing mastery. No daily care penalty or offline hunger.

## Mosswild

Enter Mosswild to hatch in Mirekin Hollow on the monsters’ side. No raid starts until you choose it. Talk to Tilla, explore on your own, or select a trail in Map to walk to it. Steering or dashing takes over immediately. The compass points toward your current goal. The valley has a finite, streaming landscape with six districts, a day/night cycle and a safe village. There is no server connection to Farlands or other players.

- **WASD/arrows** or left stick to move; click the world or press **L** for mouse look, Esc releases. Swipe on the right to look around, or tap Q/R to turn. Wheel zooms, **V** switches between first and third person. **E** uses the nearby prompt, **M** opens trails, **B** opens the pack. Auto-spit engages patrols. Space dashes, **J** slams. Painted mode is overhead with fixed north.
- Rescue Bramble, Mallow and Lantern from the hunters. Each unlocks a bloodline you can re-equip from Pack. After all three, defeat the guild captain and tear up the bounty in the south. Three optional relics grant combat perks. Falling sends you home with your inventory. Recall costs 20 MP. Eating, drinking and sleeping support mana recovery.
- Gather a Glowberry and Honeycap; cook Brood soup at the fire. Sell it at Pip’s stall and spend six shells on a cottage at Your burrow. Upgrade to a lodge later. Sleep there even before building. Mastery is tracked separately for gathering, cooking, building, commerce and hunting, up to 100. Depleted plants regrow in 36 seconds of play.
- The world (`born-a-mob:mosswild:v1`) and original raid (`born-a-mob:v1`) keep separate browser saves. Use the north gate or the title shortcut for a raid. Pause or finish to return. Clearing a raid after entering Mosswild pays ten shells to your valley save. The two combat builds are separate. Browser-local storage only; clearing site data clears progress.

## Mossgate · the original raid

Start as a Sprout hunted by new adventurers. Dash into a pack and Slam, recruit a monster after the first wave and evolve after the second. Forge a skill, expand your party or strengthen your first friend, then pick a crown. Hold Moonkeep against the last raid to unlock Heroic.

- WASD / arrows or drag to move. Spit automatically targets the nearest enemy. Space or Shift / wing: Dash. E or J / fist: Slam. Press during a dash to queue it on landing. Esc or P pauses. Buttons and 1–3 choose rewards.
- Watch the red rings. Dash through an arrow or start a dash inside the final 0.30 seconds of a blast for a perfect escape: Slam recharges and hits twice as hard for 1.5 seconds. Pick up gems to shorten cooldowns and hearts to heal. Avoid hits to hold your chain.
- Progress, discoveries, preferences and best score stay in this browser (`born-a-mob:v1`); the game saves at choices, on pause and periodically in combat. One active run; no multiplayer or cloud account. With storage blocked, only this tab remembers the run. Use **Settings → Graphics → Painted** on slower hardware. Auto can reduce resolution and bypass post effects. Fullscreen depends on browser support.

## Build and test

Use Node 24, npm, Python 3 with Pillow and the Playwright Chromium build for the lockfile. From this directory run `npm ci --ignore-scripts`, `npm run build`, `npm test`, then `npm run test:browser`. The first build fetches and verifies official stock; see [cast](client/CAST.md). Never commit the model or the finished asset directory. Only serve `dist/` as a complete game at `/born-a-mob/`. The local smoke runner serves a temporary loopback site. `MODE=lush` exercises WebGL with postprocessing. `TOUCH=1` runs emulated multitouch and rotations. `CHECK=run` drives a complete painted run with keyboard events and controlled animation time. `CHECK=wild MODE=lush` tests the 3D village, mouse lock, camera toggle, gathering and the dungeon round trip. `CHECK=wild TOUCH=1` runs the illustrated touch/rotation check. `CHECK=journey TOUCH=1` walks the full story using the map and a controlled frame clock (optionally `PRIOR=/absolute/path/to/v010/dist` to migrate the old raid first). `CHECK=brood TOUCH=1` runs the illustrated nursery route, seal restore, growing, feeding and parade. Optionally pass `PRIOR` pointing at the v0.2.0 dist for the valley and dungeon migration. `CHECK=little MODE=lush` runs a real-time 3D rescue and reload. `BASE` selects the public URL instead of loopback; `SHELF=https://zhnyr.dev/` first follows the Games tile. Write captures outside the game with `QA_OUTPUT`. No user profiles or server writes are needed.

## Credits and extension

- [Run rules, event contract, and test route](core/RULES.md). Encounters, squads and selectable cards live in `core/content.js`. The state machine in `core/run.js` is independent of input, renderer, audio and storage. Add new behavior there and test it from real inputs. [Release notes](ROADMAP.md).
- Original art direction, illustrated plate and keyed sprite sheet for this game; original procedural Web Audio score and effects. The player, recruits, guards, and themed miniature arenas are built for this game. The champion uses OpenGame’s Tobias Pennywhistle modified for the final raid under its [game license](https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md). Source characters are available from [OpenGame](https://opengame.io/gcd), not this repository.
- Three.js, pmndrs/postprocessing (speed lens and vignette), three.quarks (batched particle physics), Lilita One and Nunito. The build writes `notices.txt` with dependency licenses. The Game Studios reference inspired the short brief and playtest workflow; it is not a runtime dependency.
