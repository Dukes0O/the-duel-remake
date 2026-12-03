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

## Claude answers

**3 December 2026, review of round 1 at `481348273` (pull request 154): one fix round, in a laptop lane.** The list
must start true, because it may only get shorter. Neither check yet measures what this card asks:

- **The arm check counts the arm as body.** Its protected region (within 0.7 of the shoulder's distance from the
  middle, above the neck joint, or 25 cm below the wrist) takes in the arm's own points: the crew, folk and story
  walkers hang their arms inward with the hands on the hips, and the top of the upper arm rises above the neck joint.
  Turning each left upper arm 60 degrees, every protected point that moved on Cinder, Jax, Dace and Moss carries full
  arm weight (up to 697 mm is the hand swinging); no point without arm weight moved at all. Clinker alone shows chest
  points carrying up to 0.34 arm weight that move 48 mm.
  **Cure:** sort each rest-pose point by its nearest bone segment (head to child head; a hand runs on 10 cm past its
  joint, the head 25 cm). Points nearest the turned arm's three bones move with it; points within 8 cm of that
  shoulder joint are the blend band and are not judged; every other point is protected and may move at most 5 mm. The
  10 mm travel rule stays, on the arm's own points. First-person hands keep their sleeve rule.
- **The backdrop check fails a body on one texel.** Wren fails on 1 pale texel of 701,116, Cinder on 2, Odessa and
  Hetty on 4, three town walkers on 1; a pale-colour rule cannot tell the larger counts (Tusk 39, the salt-road clothes
  up to 492) from pale cloth.
  **Cure:** measure against the photograph each texture was cut from wherever the repository keeps it (its recipe
  names it). Join pale texels into connected patches and give each patch its area on the body in square centimetres,
  from the triangles that carry it. A body fails when one patch reaches 4 cm². Where no source photograph is kept, a
  pale patch counts only if it touches the figure's cut edge. Print every body's largest patch, failing or not.
- Record the new list from the merged models. If Cinder's arm or Clinker's backdrop then passes, it stays off the list
  and the change note says so with the numbers; no limit is lowered to catch it.

