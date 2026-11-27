# Afterbell · The Last Tram

An original, solo 3D action game for desktop and touch. The night keeper of Mothline 03 has one shift to call the last tram: dash through outgoing golden rings, carry their notes to Copper Steps, Rain Market and Swallow Gate in order, then walk to the open doors. Moths can be dodged or shooed with a tuning fork. The first bell offers Spring heels (dash recovery) or Choir fork (swing reach). The run ends at the tram or on the last heart; a personal-best winning time is saved in this browser.

**Controls:** WASD / arrow keys walk; Space or Shift dashes in the current or last movement direction; hold J or left mouse to swing. The camera follows the platform without grabbing the cursor. On touch use the left stick and the Dash / Swing buttons at the same time. Escape/P or Pause opens the menu and stops simulation. Native Fullscreen and Sound are optional; audio is not needed for any timing cue.

## Build and verify

With Node 24+: `npm ci --ignore-scripts`, `npm test`, `npm run build`. Serve only `dist/` under `/afterbell/`. The build creates a versioned public module directory and a small entry document. Assets are first-party; the local Three.js license is included. No backend, external asset URLs, account or leaderboard. For browser verification install a Playwright Chromium browser, then `npm run test:browser`; it serves an ephemeral loopback preview. `BASE=https://zhnyr.dev/afterbell/` selects the live page; `SHOTS` writes viewport captures. Phone checks use emulation.

## Where to extend it

- `game/station.js` is the route and equipment data. `game/shift.js` owns the night shift, win/loss, deliveries and kit choice; `game/pulse.js` resolves a moving player crossing a moving wave. `game/moths.js` handles telegraphs, swats and damage. None of these import the renderer or the DOM.
- `client/input.js` emits the same movement and action intents on keyboard, mouse and touch. `client/stage.js` paints the 3D world, `platform.js` and `models.js` make original station geometry, `audio.js` makes the chimes. `paper.js` plays the same rules without WebGL.
- `client/platform.webp` is an original still rendered from these models. [Reference inspection and design decisions](docs/reference-notes.md).

To add a new kind of encounter, write its rule and test the outcome before adding art. This first release contains one railway platform, not a campaign or a multiplayer service.
