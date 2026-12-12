# FIRST-CUT-PLAY

Claude plays Day 3, Day 4 and Night 5 by hand, one chapter a round, mends the small faults the play finds and puts
the larger ones on cards. No chapter is switched on for players by this card. No save, pay or money change.

## Round 1: Day 3

### How it was played

`tools/hand-drive.mjs` in a visible Chrome on a private port, sound on, memory-only saves, with only Day 3's switches
on (`hidden-road`, `story-choices`, `story-day-3`, `crew-gear`, `warlord-cards`). Eight plays from the forge to the
results page: the bridge fought on Easy and on Medium, the ships way, the South Ford, under the mesa, the toll paid,
and the toll refused on Easy and on Medium. The riders never damaged the car on either difficulty, so the wrecked
ending was reached by setting the wreck by script; that one ending was seen, not played. The way "Turn back for the
long road" joins the ships way, which was played, and was not played again on its own.

The pictures are on one sheet, `docs/board/looks/first-cut-play/round-1.jpg`, with its note beside it.

### What a player meets

- **Fun:** the bridge raid and burning the ash banks ("get within 9 m and hold 4" matches the flamethrower's key),
  Mabel's cut under the mesa, Dace's lantern line through the dark ford, Imre's radio call and its warning of riders,
  and the endings that remember the choice ("Clinker remembers the ember you gave him at the bridge").
- **Bored:** the well road and the road home are each about two minutes behind Bess with nothing in them
  (DAY-3-PACE).
- **Stuck:** in the ford, Bess could be left stuck in the last metres with no way to free her (mended); at the bridge,
  parked rider cars can box the car in while her gas drains (DAY-3-BRIDGE-FIGHT).
- **Unclear on screen:** the forge's map opens over the choices and letters the ways A to D while the choices number
  them 5 to 8; the cut's caption names no keys; the results page has no backing; the map called each road's end
  "ROAD WELL/18" (mended) (DAY-3-SCREENS).
- **Unfair:** the wrecked ending is almost out of reach, because the riders aim only at Bess; and a fight lost at the
  first bank ends the day in the tow within a minute (DAY-3-BRIDGE-FIGHT).
- **Faults seen:** Clinker stood inside the car at the toll; his last word after a fought crossing came from nobody,
  630 m past the bridge; the kiln count faced away from the kiln; the rides home held a raised rocket launcher (all
  mended); the girder sack still cannot be followed, the ships are not drawn on the ships way, and the tow at dawn
  starts in the night (DAY-3-LOOKS).

### Mended

| What | Where | Seen again |
| --- | --- | --- |
| Bess stuck in the ford's last 12 m is let off when the car waits at the far bank, instead of draining dry | `src/world/jobs/day-3-rule.js`; new case in `tools/test-day-3.mjs` (failed before the mend, passes after) | rule test |
| Each of Bess's roads names its end on the map and road arrow ("Across the bridge") | `src/world/jobs/day-3.js` | sheet tile 16 |
| The car stops 14 m before Clinker at the toll talk | `src/world/jobs/day-3.js` | tile 3 |
| Clinker stands at the bridge's far end for the fought crossing's last word, the girders behind him | `src/world/jobs/day-3.js` (the deck's end measured at 667 m along the road) | tile 4 |
| The kiln count is staged and framed as Day 4's: Cinder at the kiln, the player beside her | `src/world/jobs/day-3.js` | tile 10 |
| The tow and the running-board ride are watched with empty hands, as the kiln count is | `src/render3d.js` | tile 12 |

`tools/hand-drive.mjs` also changed: it captures the whole window (a clipped capture returned old frames on a screen
scaled to 150%), and before a key it waits 350 ms for the pause screen to clear, as it already did before a mouse
press.

### Cards

DAY-3-BRIDGE-FIGHT (Codex Sol), DAY-3-SCREENS (Codex Sol), DAY-3-LOOKS (Codex Astra, with the decision that the ships
are drawn whenever `story-day-3` is on), DAY-3-PACE (Claude, design).

### Verdict

Day 3 plays from start to end on every way, but it is not ready for Kyle and Gratian until DAY-3-BRIDGE-FIGHT is
done: a refused toll can end with the car boxed in and the day lost through no choice of the player's.

### Checks

Run once on the branch with `integration/wasteland` merged in (8 December, 19:57 to 20:11), output kept in the lane's
ignored `.evidence`:

- 35 suites in one run: the four guards (`src/test.js` 804 passed, `test-replays`, `test-combat-replays`,
  `test-world-composition`), `test-day-3`, `test-day-3-mesa`, `test-day-4`, `test-barricades-walking`, the 22 suites
  that name `src/render3d.js`, `test-board`, `test-repo-hygiene` and `test-review-evidence`. 34 passed. The hygiene
  suite failed on the sheet's name, `day-3.jpg`, which the placement rule reads as a raw capture; the sheet was renamed
  `round-1.jpg` and the suite passed on its rerun.
- Browser scenarios `story-day-3` and `story-day-4` passed. `story-day-3-mesa` failed: the mesa way's dusk talk threw
  "hearth is not defined", because this round's kiln change had removed the hearth helper that the talk still uses. No
  node suite reaches that step change. The helper was put back, and `story-day-3-mesa` passed on its rerun (21:22).
- `npm run build` passed.

## Round 2: Day 4

### How it was played

`tools/hand-drive.mjs` in a visible Chrome on a private port, sound on, memory-only saves, with only Day 4's switches on
(`hidden-road`, `story-choices`, `story-day-3`, `story-day-4`, `crew-gear`, `warlord-cards`). Two plays on Easy: the tower
outing from the gate through Dot, Odessa, the woodpile, the girder haul, the crane, the kiln and the hearth rule to the
raid and its results; and the ships outing (Imre's promise on, no toll paid) over the whole 7.2 km road to the ships,
then the kiln, the rule and a raid fought by a script that closes in and burns. Medium was played in the raid through its
trial (`node tools/hand-drive.mjs raid dark`), three times. Not played: the gas outing, the boxed-in branch of the ships
road, and a whole Day 4 on Medium. The cars and the people were driven and walked with real key presses; a walking
route finder over the town's solid boxes was written to reach the lamps.

The pictures are on one sheet, `docs/board/looks/first-cut-play/round-2.jpg`, with its note beside it.

### What a player meets

- **Fun:** the queue at the gate and Dot's priced answers, the radio call from Imre that sets the ships outing up, the
  girder haul's leading marker (it stays 55 to 155 m ahead and is right as designed), the crane lift and its cue, and
  the clear "Down. Returning to the hearth." with the brand's relight.
- **Bored:** nothing long. The ships road is about five minutes of driving with the fire running down, which keeps the
  driver busy.
- **Stuck:** nothing a player met. The walker stalled on the town's solids; that was the walking script's fault, not the
  game's.
- **Unclear on screen:** the pot's fire runs down and no line says so; the rule's choices cover the people at the hearth;
  the crane line names no key; a pill points at a car 7,426 m away (DAY-4-SHIPS, DAY-4-SCREENS).
- **Unfair:** nothing found. A lost raid costs the store's embers and is plain about it.
- **Faults seen:** the arrival at the ships is no moment, and the town raid stands still for seconds when a raider
  arrives and when it ends; once the page stopped answering after a knock-down (DAY-4-SHIPS, DAY-4-RAID-STALLS).

### Mended

Nothing in `src`. Each fault found needs a design or a look, or a measured fix, and went to a card.

### What went to cards

| Card | What |
| --- | --- |
| DAY-4-RAID-STALLS | Gaps of 0.5 to 4.5 s, one of 17.9 s, at each raider and at the end; the knock-down hang |
| DAY-4-SHIPS | The pot's fire unexplained, no arrival, the car pill at 7 km |
| DAY-4-SCREENS | The rule's choices over the speakers, the crane's keys, the tower beside its crane |

### Verdict

Day 4 plays from the gate to the raid and its end on the tower and ships outings. It is not ready for Kyle and Gratian
until DAY-4-RAID-STALLS is understood: a game that stands still for seconds inside a fight is not one to hand over.

### Checks

No file under `src` or `tools` changed in this round, so no suite was run for it. The round merges
`integration/wasteland` (158 commits) without a conflict. The merge's own checks are the integration session's.

## Round 3: Night 5

### How it was played

`tools/hand-drive.mjs` in a visible Chrome on a private port, sound on, memory-only saves, with only Night 5's switches on
(`hidden-road`, `story-choices`, `story-night-5`, `crew-gear`, `warlord-cards`; `ash-vehicles` added for the buggy look).
Two plays on Easy. The peace branch ran from the hearth, the gate and Clinker's boy, the bridge road, Clinker's pot, the
parley, the tower and the midnight talk to the shared-fire ending and the yard after it. The fight branch ran from the last
stand talk through the East Road (Big Bess, the furnace and the ambush riders), the town raid, the "his fire" choice
(bank it) and the cold road to the cold-town ending. A third short run with `ash-vehicles` on took pictures of the raider
buggies. Not played: the friends and alone endings, refusing the parley, paying for peace, and a whole Night 5 on Medium.
The cold road's 74 checkpoints were reached by placing the car at each, not by driving the 5.9 km, so its look at speed
was seen only in its first kilometre. The fight on the road was won by ramming the glowing door; a mouse-held fixed aim
scored no hit, which proves nothing about the guns.

The pictures are on one sheet, `docs/board/looks/first-cut-play/round-3.jpg`, with its note beside it.

### What a player meets

- **Fun:** Clinker's boy at the gate (his questions cost nothing), Clinker beside the pot on the girder bridge, the parley
  on the bridge and the tower's "They're all still lit." with the lamps on the horizon, the furnace glowing door by door,
  the open furnace with Old Smoke on its steps, and the peace ending's end card with everyone on it.
- **Bored:** the bridge road, about 170 s with nothing on it (NIGHT-5-ROADS); the cold road, 5.9 km with the riders
  trailing.
- **Stuck:** a driver who goes ahead of Big Bess leaves the fight 950 m behind in 80 s, and no line says to go back
  (NIGHT-5-ROADS).
- **Unclear on screen:** the EMBERS tile sits on the logo at the gate; the top caption reaches the mirror; "YOUR CAR 2,776 m"
  on foot; the ending names lie over the picture (NIGHT-5-SCREENS); the road caption does not say how to break a door.
- **Unfair:** nothing found. The third ambush group took 48 of the car's 121 armor in about 10 s on Easy, with no call-out.
- **Faults seen:** after banking the furnace's fire the cold-town ending shows 30 embers beside a bonfire under "The cold
  town" (NIGHT-5-COLD-ENDING); the raider buggies have no driver in the seat and the wheels on one side hang in the air
  (NIGHT-5-BUGGY-LOOK); the game clock stood still for about 100 s after a knock-down in the town raid, as on Day 4
  (second sighting, added to DAY-4-RAID-STALLS).

### Mended

Nothing in `src`. Each fault found needs a decision or a measured fix, and went to a card.

### What went to cards

| Card | What |
| --- | --- |
| NIGHT-5-ROADS | The empty bridge road, the driver who outruns Big Bess and is told nothing, the door caption, the ambush riders |
| NIGHT-5-COLD-ENDING | 30 embers and a bonfire under "The cold town" |
| NIGHT-5-SCREENS | The EMBERS tile, the caption over the mirror, the car pill at 2.7 km, the ending names |
| NIGHT-5-BUGGY-LOOK | A driver in the buggy's seat, wheels that follow the ground |
| DAY-4-RAID-STALLS | The clock freeze after a knock-down, second sighting |

### CLAUDE-HAND-DRIVES items taken

- **ASH-VEHICLES, Night 5's buggies:** with `ash-vehicles` on, two buggies wait by the East Road 560 m from its start, one on
  each side, and their firepots show them from about 35 m in the dark (sheet tile 12). Up close there is no driver and the
  wheels on one side hang in the air (tile 13). Only two buggies were in view, so the frame rate with four in view was not
  measured. The scout bike and the Everburn chase were not part of this round. The switch should stay off until
  NIGHT-5-BUGGY-LOOK is done.
- **DAY-4-HAUL-MARKER:** seen in round 2 (the marker stays 55 to 155 m ahead and reads right). **DAY-4-CRANE-AND-KILN:** seen
  in round 2 (the crane line names no key, the tower stands beside its crane; both on DAY-4-SCREENS).

### Verdict

Night 5 plays from the hearth to an ending on both branches, and its best moments are among the best in the game. It is not
ready for Kyle and Gratian until NIGHT-5-ROADS and NIGHT-5-COLD-ENDING are done: a driver can lose the whole fight without
being told, and the cold-town ending contradicts itself on screen.

### Checks

No file under `src` or `tools` changed in this round, so no suite was run for it beyond the board and hygiene suites that
read the new cards and the sheet (see the run log line for their result). The round merges `integration/wasteland` with one
conflict in the run log, mended by keeping both lines.

## Round 4: the Day 4 raid drive after DAY-4-RAID-STALLS, and a partial Night 5 look (9 December 2026)

### How it was played

On `origin/integration/wasteland` with batch 15 in. `tools/hand-drive.mjs` in a visible Chrome, the hunting raid (eight arrivals)
twice and once more with a frame recorder, to the dawn result and 24 s after. Other sessions' tests and browser scenarios were
running on the laptop. `hand-drive.mjs raid` no longer started the raid: the job now needs the `scablands-runs` switch since
`story-everburn` was retired (mended in the tool's usage lines).

### What the raid shows now

- **Gone:** no shader build and no change in the number of lights from the first raider to the results; the lights swap at the
  end without a link; nothing the game computes took more than 50 ms in the step; no error in the page; each arrival, lamp,
  ember and the results is clean of the old 0.5 to 18 s stalls.
- **Still there, known:** the job's start (a gap of 0.9 to 1.4 s at 5 to 7 s) and Rook's first sight (a 500 to 560 ms gap at about
  160 s). Both are DAY-4-JOB-START-STALL.
- **New, not cured:** bursts of 100 to 290 ms between frames at the same moments in every drive (about 49 s, 73 to 87 s,
  145 to 153 s after the start, with a handful of 70 to 125 ms frames through the raid). Timing the render call showed
  `renderer.render` itself taking 125 to 290 ms at 79 to 87 s and 145 to 153 s; at 49 s and 73 s nothing in the game or the
  render call was over 40 ms. The same times came up with the town switch off, so it is not that. Not measured on a quiet laptop.

### Night 5 (played the same day, once a way was found to move talks on)

**How.** `hand-drive.mjs` with `hidden-road`, `story-choices`, `story-night-5`, `story-day-4`, `crew-gear`, `ash-vehicles`. The tool
could not move a talk on (an Enter through it landed on the pause screen and once restarted the job), so a talk was moved on by an
Enter key event sent to the page, and a choice by clicking its button, in an eval that lets the game run. On-foot "reach" steps were
done by placing the fighter on the marker. The bridge road was driven (a steering loop reading the route's points), after a first
pass that missed one point; the East Road was driven only as far as the falling-behind test; the cold road's last markers were
driven. The branch: the peace talks to the parley, "Get off my road", "Stand on the East Road", the last night's town raid, the
cold road, the cold-town ending.

**Seen and good**
- The EMBERS tile clears the logo and shrinks to "EMBERS 2" in a talk; at the ending it is gone and nothing covers the page.
- The bridge road is about 1.4 km, 35 s at speed. Clinker's pot-light shows as a warm point on the horizon from far off, so the
  road has a goal. Clinker's scene on the bridge, lit by the pot, is among the best in the game.
- East Road: the caption says "Follow Big Bess. Ram the glowing door, or shoot it while it glows." Driving 330 m ahead of her, the
  subtitle "Moss: Bess is falling behind, so get back to her before the furnace finds her." comes up and the marker moves to her.
- The cold-town ending reads "What people remember: You have 1 ember and 0 gas in store. That is enough for 1 night." under "The
  cold town", with a low fire in the hearth and the town standing round it. The 30 embers beside a bonfire are gone.

**Not played:** the ambush riders and the riders-on-Bess lines, breaking the furnace door, the "his fire" choice, the whole cold
road at speed, the buggies (none met), the other endings, the ending pages' names, and Medium. The last night's town raid was left
to run to dawn without a hand on it.

### Faults for cards

| Card | What |
| --- | --- |
| DAY-4-RAID-RENDER-BURSTS | The 100 to 290 ms frames inside the raid, with `renderer.render` the slow call; measure on a quiet laptop with a GPU profile and find what is drawn at those moments |
| HAND-DRIVE-TALKS | A way to move a story talk on and to answer its choices from the tool, so a chapter can be played past its talks; Enter on the pause screen can start the job again |
| NIGHT-5-SCREENS (small) | On foot and in the car the EMBERS tile covers the line "THE LONG COLD, STEP n" above "THE SCABLANDS" (seen at steps 3, 7 and 25); the step number is the job's internal count and means nothing to a player |
| NIGHT-5-BRIDGE-WEDGE | A car that misses one bridge-road marker gets no cue, can overshoot the end at 190 km/h and wedge in the girder trusses (0 to 4 km/h); reverse, boost and R did not free it, and the step cannot finish until the missed marker is driven back to |


## Round 5: Day 4 played again on integration 6f6d4e493 (9 December 2026)

### How it was played

`hand-drive.mjs` with the new `see`, `talk:next` and `talk:pick:N` steps (lane/HAND-DRIVE-TALKS), flags `hidden-road`,
`story-choices`, `story-day-3`, `story-day-4`, `crew-gear`, `scablands-runs`, on batch 18 (Day 4's ships and screens in). Six
sittings of the day, each from the gate: the ships outing (twice driven the whole road, three times placed near the end),
the girders outing (the whole road out and back, then the crane), and the rule, the raid and the pie to the result page.
Every talk was moved on and every choice answered with the game's own keys; the one thing done by state was placing a
vehicle (the flatbed at the forge ring, and the car near the ships, which tests nothing: see below).

### Seen and good

- The gate, Dot, the school (both answers), Odessa, the wood pile, the outing choice, the tower site and the keeper read
  well; the choices never cover the speakers at the hearth rule (Auntie Solder sitting at about 28 percent across and Cinder at
  about 15, both whole), which is what DAY-4-SCREENS set out to mend.
- The crane's lines name the keys ("Press F to hook the tower frame.", "Hold → to swing ...", "Hold ↑ / W to raise ...") and the
  tower stands under its hook in the middle of the picture with the three watchers apart. With real keys the frame hooked,
  swung, rose and stood, and the day moved on to the kiln.
- The girders outing: the flatbed shows its load ("360 kg on the bed"), the girders lie on the bed, and "Hold still while the
  four girders are loaded" then "Take all four girders to the forge. Drive slowly over rough ground." read clearly.
- The result page for the ships route reads "The pot did not reach the ships." among six plain lines.

### Faults for cards

| Card | What the player meets |
|---|---|
| DAY-4-SHIPS-POT-TIGHT | The ships outing is hardly deliverable on Medium. The pot has two lumps and the outing is kept only if both are alight at the ships. The road is 7.2 km; at the car's natural 170 to 230 km/h it takes about 3.5 minutes, and a lump gives 100 heat at 0.33 a second, so about 70 is left at arrival, but one bump costs 24 (seen at 146 km/h at x 5283, z -1478) and driving off the road costs more; in the drive that kept to the road the first lump was out about 85 percent of the way and the outing was lost. Driving at the pot's own 65 km/h takes 6.6 minutes, longer than a lump lasts, so the caption's "about five minutes" invites the slow way and the slow way cannot win. The player is not told which speed to hold, or that one bump matters. Not seen because of this: the ships talk (ships-thanks), the surround and the breakout. |
| DAY-4-ROAD-BEND | The ships road turns about 90 degrees near x 1250, z -2050 with no sign before it; at 190 km/h the car runs wide into rough ground (heat goes at once). A player cannot know the bend is there. |
| DAY-4-FORGE-APPROACH | The flatbed coming in from the Boneyard road through the gate wedges against the shacks about 36 m short of the forge ring: the straight way is closed by stilt houses and the open way round is not signed. About 15 minutes of driving by hand did not reach the ring (south side, north side and reversing out each ended against a shack or the hearth buildings). Placing the truck on the ring let the crane step go on. Not proven unreachable. |
| DAY-4-LOADING-FACES-WRECK | The Boneyard loading ring puts the truck nose to a wrecked plane's body, so the loaded truck starts out pinned (1 km/h) with the exit behind it; the player has to find reverse. A line or a turned ring would do. |
| HAND-DRIVE-PLACEMENT | Placing the car by state registers as a hit: the pot lost a lump at once (joltCount 1) after each placement near the ships, so a placed arrival tests nothing. A note for any hand drive. |
| DAY-4-RULE-LIGHT | The hearth rule's scene is lit as full day (pale sky, no dusk colour) though the stage says dusk, and the raid's first picture a moment later is sunset: the two do not match. |
| DAY-4-STEP-NUMBER | The kicker "WORD GETS ROUND · STEP 36" is the job's internal count and shows on the result page, as "THE LONG COLD · STEP n" did on Night 5. Part of NIGHT-5-EMBERS-ON-FOOT's fix should cover the shared line. |

### Not played

The ships talk, surround and breakout (see the first fault), the gas runs, the mesa, the friend, the other tower sites and
keepers, and both Easy and Hard.

### Verdict

The talks, choices, crane and results are in good order. The outings are not: the ships outing cannot be delivered by the
natural way of driving and the girders outing wedges short of its end, so a player is likely to lose both, and neither shows
why.


## Round 6: Night 5's last night, the East Road to the endings (10 December 2026)

### How it was played

On the QA page's default difficulty, which is Easy (`DEFAULT_CPU_DIFFICULTY` in `src/config.js`; only the named-raid start in the tool sets Medium), in the hand-drive tool's visible Chrome on a private port, with the walk and talk steps from HAND-DRIVE-WALK-ROUTE
and real key presses for the car and the fighter. The bridge road was driven under 120 km/h. Night 5 was played from the hearth
once; the later runs jumped to the last night by calling `enterLastNight(night5Midnight(chapter), job)` from the page (the
hearth set to two burned, the pot delivered), which put the chapter at "last-stand" with the same lines and choices.

### Seen and good

- The three ambush groups on the East Road came out one after another (`night-5-road-riders-0`, `-1`, `-2`) and each was run
  down by driving at it. The riders-on-Bess lines were said (the step's `ridersSaid` held all three groups), but the caption
  shows for 2.2 s and was not caught on screen, so its wording was not read.
- The furnace's door cue shows in the middle of the picture ("<< LEFT DOOR OPENING"). With the car taken to the glowing door's
  spot at about 80 km/h the door broke and the furnace stopped (see the fault below about how many doors that took).
- With the furnace stopped, the "his fire" talk came after the town fight: Old Smoke's "Well, it's all yours now, everything I
  kept." with three choices (bank it into the kiln, leave it lit and leave it his, put it out). Banking it gave the ending card
  "A cold night" (30 embers in store) after Auntie Solder's and Cinder's lines.
- With Old Smoke let in (set on the chapter before the jump, not played through the tower), the last night went straight to "Shared fire": Old Smoke asleep on Auntie Solder's stool, the hearth lit, the card
  reading "2 embers and 0 gas in store".
- The Tin Town raid lost with the furnace still rolling went straight to the cold road ("Take the last ember to the Walkers'
  camp.") with the ember in the pot, and no "his fire" talk, as the rules say.

### Faults for cards

| Card | What the player meets |
|---|---|
| NIGHT-5-FURNACE-ONE-DOOR | Withdrawn. The furnace stopped after one door because the drive ran on Easy, whose battle needs one door (`doorsToStop` easy 1, medium 3, hard 3). Not a fault. The Night 5 drives of this round were Easy, not Medium, and need playing again on Medium. |
| NIGHT-5-RAID-STANDERS | In the Tin Town raid on Medium (on Easy) the lamps went from three lit to one in about 15 seconds, and Ash Men that stopped 35 to 60 m out (one stood at 5985.5, -37.0 for the rest of the fight) neither came in nor left, so the fight ran to its 300 second dawn timer with six of them alive. The player cannot finish the raid by driving them off, and cannot tell why it is going on. |
| NIGHT-5-POCKET | A fighter chasing an Ash Man ended in a dead-end between buildings at about 6002.6, -6.4: the way out is east only, and the walk step reported "every way is closed by a drawn shape" to places west and north of it. Worth a look at the stilt houses and fence there for a gap the outlines close by mistake. |
| NIGHT-5-OVERRUN-WALL | A car driven well ahead of Big Bess to the end of the road meets Tin Town's east wall at the road's end and cannot be turned round without a long three-point turn: the wall runs along the road and there is no room to turn. Bess then rests and restarts at the far end of the road, so the player drives back about 1.5 km. A turning place at the road's end, or the "get back to her" line sooner, would help. |
| NIGHT-5-COLD-NIGHT-PICTURE | The first picture of the "cold night" ending has the hearth burning brightly behind Auntie Solder while she says "with the hearth out and all of us wrapped in blankets"; Cinder's next line says the fire was carried over from the kiln. The picture is a line ahead of the words. |

### Not played

The friends and alone endings (both need the Tin Town raid won, which was not managed), "leave his fire" and "put it out",
the cold town ending with the toll paid twice, the cold road to its end, the tunnel and favour variants, Easy and Hard. The
riders-on-Bess caption was not read on screen.

### Tools

- `tools/hand-drive-talk.mjs`: a speech box that is not drawn is no longer read (at "his fire" the hidden box kept the last
  line while the choices were up). Test added in `tools/test-hand-drive.mjs`.
- `tools/hand-drive-walk.mjs`: `walk:marker` uses the step's own place when the marker is not drawn yet (the first moments of a
  step). Test added in `tools/test-hand-drive-walk.mjs`.

## Round 7: Day 4's ships and girders outings and Night 5's East Road, all on Medium (10 December 2026)

### How it was played

`hand-drive.mjs` on a clean merge of integration batches 24 and 25, flags `hidden-road`, `story-choices`, `story-day-4` or
`story-night-5`, `crew-gear`. Every drive began from the chapter's own start on Medium, with `cpuDifficulty` set to medium
before the chapter started and read back from the game (`medium medium`) each time, because the QA page's default is Easy.
The roads were driven by a script that steers at the step's path points and presses the real arrow keys; a per-frame logger
recorded every frame where speed fell by more than 8 km/h.

### Ember left at the ships (Day 4, 9.27 km road)

| Cap | Result |
|---|---|
| 100 km/h | Arrived with both lumps and 9.3 ember (one hit of 27 heat on the way). The car then ran on past the ring and was stopped by a drop from 56 to 6 km/h in one 38 ms frame, which cost the second lump: "The pot did not reach the ships." |
| 120 km/h | Two runs. One lost a lump at the ridge top (two hits of 27 heat, ember 78 to 18) and reached the ships with one lump and 41 ember: lost. The other had both lumps and 16.7 ember 266 m from the end and was lost the same way as the 100 run. |
| 110 km/h | Both lumps, no hits, delivered (ember 44 at 1.5 km out, falling about 1.5 a second while the car ran over 88 km/h; the arrival reading was not taken). |
| 140 km/h (drove 100 to 170, no hard braking, rolled to a stop inside the ring) | Both lumps, 23 ember, no hits at all: delivered, and the ships talk read "two embers have come ashore at last". |

No careful drive arrived with a lump and more than half its ember spare (the cleanest arrivals were 23 at 140 km/h and about
36 at 100 km/h once its one hit is taken out), so the pot does not look too loose. Over about 88 km/h the pot loses heat
quickly ("Slow down. The pot is losing heat at this speed."). Delivery needs both lumps alight when the car stops inside the
ring (speed under 1 km/h), and a stop that sheds more than 8 km/h in a frame counts as a hit.

### Seen and good

- The Day 4 heading reads "WORD GETS ROUND" in the drive, the kiln talk, the rule talk and the raid, with no "STEP n".
- The sharp-bend word came on the radio 420 to 450 m before the bend at 100 to 128 km/h: "Imre on the radio: There is a
  sharp bend ahead. Slow down before you take it." At 150 km/h the first sighting was about 280 m out.
- The light stayed at dusk from the kiln talk through the rule talk, its reply and the raid (sunset sky, fire in the yard);
  it did not return to day. The light over the kiln count and the ships talk was not photographed.
- The Boneyard loading ring is clear: the nearest wreck box edge is about 37 m from the pile (ring radius 12), the loaded
  flatbed faces open ground, "360 kg on the bed" shows and the truck was never pinned there.
- A loaded flatbed drove from the Boneyard to the forge ring: a girder fell off about 1.1 km short at x 5487, z 1015 at 38 to
  55 km/h ("A girder fell off. Go back and stop beside it to load it again.", "270 kg on the bed. 90 kg lost.", a
  DROPPED GIRDER marker), and the truck reached the forge ring (3 m from its middle at 6020, 16) by a straight line from the gate.
- The Night 5 heading reads "THE LONG COLD" with the EMBERS plate under the SCABLANDS title.
- Night 5 from the hearth, on Medium: the last night's furnace needs 3 doors (read from the furnace's battle, `doorsToStop`
  3), as the Medium rule says. The ships talk for a delivered outing runs straight into the day's kiln talk.
- The riders-on-Bess line was read on screen from the HUD while driving at 78 km/h: "Moss: There are riders on Bess, so drive
  at them before they burn her down." A later line read "Moss: More riders are on Bess, so drive at them." and another
  "Moss: Bess is falling behind, so get back to her before the furnace finds her." No still was taken.

### Faults and open questions for cards

| Card | What the player meets |
|---|---|
| DAY-4-SHIPS-RING-STOP (to judge) | The ships step ends only when the car stops inside the ring, and a drop of 50 km/h in one frame (56 to 6 km/h at about x -75, z -4260, 38 ms) took 27 heat and the second lump, so a car that arrived with both lumps was lost at the ring. Nothing was found there to cause it (no solid within 60 m, ground gradient 0.16 against a limit of 0.3). It may be the brake alone; a gentle stop (the 140 km/h run) delivered. Worth deciding whether the arrival stop should count as a hit. |
| DAY-4-RIDGE-JOLT (corrected in round 8) | The hits at the ridge top (path points 28 to 34) were the ambush riders, not the road or my steering: see round 8. The line saying the car had left the road was a guess, and it was wrong. |
| DAY-4-GATE-CORNER-PIN | The loaded flatbed coming in from the Boneyard was pinned for about 40 s against the fence at the gate's corner at x 5986, z 71 (61 m from the forge ring) until backed out; from x 5985, z 87 a straight line reached the ring, with one 4 s pin at x 5995, z 71. |
| DAY-4-GIRDER-SHED | A girder fell off at 38 to 55 km/h on the way back (x 5487, z 1015), a pace the caption's "drive slowly" would call slow. The loss itself is by design; whether 38 km/h is too fast, or the script's steering caused it, was not settled. |
| NIGHT-5-KICKER-DOT | The heading reads "THE LONG COLD ·" with a lone dot after it, where "· STEP n" used to be. |
| NIGHT-5-BRIDGE-END-AT-SPEED | The bridge road's last marker lies 56 m into the 176 m deck and its radius (12 m) covers the whole deck width, so a car at 190 km/h crosses it before it can reach a truss, and the step ends while the car is still doing 189 km/h; the "bridge talk" came up with the car still at that speed. The trusses are met only in the first 44 m of the deck. |

### Not played

The trusses at 190 km/h (shallow and steep entries), the missed marker, R from a stuck car (the bridge road gives no chance:
see above; the R line needs six seconds of accelerator at under 8 km/h on a Night 5 road step), the furnace fight (the car
followed Bess and the furnace but did not time the door: `fights.road.stopped` stayed false and the night went to the Tin Town
raid), the endings, the ships surround and breakout (they come only when two riders box a stopped car near the ships), the
gas runs, Easy and Hard.

### Tools

None changed. Scratch scripts, pictures and the log files were removed.

## Round 8: Day 4's ships ambush, surround and breakout on Medium (10 December 2026)

### How it was played

The same set-up as round 7 on a lane merged with integration at 728c17499 (the Night 5 mends are not on integration yet:
`NIGHT-5-LAST-NIGHT-MENDS` is still building on its cloud branch, so Night 5 was not played this round). Medium, read back
as `medium medium` before each start. Three drives of the Day 4 ships road to the ridge top, at about 110 km/h to path point 27
and then at 35 to 60 km/h, with a per-frame log of both ambush riders' distance and the pot's lumps, ember and hit count.

### What the ridge top is

Two Ash riders wait for the ships drive at x 4133, z -2991 and x 4185, z -2873, 129 m apart and either side of path points 29 to
32. A rider starts to charge only when the car is within 120 m of it, at 18 m/s (65 km/h). That explains round 7's hits:
a car that passes at about 60 to 120 km/h is caught by a rider closing from the side (one 24 to 27 heat hit at 60 km/h this
round, none at 110 and 140 km/h when the riders were left behind). So the ridge-top hits were the riders, as the
ambush is meant to be, and the corrected card row above stands.

### The surround was not reachable

Aim: stop with both riders close and be boxed in (the rule needs two riders within 22 m of a car under 8 km/h for 3.5 seconds in
a row), then play "ships-surround" and the breakout.

| Try | What happened |
|---|---|
| Stopped short of the ridge | One rider charged and rammed the car three times in about 25 seconds (each ram 27 heat, about a quarter of the ember in a lump); the second rider never came, because it was 229 m away, outside its 120 m wake-up. |
| Crept on until both rode in | Both were charging, but the pot died (lump lost, then the last lump) inside a further 10 seconds, before the outing could be boxed: the game went to the kiln count with the mark `day-4/ships-pot-lost`. |
| Stopped midway between the riders from a fresh start | Both charged, but they took turns: while one rammed and pulled back to about 36 to 40 m, the other waited at that distance and came in only after the first had left. Over about 28 seconds of game time (five rams after the first hit, one lump lost, 12.9 ember left on the last lump) the two were never inside 22 m together, so `boxed` stayed at 0 and the surround never began. |

So with riders that ram and pull back in turn, the surround as written does not seem reachable on Medium, and the pot is
gone in about 25 seconds of standing still. The surround and the breakout were not played: their talks and scenes were not seen.

### What was seen on the screen

The HUD line stayed "Take the pot to the ships. Its fire lasts about thirteen minutes." through every ram. No other line was
caught in the HUD while the riders charged; the radio and the sound were not checked. A ram that costs a lump gave no extra
words that I read.

### Faults and cards

| Card | What the player meets |
|---|---|
| DAY-4-SHIPS-SURROUND-UNREACHABLE | Two Ash riders ram a stopped car in turn, so they are never both inside 22 m for 3.5 s; the pot dies first. Either the rule (`stepDay4ShipsRule`, 22 m and 3.5 s) or the riders' turn-taking needs to change, or the surround is dead code on Medium. Judge before adding a test that only fakes both riders near. |
| DAY-4-SHIPS-RIDERS-SILENT (to judge) | While the riders charge and ram nothing on the HUD says who or why; the line stays the pot's. Whether a word on the radio is wanted is a design question, not a fault. |

### Not played

Night 5's furnace fight, the raid after it and the endings (the mends are not merged), the ships surround and breakout, the
190 km/h trusses, the missed marker and R (waiting on NIGHT-5-DOT-AND-BRIDGE-END), Easy and Hard.

### Tools

None changed.

## Round 9: Night 5's last night on Medium after the mends (10 December 2026)

### How it was played

On a lane merged with Tamsin's `integration-agent` at 68825f015 (batch 29: NIGHT-5-LAST-NIGHT-MENDS and its look sheet; that
merge was not yet on `origin/integration/wasteland`). Medium, read back as `medium medium` before the start. The last night was
entered by calling `enterLastNight(night5Midnight(chapter), job)` from the page with the hearth at two burned and the pot
delivered (as in round 6), then "Stand on the East Road". The road was driven by a script that reads the car's real pose and
the furnace's position every 300 ms and presses the arrow keys. The raid was entered by switching the chapter's step to
`last-town` (the tool's own look-step trick); the fighter stood still for it.

### Check results

| Check | Result |
|---|---|
| (3) Moss repeats "go back to her" every 20 s | **Passed.** With the car standing 1,020 m ahead of Bess the HUD showed "Moss: You are a long way ahead of Bess, so turn round and go back to her." at 3, 46, 65 and 85 seconds (about 19 to 20 s apart, each lasting one to three seconds), the gap closing from 1,020 m to 587 m. Bess's burning and a restart of the step came between 3 s and 26 s, which is why the call at 26 s was a new one. The first call's distance (300 m) was not tried; the gap was always over 580 m. |
| (2) The Tin Town raid ends, "N Ash Men left" | **Passed, with the fighter standing still.** The card read "9 embers in the store · 0 of 5 lamps lit · 8 Ash Men left", the count fell 8, 7, 6, 5, 4, 3, 2, 1 and "0 Ash Men left · Dawn is close." after 155 seconds, with the store down to 1 ember and no lamp lit (none was lit by me). Ash Men did not stand off for ever. Auntie Solder "banks the hearth", said "Two families walked out at dawn. They took the East Road.", and the game went on to the road. What the men did (charged or left) was not watched, only the count, and 2 to 4 actors stayed in play throughout. |
| (1) The furnace fight, three doors rammed | **Not done.** See below. |
| (4) Endings, cold-night hearth | **Not reached**, because the furnace was not stopped and the cold road was not driven. |

### The furnace fight: what the three tries showed

The furnace appeared about 40 m behind a car that was following Bess, in its "stoke" phase (door left). Door cycle read from
the furnace: stoke 4 s, glow 4.5 s, shut 3 s, the left door first. It moved at about 20 to 25 m/s (about 72 to 90 km/h, measured
from its position between bursts) and Bess at about 16 to 20 m/s when it was behind her. With the furnace on her, Bess went from
100 to 0 in about 20 to 45 seconds, and a lost Bess restarted the step with Bess and the furnace put back along the road and the
car left where it stood.

1. I raced ahead and was 245 m in front of the furnace by the time it ran: Bess burned out.
2. I tried to let it come past and sat in front of it at its own speed, so it never caught me: Bess burned out and the step restarted.
3. From a fresh start I stood 1,000 m ahead and let it come: the furnace and Bess ran toward me, Bess burned out again, and the step restarted.

My driving script never got the car alongside the glowing door, so no ram was tried. The failure is the script's and mine, not
yet the game's. The question to settle by a better hand drive is whether the first door can be rammed in the first glow
while Bess is still alive on Medium. After the first door the furnace bolts away from her, so that is the only moment
that counts. This was not established.

### Faults and cards

None new. The raid and Moss checks passed. Ash Men standing off was not tested with a fighter that moves, so the card
NIGHT-5-RAID-STANDERS stays for someone who plays the raid on foot.

### Not played

The furnace door fight, the endings and the cold-night hearth, the cold road, the raid with a moving fighter and the lamps, the
trusses, the missed marker and R (waiting on NIGHT-5-DOT-AND-BRIDGE-END), Easy and Hard.

### Tools

None changed.

## Round 10: Night 5's furnace fight, the cold ending and the bridge, on Medium after NIGHT-5-DOT-AND-BRIDGE-END (10 December 2026)

### How it was played

On a lane merged with integration at cd9ed22a2 (NIGHT-5-DOT-AND-BRIDGE-END, the last night's mends, the furnace sim driver).
Medium, read back as `medium medium`. The last night was entered as in round 9 ("Stand on the East Road"). The furnace was driven
by a page script that follows the method of `tools/night-5-furnace-driver.mjs` (follow Bess at her pace; when the furnace is out,
match its pace and hold 4.2 m off the next door's side a metre behind its front while it stokes; ram as it glows; break off to
drive at a rider near Bess), steering the real car with the arrow keys in bursts of 140 to 240 ms. A person has continuous
control, so this is a slower and clumsier driver than a hand on a keyboard; the sim's own driver runs 60 times a second.

### The furnace fight

| What | Seen |
|---|---|
| Doors | Two of the three doors were rammed (the left, then the right). The rear door was never reached. |
| Bess | She burned out three times (rests 3), and the step was put back along the road after each. The furnace's third rest made it `spent` (state `spent: true`): no door stokes again, and with two doors broken it stayed in "shut" for good, so the fight could not be won from there. |
| Riders | The script drove at riders near Bess when no door was about to glow. A first version circled a rider at 80 km/h and never hit it; slowing for a big turn fixed that. |
| What the screen said | Moss's lines ("Bess is falling behind, so get back to her before the furnace finds her.", "There are riders on Bess, so drive at them before they burn her down."). No line on screen said the furnace had burnt out its coal. I found `spent` by reading the furnace's state. |
| After the third rest | The car was moved from the road's east end (5933, 569) to (542, 193), far to the west, and the game went on to the Tin Town raid. I do not know whether that move is meant. |

Whether it felt fair: the first door is the hard one. Bess lost 100 health in about 20 to 25 seconds once the furnace was on her, and the
first door only glows 4 seconds out of each 11.5. My script got there with Bess at 7 health on the first try, then needed two
more rests for the second door. A person should do better than this script, and the card's sim result says Medium can be won, but
I cannot say from this drive that it felt fair. Two things I would tell a player: that a third burn-out ends the fight, and that
the furnace is then spent.

### The raid and the cold ending

- The Tin Town raid ran as in round 9: "Ash Men left" counted 8, 7, 6 ... 0 over about 160 seconds with the fighter standing
  still, ended with "Dawn is close" and "Auntie Solder banks the hearth", then a picture, then "The Long Cold. Take the last ember
  to the Scrapdome yard." (the cold road, 5.9 km, 74 path points).
- I drove the cold road (about 150 km/h on the long runs) and reached the yard. The ending card read "The cold town ·
  WHAT PEOPLE REMEMBER · You have 1 ember and 0 gas in store. That is enough for 1 night." The picture behind it showed Auntie
  Solder standing at the hearth with the hearth cold (smoke rising, no flame) and the pot glowing red at her feet.
  Auntie Solder's spoken line was not read, only the card.
- The heading read "THE LONG COLD" with no dot in the HUD or on the ending picture, on every screen I looked at.

### The bridge

- The bridge road, driven at 185 to 192 km/h for about 1,000 m, reached the deck at 54 to 104 km/h: my path script slowed for
  the last turn and lost the road there. No truss was hit at 190 km/h, shallow or steep.
- With the car at 1 to 4 km/h at (3233, 299) on the bridge road and the accelerator held for 7.5 seconds, no "Press R" line
  was seen in the HUD text, but the game was paused between bursts and I could not read the screen then. That is not a
  result either way.
- The missed marker was not tried.

### Faults and cards

| Card | What the player meets |
|---|---|
| NIGHT-5-FURNACE-SPENT-NO-WORD (to judge) | After Bess's third burn-out the furnace is spent and the fight is lost, but no line on screen says so. Worth a short word from Moss or Cinder. |
| NIGHT-5-CAR-MOVED-AFTER-REST (to judge) | The car was moved about 5 km west after the third rest, with no word on screen. |

### Not played

The trusses at 190 km/h (shallow and steep), the missed marker, R, the rear door and a won furnace fight (so "his fire" and the
other endings), Auntie Solder's cold-night line, Easy and Hard.

### Tools

None changed.

## Round 11: Day 4's surround and breakout, and Night 5's trusses, markers and R, on Medium after DAY-4-ARRIVAL-AND-GATE (10 December 2026)

### How it was played

On a lane merged with integration at 70e75e4f0 (batch 35). Medium, read back as `medium medium` each time. The cars were driven with the arrow keys in
bursts of 150 to 450 ms by a page script that reads the car and steers it, so a person's hands are steadier and slower than the script's. The game is
paused between bursts. Memory-only storage; no real save touched.

### Day 4: the surround and the breakout

| What | Seen |
|---|---|
| Surround | I drove the ships road at 110 to 117 km/h to between the riders (point 31 of 85), then stopped. Both riders came in from 96 m and 21 m, and were within 9 m by about 7 s. The step went to `ships-surround` after about 8 s of standing, with `slowSeconds` 8 and `boxed` 2.2 (the rule says 2 s slow, then both within 22 m for 3.5 s). |
| What Clinker said | "Hand the pot down to me. Then you can drive home with all four of your wheels." Two choices: "Hand the pot down." and "Try to break out." |
| Breakout | I chose to break out. The car was moving at 87 km/h within 1.5 s and the riders were 44 and 89 m behind within 3 s, 300 m behind after 25 s. The pot held 1 lump (was 2) and read 73 ember (it read 29 just before the surround), joltCount 4. I could not tell from the screen why the pot's number went up. |
| Arrival | I drove the 4.4 km on at 120 to 136 km/h, slowing for the gate, and reached the gate at 26 km/h. The step went to `kiln-count`: Cinder said "The kiln stayed cold today. We'll burn one ember tonight and bake none." Then Auntie Solder: "I've answered that gate nineteen times today, and I'm a cook, not a gatekeeper. Give me a rule I can shout through the bars, and I'll shout it." with the three rules (work, anyone, Tin Town). |
| Marks | `day-4/ships-pot-lost` was on the ledger and `shipsDelivered` was false, as the breakout is meant to leave it. |

Whether it was fair: yes. It took about eight seconds of standing still before the surround came, so a driver who keeps moving is never surrounded, and the
breakout let the car away at once with nothing hit. I did not hand the pot down (the other choice), the pot's number going up at the breakout (above),
or the riders' call plate (DAY-4-RIDERS-CALL-PLATE is on the board).

### Night 5: the trusses at 190 km/h

The car was held at 185 to 192 km/h along the bridge road to the deck. In both runs the step ended (the car was 28 to 57 m from the road's end point when it did)
with the car still at speed, and the talk with Clinker began with the car moving.

| Run | Result |
|---|---|
| Shallow (aimed about 11 m to the right of the road's end, about 20 degrees in) | Speed dropped from 185 to 155 km/h and armour from 121 to 61 (a hit of 60) in the last 0.3 s. The car then stood at (3245, 265) for the talk. |
| Steep (turned about 45 degrees toward the truss from 95 m out) | Speed dropped from 190 to 140 km/h; armour stayed 121. |
| Slow, outside the truss (45 km/h, turned at it from 90 m out) | No hit; the car passed the last marker's line 57 m from it and the step ended. |

I did not see the car wedge against a truss on any of these runs, because every run ended the step before the car stopped.

### The missed marker

- 48 m to the side of the road: 7 markers taken, 5 of them passed without a touch, counted as they were passed. Nothing waited. The step does not make a player go back.
- 400 m off the road, cutting across open ground: markers 10 to 16 were not counted (the line reaches only 140 m), so the car stood at the bridge's end with 9 of 17 taken, and the step could not finish. It would have meant driving back to marker 9. R then moved the car to marker 9.

### R

- R (KeyR) works. Pressed with the car at 0 km/h against the rail at (3259, 220), it moved the car to marker 9 at (3765, -159), 600 m away, at rest, armour kept at 70.
- The "Press R" line did not come. I held the accelerator 9 s twice with the car against the rail and read the screen during the hold (not after). The car rebounded off the rail between 1 and 11 km/h, so the six-second count (kept to under 8 km/h) started over each time it went above 8, and never reached six. A car wedged and bouncing like this is never told about R.
- Holding the accelerator and the brake together did not count (the count stayed 0).

### Cards to judge

| Card | What the player meets |
|---|---|
| NIGHT-5-R-OFFER-BOUNCE | A car pressed against a rail that rebounds up to 11 km/h never gets the "Press R" line. The count could allow a short bounce (for example keep the count unless the car is over 8 km/h for 1 s). |
| NIGHT-5-FAR-MARKER-SKIP (to judge) | A car that cuts the road by more than 140 m reaches the bridge with the step unfinished and no line saying to go back to the marker that was missed. Worth a word, or R's hint. |

### Not done

The shallow hit was one run. Whether a truss hit at 190 km/h on the unaimed line is a hit, or what the 60 armour came from, was not isolated. Handing the pot
down, the riders' call plate, Easy and Hard, and the other Night 5 endings were not played. The unaimed (straight) line at 190 km/h was not tried.

### Tools

None changed.

## Round 12: the turn that was owed, Day 3 and Day 4 by hand (11 December 2026)

Booking 64, headed, sound on, 18:20 to 19:29 (the booking ran to 19:50; the time left went to writing this). Lane merged with integration at 7d6a4500e, so it holds batch 35 and the Day 4 pile card merged at 13:45. Easy and Medium, each read back from the page. The cars and the walker were driven with real keys by a page script in bursts, so the play is clumsier than a person's.

### Day 3, the Girder Bridge fight

| Run | What happened |
|---|---|
| Easy | I chased the scout and stopped him (Moss: "He flew farther than his bike did."). A second rider then attacked Bess's tank while I was away. At the bridge I burned the nearest rider with the flamethrower beside Bess while she leaked: Moss said "Don't use the flamer near the tank while she's leaking! You just burned off some of our gas." (23 to 7) after the burst, and Bess was towed in at dawn. Ending card: 8 embers, 0 gas, "You refused the toll and fought at the Girder Bridge." |
| Medium | I stayed with Bess clear of the well (the game then moves the car to the bridge and Clinker's toll talk follows). In the fight a rider's car rode up onto the back of my car (picture d3-pinned.jpg) and held it at 1 to 4 km/h for over 20 seconds. Reversing freed it for a moment, then it was held again. Bess's gas ran 100 to 0 and she was towed in at dawn. No "Press R" line came on this step. |

Seen working: the flamethrower tile counts down ("11s", d3-flame2.jpg) and the line "The flamethrower is recharging." shows (DAY-3-BURN-WAIT-SHOWN). Moss says "She needs a minute. Hold on." again and again while the gas drains, with nothing saying what she needs.

Not seen: the rider's car left wrecked on Bess's deck, and a burnt ash bank from the ground (neither bank was reached in either run). DAY-3-UNSEEN-BY-HAND stays open.

### Day 4 on Medium, played to its ending

Ships road at 100 to 130 km/h with no surround. The pot was lost at the ships ("The pot did not reach the ships"), as on the earlier drive, but this time nothing had surrounded the car; I went at 180 km/h at one point and never slowed for the pot. The kiln count, the gate rule (Fire for work), the lamp choice (picture d4-lamp.jpg: "F to light the forge yard lamp.", then "F to put out the mast lamp.", and "F to finish at the hearth." after three of five), the raid and the card ("You have 2 embers and 0 gas in store. That is enough for 2 nights." with the pot, the rule and the two families at dawn). Standing still in the open yard cost the fighter 94 of 110 health in 25 seconds and the raid still ended at dawn.

The pile prompts of DAY-4-PILE-AND-PROMPTS: not judged. I drove past the ships' pile and the step ended before I stood at it, so the turning bay is unseen. At the kiln count and after, with the foot layout up, no empty combat prompts showed (d4-kiln.jpg).

### Not played

Day 4 on Easy, Night 5 on Easy and on Medium (nothing of Night 5 this turn: rounds 10 and 11 stand), Day 3 on Easy past its first fight, sound (the page was on and the game was playing it; nobody listened, so nothing about sound is judged).

### Faults for the lines that built them

| Fault | To |
|---|---|
| A rider's car can ride up onto the player's car and hold it for 20 seconds, losing Bess's gas; no way out is offered on the bridge step. | Day 3 line, large |
| The flame beside the leaking tank is punished (16 gas in one burst) and Moss warns after, not before. | Day 3 line |
| "She needs a minute. Hold on." repeats with no reason while gas drains. | Day 3 line |
| A drive straight to the ships loses the pot with no word at the gate that it was lost. | Day 4 line, to judge |

### Tools

None changed.


## Round 13: Night 5 on Easy, the East Road (11 December 2026, booking 84, 20:55 to 21:36)

### How it was played

Easy, hand-drive tool in a visible Chrome with sound on, serving the lane on a private port, memory-only saves, a Night 5 ledger made by hand (nine embers). Steering was by real key presses in bursts of 0.5 to 0.8 seconds, with a small page-side helper that only read the car's place and the next marker and chose the keys. Medium was not played this turn.

### Night 5 on Easy, seen and good

- The gate talk, the boy's lines and Cinder's choice came out in order; "I'll carry it to him myself" led to the bridge road.
- The bridge road: all 17 markers were counted at 60 to 100 km/h with steering by bursts, and none passed uncounted. The step ended in Clinker's talk ("Everything goes grey in the end."), then the walk home to the hearth.
- Old Smoke's parley: "Listen to what Old Smoke has to say." and "Get off my road." are the two choices; "Listen" went on to the tower ladder (walked to it), the climb, and Cinder's last-stand question at the hearth: "That furnace has to be stopped out on the road, by car, and these lamps have to be held on foot." with "I'll take the car and stop the furnace on the East Road." and "I'll stay on foot and hold the lamps in Tin Town." Both lines read well (picture: n5-last-stand-talk.jpg).
- The East Road page reads "Follow Big Bess. Ram the glowing door, or shoot it while it glows." with a BIG BESS bar ("24 / 100" in one picture, n5-furnace-chase.jpg) and "Tonight the Long Cold burns two embers." The door cue read "LEFT DOOR OPENING" while the left door glowed.

### Not done: the furnace was not stopped

Four tries took about 20 minutes. Each time Big Bess rested and restarted (her bar had fallen to the low twenties, then to nothing) and the furnace, the two riders and Bess went back to the start of the stretch while the car stayed where it was, once about 1,000 m ahead of them and later about 600 m behind. I read no caption at the restarts, so I cannot say what the player is told. I never got the car beside a glowing door inside the six seconds Easy gives: my steering in half-second bursts cannot hold the furnace's pace along the road, and when I came within 15 to 25 m of it the two riders' cars slowed the car to 2 to 5 km/h again and again. This is a limit of my driving and the tool, not a verdict on the fight. A player with a steady hand may well stop it; the next turn should aim at the glowing door from the side, not from behind.

### Seen on the way, not judged

- Talks "one-short", "dot-lends" and "rell-answers" did not show on my way (the walk home went to "light-hearth" and the furnace came at once). The ledger was built by hand, so they may be skipped for it.
- Cinder's woodpile choice reads "Which side do they come from?You have already asked this." in the page text, with no break between the question and the note. It may be two spans drawn apart; I did not look at it.
- Day 4 on Easy: the opening talks and the outing choices (ships, girders, Bess out for gas) came out in order. The ships outing was taken by mistake and the girders step staged instead; the staged step stuck at its lead (the job clock stopped at 8.9 seconds), so the Boneyard pile and its turning bay were not reached. That is probably my staging (I changed the haul step's start place to the Boneyard road); not carded.

### Pile prompts of DAY-4-PILE-AND-PROMPTS

Still not judged by hand: no picture of the pile, the turning bay or the crane frame. The kiln scene of round 12 (d4-kiln.jpg) showed no empty foot prompts; nothing else is known.

### Faults for cards

None new. The Night 5 East Road fight on Easy has no verdict yet.

### Tools

None changed.


## Round 14: Day 3 on Medium after DAY-3-UNFAIR-LOSSES, and Night 5's East Road again (12 December 2026, booking 85, 02:10 to about 02:55)

### How it was played

Medium, read back from the page each time. Hand-drive tool in a visible Chrome with sound on, the lane merged with integration at 7facd8633 (batch 66), memory-only saves, a hand-made ledger. Steering and the weapon keys were real key presses in bursts of 0.45 to 0.8 seconds, chosen by a small page-reading helper, so the driving is clumsier than a person's. Two shortcuts were used and are named: in Night 5 the bridge road was jumped (played on Easy in round 13), and in Day 3 the drive from the forge to the bridge was jumped to Clinker's toll talk (the first road was played to the well and the scout was left alone).

### Day 3 on Medium, the Girder Bridge fight (the card's own checks)

Played twice, picking "Refuse the toll, and fight to get Bess across the bridge." Both runs ended with "Bess is towed in at dawn"; the losses were mine (I did not send the riders off in time), and neither felt unfair in the way round 12's did.

| The mend | What the hand play showed |
|---|---|
| Moss warns about the flamer before the tank is hit | Seen in both runs, when the riders reached Bess: "Moss: The tank is leaking, so keep the flamer away from Bess. Ram the riders instead, or draw them away before you burn them." It came before any flame was used and says what to do instead. Good. |
| "She needs a minute. Hold on." with no reason | Not heard. The one line seen was "Moss: I need to stop for a minute to plug the holes in her tank. Keep the riders off us while I work." It shows once in a stretch, with the reason and a job for the player. Not heard repeating in about two minutes of game time each run. Good. |
| A rider's car cannot rest on the player's car | Not reproduced. In run 2 a rider's car (a sent-off one, `gasDrivenOff`) stood 4 m from my car for 14 seconds and never touched it; when I pressed the accelerator my car left at once (96 km/h in 3 seconds). No rider rode up onto the car in either run, so the pin of round 12 did not come back. It is not proof that it cannot. |
| "Press R" works on this step | Seen working once: with the car 130 m past Bess the line "Press R to put the car back on the road behind Bess." came, and R gave "Moss: You're back on the road, just behind Bess." (picture d3-r-works.jpg). |

Other lines seen on the step, all full sentences: "Moss: Riders are coming in from the north!", "Moss: You hit one of them, and now he is coming for your car.", "An Ash rider is coming for your car. Burn him with 4 to send him off.", "The flamethrower is recharging: 3 s. Press 4 again when it is ready.", "Burn the block: get within 9 m and hold 4." (picture d3-flamer-prompt.jpg).

### Seen, not judged: the car held behind Bess

In both runs, once Bess stopped to plug her tank, my car sat against her rear at 1 to 6 km/h with the accelerator held, about 7 seconds in run 1 and about 4.5 seconds in run 2 (car near x 3180, z 341, Bess at 3181, 338, her gas draining about a unit a second). No "Press R" line came in that time, and the run ended in the tow. I could not tell whether the deck leaves room to pass her on the right, because a stopped rider's car stood there and I never drove round. A person at the keys should try it: stop behind Bess while she plugs, then go past her to the first ash bank at about (3202, 324). If the way is shut, the player loses by waiting and gets no line.

### Not seen

The rider's car left wrecked on Bess's deck, and a burnt ash bank from the ground: neither bank was burnt in either run (the first bank lies beyond Bess). DAY-3-UNSEEN-BY-HAND stays open.

### Night 5 on Medium, the East Road again: not won

Reached by the same route as round 13 up to the parley (the bridge road was jumped), then "Listen", the tower, and the last-stand choice "I'll take the car and stop the furnace on the East Road." Three tries, about 25 minutes, no door was hit.

- The furnace comes out about 30 seconds after the start, behind Bess, once the two riders at her road are cleared.
- Its door rhythm was seen as the design page says: the door shows "stoke", then "glow" (about four and a half seconds on Medium), then "shut". The door stays "shut" while the furnace is out of cinder range of Bess, and the stoke starts again only when it catches her. After Bess rests and restarts, the furnace and Bess go back to the start of the stretch and the door waits shut for the whole way back to her.
- Bess's bar fell from 100 to 0 in about 60 seconds each time the furnace was near her, and she rested and restarted twice.
- I sat 5 to 12 m behind the furnace for a long run but did not get beside a glowing door inside the glow: my steering in 0.45-second bursts swung the car 5 to 10 m either side. This is my driving and the tool, not a verdict on the fight. The East Road door "from the side" was not done.
- Once the reported place of the car jumped about 5,400 m in a burst while the armour read full again; that is most likely my helper reading a changed course, but it was not checked.

### Not played

Day 4's girders outing and the pile prompts and turning bay (the Director moved it to the next booking), Day 3 on Easy again, Night 5 on Easy and Hard, sound judged (the page had it on; nobody listened).

### Faults for the lines that built them

None found as faults. One thing to judge by hand: the car behind a stopped Bess (above).

### Tools

None changed.

## Round 15: Day 4 on Easy, the girders outing, the pile and the turning bay (12 December 2026, booking 87, 10:11 to 10:37)

### How it was played

`tools/hand-drive.mjs` on Easy, sound on in the page (nobody listened). The job was moved on to the ships radio talk, and from there the talks were played: choice 2 at the outing talk ("Haul girders for a tower."), the west fence for the tower, a keeper from the fence. To save the 3.3 km road out, the truck was set on the road about 300 m short of the pile, and on the way home about 300 m short of Tin Town's gate. The rest was driven with keys.

### The pile

"Hold still while the four girders are loaded." shows when the truck stops in the ring, and it reads clearly. The girders appear on the bed one at a time and the load gauge counts up to 360 kg. Then the screen says "Take all four girders to the forge. Drive slowly over rough ground."

**Mended:** a truck that moved with only some girders on board was told "Drive the flatbed to the Boneyard." while standing at the Boneyard. It now says "Stop in the ring at the Boneyard to load the rest of the girders." Seen in the game with two on board; `tools/test-day-4.mjs` covers it.

### The turning bay

It works. The truck stops facing home, and holding W alone took it 120 m and up to 60 km/h with nothing in the way; no girder fell. The truck runs beside the road, on its east side, so the player steers left to join it; the ring on the ground shows where.

### The crane and the kiln

No foot prompts showed on either (no action line, aiming mark or "your car" label). The three crane instructions read clearly, the frame stood, and the kiln count followed.

### Fault for another line

**No girder pile is drawn at the Boneyard.** The truck stands on open sand in an empty ring and the girders appear on its bed. The pile has not been drawn since Day 4 was built. It needs a card for the art line.

### Day 3's two unseen sights (DAY-3-UNSEEN-BY-HAND), Easy

- **A burnt ash bank from the ground:** the first bank was burned, then walked past on its open side and across the place where it stood. The burnt bank is still drawn: low black pieces lie where it stood. The walk crossed the middle, where nothing stood in the way. The burnt shape also holds charred drums and short posts (src/world/ash-men-look.js), and nobody has tried walking into one, so this sight is only partly proven. One stop on the way was against my own parked car, not the bank.
- **The ride home after a wreck:** the car was wrecked by setting its armour to nothing, not by a rider. Moss says "Your car can't go any farther. Ride home on Bess's running board." The ride lasts six seconds and shows Bess's side and cab and Tin Town's gate, then the kiln count. **No wrecked car is shown in the ride**, so whether a wreck reads as the player's car cannot be judged from it. A rider's car wrecked on the bridge was not staged.

### Not played

Day 4 past the kiln count, and Night 5's East Road, which waits for a person at the keys.
