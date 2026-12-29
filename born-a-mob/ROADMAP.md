# Born a Mob — game brief & release ledger

**Promise.** You are the slime in a beginner quest. Six incursions later, your own health bar hangs over a raid. This is a solo browser action RPG. A run is local to one browser, not a room, login or shared server.

**First minute.** Wake up on the moss ring. Read the warning before a sword lands, slip through it, turn a group into a single Slam target and recruit the first member of your brood. Teach by showing the attack path, the cooldown and the immediate result. Auto-spit frees the second thumb. Let the player keep the checkpoint to think about the next choice.

**Direction.** An illustrated opening gives way to a full-screen toy diorama. The slime, permanent buttons, hostile warnings and loot have separate silhouettes. Hit feedback scales with the encounter; a reduced motion switch keeps the timing readable. Each prestige step must affect play, not just the nameplate.

## v0.1.0 · First crown

- [x] New browser: start → defend Mossgate → recruit → evolve → become the raid boss → end → replay.
- [x] Real HP, combo, evasive action and ground slam. A player can lose and try again.
- [x] Checkpoint resume and persistent records. Verify the character source from a clean build.
- [x] Check 3D, post effects and batched sparks, painted fallback, touch while steering, rotation, pause and short desktop layout.
- [x] Stage only the finished browser game and verify HTTPS and both shelf paths.

Release evidence: a clean archive rebuilt the same browser files and passed all 59 tests. On public HTTPS the desktop 3D run loaded the model, moved, dashed, slammed, paused and restored. The illustrated run on a touch viewport cleared all six waves with controlled keyboard input, replayed, lost, reloaded and opened Heroic. A separate emulated touch test used simultaneous movement and Dash and checked rotation. These are not physical phone tests. The release owner compares the pushed subtree to the candidate after publication.

Further features are undecided. Keep the original run playable as new builds arrive.
