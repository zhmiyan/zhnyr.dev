# Born a Mob · v0.1.0

[Play the game](https://zhnyr.dev/born-a-mob/) · One player · 3D action roguelite with an illustrated low-graphics view.

Start as a Sprout hunted by new adventurers. Dash into a pack and Slam, recruit a monster after the first wave and evolve after the second. Forge a skill, expand your party or strengthen your first friend, then pick a crown. Hold Moonkeep against the last raid to unlock Heroic.

- WASD / arrows or drag to move. Spit automatically targets the nearest enemy. Space or Shift / wing: Dash. E or J / fist: Slam. Press during a dash to queue it on landing. Esc or P pauses. Buttons and 1–3 choose rewards.
- Watch the red rings. Dash through an arrow or start a dash inside the final 0.30 seconds of a blast for a perfect escape: Slam recharges and hits twice as hard for 1.5 seconds. Pick up gems to shorten cooldowns and hearts to heal. Avoid hits to hold your chain.
- Progress, discoveries, preferences and best score stay in this browser (`born-a-mob:v1`); the game saves at choices, on pause and periodically in combat. One active run; no multiplayer or cloud account. With storage blocked, only this tab remembers the run. Use **Settings → Graphics → Painted** on slower hardware. Auto can reduce resolution and bypass post effects. Fullscreen depends on browser support.

## Build and test

Use Node 24, npm, Python 3 with Pillow and the Playwright Chromium build for the lockfile. From this directory run `npm ci --ignore-scripts`, `npm run build`, `npm test`, then `npm run test:browser`. The first build fetches and verifies official stock; see [cast](client/CAST.md). Never commit the model or the finished asset directory. Only serve `dist/` as a complete game at `/born-a-mob/`. The local smoke runner serves a temporary loopback site. `MODE=lush` exercises WebGL with postprocessing. `TOUCH=1` runs emulated multitouch and rotations. `CHECK=run` drives a complete painted run with keyboard events and controlled animation time. `BASE` selects the public URL instead of loopback; `SHELF=https://zhnyr.dev/` first follows the Games tile. Write captures outside the game with `QA_OUTPUT`. No user profiles or server writes are needed.

## Credits and extension

- [Run rules, event contract, and test route](core/RULES.md). Encounters, squads and selectable cards live in `core/content.js`. The state machine in `core/run.js` is independent of input, renderer, audio and storage. Add new behavior there and test it from real inputs. [Release notes](ROADMAP.md).
- Original art direction, illustrated plate and keyed sprite sheet for this game; original procedural Web Audio score and effects. The player, recruits, guards, and themed miniature arenas are built for this game. The champion uses OpenGame’s Tobias Pennywhistle modified for the final raid under its [game license](https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md). Source characters are available from [OpenGame](https://opengame.io/gcd), not this repository.
- Three.js, pmndrs/postprocessing (speed lens and vignette), three.quarks (batched particle physics), Lilita One and Nunito. The build writes `notices.txt` with dependency licenses. The Game Studios reference inspired the short brief and playtest workflow; it is not a runtime dependency.
