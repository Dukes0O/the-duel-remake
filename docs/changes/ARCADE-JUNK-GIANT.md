# ARCADE-JUNK-GIANT: Junk Giant, the arcade's second game

Status: ready to merge. Round 5 plus the fix for the laptop's `arcade-games` failure ("junk-giant: 60 frames a second
while playing", too short a span): the game now says `ready` sooner, so the scene's 9 seconds of play are sampled
(a13f4e0b4; see "After round 5" below). The scene is unchanged. The laptop's headed `arcade-games` run is the one
check this cloud container cannot make (it draws in software at about 5 frames a second); every other check passes
here. The look judge's round-5 verdict stands: nothing drawn changed.

It goes in behind `arcade-preview`: its cabinet stands only in Preview until Claude has played a go of it and Kyle and
Gratian have tried it.

Built by Claude (cloud), 9 December 2026, on `cloud/ARCADE-JUNK-GIANT`, from `origin/integration/wasteland`, in three
slices, each pushed with a look sheet, then a fourth round in live 3D after Kyle saw round 3. The design is on the card, `docs/board/cards/ARCADE-JUNK-GIANT.md` (the
director's rewrite after Kyle's words, then my "Design details" and "Big Henny's moves, as built"); the questions and my
picks are in `docs/board/questions/ARCADE-JUNK-GIANT.md`.

## After round 5: a quicker start, so the frame-rate check sees ten seconds of play

Round 5 was dropped from batch 10 and reverted on integration (41fd3cd08): on the laptop, headless and headed, the
`arcade-games` scene failed with "junk-giant: 60 frames a second while playing". The frame rate was fine; the span was
short. The scene times play from the moment the cabinet hears `ready` to 10.5 seconds after Space, and needs 9 seconds
of it, so a game must say `ready` within about a second and a half of Space. Junk Giant was slower than that.

Where the time went, timed in this container's software Chromium with the game alone in a tab (`ready` at 2.3 s): the
first day's models load and parse in about 0.45 s; the warm-up compiled 20 shaders; then the first picture compiled 28
more, taking over half a second, before `ready` could go. Twenty of those 28 were the warm-up's own shaders compiled
again: three.js sets the street's clipping plane (the plane falling buildings sink through) only when it renders, not
when it compiles, so every shader the warm-up built was the wrong one and was built again on the first picture.

The fix (`scene.js`, `main.js`), with nothing drawn changed and the scene untouched:

- the warm-up first renders an empty scene once, so the clipping plane is in place, and only then compiles: 27 shaders
  are built before the go opens and the first picture builds only its 5 shadow shaders, 32 in all where it was 53;
