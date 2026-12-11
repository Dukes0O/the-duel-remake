# PEOPLE-REBUILD-LATER-NIGHTS

Status: ready. Every part of the card is built: Clinker's boy, Bo, Miss Quill, Old Smoke, the line of families on Day 4
and on Night 5, and Clinker sitting on Night 5's bridge (part 6, handed back 10 December 2026).

Where I am (11 December 2026): the look judge has passed Clinker's boy, Bo, Miss Quill, Old Smoke, the families'
bedding and the line on Night 5's fence with its two pans (round 2). Clinker sitting (part 6) merges, with a round 2
for the sacks' weave at night, which is built and waits for the look judge. `PEOPLE-ASLEEP-POSE` is closed.
The queue's shuffle on Day 4 was dropped by the Director (see "The queue's shuffle").

## Clinker's boy

- **Body**: `public/assets/models/wasteland/people/clinkers-boy.glb`, built by `tools/blender/people-clinkers-boy.py`
  (Dace's builder, on `people-story.py` and `people-head.py`) from Codex's five photographs in
  `tools/blender/references/later-nights/`. He is 1.35 m, the child's table's row for nine and ten.
- **Head**: Argus measured the photographs at about 6.6 heads against the table's 6.1, so his chin row was moved down
  (541) until the builder measured 6.09 heads, skull to chin. The camera stand, measuring from the top of his hair,
  gives 5.8.
- **Ash**: the photographs give him clean pale hands and forearms. The builder greys and darkens the skin from his
  rolled cuffs to his fingertips in soft blotches, so his hands match a face grey with ash.
- **Two levels**: one rig, a near body of 6,358 triangles (limit 6,500) and a far body of 1,712 (limit 1,740) made by
  thinning the near body. The game shows the far body beyond 12 m. The file is 418 KB.
- **Game**: `src/world/cast.js` gives him his own body (`LATER_NIGHTS_BODIES`) and removes his `tin-child` stand-in
  row. The four Night 5 scenes that drew him on `tin-child` now draw him as himself. `story-people-view.js` treats
  him as a rebuilt person.
- **Checks changed**: `test-people-whole` lowers the count of people on an old shared figure from 58 to 57;
  `test-blender-output` adds his recipe; `test-story-people` notes that `tin-child` no longer stands in for him.
- **Camera stand**: `tools/scenarios/people-stand/clinkers-boy.mjs` (run with `PEOPLE_STAND=clinkers-boy` and
  `PEOPLE_STAND_TRIAL=clinkers-boy`). It photographs him at talk distance by day and lamp light, at 8 m, his far body
  at 14 m, full length beside each photograph, and six frames each of his walk, his run and the hands-shown pose.
  The stand picks the near or far body for each picture itself, because it parks the player far off.
- **Sheet**: `docs/board/looks/people-later-nights-clinkers-boy/round-1.jpg`.

- **Look**: Argus passed round 1 on 10 December 2026 (`origin/c/look-verdicts`, b854876bb,
  `docs/board/looks/people-later-nights-clinkers-boy/round-1-verdict.md`). The walk, run and hands-shown motion is left for a
  hand drive.
- **In the game**: the Night 5 scenario (`story-night-5`, the night both boys come) photographed him at the gate with the
  screens up, his hands held away from his sides while he says "Look."

## Bo

- **Body**: `public/assets/models/wasteland/people/bo.glb`, built by `tools/blender/people-bo.py` (Clinker's boy's
  builder) from Codex's photographs in `tools/blender/references/later-nights/`. He is nine, 1.31 m. His knitted hat
  counts in his height; the stand measures 5.77 heads, top of his hat to chin.
- **Mittens on a string**: each mitten and its string is one closed piece on a joint of its own below the forearm.
  The photographs hold his arms out, so with his arms lowered the builder drops each mitten to his fingertips and
  moves it out until it clears his coat, its string slanting from the cuff. The game turns each mitten's joint every
  frame so the mitten keeps hanging straight down whatever his arm does (`hangMittens` in
  `src/world/story-people-view.js`).
- **He looks at the car**: a story person may now carry `lookAt`, a place he keeps looking at. His head turns to it
  while his body stays as placed (`src/world/jobs/story-people.js`, `attendTo`, and the people view). Day 4's queue
  and the Night 5 gate give Bo the player's car. The stand photographs him standing with the car 4 m to his left:
  his head turns to it from every side.
- **Two levels**: 6,128 triangles near (limit 6,500), 1,710 far (limit 1,740); the file is 435 KB. Thinning left one
  folded face in the far body, which the builder now mends before export.
- **Game**: `cast.js` gives him his own body and removes his `wim-old` stand-in row. Day 4, Night 5 and Miss Quill's
  school outpost in the open land draw him as himself.
- **Checks changed**: `test-people-whole` lowers the old-figure count from 57 to 56; `test-blender-output` adds his
  recipe; `test-story-people` no longer approves `wim-old` for him.
- **Camera stand**: `tools/scenarios/people-stand/bo.mjs` (`PEOPLE_STAND=bo`, `PEOPLE_STAND_TRIAL=bo`): the boy's
  stand, with Argus's talk-distance head crops added (each talk picture's head enlarged four times, pixel for pixel),
  his walk, and the head turn in place of the run and hands-shown rows.
