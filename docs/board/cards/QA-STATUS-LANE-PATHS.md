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

## Claude answers

**2 December 2026, before the kickoff (the two-card pilot).** This card is built in the cloud, round 1 only. The
laptop Director has claimed it on the board, so the branch never edits `docs/board/board.yaml`
(`docs/CODEX_PLAYBOOK.md` section 15). A fix round, if the review asks for one, is built in a laptop lane.

- **Where the change goes.** Only `renderStatus` in `tools/build-status.mjs` changes: the Folder cell of the "Lane
  branches" table, which prints `row.path` today. Each lane row of the report keeps its `path` as the full folder,
  because `lanes()` and the removal check use it. No other tool reads that field.
- **How a folder is printed.** Compare the lane folder with the integration folder after `resolve` on both, without
  regard to letter case on Windows. Inside: the relative folder with forward slashes (`.lanes/bowl-batch3-fix`).
  Outside: the word `outside`, a space and the last folder name (`outside clean-lane`). No folder: `unknown`, as now.
- **The check, written to pass on Linux and on Windows.** The `lanes` fixture in `tools/test-build-status.mjs` already
  makes its lanes in the fixture home, outside the fixture root: the written page must print each as `outside <name>`.
  Add one lane inside the fixture root under `.lanes/`: the page must print `.lanes/<name>`. If that folder disturbs a
  clean-state check in the fixture, ignore `.lanes/` in the fixture as the real repository does. Last, no line of the
  written page may contain the fixture root or the fixture home as a full path, with either kind of slash. Do not
  test for a drive letter: the cloud has none.
- **Do not refresh `docs/board/STATUS.md` on the branch.** The laptop refreshes it at the merge, and a refreshed page
  on the branch would conflict with it.
- **A suite that cannot run in the cloud** (one that needs Windows, the Recycle Bin or a browser) is listed under "For
  Claude to run" with the reason. It is not skipped without a word and it is not changed.
- **Handing over.** `docs/changes/QA-STATUS-LANE-PATHS.md` (15 lines at most) and one pull request into
  `integration/wasteland`, as section 15 says.