- the page makes its first go while it loads and hands it to `prepare`, so the opening day's buildings, place and
  camera are put up and compiled with everything else (in parallel on the graphics card's own threads where the card
  can, as the laptop's can), and the go opens on that same day.

Alone in a tab here, `ready` now comes at about 2.1 s instead of 2.3 s; most of what is left here is the software
renderer drawing the first frames, which a graphics card does in milliseconds. The shaders were the laptop's cost:
there each one is compiled by the graphics driver, and 21 fewer, compiled in parallel, is the larger part of the
saving. **The laptop must run `arcade-games` headed** (`node tools/run-browser-scenarios.mjs --scenarios arcade-games
--headed`) before this merges; if the span is still under 9 seconds, the next step is to load the helicopter, the hen
and the crew bodies after `ready` and compile them in the background, which this round did not need to risk.

The branch also brings round 5 back (it reverts integration's revert), so it merges as round 5 plus this fix.

Checks on the branch with integration 9851afdb8 merged in: `test-arcade-junk-giant` 174, `test-arcade-games` 449,
`test-arcade-cabinet` 326; the lane (`run-tests --tier lane --since origin/integration/wasteland`) 26 passed and 2
failed, neither from this branch: `test-full-check` needs `pwsh`, which this container lacks, and `test-repo-hygiene`
fails on integration 9851afdb8 itself (`docs/changes/QA-AUDIO-BASELINE-CONTROL.md` has no active card since its card
was closed). The four guards pass (`core` 804, `test-replays` 306, `test-combat-replays`, `test-world-composition`
65), and `npm run build` passes. Left to the night: `test-arena-shove` (picked by the arcade scene's path).

## Round 5: the look judge's six fixes

The look judge passed round 4's full-window 3D, the towers, the buildings' height, Big Henny and her peck and the crisp
words, and sent six fixes; they are on the card ("Round 5: the look judge's list") with the design settled before
building. The rules do not change.

- **The Giant reads as a giant at the play camera** (`monsters.js`). He is rebuilt from fewer, bigger pieces, 75 meshes
  against 100, in one clear outline: a bucket head with two ember eyes that glow (each has a light halo that always
  faces the camera, so the eyes show from the play camera, and hides behind his head when he turns away), big tyre
  shoulders set wider than the barrel chest, thick arms hanging at his sides to engine-block fists with fins and piston
  knuckles, and girder legs set apart. The car door, the plank nailed across and the exhaust stack are gone; nothing
  sticks out at an odd angle. He keeps the Town's rusted steel, tin, red oxide and iron, and stands 64 points tall as
  before. He turns well towards the camera on the street, and on a wall he faces it at three quarters with his back to
  the building, both arms raised out to the sides gripping above in turn as he climbs (`GIANT_TURN`); when he punches,
  his chest turns back into the punch so the fist drives along the street at the window.
- **The hit is a short red blink** for both monsters: two or three red blinks for each hit (a hit hurts for 0.3 s). A
  blink tints each part's own colour red, so the rust, the tin and the feathers still show through it, and shows them
  plainly between blinks; a dimmer blink while struck-proof. Round 4's pale glow over every part, which made the Giant
  look like a wooden doll, is gone (a red glow, tried first, flattened him into a red shape the same way).
- **The continue box never covers the day's count** (`hud.js`): while the count shows it sits below it. The rules
  suite now draws the words on a stand-in canvas at four window sizes and checks both continue boxes clear of the
  count and inside the window; round 4's words fail that check.
- **People and the things in windows are big enough to aim at** (`scene.js`): people on the street are about a fifth
  of the Giant's height (round 4: about a ninth); people in the windows are as big as a window lets them be, their
  head and shoulders filling it from just behind the glass; the food and harmful things in windows are a quarter
  larger. Every one has a light outline (each piece drawn again a little larger, back faces only, in one light colour;
  a body's outline bends with its skeleton), so a player picks it out against the walls.
- **The helicopter reads as an attacker**: drawn at 1.6 times round 4's size, a little longer than its hit box, and
  turned three quarters to the camera so its cabin and rotor show, not a thin side view. It keeps its depth, so it
  stays where its hit box is against the monsters' punches.
- **The mesas and the ground have grain** (`textures.js`): layered rock with grain and cracks on the mesas, and dust,
  pebbles and two worn tyre tracks running along the street on the dirt, drawn in code and tinted by each place's
  colours.

What each picture costs to draw is about round 4's: the same draw calls within a tenth (the Giant's fewer pieces offset
the outlines) and up to a fifth more triangles.

## Round 4: live 3D at the window's full size (Kyle: "we're not playing a screen on a screen")

Kyle's words on round 3: the pixel art was too blocky, the buildings too small beside the chicken, the game should be
playable full screen, and he had asked for something closer to the 2018 game than the 1987 one. Round 4 throws the
320 by 200 picture away. `rules.js` stays the rules; only sizes changed, and the suite's numbers moved with them.

**The picture** is Three.js, drawn at the window's own size and pixel ratio: no fixed screen, nothing scaled up. The camera
looks along the street from the side with a little depth (the buildings' sides and roofs show, the backdrop sits behind),
framed each day to the field and its tallest building. The words (scores, health bars, banners, the count, the continue)
are a crisp overlay canvas at the window's size (`hud.js`).

- `scene.js`: the town. The street, kerb and road; Tin Town's own homes in a row behind; further back its stacks piled
  into a skyline; beyond that each place's own landmark from The Duel's models (Tin Town's town hall and forge, the dead
  mall, Ratchet's wall with its scaffold and car hulks, the boneyard's plane wrecks); the Scablands' mesas in the haze and
  a sky for each place. Cars (the Rattler, Scarab, Ash raider buggy), the Longhaul as the crane-truck, our crew walking
  and sprinting with their own walk clips, guards, workers and squatters in the windows, and the Kestrel with its rotors
  turning. A backdrop is baked into one mesh per material, so it costs a handful of draw calls.
- `towers.js`: each building is stacked from storeys clad in the Town's own materials (galvanised tin, rusted steel, red
  oxide, container white, plank), with slabs, corner posts, a roof and a crown from `homes.glb`, a shop storey at the
  street with a shutter, awning and sign, and rooms behind the glass. A window's glass cracks on the first punch and
  bursts into shards on the second; the hole is torn, with a bent bar, and holes run into each other as they spread. At
  two fifths holed the building shakes, cracks, and sinks into its own dust, leaving a heap.
- `monsters.js`: both monsters in 3D. The Junk Giant is scrap: oil-drum boots, girder legs on a gear at the hips, a
  dented barrel chest with bands, a radiator grille and a car door, tyre shoulders, plated arms, engine-block fists, a
  spring neck and a bucket head with ember eyes and a toothed jaw. Big Henny is a big feathered comic hen (instanced
  feathers over an egg-shaped body, comb, wattles, round eyes, yellow legs): her peck winds up, darts and bobs back, she
  bobs her head as she walks and flaps and flutters. Both stagger and flicker when hit.
- `effects.js`: shards, chunks, dust, sparks, feathers and blasts, as instanced billboards.
- `assets.js`: loads The Duel's own files from `/assets/` (served from `public/assets`, as the game's server already
  serves them; docs/ARCADE.md allows this) and merges each model into one mesh per material. What the first day needs
  loads before the go opens; the four landmarks follow while day 1 plays. No code comes from `src/`.
- `textures.js`: the rooms, glass, cracks, dust, sparks, feathers and sky, drawn into canvases at start.
- `arcade/kit/page.js`: a game page may now ask for `fill: true` with a `prepare` promise, so the kit runs its clock and
  keys without a 2D screen and waits for the game's files before the first step. Hold the Wall's way is unchanged.
- Gone: `screen.js`, `art/atlas.js` and `tools/arcade-sprites-junk-giant.mjs` (the sprites); the beeps moved to
  `sounds.js`.

**Sizes** (`rules.js`, card updated). The field is 320 by 260 points, a point a quarter metre. A short building is about
twice a monster's height and a tall one about three times (11 to 17 rows; 6 to 11 before), 3 or 4 windows across, spread
along the street with up to 48 points between them. The taller buildings make a day about a fifth longer, so the
attackers' gaps are 1.2 times round 3's (`STRETCH`), climbing is 48 a second (36), and the bar drains 1.0 a second
(1.05); guards measure their reach straight, across and up the tall faces. The scripted player still reaches day 3 on 35
to 65 of 100 seeds (57 now); the suite checks the new heights against the monster.

**Frame time.** Measured in this cloud container, which has no graphics card: Chromium draws WebGL there in software
(SwiftShader), so these numbers show the page's own costs and its hitches, never the laptop's frame rate
(docs/ART_LINE.md says the same of software pictures). I timed the built page (`npm run build`) at 1280 by 800, the
scene's size, around each animation frame (the kit's steps and the scene's draw), from the moment the cabinet hears
`ready` while a scripted player sweeps and punches.

- What a frame asks of the graphics card, from `tools/junk-giant-look.mjs` at 1920 by 1080: 141 to 305 draw calls and
  193,000 to 333,000 triangles. The backdrop is baked into one mesh per material; feathers, glass, shards and dust are
  instanced.
- The game holds its own frame time. When frames come slower than about 19 ms for a second and a half it draws at a
  lower resolution, down to two thirds; if they are still slow there, the shadows are drawn at half the detail and every
  other frame. When frames come quickly again the resolution climbs back.
- Hitches found and removed by profiling the first ten seconds of play: every shader the go needs (cars, the truck, the
  Kestrel, the crew, the food and harms, the flying bits) is now compiled while the page prepares, before `ready`;
  Tin Town's town hall and forge load with the first files; a later place's landmark that arrives during play is put
  into the backdrop at the next banner or count, never mid-play; and the shadow fallback builds no shader again (turning
  shadows off did, for 328 ms).
- In software: the game's own work is 4 ms per frame at the median; at the 95th percentile it is 23 ms in the first ten
  seconds (each resolution step reallocates the canvas, 17 to 40 ms in software) and 13.6 ms once settled; the frame
  rate is 5 to 6 a second.
- So the `arcade-games` scene cannot pass here: it stops on Junk Giant at 3.2 frames a second (its gate is 55), and with
  that one gate set aside in a scratch copy (not committed) at 41 ms of work at the 95th percentile, before the hitch
  fixes above. Its gates are left exactly as they are. The verdict is the laptop's, on its own graphics card:

```bash
node tools/browser-harness.mjs scenario arcade-games --headed
```

  and then Kyle's eyes on Performance.

The look sheet is `docs/board/looks/arcade-junk-giant/round-4.jpg` (eight moments: the city with both monsters, a building
coming down, Big Henny eating, a helicopter, the count, the continue, and a close view of each monster), drawn by
`tools/junk-giant-look.mjs` with the game's own scene and words at 1920 by 1080 and shrunk to half on the sheet; the
full-size frames are written beside the sheet when the tool runs.

## What was built (rounds 1 to 3)

The game is `arcade/games/junk-giant/`: a pure `rules.js` (no `document`, `window`, `three`, storage or frame timers),
`screen.js` (pictures and beeps), `main.js` and `index.html`, and `art/` (the sprite sheet and its atlas). It imports
nothing from `src/`. Two monsters climb and punch the buildings of a city: the Junk Giant (player 1) and Big Henny
(player 2, who drops in by pressing any of her keys). Windows break in two punches (three for steel); at two fifths holed a
building shakes for a second and falls; people and food in the windows are eaten to heal the bar, harms hurt; guards,
trucks and helicopters fire back; monsters can punch each other; at nothing a monster shrinks and its player has 9.9
seconds to continue; a day ends when every building is down, with a count, and every fourth day is a bonus day of food.
Big Henny pecks, flaps and flutters. Player 1: arrows or WASD, Space punches, F jumps. Player 2: I, J, K, L, U, O.

The pictures are drawn on a 320 by 200 screen. The buildings, windows, what shows in them and the two monsters are code
shapes; the cars, trucks, people in the street, the helicopter and the far haze of shells are sprites rendered from The
Duel's own models by `tools/arcade-sprites-junk-giant.mjs` (the Rattler, Scarab, Ash raider buggy, Bully, Longhaul, four
crew, the Kestrel, the town's home blocks, forge and motor pool) into `art/atlas.js`, which carries the sheet as a data
address so the repository holds no raw image. Round 3 (the director's changes): the Junk Giant is broad and heavy, Big
Henny's peck is a wind-up, a dart with a spark and a bob back, with a person held in her beak after a bite, and the
people in the street are lighter with a pale outline. Two picture-only fields on the monster (`peck`, `held`) drive it.

The cabinet changed, in `src/` and the kit (the part that touches scrap):

- `arcade/kit/cabinet-link.js`: `score` and `over` take an optional second score; `askContinue(player)` sends
  `{arcade: 'continue', player}`; the page hears `continued`.
- `src/arcade/cabinet-rule.js`: `continueChoice(go, count, price)` (the id `arcade/continue/<go>/<n>`, the price once),
  `MOST_CONTINUES` (20), `withSecond` (a second player's row on a board that holds the first's).
- `src/world/open/parts/arcade.js`: `continueCabinetGo` takes the price by the land's own scrap effect, directly on the
  outing's world (the land stands still while the launcher is up). Only a go that has begun may continue, never with too
  little scrap (nothing is taken), never more than 20 times; a continue is never given back.
- `src/game.js` and `src/story/talk-view.js` carry the ask from the launcher to that function and the answer back.
- `src/arcade/cabinet-screen.js` and `cabinet-draw.js`: the launcher answers `continue`, keeps the second score, puts the
  first player's row on at once and asks the second player for their initials (phase `second`) when their score earns a
  place; Escape on that screen keeps their row as typed.
- `docs/ARCADE.md` records both messages.
- `arcade/registry.js`: the cabinet, `reach: 'preview'`, 15 scrap a go and the same to continue, in the forge shed (the
  card names another building, but Bess's wash shed cannot hold a cabinet: see the questions file).

## The independent review (money)

The continue takes scrap through the cabinet, so a fresh reviewer who was given the diff and not my conclusions read
`3d3894de2` (the cabinet's continue and second row) with the suites. It traced the scrap path (a double take, too little
scrap, a go that has not begun, an ended outing, a wrong refund by `withUnplayedScrap`, the id against `storyId` and the
journal's folding, the land's state) and found no bug that takes scrap wrongly or breaks a save; the cap of 20 holds in the
journal and in the launcher. It found four small launcher faults, none touching money, all fixed here and tested:
mashing fire skipped the second player's initials (now fire is ignored for a second on that screen); Escape during the go
dropped the second player's row (now put on as AAA); a `continue` outside play got no answer (now answered no); an `over`
without `second` after a `score` with one lost it (now kept). One is left and documented: if the outing ends while the
second player's initials screen is up, only the first player's row is kept.

## Checks

- `tools/test-arcade-junk-giant.mjs` (174 checks after round 5, which added the continue box clear of the day's count
  panel at four window sizes; 170 after round 4, which added the short building at about twice a
  monster's height, the tall one at about three times, and the tallest day fitting the field; no check was loosened, and
  the day-3 band is still 35 to 65 of 100, 57 now): determinism, climbing, windows, buildings falling, eating,
  harms, street walkers and cars, health and drain, the bonus day, shrinking and continues, two players, guards, trucks,
  helicopters, days, Big Henny's moves, and the scripted player (`tools/junk-giant-bot.mjs`): it reaches day 3 on 35 to
  65 of 100 fresh seeds, a monster left alone is out inside three minutes, and a sweeper with punch held scores
  within a minute and is alive at 25 seconds.
- `tools/test-arcade-cabinet.mjs` section 16 (new; 439 checks in all now): the continue's id and price, the ask through the game's own talk
  handler (before the go begins, too little scrap, a stale screen, a pause, the cap), the launcher's answers, the two
  rows and the second player's initials, and the link's messages.
- `tools/test-arcade-games.mjs` (contract and placement, 433 checks) passes for both games. The browser scene
  `arcade-games` passed for both in rounds 1 to 3; in round 4 it passes for Hold the Wall and fails here on Junk Giant's
  frame rate in software (see "Frame time"). Round 4 changed the scene in two ways: its watch on `fetch` lets through only this server's own `/assets/`
  files (the game's models), and it takes its pause picture from a WebGL canvas by copying it in a frame callback.

## Guards and what failed in the lane

On round 5's tree with current `integration/wasteland` merged in (6c491a1cc, a clean merge), the lane run passed 28
suites and failed one: `src/test.js` (core), `test-replays`, `test-combat-replays`, `test-world-composition`,
`test-arcade-games`, `test-arcade-cabinet`, `test-arcade-junk-giant` (174 checks, round 5's continue-box section
included) and `test-review-evidence` (round 5's sheet at 484 KB) pass, and `npm run build` builds. The one failure is
`tools/test-full-check.mjs`, which needs `pwsh`, not in this cloud container. The `arcade-games` browser scene's frame-rate
gate for Junk Giant still needs the laptop's headed run.

On round 4's tree with current `integration/wasteland` merged in again (66c14bbcd, which by then held Junk Giant round 3;
the merge's one conflict was a blank comment line in `src/arcade/cabinet-screen.js`), the lane run passed 43 suites,
among them `src/test.js` (core), `test-replays`, `test-combat-replays`, `test-world-composition`, `test-arcade-games`,
`test-arcade-cabinet`, `test-arcade-junk-giant` and `test-walk-solids`, and `npm run build` builds. Two failed:
`tools/test-full-check.mjs` needs `pwsh`, which this cloud container does not have; and `tools/test-review-evidence.mjs`,
which integration now uses to hold every round sheet to 500 KB, failed on round 4's 560 KB sheet. The sheet is
re-encoded at 477 KB and that suite passes on its own.

## What differs from the card

- Numbers tuned after the scripted player's runs (card updated): the bar drains 1.0 a second (1.05 in rounds 1 to 3); a guard's shot costs 6, a
  truck's shell 11, a helicopter's burst 7; guards are 3 plus the day's number, up to 9.
- The cabinet stands in the forge shed, not Bess's wash shed.
- The slice 1 page answers a continue itself when opened alone in a tab; inside the cabinet it asks and waits 1.5 seconds.

## Left for the board

- A hand drive of the whole cabinet path with scrap (ask a continue in the real land; the suite drives the same code
  through the talk handler and a stand-in page).
- The laptop's headed run of the `arcade-games` scene (Junk Giant's frame rate on a real graphics card) before it merges.
- Kyle's eyes on round 4 in motion on the laptop: the peck's timing, a building's sink, the shards and dust, and the
  frame time on the laptop's own graphics with Performance set (measured here only in software; see "Frame time").
- The round-4 sheet was 560 KB; current integration's `test-review-evidence` now holds every round sheet to 500 KB, so it
  is re-encoded at 477 KB (a little softer in the windows). Round 5's sheet has twelve pictures three across at 0.4 of
  full size within the 500 KB; each picture is also written at full size when the tool runs (sent with the hand back).
- Round 5, Kyle's eyes in motion: the red blink's strength and speed, and the people's outlines against the walls.
