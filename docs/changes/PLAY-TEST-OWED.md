# PLAY-TEST-OWED: the play-tester's reports

Status: in progress (items 1, 2 and 3 reported; walk-solids partly done, boxes-aside pictured (item 2 gone); Skylark's full race and the wheel still owed)

Changes no code. Each report was sent to the Director when its item finished. All drives ran on the laptop in a visible
Chrome with real key events, in memory-only saves, on a private port.

## 1. Junk Giant (10 December 2026), first pass only

About 7 minutes on the keyboard as the Junk Giant alone. It loads on its own page and looks good: full-window 3D, our
buildings, cars and runners. The score rises, hit windows go dark and the health bar drains fast and refills by eating.
Not reached: a building falling, game over, day 2, Big Henny, the second go. Faults seen: no on-screen hint of the keys
(climb is Up against a building, punch is Space); the giant seemed to hang at the building's left edge and only the left
two columns of windows took damage. Kyle saw the same; the Arcade line mends it (ARCADE-JUNK-GIANT-CLIMB). Not driven
further, by the Director's word.

## 3. Skylark Downs (WHEEL-COURSES), 10 December 2026

The tool's burst-and-pause drive is too coarse for a 4.8 km lap, so the drive was a small real-time driver on the Chrome
debugging port: real key presses held and let go about 20 times a second, steering from the lateral offset and heading,
speed from the corners ahead, the game running at its own pace. It is a steady hand, not a racing driver. Falcone F42,
Grand Prix of 8 on Medium, `casual` difficulty, seed 1989.

- Three drives of the first lap: 2:09.3 at a cautious pace, 1:53.8 at a quicker one (top speed 298 km/h), and one with a
  mistake at Skylark. `docs/CIRCUITS.md` gives about 1:25 for the Falcone at the test driver's pace, so this hand is 28 to
  44 seconds slower, in the range of the child's pace on Easy (1:55) the card expects. The lap time is not a check of the
  course; a skilled hand is needed to confirm 1:25.
- By eye the course is clear and good-looking: Paddock Straight, the braking boards and the grandstands above Dew Pond,
  the radio mast beyond Mast Rise, the red-and-white kerbs and armco at Beacon, drystone walls and beech clumps kept off
  the road. No tree or object stood in the line of the next corner at the places photographed (hedgerows, Skylark, The
  Brow, Dew Pond, Long Acre, Mast Rise, Beacon, Farm Bend).
- Crests: at about 230 to 250 km/h over The Brow the car left the ground by 0.15 m at most (sampled twice a second in the
  log), less than the card's half-second hop; I did not see the hop it describes. Mast Rise was taken at 200 to 280 km/h
  with no lift worth noting.
- Hazards: the solid objects within 1 m of the road edge are the pit-lane barrier props at 8.2 m from the centre (road
  half-width 7.5 to 8); none stand on the road. One unexplained stop: in the first drive, 100 m after The Brow (s 2232,
  5.5 m left of centre) the car went from 170 to 3 km/h in about a second with no crash counted, then picked up again.
  Nothing static is within 14 m of that point, so it was probably a rival car; it did not repeat in two later laps.
- Off the road in my own drives: Long Acre's apex at the faster pace (a wide line, about 4 s on grass) and Skylark once.
  Both were my steering, not the road.
- Not done: the full three-lap race to the finish, the wheel itself, and a lap time by a skilled hand. `skylark-downs`
  stays `dev`; the Director decides.

## 2. Raider Run (10 December 2026), two goes, first stage only

Played on the keyboard from integration 78296581f, about 3 minutes a go, alone, memory-only, by a steady weaving hand
with a few special-weapon presses (the tool drives in bursts, so this is not a reactive player). Both goes ended at the
stage-1 boss (a rig with turrets) with 1200 and about 900 points and about 41 stars, no stage cleared.

- Clear and good-looking: the top-down view of The Duel's own ground, the car with a ring under it, bikes in lines,
  turrets in sandbag rings, a stranded person with a green beam to stop over, stars drawn in, a health bar, the special
  charges as red balls, the STAGE 1 card, GAME OVER with the stage name, and a garage with every upgrade named, a price
  in stars, a hint line (UP DOWN CHOOSE, SPACE BUYS OR RIDES) and a ride-out count.
- Stars carry between goes (41 left over after a go; 30 bought the main gun's first level, the next level costs 80).
- Questions for a person: the high score read 0 in a fresh go in this standalone page after earlier goes of 1200 and
  900; whether the jump from 30 to 80 stars for the next gun level is meant; whether stage 1 is too hard for a first go
  (both goes ended at the boss, by a hand that dodged little).
- Not judged: whether it is fun, the boss fight, the medals, the two-player join, the other stages. The joystick side is
  Kyle's and Gratian's.

## Left

Night 5's East Road is covered by the first-cut line's sitting (Director, 10 December). Any other course
whose card names the Director's hand drive.


## 4. WALK-SOLIDS-HAND-WALKS (partly done, 10 December, one 90-minute sitting)

Method. A fighter on foot in the open Scablands (memory-only save, own Chrome and own vite port, never 5174). For each
drawn solid the fighter was put 3 to 4 m off it, turned to face it, and the real W key was held for 1.6 to 2.2 seconds
through the browser's key events. The place it stopped was read back. The tool cannot judge "what the picture shows";
it can only say where a person stopped against where the drawn solid is. Picture judgement is therefore thin.

Stopped at the solid (no walk-through found):
- Iron Line radio mast: both approaches stopped 1.3 and 1.45 m from the centre (the mast is 1 m across).
- Everburn well, the two barricades, the sign, the mast, the three pots and the four rocks: every approach stopped
  1 to 2.5 m short of the middle. (The well's second approach ended 1.3 m from its middle; its drawn rim is about 2 m
  across, so check that one by eye.)
- Tin Town gate: both fences, the right post and the anvil stopped a walker; one approach to the left post went through
  the gap between the posts and kept going, which is what a gap is for.
- Tin Town's forge shed and Bess's shed: one approach each stopped at the wall, the other walked to within 0.5 m of the
  middle, so a doorway exists on that side. Not pictured, so not confirmed as the drawn door.
- Hand-cut Tin Town blocks and Dead Mall walls (first 21 of about 180 tried): about half had a walker end within 0.5 to
  3 m of the box's middle. These are the old boxes that cars meet; for walkers the town is drawn cells instead, so this
  is not by itself a fault, but nobody compared them to the picture. Left as a card for a person to look at.

Not done in this sitting (named so nothing reads as passed):
- Boneyard wrecks, Ridge kit, river crossings, the Girder Bridge, the Pipe, Mrs Vane's kiosk and depot, Home Ground's
  white kiosk, trench and sawpit, barricades and braziers, Night 1 ash banks, salt riders' lean-to, Scrapdome yard,
  mission lookout, mall-road toll gate, Dry Pump. The big groups were too long for my 2-second hold to judge, and
  Home Ground needs a built yard that this save did not have.
- Hot Delivery's town-gate door: Hot Delivery no longer exists (removed by EVERBURN-REMOVE-LEFTOVERS), so there is no
  door to walk. Everburn job 1 and its ash banks likewise.
- Nothing was driven in a car; only walking was done.

Found while doing it (for the director): putting the fighter somewhere without also setting its height made it
refuse to move at Everburn, because the ground there is not at 0. This is a hazard of my method, not a game fault.

## 5. BOXES-ASIDE-LOOK (one of four pictured)

3. Home Ground burst gauge: reached by holding W and X on foot with the `home-ground` switch on. The BURST bar stands
   at the lower left between the small map and the health strip, and touches neither. Picture:
   `docs/board/looks/boxes-aside-look/home-ground-burst-gauge.jpg` (window 1296 by 810, not exactly 1280 by 720; the
   grey "Menu QA" panel at the upper left belongs to the test page, not the game).
2. SEEN bar in Everburn job 1: the job no longer exists in the game (removed), so there is no moment to see.
1. Car reward line (rival wreck in an arena; gas, load and water jobs): not reached. It needs a won arena fight or a
   gas run played through; I did not reach either in this sitting.
4. The Deep's "Badge found": not reached. It needs a race to the coast ramp, the dive, and stopping at the glint with
   the Deep kit; I did not reach it.


## 6. Second sitting (10 December, booking 15)

BOXES-ASIDE-LOOK, all reachable moments now pictured (all in `docs/board/looks/boxes-aside-look/`, window 1296 by 810,
memory-only saves; the grey "Menu QA" panel at the upper left is the test page):
- Car reward line, in a car on open ground: `car-reward-line.jpg`. "+150 NOTORIETY · FINISH TO KEEP" stands at the right,
  just above the speed readout and clear of it. The game's own wreck event (`combatWreck`, victim rival, owner player)
  was sent to the running game while the car stood in the open roam; I did not wreck a real rival, so the picture
  shows where the box goes, not a won fight.
- Car reward line above the ember bar: `car-reward-line-above-ember-bar.jpg`, in Night 1 at the step that carries the
  fire (step 2 set by hand, because the story talk before it was skipped). The line stands directly on top of the EMBER
  box with no gap but no overlap. If Kyle wants a gap, that is a one-line card; nothing is covered. The gas run
  itself (`gasRun('long')`, reached by writing the six old Everburn marks into a throwaway save) shows no ember bar,
  because no ember is carried in it; so "gas, load or water job" only has the bar in Night 1 and the Day 4 outing.
- Deep "Badge found": `deep-badge-found.jpg`. Reached by a throwaway save with the Deep kit, Pacific Canyon Circuit
  started, the car placed at the dive ramp (the game then asked "dive or turn back" by itself), `chooseDeep('dive')`, and
  the car placed 24 m down the trail beside the glint. The box stands at the right edge above the sonar ring; the
  Kelp Coast goals box at lower left and Ana's caption at the bottom are clear of it. Picture also shows the sonar ring.
- Burst gauge and SEEN bar: as section 5.

WALK-SOLIDS-HAND-WALKS, more:
- Tin Town blocks against the picture. For blocks 5, 12 and 13 (hand-cut boxes) a walker went straight through where
  the old box sits. In the pictures the walker's route is open there: block 5 is an open alley between drawn huts, and
  blocks 12 and 13 stand by the stilts of a drawn tower with free ground beside them. So the walker agrees with the
  picture, and the old boxes are the part that disagrees. Not a fault for a person walking. The stilt legs of the
  tower were not tested one by one.
- Ridge kit (3 boxes): a walker stopped 1.3 to 4.4 m from each box's middle, at its edge.
- Boneyard wrecks (18 boxes): mostly stopped at the edge. `boneyard-wreck-north-6` (a thin piece, 1.4 by 4.2 m) let a
  walker pass its whole length; east-5 and east-6 let a walker end 9 and 6.6 m from the middle after going round. I
  did not take pictures of these three, so whether the picture shows something there is open.
- Walks still not done, with the reason: the Girder Bridge truss, the Pipe's posts, Mrs Vane's kiosk, billboard, depot,
  tank, fence and tower, Home Ground's white kiosk, trench and sawpit, barricades and braziers in Night 1, the ash
  banks, the salt riders' lean-to, the Scrapdome yard, the mission lookout, the mall-road toll gate and Dry Pump. My
  tool teleports the fighter and holds W for about two seconds, so it can judge a prop of a few metres but not a long
  or built structure (bridge truss, depot, Scrapdome yard, Home Ground's built yard, which also needs a yard that
  this throwaway save does not have). Those need a person walking them, or a longer scripted route.


## 7. Third sitting: the Boneyard wrecks and the long and built structures

**Method (new).** A walker is placed beside each structure and walks straight lines past and into it, one line every 1.5 to 8 m, with real W key presses and the first-person view. The tool records the walker's path every 60 ms. A line counts as a pass-through only if the walker's body sits inside a drawn solid cell (taller than 0.6 m, tilted cells included) for more than a moment. Maps are in `docs/board/looks/walk-solids-hand-walks/` (dark = solid cells, green = walked free, red = stopped against it, magenta = inside a solid). The sweep script is `tools/solid-sweep-walk.mjs`.

**Verdict: no walker passes through anything that was swept.**

- Boneyard north-6 and east-5, east-6: 17 and 19 lines each. Every line that met the pile stopped at its edge. Pictures `boneyard-north-cowling-walker-stopped.jpg` and `boneyard-east-hull-walker-stopped.jpg` show the walker held against an engine drum and a hull. The earlier "walked along the whole length" result came from starting the walker inside the pile, which is not a real route.
- Girder Bridge (30 lines): 5 stopped at the west pier. The rest walked in the gaps between thin truss struts, under the deck. Two early flags were cells over the walker's head, not in his body; the two thick blocks at the gorge floor stop him.
- The Pipe (21 lines), the Steps (11), Mall (16, all stopped at the wall), Tin Town sheds (15), glasshouse (18), radio hill (14), bus ring (17): none inside a solid. Where the walker goes through a gap, the gap is a drawn doorway or space between pieces.
- Home Ground, memory-only save with the yard built (fence, coop, shed, hut, tower, tank, greenhouse, ditch): 51 lines outside and inside. The fence and every building stop the walker. None inside a solid.

**What this tool cannot judge.** Thin diagonal struts (Girder Bridge trusses, Everburn gantries) have gaps a walker fits through; whether those gaps look right against the picture is a look, not a walk. Things above head height are skipped on purpose. Home Ground's kiosk, trench and sawpit were not placed in my save (the kiosk and sawpit need a timber run in progress), so they are not swept. Mrs Vane's kiosk and depot, the mission lookout, the Dry Pump, the Night 1 barricades and the salt riders' lean-to were not swept either: they are not in the walking grid in a fresh open-roam world.


## 8. Day 3 box-in drive (Medium, memory-only save)

Started Day 3 at the bridge meeting (Night 3 world, two embers, Refuse and fight), then drove the bridge road by hand.

**Verdict: nothing on this road boxes the car in for good, and the screen says what to do.** There are no parked cars at the bridge. The only solid things in the car's way are the two ash banks (8 m by 4 m, each with one open half, one on each side of the deck) and the girder kerbs. Each bank sits flush against the deck's width except its open lane.

- Stopped against bank 1 at 0 km/h: reverse (S) backed the car out at once, and steering past the open half worked. The flamethrower was on its 8 to 10 second cooldown after burning bank 0, so the car waited; the top banner read "Burn the block: get within 9 m and hold 4." Both banks burned and the road opened.
- The Ash riders (three, "day-3-riders") rode alongside Bess and never wedged the car. The banner then read "An Ash rider is coming for your car. Burn him with 4 to send him off."
- Gas drains while the car waits (100 to 62 in about 30 seconds, three holes), and Moss says "She needs a minute. Hold on." Nothing tells the player that the wait is the flamethrower cooldown; the cooldown number shows on the weapon button only.
- Burnt banks leave low heaps in the walking grid (cells up to 0.8 m and 0.9 m high, 12 and 16 cells over 0.6 m). A walker cannot step over them; the car is not blocked. Look: whether the rubble drawn there matches those heights.

**Not covered.** I never wrecked a rider on the bridge, so I did not see where a wrecked rider car lies or whether it can fill the deck's width. I did not drive the fight to the ending (the car ran ahead of Bess and her gas reached 9). Pictures: `day3-bridge-car-at-ash-bank-hint.jpg`, `day3-bridge-rider-hint-gas-draining.jpg`.


## 9. WALK-SOLIDS-REST: the remaining solids, swept from memory-only saves

Method: each solid set was installed into a fresh open-roam world's walking grid from its own definition (the game's own solid-set functions, in a memory-only save), then a walker swept lines past and into it with the same tool as section 7 (`tools/solid-sweep-walk.mjs`). Maps: `docs/board/looks/walk-solids-hand-walks/rest-*-sweep-map.png`.

**Verdict: no walker passes through any of them.** Every line that met a solid stopped at its edge.

- Mall Road toll gate: six wrecks and the closed pole (27 lines, all stopped; the 0.7 m gaps between wrecks are too narrow to pass, and the pole shuts the middle).
- Home Ground sawpit: bench, log stack, stove (9 lines, all stopped).
- Rats' Nest (the raid camp's solids): 13 lines, all stopped.
- Iron Line dam: wall, buttresses, boiler and tower (26 lines along the dam's front, all stopped).
- Mrs Vane's kiosk (placed by hand as its own one-box definition): 5 lines. Somebody Else's Flag, drill and table: 3 lines.
- Ships in the Sand: Good Hope (17 lines), Patience (11), Marigold (16): all stopped at the hulls.
- Dry Pump (14 boxes): 10 lines, all stopped. Walkers' camp lean-tos and fires: 6 lines.

**What a walk cannot judge.** These were installed from their definitions, so they prove the walker meets each box, not that the box lies where the picture draws it; that stays a look. Not swept: Night 1 barricades and braziers and the mission lookout (they need the Night 1 job or a story save to exist); the Home Ground trench (a dug ditch, not a solid); the Vane depot, tank and fence (their definitions need a finished Vane build); the lighthouse and pilot boat; Tin Town's gate. Things above head height were skipped on purpose.


## 10. WALK-SOLIDS-REST, part 2: Night 1 props, the Vane site, the lighthouse, the pilot boat, Tin Town's gate

Method: a save cannot be built from memory alone for the Night 1 job or a finished Vane in a way that places these things, so each was placed from its own drawn walking cells (`src/world/*-site-walk.js`, the same data the game installs) at an open spot on the ground in a fresh memory-only open-roam world, and swept with `tools/solid-sweep-walk.mjs`. The lighthouse, the pilot boat and Tin Town's gate came from their own solid definitions. Maps: `rest2-*-sweep-map.png`.

**Verdict: no walker passes through any of them.** Every line that met a solid stopped at its edge.

- Night 1: braziers, the standing scrap barricade, the burnt barricade, the low scrap barricade, the bridge bank, the bridge kerb. All lines stopped.
- Vane site: kiosk, billboard, depot (12 lines), tank (8), fence (9), tower (12). All stopped.
- Lighthouse (8 lines) and pilot boat (16 lines): stopped.
- Tin Town's gate: 19 of 20 lines stopped; the one that passed went through the gate opening.

**What a walk cannot judge, and what is not covered.** A placement at a test spot proves the walker meets each drawn cell; it does not prove the piece stands where the Night 1 job or a finished Vane build puts it (a look, in the running job). The mission lookout has no walking cells of its own (it is a vantage, not a solid), so there was nothing to sweep. The Night 1 town door is a single flat cell and was not swept.

## 11. CLAUDE-HAND-DRIVES, drive 1 of the second set: OPEN-T-ROAD (10 Dec)

Driven in the real page with `tools/hand-drive.mjs` and my own key-by-key follower, Medium, memory-only saves, on the Long Haul at night 7 (Bus Ring to the bend to the axle stop), the rolling roadblock's gap at dusk, and the ash wagon's camp defence after dark (night 13). Pictures are in `.evidence` only while the drive ran; the lines below are what was seen.

**What reads well from the seat**
- The Bus Ring load: the cart and the laden loads, the orange ring, "There are 2 loads on the cart." and Tally's radio line about the pole all show.
- Beside the cart on the Mall Road, two riders (labelled "The Road Rats, hunting you") ride out ahead on both sides, and Tally says "Some of Sump's lads have come out to ride along with us. Stay beside the cart, and they won't dare come any closer." Staying within 25 m, nothing came in for 90 seconds.
- Hanging back (60 to 90 m) for about 15 seconds sent the riders in. Tally's lines came in order ("One of them is going for the cart! Get back beside it..." then "He's hooked ... off the cart. Stay close, or they'll be ... the rest."), the loads fell from 2 to 0 in about 20 seconds, and the riders drove off the road. The consequence is clear and fair, and the player had a warning.
- Sump's rider at the bend: the talk reads cleanly, the two buttons say what each does, paying gives "Two loads are better than none."
- Roadblock gap: the plan caption ("I'll stop the car between the wrecks before their lamps get here...") and the orange ring read. The trucks' lamps are seen as dots about 200 m out, so the gap is seen coming. Three trucks turn in together and jam against the wrecks, with "They've turned in together and jammed against the wrecks. I'll keep the car right here."

**Faults, one line each, for the director to card**
1. Hold the road (the axle stop, 60 s): an idle player on foot goes from 110 to 0 health in about 5 seconds from the moment the two Ash searchers reach him, with nothing in view first (no arrow, no light, no caption) and the first picture showing only the truck and the torch. The riders come in from the sides, off screen. A warning (caption, shout or a marker on the side they come from) is missing.
2. The same stop shows no Tally on foot and no Sump's rider as a person: both speak from the vehicle, and the talk box covers the rider's car. Check whether Tally and the rider are meant to be drawn, and whether "Tally looks about fifty" and "Sump's rider no longer like Parrot" can be judged at all (not judged in this drive, nobody was in view).
3. Rolling roadblock gap: the wreck heap in front of the car draws as flat, stacked brown slabs, not as cars. They are not recognisable as wrecks from the seat at dusk.
4. Rolling roadblock gap: the player only waits about 28 seconds with the car stopped. Nothing can hurt the car, nothing can be done, and a finished watch shows "road-open-at-dusk". Fair, but it is a wait with no action; worth a look from design.
5. Ash wagon camp defence (dark): three Ash Men reach the camp and an idle player drops from 110 to 26 in about 2 seconds and is knocked out within about 16 seconds of the start. They draw as dark boxy silhouettes with only a health bar floating over each; no lamp, no face, no sign of what hits. Judge by feel with a real mouse that this is a fair fight; I could not.
6. The Hetty radio (Deck Folk, "Come to our red lamp if you can help...") plays three captions in a row over the opening of the camp defence, covering the view while the Ash Men close. A line from another thread over a fight reads as noise.
7. My drive could not fire: the hand-flamer showed "Mouse capture unavailable. Move over the picture..." and fuel stayed at 4.0 s. The first drive's "two flame bursts did not fire" may have been the same tool limit (no pointer lock in the QA page driven by the tool), not the game. A drive on a real desktop with a real mouse is needed to judge fire and aim; keys alone cannot turn the view.
8. The speaker tag on Sump's rider reads "SUMPS RIDER", with no apostrophe (the caption says "Sump's").

**Not driven in this booking** (still owed): walking off from Tally's minute to hear her stop, call back and lose the load; the ash wagon escort leg itself (the tail from the crossing), so whether the haul and wagon legs feel alike is not judged; the roadblock's failure side (driving out of the gap); a real-mouse judgement of any fight.

**Method note.** The tool cannot take the mouse, so on foot it could only stand and take hits. The follower script that holds W and S to stay beside the cart is in the scratchpad only (not committed); the committed tools are unchanged.

## 12. CLAUDE-HAND-DRIVES, drive 2 of the second set: HOME-SNEAKS (10 Dec), not driven

Set up with the scenario's own steps (memory-only Night 2 player, Home Ground with the greenhouse, panels and tower, seed 37, the clock set to just before dusk) and then let the page run live instead of stepping it. Tried twice (the climb case with the tower manned, the latch case with no tower).

**Fault, for the director to card**
1. At dusk the raid starts ("Rats on the road! Get up the tower!" shows once) and the page then stays on the "PREPARING THE ROAD" veil for over five minutes, twice. The clock stays at dusk (960 s), the raid stays at 0 seconds, and the game does not run on (`visualReady` stays false; the gate's state and course are the current ones, so it is waiting on a drawn frame). The scenario test steps the game by hand and waits up to 90 s for a drawn frame, so it does not show this. Unknown whether this is a real hang on a machine with a slower graphics card or only this tool's browser; the raid cannot be played by hand here until it is checked on the laptop's real screen.

**Not judged:** whether the sneaks' climb, latch and turn-back poses read from the seat, staying at the fence, guarding the greenhouse, arms at the latch.

## 13. CLAUDE-HAND-DRIVES, drive 3: OPEN-T-SALT-MILE (10 Dec), not driven

Loaded the Salt Mile at the Parrot offer, set the clock to three minutes into dusk and put the car beside the start line. The page then sat on the "PREPARING THE ROAD" veil for over three minutes (drawing at 60 frames a second, but the readiness gate never opened and the clock stayed at 1140 s). So the board, Lug's stake, Parrot's deal and the race were not judged, and neither were the Mall Road toll's parked cars or the night mail. Same veil as section 12.

**Fault line, for the director to card**
1. Two dusk starts in a row (the Home Ground raid at 960 s and the Salt Mile at 1140 s) hang on "PREPARING THE ROAD" with the clock stopped, while the roadblock's dusk (965 s) and the ash wagon's dark (1205 s) ran fine in the same session. The drive could not tell whether this belongs to the game or to the tool's browser; a hand drive on the laptop's real screen should look at both before the drives are tried again.

**Left owed on CLAUDE-HAND-DRIVES:** HOME-SNEAKS, OPEN-T-SALT-MILE, ASH-VEHICLES with PEOPLE-REBUILD-ASH-RIDERS, NIGHTS-THINGS' sacks, DAY-4-HAUL-MARKER, DAY-4-CRANE-AND-KILN, NIGHT-1-WASH-LOOK, EVERBURN-FURNACE-LOOK, PEOPLE-MOTION-STORY.

## 14. Cause of the "PREPARING THE ROAD" hang (10 Dec)

**Cause: my set-up, not the game.** I served the page with the QA config's dev server (`npx vite --config tools/vite-qa.config.js`). That config sets `publicDir:false` and serves the public folder only through its preview server (`qa:preview`, from a built `.qa-dist`). Under the dev server `/assets/models/car-concept.glb` returns 404 (checked with curl: 404 for the model and for CREDITS.md). The Falcone Heritage body is that licensed model, so its load fails. The Salt Mile's cars are `falcone_heritage`, and in the Home raid the riders' buggy look is switched off (the `ash-vehicles` flag was not on), so the render falls back to `falcone_heritage` too. The renderer then waits for that model (`prepareVehicle` in `src/render3d.js`, status `error`, no retry) and holds the visual gate, so the veil stays and the clock stops. The roadblock, ash wagon and Long Haul use other models, so they ran. Dusk was a coincidence.

**So no player-facing hang from this.** A real build serves the file. Retry both drives with the preview server (`npm run qa:build`, then `vite preview --config tools/vite-qa.config.js --port 5199`) or the ash-vehicles flag.

**One small fault line, for a card:** when a vehicle model fails to load, the game never retries and never shows an error; the "PREPARING THE ROAD" veil stays for good (`prepareVehicle` is called without `retry`, and a failed licensed model stays failed). Worth a retry or a plain message.

## 15. CLAUDE-HAND-DRIVES, retry on the built preview server (10 Dec): HOME-SNEAKS and OPEN-T-SALT-MILE

Served with `npm run qa:build` and `vite preview` on my own port. The "PREPARING THE ROAD" veil cleared in about 3 seconds, which confirms section 14: the hang was my dev server. Driven with `tools/hand-drive.mjs` (real W and arrow keys) and my own state reader, Medium, memory-only saves.

**HOME-SNEAKS (Home Ground raid at dusk, greenhouse, tin panels and tower built, fighter standing in the yard)**
- Reads well: the Rat is a person with arms up on the tin as he climbs the fence, and he is seen against the sky at about 20 m from the yard. He climbs, goes to the pots, then walks back out ("return"); nobody stopping him changes nothing, the raid runs about 85 seconds.
- Faults, for the director to card:
  1. Nothing tells the player the raid has begun: no caption, no sound cue (the harness is muted, so sound is not judged) and no marker. For the first 30 seconds the yard is empty, and the sneak only appears if the player happens to face east along the fence. I stood still with the view facing north and saw nothing for the whole raid.
  2. The first view after setting the clock showed a bare yard ("Press B to build here") with the greenhouse and fence out of sight behind me, because the fighter starts outside the fence. Not a fault in play, but a drive set-up note: face east (yaw 1.7) from the yard's west edge.
- Not judged: the latch case (arms at the latch), the turned-back-by-lamplight case, the felled sneak with the sack taken back, staying at the fence versus guarding the greenhouse (my tool cannot fire or aim, section 11 fault 7).

**OPEN-T-SALT-MILE (dusk, Lug's tin, Parrot's deal, the race)**
- Reads well: the salt flat at dusk is a strong picture; Lug in his hat beside the blue tin, Lug's car on the grid beside mine, the "3, 2, 1" count, Lug's car pulling ahead and "Lug is 4 lengths ahead." as the one line on screen. Parrot's offer ("I'll pay you twenty-four if you let him win by a length") and the two buttons ("I'll race Lug for the pot" and "I'll let him have it by a length") read clearly. The race ended with "Lug: I've got the stake this time. Come back another dusk and see if you can take mine."
- Faults, for the director to card:
  3. The count stays on screen and the car is held at 0 km/h for several seconds before the start; with W held from the first second the car still waits. Fine, but a "GO" is not shown: the line goes straight from "1" to "Lug is N lengths ahead", so the player cannot tell the instant the car is free.
  4. I never saw the finish: the car passed the end of the mile at 238 km/h with no gate, banner or slowing; the result arrived only as Lug's caption after the end. A finish marker seen from the road would help.
  5. A car that sits at 0 km/h on the grid for 25 seconds ends the race as "left" and moves the thread to "rematch" without any caption I could read before it changed.
- Not driven: the board by day, the dusk stake, taking Parrot's deal in the race, and the parked cars at the Mall Road toll and the night mail. The race to win was driven once and lost by a wide margin (a wrong steering sign cost speed; the car's speed fell to 48 km/h while I held the up arrow after a turn, which I did not investigate).

**ASH-VEHICLES with PEOPLE-REBUILD-ASH-RIDERS:** not driven. Its scenario stands on the Night 5 furnace-stop harness (`tools/nights-things-stand.mjs`), which I did not rebuild in the minutes left.

## 16. For Kyle's own play: firing and aiming (needs a real mouse)

The hand-drive tool's page cannot capture the mouse on foot ("Mouse capture unavailable"), so the hand flamer never fires and aim cannot be judged. These wait for Kyle at the laptop:
1. The hand flamer: does it fire on a click, and do the two bursts read (OPEN-T-ROAD, wagon camp and hold-the-road).
2. Aim fairness against the Ash Men at the wagon camp (110 to 26 health in about 2 seconds).
3. HOME-SNEAKS: the latch case (arms at the latch), the lamplight turn-back, felling a sneak and taking the sack back, and guarding the greenhouse instead of staying at the fence.
4. OPEN-T-ROAD: the Tally walk-off, the wagon tail leg and the roadblock failure side.
5. Skylark Downs, The Brow: "The Brow lifts a casual car only a hand's width (0.15 to 0.28 m). Say if you want it livelier: a 1.4 m crest gives about half a metre and keeps a child's pace on the ground."
6. ASH-VEHICLES / PEOPLE-REBUILD-ASH-RIDERS: disable a buggy and watch both men climb out (each turns to his own door, stands up, steps down, walks clear before he runs). Needs the hand flamer.
7. The private Wash run with `ash-vehicles` on: the driver at the window, and the climb-out after the car is disabled.
8. Night 5's East Road: shoot a glowing door with the real mouse. The test proves only that it is in reach.

Bookings 37 (Day 4, 22:15) and 38 (Ash vehicles, riders and sacks, 23:15) are set. The Night 5 stand script is `tools/hand-drive-night5-stand.mjs` in this lane, uncommitted until it has run once.

## 17. DAY-4-HAUL-MARKER and DAY-4-CRANE-AND-KILN (10 Dec, booking 46, Medium, memory-only, built preview server)

Driven by the real route: Day 4 gate, Dot, school, Odessa, then Cinder's outing ("Haul girders for a tower", the open west fence, Rell's people), the flatbed, the girders, the crane, the kiln. Real keys for the crane and the driving; I placed the truck by script to skip the 3 km legs (so the marker's index was reset by hand once, at the gate).

**DAY-4-HAUL-MARKER: reads right.**
- Out to the Boneyard the marker ring sits about 100 m ahead of the truck on the road and moves on one point at a time (5975,247 then 5947,342 then 5890,430 and so on); it never ran back, never jumped to the end of the leg.
- Home loaded, it goes 247, then 143, then the gate (5975,40), and only after the truck passes the gate does it show the forge yard (6017,18). The picture at the gate shows the ring across the road in front of Tin Town's gate, with the tower and fence behind it. The load readout ("360 kg on the bed") and four girders strapped on the bed read well.
- A girder that falls off moves the marker to the girder (and the caption says "A girder fell off. Go back and stop beside it to load it again."). It happened at 79 km/h through the gate: the player's speed, not a fault. Loading again by stopping beside it worked.
- Fault, for the director to card: the pile and the Boneyard's wrecked bomber stand in the truck's way. After loading, the truck faces south straight at the plane's nose (40 m on) and a plain W press leaves it nosed against the fuselage at 1 km/h; turning back takes a three-point turn. It reads as a trap on the first try. A turning bay at the pile, or the truck set facing the road, would fix it.

**DAY-4-CRANE-AND-KILN: reads right, sound not judged.**
- F hooks, the frame lies on the ground by the crane (picture), Right swings it (3.9 s held), W raises it (4.5 s held): frame upright on the hook, two of the three folk start to wave. Tin Town's standing folk stand clear of the tower this time (the old fault, them inside it, is gone). The hint captions ("Hold up or W to raise the frame. It takes about four seconds, and then it has to stand for three.") read clearly.
- Cinder's first kiln frame: Cinder in front of the cold kiln, the player on foot with no gun in hand, "The kiln stayed cold today. We'll burn one ember tonight and bake none." No "0 of 0" counter.
- Fault: three combat foot prompts (`combat-foot-reticle`, `combat-foot-car`, `combat-foot-action`) were in the page layout during the first kiln frame (empty text, nothing legible in the picture, a faint box under the Performance samples panel at the bottom right). The scenario's check says none should be present; I did not see them as words, so this is small.
- Not judged: the pins' sound as the tower stands (the QA page showed "SOUND ON" but I cannot listen); the standing-tower picture after the three-second hold (the page paused between my calls and the picture is of the pause screen).

**Correction (10 Dec, later):** the "JOB ON HOLD" pause I called a drive-tool fault here is the tool's own design: it pauses the game between calls and runs it inside a call, and `shot:<name>` takes a picture of whatever is up (the pause screen if paused). My pictures of the pause screen came from using `shot:` instead of `free:<ms>:<name>` or `hold:<keys>:<ms>:<name>`, and my own scripts fighting the tool's pause. No fix to `tools/hand-drive.mjs` is needed and the commit that tried one (63aff8fd6) was reverted.

## 18. ASH-VEHICLES (10 Dec, booking 38, Medium, memory-only, built preview server, `ash-vehicles` on, night): partly driven

Stand: `tools/hand-drive-night5-stand.mjs` (new, worked first time): Night 5's furnace stop with four parked Ash buggies, the player's car 12 m short of them. Not driven: PEOPLE-REBUILD-ASH-RIDERS' climb-out (the stand's buggies are scenery: the car's crossbow fired but their health stayed at 100, and I cannot fire the hand flamer), the private Wash run, NIGHTS-THINGS' sacks (not started: no time).

- Reads well: from 15 m on the East Road the four open buggies show against the dark flat with Tin Town's lit gate behind; a seated driver shows in each, and each carries an orange firepot glow at the back that lights its own wheels and frame. Alongside (at about 70 km/h, buggies 8 to 15 m to the right) the buggy shape, the driver and the pot all read, and the buggies look like a family, not like the red player car.
- Frame rate with all four in view at night, headed Chrome, default graphics: mean 17.6 ms (57 frames a second), 95th percentile 18.2 ms, worst 19.7 ms over 180 frames. No stall.
- Fault: the player's car cannot get among the buggies; it stops dead (0 km/h) against the front buggy and cannot reverse out (the others box it in). Real Ash buggies will move, so this is only the stand's; but a parked buggy as a hard wall at 15 km/h with no push or bump reads as a wall.
- Drive-tool correction: see section 17's correction.

## 19. Owed list: repeat of the stop about 100 m after The Brow (Skylark Downs)

Runs after WHEEL-COURSES merges (night of 10 December). Repeat the drive that stopped about 100 m after The Brow. With each speed sample record: `state.stageCrashes`, `state.lastCrashReason`, `state.impactTimer`, the brake key (held or not), and any car within 20 m. Note whether the IMPACT callout showed. The answers to my earlier Skylark Downs questions are on the card, cloud/WHEEL-COURSES 17d57f62d, under "Claude answers, 10 December 2026".

## 20. WALK-SOLIDS-HAND-WALKS and WALK-SOLIDS-REST, one more sitting (11 Dec, booking 76, memory-only, built preview server, Medium)

Signed: Cyrus (K). Real W key, the sweep script (a copy that places the walker at the true ground height, because the old one put the walker at height 0, which only works on flat ground), and `walk:` from the hand-drive tool.

**Verdict: no walker passed through anything swept. Nothing new to card from the walks.**

- Tin Town from the Dead Mall side, with the town switches on (`town-world`, `town-outposts`, `look-deck-town`, open roam). The walker started on the road outside and walked to the gate by `walk:5974,69` (arrived, no stall). Then three sweeps: gate area 29 lines, whole town 27 lines from outside, town interior 37 lines starting inside (25 stopped on a wall or building, 12 walked free along streets and doorways). No step inside a drawn solid in any of them.
- Town gate in the open-roam world: the gate is open there (the door leaf stands turned aside) and a walker goes straight through the opening (z 80 to z 41 in one `walk:` call). The shut door is not a walking solid in open roam at all. That looks intended (open roam never shuts it), but I could not confirm the intent from the card, so I name it here.
- Town gate leaf in the Night 2 job (shut and open, set through the game's own gate call while the real Night 2 job ran on foot): shut, the walker stopped at z 62.6 against the leaf (picture `hand2-night2-gate-shut-stops-walker.jpg`); open, the walker passed to z 57.8 (`hand2-night2-gate-open-walker-passes.jpg`). Both in `docs/board/looks/walk-solids-hand-walks/`.
- Ridge kit (the one place on the list not yet walked): 42 lines across a 5 m by 14 m footprint, 39 stopped, 3 walked beside it; none inside.

**Not done, and why.**
- Night 1's bridge kerbs, ash banks, barricades and braziers in the real job, and Night 1's gate door: they exist only after the car has driven the East Road to the bridge and the escape is lost. Jumping the job to that step by hand left the car in the yard (the map came up). Two tries at driving the East Road with a steering script both ended with the pot gone cold before the bridge (the job moved on to the Wash and the yard), so no walker was ever on the bridge. These need a stand like the Night 5 one, or a drive to the bridge. `tools/test-walk-solids.mjs` already walks those lanes without a browser.
- The shut gate in the Night 5 quiet stage (the only place the game sets the door shut outside Night 1 and 2).
- Home Ground's kiosk and sawpit (need a timber run built into the save), the trench, Vane's depot, tank and fence in a town drive, the mission lookout (no walking cells of its own), the Scrapdome yard (does not stand in open roam), river crossings beyond the Girder Bridge, the Pipe and the Steps, which were swept in section 7.
- Whether any solid lies where its picture draws it. A walk cannot tell that.


## 21. BOXES-ASIDE-LOOK, played again (11 December, booking 78, Medium, memory-only, built preview server)

Signed Cyrus (K). The four boxes were driven again in the running game with the current integration merged. Window 1282 by
716 (the page's own size; the picture files were 1.5 times that). The grey "Menu QA" panel and the "Performance samples" tab
belong to the test page. No picture is kept in the repository (the captures stay in `.evidence`, which was deleted); the
places below are in page pixels, measured from the pictures.

1. **The car's reward line: stands clear in both places.**
   - After a real wreck in the Scrapdome arena (a last-car-rolling fight against Gasket): I put Gasket 14 m ahead with 2
     armor left and fired the crossbow through the game's own call, so the wreck was the game's, and "YOU WRECKED GASKET",
     the score and "+150 NOTORIETY · FINISH TO KEEP" all came by themselves. The line is at x 1008 to 1247, y 437 to 465:
     72 px under the standings table (which ends at y 365) and 22 px above the speed number. Nothing is covered.
   - Above the ember bar, in Night 1 on the east road with the pot on the car (step 2 set by hand, as in section 6): the
     line sits right on top of the EMBER box, its bottom at y 401 and the box's top at y 402. It touches and does not
     overlap. If Kyle wants a gap there, that is a one-line card. (The wreck event was sent by the game's own `emit`
     here, because no rival is near on that road.) The gas run shows no ember bar, as in section 6.
2. **The SEEN bar in Everburn job 1: cannot appear any more, and the code for it is dead.** Job 1 no longer exists
   (EVERBURN-REMOVE-LEFTOVERS, c936a1341, removed the Hot Delivery job and with it the lines in `src/arena/modes/world-job.js`
   that wrote `worldJob.skylineSight` each frame). `src/world/world-hud.js` (the `seen` model, around line 520, and the
   `.world-hud-seen` box around line 864) still reads that field, which nothing writes now, and still checks for an Everburn
   job numbered 1, which nothing defines. **Fault line for a card:** delete the SEEN model, its box and its style, and
   `stepGlassSeen` / `glassWarningDue` in `src/world/jobs/furnace-sightings.js` if nothing else calls them.
3. **The burst gauge: stands clear.** Walking out of Tin Town's gate on foot with the `home-ground` switch on and holding X
   (with W) shows BURST at x 37 to 235, y 594 to 615, between the small map (ends y 577) and the health strip (starts y
   647); it fills as the burst is spent. Nothing overlaps it. A side note from the same picture: on foot the line "Click
   the picture to capture the mouse." at the lower right is half hidden behind the weapon box (LONGHORN RPG, AMMO 3), so the
   words read "Click the" and stop. That is a small fault line for a card.
4. **The Deep's "Badge found": stands clear.** Pacific Canyon, the dive, the car parked on the glint: the box is at the right
   edge, x 1104 to 1230, y 173 to 211, with Ana's list at the left, her caption at the bottom and the sonar ring far below
   (starts y 481). It stays on screen for the whole 3.5 s I watched.

**One overlap found while wrecking Gasket, for a card:** in the arena, when the car is in the air, the "HEIGHT ABOVE GROUND"
box (right side, top at about y 328) lies over the bottom 37 px of the standings table (which ends at y 365), and Gasket's
own "HUNTING YOU" tag, drawn over his car, can cover his row of the table. The height box is a fixed place, so this repeats
every jump in an arena with the table up. It needs `tools/test-screen-places.mjs` to name the two boxes and one of them to
move.

BOXES-ASIDE-LOOK: three of four boxes stand clear and one (the SEEN bar) has nothing left to picture; the two fault lines
above (the dead SEEN code, the height box over the standings) and the half-hidden mouse hint are the cards to write.

## 22. HUD-BOXES-OVERLAP-2: the jump box in an arena race (12 December, booking 89)

Signed: Cyrus (K). Integration at 6f495d5e1, built preview server, memory-only player, Scrapdome, one rival, chase camera. The car was set 25 m before the first ramp at about 150 km/h with the accelerator held; the jump itself is the game's. Picture kept in `.evidence` only.

**Passes.** Mid-air at 2.0 m, the "HEIGHT ABOVE GROUND" box sits to the left of the speed number. It is well below the standings table (about 110 page pixels of clear space between them) and overlaps neither the speed number nor the weapon boxes.

## 23. The stop after The Brow, driven again (12 December, booking 89): it happened once

Signed: Cyrus (K). Same build. Skylark Downs, Falcone F42, Grand Prix of 8 on Medium, casual, seed 1989. The keys were pressed by the small real-time driver from section 3, not by a person. Each sample recorded speed, stage crashes, last crash reason, impact timer, brake key, any car within 20 m and whether the IMPACT callout showed.

- **Passes of The Brow:** two laps at about 196 km/h and six first laps at about 169 to 172 km/h. Seven were clean. One first lap at 170 km/h stopped.
- **The stop.** Driving straight down the middle at 166 km/h, the car jumped to 187 km/h in under a quarter of a second (s 2121 to 2134). The driver touched the brake for one sample. By s 2156 the car had turned about 90 degrees and was down to 22 km/h. It then rolled backwards at up to 51 km/h, ran off the road and finished about 26 m from the centre, where it sat at 0 to 3 km/h for about half a minute. Part of that half minute is my driver's fault, because it held the accelerator and never backed away.
- **What was recorded:** stage crashes 0, last crash reason none, impact timer 0, no IMPACT callout. A rival was 6.6 m away (centre to centre), behind and to one side, when the speed jumped.
- **Likely cause, not proved:** the jump in speed looks like a shove from that rival. In `src/sim-contacts.js`, a contact too light to count as a crash still goes to the physics that can spin a car. The contact events were not being recorded on that lap, and none of the four later laps with recording on had any contact.
- **This differs from the card's answer of 10 December**, which says a light contact is a scrape and "never a stop". Here the car spun with no crash counted and no message on screen. For the director to card: a spin from a light touch at speed, with nothing on screen to say why.
