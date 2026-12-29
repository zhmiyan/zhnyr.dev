# Born a Mob · cast

```js
import { createActors } from './actors.js';
const actors = createActors(scene);
actors.update(s, dt); // seconds; pass each event batch once, including kills
actors.dispose();     // at teardown; safe to repeat
```

`update` reads the run. It doesn't step gameplay, consume the event array, or own the renderer, lights, floor markers, shadows, particles, audio or UI. Feet are on y=0; front is +Z. On checkpoint rewind (`s.time` decreases) it clears old poses and falls. During a pause, skip updates or pass zero dt and no new events.

- `cast/player.js`: a lathed mint drop with a dark meniscus, ink face on its upper slope, bobbing leaf, spit pout and directional stretch. Elemental fins remain behind the face; the crown floats independently of the squash.
- `cast/guards.js` and `cast/friends.js`: red-plumed buckler, orange archer hood and bow, crooked magenta hat and crystal staff, horned great helm and kite shield. Planted steps, draw, aim, release, flinch and recoil follow the run. The bat flaps, the mushroom hops and the wisp floats.
- `cast/clay.js`: vertex-painted, indexed geometry shared by mould; each moving piece is one mesh. A regular soldier has six draws; the base player has five visible draws. Hit flashes swap materials rather than recoloring every copy.
- `cast/flop.js`: seven mass points with a constrained spine and moving limb sockets. Hit direction, gravity, ground contact, rebound and sliding drive the outgoing rig at 90 Hz, then it shrinks out. This is visual physics only.

## Champion — finished game only

The base is **[Tobias Pennywhistle](https://opengame.io/gcd/tobias-pennywhistle)**, an original pocket knight from the [OpenGame Game Character Database](https://github.com/opengamehq/game-character-database). The oversize helmet and short toy proportions retain a readable silhouette at arena scale. `cast/champion.js` poses its actual skin and attaches a new vermilion plume, cape, sword and shield. The original pose and costume are not the in-game attack stance. No clip pack, third-party runtime fetch or music is used.

1. After the project dependencies are installed, run `node scripts/knight.mjs` **before** copying build assets. Alternatively, import `ensureKnight` from that script and `await ensureKnight()` for the output file URL. A fresh build needs network access, Python 3 with Pillow (tested with 11.1.0), and the pinned Three dependency. The known-good cache works offline.
2. The script verifies the SHA-256 of the official unanimated GLB, simplifies its indexed mesh with Three's bundled meshoptimizer, keeps the 52-joint skin and downsizes its paint to 1024 px. The reference build produces **15,985 triangles, 1,084,024 bytes**. The only file it writes is `.open-game/knight.glb`.
3. The game build copies that ignored file to `dist/knight.glb`, alongside the page. The actor loader resolves `./knight.glb` against `document.baseURI`. A larger procedural knight stands in while loading, or if loading fails. The local model takes over on the next update after loading.
4. Run `node --test tests/actors.test.js` after preparing the asset. Two integration checks skip if the cache doesn't exist. The Node rig test strips only the texture reference in memory to exercise real skinning without a DOM decoder. Check paint, lighting and the model request in the browser build.

The [OpenGame license](https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md) allows adapting and shipping the model **inside the finished game**, including browser delivery. Do not commit either GLB, publish the cache, or package or redistribute the model separately. Anyone who needs the stock asset should obtain it from OpenGame.
