# PEOPLE-ARM-STRETCH

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: measured in Node on the model files.
**Order:** can start now. Its arm list is the one `PEOPLE-FIRST-SHEET` shows Kyle.

**For Codex's cloud:** build on `codex/people-arm-stretch` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15).

PEOPLE-CHECKS-TRUE merged on 3 December 2026 (pull request 158). Its backdrop check is true: patches in square
centimetres against each texture's source photograph. Eighteen bodies show a patch of 6.5 to 88 cm² (the town walkers,
and the story walkers and open figures on the shared salt-road clothes); Clinker's largest is 1.8 cm² and the crew
have none. Its arm check is not yet true: it sorts
each rest point by the nearest bone segment, and these rigs' bones do not sit inside the carved limbs. Claude probed
the points it flags:

- **Crew and folk (about 650 mm "drift"):** the flagged points carry full hand weight and lie in front of the thigh,
  15 cm or more from the hand bone's line (Cinder vertex 1024 at -0.144, 0.728, 0.153 against a hand joint at -0.256,
  0.914, 0.041). They are the photographed hand resting on the thigh, nearer the thigh bone than the hand bone.
  Running the hand on 20 or 25 cm, and leaving every point within 12 cm of the hand unjudged, changed no result.
- **Story walkers, open figures and Clinker (105 to 302 mm):** the flagged points are the top of the shoulder,
  10 to 16 cm from the shoulder joint at neck height, carrying full upper-arm weight (walker-b vertex 556 at -0.157,
  1.479; Rell vertex 704 at -0.127, 1.510; Clinker vertex 379 at -0.145, 1.552). Whether that shows as a fault depends
  on what joins them to the neck.

**The cure: judge the seam, not the place.** The fault this check exists for is a body torn or dragged by its arm: a
web of skin, a shoulder pulled off the neck, a piece of trunk carried away. Each of those stretches the mesh edges
that join what moves to what stays. Turn each upper arm 60 degrees as now and measure every mesh edge: no edge may
grow past 1.6 times its rest length (the limit CREW-BODY-RECIPE proved for the crew's actions), except inside the 8 cm
shoulder band. A hand resting on the thigh as its own closed part joins nothing and passes; a shoulder top weighted to
the arm beside a neck weighted to the neck stretches the edges between them and fails. The arm's own points must still
travel 10 mm, and fixed poses stay `no-joint`. Print each body's worst edge (its two points, their main bones, rest
and turned length). Drop the nearest-segment sort. Record the list again from what the models give.

**Checks:** `test-people-bodies`, `test-crew-fighters`, `test-story-people`, `test-onfoot-figures`, the four guards
once and `npm run build`. Each changed assertion is listed in the change note with its reason.

**For Claude to run:** compare the new arm list with the PEOPLE-STAND strips (Cinder raising each arm; a story walker
raising each arm).

## Claude answers
