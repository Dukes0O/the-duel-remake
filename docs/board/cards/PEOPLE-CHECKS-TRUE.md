# PEOPLE-CHECKS-TRUE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: both checks are measured in Node on the model files.
**Order:** can start now. Its list is the one `PEOPLE-FIRST-SHEET` shows Kyle.

**For Codex's cloud:** build on `codex/people-checks-true` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15).

PEOPLE-CHECKS merged on 3 December 2026 (pull request 154) with `tools/test-people-bodies.mjs` and a list of today's
failures that may only get shorter. Claude measured the round after the merge (review on pull request 154): most of
the list is a fault of the checks, not of the bodies, and a list that may only get shorter has to start true, or a
repaired body can never leave it.

1. **The arm check counts the arm as body.** A point is protected when it lies within 0.7 of the shoulder's distance
   from the middle, above the neck joint, or 25 cm below the wrist. The crew, the folk and the story walkers hang their
   arms inward with the hands on the hips, and the top of the upper arm rises above the neck joint, so the arm's own
   points fall in the protected region. Turning each left upper arm 60 degrees: every protected point that moved on
   Cinder (122 points, up to 640 mm), Jax (205, 697 mm), Dace (41, 178 mm) and Moss (59, 387 mm) carries the full
   weight of that arm's bones; it is the hand swinging with its own arm. No point without arm weight moved at all, on
   any body probed. Clinker alone shows chest points carrying up to 0.34 arm weight that move 48 mm.
   **Cure:** sort each rest-pose point by its nearest bone segment (head to child head; a hand runs on 10 cm past its
   joint, the head 25 cm past the neck). Points nearest the turned arm's three bones move with it. Points within 8 cm
   of that shoulder joint are the blend band and are not judged. Every other point is protected and may move at most
   5 mm. The 10 mm travel rule stays, on the arm's own points. First-person hands keep their sleeve rule. Fixed poses
   stay listed as `no-joint`.
2. **The backdrop check fails a body on one texel.** Wren fails on 1 pale texel of 701,116, Cinder on 2, Odessa and
   Hetty on 4, walker-a, walker-h and walker-trader on 1; nobody could see these. The larger counts found by colour
   alone (Tusk 39, the salt-road clothes up to 492 spread across a 950-texel-wide box) may be pale cloth. Clinker,
   measured against its own photograph, has 17 texels spread over a 200 by 115 box.
   **Cure:** measure against the photograph each texture was cut from wherever the repository keeps it (its recipe
   names it; the town walkers and Clinker already do this). Join pale texels into connected patches and give each
   patch its area on the body in square centimetres, from the triangles that carry it. A body fails when one patch
   reaches 4 cm². Where no source photograph is kept, a pale patch counts only if it touches the figure's cut edge.
   Print every body's largest patch, failing or not.
3. **Record the list again** from what the models give. If Cinder's arm or Clinker's backdrop then passes, it stays off
   the list and the change note says so with the numbers; no limit is lowered to catch a body.

**Checks:** `test-people-bodies`, `test-crew-fighters`, `test-story-people`, `test-onfoot-figures`, the four guards
once and `npm run build`. Each changed assertion is listed in the change note with its reason.

**For Claude to run:** compare the new list with the PEOPLE-STAND strips.

## Claude answers
