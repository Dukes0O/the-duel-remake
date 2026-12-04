# NIGHT-1-RISK-TUNE

**Back to Codex, round 10 (4 December 2026).** Claude read round 9 (`5f9dd4cbc`), its question, and a separate
reviewer's report. All four items of round 9 are built as asked and nothing was loosened. Two results of the Easy
East measure are still red, and both are right to be red: the braking driver pays in three drives of ten against
two, and keeps 0.4 lumps more than the plain driver against half a lump. The three things to build are the last
entry under "Claude answers" below. In a laptop lane.

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/night-1-risk-tune` from
`origin/integration/wasteland` and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md`
section 15). List the browser scenarios and laptop-only checks under "For Claude to run".

Codex's card (Sol: rules and numbers). From the merge review of NIGHT-1-COMBAT on 2 December 2026: the dangers now
exist, and a player who simply drives meets none of them. Kyle, 1 December: "there should always be risk, and right
now there's no risk." Behind `story-choices` (rule 23). The design is `docs/story/five-cold-nights.md` section 13,
"Risk on every road": a danger he can feel, see coming, and avoid by playing well; Easy about six in ten for each
road's danger; losing a lump to it is part of the night, not the end of it.

Measured on the merged code (the independent reader's short runs, and Claude's hand drive of the bridge):

1. **The East Road's two riders never reach him.** They appear 27 to 39 m behind the car and are held to 42 mph on
   Easy. Flat out from rest, on Easy and on Medium, they never came closer than 27.2 m, did no damage and turned back
   after 6.2 s and 6.6 s. Against a standing car they do fight (26 of 121 armour in 30 s on Easy). Claude's ruling:
   they come out from beside the road ahead of him as he leaves the bridge, so that he sees them and must pass them;
   they hold his pace for at least 20 seconds of road; he loses them by a clean, fast run (no crash and no stop for
   those 20 seconds) or by wrecking them. The turn-back rule (an 80 m gap held for 2.5 s) may stay as the measure of
   "lost them" once the 20 seconds are up.
2. **The Boneyard's scavengers cannot be met by a moving car.** They appear 6 m from the car, and only when it is
   under 30 km/h within 100 m of the wrecks; they run at 14 km/h. A car holding 20 or 28 km/h lost nothing, and a
   stopped car lost two lumps in 0.93 s. Claude's ruling: they step out from behind wrecks 25 to 40 m ahead when the
   car comes among the wrecks at any speed, where he sees them come; they run at about 22 km/h; a scavenger takes a
   lump only after he has had his hands on the car for 1.5 seconds (a line on the screen and a sound say so when the
   hands go on); each takes one lump at most. He keeps the pot by holding his speed past them, steering round them or
   running them down.
3. **The bridge's ash cannot be answered.** Each of the three stretches is 32 to 51 m long, the warning is one second
   and the falls step along the deck at about 90 km/h; a car at 60 km/h in the middle of a stretch needs 1.5 s to
   leave it. Claude took two falls in four seconds at a child's pace. For Night 1 only (Hot Delivery's river bed
   keeps its own plan and its replays do not move): the deck's falls land on stretches of 12 to 16 m, the warning is
   1.5 seconds, and between two falls there is always a dry stretch he can stop in. (Making the warning visible is
   Claude's card, NIGHT-1-BRIDGE-LOOK.)
4. **The Wash punishes the careful driver and warns nobody.** Claude's hand drive, 2 December 2026 (Easy, visible
   Chrome, real keys, the road car): nothing on the ground or the screen marks the soft sand before the car is in
   it, and no line gives the speed to hold. One press of the accelerator of about a second takes the car from a
   crawl to 60 to 90 km/h, past the 65 km/h at which it bogs, so a driver who presses to get out bogs again: four
   bogs in one crossing of the sand at a pace held under 55 km/h between presses, 12 to 14 heat each, the pot from
   41 heat to nothing and one lump gone. Flat out, the car goes from 194 to 9 km/h in one frame and the scout sees
   it at once. While the car crawls at 9 km/h the screen says "Slow down. The pot is losing heat at this speed."
   The bog line stays on the screen after the car is free. Claude's ruling: the top line names the soft sand and
   the speed to hold from 150 m before it; bogging slows the car over about a second, not in one frame; on Easy
   the car bogs once in a crossing at most (after a bog it cannot bog again until it has left the sand) and that
   bog costs about 12 heat, once; the "slow down" line is not shown while the car is bogged, and the bog line
   clears when the car is free. Drawing the sand so that it is seen (paler, rippled ground) is Claude's, as a
   follow-up look card. The riders' pursuit after the tracks was not driven by hand.

**Acceptance, each reported as wins and mean lumps in ten Easy child-pace drives** (`tools/test-night-1-easy.mjs`,
whose driver neither dodges nor hurries): on each road the danger is met in at least eight drives of ten, costs the
pot or the car something in three to five of them, and red fire comes home in six to eight. The break-out keeps its
six or seven in ten. Report the numbers; never loosen the existing bounds to pass.

**Checks to add, none of them a drive:** a crossbow bolt, a mortar shell, a rocket and a splash each hitting a
scavenger on foot on the Scablands ground (`night1BoltTarget`, the mortar's spot, the rocket's pitch: none has a check
today); the Medium ash loss on the deck and in the break-out (50 and 35); the top line reading "Press R to put the
car back on the bridge" through the screen's own caller with the car's floor below the deck (Claude's fix at the
merge in `src/world/world-hud.js` has only a hand check); and in `tools/test-night-1.mjs` the assertion "the burned
fence cannot catch another hit", which is now true whatever the code does, is removed or given a case that can fail.
The rule 23 small set, `test-night-1`, `test-night-1-easy`, `test-road-riders`, the build.

## Claude answers

**2 December 2026, before the kickoff (Claude).** This card is built in the cloud, round 1 only. The laptop Director
has claimed it on the board, so the branch `codex/night-1-risk-tune` never edits `docs/board/board.yaml`
(`docs/CODEX_PLAYBOOK.md` section 15). A fix round, if the review asks for one, is built in a laptop lane.

