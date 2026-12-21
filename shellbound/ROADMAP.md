# Shellbound · handoff

Read this and [README](README.md) first. Keep this as the **one** progress file. From the repo root, check `git fetch origin main`, `git log --oneline origin/main -- shellbound`, `git status -sb` and `git log origin/main..HEAD`. Use milestone tags in commit subjects. Update this page alongside the work, verify the remote tree after each push, and drop obsolete notes.

**Resume: S8 · Lanternwake ready for release review. v1.0 still live.** [Play](https://zhnyr.dev/shellbound/) · [Push history](https://github.com/zhmiyan/zhnyr.dev/commits/main/shellbound/). The deployed game is `7b83690`; S4 adds hosting templates, the shelf and notes without changing the running game. Start any new work from current `origin/main`, not a stale shared checkout.

## First journey
- [x] S1 · `da86204` Rules. Tested a first harvest → meal → new biome → picnic bench. One command engine, no server or renderer imports.
- [x] S2 · `1a81e33` Caravan. Two real sockets traded and solved a shared vault. Tested rollback of both journals on a failed write and an independent SQLite backup restore.
- [x] S3 · `7b83690` Play. Full-window diorama, farming, fishing, feeding, friends, decorating and trail goals. Tested all companions and beacon from a fresh solo save. A new recipe fixture needs no engine edits.
- [x] S4 · [Release and shelf](https://github.com/zhmiyan/zhnyr.dev/commits/main/shellbound/deploy/). Public HTTPS: solo reload retained the bench without opening a socket. Two browser profiles exchanged crops; after host reload the visiting player turned another stone. Both balances survived rejoining. Checked fishing and rotation on an emulated phone and tablet, and followed the public shelf link on desktop and emulated phone. 12 automated tests passed; physical devices and load capacity are untested.

## Lanternwake · 1.1
- [x] S5 · Travel kitchen and deck. Strictly migrate v1, cook from starter crops, reach Glowcap Hollow, befriend Luma. Place, pack and move creations without overlap. Visitor projection, full deck and collisions covered. 17 tests passed. Keep S5–S7 together for publication: older clients cannot render the Hollow.
- [x] S6 · Lantern flight. Solo or shared, one move per step; earn silk, dye Puddle, light up the sky. Verified stale inputs, departures, rewards, rejoining and the old-client refresh prompt. S5 `01c72da` local; wait for S7 to push together.
- [x] S7 · Playable update. Integrate the new biome, friends, models, layout, cooking, flight board, guidance and rewards. Local QA: emulated phone solo visit, seven moves, dye, bench relocation and reload; two independent profiles shared a flight and retained both dyes and balances. Existing solo, touch and crew flows passed. Public verification belongs to S8.
- [ ] S8 · Release. Back up the database and test restore, ship when empty, verify live and record push evidence here.

## Decisions
- Shared simulation, separate solo and online journals. Online clients send intent, never inventory. No account required. Never discard an unreadable save to start fresh.
- Keep identifiers stable. Add examples and checks before abstracting a new system. No new TODO files; operational instructions belong in the README.
