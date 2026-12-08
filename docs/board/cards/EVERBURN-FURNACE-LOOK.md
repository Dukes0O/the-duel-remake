# EVERBURN-FURNACE-LOOK

## Change note, round 4 (Claude, 8 December 2026)

**Decisions taken on the way, and why.** Each follows the card and `docs/board/decisions.md` (gritty, never toy-like;
drawn in code first); nothing here waits for Kyle.

- The battle's furnace comes out with its rear door hurt (`hurtAtStart`: shields off and the door scorched, drawing only).
  That door keeps its door. It still shuts, glows and is hit like the others, so it hangs open only after the hit that
  breaks it, and that hit throws no shields because they were already gone. A door hanging open from the start would tell
  the player it was finished before it had glowed.
- The thrown shields come off a dull cherry red, cool to iron in 3 s, and come to rest propped on an edge. In the
  furnace's own dark photo they were lost against the black smoke from 30 m; lying flat, they were a line one pixel tall
  from the chasing car. A brighter red read as painted panels.
- The throw is pictured with the furnace moving at 11 m/s, because in a stopped game the shields fly straight out
  sideways, which never happens in play.

**What changed.**

- `src/world/furnace-fight-look.js` (new), wired in by `src/world/scablands-scene.js`, all drawn in code:
  - The stoked door: coals catch behind its bars and orange smoke leaks out past its side of the body, warmer through
    the stoke.
  - The glowing door: fire bursts out past the side of the body and lights the road wider; the door lights are deep
    orange fire behind the bars, not white.
  - A hit: sparks and a gust of black smoke burst out of the door; its two shields fly off that side, tumble and land on
    the road behind the furnace with a puff of dust, and lie there as the furnace drives on.
  - A broken door hangs off its top hinge, swung out past the body, with a dull red fire in the hole and black smoke
    pouring out and streaming back.
  - The wreck: all three doors hang open and smoke; the body sits low and leans on a broken axle.
  - The shields are matched to their door by where their shape stands, so the first hit takes both left shields. Before,
    it took the front shield off each flank: the photo-carved model stores every part at its middle.
  - Night 5's furnace with its doors open is untouched: none of this is drawn while its doors stand open.
- `tools/scenarios/look-furnace-chase.mjs` (new): the battle on the Boneyard road, the game stopped and the furnace posed,
  pictured from the game's own chase camera 30 m behind and from 13 m on four sides. The throw is filmed frame by frame on
  a clock the scenario sets. Its area is listed in `tools/run-browser-scenarios.mjs`.
- `tools/test-scablands-scene.mjs`: the stand-in shields now stand where the real ones do, the right flank's armour first,
  and two checks are added: the first hit takes the two shields off the left flank, and throws those two off the furnace.
  No check is changed or loosened.
- `docs/ART_LINE.md`: six new faults under "Pieces thrown off a moving machine" (rule 21).

**The pictures.** `docs/board/looks/everburn-furnace/round-4.jpg`, with `round-4-review.md`: the game before and after,
from the chasing car at 30 m and from 13 m. From the car, each broken door now hangs out like a wing with black smoke on
its side, and the wreck has all three hanging; before, one hit, two hits and the wreck looked almost the same from behind.
The glowing door's fire stands further out past its side than round 3's thin tongue, and the stoked side leaks an
orange plume of its own out past the body. Two filmed pictures show the first hit at 0.3 s (both shields in the air beside the left flank)
and at 1.5 s (both on the road, 11 and 14 m behind the furnace). From 13 m: the stoked door's coals, the doors, the
dull red holes and the thrown shields.

**What passed.** `node tools/test-scablands-scene.mjs`, with its two new checks. The lane tier with `test-old-smoke`,
`test-field-battle` and `test-arena-shove` added: 61 of 62 suites pass, the four guards among them (`core`,
`test-replays`, `test-combat-replays`, `test-world-composition`); `test-full-check` fails here only because this cloud has
no PowerShell. `npm run build`. Browser: `look-furnace-chase` (23 pictures) and `look-furnace-open` (Night 5's open
furnace, unchanged) pass. `field-battle` and `story-night-5` run out of time on this cloud at the same early steps with
and without round 4 (the battle waits 60 s for the yard, and software drawing takes longer), so they did not reach the
furnace here. The card's own `everburn-well` check no longer exists under that name. With the current `integration/wasteland` merged in
(8 December), the four guards, `test-scablands-scene`, `test-browser-scenarios`, the two tidiness suites, the build and
`look-furnace-chase` pass again. No frame check (rule 9).

**Left for the laptop.** A look on the real screen (every picture here was drawn in software); a hand drive of the
battle; the browser checks `field-battle` and `story-night-5`, which time out on this cloud; the three suites this cloud
cannot run (`test-convoy-tanker-art` needs the art library, `test-first-person-polish` needs Blender, `test-full-check`
needs PowerShell); a frame check before the story goes live (rule 9). When the card
closes, `look-furnace-chase` joins the picture-only scenarios in `tools/run-browser-scenarios.mjs`.

Found by Claude on 10 November 2026, on the first look at Old Smoke's furnace after EVERBURN-WELL-ART let it be drawn.

