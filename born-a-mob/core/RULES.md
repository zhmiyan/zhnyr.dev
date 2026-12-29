# Born a Mob · field rules

You are the slime. The adventurers are the intruders. Move to dodge their tells, herd them into a group and dive back in for the loot. By Moonkeep **you** are the raid boss.

## Simulation contract

`run.js` is the public ES module. `content.js` contains the encounter rosters, enemy stats and choice cards. No renderer, storage, wall clock or DOM calls are involved.

- `createRun({ seed = 1, hard = false } = {})` returns a live wave-one state. Use a numeric seed. `waves[s.wave - 1]` has `name`, `theme`, and ordered `packs` of enemy kinds.
- Call `step(s, { x, z, dash, slam }, 1 / 60)` once per simulation tick; it mutates `s`. Missing controls default to neutral. The stick is analog (unit disk); +X is right, +Z is down. Actions are press edges, not toggles. The client owns pause, hitstop and any real-time accumulator.
- Only `fight` advances. At `choice`, show `s.choices` (`id`, `title`, `desc`). `choose(s, id)` returns `true` and starts the next fight immediately, or `false` for an unoffered ID or wrong phase. `won` and `lost` are terminal. Start another run with `createRun`.
- `step` and `choose` each **replace** `s.events`, including on no-ops. Consume events after each call, not once after several catch-up ticks. A restore need not replay the checkpoint's previous effects.
- Save the entire object with `JSON.stringify` at a choice or wave start; `JSON.parse` is ready to resume. The seeded PRNG cursor (`rng`), squad count (`pack`), next unique numeric ID (`nextId`), active attacks and timers all live in `s`. No object references must be rebuilt. The slime is ID 0. `s.time` counts elapsed fighting seconds; cooldowns, windups and lifetimes are seconds remaining. `remaining` includes reserves. `kills`, `score` and `bestCombo` span the run.

## Combat

Actor footprints stay inside the 10-unit arena. Walking speed is 5.6 units/s. There is no contact damage. Auto-spit fires at the nearest living hero every 0.45 s for 10 damage. Shots travel, so another hero can intercept one. A strike kills its target only once; killing a caster before release cancels the attack. Released arrows remain dangerous. A hit on the slime gives 0.65 s of protection. A lethal hit ends the run before pickup or clear rewards.

- **Dash** travels up to 4.32 units in 0.18 s, grants 0.3 s of protection and hits each crossed enemy once for 18. It follows the stick, or aims at the nearest hero on neutral input. Recharge: 1.65 s.
- **Slam** deals 27 in a 3.15-unit radius, including enemies whose footprints touch the edge. It also erases hostile shots within reach. Recharge: 3.8 s. Press during a dash to queue it at the landing, even if you're counting on a parry to finish recharging it.
- **Perfect**: begin a dash inside a marked blast with at most 0.30 s to go, or cross a hostile shot while dashing. Once per dash, gain 120 base points, reset Slam and charge it for 1.5 s (`player.boost`). Spend the charge on a 54-damage, 4.6-radius Slam.
- **Chain** kills within 3.25 s (`comboCd`) without taking a hit. Each kill after the first adds 0.2× to `multi`, capped at 3×. Kills pay three times the enemy's max HP, multiplied and rounded. The multiplier also applies to Perfect and pickups. Getting hurt, timing out or starting a wave breaks the chain.
- **Loot** lives for 7 s. Approach within 1.85 units to attract it. Each pickup pays 30 base points. Gold cuts 0.2 s off Dash and 0.3 s off Slam. Every fifth kill drops a heart instead, worth up to 12 HP. Leftovers do not travel to the next fight.

## Incursions and builds

Squads arrive 4.1 s apart, or immediately if none survive. Each pick raises `player.level` by one, adds 8 max HP, restores up to 32 HP, resets the field and readies both skills. Friends cannot be killed.

