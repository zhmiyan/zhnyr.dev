# Shellbound · handoff

Read this and [README](README.md) first. Keep this as the **one** progress file. Check `git log --oneline -- shellbound`, `git status -sb` and `git log origin/main..HEAD`; a local commit is not a push, and a push is not a deploy. Use the milestone tags below in commit subjects. Update checkboxes and the resume line alongside the work, verify the remote tree after each push. Drop obsolete notes rather than starting a new diary.

**Resume: S2.** S1 passes `npm test` (fresh → Ripplemere → bench, timing and refusal cases). New game only. Build in a detached worktree from origin/main; do not include other games' unpushed work. No shelf link until live play passes.

## First journey
- [x] S1 · Rules. One command engine, versioned saves, authored content. Test a first harvest → meal → new biome → crafted addition. No server or renderer imports in game rules.
- [ ] S2 · Caravan. Two persistent homes, shared bridge, consent-based trade and a joint ruin. Test a real room, both journals in one transaction, a disconnect and a backup restore.
- [ ] S3 · Play. A full-window traveling diorama, farming, fishing, feeding, friends, decorating and trail goals. Test desktop, phone and tablet; solo must work without a room server.
- [ ] S4 · Release. Test the narrow production routes, finish an online interaction in two independent browsers, verify both saves after reload. Then link and check the shelf. Record tested limits and the next useful task.

## Decisions
- Shared simulation, separate solo and online journals. Online clients send intent, never inventory. No account required. Never discard an unreadable save to start fresh.
- Keep identifiers stable. Add examples and checks before abstracting a new system. No new TODO files; operational instructions belong in the README.
