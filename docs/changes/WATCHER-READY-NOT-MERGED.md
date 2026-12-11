# WATCHER-READY-NOT-MERGED

Status: ready to merge

Kyle asked on 10 December 2026 whether the Watcher should catch finished work left unmerged (three Codex hand-backs sat 8 to 12 hours).
This lane is stacked on WATCHER-WAKE-BOOKINGS (same module and test file); merge that first.

- `tools/watcher-checks.mjs` `readyNotMerged(branches, schedule, {now, director})`: any `codex/*`, `lane/*` or `cloud/*` branch whose change note
  starts "Status: ready to merge" and whose tip is not on `origin/integration/wasteland` after 3 hours is reported to the Director once per tip
  (key: branch and tip), naming the card, the branch, the tip and how long it has waited. A card an open or approved laptop-turn booking names in its job
  is reported as booked, not as "nobody has booked it".
- `tools/test-watcher-checks.mjs` grows to 24 checks: under 3 hours (2.9) is not reported, over (3.1) is; the key is branch plus tip; a merged branch and
  a branch not marked ready are not reported; a booked card says booked.

**Outside the repository (`duel-alarm-clock/line-watch.mjs`, Kyle's scheduled task).** Inside the block added for WATCHER-WAKE-BOOKINGS, after the
lapsed-bookings line: the script lists the ready branches from the refs it already reads (`refs`: cloud, lane and codex), with the tip's commit time and
whether integration holds it, and passes them to `readyNotMerged`. The older once-in-three-hours reminder to the Integrator stays as it was. Not run live
(running it records every key as told): the Watcher's first real run after both merge is the proof.