Old Smoke's furnace is the boss of the Everburn story. In the chase it reads as a near-black box about 4 m tall with a row of
orange cones standing out of one end. A player cannot tell the three doors apart, cannot see which door glows, and sees no
change when plates fall after a hit. The chase tells the player to "hit a door while it glows", so the picture has to carry that.

## What the player must be able to read at 30 m, from a moving car

1. Which way the furnace faces, and where its left, right and rear doors are.
2. Which door is being stoked (smoke turning orange) and which door glows (bright, unmistakable, on that side only).
3. Damage: after each hit two plates are gone and the furnace looks more broken; after three it is a wreck.
4. That it is a furnace on wheels built from scrap: firebox, chimney, boiler, wheels or tracks. Gritty, never toy-like.

## Settled so far (Claude)

- First find out why it is black: the model's own colours, the tint in `tintArt`, or the light. Fix the cause before any new art.
- The flame cones at the mouth are stand-ins added in code (`addFurnaceFire`); replace them with fire that sits inside the
  mouth and doors.
- This card is also one of the pieces for the art route test Kyle asked for (Claude builds in one or two turns, against Claude
  designs and a cheaper model builds); scores go in `docs/ART_LINE.md`.
- Six art rounds at most (SPEC 0.11).

## Round 1 (Claude, 10 November 2026)

Sheet: `docs/board/looks/everburn-furnace/round-1.jpg`. Two causes found and fixed in `tools/blender/scablands-vehicles.py`
(both now in `docs/ART_LINE.md`): the model carried no colours, and it was exported standing on its nose. The door lights
are about twice as large. All three vehicles in the file (the furnace, Big Bess, the thief buggy) are rebuilt.

- Reads now: which way it faces, the glowing door (three bright vents on that side only), plates gone after hits.
- Still wrong: the body is close to black on its shaded side; the shape is boxes; the flame cones stand between the cab and
  the boiler; the rear door's vents are small. Smoke turning orange was not judged (the camera was below it).
- Next round: lighter soot and rust with a worn ochre boiler, fire inside the mouth and doors in place of the cones, and the
  view from the chasing car at 30 m. Consider the photo and carve method of the art line for the body.

## Round 2 (Claude, 10 November 2026)

Sheet: `docs/board/looks/everburn-furnace/round-2.jpg`, note `round-2-review.md`.

- The near-black body had a third cause, in the game: `tintArt` darkened a shared material once for every part that
  used it. Fixed, with a test; it also lightens the well's buildings, the Dead Mall and the Boneyard.
- New shape (firebox, banded drum, barred fire doors on both flanks and the rear, steam dome, taller chimney, ram),
  the first reviewed colours a little darker, fire over the glowing door in place of the cones, plates that fall by
  side: left pair, right pair, rear corner shields.
- At 30 m the facing, the doors, the stoke (orange smoke) and the glowing door all read.
- **Kyle's verdict, 10 November: "this art looks toy like."** Not accepted as the look. The model stays in as the
  working piece so the chase can be driven by hand.
- **Round 3 changes the method** (two rounds of box art, and Kyle's rule is gritty, never toy-like): build the furnace
  from photos with the art line's kits, with `rail-trains.py` (the steam engine) as the example. The part names the
  game reads stay the same: the nine door lights, the six plates, the root's name.

### Round 3 photo requests (Claude)

Claude's session has no image tool; Codex's built-in one makes these, one call per view (ART_LINE, "Photos and
masks"). Keep them in `tools/blender/references/scablands/` as `old-smoke-side.jpg`, `-front.jpg`,
`-rear.jpg`, `-top.jpg`, credited in that folder's `CREDITS.md`. Every request starts with the same description:

> A photograph of one original post-apocalyptic vehicle: a heavy six-wheeled scrap truck, about 8 m long, 4 m wide
> and 5 m tall without its chimney, carrying a riveted steam-boiler furnace behind a small armoured cab. A dark iron
> firebox with one wide barred fire door in the middle of each flank and one across the rear; a horizontal banded
> boiler drum on top; a steam dome; one tall crooked chimney behind the cab; a scrap ram across the front. Thick soot
> above every door, heat-blued and rust-streaked plate, dented faded ochre armour skirts over the wheels, weld beads,
> chains, patched plates. Fire doors shut and dark. Flat overcast light, plain pale grey studio background, even pale
> floor, no people, no logos, no text. Dead-on orthographic view, no perspective, the whole vehicle in frame.

Then one of: "Exact left side elevation, front of the vehicle at the left of the picture." "Exact front elevation."
"Exact rear elevation." "Exact plan view from straight above, front of the vehicle at the top of the picture."
Check each picture is one view of the same vehicle before carving; regenerate any that is not.

## Round 3 (Claude, 11 November 2026)

Sheet: `docs/board/looks/everburn-furnace/round-3.jpg`, note `round-3-review.md`.

- Kyle, 11 November: put effort into what code can draw, not into model files that fall short.
- The fire, smoke, sparks, firelight, ground shade and scorch marks are now drawn by the game
  (`src/world/scrap-look.js`). The same file draws rust, runs and grain over plain-coloured parts.
- The furnace's body is carved from Codex's four photos (`tools/blender/old-smoke-photo.py`, model
  `old-smoke.glb`). The box furnace is removed from `scablands-vehicles.py` and from `vehicles.glb`.
- Claude's pick is the photo body with the code-drawn fire. Kyle has the sheet.
- Left for a later round if Kyle wants it: shields with real shape, a true overhead photo, damage that shows from
  behind. Before the story goes live: the frame check, because the drawn effects cost graphics time.

## Big Bess, the second machine made the same way (11 November 2026)

Sheet: `docs/board/looks/big-bess/round-1.jpg`, note `round-1-review.md` beside it.

- Codex's image tool made four photos; a Sonnet helper carved the truck (`tools/blender/big-bess-photo.py`,
  `big-bess.glb`); a second helper drew her in the game. Claude judged each step and tuned the dust.
- Job 4's escort is drawn as the real truck (`renderCar:false` on the big-bess actor; the Scablands scene draws
  her). Both trucks' wheels turn with distance, both throw road dust, and Bess has exhaust from her stack.