- **Sheet**: `docs/board/looks/people-later-nights-bo/round-1.jpg`, with the builder's note `round-1-review.md`.
- **In the game**: Day 4's scene photographed him in the queue asking "Can I drive your car?", his head turned to
  the car, and the Night 5 scene photographed him beside Clinker's boy at the gate. Day 4's scene and `test-day-4`
  looked for him on Wim's figure and now look for his own body and his `lookAt`.

## Checks (Bo, on this lane, with integration merged at 492800054)

- Run through `run-tests` under a booked turn: the four guards; `test-people-bodies`, `-whole`, `-motion`,
  `test-story-people`, `test-blender-output`; `test-day-4`; every `test-night-5` suite; the older suites naming the
  changed files (`test-burned-camp-pen`, `test-crew-motion`, `test-day-3-screens`, `test-field-battle`,
  `test-fight-wall`, `test-hand-drive-walk`, `test-open-long-haul`, `-missions`, `-routines`,
  `-somebody-elses-flag`, `-state`, `test-river-crossings-walking`, `test-save-points`, `test-scablands-scene`,
  `test-site-reach`, `test-story-replay-pick`, `test-town-outposts-scene`, `test-town-reserved-outposts`,
  `test-walk-solids`, `test-walker-looks`); and for the sheet `test-repo-hygiene`, `test-art-sourcing`,
  `test-feature-flags`, `test-preview-launcher`, `test-course-kit`, `test-review-evidence`: 43 suites pass.
- `npm run build`: pass. Scenes `people-stand` (Bo), `story-day-4` and `story-night-5` (two boys): pass.
- Assertions changed: `OLD_FIGURE_PEOPLE` in `test-people-whole` from 57 to 56; `test-story-people` no longer
  approves `wim-old` for Bo; `test-day-4` checks Bo has no borrowed figure and has a `lookAt`, where it checked for
  Wim's figure. Each follows Bo leaving Wim's old figure; nothing was loosened.
- Saves, money and pay: untouched. New player text: none.

## Miss Quill

- **Body**: `public/assets/models/wasteland/people/miss-quill.glb`, built by `tools/blender/people-miss-quill.py`
  (Rell's builder, with the far body from Bo's) from Codex's photographs in `tools/blender/references/later-nights/`.
  She is 1.70 m, on the female base body, thin and upright.
- **Dress**: the scarf wound twice and hanging down her front, her light coat and the long skirt below it are one
  shell from under her chin to the skirt's hem; her stockings and boots show below. Chalk dust is on one sleeve only,
  as in her photographs.
- **Chalk**: a stick 7 cm long in her right hand, on the hand's joint. It is laid after her arms are lowered, pinched
  where her curled fingers end and pointing forward. Built in her palm, it lay hidden against the coat.
