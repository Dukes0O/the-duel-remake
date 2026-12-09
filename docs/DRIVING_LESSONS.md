# Driving lessons

Design packet D1 for Cockpit task T-040, written 14 October 2026 by Claude
from Kyle's storyboard ("Helicopter Storyboard Ideas", sections "First
driving lesson: the sharp corner" and "Lessons stay open"), and packet D2 for
lessons 2 to 4 and the helipad (section 12, 24 October 2026). **Section 14 is
how the lessons play** (27 October 2026, after Kyle's first play); sections 2
to 13 hold what still stands beside it. Section numbers are kept, because code
and checks cite them, so some numbers are missing. Sections 4 and 5 are
written for the builder.

## 0. What the game does today (checked 8 December 2026)

- **Helicopter lessons** (`docs/HELICOPTER.md` section 7) and driving lessons
  share the pieces in `src/lessons/` (section 2). The instructor is the stock
  voice Brian, recorded clean and played through a radio filter.
- **Driving lessons are on for players** (`driving-lessons`): the Instructor
  button on the main menu, and the helipad's board (12.6).
- **A lesson run always uses the tyre-slip rules** (sliding costs grip and
  speed, and the squeal follows the real slide), although the `tyre-slip`
  switch itself is still `dev`.
- **Lesson 3, the gearbox, is not open to players yet:** it needs
  `engine-curve` (12.5), still `dev`. Its row says it is waiting for the new
  engines.
- **Which sharp corners can teach sliding.** A car can turn at most
  1.35 radians a second (`src/config.js`), so its tightest circle is about
  10 m whatever its speed. Harbour Lights' Lantern Hairpin (9 m radius) is
  tighter than that: the steering, not the tyres, sets its speed, and
  coming in too fast only runs wide without a slide. A lesson about tyre
  grip needs a corner where the tyres are the limit and the approach is a
  long straight.
- **Time Trial** is `startCampaign` with `mode: 'timetrial'` and no rival.
- **Upgrades**: seven per car, three levels each, 350, 600 and 950 credits.
  Brakes add 12% braking per level.
- **Ghosts** replay recorded positions, not key presses (`src/ghost.js`).

## 1. Kyle's decisions

- The instructor teaches over the radio: Brian, the same voice and the same
  scratchy radio as the helicopter lessons.
- Lessons stay open: go back to the instructor any time to retake one; new
  lessons unlock as you go. The same idea works for driving: braking before
  a corner, the racing line, the manual gearbox, driving on snow.
- Lesson 1, on a sharp hairpin of a course you own: three cones (where to
  brake, the inside of the corner, where to finish on the outside). First
  try: brake late; the tyres screech, the car slides wide, and the
  instructor shows the screech. Second try: brake at the first cone,
  turn in, touch the inside cone, accelerate out wide past the third.
  Challenge: beat the instructor's time through the corner three times in a
  row. That unlocks the next lesson and a brake upgrade.
- Sliding costs grip like real tyres (TYRE-SLIP), so a long screech means
  the tyres are past their grip.
- One keyboard; players take turns.

Kyle's first play changed the shape (section 14): the late try is now
something you watch, and one clean run faster than the instructor replaced
three in a row.

## 2. One instructor, one board, one voice (what is reused from H1)

Driving lessons do not build a second lesson system. Three pieces move out
of `src/heli/` into a small shared folder `src/lessons/`. The helicopter
keeps every name and behaviour it has today, so its tests pass; the one
test that changes is the helicopter import check, which gains
`../lessons/` (a reviewed changed assertion).

| Shared piece | Moves from | What both use it for |
| --- | --- | --- |
| `src/lessons/lesson-core.js` | the general parts of `heli-lessons.js` | The answer each step gives ("running", "passed" or "try again" plus a radio line id); `lessonOpen(order, done, id)`; the coach timer (at most one coaching line every 6 s); `passed(lesson, line)` and `retry(lesson, line)`, which take the radio line as an argument. `heli-lessons.js` keeps its own two-argument `lessonOpen(done, id)`, which calls the shared one with its order, and its own pass and retry lines. |
| `src/lessons/radio-voice.js` | `createRadioChain`, `RADIO_FILTER`, `softClipCurve`, `HELI_RADIO_VOICE` | Brian over the same radio filter, click and hiss. `heli-audio.js` and `heli-radio-lines.js` re-export these names, so nothing that imports them changes. |
| `src/lessons/lesson-board.js` | the list part of `lessonsMarkup` | The instructor's list: plain rows (group, id, name, open, done) in, the list out. The helipad keeps its own check that you are on the home pad, the running-lesson panel and the skip button in `heli-ui.js`. Styles move with it to `src/lessons/lesson-board.css`. |

What stays separate: the helicopter's goal checks, session and save field;
driving's goal checks (section 4), lesson run (section 5) and save field
(section 7).

**Where you meet the instructor.** On the **Instructor** button on
the main menu, shown when the `driving-lessons` switch is on. Driving lessons
never need the helicopter; the helipad's board also lists them (12.6).

## 3. Lesson 1, braking

The roads each lesson uses are in 14.3 and 14.13, and the four runs and what
passes each one are in 14.4 and 14.6.

### 3.2 The lesson run

A lesson run is a Time Trial on that course with no rival, no traffic, no
police and no combat. It never pays credits, sets records, saves ghosts or
counts toward medals, and a crash costs no repair. Tyre slip rules are
always on in a lesson run (it teaches what they make true). Your own car, its
upgrades and your Casual or Pro setting are used, without tuning
(`docs/LAB.md` 5).

### 3.3 The cones and the red board

Cones and the red board are drawn only; they never touch race physics. Driving
right over a cone (within 0.8 m) tips it over in the drawing and plays the
cone sound. The red board shows only while Watch me plays its late clip
(14.4), where the instructor brakes late on purpose.

### 3.7 What passing gives

- Lesson 2 (the racing line) opens.
- **A brake upgrade:** one free brake level on the car you passed in, or
  600 credits if that car's brakes are already at level 3 (Kyle, 14
  October 2026; section 11).
