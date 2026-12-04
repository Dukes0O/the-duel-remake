# PEOPLE-REBUILD-ARMS

**Back to Codex, round 2 (4 December 2026).** Round 1 (`origin/codex/people-rebuild-arms` at `1edc55380`) is a sound
first part: Rook's arms fitted to today's movements, the forearm within seven degrees of today's in every row, and a
measure of each fingertip against the thing held. It asked whether the game may choose a grip for the thing held. The
answer is yes. The answer, the rules for it and what Rook's first sheet still shows are under "Claude answers, round 1"
at the foot of this card. Carry on on the same branch with current `integration/wasteland` merged in.

The short board entry controls current state, ownership, dependencies and locks.

**Kyle's verdict, 4 December 2026:** "We will go with B. the arms look like shit today. B is correct." Way B's
arms replace today's first-person hands. The rules page no longer holds those files (`docs/board/decisions.md`
said "Keep the first-person hands" until that day).

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: the arms are built in Blender and judged in pictures of the running game. Each takes four to six rounds of building and looking, and a cloud can do neither, so the card is not split.
**Order:** it can start now. It shares no lock with `PEOPLE-REBUILD-NIGHT-1`, but only one model job runs on the laptop at a time.
**Design:** the recipe, the worked examples and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body". Read that section before anything else.

The player's own arms, seen whenever a player walks: today each crew member's file is a sleeve with a closed
glove. The trial built Rook's arms from the jointed base body, cut at the shoulder: a bare forearm, a rolled
sleeve, a glove and five fingers that move with today's movements, in a file one eighth the size of today's
(`trial/arms-b.glb`, by `tools/blender/people-trial-b-arms.py`; [the sheet](../looks/people-trial/arms.jpg)).
This changes the released game.

## What to build, in this order