- **Shoulders**: round 1 put her shoulder joints 1.5 cm inside the sleeve's top, and `test-people-whole` measured her
  shoulders narrower than any grown body's (0.140 of her height, the least allowed 0.15). They now sit in the middle
  of each sleeve where it meets the coat (0.158, as Rell's).
- **Two levels**: 6,402 triangles near (limit 6,500), 1,713 far (limit 1,740); the file is 453 KB.
- **Game**: `cast.js` gives her her own body and removes her `walker-6-old` stand-in row. Day 4's queue and her school
  outpost draw her as herself. Day 4's scene and `test-day-4` looked for her on walker 6's figure and now look for her
  own body. The tan lump Argus saw by the old figure's head in Day 4 has gone with it.
- **Camera stand**: `tools/scenarios/people-stand/miss-quill.mjs` (`PEOPLE_STAND=miss-quill`), Bo's stand framed for a
  grown woman, with the talk-distance head crops and, as Argus asked, her side head photograph beside the side crops.
- **Sheet**: `docs/board/looks/people-later-nights-miss-quill/round-1.jpg`, with the builder's note `round-1-review.md`.
- **Round 2, her walk** (Argus: walk 2/5, the skirt and the back of the coat swung as flat boards): no back slit, the
  back of the skirt shared between both thighs and following them a third of the way, the front carried partly by the
  leading thigh and below the knee by the shins (Clinker's drape). `people-story.py` now takes `drape_rows`, the rows
  of that drape, for people on other photographs; Clinker keeps his. Sheet `round-2.jpg`, with walk frames from behind
  and two of her stepping aside as the driving camera sees her, and the note `round-2-review.md`.
- **Look done**: Argus passed round 2 (`round-2-verdict.md` on `c/look-verdicts`). Left, as he found it: in close side
  walk frames her trailing leg shows behind the skirt from about the thigh down; no camera in her scenes sees her walk
  that close. If one ever does, the back of the skirt needs a little more follow at its top rows.

## Checks (Miss Quill, on this lane)

- Round 2, with integration merged at 4a49642a5: the same 43 suites, sheet checks included, pass; `npm run build`: pass;
  her camera stand (round 2 sheet) passes. No assertion changed in round 2.

- The same 43 suites as Bo's, through `run-tests` under a booked turn: pass. `npm run build`: pass. Scenes
  `people-stand` (Miss Quill) and `story-day-4`: pass.
- Assertions changed: `OLD_FIGURE_PEOPLE` in `test-people-whole` from 56 to 55; `test-story-people` no longer approves
  `walker-6-old` for her; `test-day-4` checks that she has no borrowed figure, where it checked for walker 6's. Each
  follows her leaving walker 6's figure; nothing was loosened.
- Saves, money and pay: untouched. New player text: none.

## Old Smoke on foot

- **Body**: `public/assets/models/wasteland/people/old-smoke.glb`, built by `tools/blender/people-old-smoke.py` (Miss
  Quill's builder) from Codex's photographs in `tools/blender/references/later-nights/`. He is 1.83 m to the top of his
  hat, on the male base body, heavy; his photographs' 1,391 px include the hat.
- **Coat**: long and open at the front below his belly, one shell from under his beard to just above his boots. Its back
  is whole and hangs between his legs; the open front follows his thighs half the way; beyond the thighs it follows
  them a quarter of the way, so its sides hang beside him when he sits (round 1's first build stood them over his knees
  as boxes). `people-story.py` takes a new `outer` setting for that; nobody else uses it. Clinker's drape rolls its
  hem over a bent knee.
- **Hands**: his face's colour, then blackened with soot in blotches (Argus asked for dirt on them).
- **Two levels**: 6,401 triangles near (limit 6,500), 1,713 far (limit 1,740); the file is 449 KB.
- **Game**: `cast.js` gives him his own body at 1.83 m, a heavy man's shoulders and a slow pace (1.0 m/s), and removes
  his `clinker-folk` stand-in row. Night 5 (the parley walk, the parley, counting the fires, the tower ladder and the
  hearth) and Night 5's last chapters (asleep on the stool, sitting on the furnace's step) draw him as himself; so
  does Market Day. The last-pot rider, the ash men and Slack keep the clinker folk's figure. The scenes `story-night-5`
  and `look-furnace-open` looked for him on that figure and now look for his own body.
- **The furnace's step** (Juno's decision, 10 December): `src/world/furnace-open-look.js`, one number. Its lower tread,
  where Night 5 seats him, comes down from 0.53 m to 0.45 m. The game sits a person with level thighs and feet on the road,
  so the hip lands at knee height; his is 0.55 m, and at 0.53 he sank into the tread (`look-furnace-open`: his hip 1.8 cm
  over it, where 5 to 20 cm is asked). The clinker folk's longer legs had cleared it. The stand helper
  `tools/nights-things-stand.mjs` seats him as himself, not on the clinker folk's figure. The Night 5 mends line holds the
  `story-night-5` lock and is not changing the step.
- **Camera stand**: `tools/scenarios/people-stand/old-smoke.mjs` (`PEOPLE_STAND=old-smoke`), Miss Quill's, with his
  photographs, walk frames from behind, and him sitting and asleep on the game's stool.
- **Sheet**: `docs/board/looks/people-later-nights-old-smoke/round-1.jpg`, with the builder's note `round-1-review.md`.
- **Round 2** (Argus passed round 1 at 2cf4340f5 and asked for this; it did not hold the merge): on the step his collar
  and shoulder tops, which face up, caught the furnace's light above him as a white band (146 against 33 for the coat
  below). Their colour stays; their shading is tipped outward to at most 25 degrees above level (`tip_collar` in the
  builder), so the band now reads 110 against 40 and shows as the coat's brown. By day it looks as it did. Sheet
  `round-2.jpg` with `round-2-review.md`.