- The board shows the lesson as done, with your best margin over the
  instructor ("Best: 0.42 s faster"). Retaking it never pays again.

Which run opens the next lesson and which wins the reward is in 14.4.

### 3.8 Why this teaches the truth

On the lesson's hairpins the tyres, not the steering, set the corner speed.
With the tyre-slip rules, braking late leaves you two bad choices: keep
braking into the turn, or turn in too fast. Braking while turning leaves
only 80% of the cornering grip, so the tyres go past their best grip, slide,
run wide and rub off speed; the screech is that slide. Turning in too fast
without braking runs wide; on the keyboard it does not slide by itself,
because a held key never steers harder than today (TYRE-SLIP amendment 5),
so the screech comes from braking into the turn. The late clip must screech
at least 0.5 s or leave the road (`tools/test-drive-lesson-2.mjs`). Measured
(24 October 2026): on these tyres a late entry costs screech, not time, so
the lesson never promises a time loss; the result card shows the actual
numbers.

## 4. Lesson rules (for the builder: `src/lessons/drive-lessons.js`)

The driving goal checks follow the shared answer from `lesson-core.js`.
`createDriveLesson(id, {corner, instructor})` and `stepDriveLesson(lesson,
view, events, dt)` read a plain picture of the car each 120 Hz step
(distance along the course, lateral position, speed, brake, throttle,
`tyreSlip`, contact events) and answer "running", "passed" or "try again"
with a radio line id. The module also holds the lesson rows (14.3), the
instructor's run, the placing of the brake zones and cones (14.8) and the
attempt timer. It reads race state and never changes it, like drift scoring.

**The instructor's run** belongs to this module (DRIVE-LESSON-1): a run of
the race rules from the start gate, in the player's car, steering along the
course's planned racing line (`src/track-script.js` and the line the course
builds from `src/course.js`) through `steerForYaw`, with a speed plan at
the pace in 14.12 and braking in a straight line. It
records positions (for the ghost) and the path (for the cones). It does not
use the App autopilot.

## 5. The lesson run in the game (for the builder: the hooks card)

- `startLesson({courseId, lessonId, car, difficulty})` starts a Time Trial
  through `startCampaign` with lesson options. The options turn off rival,
  traffic, police, combat, pay, records, ghost saving, medals and damage
  cost, and fix `tyreSlipRules` on for the race.
- It asks `drive-lessons.js` for the instructor's run and the cones once,
  at the start.
- Placing the car at the start gate for each attempt uses the existing safe
  reset, with the rolling speed set; the attempt timer starts at the gate.
- Cones, the red board and the instructor's ghost are drawn by the renderer
  from the lesson's lists; the result card and the lesson screens (14.5 to
  14.7) are screen elements like the race HUD. None of it changes race
  state.

## 6. Sounds and radio lines

- **Radio** (Brian, through `src/lessons/radio-voice.js`). The lines are in
  `src/lessons/drive-radio-lines.js` and 14.11 says which play when. Each kept
  take is recorded with the same voice and settings as the helicopter's lines,
  kept in `audio-src/voices/`, recorded as one entry in
  `tools/audio/catalog.json` (text, file and hash), and copied to
  `public/assets/audio/voices/` by a small build step, within the month's
  voice credits. Lines never name times or prices; the card shows numbers.
- **Cone tipped:** cue `lesson.cone`, a soft plastic knock, a CC0
  library sound recorded in `tools/audio/catalog.json`.
- **Pass:** the existing interface confirm sound; no cue of its own.
- **Tyres:** the tyre-slip squeal, unchanged. The lesson adds nothing to it.

## 7. The save (`save-shape`)

