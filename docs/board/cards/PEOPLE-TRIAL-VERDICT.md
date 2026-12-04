# PEOPLE-TRIAL-VERDICT

The short board entry controls current state, ownership, dependencies and locks.

**Kyle's own try.** `PEOPLE-TRIAL` was finished and merged on 4 December 2026, so this card now waits for Kyle.
**Order:** after `PEOPLE-TRIAL`. It opens `PEOPLE-REBUILD`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 6. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle looks at the motion strips of PEOPLE-TRIAL and gives two verdicts: which way people seen close are built, and
which way his own arms are built. The second verdict also answers whether the words "first-person hands" stay on
the rules page (`docs/board/decisions.md`, "Keep these").

CREW-BODY-TRUE and STORY-PEOPLE-OUTFITS are held on this card since 3 December 2026, because both would build
bodies by the way that the trial is testing.

## Claude's two picks (4 December 2026)

The three sheets, each with what the game draws today, way A and way B in the same rows:
[Clinker](../looks/people-trial/clinker.jpg), [Cinder](../looks/people-trial/cinder.jpg) and
[the player's arms](../looks/people-trial/arms.jpg). The measures and what is still wrong on each sheet are below,
under "What the trial measured".

**1. People seen close: way B, the jointed base body dressed from the photographs.**

- *Reason.* It is the one way that gives a person a head of their own, hands with fingers that close round a
  thing, and a body whose shape is chosen: Auntie Solder built on the female body is a woman, and an Ash Man built
  on the male body is a man and not "a collection of rudimentary geometry". Clinker is one coat from every side, and Cinder's raised arm
  is an arm with a hand on it. Way A mends the worst of today's faults (Clinker's two coats, Cinder's lump of an
  arm) and keeps the photographed face, but its hands stay closed mitts, and it can only repeat the photographs
  it is given.
- *Cost.* About three quarters of an hour of Claude's time for each person, seconds of the model job, and a file
  a third to four fifths the size of today's. Way A costs about a quarter of an hour a person.
- *What the rebuild has to mend first,* because the sheets show it: the coat that opens over the lap when Clinker
  sits or sleeps, fingers that stand open at rest, a face smoother than the photograph, hair that is a smooth
  shell, and a second, lighter level for fighters seen far off.

**2. Kyle's own arms: way B, the base body's arms and hands cut at the shoulder.**

- *Reason.* It is the only one of the three that looks like an arm with a hand: a bare forearm, a rolled sleeve,
  a glove and five fingers that move with today's movements. Way A cannot be done well, because nobody has
  photographed a hand close; carved from the crew photographs it is a lump.
- *Cost.* Under a quarter of an hour of Claude's time for each crew member's arms (Rook's took 16 minutes with
  way A built beside them), and a file one eighth the size of
  today's (490,336 bytes against 3,942,036).
- *What it has to mend first:* the fingers do not yet close fully round the pot's handle, the tongs and the brand.
- *The rules page.* Today's page says "Keep the first-person hands" (`docs/board/decisions.md`). Choosing way B
  replaces those files, so that line changes only on Kyle's word.

Nothing the game draws today has changed. The trial bodies are drawn only for the camera stand.

## The two ways (from the trial card, Claude, 4 December 2026)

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

## What the trial measured (Claude, 4 December 2026)

The sheets are in `docs/board/looks/people-trial/`: [Clinker](../looks/people-trial/clinker.jpg),
[Cinder](../looks/people-trial/cinder.jpg) and [the player's arms](../looks/people-trial/arms.jpg). Each shows what
the game draws today, way A and way B in the same rows, photographed in the running game by the camera stand
(`PEOPLE_STAND=cinder PEOPLE_STAND_TRIAL=cinder-a,cinder-b node tools/browser-harness.mjs scenario people-stand`).
The two picks are above.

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

**What way A is.** For Clinker the whole person is carved again from his four photographs, with no part of the
trunk tied to the arm joints and each arm a solid of its own. For Cinder only the arms are carved again; her trunk,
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