- **NIGHT-1-MARKERS is merged, and this card builds on it.** The road's markers are no longer drawn, a missed marker
  is made up at any later one, a car standing in a brazier's circle is never stuck, and the pot stays on the parked
  car. Keep all of it. A danger is placed by where the car is on the road, never by a marker's number, because a
  driver can now skip a marker.
- **The lines on the screen** are short, complete sentences that say what is happening and what he can do
  (`docs/board/decisions.md`, "Story prose and people"). List every new line in the pull request for Claude to read.
- **Sound:** name a cue for the scavenger's hands going on the car and for the car bogging, reusing a cue the land
  already has where one fits.
- **The numbers in this card are Claude's first numbers.** Where a measured drive shows one of them cannot meet the
  acceptance, change that number, say which and why under "Codex decided", and keep the acceptance.
- **Before the pull request:** search `tools/` for every suite and scenario that names Night 1's riders, scavengers,
  ash, the Wash or the pot (`git grep -l` for `night-1`, `night1`, `road-riders`, `scaveng`, `bridgeAsh`), run each
  once, and list every failure with its cause. `tools/test-everburn-easy.mjs` runs longer than twelve minutes: run it
  only with `--job hot-delivery`, whose river bed must not move. The cloud's Node 24 fails one Pacific Canyon hash and
  one Deep rock fingerprint that are not this card's: run those two under `npx node@22` and say so.

