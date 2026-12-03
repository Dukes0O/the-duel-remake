# NIGHT-1-RISK-TUNE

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