- **Look done**: the look judge passed round 2 (verdict at d3a94660d on `c/look-verdicts`): his collar on the step 5, by
  day 5. Asleep on the stool his hands came up before his face; that is the shared asleep pose, now `PEOPLE-ASLEEP-POSE`.

## The line of families (design, settled before the code)

The Director's choice, 10 December 2026 (option A): four families of their own, the same four in Day 4's queue and on
Night 5's fence, so a player who saw them queue knows them two nights later. The card says "from the bodies that exist";
none fits as it is, so each wears a Walker body (or Wim's, for the child) in a look of its own, as walkers 5 to 8 do,
with its own coat shade, and carries bedding built in code. When the Tin Town folk are rebuilt from photographs
(`PEOPLE-REBUILD-TIN-TOWN-FOLK`), the families can move onto those bodies.

| Who | Id | Body, face | Bedding, built in code |
| --- | --- | --- | --- |
| A man | `day-4-family-1` | walker 1's body, its second face (walker 5's) | A rolled mattress on his right shoulder, his right hand up on it |
| A woman | `day-4-family-2` | walker 2's body, its first face | A knotted cloth bundle hanging from her left hand (round 1: on her hip), a pan hanging from her right hand |
| An old woman | `day-4-family-3` | walker 4's body, its first face (silver hair) | A blanket round her shoulders, held shut in front by her hands |
| A child | `day-4-family-4` | Wim's body | Holding the man's left hand |

- The faces repeat the Walkers' only where a face cannot be read: Day 4's queue camera stands 13 to 20 m from them, its
  school camera 6 to 8 m. The look sheet shows their faces from the school camera, the nearest, for the look judge.
- The rule that nobody else wears a Walker's carved face (`bodyIdFor` in `src/world/cast.js`, checked in
  `tools/test-walker-looks.mjs` on a stallholder and Captain Imre) is unchanged: the families borrow no Walker's
  figure; they have looks of their own, entered by id, as the eight walkers have.
- Wim's body carries no garment mark, so the child's coat shade takes every point not carried by the head, neck or
  hands.
- In this part: the four bodies, their bedding and Day 4's queue as a group. Next part: Night 5's fence (the same
  four in place of walkers 1 to 4; the tin cook and porter keep their places, so six still stand), the watch with pans
  and poles, and the group's shuffle and walk.

## The line of families, part 5a: what changed

- `src/world/cast.js`: the four have profiles of their own and `FAMILY_BODIES` names each one's body file, so each is
  drawn from its own entry and none is in `CAST_STAND_INS`.
- `src/world/story-people-view.js`: each has a look in `WALKER_LOOKS` with a coat shade of its own (`tone`). Wim's body
  has no garment mark, so the view marks as coat every point not carried by the head, neck or hands
  (`clothesMarks`). `addFamilyBedding` builds the bedding from shapes and binds each piece to the joint it rests on
  (sizes and colours in `FAMILY_BEDDING`); `FAMILY_POSES` sets the arms that carry it while each stands or walks.
- `src/world/jobs/day-4.js`: the four no longer borrow Moss's, Dot's, Cinder's and Odessa's figures; they stand as one
  group at the queue's end, the child at the man's left hand.
- `tools/test-walker-looks.mjs`: new checks, added below the old ones (no old assertion changed): each family is drawn
  from its own body at both levels, with that body's face pictures, its coat shade on coat points only, and its
  bedding bound to a joint.
- `tools/scenarios/people-stand/families.mjs`: the camera stand for the sheet.

## The line of families, round 2: the bedding redrawn

- Asked (the look judge, round 1; verdict on `c/look-verdicts` at 03ec584a0): the four read apart well as people, but
  the loads read as smooth shapes at the school-talk camera (mattress roll 2, blanket 2, pan 2, bundle 3). Round 1
  merges; round 2 is wanted before the card closes and before Day 4's queue reaches a release.
- `src/world/family-bedding.js` (new; the bedding moved here out of `src/world/story-people-view.js`): each load is one
  shape with one cloth picture drawn in code (`FAMILY_PICTURES`: ticking, wool, check cloth, iron) and a height picture
  from the same drawing, so the light reads weave, stitches and rope. No model file and no stock picture.
  - The mattress roll (`mattressRoll`): ticking stripes ring it, two ropes pull it in, the ends show the rolled layers,
    the outer edge lies along it, and it sags over his shoulder.
  - The blanket (`woolBlanket`): mottled wool with woven bands, a darned patch and blanket stitch; wider than deep,
    lapped in front, in narrow hanging folds with a doubled, uneven hem.
  - The pan (`fryingPan`): base, wall, rolled rim and handle; rust outside, soot inside.
  - The bundle (`clothBundle`): faded check, pear-shaped, gathered to a knot with two ends; it hangs from her left hand.