| # | Incursion | Pressure | Choice after clearing |
|---|---|---|---|
| 1 | Mossgate · Pest Patrol | 9 heroes. Squires close for short strikes; the reserves introduce arrows. | Recruit `bat`, `mushroom` or `wisp`. |
| 2 | Mossgate · Crossfire | 12 heroes. Archers on opposite bearings lead your movement. | Evolve from `bud` to `ember`, `frost` or `thorn`. |
| 3 | Ember Vault · Cinder Choir | 14 heroes. Mages predict a landing spot. Turn back after the circle locks. | Forge `fork`, `spring` or `quake`. |
| 4 | Ember Vault · Iron March | 16 heroes. Knights leap to their marked circles. | Recruit a different friend or `bond` with the first one. |
| 5 | Moonkeep · Royal Escort | 19 heroes. Layered leaps, volleys and ground blasts. | Become `crown` with `fury`, `feast` or `fortress`. |
| 6 | Moonkeep · The Last Raid | 22 heroes. The Champion jumps and fires 8 radial bolts, increasing to 12 below half HP. | Defeat all 92 intruders to win. |

**Read the tell.** While `enemy.wind > 0`, `tx,tz` are locked. For archers draw the firing line through that point (`range` is arrow radius). All other kinds strike a circle of radius `range` there, testing the player's center. `windMax` is the full tell time. No enemy retargets a live tell. `hard` increases hero HP by 20%, speed by 16% and damage by 25% before rounding; it shortens tells and recovery, advances packs every 3.6 s and reduces inter-wave healing to 22 HP.

**Recruit.** Bat dives for 13 damage. Mushroom follows you, dealing 11 in a nearby spore cloud and healing 8 HP every 6 s. Wisp orbits, shoots 8-damage sparks and intercepts hostile shots on contact. `bond` reduces your first ally's attack and healing cooldowns by 40% instead of adding a second ally.

**Element and forge.** `player.element` persists through coronation. Ember spit splashes 70% damage to neighbors within 2.35 units. Frost spit slows movement by 52% for 2.4 s (`enemy.chill`); Slam consumes it for 24 extra damage. Thorn spit pierces each target once and Dash launches three thorns. `player.perk` is `fork` (two half-strength elemental side shots), `spring` (1 s Dash, 30 damage), or `quake` (2.5 s Slam, +1 radius).

**Coronation.** Every crown adds a ring of 14 shots to Slam and fires 14-damage spit every 0.35 s. `player.form` becomes `crown`; `player.crown` holds the chosen power. `fury` raises spit damage to 21. `feast` attracts all loot and heals 2 HP per gold. `fortress` adds 40 extra max HP and fully heals you.

## Event payloads

All events have `{type, x, z, power}`. `power` is effect strength, not damage. Positions are world coordinates at the event. `source` and `target` are actor IDs, not objects. `damage`, `heal` and `score` are actual deltas, not totals.

| Type | Additional fields |
|---|---|
| `shot` | `id` (projectile), `source`, `skill`, `bad`, `vx`, `vz` |
| `hit` | `target`, `kind` (enemy), `source`, `skill`, `damage` |
| `kill` | `target`, `kind` (enemy), `source`, `skill`, `score` |
| `hurt` | `source`, `damage` |
| `dash` | `vx`, `vz` at takeoff |
| `slam` | `range`, `boosted` |
| `perfect` | `source` (attacker), `score` |
| `pickup` | `id` (drop), `kind` (`gold` or `heart`), `heal`, `score` |
| `evolve` | `id` (choice string), `form`, `element` (null until evolved); emitted for every valid pick |
| `strike` | `source`, `kind`, `range` at impact, including misses |
| `heal` | `source` (mushroom), `heal` |
| `win`, `lose` | No additional fields. |

Friendly `skill` values: `spit`, `splash`, `dash`, `slam`, `thorn`, `bite`, `spores`, `spark`, `crown`. Hostile projectiles have `bad: true` and `skill` of `arrow` or `sunburst`.

## Reproduce a clear

Run `node --test tests/run.test.js`. The campaign test plays from seed 1 with no state edits and repeats every wave from JSON, comparing complete results. Pick `bat → ember → fork → wisp → fury`. For zero-based tick `i` restarted on each wave, move with `x = cos(i / 60 * 0.91)` and `z = sin(i / 60 * 0.91)`. On normal press Dash when `i % 133 === 90` and Slam when `i % 181 === 102`. The hard-mode test uses the same movement and picks but presses Dash on `i % 23 === 0` and Slam on `i % 21 === 0`. Separate idle runs use no inputs. These are deterministic input checks, not human win-rate estimates.