- `scablands-vehicles.py` and `vehicles.glb` are removed. The thief buggy that was in that file was never drawn by
  the game; job 3's thief is still drawn as a stand-in rally car, which is the next piece for this method.
- No existing test assertion changed. New checks: her rig's place in and out of a job, her heading, no stand-in car,
  wheels turning by distance, dust only while moving.

## Round 4 design (Claude, 8 December 2026, settled before code)

Pictures first: a new scenario, `look-furnace-chase`, reaches the battle on the Boneyard road, stops the game and poses the
furnace (idle, a door stoked, each door glowing, one hit, two hits, the wreck). It pictures each pose from the chasing car's
own camera 30 m behind, and from 13 m on four sides. What the pictures of 8 December show from the chasing car:

- The stoke reads as orange smoke, but nothing says which door is coming.
- The rear door's glow reads. A glowing left or right door shows only as a thin tongue at the edge of the body, and a line of
  light on the road seen edge-on.
- One hit and two hits change nothing that a chaser can see. From the side, the first hit takes the front shield off each
  flank and leaves the left door's rear shield on: the game matches a shield to its door by the part's place, and the round 3
  model stores every shield at the model's middle.
- The wreck looks like the furnace at rest with a scorch on the rear door.
- The door lights glow white, like windows, not like fire behind bars.

So round 4 draws, in code (a new file, `src/world/furnace-fight-look.js`, wired in by the Scablands scene):

1. **Shields by side.** A shield is matched to its door by where its shape stands. The first hit takes both left shields, the
   second both right shields, the third the two rear corners.
2. **Shields thrown off.** When a door breaks, its two shields fly out from that side, tumble, land on the road and lie there
   as the furnace drives on, so the chasing car passes them. A burst of sparks and black smoke comes out of the door at the
   hit. A furnace that comes out already hurt, or a wreck, shows its shields already gone, with none thrown.
3. **A broken door hangs open.** The iron door hangs off one hinge, swung out from the body so that it stands past the
   furnace's outline from behind. A dull red fire shows in the hole, and black smoke pours out of it and streams back.
4. **The glowing door from behind.** Fire bursts out of the door and stands out past the body's side; a haze of firelight
   hangs round that door; the light on the road is wider. The fire is the furnace's own deep orange flame (the one Night 5's
   open furnace uses), not white. The light behind the bars moves like coals and flame.
5. **The stoked door.** Through the stoke the coming door warms to a dull red behind its bars and leaks orange smoke, so the
   player sees which side to go to before it glows. It is never as bright as a glowing door.
6. **The wreck.** All three doors hang open and smoke; the wreck sits low on one side, on a broken axle.

Night 5's furnace with its doors open (`furnace-open-look.js`) is left as it is: none of the above is drawn while its doors
stand open. The checks: the card's own (`test-scablands-scene`, with a check that the first hit takes the left shields),
the four guards, the build, and the new scenario's pictures judged at the chase camera.

**Changed assertions in round 3, reviewed by Claude (rule 18).** `tools/test-scablands-scene.mjs`: eight art files
load instead of seven (the furnace has its own file); the smoke starts over the new chimney (16 m and 1.1 m from the
well's centre in place of 19.77 and 0.93). Both follow the new model; nothing is loosened.

**Changed assertion, reviewed by Claude (rule 18).** `tools/test-scablands-scene.mjs` no longer checks that fire stands
at the furnace's front face, because the stand-in cones there are removed. It now checks more: two tongues of fire
per door, placed over the left, right and rear doors, hidden outside the chase and during the stoke, and shown only
over the door that glows. Nothing is loosened.

## Checks

- Browser check `everburn-well` still passes.
- Look (Claude): four sides at 13 m and one view from the chasing car at 30 m, for idle, stoke, glow, one hit and two hits;
  one comparison sheet under `docs/board/looks/everburn-furnace/`.
- No frame check (rule 9): the story is not switched on.

## Removed

The stand-in flame cones in `addFurnaceFire` (removed in round 2).
