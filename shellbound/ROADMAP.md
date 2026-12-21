# Shellbound · handoff

Read this and [README](README.md) first. Keep this as the **one** progress file. From the repo root, check `git fetch origin main`, `git log --oneline origin/main -- shellbound`, `git status -sb` and `git log origin/main..HEAD`. Use milestone tags in commit subjects. Update this page alongside the work, verify the remote tree after each push, and drop obsolete notes.

**Resume: Lanternwake 1.1 live at `200516c`.** [Play](https://zhnyr.dev/shellbound/) · [Push history](https://github.com/zhmiyan/zhnyr.dev/commits/main/shellbound/). Start new work from current `origin/main`. Saves use schema v2; do not roll the server back to a v1-only reader once any v2 journals are written.

## First journey
- [x] S1 · `da86204` Rules. Tested a first harvest → meal → new biome → picnic bench. One command engine, no server or renderer imports.
- [x] S2 · `1a81e33` Caravan. Two real sockets traded and solved a shared vault. Tested rollback of both journals on a failed write and an independent SQLite backup restore.
- [x] S3 · `7b83690` Play. Full-window diorama, farming, fishing, feeding, friends, decorating and trail goals. Tested all companions and beacon from a fresh solo save. A new recipe fixture needs no engine edits.
- [x] S4 · [Release and shelf](https://github.com/zhmiyan/zhnyr.dev/commits/main/shellbound/deploy/). Public HTTPS: solo reload retained the bench without opening a socket. Two browser profiles exchanged crops; after host reload the visiting player turned another stone. Both balances survived rejoining. Checked fishing and rotation on an emulated phone and tablet, and followed the public shelf link on desktop and emulated phone. 12 automated tests passed; physical devices and load capacity are untested.

## Lanternwake · 1.1
- [x] S5 · `b92a394` Travel kitchen and deck. Verified v1 migration, cooking from starter crops, Glowcap Hollow and Luma. Covered packing, moving, collision refusal and what visitors can see.
- [x] S6 · `46d21fb` Lantern flight. Solo and shared play, silk rewards and dyes. Verified stale inputs, departures, rejoining and the old-client refresh prompt.
- [x] S7 · `200516c` Playable update. Emulated phone solo trip, seven moves, dye, bench relocation and reload. Two profiles shared a flight and retained their dyes and balances. Existing solo, touch and crew flows passed. Checked the animated Hollow on reload after a reduced-motion trip.
- [x] S8 · Release. All 24 tests passed. Verified the private SQLite snapshot and round-tripped every journal with the v2 reader. No players were connected at cutover. Verified S5–S7 on GitHub, all public assets against the build, the homepage link and the HTTPS solo and two-pilot flights. Both pilots kept their silk and dye after reconnecting; the visitor saw the moved bench. Phone checks used emulation.

**Next candidate:** preview the selected decoration on the 3D deck before placing it. Keep the six named spots and preserve saved layouts.

## Decisions
- Shared simulation, separate solo and online journals. Online clients send intent, never inventory. No account required. Never discard an unreadable save to start fresh.
- Keep identifiers stable. Add examples and checks before abstracting a new system. No new TODO files; operational instructions belong in the README.
