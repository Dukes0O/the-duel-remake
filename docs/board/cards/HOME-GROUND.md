# HOME-GROUND

The short board entry controls current state, ownership, dependencies and locks.

**17:49, 6 December 2026 (Claude): HOME-SNEAKS round 2 is merged at `305f722a0`; both small items are done.** Codex (Sol, lane `home-sneaks`, `aa2706b24`): on a home with a tower and no lamp, the lookout says once, during the first raid at dark, that the crossbow cannot see without a lamp (`towerDarkTold`, an optional flag in the version 24 record); and when a raid ends, is left or the player quits, the crops in a felled sneak's dropped sack go back to their pots, while a sack carried off stays lost. The independent review (Sonnet, read-only) found no way to count a crop twice and no harm to the saved record. One small item is left here:

- **A save point reached during a raid.** `_writeOpenSavePoint` in `src/app.js` saves the open land without handing dropped sacks back, so if `save-points` is switched on, a save made while a felled sneak's sack lies on the ground keeps the pot half grown and the crops are lost on reload. Hand the sacks back there too before `save-points` goes on.

Claude's card (design lead), the umbrella for the town's redesign. The design is `docs/HOME_GROUND.md`; Kyle and
Gratian read it as the artifact "Home Ground". Kyle settled its five questions on 27 November 2026 (its section 16).
Claude cuts its ten build steps (section 15) into cards one at a time: each is driven by Claude, tried by Kyle and
Gratian, and only then is the next cut. Step 1 is card HOME-GROUND-1. Every older `wasteland-town` card stays held
(Kyle, 20 November 2026); this card and its steps are the town work that goes ahead.

Still open, and Gratian's: the seventh power food (section 8).

## Claude answers

**27 November 2026, step 1 merged** (HOME-GROUND-1). Carried into step 2's card: hide the Longhorn while he builds on
his own ground (it covers the lower right of the view); tint his ground a shade apart from the plain so it reads from
above; a second pass of wear and a few bent sheets on the tin. Owed before Kyle and Gratian try it: Claude's drive by
hand of step 1.

**27 November 2026, Claude's drive of step 1** (`docs/board/looks/home-ground/drive-1.md`): it works end to end. Six
things for step 2's card: show the hammering (a hammer in his hands, the panel rising, progress, the sound); put the
rocket launcher away and drop the car-aim label on his ground; mark where he stands from above and draw built pieces
clearly there; show the build outline only when he means to build, and offer to pick up the panel he faces; tell him to
step to the edge when hanging the gate; tint his ground. Step 1 is ready for Kyle's and Gratian's try.

**27 November 2026, step 2 merged** (HOME-GROUND-2): hens, nest boxes, the real clock, the board at the gate and the
six drive fixes. Owed before Kyle and Gratian try it: Claude's drive by hand. Carried to step 3's card: Moss drawn at
the crate when he brings the hens (he is only heard now), and the hammer in the third-person figure's hands too.

**27 November 2026, Claude's drive of step 2** (`docs/board/looks/home-ground/drive-2.md`): it works end to end, from
the hens arriving to gathering a day's 13 eggs into the store. Seven things for step 3's card: show the board's lines
only near the board and update them after gathering; place a nest box a step ahead of him, not at his feet; draw Moss
at the crate; fix the hen name box's sentence about the board; hide the weapon panel while the hammer is out; leave out
"You were only away for a moment"; make the hens easier to find. Step 2 is ready for Kyle's and Gratian's try.

**27 November 2026, after the drive:** the seven fixes are card HOME-GROUND-2-DRIVE (Codex Sol); the hen's art round 5
is HOME-HEN-BODY (Claude), merged the same day: a laying hen's own body, round, low and heavy, passed at
4 of 5 (`docs/board/looks/home-ground/hens-round-5.jpg`). Step 3 (builders) is cut after Kyle's and Gratian's try of step 2.

**27 November 2026, step 3 cut ahead of the try (Kyle):** HOME-GROUND-3 (the first coop and shed, raised by hand
from a load on Tin Town's flatbed, Codex Astra) and then HOME-GROUND-3B (Rook and Wren, the builders, Codex Sol).

**27 November 2026, Claude's drive of step 3 and the builders** (docs/board/looks/home-ground/drive-4.md): the
flatbed loop and the coop work; eight fixes are card HOME-GROUND-3-DRIVE (Codex Sol), the two that matter most being
that getting out of the truck reloads the tin and that Rook and Wren stop outside the fence.

**27 November 2026, step 4 cut ahead of the try (Kyle):** HOME-GROUND-4 (the watchtower, the raid clock, the test raid
and raids on his fence, Codex Astra), then HOME-GROUND-4B (the loot, Codex Sol).

**28 November 2026, the drive of steps 3 to 7B** (`docs/board/looks/home-ground/drive-5.md`): most of it works in play; Claude
fixed a freeze at once; the rest is HOME-GROUND-FIX-A (blockers), FIX-B (words and prompts) and FIX-C (look and handling).