Optional `profile.drivingLessons` =
`{version: 1, done: {corner}, best: {corner}, rewarded: {corner}}`:
`done` and `rewarded` are true or false, `best` is the best margin over the
instructor in seconds (a number or null). Later lessons add keys (`line`,
`gears`, `snow`) to the same three maps. One line in `normalizeProfile`, a
fixture `tools/fixtures/saves/11-driving-lessons.json`, and the save
checker. An old save without the field reads as no lessons done. Nothing
else in the profile changes, except the reward (one brake level or the
credits) when lesson 1 first passes.

## 8. Switch and files

- **Switch:** `driving-lessons` in `src/feature-flags.js`.
- **Files:** `src/lessons/` holds the shared pieces (section 2) and the
  driving lessons; the checks are `tools/test-drive-*.mjs`,
  `tools/test-heli-lesson-core.mjs` and `tools/test-lessons-v2-view.mjs`.
- **Not touched:** race physics, replays, world signatures, course registry,
  mastering.

## 9. Lessons 2 to 4

Settled in section 12 (packet D2, 24 October 2026): the racing line, the
gearbox (with ENGINE-CURVE) and snow, plus the helipad entry. The Lantern
Hairpin, too tight for tyre grip to matter, still suits a later lesson on
slow corners and patience.

## 11. Kyle's answer (14 October 2026)

"Sure, that's fine. A brake upgrade or 600." Passing lesson 1 gives one
free brake level on the car you passed it in, or 600 credits if that car's
brakes are already at level 3. The question as it was asked:

**What should "a brake upgrade" be?** Recommended: passing lesson 1 gives
one free brake level on the car you passed it in (worth 350 to 950
credits), or 600 credits if those brakes are already maxed. It fits the
upgrade system as it is and changes no race balance. The other choice is a
new fourth brake level that only the lesson opens, then bought with
credits; it needs save and balance work and makes the player brake harder
than the computer racers expect.

## 12. Lessons 2 to 4 and the helipad (packet D2, Claude, 24 October 2026)

Written before lesson 1 was played, at Kyle's word of 24 October ("the
driving lessons too"). Each lesson plays as section 14 says; the lesson run is
3.2. Lesson runs use tuning 0 (`docs/LAB.md` 5) and never pay, record or
damage.

### 12.1 What lesson 1 taught us (and what is true in the game)

- **Braking late costs screech, not time,** on these tyres (DRIVE-LESSON-1,
  24 October). So a lesson may promise only what the game really does; each
  lesson below has a test that proves its claim in Node before it ships.
- **Gears do not matter in today's game.** In `src/sim-driving.js` a gear
  only caps speed: pull falls off above half revs in any gear, and nothing
  makes an engine weak at low revs. A car in top gear pulls from 20 mph as
  hard as in first, and changing up early is never slower. "Shift near the
  red line" would be untrue. Lesson 3 therefore waits for ENGINE-CURVE
  (12.5), the same way lesson 1 waited for TYRE-SLIP.
- **Snow is real in the game:** packed snow grips 0.7 and summer tyres keep
  75% of that, so summer tyres on snow have about half their dry grip and
  need about twice the road to stop; winter tyres keep all of the 0.7.
  Tremblant Snow has an ice patch on the spur before Beaver Hairpin.

### 12.2 Lesson 2, the racing line

- **The idea (true):** through linked corners the fastest way is not the
  middle of the road. A line that uses the whole width is a gentler curve,
  and a gentler curve can be taken faster, because the speed a tyre can hold
  in a corner grows with the corner's radius.
- **The instructor's line** runs from the outside edge through an apex cone
  on the inside of each corner and out to an exit cone on the outside, using
  the smooth-line steering that lesson 1 built.
- **Passing gives:** lesson 3 opens; one free handling level on that car, or
  600 credits if it is already at level 3.
- **Proof:** a driver on the middle line at the most speed that line allows is
  at least 0.3 s slower than the instructor on every row
  (`tools/test-drive-lesson-2.mjs`).

### 12.3 Lesson 3, the gearbox (needs ENGINE-CURVE)

- **The run is always manual,** on Casual too (Casual goes back to the
  automatic box afterwards). E changes up, Q changes down. The rev counter
  gets a green mark at half revs and three shift lights from 90%.
- **The idea (true with ENGINE-CURVE):** an engine pulls weakly at low revs
  and hardest high up, and a lower gear multiplies its pull. Change up as the
  lights come on near the red line; change down while braking, so you leave
  the corner in a gear where the engine pulls.
- **Passing gives:** lesson 4 opens; one free engine level, or 600 credits.
- **Proof:** a clean run faster than the instructor passes the lesson on both
  rows, on Casual and on Pro (`tools/test-drive-lesson-3.mjs`).

### 12.4 Lesson 4, snow

