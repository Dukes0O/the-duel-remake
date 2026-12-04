# PEOPLE-REBUILD-ARMS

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
3. **The builder's own name.** `people-trial-b-arms.py` becomes `tools/blender/people-arms.py`.

Every file keeps today's wrists, its fifteen finger joints a hand, its two tool mounts and its eight movements, so
no game code changes except the path the trial switch read.

## Limits

Gritty, never toy-like. Each file no larger than today's, and within today's triangle count for that person. No
network request, no download, no new library; nothing from the art library is copied into the repository except
finished files. Do not clean up in Claude's scratchpad or in any folder this card did not make. If git refuses a
commit in the lane, run it again asking for approval.

**Checks:** this card changes the released game. `test-people-bodies`, the five `test-first-person*` suites,
`test-onfoot-weapons`, `test-night-1`, `test-blender-output`, `test-repo-hygiene`, `test-runtime-art-sources`,
every older suite that names what this card changes (`git grep -l` in `tools/` for `first-person/hands`), the four
guards and `npm run build`, from PowerShell.

**Done when** eight sheets are in `docs/board/looks/people-trial/` (`armsrook.jpg` and so on), the eight files stand in `public/assets/models/wasteland/first-person/hands/`, and the change note says what is
still wrong on each sheet.
