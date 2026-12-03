# QA-STATUS-LANE-PATHS

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol). Kyle, 2 December 2026, at the end of the repository audit: "`tools/build-status.mjs` should print
repo-relative lane paths in `STATUS.md` instead of full local Windows paths." Small, and not urgent.

**The fault.** The table "Lane branches" on `docs/board/STATUS.md` has a Folder column. `tools/build-status.mjs` fills
it with the folder exactly as `git worktree list` reports it, which is the full path on this laptop, the Windows user
folder included. The page is committed and the GitHub repository is public, so every refresh publishes that path.

**The change.**

1. On the page, print a lane folder relative to the integration folder, with forward slashes: `.lanes/bowl-batch3-fix`.
2. A worktree outside the integration folder prints its last folder name only, with the word "outside" before it. A
   branch with no folder keeps "unknown".
3. Change only what the page prints. `tools/integrate-lane.mjs` and `tools/full-check.mjs` use the status tool; where
   either reads a lane folder from the report, it still gets the full path.

**Checks.** `tools/test-build-status.mjs` gains a check on its fixture: no line of the written page holds a drive
letter path or the home folder, one lane inside the integration folder prints as `.lanes/<name>`, and one outside
prints as "outside" with its folder name. Then `tools/test-integrate-lane.mjs`, `tools/test-full-check.mjs`,
`tools/test-board.mjs`, `tools/test-repo-hygiene.mjs`, the four guards and the build. No game code changes.

**Done when** a refreshed `docs/board/STATUS.md` holds no full local path, and the check above fails if one returns.