- **Summer tyres,** for the player and for the instructor's run.
- **The idea (true):** on snow the tyres have about half the grip they have
  on a dry road, so you brake about twice as far back, turn in gently and
  feed the power in. On ice, do the braking before it, never on it.
- **Passing gives:** one free tyre level, or 600 credits. This is the last
  driving lesson for now.
- **Proof:** braking where a dry road would let you screeches at least 0.5 s
  or leaves the road, and the instructor on winter tyres is faster than on
  summer tyres (`tools/test-drive-lesson-4.mjs`).

### 12.5 ENGINE-CURVE: engines that pull like real ones

A switch `engine-curve` (dev), latched per race and recorded in the race
setup like `tyre-slip`, so old replays play under their own rules.

- **Shape:** the engine's pull at the wheels is its pull at those revs times
  the gear's multiplication (a lower gear multiplies more). The engine's pull
  is weak at low revs (under 55% of its best below 30% revs), strongest
  around 70 to 80% and a little lower at the red line (about 88% of its best),
  and the limiter cuts the throttle at 100%. The launch stays inside
  FIX-LAUNCH's traction limit (the tyres, not the engine, limit a launch).
- **What must stay the same:** the automatic box changes up at 96% to 100%
  revs and down so the revs after are at most 90%; with it, every car's
  0 to 60 mph, 0 to 100 mph and a lap of three circuits stay within 2% of
  today's (FIX-LAUNCH's figures). Computer cars use the automatic points, so
  race times stay within 2%. Switch off: byte for byte as today.
- **What changes:** in the manual box (Pro), changing up early or sitting in
  too high a gear is now slower, and changing up at the lights is as quick as
  the automatic.
- **Proof:** a scripted manual driver shifting at 50% revs is at least 5%
  slower from 0 to 100 mph; a car held in top gear from 30 to 60 mph takes at
  least twice as long as the automatic box.

### 12.6 The helipad entry

- **The board:** the instructor's board on the helipad shows the Driving
  group under the Flying group (the shared `lesson-board.js` already draws
  groups).
- **Starting from the pad:** choosing a driving lesson there starts it the
  same way the main menu's Instructor button does, in the car standing at the
  pad. A special car that travels only by air can take a lesson only on the
  course where it was last set down; the row says "Your <car> is at
  <course>".
- **Lesson here:** after you set your own car down on an owned course that
  has a lesson row, the session offers "Lesson here" for the next open
  lesson on that course, beside "Race here".
- Driving lessons still never need the helicopter.

### 12.8 Sounds

- **Shift lights:** `lesson.shift-light`, a short soft tick as each light
  comes on (three rising pitches). New cue.
- **Cones:** the existing `lesson.cone` when one is hit.
- Everything else reuses lesson 1's sounds and the race's own engine,
  limiter and tyre sounds.

### 12.9 Save

`profile.drivingLessons` gains the keys `line`, `gears` and `snow` in its
`done`, `best` and `rewarded` maps (section 7 planned this). Old saves read
as not done. The reward functions give handling, engine and tyre levels the
same way lesson 1 gives brakes.

## 13. Picked for Kyle (24 October 2026)

- Lessons 2 to 4 reward like lesson 1: one free handling, engine or tyre
  level on that car, or 600 credits when it is already at level 3.
- Lesson 3 waits for ENGINE-CURVE, which makes the manual gearbox matter in
  every race on Pro (the automatic box stays as quick as today). If Kyle
  would rather keep gears as they are, lesson 3 is dropped and lesson 4 opens
  after lesson 2.
- Lesson 4 is the last driving lesson for now; slow corners and patience
  (the Lantern Hairpin) can follow if Kyle and Gratian want more.

## 14. Lessons, second version (Claude, 27 October 2026, from Kyle's first play)

This section is how the lessons play. It replaced the first version's single
corners, tries and streak, which are no longer on this page.

### 14.1 What Kyle found (27 October, live build 26.10.27 02:01)

- **Lesson 1 at Panorama would not start** in his Koenigsegg Jesko: "The
  instructor could not complete a clean run. Instructor missed a native cone",
  shown as raw program text. Cause: the instructor drives every lesson in the
  player's own car, the cones are placed from that one run, and the run must
  then pass within 2.5 m of every cone. The tests drive only the Falcone. A
  faster, grippier car runs a slightly different line and misses two cones by
  about 0.2 m, so the lesson refuses to start.
- **The Beaver Hairpin lesson is too short and teaches too little.** About
  7 s; the car appears just before the corner at a crawl; nothing explains the
  lesson before you drive; there is no line to follow and no target speed on
  screen; the only help is one line of text after a miss.
- **Faster than the instructor, and still "Try again".** Kyle beat the
  instructor by 0.81 s on try 2 but braked outside the cone 1 window. Nothing
  on screen said try 2 is judged on the braking point, not on time.
