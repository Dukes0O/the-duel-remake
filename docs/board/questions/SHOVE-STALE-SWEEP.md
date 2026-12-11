# SHOVE-STALE-SWEEP decisions

- Cause differs from the brief: on a4f8b890a every measured previous pose equals the step-start pose. `stepKnock` already records it, in play and the fixture. The first gate ram instead moves the attacker about 30.48 m during vehicle separation. `armoredVehicleContact` separates in oval coordinates except for rider fights; far from the oval those metres expand in world space.
- Options: duplicate the existing previous-pose assignment (does not mend this), or extend the existing world-space separation to Scablands contacts. Pick: the latter, in `src/sim-contacts.js`, the card's contact hook. Keep the previous-pose invariant and add a speed-plus-contact-separation bound to the native fence rams. No existing assertion changes.
- Scratch proof: automatic approval review refused `git worktree add` because shared Git metadata is in the live repository. Requested permission for metadata only; no workaround attempted. Proof remains pending.

## Handoff

- The selected world-space correction passes the new regression and all game guards without moving a signature. No rule 18 signature review is needed.
- `test-review-evidence` needs an installed FFmpeg visible to the session. Options: change unrelated test tooling, or let the Director run it in the configured environment. Pick: leave its assertions and tooling unchanged; request that run in the change note.
- `test-full-check`'s sole sandbox failure passed when its exact temporary-repository case was rerun with escalation. No test changes.
- The scratch-worktree metadata permission remains unanswered. The automatic rejection forbids a workaround; hand off the requested scratch proof to the Director unless permission arrives. This prevents claiming ready to merge.
