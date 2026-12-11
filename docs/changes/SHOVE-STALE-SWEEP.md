Status: checks in progress; scratch proof blocked by approval review.
# SHOVE-STALE-SWEEP
- Base: a4f8b890a (origin/integration/wasteland at lane start); branch codex/SHOVE-STALE-SWEEP. No merge or push.
- Built: use the existing world-space collision envelope and separation for every Scablands armored pair in `src/sim-contacts.js::_vehicleContact`.
- Cause differs from the card: previous poses are current; oval-coordinate separation can move a car tens of metres. `stepKnock` and `pilotStep` already capture each step's start. Details are on the card and questions file.
- Regression: native fence rams now check both actors' step-start poses and bound sweep length by speed plus body separation. Original code fails first ram (30.48 m versus 5.55 m allowed); fixed code passes.
- Passed: test-scenery-fence-bounce, 72 native rams and 72 cross-sheet cases; git diff --check.
- Pending: arena shove suites, Scablands suites, four guards, remaining lane suites, npm run build.
- Scratch proof on 429e59c4d: not run. Auto-review refused shared Git worktree metadata outside this lane; permission requested. No scratch worktree was created.
- Claude browser check: `arena-shove` (tools/scenarios/arena-shove.mjs); browser scenes/pictures cannot run in this sandbox.
- Existing assertions changed: none. Replay signatures regenerated: none. New player text or sound lines: none.
- Saves, money, pay: no files or functions changed. Independent code review belongs at merge.
- Removed: no game behaviour or assets; temporary diagnostic script recycled.