- Kyle: "the lessons should be more than just one tiny snippet ... a few
  curves as the lesson so the race is more realistic and get more practice";
  "there should be a line we should take at the speed we should take"; "the
  ideal target metrics on screen, just like our speed is on screen".

### 14.2 What changes

1. **A lesson is a real piece of road:** 30 to 70 s of driving and 3 to 9
   corners, starting on a straight at race speed with at least 6 s of road
   before the first braking point.
2. **Every lesson explains itself before you drive:** a briefing card with a
   map of the section, the line, the brake zones and the target speeds, the
   steps, and exactly what passes each one.
3. **The targets are on screen while you drive:** the line painted on the
   road, the brake zones painted on the road, a target speed box beside the
   speedometer, a live gap to the instructor, and one light per corner.
4. **Four steps, always on screen:** Watch me, Follow me, Your turn, Beat me.
   Each step says what counts in it.
5. **Fair rules.** A clean run that beats the instructor always passes "Your
   turn". "Three in a row" becomes one clean run faster than the instructor
   over the longer road; a run a second or more faster earns a gold mark.
6. **The instructor works in every car.** Brake zones and cones come from his
   planned line, not from where one simulated run happened to pass. Every car,
   both settings and every row are tested. If a lesson still cannot start, the
   screen says so in plain words.

The late-braking try from Kyle's storyboard stays, as something you **watch**
rather than a run you must drive badly on purpose: in Watch me the instructor
takes the first big corner late once (screech, runs wide), then drives the
whole section properly.

### 14.3 The sections

| Lesson | Course | From | To | Corners |
| --- | --- | --- | --- | --- |
| 1 Braking | Panorama Ridge | 350 m before Griffin Bend, on Mountain Straight | 60 m past Forrest Elbow | Griffin Bend, The Cutting, Reid Rise, Summit Park, Skyline, The Esses 1 to 3, Forrest Elbow |
| 1 Braking | Tremblant Woods | 100 m into Beaver Run | 60 m past Final Turn | Beaver Kink, Beaver Hairpin, Devil's Chicane 1 and 2, Lodge Bend, Final Turn (14.12) |
| 1 Braking | Ardennes Forest | start of Kestrel Straight | 60 m past Fagnes Exit | Les Combes, Combes Exit, Malmedy, Riverside, Woodland Left, Fagnes, Fagnes Exit (14.13) |
| 2 Racing line | Tremblant Woods | 250 m into Lodge Straight | end of Ridge Run | Pine Drop, Lakeside Plunge, Fir Esses 1 and 2 |
| 2 Racing line | Harbour Lights | 150 m before Casino Corner | end of Hillside | Casino Corner, Temple Hill, Bell Tower Bend, Old Town Esses 1 to 4 |
| 2 Racing line | Ardennes Forest | 200 m into Woodland Left | 130 m past Whitewood | Long Left, Fagnes, Fagnes Exit, Campus, Stavelot, Woodcutter, Whitewood (14.13) |
| 3 Gearbox | Panorama Ridge | Hell Gate exit, 30 mph in 2nd | 60 m past Summit Park | Griffin Bend, The Cutting, Reid Rise, Summit Park |
| 3 Gearbox | Tremblant Woods | Ridge Corner exit, 30 mph in 2nd | 150 m into Timber Straight | Beaver Kink, Beaver Hairpin |
| 3 Gearbox | Summit Run | start of Pine Switchbacks, 30 mph in 2nd | 60 m past Engineer Bend | Picnic Hairpin, Picnic Bend, Engineer's Hairpin, Engineer Bend (14.13) |
| 4 Snow | Tremblant Snow | start of Ridge Run | 150 m into Timber Straight | Ridge Corner, Beaver Kink, the ice on The Spur, Beaver Hairpin |
| 4 Snow | Summit Run | 250 m into Whiteout Crest | 250 m into Devil's Staircase | Whiteout Bend, Gallery Bend 1, Gallery Bend 2, the ice after Whiteout Bend (14.13) |

- The rolling start is the instructor's own speed at that point (lessons 1, 2
  and 4), so the car arrives at race speed.
- The builder measures each row in the Falcone and the Jesko. A row shorter
  than 30 s or longer than 75 s is trimmed or extended by whole corners; the
  change note records the times.
- Each corner is one of three kinds, read from the instructor's plan:
  **brake** (he brakes), **lift** (he only comes off the throttle) or **flat**
  (neither). Lesson 1's two hairpins are its main corners; the fast sweepers
  between them teach that not every corner needs the brakes.

### 14.4 The four steps

A strip across the top of the screen shows **1 Watch me · 2 Follow me · 3 Your
turn · 4 Beat me** with the current step lit. One line under it says what
counts in this step.