- `src/world/story-people-view.js`, `FAMILY_POSES`: the man's right hand comes up under the roll's front end; the
  woman's arms hang with her loads; the old woman's forearms fold up so her hands hold the blanket shut at its edge.
- Draws: the man's load one (three in round 1), the woman's two (three), the old woman's one.
- Triangles: `test-story-people` allows a whole dressed figure 8,000, and a body takes up to 6,500, so each load is cut
  to about 1,500 or fewer. The first round 2 shapes went over (that suite failed once on the man). The roll and the
  blanket were made coarser, and the blanket's folds are drawn into its wool picture and its height picture from the
  same rule as its shape (`blanketFold`), so the folds show whatever the shape's fineness. No check changed.
- `tools/test-walker-looks.mjs`: the families' own checks (added in part 5a, no older assertion touched) now count
  those pieces and ask that each has a drawn cloth picture, a height picture, its place on the picture and its shading.
- `tools/scenarios/people-stand/families.mjs`: the sheet now shows each load from 4 m at full size in place of the
  queue camera and far level, which round 1 passed.
- Look: `docs/board/looks/people-later-nights-families/round-2.jpg`, with its review note.

## The line of families, part 5b: Night 5's fence and hearth

- `src/world/jobs/night-5-last.js`: the fence's six (`families`) are Tin Town's cook and porter and the four families
  of Day 4's queue, in the same six places (`town-raid-rule.js` still asks for six, and nothing in it changed). Four
  Walkers stood in for the families before. The four are told they stand a watch (`watch: 'fence'`).
- The hearth, when the town is held (`hearthFour`): when the line stood the fence, the line stands behind the others,
  its pole and pans lowered (`watch: 'ease'`), in the order man, child, old woman, woman, so the ending's camera sees
  the old woman over the child's head. When the line did not stand the fence, the cook, the porter and two Walkers
  stand there as before.
- `src/world/jobs/story-people.js`: a placement's `watch` ('fence' or 'ease') is kept on the person.
- `src/world/family-bedding.js`: `setFamilyLoad` (it replaces `addFamilyBedding`) gives a family member the day's
  bedding or the watch's thing: the man a pole (`watchPole`, with a wood picture drawn in code), the woman her pan
  alone, the child a small pan, the old woman her blanket. `placeFamilyPole` keeps the pole upright on the ground in
  his right hand after each pose.
