# PEOPLE-TRIAL

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `PEOPLE-STAND` and `PEOPLE-CHECKS`. It opens `PEOPLE-TRIAL-VERDICT`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 6. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Claude builds Cinder, Clinker and the first-person arms that carry the pot, each in two ways:

- **A.** Carved from photographs as today (`tools/blender/hull_model.py`, `photo_model.py`), with the arms held out
  from the body in the source pose, so that an arm has its own points and can move alone.
- **B.** A jointed free base body with a permissive licence, named in the change note, dressed and faced from
  photographs.

One model job runs at a time, and the room checks come first (memory, the page file and the disk). Each result goes
through the camera stand of PEOPLE-STAND and the two checks of PEOPLE-CHECKS. The cost of one new character is
measured for each way: Claude's time, the job's time and the size of the file.

Kyle gets the motion strips side by side with two picks from Claude, one for people seen close and one for his own
arms, each with its reason and its cost. The winning recipe is written into `docs/ART_LINE.md` in the same commit
as the pick.

## Claude answers

**3 December 2026, from PEOPLE-ARM-STRETCH (merged):** Clinker carries a measured web. When either upper arm turns 60
degrees, an edge from the forearm to the chest stretches from 8.1 mm to 450.8 mm on the left (55.8 times) and from
7.3 mm to 433.9 mm on the right (59.2 times). `tools/test-people-bodies.mjs` lists him under `arm`; whichever way of
building a person this trial picks has to take him off that list.

**3 December 2026, from the first PEOPLE-STAND strips** (`docs/board/looks/people/`):
- **Clinker turning:** at three-quarter view he shows two coats side by side, the dark front coat and a pale cream
  panel beside it; at full side the pale coat is the whole figure. His front and side photographs are standing as
  separate flat panels. This is the pale strip Kyle saw. It is coat colour from the side photograph, not backdrop, so
  `test-people-bodies` (which cleared Clinker's backdrop at 1.8 cm²) cannot catch it; the trial judges it from the strip.
- **Cinder raising her arm (reload):** the raised arm reads as a large lumpy mass at the shoulder rather than an arm,
  and the trunk leans with it. The seam check finds no stretched edge, so the fault is in the shape and the movement,
  not a tear: the strip is the measure.
- **The player's hands:** the pot hangs from a blue sleeve while the other hand floats beside it as a small closed
  fist; the shock charge shows the same fist. Kyle said these do not look like hands; judge each item from its row.


## The trial as it is built (Claude, 4 December 2026)

Kyle, 4 December: "Auntie Solder is still a man and the ashmen are still a collection of rudimentary geometry. I
thought those were to be fixed." Both wait on this card, so it starts today, ahead of Claude's other plays.

**Nothing shipped changes in this card.** Every trial body is a new file under
`public/assets/models/wasteland/trial/`, and the game draws one only when the camera stand asks for it by name. The
bodies the game draws today stay as they are until Kyle's verdict.

**Way B is built first**, because it is the one way that gives a person real joints, and Clinker first, because his
fault is the worst (two coats side by side at a three-quarter view).

- **Way B, a jointed base body.** The body is Quaternius's "Universal Base Characters [Standard]", CC0, which is
  already on the laptop (`C:/Users/kyleb/dev/art-library/quaternius-universal-base-characters-standard`) and already
  listed in `tools/art/catalog.json`. `tools/blender/rescue-people.py` is the worked example of reading it. The body
  is scaled and shaped to the person's photographs (height, shoulder and hip width, the length of each limb). The
  face and hands take their skin from the person's photographs. Clothes are shells built over the body's own
  surface and bound to the same joints, so a sleeve bends at the elbow with the arm; a long coat is one closed
  skirt with a vent. Each shell wears the person's photographs (front, side, back). Nothing from the library is
  copied into the repository except the finished file.
- **Way A, carved as today with separate arms.** The trunk and legs are carved from the photographs with the arms
  masked out of every view. Each arm is carved on its own from its part of the front and back photographs and joined
  at the shoulder with its own points. Way A uses the photographs the repository holds. If it needs new photographs
  with the arms held out for every person, that is part of its cost and is written down as such.
- **The arms that carry the pot** are built both ways too: in way B from the base body's own arms and hands, cut at
  the shoulder; in way A from the hands' photographs (`tools/art/hands-source-sheet.py`).

**What each trial body must do.** It loads through the game's own loader and plays the game's own movements, so the
camera stand (`tools/scenarios/people-stand.mjs`) photographs it beside today's body in the same rows: for Clinker
rest, turn, walk, talk, run, sit and sleep; for Cinder her fighter's rows, with the reload; for the arms each
carried item. It passes both checks of `tools/test-people-bodies.mjs` (the backdrop and the arm's seam). It stays
within 8,000 triangles a figure, and its file is no larger than today's.

**What is measured for each way:** the builder's hours, the model job's minutes, the file's size, the triangle
count, the result of the two checks, and what would have to be done again for the next person.

**What Kyle gets:** for each subject one sheet with today's body, way A and way B in the same rows, and two picks
from Claude with the reason and the cost of each.

**Photographs for the first rebuild** are asked of Codex now on `PEOPLE-PHOTOS-NIGHT-1` (Auntie Solder and Dot, each
a woman of her own), so that the rebuild can begin with Auntie Solder on the day of the verdict.