1. **Watch me.** The game drives your car through the section with the
   instructor's own inputs while the camera follows, as in a race (a race is
   repeatable from its seed and inputs, so this is his run exactly). Lesson 1
   first shows the late try: he brakes 25 m late at the first brake corner and
   the clip stops where the car slides wide or leaves the road. Then he drives
   the whole section cleanly. Captions mark each corner ("Braking now: 128
   down to 56 mph"). Enter skips; on a retake the step starts skipped.
   Counts: nothing.
2. **Follow me.** You drive. The instructor is a ghost about 1 s ahead and
   every guide is on (14.5). It ends at the finish with the result card
   (14.6). Counts: nothing. One run, then the next step; retakes skip it.
3. **Your turn.** Guides on, no ghost. It passes when the run is **clean** (no
   wall hit, never off the road for more than 1 s, less than 0.3 s of screech
   in total) **and** either every corner's checks are met or you beat the
   instructor's time. A passed "Your turn" passes the lesson and is saved
   then: the next lesson, the boards and the Kogane story open on it (since
   3 December 2026, because "Beat me" could not be won on the keyboard). The
   line under the strip says exactly that: "Pass the lesson with a clean run
   that hits every brake zone or beats my time."
4. **Beat me.** The painted line goes; the brake zones, target box, ghost and
   live gap stay. One clean run faster than the instructor passes the lesson
   and wins its once-only reward. Finish at least a second faster to earn gold.
   The result says "Lesson passed" the first time either scored run passes the
   lesson. Later successful runs say "Run passed".

Esc keeps Leave lesson. Enter starts the next run from the start; the result
card names the step that comes next.

### 14.5 What you see while driving

Every speed on screen is in km/h, like the speedometer (Claude, 27 October:
the mph figures in this section are the rules' own units; the screen converts
them). 

All of it is drawing and screen text; none of it touches race state.

- **The line:** a ribbon on the road along the instructor's path, green
  where he accelerates, white where he coasts, red where he brakes. Shown in
  Follow me and Your turn.
- **Brake zones:** a red and white box painted across the road from 15 m
  before to 5 m after his braking point, with the target corner speed painted
  beside it ("56"). A lift corner gets a yellow box and no number; a flat
  corner gets nothing. The apex and exit cones stay as now.
- **Target box** beside the speedometer: the next corner's name, "Brake in
  140 m" counting down, then "Corner 56 mph". Your speed reading turns green
  within 3 mph of the target in the corner and red when more than 5 mph over.
- **Gap:** "+0.42 s" in red when behind the instructor, "-0.31 s" in green
  when ahead, from his time at the same distance along the road.
- **Corner lights:** one dot per corner along the bottom: green when that
  corner was clean, amber when one check missed, red for a wall or a long
  screech.

### 14.6 How a corner is judged, and the result card

Each corner has up to three checks:

1. **Brake zone:** a brake corner needs the first press of 50% brake or more
   inside the box; a lift corner needs the brakes left alone; a flat corner
   has no brake check.
2. **Corner speed:** the slowest speed through the corner within 5 mph of the
   target, under or over.
3. **Quiet tyres:** less than 0.3 s of screech in that corner.

The result card shows your time against the instructor's, then one row per
corner: its name, where you braked ("8 m late"), corner speed against the
target ("64 / 56 mph") and the tyres, each with a tick or a cross. Under the
table, one sentence about the worst corner says what happened and why it
matters, for example: "The Cutting: you braked 22 m late, so you reached the
corner 9 mph too fast and the tyres slid for 0.6 s. A sliding tyre grips less,
so the car ran wide." Brian says the short version over the radio.

### 14.7 The opening screen

Shown when a lesson opens, and again after Esc during a run (Kyle, 28 October).
The run buttons also sit on every result card, so the next run is one click or
key away:

- the lesson's idea in two or three plain sentences, each new word explained
  beside a small picture (brake zone: where to brake, while the car is
  straight; apex: the inside of the corner; racing line: the widest, gentlest
  curve through the corners; and each lesson's own words);
- a map of the section drawn from the course's own shape, with the line
  coloured as on the road, the brake zones, and each corner's target speed;
- four run buttons, "1 Watch me" to "4 Beat me", each with its one-line
  rule. Any run can be started at any time. A mark shows what this visit has
  done ("Done", or "Passed" with the best margin and Gold). The first run not
  done is highlighted (else Your turn; a retake starts at Your turn). The keys
  1 to 4 start a run and Enter starts the highlighted one;
- Brian's intro over the radio, its text on the card.

During a run nothing but the coaching line shows, with a quiet "Esc: back to
the lesson menu" in the corner. Esc during a run drops it unscored and returns
here with the car at the start line; Esc here or on a result card leaves the
lesson. There is no Skip and no step strip.

### 14.8 The instructor in any car

- His plan (line and speed at every point) is computed as now, in your car
  with your upgrades and setting. **Brake zones and cones are placed from the
  plan:** the brake point where the plan starts braking, the apex cone at the
  plan's closest point to the inside, the exit cone where the plan reaches the
  outside.
- The simulated run still gives his time, the ghost and the Watch me inputs,
  and must be clean (no wall, never off the road, no screech). If it is not,
  the pace drops by 2% and it runs again. It no longer has to pass within a set
  distance of each cone. His pace also leaves room to beat him (14.12); in
  all, at most six runs, down to 78% on Casual and 85% on Pro.
- Test: on every row of every lesson, in every car in the game, on Casual and
  Pro, the instructor completes cleanly and the same run comes out every time.
- If a lesson still cannot start: "The instructor can't drive this lesson in
  the <car> yet. Try another car." The details go to the console.

### 14.9 Saves and rewards

No new save field. `best` keeps the best margin over the instructor; the board
shows gold at 1.0 s or more. A lesson passed under the old rules stays passed.
Rewards as before (3.7 and 13).

### 14.10 Cards

| Card | Owner | Holds | What |
| --- | --- | --- | --- |
| LESSON-INSTRUCTOR-ANY-CAR | codex | none | 14.8 on today's lessons: cones from the plan, the slower retry, the every-car test, the plain message. Ships alone, first. |
| LESSONS-V2-RULES | codex | none | 14.3, 14.4 and 14.6 in `src/lessons/drive-lessons.js`: sections, steps, per-corner checks, pass rules, Watch me inputs and the late clip, tests that prove each lesson's claim on its new sections |
| LESSONS-V2-VIEW | codex | `busy-game-files` | 14.4 to 14.7 on screen: run buttons, line, brake zones, target box, gap, corner lights, result table, briefing card and map, Watch me camera |
| LESSONS-V2-LINES | codex | `sound-bank` | Brian's new lines (14.11) |
| LESSONS-V2-FINISH | Claude | none | Drive every lesson on the keyboard in the Falcone and the Jesko, Casual and Pro; pictures to Kyle |

LESSONS-V2-RULES starts after LESSON-INSTRUCTOR-ANY-CAR merges (same file).
The `driving-lessons` switch stays on and the new lessons replace the old ones
in one release, with no second switch. LESSONS-V2-RULES removes the old
single-corner rows, the try 1 and try 2 stages, the three-in-a-row streak and
their tests.

### 14.11 Lines (Brian)

Ids `drive.radio.v2.<lesson>.<step>`. Lines never name times or prices; the
screen shows the numbers. One intro per lesson, one start line per step, one
line per kind of miss (late, early, too fast, slid, off the road), one pass
line per lesson. The old lines that no longer play are removed with their
files. Voice lines ship without Kyle listening first.

| Id | Words |
| --- | --- |
| `drive.radio.v2.corner.intro` | Welcome to the track. Brake while the car is straight, then release the brake as you turn. |
| `drive.radio.v2.line.intro` | Today we use the whole road. Start wide, touch the inside of each bend, then let the car run wide as you leave. |
| `drive.radio.v2.gears.intro` | Today you change gear yourself. Change up at the lights and change down while you brake. |
| `drive.radio.v2.snow.intro` | Snow gives your tyres less grip. Brake early and steer gently, and do your slowing before the ice. |
| `drive.radio.v2.shared.watch` | Watch my line and where I brake. This run is just to show you how. |
| `drive.radio.v2.corner.watch-late` | Watch what happens when I brake late. The tyres slide and the car runs wide. |
| `drive.radio.v2.shared.follow` | Follow my car and use the guides. This is practice, so nothing is scored. |
| `drive.radio.v2.shared.your-turn` | Your turn, with the guides on. Keep it clean, and hit every brake zone or beat my time. |
| `drive.radio.v2.shared.beat` | Now beat me with a clean run. The painted line is gone, but the brake zones and targets stay. |
| `drive.radio.v2.shared.late` | You braked late and left too little room to slow. Brake in the zone while the car is straight. |
| `drive.radio.v2.shared.early` | You braked early. Wait for the brake zone so you keep your speed along the straight. |
| `drive.radio.v2.shared.fast` | You carried too much speed into the corner. Slow while straight so the tyres have grip left to turn. |
| `drive.radio.v2.shared.slid` | I heard the tyres slide. Sliding tyres grip less, so slow before turning and keep it smooth. |
| `drive.radio.v2.shared.off` | You ran out of road. Slow before turning and keep the car on the road. |
| `drive.radio.v2.shared.slow` | You slowed too much in the corner. Use the target on screen to keep the car moving smoothly. |
| `drive.radio.v2.shared.lift` | This bend needs a lift of the accelerator. Leave the brakes alone and let the car settle. |
| `drive.radio.v2.shared.pace` | That run still needs to be quicker. Keep it clean and use the whole road. |
| `drive.radio.v2.shared.clean` | Clean on every corner. Same again, a little quicker. |
| `drive.radio.v2.corner.pass` | Well driven. You kept it clean and beat me, and you have earned your braking reward. |
| `drive.radio.v2.line.pass` | Well driven. You used the road and beat me, and you have earned your handling reward. |
| `drive.radio.v2.gears.pass` | Well driven. You kept the engine pulling and beat me, and you have earned your engine reward. |
| `drive.radio.v2.snow.pass` | Smooth and clean on snow, and quicker than me. Well driven, you have earned your tyre reward. |

### 14.12 Room to beat him (Claude, 27 October 2026, night)

The finishing pass measured the instructor against a clean run of his own
line at full pace, in all 14 cars. At his old fixed pace (92% Casual, 95%
Pro) that run beat him by only 0.5 to 2 s on Casual and by 0.0 to 1 s on
Pro; in the Jesko at Harbour on Pro the gap was 0.01 s. A gold mark (a
second faster) could not be earned there, and "Beat me" needed a perfect
run. Fast cars were the worst, because they spend more of the lesson at
full throttle, where his pace makes no difference.

- **The rule:** his time is at least 7% slower than the full-pace clean run
  on Casual and 4% on Pro, in your car. His pace starts at 92% (Casual) or
  95% (Pro) and drops until that holds, never below 78% or 85%. About 3 s of
  room on a 40 s Casual lesson, 1.6 s on Pro: beating him takes a tidy run,
  gold takes practice.
- His slower pace also sets the target speeds and brake points, so the
  targets are safe speeds, not the car's limit.
- **Woods braking moved:** its old section was the same seven corners as
  the Woods racing-line lesson. It now starts on Beaver Run, takes Beaver
  Kink and Beaver Hairpin (the two it shares), then Timber Straight, the
  longest straight in the game, into a hard stop for Devil's Chicane, then
  Lodge Bend and the Final Turn. Starting at Timber Straight was too short
  in the Jesko (under 30 s at 286 mph).
- Test: the every-car suite also checks the room on every row, car and
  setting.

### 14.13 More roads for the same four lessons (Claude, 28 October 2026, night)

Card LESSONS-MORE-ROADS. Each lesson now has a second place to practise on a
course the game already has; the board offers the choice as it does for the
Woods and Harbour rows. The rows use the same rules as the first ones (14.2,
14.3, 14.12). Times are the instructor's own, measured in the Falcone F42
(F) and the Koenigsegg Jesko (J), Casual then Pro.

| Lesson | Course | Corners | F Casual | F Pro | J Casual | J Pro |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Braking | Ardennes Forest | 7 | 64.4 s | 62.0 s | 49.6 s | 48.1 s |
| 2 Racing line | Ardennes Forest | 7 | 54.3 s | 52.9 s | 45.3 s | 43.9 s |
| 3 Gearbox | Summit Run | 4 | 45.2 s | 43.9 s | 35.6 s | 34.5 s |
| 4 Snow | Summit Run | 3 | 49.7 s | 48.3 s | 40.8 s | 39.5 s |

- **Braking at Ardennes** starts at the top of Kestrel Straight (1 km long,
  282 mph in the Jesko) and brakes for Les Combes, the hardest stop on the
  course, then the Combes chicane, Malmedy, the Riverside hairpin, Woodland
  Left and the Fagnes chicane. It shares no corner with Woods or Panorama.
- **Racing line at Ardennes** is the long flowing stretch from Long Left to
  Whitewood. Its two fast sweepers (Woodcutter, Whitewood) are driven near
  flat out; the slow ones teach the whole-road line. Eau Rouge was tried
  first and set aside: Wall Crest throws the Jesko 5 m into the air at 167
  mph, so the instructor runs off the road, and the line follower has no
  rule for a jump. A later card can add a speed rule for crests.
- **Gearbox at Summit Run** is a slow hairpin (Picnic Hairpin), a climb and a
  bend, then the next hairpin (Engineer's Hairpin) and its bend: the slow
  corner then the long climb that card asked for. Starts at 30 mph in 2nd as
  the other gearbox rows do.
- **Snow at Summit Run** is three long bends on the snow after the Glacier
  Hairpin, with a 20 m ice patch on the straight between the first two. The
  winter run is 2 to 4 s faster than the summer run. The hairpins themselves
  (Glacier Hairpin, Devil's Elbow, Last Breath) are too tight for the lesson:
  they are 15 to 16 m radius on a 12 m road, and on snow the Falcone's
  smallest turn, at the instructor's safety margin, is about 23 m, so it leaves
  the road however the line is drawn.
- **Names:** the track script leaves some of Summit Run's bends without a
  name. The lesson file gives them lesson names by the metre where each bend
  begins (`LESSON_TURN_NAMES`: Picnic Bend, Engineer Bend, Whiteout Bend,
  Gallery Bend 1 and 2). The course itself is unchanged.
- No per-course tuning was needed: Ardennes Forest and Summit Run use the
  default clearances and margins.