- `src/world/story-people-view.js`: `FAMILY_WATCH_POSES` and `FAMILY_EASE_POSES`.
- The shared-road ending's three Walkers who walk with Clinker are Walkers and stay as they are.
- New checks, with no older assertion changed: `tools/test-walker-looks.mjs` (on watch each has one drawn thing of at
  most 1,500 triangles, the figure stays within 8,000, the pole stands on the ground within reach of his right hand),
  `tools/test-night-5.mjs` (the fence's six, the four on watch, and none of the line when the families do not help),
  `tools/test-night-5-last.mjs` (who stands behind the others at the hearth, both ways).
- `tools/scenarios/people-stand/families.mjs`: `PEOPLE_FAMILIES_WATCH=1` photographs the watch, the hearth's camera
  and the group walking.
- Look: `docs/board/looks/people-later-nights-families-watch/round-1.jpg`, with its review note.
- Not built: the queue's shuffle on Day 4. Nothing in the game moves the line today. The line walks as a group on the
  stand with every load in place. The Director decides whether Day 4's queue should step forward.

## Clinker sitting, part 6: Night 5's bridge

The look judge's note of 9 December 2026: the sack blanket was a flat beige plane with straight edges that read as
card, and Clinker was a hunched lump with no face or hands showing. Asked for: the blanket hangs and folds over his
knees with ragged edges, his face and at least one hand show in the arrival cut's frame, and the look sheet includes
that frame.

- `src/world/jobs/night-5.js`: Clinker has a seat of his own at the bridge (`clinkerSeat`), 6.36 m out from the road's
  middle, facing across the road with his back to the side girder (a kerb 0.35 m high whose middle runs 0.71 m beyond
  `clinkerAt`). `clinkerAt` itself is unchanged: the arrival cut still looks at it, the player still walks up to it and
  `NIGHT_5_PLACES` still gives it. `clinkerYaw` is gone, since nothing else read it. The steps' `blanket` place is his
  seat. He is still asleep (`action: 'sleep'`), as the scene and the tests expect.
- `src/world/story-people-view.js`: asleep away from the open land, Clinker sits on the deck against the girder
  (`GIRDER_SIT`, `poseGirderSit`) in place of lying on his side. His body is unchanged; only the pose is new. Asleep in
  the open land, on a stool or awake, nothing changed.
- `src/world/sack-blanket.js` (new): the blanket of sacks, drawn in code. It is draped once over his body as he sits
  (`bodyUnderSacks`, `drapeSacks`): its top edge against his chest, over his lap and knees, sagging between them, falling
  in folds and lying on the deck in a torn hem, with his right arm on top. Its picture (`sackPicture`) is six jute sacks
  sewn with twine, with stripes, a stamped ring, stains and holes, and a height picture for the weave. 845 triangles at
  the bridge, at most 1,450 (`SACK_BLANKET.most`); one draw. It is hidden while he stands.
- `src/world/family-bedding.js`: `cloud`, `mix`, `band`, `shade` and `clothMaterial` are exported for the sacks, and
  `clothMaterial` takes a picture's function as well as a name. Nothing the families draw changed.
- `src/world/scablands-scene.js`: the flat plane named "Clinker's sack blanket" is removed; the blanket of that name
  is now drawn on Clinker. `chapter.blanket` still says the night has reached the bridge.
- New checks, in `tools/test-story-people.mjs`: at Night 5's bridge Clinker sits on the deck with his head up and his
  knees drawn up; his blanket of sacks is drawn and lies from over his knees down to the deck, with an uneven hem in
  front of him; his head is above it and his right wrist lies on top of it; the figure stays within 8,000 triangles;
  standing, he has no blanket.
- `tools/scenarios/people-stand/clinker.mjs` (new, `PEOPLE_STAND=clinker`): photographs him where Night 5 places him,
  from four sides, through the arrival cut's camera and close up, and measures his seat and the blanket. The stand
  lifts him onto the bridge's deck as the scene does. `tools/scenarios/people-stand/families.mjs` gives its shots a
  `height` and exports its page functions for this stand.
- Look: `docs/board/looks/people-later-nights-clinker/round-1.jpg`, with its review note. The sheet's second row is the
  real arrival cut from Night 5's scene at night, whole and enlarged.

## The line of families on Night 5, round 2: the two pans held in the hand

The look judge passed the watch (part 5b) to merge, and asked for a small round 2: the woman's raised pan read as
balanced beside her open hand, and the child's pan handle hung about 2 cm clear of the curled hand.

- `src/world/family-bedding.js`: on watch, both pans are placed from the middle of the hand as drawn (the mean of the
  body's points that move with that hand alone), not from the wrist joint (`palm`, `gripped`). The woman's handle lies
  across the front of her palm, 2 cm proud of it, rising past the thumb's side; the child's handle end lies 1.2 cm inside
  the curled hand. New sizes in `FAMILY_BEDDING.pan`: `grip` .027 (where the handle's end stands on the shape),
  `through` .05, `proud` .02, `cross` 1.3 radians, `inside` .012. By day nothing changed.
- `src/world/story-people-view.js`: the woman's arm on the fence (`FAMILY_WATCH_POSES`, right arm) changed from
  `[-.75, 0, .2, -2, .5]` to `[-.6, 0, 0, -1.75, 0]`: her forearm stands up before her right shoulder with her palm
  forward. A family pose may now give a sixth number, the forearm turned about its own length; none uses it.
- `tools/scenarios/people-stand/families.mjs`: the watch sheet's second row shows the woman's pan, the woman from the
  front, the child's pan and the man's pole, and the stand measures how far each pan's handle end is from the hand.
- Look: `docs/board/looks/people-later-nights-families-watch/round-2.jpg`, with its review note.

Checks (round 2 of the pans, on this lane with integration merged at 7d513da9e): 46 suites passed, 0 failed, 0 not
run (the same set as Clinker sitting, below, including the four guards, `test-walker-looks`, `test-story-people`, every
`test-night-5*` suite and `test-day-4`); `npm run build` passed; scenes `story-night-5`, `story-day-4` and
`people-ground` passed; the watch stand passed. Changed numbers in older checks: none, and no check file changed.

## Clinker sitting, round 2: the sacks' weave at night

The look judge passed Clinker sitting to merge and asked for one small round 2: lit by the pot at night, the sacks'
weave read as long hairs, so the cloth read as fur. The old picture drew its grain as soft smudges about 1.6 cm across,
in colour and in the height the light reads, and the pot's low light drew each one out as a streak.

- `src/world/sack-blanket.js`: the weave is a plain jute weave of crossing threads (`weaveAt`), 8 mm apart
  (`SACK_BLANKET.pitch` .008), with dark gaps between threads, each thread a little paler or darker than the next and
  about one in twenty a thick slub. The smudged grain is gone from the colour and the height. The picture is drawn at
  768 dots (`size`, was 384); the sacks, seams and stains are still drawn at 384 (`base`) and the weave is laid over
  them. The light reads the height less strongly: `relief` 1.1 (the material's bump was 2.4). Fourteen loose threads
  lie out from the hem on the deck (`frays`: 14, 4 to 10 cm long, 6 mm wide at the cloth).
- Making the picture takes about 0.45 s once when the scene opens, where it took about 0.3 s.
- By day the weave changed too: it shows as crossing threads where it showed as soft grain. Colours, seams, stripes,
  stains and holes are unchanged.
- Look: `docs/board/looks/people-later-nights-clinker/round-2.jpg`, with its review note.

Checks (the weave, on this lane with integration merged at 7d3d37f94): 46 suites passed, 0 failed (the same set as
Clinker sitting, below; `test-review-evidence` failed once because the review note was not yet staged, and passed on
the rerun with the ten suites the first run left out); `npm run build` passed; scenes `story-night-5`, `story-day-4`
and `people-ground` passed. Changed numbers in older checks: none, and no check file changed. `test-story-people`
still finds the blanket within its triangle limit with the loose threads added.

## The queue's shuffle

Dropped by the Director on 10 December 2026: Day 4's queue stands, with no step forward, and Day 4's passed cut stays as
it is. The four families already use the shared standing idle that every standing person has (a slow breath in the
chest and neck and a slow settle of the hips; their own poses set only their arms). There is no shared motion of a
hand going to a load, so nothing more was added.

## Checks (Clinker sitting, part 6, on this lane)

Before integration was merged in:

- 46 suites passed (`tools/run-tests.mjs`), among them the four guards (`src/test.js`, `test-replays`,
  `test-combat-replays`, `test-world-composition`), `test-story-people` (with the new checks), every `test-night-5*`
  suite (`test-night-5`, `-bridge`, `-roads`, `-furnace`, `-standoff`, `-last`), `test-scablands-scene`,
  `test-walker-looks`, `test-people-whole`, `test-people-motion`, `test-people-bodies`, `test-old-smoke`,
  `test-story-chapters`, `test-story-save`, `test-job-solids`, `test-walk-solids`, `test-scablands-drawn-feet`, the Night
  1, Night 2, Day 3 and Day 4 suites, `test-town-raid`, `test-open-*`, `test-crew-motion`, `test-art-sourcing`,
  `test-feature-flags`, `test-preview-launcher`, `test-course-kit`, `test-review-evidence`, `test-repo-hygiene`.
  `npm run build` passed.
- Scenes passed: `story-night-5` (its bridge check still finds "Clinker's sack blanket" shown), `story-day-4`,
  `people-ground`. The camera stand (`people-stand`, clinker) passed.
- Changed numbers in older checks: none. Every check in part 6 is new.

With integration merged in at 7d513da9e: the same 46 suites passed, `npm run build` passed, and the scenes `story-night-5`,
`story-day-4` and `people-ground` passed. In the merged game's arrival cut he still sits under the sacks with his face
and right hand showing.

## Checks (the line of families, part 5b, on this lane)

- 34 suites passed (`tools/run-tests.mjs`): the four guards, `test-walker-looks`, `test-night-5`, `test-night-5-last`
  (each with the new checks), `test-town-raid`, `test-town-raid-walking`, `test-story-people`, `test-people-whole`,
  `test-people-motion`, `test-people-bodies`, `test-day-4`, `test-day-3-screens`, `test-night-2`, `test-open-long-haul`,
  `test-open-state`, `test-open-routines`, `test-crew-motion`, `test-art-sourcing`, `test-feature-flags`,
  `test-preview-launcher`, `test-course-kit`, `test-review-evidence`, `test-repo-hygiene` and their matches.
  `npm run build` passed.
- Scenes passed: `story-day-4`, `story-night-5`, `people-ground`. The camera stand (`people-stand`, families, with
  `PEOPLE_FAMILIES_WATCH=1`) passed.
- Changed numbers in older checks: none. Every check in part 5b is new.

## Checks (the families' bedding, round 2, on this lane)

- Changed numbers in an older check (`tools/test-walker-looks.mjs`, the families' bedding pieces, added in part 5a):
  the man 3 to 1, the woman 3 to 2, the old woman 1 to 1, the child 0 to 0, because each load became one shape. My
  hand-back said no older assertion had changed, which was wrong. Rule 18 review (the Director, 10 December 2026):
  accepted, "since the pieces were merged into single shapes".

- 29 suites passed (`tools/run-tests.mjs`): the four guards, `test-walker-looks`, `test-story-people`,
  `test-people-whole`, `test-people-motion`, `test-people-bodies`, `test-day-4`, `test-day-3-screens`,
  `test-night-5`, `test-night-5-last`, `test-night-2`, `test-open-long-haul`, `test-open-state`, `test-open-routines`,
  `test-crew-motion`, `test-art-sourcing`, `test-review-evidence`, `test-repo-hygiene` and their matches.
  `npm run build` passed.
- Scenes passed: `story-day-4`, `story-night-5`, `people-ground`. The camera stand (`people-stand`, families) passed.

## Checks (the line of families, on this lane, with integration merged at 1e8d30e48)

- 28 suites passed (`tools/run-tests.mjs`): the four guards, `test-walker-looks` (with the new checks), `test-day-4`,
  `test-day-3-screens`, `test-open-long-haul`, `test-open-state`, `test-story-people`, `test-people-whole`,
  `test-people-motion`, `test-people-bodies`, `test-night-5`, `test-night-5-last`, `test-night-2`, `test-open-routines`,
  `test-crew-motion`, `test-review-evidence`, `test-repo-hygiene` and their matches. `npm run build` passed.
- Scenes passed: `story-day-4` (the families in the queue, each as itself), `story-night-5`, `people-ground`.
- After the scene showed the woman standing on one of the queue's own bedrolls (`src/world/day-4-look.js`), she moved
  half a metre to stand clear of it; `story-day-4`, `test-day-4` and `test-walker-looks` passed again.
- `tools/scenarios/story-day-4.mjs`: one check changed. It counted Odessa's figure twice, because the child stood in
  her figure; it now asks for Odessa once and for each of the four families drawn as itself, which is stricter.
  Rule 18 review (the Director, 10 December 2026): "story-day-4 now asks for Odessa once and for each family drawn as
  itself, instead of counting Odessa twice. That's accepted. It is stricter, and it matches what the player sees."
- Look: `docs/board/looks/people-later-nights-families/round-1.jpg`, with its review note.

## Checks (Old Smoke, on this lane)

- With integration merged at 4a49642a5: Miss Quill's 43 suites plus `test-open-market-day`, `test-open-night-mail` and
  `test-open-the-beacon` (46), the four guards among them, pass; `npm run build`: pass. `test-world-composition` did not
  move, and no signature was regenerated.
- Scenes: `people-stand` (Old Smoke), `story-night-5`, `look-furnace-open`, `look-nights-frame`, `look-watchtower` and
  `look-town-lamps`: pass.
- Assertions changed, each because he left the clinker folk's figure: `OLD_FIGURE_PEOPLE` in `test-people-whole` from 55
  to 54; `test-story-people` approves the clinker folk's figure for Slack only; the scenes `story-night-5` and
  `look-furnace-open` look for `story-person-old-smoke`. `look-furnace-open`'s own measure, his hip 5 to 20 cm over the
  tread, is unchanged; the tread came down to meet it.
- Saves, money and pay: untouched. New player text: none.

## Checks (Clinker's boy, on this lane)

- The four guards: pass (`src/test.js` 804, replays, combat replays, world composition).
- `test-people-bodies`, `test-people-whole`, `test-people-motion`, `test-story-people`, `test-blender-output`: pass.
- `test-night-5`, `-last`, `-bridge`, `-furnace`, `-roads`, `-standoff`: pass.
- For the new look sheet: `test-repo-hygiene`, `test-art-sourcing`, `test-feature-flags`, `test-preview-launcher`,
  `test-course-kit`, `test-review-evidence`: pass.
- Older suites naming the changed files: `test-crew-motion`, `test-day-3-screens`, `test-field-battle`,
  `test-hand-drive-walk`, `test-open-long-haul`, `test-open-state`, `test-river-crossings-walking`,
  `test-story-replay-pick`, `test-walker-looks`: pass.
- `npm run build`: pass.
- Assertions changed: one number, `OLD_FIGURE_PEOPLE` in `test-people-whole`, from 58 to 57, because Clinker's boy no
  longer stands in on Tin Town's child. Nothing else in an assertion changed.
- Saves, money and pay: untouched. New player text: none.