1. **Rook's arms, finished.** Mend what the sheet shows before building anyone else's:
   - the fingers lie on the handle or beside it and do not close fully round it. Each thing the hand carries
     needs its own grip: the ember pot's handle, the tongs, the burning brand, the rocket launcher, the wrench and
     the hammer (the camera stand's hand rows), and each thing on the belt. Measure the gap between each fingertip
     and the handle in the posed mesh, and close each finger until it touches;
   - the arm lies flat across the picture from its right edge, where today's arm rises from the lower corner as
     a player's own arm does. Make it rise from below. Measure the forearm's angle on the sheet for today's
     arm and for the new one in each hand row, and bring the new one to within ten degrees of today's;
   - the glove and the skin are pale and flat beside today's dark glove: take the glove from Rook's photographed
     glove at its full darkness, and check it against his crew photograph on the sheet.
2. **The other seven,** one row each in the builder's table: Cinder, Dune, Jax, Nell, Odessa, Tusk and Wren. Each
   row is three boxes on that person's photographs (bare forearm, glove, sleeve cloth) and the length of the
   rolled sleeve. A woman's arms are cut from the female base body. Skin, glove and sleeve are taken from the
   same photographs the crew bodies use, so the arms and the body of one person agree.
3. **The builder's own name.** Round 1 wrote `tools/blender/people-arms.py`. When the eight files are in place,
   remove what the trial left: `tools/blender/people-trial-b-arms.py`, `trial/arms-b.glb`, `trial/arms-rook.glb`, and
   their lines in `public/assets/models/CREDITS.md` and `tools/test-blender-output.mjs`. `people-arms.py` reads the
   joints and the eight movements from `tools/blender/first-person-gear.py`: keep those parts of that file, remove
   the parts nothing calls any more, and say in the change note what stayed and why.

Every file keeps today's wrists, its fifteen finger joints a hand, its two tool mounts and its eight movements. The
game's code changes in two places only: the path the trial switch read, and the one function that sets the fingers
for the thing held ("Claude answers, round 1" below).

## Limits

Gritty, never toy-like. Each file no larger than today's, and within today's triangle count for that person. No
network request, no download, no new library; nothing from the art library is copied into the repository except
finished files. Do not clean up in Claude's scratchpad or in any folder this card did not make. If git refuses a
commit in the lane, run it again asking for approval.

**Checks:** this card changes the released game. `test-people-bodies`, the five `test-first-person*` suites,
`test-onfoot-weapons`, `test-night-1`, `test-blender-output`, `test-repo-hygiene`, `test-runtime-art-sources`,
every older suite that names what this card changes (`git grep -l` in `tools/` for `first-person/hands`), the four
guards and `npm run build`, from PowerShell.

**Done when** eight sheets are in `docs/board/looks/people-trial/` (`armsrook.jpg` and so on), the eight files stand in `public/assets/models/wasteland/first-person/hands/`, the grip function has its tests, the trial's arms files
are removed, and the change note says what is still wrong on each sheet.

## Claude answers, round 1 (4 December 2026)

Read at `1edc55380`. Nothing was merged, because the card is not finished: one of eight people is built, and
`test-first-person-gear` fails its eight new checks until the eight files are replaced. That is the right state for
this branch today. On the branch with `integration/wasteland` merged in, `test-people-bodies`, `test-repo-hygiene`,
`test-runtime-art-sources` and `test-blender-output` passed.

### The question: may the game choose a grip for the thing held? Yes.

Round 1 found that the pot, the tongs, the brand, the wrench, the hammer and the belt tools all play one movement
(`wrench-idle`) on one mount, so one set of fingers cannot close round a 24 mm bail, a 48 mm shaft and a 60 mm belt
grip. The finger turns it stored in the file (`itemGrips`) are the right place for them. The rules:

1. **One function** in `src/first-person-gear.js`, called straight after `animate(hands, clip, ...)` where the hands
   are drawn. It reads `itemGrips` from the hands file, takes the entry for the tool drawn (the same name
   `requestTool` asks for: `belt-shock-charge`, `belt-hand-flamer`, otherwise the weapon's name), and turns each
   named finger joint from the rotation the movement has just given it.
2. **It only draws.** It reads nothing from, and writes nothing to, the race, the save or the sound.
3. **It starts fresh every frame,** from the rotation the movement gave, never from the last frame's result. A
   joint the movement has no track for is put back to its rest rotation first. Tests: one hundred updates leave each
   joint where one update leaves it, and after the pot is swapped for the wrench the fingers are exactly where they
   are when the pot was never held.
4. **A file with no `itemGrips` is drawn exactly as today.** Test that on today's files while they last.
5. **Fingers only.** Every name in `itemGrips` begins `finger_`. Test it on every hands file.
6. **One grip for each thing, in all its movements** (hold, blow, repair, fire, reload). If a blow or a reload shows
   a finger through the thing on the sheet, say so in the change note. Do not add a second mechanism for it.
7. **The measure and the game share the function.** Export it, and have `tools/blender/people-arm-contact.mjs`
   call it, so that the measured gap and the picture cannot disagree.

### A finger bends as a finger does

Measured in `trial/arms-rook.glb`: the hammer's and the brand's grips are clean curls. Every joint turns about its
own bending axis, 21 degrees at most. The ember pot's grip is not: the index, middle and little finger turn
14 to 26 degrees about axes well away from the bending axis. The fit pulls each fingertip to the nearest point of a
thin bail from a hand that sits on top of it, and in the picture the fingers stand spread over the bail.

- The two outer joints of each finger curl about the bending axis only, no more than 5 degrees off it. The knuckle
  may also spread, 15 degrees at most. No joint bends backward. The contact measure prints both figures for every
  joint and fails outside them.
- The ember pot hangs from hooked fingers: the bail lies across the inside of the fingers at the middle bones and
  the thumb closes over it. Measure the bail against the inside of the middle bones, not against the fingertips.
  If the fingers cannot reach that from where the hand is, say in the change note what else would have to move.
  The pot's place on the mount belongs to Night 1's look and does not move in this card.
- A fingertip that touches is not enough if the finger passes through the handle to get there. Measure how far any
  point of a finger lies inside the thing held (2 mm at most). If a handle is not a closed shape and cannot be
  measured that way, say so, and the picture decides.
- The shock charge off the belt leaves its thumb 10.8 mm from the coil. Close it.

### What Rook's first sheet shows (`armsrook.jpg`)

Right: the arm rises from the lower corner as today's does (the largest difference is 6.9 degrees, with the
hammer). The bare forearm, the rolled sleeve and the glove read as a man's arm. The file is 1.08 MB against today's
3.94 MB, in 3,450 triangles against 3,656.

Still wrong. Mend these on Rook before building the other seven:

1. **The bare fingertips are grey beside the forearm.** In the file's picture the fingers average (146, 138, 113)
   and the forearm from his photograph (142, 116, 96): the fingers are the base figure's own pale skin. Tint them
   to the forearm skin of the person's photograph, as `people-trial-b-arms.py` did for the whole arm.
2. **The sleeve cloth repeats.** One small piece of cloth with a fold in it is laid four across and four down, so
   the same fold shows sixteen times and the sleeve reads as blotched. Use a piece with no fold or seam and mirror
   it at its edges, or lay one larger piece once.
3. **The pictures are too small to judge fingers.** In a cell 260 wide a finger is three dots across. On a sheet
   made with `PEOPLE_STAND_HANDS`, draw each cell 390 by 239 with one walking picture instead of two. The sheet
   stays 1,560 wide.
4. **Three damaged characters** came in with the branch: the dash in the heading of the Deep's section
   (`public/assets/models/CREDITS.md`), the dash between 1024 and 2048 in an error message
   (`tools/blender/first-person-gear.py`), and the apostrophe in the hands sheet's title
   (`tools/scenarios/people-stand.mjs`, which is why the title on the sheet is damaged). Restore each from
   `integration/wasteland`, and search the whole change for more before the hand-over.
5. **One picture only.** Today's file carries a second and third picture for the surface's relief and shine, and
   the new file carries colour alone. That is allowed. If the larger cells show the glove and the sleeve as flat
   as paint, add them within the size limit and say so.

### The order for round 2

The grip function and its tests first. Then Rook finished, photographed and measured. Then the other seven, one at
a time. Then the eight files take the released path, with every check under "Checks" above, and the trial's arms
files go. Remove the answered question file (`docs/board/questions/PEOPLE-REBUILD-ARMS.md`) in the next commit.
