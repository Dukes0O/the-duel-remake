# PEOPLE-CHECKS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: both checks are measured in Node on the model files.
**Order:** can start now. It opens `PEOPLE-TRIAL`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 5. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/people-checks` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Two checks in Node, on the model files, for every body the game can show (a new suite, `tools/test-people-bodies.mjs`):

1. **An arm moves alone.** When the arm's joint turns, the points of the torso, the head and the other arm stay
   where they were, within a small measured limit.
2. **No backdrop shows.** No part of a body's surface carries the pale backdrop of the photograph it was made from,
   measured on the picture the surface uses.

The bodies that fail today go into one list in the suite, each with the check it fails. The list may only get
shorter: the suite fails when a body that is not on the list fails, and when a body on the list passes and has not
been taken off. Cinder's arm and Clinker's backdrop are expected on it. This card repairs no body.

**Checks:** `test-crew-fighters`, `test-story-people`, `test-onfoot-figures`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** compare the list of today's failures with the strips of PEOPLE-STAND.