**3 December 2026, on the win bound (`docs/board/questions/NIGHT-1-RISK-TUNE.md`, branch at `11c40c456`):
keep the acceptance literal, as you picked, and no single lump lost ends the night.** "Red fire comes home in six to
eight of ten" means that on Easy two to four drives in ten arrive with the pot gone grey. That should come from the
road's costs adding up, not from a new way to fail: a hit from the ash costs heat as well as a lump, a bogged car
cools while it digs out, a scavenger's hands on a slowed car take a lump, and the riders' rams and shots cost the car
time and heat. Tune those numbers (they are Claude's first numbers) towards the bound. If no honest tuning reaches it
without one loss deciding the night, report each road's measured wins and mean lumps under "Codex decided" and stop
there; Claude decides at the review. Report the dangers met and the costs paid separately from red fire home, so the
three parts of the acceptance can be read one by one.

**2 December 2026, at the review of round 1 (pull request 144 at `5ad905d19`): not merged yet. One fix round, in a
laptop lane.** The code reads well and the lines are right. The laptop's ten Easy drives give the cloud's numbers:
East Road 9 wins, cost in 10, 3.7 lumps; the Wash 9, 10 and 2.1; the Boneyard 10, 0 and 5.0; the break-out 6.

1. **The acceptance asked for two things that cannot both hold. That was Claude's mistake, and it is put right
   here.** If the danger costs something in only three to five drives and red fire is lost in two to four, nearly
   every cost has to end the night, and the design says a lump lost is part of the night and not the end of it.
   The acceptance now reads, on Easy, in ten drives on each road:
   - **The plain driver** (the test's child-pace driver, who neither dodges nor hurries) meets the danger in at
     least eight drives. The danger takes something he would notice (a lump, or 10 heat or more in one event, or a
     quarter of the car's armour) in at least five. Red fire comes home in six to eight.
   - **No single event takes more than one lump,** and no drive goes from three or more lumps to none inside ten
     seconds.
   - **A driver who does what the top line says** comes through: the danger costs him in at most two drives and red
     fire comes home in at least nine. On the East Road he holds a clean run at or above the clean pace; in the
     Wash he holds under the sand's speed from the warning to the far bank (the three steady drives already do
     this); in the Boneyard he keeps his speed up past the scavengers and steers for the gap. Add this driver to
     `tools/test-night-1-easy.mjs` as a second way of driving, with the same hands and the same late sight as the
     plain driver.
   The break-out keeps its six or seven.
2. **The Boneyard never costs.** At the plain driver's pace the two scavengers never keep their hands on the car
   for 1.5 seconds. Measure first: his speed over the 100 m around the wrecks, and each scavenger's closest
   approach and longest time within reach. Then make the danger bite a driver who does nothing about it, in this
   order: they come out where the way between the wrecks is tightest and the car is slowest; three of them if two
   cannot do it; the hands-on time towards one second; and a grab shakes about 8 heat out of the pot as well as
   starting the count. A driver who speeds up or steers for the gap when the line shows still gets through.
3. **The East Road costs every time and loses the night once in ten.** Move the losses towards two to four through
   what the riders' rams and shots do to the pot on Easy (say which number you moved) and through how long they
   stay on a driver who does not hold the clean pace. Report the plain driver's speed during the chase beside
   `cleanAboveKmh`: if a child's pace can never reach it, set the clean pace by measurement, so that holding the
   road's own pace without a crash counts as a clean run.
4. **The Wash bogs the plain driver every time, and that is right:** he drives over the speed the line gives, and
   the steady driver never bogs. One night in ten is lost. Move it towards two to four through the heat a bog
   costs (12 now, towards 16 or 18) or through the scout's riders, never through a second bog on Easy.
5. **When to stop.** Three tuning passes for each road at most. If a road's bound is still not met, leave the best
   numbers in, leave the failing bound in the test, and give each pass's numbers in a table. Never change a bound
   other than as item 1 says.
6. **On the laptop:** one heavy job at a time. `NIGHT_1_EASY_ROUTE=<road>` runs one road; a full run takes about
   nine minutes. Start no run between 03:30 and 06:30 local time: the night check owns the laptop then.

Still Claude's after the merge: the hand drive of the three roads and the break-out, and the `night-1-look`
scenario.

**3 December 2026, at the review of round 2 (branch `codex/night-1-risk-tune` at `a3e187c00`): not merged. The next
step is Claude's: a hand drive of the three roads on this branch, then a design answer written here, then one more
Codex round.** Round 2 did what the ruling above asked, in three passes for each road, and its table is in
`docs/changes/NIGHT-1-RISK-TUNE.md` on the branch. Everything passes except four bounds of
`tools/test-night-1-easy.mjs`, which stay in the test as they are.

| Road (kept pass) | Plain driver: met, cost, red fire home; mean lumps | Driver who does what the line says |
| --- | --- | --- |
| The Wash (bog costs 90 heat on Easy) | 10, 10, 8; 1.4 | 10, 0, 10; 4.0 (meets the bounds) |
| The East Road (30 s of matched pace, shots within 18 m, hit heat times 3) | 10, 10, **10**; 4.4 | 10, **6**, 10; 4.9 |
| The Boneyard (three scavengers, one second of hands, 8 heat a grab) | 10, **0**, **10**; 5.0 | 10, 0, 10; 5.0 |

What the measurements show, and why a fourth pass of numbers would not cure it:

- **The Boneyard.** The plain driver passes the wrecks at 67 to 86 km/h and the scavengers run at 22 km/h. Nobody
  on foot comes within 2.4 m of the car, however many there are and however short the hands-on time. The danger
  needs a way to act on a moving car that a driver who steers for the gap avoids. This is a design question.
- **The East Road.** The plain driver comes home with 4.4 lumps of five: on Easy the riders take about half a lump
  from a driver who does nothing. Red fire lost in two to four drives means they must take most of the pot from
  him and almost nothing from a driver who holds the clean pace. Hit heat alone did not do it in three passes.
  The six costs of the second driver are the ash on the bridge (25 heat on Easy, which the card counts as a cost);
  the riders cost him in two drives, which is inside the bound. The answer here must say whether the bridge's ash
  is counted with the riders or beside them.
- **Claude's own safety bound** (no drive from three or more lumps to none inside ten seconds, one lump an event at
  most) means no single place may take the pot. A road that loses the night has to cost along a stretch.
- **The Wash** meets its bounds with one bog at 90 heat, five times the 16 to 18 suggested above. The plain driver
  already arrives with about two lumps at 12 heat, so the Wash wears the pot down along its whole length and the
  other two roads do not. The hand drive should say whether 90 at one place reads as fair.

Round 2 also corrected how the test observes a cost (the game replaces its job object each step), added the second
driver, both safety bounds and the checks of each new number, and loosened no bound. Its code is ready to build on.
For Claude to run on the branch, beside the hand drive: the browser scenarios `night-1-look`, `road-riders`,
`everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and `story-talk-look`.

**3 December 2026, Claude's hand drive of round 2 (`a3e187c00`) and the design answer. Round 3 is one more Codex
round, Sol, in a laptop lane on the same branch.** Claude drove the three roads on Easy in a visible Chrome with real
keys (`tools/hand-drive.mjs`), the road car, at a child's pace. The East Road was driven from the yard. For the Wash
and the Boneyard the car was put at the halfway brazier and at the last marker before Dot's diner, with the heat the
East Road drive had there, and driven by hand from those points.

What the play showed:

- **The East Road's riders are not a danger to a driver who keeps moving.** They come out ahead on both sides with
  their tags and the line "Two Ash riders are ahead. Keep moving or fight them off.", which reads well. Within two
  seconds the car had passed them and they were 120 m behind; from then on they held exactly the car's speed
  (72 to 93 km/h) and the 124 m gap for 22 seconds. "Hold his pace" was built as "keep the gap", so they never
  close. Slowed to 15 km/h, they reached the car in eight seconds, and one hit took 71 heat and a lump and spun the
  car off the road, with no line saying where the lump went.
- **On the bridge, the knocks cost more than the ash.** With one-second hands the car touched the kerbs and the ash
  banks five times (5 to 35 heat each, one lump in all); the deck's gaps are 6.7 m and fair. The ash hit twice (25
  each), both times while the car sat stuck against the second bank, whose gap is also a fall patch. The radio's
  ash rule shows once as the car reaches the deck and is easy to miss; the top line never says it.
- **The Wash reads as fair, 90 heat and all.** "Soft sand ahead. Keep your speed under 65 km/h." shows about 200 m
  out. At 56 to 62 km/h the car crossed without bogging; at 83 km/h it bogged, slowed to a stop over about a second
  and a half with "The wheels have dug into soft sand. Ease off and let the car crawl out.", and lost one lump.
  One mistake, one lump, warned twice: keep it. Nothing says a lump was lost, and the sand looks like the rest of
  the river bed (the look is Claude's card).
- **The Boneyard reads well and costs nothing.** Three scavengers step into the road 25 m ahead with "Scavengers are
  coming for the pot. Keep moving.". At 52 km/h one was run down, one grabbed ("A scavenger has grabbed the car.
  Pull away to keep the pot.", 8 heat), and all three fell away within two seconds. No lump.
- **Faults found:** (a) knocked 100 m south off the East Road during the chase, the route switched to the Wash
  ("You have turned into the Wash. Keep to the stones...") though the car was on scab plates beside the East Road,
  and both riders vanished; (b) after Clinker's line the top line said "Press R to put the car back on the road"
  while the car stood on the road; (c) on the Boneyard road nothing tells him to stop at Dot's: the top line says
  "Carry the fire to Tin Town." and her talk starts only when the car stands within 12 m of her door; (d) "Soft sand
  ahead" shows again on the way home while the car drives away from the sand.

Claude's answer:

1. **The six in ten is the danger's, not the night's.** The design says "Easy keeps about six in ten for each road's
   danger; losing a lump to it is part of the night, not the end of it." A child sits between the two drivers in the
   test: the plain driver, who does nothing about the danger, should pay for it most times; the driver who does what
   the line says should almost never pay. So "red fire comes home in six to eight" is replaced, in the same commit
   that changes `tools/test-night-1-easy.mjs`, by **red fire comes home in at least eight of ten for the plain
   driver**. The other bounds stay: met in at least eight, cost in at least five, one lump an event at most, no fall
   from three lumps to none in ten seconds, and for the second driver cost in at most two and red fire in at least
   nine. This is the only bound that changes.
2. **The East Road has two dangers, reported beside each other.** Report the ash and the riders as separate rows,
   each with its own met, cost and red-fire numbers, and hold each row to item 1's bounds.
   - **The ash:** on Easy only, the warning is 2.5 seconds (the second driver's late sight leaves him under one
     second today), and while the car is on the deck the top line says "Ash falls on the dark patches. Cross each
     one just after its ash has come down." No fall patch overlaps the gap beside an ash bank, so a car stuck at a
     bank is not also under a fall.
   - **The riders come to him.** For the first 20 seconds of the chase each rider may run up to 25 km/h faster than
     the car, above the Easy speed cap if need be, until it is within 8 m, then holds station beside or just behind
     the car. A rider about to ram or shoot first swings out for one second with a horn, and the line says
     "A rider is swinging in. Brake or steer away." A landed hit costs 30 heat on Easy and never more than one lump.
     The plain driver does not dodge and pays; the second driver brakes or steers away when the line shows. The
     turn-back rule stays: 20 seconds with no landed hit, or both riders wrecked, and they turn for home.
3. **The Boneyard: a scavenger who grabs hangs on.** They step out to meet the car's line (where the car will be in
   about a second and a half), from 25 to 40 m ahead where the way between the wrecks is tightest. One that comes
   within 3 m of the passing car jumps on and holds, at any speed. The line says "A scavenger is hanging on to the
   car. Swerve hard to shake him off." A steer held for 0.3 seconds or more at 30 km/h or faster, or a knock
   against a wreck, throws him off. If he is still on after 2 seconds on Easy (1.5 on Medium, 1 on Hard), he takes
   one lump and drops off; the grab's 8 heat stays. The second driver steers for the gap and swerves when the line
   shows; the plain driver does neither.
4. **The Wash stays as round 2 left it:** one bog on Easy, 90 heat.
5. **A lost lump is always named.** Whenever a danger takes a lump, the top line says so for three seconds in a full
   sentence that names the cause (the rider's hit, the bog, the scavenger, the ash). List each new line in the pull
   request for Claude to read.
6. **Fix the four faults above in this round:** (a) the route changes only when the car is on the other road's own
   ground, never because a rider knocked it off its own road, and a chase in progress is never ended by a change of
   route; (b) the "Press R" line waits until the car has truly not moved for its seconds while the game runs, not
   while a talk is open or just after one; (c) from 150 m before Dot's the top line says "Stop beside Dot's diner.";
   (d) the soft-sand line shows only before the car has crossed the sand.
7. **When to stop:** three passes for each danger at most, as before. Run `tools/test-night-1-easy.mjs`,
   `test-night-1`, `test-road-riders`, the four guards, every older suite that names Night 1's riders, scavengers,
   ash, the Wash or the pot, and the build. One heavy job at a time; nothing between 03:30 and 06:30.

After round 3 Claude drives the East Road and the Boneyard by hand again and runs the browser scenarios listed
above on the branch before the merge.

**4 December 2026, the design answer after round 2 (pull request 144 at `a3e187c00`): one more round, round 3, in a
laptop lane.** (The disk has room again since 4 December 2026, 07:47.) Round 2 was done well: the measuring is honest, the failing bounds stayed
in the test, and the table shows why more number passes could not help. Four answers follow.

1. **"Red fire comes home in six to eight of ten" was Claude's second mistake in this acceptance, and it goes.**
   Red fire home means at least one lump still red at the gate. On the East Road and in the Boneyard the plain
   driver arrives with four or five lumps, so losing the night there means losing every lump on a road where no
   single event may take more than one, and that is the end of the night the design rules out. The night is scored
   by lumps: every red lump at the gate is one ember in the store. Kyle's own words are "there should always be
   risk" (1 December) and "don't worry about children losing too much" (20 November); the "about six in ten" is
   Claude's reading of the second, and the break-out already meets it. The plain driver's bounds on each road now
   read:
   - the danger is met in at least eight drives of ten (as now);
   - the danger takes something he would notice in at least five (as now);
   - red fire comes home in at least six (the upper limit of eight is removed);
   - **new:** his mean lumps at the gate are at least half a lump below the mean of the driver who does what the
     top line says, on the same road and the same seeds. This is the price of the danger, and it shows in the store.
   The responsive driver's bounds, the safety bounds, the break-out's six or seven and the steady Wash drives stay
   as they are. In `tools/test-night-1-easy.mjs` replace the `wins > 8` part of the red-fire check with the new
   lumps check, in the same commit as this card's line in the change note. This is a change of design by Claude,
   written here, and not a bound loosened to pass.
2. **The Wash goes back to 36 heat a bog on Easy (round 2, pass 2).** Under the new bounds 90 heat is not needed,
   and one bog costing nearly a whole lump is harder than a misread line deserves. Pass 2 measured plain 10 met,
   10 cost, 9 home with 2.0 lumps, against the responsive driver's 4.0. Medium and Hard stay at 12.
3. **The Boneyard: the scavengers make the car slow down, because a runner never catches a car at 70 km/h.** At the
   narrowest place in the wreck passage (the fixed point at landmark offset (-8, +8)), when the car comes within
   60 m, two scavengers drag a sheet of wreck (a car door or a bonnet, from a wreck the Boneyard already has) across
   the middle of the passage over about two seconds. The gap left on one side is a little wider than the car. The
   top line says so the moment the drag starts, in one full sentence that names the side: "Scavengers are dragging a
   door across the gap, so go round it on the left." Hitting the sheet is a knock: the pot's knock rule costs the
   heat, the car drops to about 20 km/h and is not stopped dead, and it can push the sheet aside and go on. The
   third scavenger waits beside the sheet; at that speed the scavenger's hands go on the car, and the one second and the
   8 heat a grab shakes out stay as round 2 set them, one lump each at most. The responsive driver steers for the
   named gap at his pace and passes clean. The sheet must be seen from 60 m in the night's light: say in the pull
   request which prop it is, and add one picture of it to `night-1-look`'s list for Claude. Sound: reuse a metal
   scrape the land already has for the drag. Three tuning passes at most, in this order: the drag's start distance,
   the gap's width, the speed the sheet takes off the car.
4. **The East Road stays at round 2, pass 2, and the responsive driver is corrected.** His six costs are bridge
   ash. When the warned patch is the one he is already in, he keeps the bridge's marker limit of 18 km/h, and at
   that speed a 16 m stretch takes longer to leave than the 1.5 s warning gives him. A player who reads the line
   drives out. So, inside a warned patch, the responsive driver drops the marker limit and leaves at up to 40 km/h
   (no faster than the deck's own safe speed); everything else he does stays. The plain driver is not changed. If
   after this he still takes ash in more than two drives, report for each hit where the car was and how fast it
   went when the warning began, and then lengthen the warning to two seconds (Claude's number). Do not lengthen the
   stretches.

Before the pull request: the rule 23 small set the card lists, every suite the card search finds, and the ten-drive
Easy run of all five routes. Report the table as in round 2, with the new lumps column (plain mean minus responsive
mean) for each road. After the merge, Claude drives the three roads and the break-out by hand
(`FOUNDATIONS-FINISH`).

**4 December 2026, on the round 3 question (`docs/board/questions/NIGHT-1-RISK-TUNE.md`, branch at `bba25f7ee`):
take your recommended answer, and the rulings of 3 and 4 December are settled here.** Claude's answer of 4 December
was written without the hand-drive answer of 3 December above it, because Claude read the card from the branch,
which did not yet carry it. That was Claude's mistake. Round 3 built the 4 December answer, and its measurements meet
the Wash's, the Boneyard's and both bridge choices' bounds, so the 4 December answer stands where you built it: the
half-lump price with the six-win floor, the Wash at 36 heat a bog on Easy, the moving door in the Boneyard, and the
ash warning at two seconds with the bank gaps clear. From the 3 December answer, items 5 and 6 (a lost lump always
named; the four faults) stand, and the change note says they are done. Its other items are replaced by the above.

**The East Road riders:** give each ram and each shot an answer. Before every ram or shot, the rider swings out for
one second with the horn, and the top line says "A rider is swinging in. Brake or steer away." Keep pass 2's pace,
shot range, heat cap and turn-back numbers. The responsive driver brakes or steers away when the line shows, with
his existing late sight; the plain driver does nothing. Measure the same ten seeds. If the responsive driver still
pays in more than two drives, a second pass lowers the heat of a landed hit on Easy to 30 (the 3 December number),
still never more than one lump. Stop there and report: no third rider pass. Keep the East assertions as they are.

After the round, Claude drives the East Road and the Boneyard by hand and runs the browser scenarios listed in the
change note before the merge.

**For Claude at the hand drive after round 3 (nothing here for Codex to build).** Two checks carried over from the
3 December drive: (1) first see whether a rider ever reaches ramming or shot range of a car that keeps moving, since
in that drive the riders stayed 124 m behind for 22 seconds; if none does, the cure is the 3 December closing margin
(up to 25 km/h faster until within 8 m); (2) the ash cost neither scripted driver in round 3, so judge whether the
bridge's ash still reads as a danger, and whether the top line should state its rule on the deck ("Ash falls on the
dark patches. Cross each one just after its ash has come down.").

**4 December 2026, on the round 4 question (`docs/board/questions/NIGHT-1-RISK-TUNE.md`, branch at `327b1c144`):
the closing margin is authorized now, without waiting for a hand drive.** The trace answers what a hand drive would
ask. In seed 1 the first rider ended its warning 7.2 m to the side and behind the car and never touched it again;
the crossbow rider never came within its 18 m on a scheduled shot in ten drives; and in Claude's drive of 3 December
the riders stayed 124 m behind a moving car for 22 seconds. A warned attack teaches nothing while the riders cannot
reach a car that keeps moving, so the riders must come to him:

- For the first 20 seconds of the chase, each rider may run up to 25 km/h faster than the car, above the Easy speed
  cap if need be, until it is within 8 m. It then holds station beside or just behind the car, and from there it
  makes the warned ram or shot exactly as round 4 built it (one second, the horn, the line).
- After the 20 seconds, pass 2's turn-back rule stays as it is. Pace, shot range, heat cap and the ash-sack rider
  stay as they are.
- The plain driver keeps going and pays; the responsive driver brakes or steers away when the line shows.
- Passes, at most three, in this order: the closing margin as above; then the station distance (8 m towards 5 m)
  if the plain driver still pays in fewer than five; then the 30 heat a landed hit on Easy if the responsive driver
  pays in more than two. Keep every assertion as it is, and report the table as before.

The hand drive of the East Road and the Boneyard, with the two checks above, comes after this round and before the
merge.

**4 December 2026, Claude's hand drive of round 5 (`4a0095b23`) and the answer to its question. Not merged: round 6,
in a laptop lane.** Driven by hand in visible Chrome with real keys on Easy, the road car, the game stepped in
pieces of 0.15 to 0.5 seconds so that each cue could be timed. The guards, ten suites that name what the card
changed and `test-night-1` passed on the merged result. The East Road's two failing bounds are answered in item 1.
Items 3 to 5 are faults the drive found in the Boneyard.

What the drive showed on the East Road. The two riders came out 33 m and 48 m ahead as the car left the bridge, and
the car met the ash-sack rider on the road (40 heat). Within four seconds the crossbow rider held station 2 m behind
and 6 m to the side, and its first bolt landed on a car that kept going: 12 armour and 30 heat, as your trace says.
The riders now reach a car that keeps moving. A ram warned at 11.8 seconds of the chase was answered by braking
half a second after the line showed: the rider slowed with the car and never touched it.

1. **Every rider warning lasts two seconds.** `NIGHT_1_RIDER_WARNING_SECONDS` becomes 2 for the ram, the bolt and
   the ash sack: the horn, the line and the swing out all last the two seconds. The bolt keeps its rule: it flies
   to the point fixed when the warning starts, where the car would be at the end of the warning if it held its
   speed and its line, and it does not follow the car. Measured by hand at 95 km/h, as the distance between the car
   and the place it would have reached untouched one second after the cue:

   | The player acts after | Braking leaves the car short by | Steering moves the car sideways by |
   | --- | ---: | ---: |
   | 0.3 s | 5.8 m | 7.5 m |
   | 0.5 s | 3.4 m | 3.7 m |
   | 0.7 s | 1.5 m | 1.1 m |

   A one-second warning is answered only by a player who acts within half a second, and the scripted child acts at
   up to 0.9 seconds, which is why he paid in ten drives of ten. With two seconds, a child who acts after a full
   second still has the whole first row. Braking and steering both answer it; neither is preferred.
   Passes, at most two: two seconds as above; then 1.5 seconds, only if the plain driver now pays in fewer than
   five drives. If the responsive driver still pays in more than two drives at two seconds, stop and report one
   trace as in round 5. The 30 heat a landed hit and every other number stay as round 5 left them.
2. **A car that stops is not safe from the riders.** After the braking above the car stood still for four seconds
   with both riders 8 m to 13 m away, and neither attacked, because an attack needs the rider inside the 8 m
   station and a rider beside a standing car settles just outside it. When the car has been slower than 20 km/h for
   two seconds, a rider within 12 m may make its warned attack. Nothing else about the station changes.
3. **The Boneyard's line names the wrong side.** The line says "Scavengers are dragging a door across the gap, so
   go round it on the left." Claude pressed the left key 0.6 seconds after it showed, and the car went into the
   door at 97 km/h: the door and the three men stand to the driver's left of the road line, and the open ground is
   on the right. The comment in `night-1-rule.js`, "A positive lateral offset is to the driver's right", is the
   wrong way round for this world: the left key moves the car towards positive `across`. Keep the door, the men and
   the scripted driver where they are. Change the line to "Scavengers are dragging a door across the gap, so go
   round it on the right." and correct the comment. Add a test, written to fail first, that steers with the game's
   own input towards the side the line names and passes the door untouched, and towards the other side and hits
   it, so that the words and the world cannot part again.
4. **The door must be seen.** From 50 m to 15 m the door is a pale rectangle that the road shows through, and the
   three men seem to stand in the road with nothing between them. Draw it solid and dark, as rusted steel, so that
   it reads as a door from 50 m (`src/world/night-1-look.js`). In `night-1-look`, the door's specimen counts at
   least as many drawn pixels from 40 m as one of the men beside it.
5. **The scavenger's grab lasts two seconds.** `grabSeconds` becomes 2. The line "A scavenger is hanging on to the
   car. Swerve hard to shake him off." showed, and the lump was gone one second later, before the line could be
   read. The plain driver, who does not swerve, still loses the lump.
6. **"Two Ash riders are ahead." shows once.** It showed again five seconds into the chase, when both riders were
   behind the car. Show it once, when they come out.
7. **The Wash's line is a full sentence.** "Soft sand ahead. Keep your speed under 65 km/h." becomes "There is soft
   sand ahead. Keep your speed under 65 km/h." Every other line the branch adds reads well.

Seen and left alone: a plain driver who holds the accelerator reaches 140 to 190 km/h in this car, so the riders'
25 km/h margin took them past 130 km/h, and the chase looked right at that speed; a door hit at speed costs about
53 heat before the lump, which is the plain driver's price and stays. Not judged in this drive: the falls of ash
on the deck (Claude drove into the first ash bank and restarted past the bridge), and the sounds.

Keep every assertion as it is and report the table as before. For Claude at the next review: the East Road by hand
with a two-second warning, braking and steering a full second after the cue; the Boneyard by hand on the side the
line names; the scenarios listed in the change note.

**4 December 2026, Claude's hand drive of round 6 (`a91bcde4a`) and the answer to its question. Not merged: round 7,
in a laptop lane.** Round 6 did all seven things asked. One bound of `tools/test-night-1-easy.mjs` is still red
(East Road, the careful driver pays in 8 drives of 10 against at most 2), so the card does not merge yet. Driven in
visible Chrome with real keys on Easy, on the merged result of round 6 and `integration/wasteland` at `ada5340b5`.

What round 6 got right, seen by hand:

- **The Boneyard.** The line names the right, the door is a dark solid panel that three men carry, and it can be
  read from the first moment the line shows (58 m out at 52 km/h). Claude went round it on the right at 47 km/h:
  no touch, no grab, six lumps home. Nothing more is asked of the Boneyard.
- **The answer to Codex's question: both answers clear the bolt.** One second after the horn, with the crossbow
  rider at his station (4.6 m behind, 6.9 m to the right, both cars at 84 km/h):
  - *brake only* (held for the last second): the car stopped inside that second and the bolt missed. Armour 121,
    no heat lost;
  - *steer away only* (the left key for a quarter of a second): the bolt missed. Armour 121, no heat lost. The car
    left the road, which is the price of that answer.
  So the warning and the bolt stay exactly as round 6 has them. The red bound comes from the test's careful driver,
  who never brakes and only moves his aim 4 m to the side.

What round 7 changes, in this order:

1. **The careful driver does what the line says.** The line is "A rider is swinging in. Brake or steer away." Codex's
   proposal is approved: measure the two answers separately on the same ten seeds, each with the same late sight
   and the same 0.6-second clock as today. The braking driver lifts off and holds the brake from the moment he
   answers until the release has passed, then drives on. The steering driver steers fully away from the rider's
   side for a quarter of a second and then steers back to the road. The acceptance bounds are read on the braking
   driver, because braking is the line's first word and keeps the car on the road. Report the steering driver's
   numbers beside them. No bound changes.
2. **A bump is not an attack.** On Easy on the East Road every loss of speed from a touch is multiplied by three
   and capped at 90 heat (`easyHitHeatScale`, `hitHeatCap` in `coolNight1Pot`'s input). Claude drove straight down
   the road at 84 km/h at the first meeting, twice: a rider crossed into the car's line, the cars met nose to
   nose 1.2 seconds after the riders came into view, the speed fell from 84 to 27 km/h and the pot lost 90 heat,
   with no horn and no line but "Two Ash riders are ahead. Keep moving or fight them off." That is a lump taken
   with no warning, which the card's own rule forbids. The scale and the cap apply only to an attack whose
   two-second warning ran: a ram that lands, a bolt, an ash sack. Any other touch costs what a touch costs
   everywhere else in Night 1.
3. **The first meeting leaves the road open.** The riders start ahead and drive toward the car, and the crossbow
   rider steers onto the car's own line (from 8.6 m to the side to 0.3 m in under a second). A car that holds the
   middle of the road at any speed up to 95 km/h passes both riders at the first meeting without touching either;
   they turn and take their stations from behind as they do now. Write that as a test that fails first.
4. **A rider that stops for good.** In both of Claude's drives one of the two riders stood still for the rest of
   the road after the first meeting: the crossbow rider after the bump, near (3340, 195), and in the other drive
   the ash-sack rider after a clean pass, 13 m to the side of the car's line near (3345, 190). He was not wrecked
   and he never moved again, so the player met one rider only. Find the cause and cure it. Test: twenty seconds
   after the first meeting, with the car holding 84 km/h, every rider that is not wrecked is moving and within
   60 m of the car.
5. **Measure again and report the table** as in round 6, with the plain driver, the braking driver and the
   steering driver, and the East Road riders split by what took the heat: a ram, a bolt, an ash sack or a plain
   touch. If the plain driver now pays in fewer than five drives of ten, make at most two passes, in this order,
   and report each: the bolt's landed heat raised from 30 (not above 45), then the Easy shot range raised from 18 m
   (not above 24 m). Change no assertion. If a bound is still red after that, leave it failing and say so.

Not judged by hand in this sitting: the ash falls on the deck (Claude started past them again), and steering toward
the rider on the horn. The bolt tests were driven on the rough ground beside the road, where the car held 84 km/h.

Owed by Claude at round 7: the four guards, the build, `test-night-1`, `test-night-1-easy`, `test-road-riders`,
`test-p4-audio`, the scenarios `night-1-look`, `road-riders`, `everburn-job1`, `look-mission-board`,
`raider-flight`, `story-night-2` and `story-talk-look`, and the first meeting by hand.

**4 December 2026, Claude's answer to round 7 (`bab6f669b`). Not merged: round 8, in a laptop lane.**

What holds, by Codex's own traces, and stays: riders on separate approach lines at the first meeting, with no touch
at 55 km/h or 84 km/h; both riders moving and within 11 m twenty seconds later; an ordinary touch takes ordinary
jolt heat; the braking driver takes one bolt in ten drives. Claude drives the first meeting by hand at the review of
round 8.

What is wrong. The line at the horn says "A rider is swinging in. Brake or steer away." A driver who braked to a
stop by the release and then drove on was rammed 1.3 seconds after the release at 67.8 km/h, because a ram steers
at the car for the whole of `openingChargeSec` (3.2 seconds) after the horn ends. The horn promised two seconds.
Five braking drives of ten paid for that. And a landed hit costs so little (30 heat, with 100 to a lump) that the
plain driver keeps 4.8 lumps of 5, so the careful driver has nothing to gain.

1. **A ram commits at the horn, as a bolt does.** When the horn starts, the rider saves the point the car would
   reach at the release if it held the speed and heading it has at that moment (the same point the bolt saves).
   From the release the rider drives its ram along the straight line through that point and does not steer toward
   the car. The ram can land only until the rider has gone 6 m past the saved point, or one second after the
   release, whichever comes first. After that the ram is spent: a later touch by that rider is an ordinary touch at
   ordinary jolt heat. A spent rider goes back to its station, and its next attack starts with a new two-second
   horn. This is the Night 1 East riders only: `RIDER_RULE.openingChargeSec` and the other nights' riders stay.
2. **Both answers on the line work against a ram.** New tests, written to fail first, each with real inputs on the
   road at 84 km/h: a car that brakes to a stop on the horn and drives on after the release is not charged for the
   ram; a car that steers away for 0.25 seconds at full input is not charged for the ram; a car that does nothing
   is rammed and charged; a car standing still when a horn starts, and still standing at the release, is rammed and
   charged.
3. **A landed warned hit costs more on Easy.** The bounds stay as they are, read on the braking driver: a cost in at
   most two drives of ten, and at least half a lump more kept than the plain driver. Measure the ten seeds with the
   plain, braking and steering drivers after item 1. If the braking driver's advantage is under half a lump, make at
   most two passes and report each: first a landed warned bolt costs 45 heat and a landed warned ram 60; then a bolt
   60 and a ram 90. An ordinary touch stays at ordinary jolt heat in every pass. The two safety limits (no loss of
   more than one lump in a tick, no fall from three lumps to none in ten seconds) stay and must pass.
4. **The steering driver.** Report its numbers. Its bounds are not read: nine of ten steering drives still take a
   bolt after 0.25 seconds of steering, and whether "steer away" stays on the line is Claude's to judge at the hand
   drive of round 8. Do not change the line.
5. Change no assertion to make a number pass. If a bound is still red after the two passes, leave it failing and
   say so.

`LAMP-RELIGHT` is building at the same time from today (its lock is now `night-1-lamp`, this card's is
`night-1-road`). It changes the lamp's part of `src/world/jobs/night-1-rule.js`, `src/world/world-hud.js` and
`tools/test-night-1-easy.mjs`; this card changes the riders' part. Whichever is handed back second merges current
`integration/wasteland` first and keeps both.

Owed by Claude at round 8: the four guards, the build, `test-night-1`, `test-night-1-easy`, `test-road-riders`,
`test-p4-audio`, the scenarios `night-1-look`, `road-riders`, `everburn-job1`, `look-mission-board`,
`raider-flight`, `story-night-2` and `story-talk-look`, and by hand the first meeting, a ram answered by braking
and a ram answered by steering.

**4 December 2026, Claude's answer to round 8 (`9b4a4151d`). Not merged: round 9, in a laptop lane.**

Round 8 did what was asked: the ram keeps the line it showed at the horn, it is spent after one second or six
metres, the four real-input tests are there, and no assertion was loosened (a separate reviewer compared the test
files with round 7's). It cannot merge with a red check, and the red check is right to be red. Seed 1's driver
braked 0.83 seconds after the horn, went from 61 km/h to 6 km/h by the release, and was still rammed, because a
car that brakes late stops just short of the saved point, which is where the rider waits. A child takes about that
long to answer a horn. "Brake or steer away" has to work for him.

1. **Braking inside the warning answers a ram.** When the car's speed at the release is under half its speed at
   the horn, and its speed at the horn was at least 20 km/h, that ram cannot charge: it is spent at the release, and
   the rider drives his fixed line and passes. A car that stands still at the horn and at the release is still
   rammed (round 8's fourth test), and so is a car that keeps its speed. New test, written to fail first, with
   seed 1's inputs: horn at about 61 km/h, full brake held from 0.833 seconds after the horn until the release, then
   drive on: not charged. Round 8's four tests stay as they are.
2. **A rider rests after his attack, and the two do not attack together.** The reviewer read that a rider may sound
   a new horn on the tick after his attack ends (`road-riders.js`, the warning in `eastRiderAttackGoal`), and seed 6
   took two rams of 60 heat on a car that was stopped and then reversing. For six seconds after an East rider's
   attack ends (landed, spent or timed out) he sounds no horn, and while one East rider's attack is live the other
   sounds none. New test, written to fail first if the fault is real: a car standing still on the East Road for 30
   seconds with both riders fighting never falls from three lumps to none within ten seconds, and takes at most one
   landed ram in any six seconds. If that test passes on round 8's code, say so in the change note, keep the test
   and still build the rest.
3. **Seed 6's 38-heat touch.** Report which rider touched the car, at what closing speed, and whether he was lining
   up, charging, or past his window. If he drove into a car that had braked in answer to his own horn, cure it: while
   lining up he keeps his clearance from the car as well as from the saved point, and after his window closes he
   steers past the car. A touch the driver caused by driving into a rider stays an ordinary jolt.
4. **Pin the two numbers.** The assertions that read `easyRamHeat` and `easyBoltHeat` assert 60 and 45 as plain
   numbers, so a later change to either fails a test.

Then measure the three East drivers again with the same seeds. No tuning pass and no changed bound: the two
acceptance assertions on the braking driver stay at two of ten and half a lump. Report the table as in round 8, and
the paid braking drives one by one if any remain. Checks: `test-night-1`, `test-night-1-easy`, `test-road-riders`,
`test-p4-audio`, `test-world-job-mode`, the four guards and the build. For Claude at the merge: the scenarios
`night-1-look`, `road-riders`, `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and
`story-talk-look`, and by hand the first meeting, a ram answered by braking late, and a ram answered by steering.

**4 December 2026, Claude's answer to round 9 (`5f9dd4cbc`). Not merged: round 10, in a laptop lane.**

Round 9 did what was asked. The spent ram, the six-second rest, the passing line after a spent attack and the two
pinned numbers are there, each with a test that drives the game's own step, and a separate reviewer found no changed
bound and no loosened assertion. The answer to the question: both results stay as written, two drives of ten and
half a lump, and neither is moved. Three causes are left, and each has a cure.

1. **Braking inside the warning answers a bolt, as it answers a ram.** The two bolts that landed on the braking
   driver (seeds 3 and 8) hit a car that had done what the line told its driver. A bolt is aimed at the point the
   car would have reached, and a car that brakes can still be standing on the bolt's path to that point. The ram's
   rule now holds for the bolt: when the car's speed at the release is under half its speed at the horn, and its
   speed at the horn was at least 20 km/h, that bolt cannot charge the car. It is still shot. It is drawn passing
   over the car and coming down at the saved point, and the rider's attack ends and his six-second rest begins as
   after any bolt. A car that keeps its speed is hit as today, and so is a car that stands still at the horn and at
   the release. New tests, written to fail first, with real inputs: seed 3's brake timing and seed 8's each take no
   heat from that bolt; a car that keeps its speed takes the bolt's heat; a car standing still at both moments takes
   it.
2. **The second heat pass that round 7 named.** The plain driver keeps 4.6 lumps of five, so ignoring the horn
   costs too little. On Easy a landed warned bolt costs 60 heat and a landed warned ram 90. The two pinned
   assertions change to 60 and 90, and no other heat changes: an ordinary touch stays at ordinary jolt heat, and
   Medium and Hard stay. Both safety limits still pass in all 30 drives and in the standing-car test. This is the
   last pass. There is no third.
3. **Seed 10's jolt.** The braking driver lost 45 heat to a knock that nothing warned. 45 is the Easy ceiling for
   any knock that sheds 58 km/h or more. Report it as seed 6 was reported: which rider, the closing speed, what he
   was doing (holding his station, returning, lining up), and which of the two was the faster along the line between
   them. If the rider drove into the car, cure it where it comes from: outside his own attack window an East rider
   keeps clear of the car. Round 9's passing line covers only the return turn after a spent attack, and the reviewer
   read no rule for a rider on his way to his station, or for one closing from behind on a car that braked for the
   other rider's horn. Add a native test from seed 10's inputs, written to fail first. If the driver drove into the
   rider, it stays an ordinary jolt, the drive counts as paid, and the report says so.

Then measure the three East drivers again with the same ten seeds and report the table as in round 9. The steering
driver's numbers are reported and its bounds are not read; the line on the screen does not change, and whether
"steer away" stays on it is Claude's to judge at the hand drive. If either result on the braking driver is still
red after these three items, leave it failing, list the paying drives one by one and stop: no further pass and no
changed bound. Checks: `test-night-1`, `test-night-1-easy`, `test-road-riders`, `test-p4-audio`,
`test-world-job-mode`, the four guards and the build. For Claude at the merge: the scenarios `night-1-look`,
`road-riders`, `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and `story-talk-look`, and by
hand the first meeting, a ram answered by braking late, a bolt answered by braking, and a ram answered by steering.
