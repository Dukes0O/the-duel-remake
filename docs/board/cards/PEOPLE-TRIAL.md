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

## What the trial measured (Claude, 4 December 2026)

The sheets are in `docs/board/looks/people-trial/`: [Clinker](../looks/people-trial/clinker.jpg),
[Cinder](../looks/people-trial/cinder.jpg) and [the player's arms](../looks/people-trial/arms.jpg). Each shows what
the game draws today, way A and way B in the same rows, photographed in the running game by the camera stand
(`PEOPLE_STAND=cinder PEOPLE_STAND_TRIAL=cinder-a,cinder-b node tools/browser-harness.mjs scenario people-stand`).
The two picks are on [PEOPLE-TRIAL-VERDICT](PEOPLE-TRIAL-VERDICT.md).

Both checks are those of `tools/test-people-bodies.mjs`. "Seam" is how far the worst edge outside the shoulder
stretches when the arm turns 60 degrees (limit 1.6 times), with how far the arm travels (at least 10 mm).
"Backdrop" is the largest patch of studio backdrop left on the body (limit 4 cm²). Times are from the laptop's clock.

| Subject | Body | File, bytes | Triangles | Seam | Arm travel, mm | Backdrop, cm² | Builder's time | Model job |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Clinker | today | 427,816 | 6,500 | fails: 55.8 and 59.2 times | 617 and 631 | 1.8 | | |
| Clinker | way A | 382,704 | 6,300 | passes, 1.0000 | 631 and 624 | 0.000 | 25 minutes | 6 seconds a run |
| Clinker | way B | 334,728 | 5,885 | passes, 1.0000 | 703 and 693 | 0.000 | 70 minutes, with the builder written from nothing | not timed |
| Cinder | today | 1,783,380 | 4,200 near, 1,740 far | passes, 1.0000 | 651 and 655 | 0.000 | | |
| Cinder | way A | 1,782,252 | 4,080 near, 1,740 far | passes, 1.0000 | 647 and 655 | 0.012 | 13 minutes | 1.5 seconds a run |
| Cinder | way B | 570,684 | 7,806, one level | passes, 1.0000 | 602 and 607 | 0.000 | 42 minutes | 5.6 seconds a run; 8.3 minutes in all with the review pictures |
| The arms (Rook's) | today | 3,942,036 | 3,656 | passes, 1.35 and 1.49 | 211 and 137 | 0.000 | | |
| The arms | way A | 1,737,712 | 3,000 | passes, 1.0000 | 330 and 314 | 0.000 | 16 minutes for both ways | 2.4 seconds a run |
| The arms | way B | 490,336 | 4,558 | passes, 1.0000 | 696 and 442 | 0.000 | (in the 16 minutes) | 1.7 seconds a run |

Every trial body loads through the game's own loader, plays the game's own movements, stays within 8,000 triangles
and is no larger than today's file. None is on the list of expected failures.

**What way A is.** For Clinker the whole person is carved again from his four photographs, with the trunk carrying
no weight of the arm joints and each arm a solid of its own. For Cinder only the arms are carved again; her trunk,
joints, movements and far level are today's. For the arms, `tools/art/hands-source-sheet.py` holds two library arm
models and no photograph of a hand, so way A carves Rook's arms from his crew photographs, where a hand is about
fifty pixels long.

**What has to be done again for the next person.**

- *Way A:* four marks on each arm in the front and the back photograph (armpit, seam, bend, gap), a table of the
  arm's depth from the profile, and for a whole person the masks and flank numbers of the trunk. It needs no new
  code. It can make no fingers from the photographs the repository holds, and it cannot change a body's shape: a
  person carved from a man's photographs stays that man.
- *Way B:* one row of a table (the crops, the head's box, the hand boxes, the rows where each garment starts and
  ends) and four to six rounds of pictures. Hair is new work for each kind of hair (a bun, a hat, a shaved head).
  A man uses the male base body and a woman the female one. The player's arms need one row for each crew member:
  three boxes on the photographs (bare forearm, glove, sleeve cloth) and the length of the rolled sleeve.

**What is still wrong, sheet by sheet.**

- *Clinker, way A:* the hands are closed mitts with no fingers. From his right side the coat is paler than from
  the front, because the side photograph is paler; today's body has the same fault.
- *Clinker, way B:* the fingers stand open like claws at rest. Seated and asleep, the coat opens at the lap and
  dark shapes show through. The face is smoother and younger than the photograph. The same paler right side.
- *Cinder, way A:* the arms are plain tubes that end in closed mitts. The far level still has today's arms.
- *Cinder, way B:* the hair is a smooth faceted shell, with the bun a lump. The chest is one rounded barrel with
  the gas mask and pouches painted flat. The hips are wide from the front. Her right side is her left side
  mirrored, since no photograph shows it. There is no far level, so all 7,806 triangles are drawn at any distance.
- *The arms, way A:* each arm is a mottled lump with no hand; it does not read as an arm at all.
- *The arms, way B:* the fingers lie on the handle or beside it and do not close fully round it. The arm comes in
  from the side of the picture, as today's sleeve does, not from below. The camera stand photographs Rook's arms
  only; the other crew members' arms are not built.

**Three things settled while the trial was built (Claude, 4 December 2026).**

- *Clinker's breadth.* The cast gives Clinker a width of 1.11 (`src/world/cast.js`), and the game widens today's
  body by it. The trial bodies are now widened the same way, so the sheet compares the three at one breadth. The
  rebuild builds his breadth into the shoulders and the coat, so that his head is not widened with them.
- *The sheets' names.* One sheet a subject, `docs/board/looks/people-trial/<clinker|cinder|arms>.jpg`, each with
  all three bodies. The placement check admits exactly that; the two-body sheet of stage 1 is gone.
- *Trial files under `public/`.* They stay there until the verdict, because the game's own loader has to serve
  them to the camera stand. The six files are 5.3 MB together. On the day of the verdict the files of the way not
  chosen are deleted, and `PEOPLE-REBUILD` replaces today's files with the chosen way's; the `trial/` folder does
  not outlive the rebuild's first batch.
