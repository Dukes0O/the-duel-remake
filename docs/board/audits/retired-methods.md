# Retired methods: what can interfere with the current ways

Card `RETIRED-METHODS-AUDIT`, 8 December 2026, at `integration/wasteland` `07ffe032c` (after MARIGOLD-FACE closed).

Kyle asked for a list of everything that "has the potential to interfere with our revised methods", so that he can
decide what code to remove and what files to delete. Marigold was rebuilt over ten rounds and still came out with arms
like tubes and no hands, because her builder borrowed the old figure `walker-b` in `town/story-walkers.glb` through
`tools/blender/open-figures-2.py`, four days after Kyle chose the jointed base body for every person.

An old thing is not retired because of its age. A thing is retired when a newer chosen way does the same job. This
page recommends; nothing has been deleted. Each finding has a class:

- **donor**: work done today borrows from it (the most urgent);
- **competing**: a second live way to do a job that has a chosen way;
- **teaching**: a doc or worked example that teaches the old way;
- **pinning**: a test or stored figure that holds the old output in place;
- **dead**: nothing reaches it;
- **current**: the chosen way, or something that must stay; keep it.

**Progress.** People (bodies and movement): done. Vehicles, buildings, props, ground, roads and sky: done. The checks:
done. The story's form, the town and the lessons: in progress.

## 1. The register of current ways

| Job | The current way | Source |
| --- | --- | --- |
| A story person's body | Quaternius's jointed base body (female for a woman, male for a man), clothes as shells measured from the person's own photographs, the head, hair and neck carved from the person's head photographs, hard things worn fixed to one joint. One body file in `people/<id>.glb`. Worked example `tools/blender/people-story.py` (Clinker). | `docs/ART_LINE.md`, "A person on a jointed base body (the chosen way, Kyle, 4 December 2026)": "Every person seen close is built this way from now on." |
| One body per named person | A named character has one body, used wherever the character appears; nobody is given another character's body because it was convenient. Borrowers are listed in `CAST_STAND_INS` until their own bodies exist. | `docs/board/decisions.md`, "Art and sound" (Kyle, 3 December 2026); `PEOPLE-REBUILD-BORROWERS` |
| Photographs for a person | Codex's picture tool makes a set (front, left side and back with the arms out, the head from the front and the left) by `tools/blender/references/night-1/people-photos.md`; nobody is built from another person's photographs. | ART_LINE, "How a batch of the rebuild runs", step 2 |
| When a person is finished | At 95% as the player sees that person, at talk distance (about 2.8 m) and at 8 m, scored by someone other than the builder. | Kyle, 6 December 2026; ART_LINE "Rebuilt people in the game" |
| Crowd walkers that share a body | Two walkers on one jointed body, each with a face and coat shade of its own (`WALKER_LOOKS`, `tools/blender/people-walker.py`). | ART_LINE "Rebuilt people in the game" (7 December 2026) |
| A crew fighter | The jointed base body fitted with photographed cloth and gear, keeping the released skeleton and its twelve movements: `tools/blender/people-crew.py` with `people-head.py`, `crew_rig.py`, `crew_shell.py`. | ART_LINE worked examples; `PEOPLE-REBUILD-CREW` (closed) |
| The Ash men | The crew fitter with `tools/blender/ash_smotherer.py` (`people-crew.py --only ash-smotherer`, and the thrower and raider). | `PEOPLE-REBUILD-ASH-MEN` (closed) |
| The player's own arms | The jointed base body's arms with the crew photograph's sleeve and glove, skin painted in code: `tools/blender/people-arms.py`, `people-arm-skin.mjs`, `people-arm-contact.mjs`. | Kyle, 4 December 2026 ("We will go with B"); `PEOPLE-REBUILD-ARMS`, `PEOPLE-ARMS-SKIN` (closed) |
| The player's on-foot body (overhead view) | The crew fighter's own body file (`crew/<id>.glb`), drawn by `src/rigged-fighter.js`. | SPEC 0.1 (on-foot camera); crew rebuild |
| A child | The child's table `tools/blender/child_proportions.py` (rows for 6, 9 to 10 and 14), never an adult made smaller. | ART_LINE "A child's body" (5 December 2026) |
| Moving a story person (walk, talk, work, sit) | No recorded movements: `poseFigure` and `poseBone` in `src/world/story-people-view.js` turn seventeen named joints each frame; the walk keeps each foot planted 55% of the cycle (`WALK`), measured by `tools/test-walk-foot-slide.mjs`. | ART_LINE "Faults met while building the first one" and "The walk's foot slide" |
| Moving a crew fighter or an Ash man | The twelve authored movements in `tools/blender/crew_rig.py` (idle, walk, sprint, jump, knockdown, get up, aim, fire, reload, repair, enter, exit), and the Ash men's own clips. | SPEC 0.3 family 1; `crew_rig.py` |
| What a person carries | Built in code in the people view and aimed through the right palm each frame (Rell's rake, Dace's lantern, Moss's brush and pail). | ART_LINE "Rebuilt people in the game" |
| A crowd figure far off | `hull_model.py` carved from photographs; worked example `tools/blender/town-walkers.py`. | ART_LINE "The method", kit table, step 5 |
| Where any art starts | Search the game's own models and the credited sets first and adapt one; build from nothing only when nothing fits. | `docs/ART_LINE.md` line 10 (Kyle, 6 December 2026); `SPEC.md` 0.11 |
| How graphics improve | Blender, in measured rounds against reference pictures; this replaced "Code-built primitive figures and kits as the final look". | `SPEC.md` section 0 table, line 49 |
| A vehicle or building that must look real | Carved from generated photographs by filling in a table for `carve_object` in `tools/blender/photo_carve.py` (from 6 November 2026). Worked example: Dot's Diner in `tools/blender/town-outposts.py`; for a vehicle, `bully.py` or `ash-buggy.py`. | ART_LINE "The method", step 5 and its kit table |
| A head, a far figure, a shape the table cannot describe | `tools/blender/hull_model.py` called directly (`town-walkers.py`, `rattler-photo.py`). | ART_LINE kit table |
| Lattices, plate work, drums, round parts, wheels, lamps | `tools/blender/photo_model.py` (`trace`, `slab`, `box`, `lathe`, `tyre`, `headlamp`); examples in `town-trucks-1.py` and `rail-trains.py`. | ART_LINE kit table |
| A real car the player drives | The car line in `docs/FACTORY.md` (lines 121 to 150): photographs and the closest model to start from, then a Blender recipe judged against the photographs, about six rounds. Newest example: the Skyline, a shell lofted from outlines measured off the photographs (`tools/blender/cars/nissan-skyline-gtr-r34.py`), its moving parts in code (`src/skyline-vehicle.js`). | FACTORY car line |
| Fire, smoke, sparks, light, dust, scorch, water, weather, wear | Drawn in game code with `src/world/scrap-look.js`; flat story pictures are HTML. | `docs/board/decisions.md` "Art and sound"; ART_LINE step 4 (Kyle, 11 November 2026) |
| A site or prop that code can draw | Code first, then a Blender file only where code cannot reach; shared scrap kit `scrapBuilder` in `src/world/scablands-yard-look.js`. Worked example: OPEN-LOOK-RATS-NEST. | Kyle, 11 November 2026; ART_LINE lines 533 to 560 |
| A model that is missing | The game says so; it does not draw a box. | ART_LINE lines 465 to 468 (19 November 2026) |
| How many look rounds | A guide, not a stop: six is usual, another while each round improves the piece, a change of method after two rounds without a gain. | `SPEC.md` 0.11 as revised (Kyle, 16 November 2026); ART_LINE line 124 |
| Large ground | Photographed surfaces with no visible repeat. In the Scablands this is on trial behind the `scablands-realism` switch (off): light and air, then six CC0 ground photographs, then things at every size. Owed before it goes on: a real drive, a frame check and Kyle's word. | decisions.md "Art and sound"; `docs/WASTELAND_ART.md` rule 10 (Kyle, 1 October 2026); `docs/board/cards/SCABLANDS-LAND.md` (Kyle, 14 November 2026) |
| Ground a machine has changed | `src/world/open/ground-view.js` and `roads-view.js`. | ART_LINE lines 503 to 531 |
| The course world (circuits) | One file per job: `world.js` puts the course together, `world-surfaces.js` draws ground, road and shoulders, `world-props.js` the furniture, `scene-lighting.js` the sky and lights; `tools/test-world-composition.mjs` holds the signatures. | `docs/ARCHITECTURE.md` |
| The Lab's room and benches | Node scripts that write the models: `tools/art/lab-props.mjs` with `lab-hangar.mjs`, `lab-benches*.mjs`, `lab-kit.mjs`. | `docs/LAB.md` line 250 |
| The story's form | (to follow) | |
| The town | (to follow) | |
| The lessons | (to follow) | |
| The checks a card runs | The card's own checks, the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`. A card behind an off switch runs the four guards, its own suites through `--filter` and the build. After a fix, only the suites for the files changed since the last run. | `docs/HOW_WE_WORK.md` section 3, rules 1, 11, 19 and 23 (Kyle, 20 November 2026) |
| The checks at a merge | The four guards, the card's suites, the laptop-only suites for its areas, its browser scene and look, and the build; never the whole lane tier. | HOW_WE_WORK section 4, rule 12 |
| How many checks run at once | Four jobs or fewer, and at most two heavy jobs. | HOW_WE_WORK section 5, rule 7 |
| The night check | A Windows task at 04:00 runs `node tools/full-check.mjs --idle-awake --no-push` on a copy of one commit. A usual night runs the smoke set, the four guards, the save and pay scenes, the main game scenes, the scenes whose files changed and the last night's failures, in 90 minutes at most. Saturday runs the full tier with four jobs, the frame check, combat balance and every scene except the picture-only ones, in 5 hours 15 minutes at most. | HOW_WE_WORK section 5, rules 2 and 13; Kyle, 8 December 2026 ("five to seven hours of checks every day is too much") |
| The release gate | The last Saturday night and every night since cover every change. A change after the last night is covered by the lane tier since that night's commit. A failure behind an off switch never holds a release. Then the build, the frame check and balance as of their last change, and Claude's drive. | HOW_WE_WORK section 6, rule 19 (7 December 2026) |
| The frame check | One run at the busiest view, eight cars, Performance; 95 frames in 100 drawn in 18.5 ms or less. High is timed only when its scene or code changed. | HOW_WE_WORK section 5, rule 8 |
| How a test checks | Check what the game does rather than pin exact numbers; a pinned figure may be recorded again with a one-line reason; no new test machinery unless a card asks for it. | HOW_WE_WORK section 3, rules 10 and 18 |

## 2. Findings, most urgent first

| # | Item | Class | Recommendation | Would free |
| --- | --- | --- | --- | --- |
| P1 | The old shared figures and their chain: `test-fighter.glb` → `story-walkers` → `open-figures` and `open-figures-2` | donor | Close the builders to new people now; move their people, then delete | 5.65 MB in `public/`, 1,977 lines of builders |
| P2 | The carved Rook kept for the Tin Town folk: `scablands_folk_body.py`, `scablands-folk.py`, `folk.glb` | donor | Move its people, then delete | 2.16 MB, 849 lines |
| P3 | Nineteen people who own an old figure and are on no card | the gap behind P1 and P2 | Three new rebuild cards (section 3) | (counted in P1 and P2) |
| P4 | Art line sections that teach a carved or patched person | teaching | Rewrite now | about 80 lines |
| P5 | The retired Rook studies: crew P2 sculpt and first-person P1 and P2 hands, with their suites | dead, pinning | Move the few checks of today's files, then delete | about 18,500 lines (11,000 of them one data table), 0.69 MB of code and data, 0.65 MB of sheets |
| P6 | Asset pipeline sections that teach the Rook studies | teaching | Delete with P5 | 240 lines |
| P7 | The September study figure in the checks (`rigged-fighter` scene, `test-rigged-fighter`) | pinning | Point the scene at a current crew body; delete with P1 | 0.44 MB, about 540 lines |
| P8 | `src/world/open/looks/wall-town-figures-look.js` | dead, teaching | Delete now | 228 lines, 13.9 KB |
| P9 | Source-sheet tools and picture-only scenes for the September crew and hands | dead | Delete with a janitor card | about 690 lines, 41 KB |
| P10 | The list of expected failures in `tools/test-people-bodies.mjs` | pinning | Keep; rows leave with their bodies | (39 rows) |
| P11 | Still-pose people in released modes: helicopter rescues, skiers, Brian | competing | Keep (released); decide body by body | none now |
| P12 | Box-and-cylinder fighters (`src/onfoot-figures.js`) | current | Keep: the released Mad Max Duel draws them | none |
| P13 | Today's people builders, the child's table, the trial woman, the people view | current | Keep | none |
| V1 | ASSET_PIPELINE tells builders to carve a vehicle with `hull_model.py` directly, not `carve_object`; the step van of 6 December was built that way | teaching | Rewrite now | none (about 10 lines change) |
| V2 | The box armor kit shown while a kit model loads and for good when it fails, held in place by a test | competing, pinning | Show nothing and report the failure, rewrite the tests, then delete | about 50 lines of builder, plus placement code |
| V3 | The Skyline's car doc says "cars are built in code" | teaching | Rewrite now; Claude settles how a new car's body is built | about 18 lines |
| V4 | Recipes that still model flames and ground that the game removes at load and draws in code | competing, pinning | Drop those parts at each model's next rebuild | about 50 recipe lines, about 76 KB of model data |
| V5 | "At most three rounds" in fifteen docs | teaching | Rewrite now, one line each | none |
| V6 | WASTELAND_WORLD section 9 and WASTELAND_ART's fitting rules hold up models made before the photo kits | teaching | Rewrite now | about 24 lines |
| V7 | ASSET_PIPELINE's opening, "Next asset production steps" and prompts from before the kits | teaching | Rewrite the opening; delete the plan; keep the prompts as records | about 18 lines, 2.9 KB |
| V8 | Two Scablands ground looks and two lights behind `scablands-realism` | competing (switched off) | Keep until Kyle's word on the trial; fix the file's first comment now | a large part of a 657-line file, later |
| V9 | Fire and smoke from generated flipbook pictures beside `scrap-look.js` | competing (low) | Keep; one line in ART_LINE says which is current | none now |
| V10 | The Lab's wind tunnel made two ways; two Blender lesson models nothing loads | dead | Delete with the lessons (L-findings) | 4.47 MB, 398 lines |
| V11 | Stale test comments, one false claim in a test, one citation of a removed recipe | pinning (minor) | Rewrite now | none |
| V12 | The Road Rats' buggy drawn in code while carved buggies exist | current (unsure) | Keep | none |
| V13 | Three drawings of the Scrapdome yard, one per scene | current (unsure) | Keep | none |
| C1 | The release gate written four ways: OPERATIONS, the Codex playbook, FACTORY and SPEC ask for a full tier on the exact release commit, and the status page's release answer is stricter than rule 19 in two places | competing | Rewrite the doc lines to point at rule 19; a card settles the status page | about 20 doc lines |
| C2 | SPEC sections 0.5, 4.3, 4.4, 7 and 10, `package.json` and the switch file's first comment teach the September checks | teaching, competing | Rewrite | about 60 SPEC lines down to 6; 3 script lines |
| C3 | `tools/night-check-codex.md` and `.ps1`: Codex running the night check with its sandbox and approvals turned off | dead | Delete now | 25 lines, 2.6 KB |
| C4 | Runner choices the how-to page no longer describes: the `merge` tier (every suite at twelve jobs), the `wide` value, `runSuites`, `--changed-since` | competing, dead, pinning | Move their test cases, then delete | about 100 lines, 5 KB |
| C5 | `LEGACY_SUITE_ORDER`: 80 suites the runner requires by name, held by a fingerprint in a test | pinning | Run suites in name order; same card as C4 | 86 lines, 3.1 KB |
| C6 | `tools/integrate-lane.mjs`, unused since 15 October and still taught as the way to merge | competing, dead | Rewrite the docs, then delete | 315 lines, 21.6 KB; 55 doc lines |
| C7 | `tools/test-p4-audio.mjs` holds the October sound bank by fingerprint, so every new sound joins an exclusion list | pinning | Record the fingerprint again once over today's bank | about 110 lines, 9 KB |
| C8 | Docs that still teach `npm test` and the whole run by day | teaching | Rewrite | about 25 lines |
| C9 | Six finished change notes kept by the hygiene check's exception list | pinning | Move each table into its current doc, then delete | 1,033 lines, 67.7 KB |
| C10 | The two standing failures, whose causes no longer match the night's messages | pinning | `QA-STANDING-BROWSER` rewrites or clears them | 16 lines |
| C11 | `docs/board/checks/test-audit.md` (24 October) still says the night runs the full tier | teaching (low) | Move nine timings into the runner's comment, then delete | 589 lines, 42.6 KB |
| C12 | Three suite names and one area prefix in the scene lists that match no scene | dead | Delete now | 4 names |

### P1. The old shared figures and their chain (donor)

**What it is.** Four files that build people from one another rather than from each person's photographs:

| File | Builds | Reads as its donor |
| --- | --- | --- |
| `tools/blender/test-fighter.py` → `public/assets/models/wasteland/test-fighter.glb` | The GFX-00 Rook pipeline study of September 2026 | (its own recipe) |
| `tools/blender/story-walkers.py` → `town/story-walkers.glb` | The Walkers' old figures (`skin-walker-a` to `walker-h`, `walker-kid-a`, `walker-vane`, `rell`, `dace`) | `test-fighter.glb` (line 36) for the rig, `town/walkers.glb` (line 41) |
| `tools/blender/open-figures.py` → `town/open-figures.glb` | Tin Town's cook, porter and child, and Moss's old town drawing | runs `story-walkers.py` (line 33) and renames `walker-b`, `walker-e`, `walker-kid-a`, `walker-vane` (line 40) |
| `tools/blender/open-figures-2.py` → `scablands/open-figures-2.glb` | Marigold, Finch, three growers, Hetty, Bern, Sump, two Road Rats | `story-walkers.glb` (line 375); each person is a copy of a Walker's skin (lines 37 to 46: Marigold from `walker-b`, Finch from `dace`, the growers from `walker-vane`, `walker-h`, `walker-e`) |

**Who uses it.** The game loads three of the four files through `src/world/cast.js` (`STORY_SOURCES`, `CAST_BODIES`)
and `src/world/story-people-view.js`. Evaluating the cast list gives:

- `open-figures-2.glb` draws ten people as themselves (`marigold`, `finch`, `grower-1` to `grower-3`, `hetty`, `bern`,
  `sump`, `road-rat-lamp`, `road-rat-lookout`), and through `CAST_STAND_INS` it also dresses Tolly, Miss Pell, Gasket,
  Lug, Parrot, Chain, Dunk and Tappet.
- `open-figures.glb` draws `tin-cook`, `tin-porter`, `tin-child` and `moss-town`, and dresses Wick, Ma Clutch,
  Clinker's boy, Slack, Sprat and Nan Tallow.
- `story-walkers.glb` draws four people as themselves (`maud-bolt`, `kit-bolt`, `vera-spoke`, `ned-spoke`, whose
  `PROFILES` rows in `cast.js` lines 48 to 51 point at `walker-e`, `walker-b`, `walker-f` and `walker-h`; they appear in
  the threads "Dog came back" and "The hangar"), and eleven old drawings (`walker-1-old` and the others) that
  twenty-five `CAST_STAND_INS` rows lend to borrowers.
- `test-fighter.glb` is not loaded by the game. It sits in `public/`, which holds only files the game loads
  (`docs/HOW_WE_WORK.md` section 8), because `story-walkers.py` reads it.

All of these scenes are behind switches that are off for players (`story-choices`, `home-ground`, `story-everburn` and
`wasteland-town` are `dev` in `src/feature-flags.js`), so nothing here changes the released game.

**The current way.** ART_LINE, "A person on a jointed base body" (Kyle, 4 December 2026), and decisions.md, one body
per named person (Kyle, 3 December 2026).

**Evidence that it interferes.** It already has. MARIGOLD-FACE (`88d457d1c`, merged today) spent ten rounds on the
`walker-b` copy; its own commit says "patching the old figure part by part is how her tube arms got through", and
`open-figures-2.py` grew from 561 to 1,068 lines in that round. Nothing in the four builders says they are closed to
new people, and `docs/ART_LINE.md` now carries a section on how to give an old shared figure a new face (P4). The
old figures are skinned, named people (a `skin-<id>` node on a full skeleton), so a builder who opens
`story-walkers.glb` finds a person ready to copy, and the copy passes the people checks, which measure stretched edges
and studio backdrop but not whether an arm ends in a hand.

**Recommendation.** Move the users first, then delete.

1. Now, before any more people are built: close the four builders to new people (proposed card
   `PEOPLE-OLD-FIGURES-CLOSED`, section 3): a first line in each saying it is closed and pointing at the chosen way,
   and a check that fails if a person is added to their lists or if a new builder imports or reads
   `story-walkers.glb`, `open-figures.glb`, `open-figures-2.glb` or `test-fighter.glb`.
2. Move the people. `MARIGOLD-REBUILD` moves Marigold. `PEOPLE-REBUILD-BORROWERS-1` to `-8` move the borrowers. Nothing
   moves the sixteen people who own one of these figures outright (P3).
3. Delete each file with its last user: `open-figures-2.py` and its `.glb` with the last of its ten; `open-figures.py`
   and its `.glb` with the Tin Town three and Nan Tallow; `story-walkers.py`, its `.glb`, `test-fighter.py` and
   `test-fighter.glb` with the four travellers and the last borrower; and with them `tools/art/story-people-poses.mjs`
   and `tools/blender/story-people-review.py` (used only to review these figures), their rows in
   `tools/test-blender-output.mjs` (lines 65 to 67 and 190), the old-body branches of the people view
   (`profile.width` and the shading choice in `story-people-view.js` lines 221 and 259), and the `-old` rows in
   `cast.js`.

**Guard.** None of these is in the released game, holds a save, or is on the "Keep these" list. `town/walkers.glb`
and `town-walkers.py` stay (the crowd far off, and the town view's people); only their use as a donor ends.

**Size.** `test-fighter.glb` 442,620 bytes, `story-walkers.glb` 1,392,608, `open-figures.glb` 952,828,
`open-figures-2.glb` 2,862,564: 5,650,620 bytes in `public/`. Builders 1,977 lines (105,724 bytes), plus
`story-people-poses.mjs` and `story-people-review.py` (449 lines, 22,336 bytes).

### P2. The carved Rook kept for the Tin Town folk (donor)

**What it is.** `tools/blender/scablands_folk_body.py` says of itself: "Recreate the near carved Rook used by the
seven original Scablands folk. The released fighter has its own jointed body. This private donor keeps the folk build
reproducible until their own fitting card replaces these costumes." `tools/blender/scablands-folk.py` dresses seven
folk on that carved body into `scablands/folk.glb`.

**Who uses it.** `src/world/scablands-scene.js` (lines 164, 177, 948) places `folk.glb` at Tin Town;
`src/world/brand-auntie.js` (line 11) lists its seven people. Auntie Solder and Moss now stand there on their own
bodies and the two Ash raiders on the Ash bodies, so `folk.glb` still draws the three Tin Town residents
(`tin-town-resident-1` to `-3`). `cast.js` lines 190 and 191 also lend two of its figures: `auntie-solder-folk` to Agnes
and Nan Sprocket, and `clinker-folk`, which is an Ash raider's body (`ash-man-raider-1_root`) under Clinker's name, to
Old Smoke on Market Day and to Slack, a boy of about twelve, at the Dead Mall.

**The current way.** As P1; for a crew body, `people-crew.py` (the carved crew bodies were retired by
`PEOPLE-REBUILD-CREW`).

**Evidence that it interferes.** The carved crew method that the crew rebuild retired lives on in a second file, as a
donor, by design. `clinker-folk` shares a name with Clinker and draws someone else, so a builder looking for Clinker
can land on it. `PEOPLE-REBUILD-BORROWERS` plans to delete `folk.glb` "when the last borrower has a body", but the
three Tin Town residents are drawn from it and are on no card, so that step cannot finish as written.

**Recommendation.** Move the users first (`PEOPLE-REBUILD-BORROWERS-3`, `-7`, `-8` and `PEOPLE-REBUILD-LATER-NIGHTS`
for Old Smoke; the residents need a card, P3), then delete both builders, `folk.glb` and their row in
`test-blender-output.mjs` (line 176 and the `crewLibraries` entry at line 481).

**Guard.** Behind `story-choices` and `story-everburn` (both off). Not in the released game.

**Size.** `folk.glb` 2,156,628 bytes; builders 849 lines (43,699 bytes).

### P3. Nineteen people on an old figure, on no card (the gap behind P1 and P2)

**What it is.** The rebuild cards cover the borrowers and the nights' cast, but not the people who own an old figure
outright. Without cards for them, the old files of P1 and P2 can never be deleted, and the next builder who needs one of
these people will start from the old figure, as Marigold's did.

| Old file | People who own a figure in it and are on no card |
| --- | --- |
| `open-figures-2.glb` | Finch, the three growers, Hetty, Bern, Sump, the Road Rats' lamp man and lookout (Marigold has `MARIGOLD-REBUILD`) |
| `open-figures.glb` | the Tin Town cook, porter and child (`tin-cook`, `tin-porter`, `tin-child`) |
| `story-walkers.glb` | Maud and Kit Bolt, Vera and Ned Spoke |
| `folk.glb` | the three Tin Town residents |

Some of them are written as named people with a sex and age in `CAST` (Finch, a boy of twelve; Hetty and Bern, women;
Sump, a man) and some are crowd figures with no row there (the growers, the Road Rats, the Tin Town three), which
`docs/ART_LINE.md` would build as a crowd figure far off unless they are seen close. Most of them are met close: they speak, keep a stall or
work beside the player in the threads (for example `market-day.js`, `radio-hill-voice.js`, `mall-road-toll.js`,
`burned-camp.js`), and the Tin Town cook is the gas run's learner.

**Recommendation.** Three cards in the board's form (section 3): `PEOPLE-REBUILD-OPEN-FIGURES` (the nine),
`PEOPLE-REBUILD-TIN-TOWN-FOLK` (the six in Tin Town) and `PEOPLE-REBUILD-TRAVELLERS` (the four). Each needs
photographs that only Codex's picture tool can make, from 11 December (`PEOPLE-PHOTOS-REST` would gain parts for
them), and shares the `story-people` lock. Which of them are people seen close, and which can stay crowd figures far
off, is Claude's call at the start of each card.

### P4. Art line sections that teach a carved or patched person (teaching)

`docs/ART_LINE.md` is what every art job reads first. Four places in it teach a way the jointed body replaced:

1. **The kit table** (line 150) sends "a person's head, a crowd figure far off" to `hull_model.py` with
   `town-walkers.py` as the worked example. A person's head is now carved by `people-head.py` (which uses
   `hull_model`'s measures) inside the jointed-body recipe; `town-walkers.py` carves whole still figures. Rewrite the
   row as "a crowd figure far off" alone, and point "a person's head" at `people-head.py`.
2. **"People"** (lines 392 to 412): seven of its bullets are about machines (the mixer truck, the roller, the loader)
   and the rest are lessons for carving a whole person as a hull (`round`, `ends_split`, a coat as one closed
   skirt). Move the machine bullets under vehicles and machines; keep the hull-figure bullets only as lessons for a
   crowd figure far off, or delete them.
3. **"Connected standing people"** (lines 905 to 933, 1 December) says "One continuous surface is right for a person
   who only stands", three days before Kyle chose the jointed body for every person seen close. Its lessons on masks,
   floor shadows and aprons still apply to clothes measured from photographs; the sentence above and the advice on
   carving arm and trunk as separate solids do not. Rewrite it into the jointed-body section.
4. **"A new face on an old shared figure"** (from line 1324, written today by MARIGOLD-FACE) teaches how to derive a
   stand-in face from another person's photographs and patch it onto an old figure. It says it is a stand-in only, and
   its own last point is that patching an old figure is how the tube arms got through. Its general lessons (hair
   under a brim, hair that shows its volume, a brim's shade, one judge across rounds) belong under the jointed-body
   recipe; the stand-in method should go, so that nobody repeats it for Finch, Hetty or Sump while their photographs
   are waited for.

**Recommendation.** Rewrite now (proposed card `ART-LINE-PEOPLE-TIDY`, Claude, docs only). About 80 lines change.

### P5. The retired Rook studies and their suites (dead, pinning)

**What it is.** The September and October attempts at Rook before the jointed body:

- the crew body P2 sculpt: `tools/blender/rook-p2.py` and five data files (`rook-p2-source.json`, `-landmarks.json`,
  `-paint-calibration.json`, `-garment-calibration.json`), and the hand studies' `first-person-p1-source.json` and
  `first-person-p2-source.json`;
- the hand proofs inside `tools/blender/first-person-gear.py`: the `--p1-rook` and `--p2-rook` modes, `hand_sides`
  to `hands_pose` and `build_hands` (about 350 of its 1,080 lines; the rest builds today's RPG and wrench and
  photographs today's hands, and stays);
- their suites: `tools/test-rook-p2-candidate.mjs`, `test-rook-p2-source.mjs`, `test-rook-p2-review.mjs`,
  `test-first-person-cloth.mjs`, `test-first-person-polish.mjs`, and parts of `test-first-person-contact.mjs`, with
  the helpers `tools/first-person-review.mjs` and `tools/first-person-contact.mjs`;
- their review sheets: `docs/board/looks/crew-p2/` (13 files), `first-person-p1/` (4), `first-person-p2/` (3).

**Who uses it.** Nothing the game loads. `tools/test-blender-output.mjs` line 149 runs `rook-p2.py --stage neutral`;
the suites run in the full night and in any lane whose files they name.

**The current way.** `people-crew.py` for the crew and `people-arms.py` for the arms (Kyle, 4 December 2026).

**Evidence that it interferes.** The rebuilds of 4 and 5 December had to edit these suites to keep them passing:
`84f0c74d9` ("Fit Rook to his photographed work clothes") edited `test-rook-p2-candidate.mjs`; `27a025c83` and
`f3c92b19c` ("Keep current game hands in the original first-person interaction check") edited the hand proofs'
suites. `test-first-person-polish.mjs` line 88 checks the exact bytes of all eight shipped hand files, so every new
round of arms has to re-record them in a retired proof's suite. `test-rook-p2-candidate.mjs` (112 KB) records the
hash of `people-crew.py` (lines 221, 309, 374), so any change to today's crew recipe runs a suite about a retired
sculpt.

**Recommendation.** Move first, then delete (proposed card `CREW-STUDIES-RETIRE`): carry any check that still guards
a shipped file (the hands' sockets, clips, tool budgets and grips) into `tools/test-first-person-gear.mjs`, then delete
the rest, the proof modes, `rook-p2.py` with its data, the `test-blender-output.mjs` row, and the three look folders
(HOW_WE_WORK section 8: a finished family keeps only its final sheet). The independent review rule (code that touches
checks) applies.

**Size.** About 18,500 lines: `rook-p2.py` and its data 12,704 lines and 380,605 bytes (10,996 lines and 291 KB of
it the source table), the suites and helpers 5,438 lines and 310,730 bytes, about 350 lines of
`first-person-gear.py`; sheets 648,515 bytes.

### P6. Asset pipeline sections that teach the Rook studies (teaching)

`docs/ASSET_PIPELINE.md` lines 68 to 307 are three recipes marked "unpromoted" (Rook P2, Rook first-person P1, Rook P2
sleeve and cloth), with commands to rebuild them, and line 52 still names `test-fighter` among the Wasteland recipes.
`docs/WASTELAND_ART.md` line 263 says the crew reference sheet serves "code-built figure variants". Delete these with
P5 and P7. About 240 lines (22,321 bytes).

`docs/board/plan-2026-12-03-foundations.md` step 6 (line 976) lists "Today's six ways" to make a person, written the
day before Kyle chose one: `crew-fighters.py` (gone), `story-walkers.py` with the two `open-figures` builders,
`scablands-folk.py`, `night-1.py`, `town-walkers.py`, `rescue-people.py`, and the hands in `first-person-gear.py`.
The page is a plan, deleted when `FOUNDATIONS-FINISH` merges; until then one line at step 6 pointing at the chosen way
would stop a reader taking the list as current.

### P7. The September study figure in the checks (pinning)

The night's browser scene `rigged-fighter` (`tools/scenarios/rigged-fighter.mjs` lines 46 and 47) answers every
request for a crew body with `test-fighter.glb`, so the fighter drawing code is checked against a body no player sees.
`tools/test-rigged-fighter.mjs` checks that file's exact bytes against a stored review (lines 85 to 97 and 271), and
`tools/fidelity-sheet.mjs` keeps a `test-fighter` mode. A change to `src/rigged-fighter.js` that suits the rebuilt
crew can fail against the study figure, or pass against it and fail in the game.

**Recommendation.** Point the scene at a current crew body (`crew/rook.glb`) and drop the stored-bytes check, then
delete the figure with P1 (proposed card `FIGHTER-STUDY-RETIRE`, which can be the first part of P1's last step).
**Size.** 442,620 bytes, and about 540 lines across the suite, the scene and the sheet tool's mode.

### P8. `src/world/open/looks/wall-town-figures-look.js` (dead, teaching)

Nothing imports it: it is not reached from `src/main.js`, and no suite, tool or doc names it. It dresses Ratchet's
people from the old figures: Magpie and a trader on `walker-b` and `walker-e` from `story-walkers.glb`, Ma Clutch on
`tin-cook`, Chain and a guard on the Road Rats, exactly the borrowing Kyle ruled out on 3 December. ART_LINE's
"WALL-TOWN-LOOK" paragraph (lines 46 to 54) describes the same handoff in its sentences on Ratchet's figure factory.
**Delete now** (228 lines, 13,927 bytes); trim those sentences with P4 (the note on bone names stays).

### P9. Source-sheet tools and picture-only scenes for the September crew and hands (dead)

`tools/art/crew-source-sheet.py`, `crew-w-source-inspect.py`, `crew-w-source-sheet.py` and `hands-source-sheet.py`
(listed in `tools/art/catalog.json`), `tools/art/story-people-sheet.py`, `story-people-body-sheet.py` and
`crew-body-sheet.py` (each named only by an old round's review note), and the browser scenes `art-source-hands` and
`crew-w-source-current`, which photograph the September reference sheets. `crew-w-source-current` is not on
`PICTURE_ONLY_SCENARIOS` in `tools/run-browser-scenarios.mjs`, so a night can still pick it. Nothing current reads any
of them; their sheets are the record of rounds long closed. **Delete** with a janitor card (`PEOPLE-JANITOR-OLD-SHEETS`,
section 3), with their catalog rows. About 690 lines, 40,729 bytes. Unsure only in one respect: `crew-fighters` and
`first-person-gear` scenes are still used, so the card checks that nothing they import is among these.

### P10. The list of expected failures in `tools/test-people-bodies.mjs` (pinning, keep)

Lines 362 to 402 list 39 bodies that are allowed to fail the body checks: the old Walkers (`town/walkers`), five
`story-walkers` figures (`walker-b` among them, with a patch of studio backdrop on it), two `open-figures` figures,
and the still poses of the helicopter, the skis and Brian. The list is meant to shrink ("Delete a check as soon as its
body passes"), and the check fails any new body that is not on it. It did not stop Marigold: her copy of `walker-b`
is not on the list and passed on its own, because the body checks measure stretched edges and studio backdrop, not
tube arms or missing hands. That is a gap in what the checks measure (the whole-body check now being written is meant
to close it), not a fault of the list. **Keep**; each row leaves with its body (P1, P2), and
`PEOPLE-OLD-FIGURES-CLOSED` stops new copies.

### P11. Still-pose people in released modes (competing, keep)

The helicopter's rescue people (`tools/blender/rescue-people.py`, eleven files in `public/assets/heli/people/`), the
skiers, the guide and the guests (`tools/blender/ski.py`) and Brian in the Lab (`tools/blender/lab-brian.py`) are
still figures with no arm joints. The rescue people walk by bobbing a still pose (`src/heli/heli-rescue-view.js` lines
376 to 438). They are in the released game and their replacement is not live, so they stay. `rescue-people.py` is also
the one other builder that starts from Quaternius's base body, posed and given plain colours, so a builder could take
it for a worked example; the art line's table does not name it, which is enough. Whether each needs a jointed body is
already Claude's decision on `PEOPLE-REBUILD-BORROWERS` ("a new card if Kyle wants it").

### P12. Box-and-cylinder fighters (current, keep)

`src/onfoot-figures.js` draws on-foot fighters from boxes, cylinders and balls. The released Mad Max Duel draws them
before the Wasteland is found (`src/combat-scene.js` line 751 asks for the jointed bodies only when Wasteland rules
apply), and SPEC 0.2 says Mad Max Duel "stays exactly as it is" until discovery. In the Wasteland they stand in while a
body loads, or for good when a body file fails to load (`src/rigged-fighter.js` lines 247 to 256; `src/world/ash-bodies.js`
lines 228 and 246, shown by `brand-ash-view.js`). **Keep** (guard: SPEC 0.2). The one risk is that a missing body
file shows as boxes rather than as a fault; the load error is recorded in `group.userData.loadErrors`, which no check
reads. A line in `PEOPLE-OLD-FIGURES-CLOSED` could make the people checks read it.

### P13. Current: keep

`tools/blender/people-story.py`, `people-crew.py`, `people-head.py`, `people-arms.py`, `people-walker.py`,
`people-wim.py`, `people-dace.py`, `people-moss.py`, `people-rell.py`, `crew_rig.py`, `crew_shell.py`,
`crew_review.py`, `ash_smotherer.py`, `child_proportions.py`, `people-arm-skin.mjs`, `people-arm-contact.mjs`;
`vesper-blackiron.py` (it runs `people-crew.py --only vesper` into a private folder for Vesper's own check);
`public/assets/models/wasteland/trial/base-woman.glb` (the plain woman for scale, read by `tools/test-walk-foot-slide.mjs`
and Wim's stand; `PEOPLE-REBUILD-BORROWERS` plans to empty `trial/` at the end, and that step must keep or move this
file); `town-walkers.py` and `town/walkers.glb` as the crowd far off; `src/world/story-people-view.js` (one way of
moving a story person; only its old-body branches go, P1); `first-person-gear.py`'s RPG, wrench and hand photographs.

### V1. ASSET_PIPELINE tells builders to carve a vehicle with `hull_model.py` directly (teaching)

`docs/ASSET_PIPELINE.md` lines 390 to 408, "Vehicles and anything that curves in every direction", say "Use
`tools/blender/hull_model.py` instead, with the fire truck in `tools/blender/town-trucks-1.py` as the worked example",
and walk the builder through writing the carving functions by hand. ART_LINE line 6 sends builders to this page for the
kits' instructions. The fire truck was built on 5 November, the day before `carve_object` existed. ART_LINE's kit table
now names `carve_object` (`tools/blender/photo_carve.py`) for vehicles and buildings and `hull_model.py` directly only for
what the table cannot reach; `carve_object` carries the lessons of the first carves (scale from measured spans, arches cut
and dark, noses and windscreens, masks saved for a look). ASSET_PIPELINE line 405 records what the old way cost: "Numbers
read by eye were 40 pixels out". Twelve recipes call `carve_hull` without `carve_object`. The newest vehicle, Dot's step
van (`tools/blender/day-4-bakery-van.py`, 6 December, loaded by `src/world/day-4-look.js`), imports `carve_hull` from
`hull_model` (line 34) and calls it directly (line 124), as this section teaches, although a van is what `carve_object`
was made for. Whether the van came out worse was not judged; the evidence is that the section was followed.
**Rewrite now**: vehicles and buildings by `carve_object` and its table (Dot's Diner, or `bully.py` for a vehicle);
`hull_model.py` directly only for a head, a far figure or a shape the table cannot describe (`rattler-photo.py`). Keep
the list of lessons as lessons. `town-trucks-1.py` and `rail-trains.py` stay: they are the recipes for their files and the
worked examples for the tow rig, wheels and lamps. About 10 lines change.

### V2. The box armor kit (competing, pinning)

`src/armor-kit-meshes.js` lines 84 to 133 build, for each of four kits, a kit of plain shapes: bull bar, guards, side
plates, hood plate, stacks, cage bars, saw discs, spikes, and a grey ball and an orange ball for smoke and fire. Line 227
keeps them when a kit model fails to load (`/* Keep the explicit loading/failure fallback. */`), and line 427 shows them
whenever the authored kit has not arrived, so they show while the model loads and for good if it never does. The released
fights draw the kits (`src/combat-scene.js` line 554; also `src/warlord-card-art.js` line 59). The current way is the
authored kit from `tools/blender/armor-kits.py`, one file per car in `public/assets/models/wasteland/kits/` (21 files).
SPEC section 0 names "Code-built primitive figures and kits as the final look" as the thing replaced, and ART_LINE lines
465 to 468 say a missing model should be reported, not covered by a box: the yard's roller and paver went unnoticed for
eleven days that way. `tools/test-armor-kit-visuals.mjs` lines 33 to 48 make the kit file fail to load and then check
"an ordinary car keeps its kit", that is, that the boxes show; three more tests build kits that cannot load in Node and so
check the boxes. A missing or misnamed kit file therefore fails no check and shows the player grey blocks on the car.
**Move users, then delete**: while a kit loads, show the car bare; when a load fails, draw nothing and report it where a
builder sees it; rewrite the four tests to hand in an authored kit, as `tools/test-armor-kit-authored.mjs` already does,
and to check that a failed load draws nothing and is reported; keep plates breaking off by copying the authored plate
(lines 542 to 548 already do). The authored kits are live in the released fights, so players lose nothing. Guard: armor
tiers, plates breaking off, the turret and magnet mounts, the Ash vehicles' "no generic kit" check and
`test-combat-replays` must still pass; a car with no kit file must show bare. Card `ARMOR-KIT-NO-BOXES` (section 3).
About 50 lines of builder, plus the box placement code, which was not counted. The boxes were read from the code, not seen
in a browser.

### V3. The Skyline's car doc says cars are built in code (teaching)

`docs/cars/nissan-skyline-gtr-r34.md` is the only page for one car, and FACTORY's car line asks the next builder for "the
closest existing model or recipe to start from", so the next car builder opens it. Its section "The donor (settled
here)" (lines 349 to 366) says "`tools/blender/` holds no car recipe ... So cars are built in code" and starts from the
Stuttgart 959-S in `src/classic-vehicles.js`; line 293 says "At most three rounds". The page never records that the
Skyline's body became a Blender loft from outlines measured off the photographs in its fourth round
(`tools/blender/cars/nissan-skyline-gtr-r34.py`, 28 October). **Rewrite now** with what was built, and the six-round
guide. Keep the code-built released cars (`classic-vehicles.js`, `unlock-vehicles.js`, `mclaren-f1-vehicle.js`,
`enzo-vehicle.js`, `koenigsegg-vehicle.js`): players drive them and the code is their only recipe. **Open question for
Claude**: for a new real car's body, is the current way the Skyline's loft (28 October) or `carve_object` (6 November,
which ART_LINE names for vehicles)? FACTORY says only "Blender recipe". The rewrite settles it. About 18 lines.

### V4. Recipes that still model what the game now draws in code (competing, pinning)

`tools/blender/scablands-everburn.py` lines 202 to 230 model the well's flame (four parts in `everburn.glb`, about 47 KB);
`src/world/scablands-scene.js` lines 951 to 952 remove every part named "flame" at load, and `src/world/everburn-fire.js`
draws the fire in code. `tools/blender/bowl-crush.py` lines 425 to 440 model eight flame tongues in `bowl/crush.glb`
(about 28 KB); `src/bowl/bowl-view.js` line 182 takes only the stacks and heaps and draws the fire itself.
`scablands-mall.py` models four sand drifts and `scablands-boneyard.py` a ground slab, which `scablands-scene.js` lines
311 to 316 and 349 to 352 remove. `tools/test-blender-output.mjs` lines 1947 to 1948 and 1952 require the Everburn flame
parts and materials in the model, while `tools/test-bowl-course.mjs` lines 312 to 313 check that "The model's cone flames
are not used": one test requires the old flame in the file and another requires the game to throw it away. A builder
making a new burning thing who copies the nearest recipe will model the flame in Blender, and the tests will pass it.
**Drop these parts at each model's next rebuild**, and in the same change delete the code that removes them and the
flame rows in the two tests. A rebuild needs a visual comparison and both models are live, so no model is rebuilt for
this alone. The Bowl's wall clearing is a "Keep these" item and is not touched. `town-food.py` lines 341 to 362 may be a
fifth case (the soup kitchen's flames beside the town view's sprite flames); that was not confirmed. About 50 recipe lines,
76 KB of model data, 15 lines of removing code.

### V5. "At most three rounds" in fifteen docs (teaching)

SPEC 0.11 now says rounds are "a guide, not a stop (Kyle, 16 November 2026; it was three, then six on 6 November)".
These still state a three-round limit, most of them citing SPEC 0.11: `docs/ARSENAL.md` 171, `docs/CIRCUITS.md` 895,
`docs/courses/eifel-crown.md` 280 and 384, `docs/courses/kogane-pass.md` 283, 420 and 579, `docs/EARNED_CARS.md` 354,
`docs/HELI_FIRE.md` 510 and 583, `docs/HELI_RESCUE.md` 440 and 535, `docs/HELI_SKIING.md` 151, `docs/LAB.md` 257,
`docs/PILOT_MAP.md` 221, `docs/WASTELAND_ART.md` 60, `docs/WASTELAND_WORLD.md` 393 and the Skyline page, line 293. A
builder working from a course or helicopter page stops at round three on a piece Kyle wants carried on while it improves.
**Rewrite now**, one line each: "rounds are a guide (SPEC 0.11)". Closed records in `docs/history/`, `docs/changes/` and
the look sheets stay as they are.

### V6. WASTELAND_WORLD section 9 and WASTELAND_ART's fitting rules (teaching)

`docs/WASTELAND_WORLD.md` section 9, "Art recipes" (lines 388 to 411), says "Three rounds at most" and "Round sheets are
made in Blender ... as Chrome is not available to Codex", and lists the recipes for Tin Town, the Boneyard, the mall, the
Everburn and the kit as the ones to follow. `docs/WASTELAND_ART.md` "Fitting existing models" rules 4 and 5 (lines 56 to
64) judge on sheets, allow three rounds, and keep the current art if a fitted model has not beaten it by round three.
These pages are where a Wasteland builder starts. The five recipes are still the only recipes for their files, so they
are current as recipes but not as examples for new work. **Rewrite now**: section 9 becomes a pointer to ART_LINE's kit
table, listing the five recipes as the sources of their files; rules 4 and 5 move to the six-round guide and to judging
in the game. Keep rule 7 ("Replace means remove") and rule 10 (no visible repeat on large ground, Kyle). About 24 lines.

### V7. ASSET_PIPELINE's opening, plan and prompts (teaching)

Lines 1 to 8 describe "ten playable cars", the Koenigsegg "authored directly in `src/koenigsegg-vehicle.js`" and "Image
generation supplies modeling references and runtime surface textures": cars in code and textures from generated
pictures, the two ways ART_LINE replaced, on the page ART_LINE sends builders to. "Next asset production steps" (lines
316 to 325) is a plan from the Redline days. **Rewrite the opening** as a short list of what the page holds, **delete the
plan**, and keep the two prompts (lines 357 to 373) under a heading that says they are records: they explain where
`alpine-granite.png` and `pine-bough.png` came from, and both are still used. The Rook sections (lines 68 to 307) are P6.
About 18 lines, 2.9 KB.

### V8. Two Scablands ground looks and two lights behind `scablands-realism` (competing, switched off)

`src/world/scablands-ground-look.js` (657 lines) opens by saying the ground is "drawn in code over plain colours ...
Nothing here is a picture file", yet lines 52 to 75 load ground photographs and branches through lines 198 to 479 draw a
second, photographed look when the trial is on. The light has a trial branch too (`src/render3d.js` line 371,
`src/scene-lighting.js` lines 12 to 14 and 123, `src/world/scablands.js` line 39), and `src/course.js` lines 89 to 94 add
things at every size. The whole Scablands is behind a `dev` switch, so no player reaches either look, but a builder who
changes the Scablands ground or light has to keep both working, and the file's first comment describes only the old one.
**Keep both** until the owed drive, frame check and Kyle's word on the trial; then fold the switch in and delete the
code-only branch and the trial light switch. **Correct the first comment now** so that it says the photographs exist
behind the switch. Guard: `test-world-composition` must pass, and the change touches only the Scablands ("Keep these"
names Summit's hillside and the monster truck rocks on other courses).

### V9. Fire and smoke from generated flipbook pictures (competing, low)

`src/combat-effects.js` (flipbooks generated on 23 September), `src/bowl/bowl-view.js`, the helicopter's `fire-fx.png`,
`flame-view.js` and `explosion.js` draw fire from pictures, beside `scrap-look.js`, which 50 files use. Builders still
reach for the flipbooks in new work (RACE-RAIDERS-FLY, 29 November), and no rule says which is current. **Keep**: released
modes use them. Add one line to ART_LINE step 4 saying the flipbooks are older and new fire uses `scrap-look.js`; each place
is redrawn when its own card comes.

### V10. The Lab's wind tunnel made two ways (dead)

`public/assets/models/lab/tunnel-parts.glb` (1.86 MB, from `tools/blender/lab-tunnel-parts.py`) and
`workshop-lesson-props.glb` (2.61 MB, from `lab-workshop-props.py`) are named by no file under `src/`; the Lab draws its
wind tunnel from `tools/art/lab-benches3.mjs`. `docs/LAB.md` line 254 still lists both Blender files as the Lab's art, and
only `tools/test-blender-output.mjs` reads them. The lessons findings decide them. 4.47 MB, 398 recipe lines.

### V11. Stale test comments and a false claim (pinning, minor)

`tools/test-blender-output.mjs` says the Scarab's round-3 model "waits for Claude's look verdict and a later install card"
(it is installed and loaded by `src/wasteland-vehicles.js`) and that the mall's model is kept out of `public/` (it is in
`public/` and loaded). `tools/test-town-view-art.mjs` line 57 says the peace endings read `peace-camp`, `peace-crane` and
`peace-props`; no file under `src/` does. ART_LINE line 434 cites `scablands-vehicles.py`, which EVERBURN-FURNACE-LOOK
removed; the lesson itself is still right. **Rewrite** the comments; mark the citation "(recipe since removed)".

### V12 and V13. Current, with a doubt

The Road Rats' buggy, bike and crate are drawn in code (`createHomeRideModel` in
`src/world/open/looks/home-raiders-look.js`) while carved buggies exist (`ash-raider-buggy.glb`, 6 December, by
`carve_object`). For keeping it: the Rats' Nest is itself a code-drawn site and Kyle chose code first on 11 November.
Against: the Ash buggy shows the carved way works for this kind of vehicle. No source makes either the old way. **Keep.**
The Scrapdome yard is drawn three times (`yard.glb` from `scrapdome-yard.py` for the Scrapdome and the Dig, the code-drawn
yard in `src/world/scablands-yard-look.js` for the Scablands, and `dome.glb` for the town screen), one per scene. **Keep**;
whether the Scablands drawing replaces the others when the Scablands goes live is a question for when it does.

### C1. The release gate is written four ways (competing)

HOW_WE_WORK rule 19 (amended on 7 December, `6b227097d` at 10:49) is the current release gate: the last Saturday night
and every night since cover every change, a change after the last night is covered by the lane tier since that night's
commit, and a failure behind an off switch never holds a release. Four older texts say otherwise, and the Release
Manager reads one of them at every release, because HOW_WE_WORK section 6 says "The Release Manager then follows
`docs/OPERATIONS.md`":

- `docs/OPERATIONS.md` line 108: "A release always needs full green on its exact final commit."
- `docs/CODEX_PLAYBOOK.md` lines 131 to 136 ("a later commit needs its own full pass before release"), 239 and 295 to 296.
- `docs/FACTORY.md` lines 305 (a `FULL TIER FOR RELEASE` hold), 313 to 314 and 323 ("a release full tier still runs
  alone").
- `SPEC.md` lines 218 to 221 in section 0, which outranks later SPEC text ("Before every release: the full tier on the
  exact commit being released. No exception"), and 1095 to 1096.

A Release Manager who follows OPERATIONS runs a full tier by hand that rule 19 does not ask for, about an hour of the
laptop. The status page draws a third version. `releaseCover` in `tools/build-status.mjs` (lines 445 to 470, written
31 minutes after the rule, `88430c726` at 11:20) answers "no" for any commit after the last night that changes more than
notes and board files, and "no" for any night since the full one that has standing failures, with no allowance for work
behind an off switch. It does not apply the rule's lane-tier allowance either. Nothing written says whether the status
page is meant to be stricter than the rule; the evidence fits both a deliberate choice and a gap.
**Rewrite** the doc lines so that each points at rule 19 and states nothing of its own, and **open a card** for
`releaseCover`: either it learns rule 19's two allowances, or a line beside it records that the status page is
deliberately stricter. Guard: keep "the list of standing failures never passes a release" and the `--strict` and `--full`
nights in `tools/full-check.mjs`; both match rule 19. About 20 doc lines, 1.5 KB.

### C2. SPEC, `package.json` and the switch file teach the September checks (teaching, competing)

`docs/README.md` line 3 sends every reader to SPEC first, `src/feature-flags.js` is the file every new switch edits,
and `npm run test:lane`, `test:merge` and `test:full` are the commands a newcomer finds first. AGENTS.md says the how-to
page wins over the SPEC, but a reader has to know that. What each teaches, against HOW_WE_WORK:

- SPEC line 1086 names a `smoke` tier; `tools/run-tests.mjs` line 147 refuses it.
- SPEC lines 1087, 1089, 1199 and 1201, and `package.json` lines 25 to 27, run the lane tier at eight jobs, the merge tier
  at twelve and the full tier at ten or twelve. Rule 7 allows four or fewer, and `tools/full-check.mjs` line 248 rejects a
  full run that is not four.
- SPEC line 1094 makes the merge tier the merge gate; HOW_WE_WORK section 4 says "Never the whole lane tier at the
  merge" (C4 shows what the merge tier runs).
- SPEC line 1098: "There is no overnight schedule." The night check runs at 04:00 from a Windows task.
- SPEC lines 1095 and 1287 to 1289 run browser scenes for every switch and every suite in every full check; the usual
  night runs a small set, and only Saturday runs everything.
- SPEC lines 218 to 219 stop feature merges after a night failure; HOW_WE_WORK section 5 lets merges continue while the
  fix goes first.
- SPEC line 1106 (section 4.4) and the first comment in `src/feature-flags.js` (lines 3 to 4) ask for "two full checks in
  a row" before a switch moves to `beta`; HOW_WE_WORK rules 18 and 19 leave switching on to Claude after the release gate.
- SPEC line 1210 keeps "the existing commands" until FND-06 lands; FND-06 landed in September.

**Rewrite**: section 0.5's two bullets first (section 0 outranks the rest), then sections 4.3, 4.4, the check lines in 7
and the check rows in 10, each as one line pointing at HOW_WE_WORK; the switch file's comment to cite HOW_WE_WORK
section 6. Set `package.json` `test:lane` and `test:full` to four jobs and remove `test:merge` with C4. The wave history in
SPEC section 12 is history and stays. About 60 SPEC lines (4.9 KB) become about six. A change to `package.json` makes the
lane pick every suite (`fullScope` in `run-tests.mjs`, line 371), so that part belongs in the C4 card, which runs the full
set once anyway.

### C3. `tools/night-check-codex.md` and `.ps1` (dead)

Added on 4 November (`ef0bd9fca`), from before Kyle gave the night check to Claude on 18 November
(`docs/CODEX_PLAYBOOK.md` lines 291 to 294; HOW_WE_WORK section 5). The script runs
`codex exec --dangerously-bypass-approvals-and-sandbox`, and the page tells Codex to wait for `FULL TIER FOR RELEASE`
holds and rerun failures, an older night. Only the script names the page; the Windows task runs `full-check.mjs`
directly; no doc, suite or tool names either file. Anyone who found and ran it would start Codex on the integration
folder with its sandbox and approvals turned off. **Delete now** (25 lines, 2,564 bytes). No guard needed.

### C4. Runner choices the how-to page no longer describes (competing, dead, pinning)

In `tools/run-tests.mjs`: the `merge` tier (lines 147, 153, 538; its help line 105 says "merge: all short suites"), the
`wide` value on the command line (lines 147, 151 to 152, 532, 620 to 623), `runSuites` (lines 176 to 201), and help line
115 on `DUEL_SKIP_CAMPAIGNS` "for older workflows". In `tools/run-browser-scenarios.mjs`: `--changed-since` as a
command-line choice (lines 447, 460, 479, 534, 551 to 553), with its echo in `tools/full-check.mjs` line 296.

The merge tier keeps every suite and drops only the campaign suite (line 538), so `npm run test:merge` runs about 800
suites, the 23 night-only suites among them, at twelve jobs: three times the jobs rule 7 allows, for a check HOW_WE_WORK
section 4 forbids at a merge. Its own help calls that "all short suites". The `night` tier's help (line 108) describes
the pick before QA-NIGHT-TIME-LIMIT; the night now asks for it with `--since HEAD` on a clean copy, which picks only the
smoke set, the guards and `--also`. The other three are reached only by their own test cases:
`tools/test-test-runner.mjs` (lines 22 to 23, 50, 78, 134 to 140, 177, 250, 259, 278 to 281, 566 to 571; line 278,
"merge tier retains every other suite once", holds the merge tier in place), `tools/test-build-status.mjs` line 620 and
`tools/test-browser-scenarios.mjs` lines 356 to 368, 512 and 607 to 608. `full-check.mjs` no longer passes
`--changed-since` (its own test, `test-full-check.mjs` line 832, calls that the "Old rule").

**Move the test cases, then delete** the four and correct the `night` help line, in one card (section 3). Nothing is
loosened: each test case goes with the behaviour it checked, and each changed line is recorded under rule 18. The card
changes `run-tests.mjs`, which makes the lane pick every suite, so it runs the full set once. Guard: keep
`wideSuitesForChanges` (the night imports it), `changedSelection` (the usual night's pick), the lane and night paths of
`selectPlan`, and `--also`. About 60 runner lines and 40 test lines, about 5 KB.

### C5. `LEGACY_SUITE_ORDER` (pinning)

`tools/run-tests.mjs` lines 10 to 94 hold a list of 80 suites "to preserve the established order during migration from
package.json", a migration finished in September. `discoverSuites` (lines 158 to 167) stops every run with "Required
test suites are missing" if any of the 80 is gone, and `tools/test-test-runner.mjs` lines 9 to 13 hold the list by count
and fingerprint ("migration preserves the exact complete legacy order"). `docs/ARCHITECTURE.md` line 50 teaches it.
All 80 files exist today, so nothing fails now; the trouble comes when a card retires one of them (for example
`test-stunt-trial`, `test-drift-trial`, `test-checkpoint-rush` or `test-milestones`): every run breaks until the runner and
the fingerprint are edited, and a changed fingerprint reads like a weakened test. Nothing depends on the order; the night
compares runs by suite name. **Move users, then delete**, in the C4 card: `discoverSuites` returns the core suite first,
then every `tools/test-*.mjs` in name order; the five test cases check that rule; ARCHITECTURE line 50 changes with it.
Guard: the core suite stays first, and the smoke, guard and night-only lists stay. 86 lines, 3,084 bytes.

### C6. `tools/integrate-lane.mjs` (competing as taught, dead in use)

`docs/OPERATIONS.md` lines 87 to 91 and the playbook's "Integrator command" (lines 198 to 224) teach it as the way to
merge a lane. Its run-log sentence ("<card> merged <sha>: lane n/n in ...") last appears for merges of 15 October
(`git log -G` on `docs/board/run-log.md`: `2c00345cd`, `abea3c951`, `ecc3ced6b`); every merge since is written by hand.
It accepts only the lane command's evidence (lines 41 to 48, "Require the targeted lane command."), so a card behind an
off switch, which runs the guards and its own suites under rule 23, cannot be merged with it, and it neither runs nor
records the merge's own checks. OPERATIONS also teaches a second way to remove a lane ("Recycling completed lanes on
Windows", lines 111 to 130, including "Do not use git worktree remove"), while HOW_WE_WORK section 8 removes a lane with
`git worktree remove`, never forced, and deletes its branch. **Rewrite** OPERATIONS lines 87 to 91 and 111 to 130 and the
playbook's section to HOW_WE_WORK sections 4 and 8, **then delete** `tools/integrate-lane.mjs` and
`tools/test-integrate-lane.mjs`. Guard: the steps that unlink a lane's shared folders before removing it must survive in
the text that stays. `QA-FACTORY-RECYCLE-JUNCTION` (backlog) owns the integrator's step for those shared folders and
would close with it. 315 lines, 21,615 bytes of code and test; about 55 doc lines.

### C7. `tools/test-p4-audio.mjs` holds the October sound bank (pinning)

Lines 186 to 191 hold two fingerprints of the sound bank and catalog as they stood before Phase 4, minus about 25
exclusion sets (lines 24 to 130) for every sound added since: Everburn, Night 1, the Ledger, the town, the Bowl, Home
Ground, Ratchet, the board, the open land. The playbook teaches the habit (line 150: "A new sound cue joins the old pin's
exclusion list in `test-p4-audio.mjs`"), and `docs/board/checks/test-audit.md` counts the sound bank snapshots among the
biggest causes of failures that only a pin caught. The suite has been touched by 101 commits. Its purpose, that no old
sound or credit changes unnoticed, is worth keeping for released sounds. **Card**: record the fingerprints once over
today's bank and catalog with a one-line reason (rule 18), keep a check per released sound, drop the exclusion sets and
the playbook line. This changes how the suite holds the bank, not what it protects; the card must show that every
released sound is still checked. About 110 lines, 9 KB of the 731-line suite. Thirty-nine other suites hold a fingerprint;
most hold today's art or replays and were not read closely.

### C8. Docs that still teach `npm test` and the whole run by day (teaching)

`docs/ARCHITECTURE.md` lines 48 to 60 offer `npm test` with `DUEL_SKIP_CAMPAIGNS` "for a quicker complete regression
pass"; `docs/GRAPHICS_ITERATION.md` line 63 says "Run `npm test` and `npm run build`" (`npm test` runs every suite one at
a time). The playbook's step 5 (lines 79 to 82) says daytime builds add no browser checks, where HOW_WE_WORK sections 3
and 4 have the card name its browser scene and look and the merge run them. `docs/board/parked.md` lines 8 to 9 say a
passing full tier resumes feature merges (4 October). `.codex/agents/test_runner.toml` line 6 points at "a tier from
AGENTS.md", which lists none now. **Rewrite** each to point at HOW_WE_WORK section 3. About 25 lines, 1.8 KB.
`README.md` (lines 1055 and 1072) and `docs/VERIFICATION.md` teach the older way too; they are reported only, because no
lane edits them.

### C9. Six finished change notes kept by the hygiene check (pinning)

`tools/test-repo-hygiene.mjs` lines 29 to 32 let six notes stay in `docs/changes/` with no open card: `DEEP-LIFE`,
`DRIVE-LESSON-3`, `DRIVE-LESSON-FINISH`, `HELI-PAY-CONTINUE`, `LAB-TUNE` and `LESSONS-V2-LINES` ("Historical change notes
with live readers"). The readers are mostly the current docs, which send the reader to a note for a table:
`docs/DRIVING_LESSONS.md` lines 156 and 494, `docs/LAB.md` line 190, `docs/THE_DEEP.md` line 173 and
`docs/HELICOPTER.md` line 253 (the pay table behind `src/heli/heli-pay.js`). One suite reads a note
(`tools/test-drive-lesson-lines.mjs` line 22 reads `LESSONS-V2-LINES.md`). HOW_WE_WORK section 4 deletes a card's note at
its merge, once anything that must outlive the card has moved into the current docs. The notes sit beside the change notes
builders read for current work. **Move each table into its doc**, point the suite at the lesson doc, **then delete** the
notes and the list (its fixture in `tools/test-repo-hygiene-rules.mjs` lines 183 to 188 changes with it). Guard: the
helicopter's pay table moves before its note goes. 1,033 lines, 67,653 bytes.

### C10. The two standing failures (pinning)

`docs/board/checks/standing-failures.json` holds two entries from 5 November under `QA-STANDING-BROWSER`. The first
excuses a High frame failure; rule 8 now times High only when its scene changes. On 8 December the frame stage failed
with "Competing heavy work remains after frame timing; packet discarded." and the night counted it as new, because the
night matches a failure to an entry by its words (`full-check.mjs` lines 521 to 545). So the entry excuses nothing and
only misleads a reader. The second says "no second measurement is allowed", an older rule. **`QA-STANDING-BROWSER`
rewrites or clears both** at its next night reading. 16 lines.

### C11. `docs/board/checks/test-audit.md` (teaching, low)

The audit of 24 October still says "the night full tier runs every importer" (lines 63 to 76); the full tier now runs on
Saturdays only. Line 97 keeps `test-arena-shove` in lanes; it is now a night-only suite. `tools/run-tests.mjs` line 237
cites the page for the timings behind nine night-only suites. **Copy the nine timings** into that comment **and delete
the page**, or mark its "now" sections as of 24 October. 589 lines, 42,632 bytes.

### C12. Names in the scene lists that match no scene (dead)

`QUIET_SCENARIOS` in `tools/run-browser-scenarios.mjs` (lines 427, 428, 433) names `convoy-tanker-art`,
`first-person-polish` and `vesper-art`, which are suites, not scenes; no `tools/scenarios/` file has those names. The area
prefix `circuit-` (line 70) matches no scene. **Delete now**: three names and one prefix.

## 3. Proposed cards (not on the board)

```yaml
  - id: PEOPLE-OLD-FIGURES-CLOSED
    title: "Close the old shared figures to new people: a first line in each old builder and a check that fails on a new borrower"
    owner: "claude"
    model: "sonnet"
    cloud: "no"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/PEOPLE-OLD-FIGURES-CLOSED.md"
    # The four builders of P1 and the two of P2 say on their first line that they are closed, and name the chosen way.
    # A check (in test-story-people or test-blender-output) fails if any of their person lists grows, or if any other
    # builder reads story-walkers.glb, open-figures.glb, open-figures-2.glb, folk.glb or test-fighter.glb.
    # Optional: the people checks read rigged-fighter's and ash-bodies' load errors.

  - id: ART-LINE-PEOPLE-TIDY
    title: "The art line teaches one way to make a person: rewrite the four places that teach a carved or patched one"
    owner: "claude"
    model: "opus"
    cloud: "yes"
    lane: "ART"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/ART-LINE-PEOPLE-TIDY.md"
    # P4 and P8's paragraph. Docs only: test-board and test-repo-hygiene.

  - id: PEOPLE-REBUILD-OPEN-FIGURES
    title: "Finch, the three growers, Hetty, Bern, Sump and the two Road Rats on bodies of their own"
    owner: "claude"
    model: "opus"
    cloud: "no"
    lane: "ART"
    size: "L"
    status: "backlog"
    needs: [PEOPLE-PHOTOS-REST, MARIGOLD-REBUILD]
    locks: ["story-people"]
    details: "docs/board/cards/PEOPLE-REBUILD-OPEN-FIGURES.md"
    # Ends with open-figures-2.py and open-figures-2.glb deleted (P1).

  - id: PEOPLE-REBUILD-TIN-TOWN-FOLK
    title: "Tin Town's cook, porter and child and its three residents on bodies of their own"
    owner: "claude"
    model: "opus"
    cloud: "no"
    lane: "ART"
    size: "M"
    status: "backlog"
    needs: [PEOPLE-PHOTOS-REST]
    locks: ["story-people"]
    details: "docs/board/cards/PEOPLE-REBUILD-TIN-TOWN-FOLK.md"
    # The child is built from the child's table. Ends with open-figures.* and, after the borrowers, folk.glb and its
    # two builders deleted (P1, P2).

  - id: PEOPLE-REBUILD-TRAVELLERS
    title: "Maud and Kit Bolt and Vera and Ned Spoke on bodies of their own"
    owner: "claude"
    model: "opus"
    cloud: "no"
    lane: "ART"
    size: "M"
    status: "backlog"
    needs: [PEOPLE-PHOTOS-REST]
    locks: ["story-people"]
    details: "docs/board/cards/PEOPLE-REBUILD-TRAVELLERS.md"
    # Ned is a teenager: the child's table's row for 14. With PEOPLE-REBUILD-BORROWERS's last step, story-walkers.*,
    # test-fighter.* and FIGHTER-STUDY-RETIRE close the chain (P1, P7).

  - id: FIGHTER-STUDY-RETIRE
    title: "The rigged-fighter scene and its suite check a current crew body, not the September study figure"
    owner: "codex"
    model: "sol"
    cloud: "no"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/FIGHTER-STUDY-RETIRE.md"
    # P7. test-fighter.glb itself is deleted later, with story-walkers (P1).

  - id: CREW-STUDIES-RETIRE
    title: "Delete the Rook P2 sculpt and the first-person P1 and P2 hand proofs, keeping every check of a shipped file"
    owner: "codex"
    model: "sol"
    cloud: "no"
    lane: "QA"
    size: "M"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/CREW-STUDIES-RETIRE.md"
    # P5 and P6. One independent review (checks change).

  - id: PEOPLE-JANITOR-OLD-SHEETS
    title: "Delete the September source-sheet tools and picture scenes for the crew and hands"
    owner: "codex"
    model: "sol"
    cloud: "yes"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/PEOPLE-JANITOR-OLD-SHEETS.md"
    # P8 and P9.

  - id: ART-DOCS-KITS-TIDY
    title: "Make ASSET_PIPELINE, WASTELAND_WORLD, WASTELAND_ART, the Skyline page and fifteen round limits teach today's kits and the six-round guide"
    owner: "claude"
    model: "opus"
    cloud: "yes"
    lane: "ART"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/ART-DOCS-KITS-TIDY.md"
    # V1, V3 (Claude settles how a new car's body is built), V5, V6, V7, the V8 first comment, the V9 line in ART_LINE, V11.
    # Could run with ART-LINE-PEOPLE-TIDY.

  - id: ARMOR-KIT-NO-BOXES
    title: "A kit that is loading or missing draws nothing and is reported; the box kit and its tests go"
    owner: "codex"
    model: "sol"
    cloud: "no"
    lane: "RENDER"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/ARMOR-KIT-NO-BOXES.md"
    # V2. Released fights: armor-kit-visuals scene and test-combat-replays.

  - id: CHECKS-ONE-RELEASE-GATE
    title: "Point every older release and check text at HOW_WE_WORK: OPERATIONS, the playbook, FACTORY, SPEC, ARCHITECTURE, GRAPHICS_ITERATION, the switch file's comment"
    owner: "claude"
    model: "sonnet"
    cloud: "yes"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/CHECKS-ONE-RELEASE-GATE.md"
    # C1 (doc lines), C2 (SPEC and the switch comment), C8. Never README.md or docs/VERIFICATION.md.

  - id: RELEASE-COVER-RULE-19
    title: "The status page's release answer follows rule 19, or says why it is stricter"
    owner: "claude"
    model: "opus"
    cloud: "no"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/RELEASE-COVER-RULE-19.md"
    # C1 (tools/build-status.mjs releaseCover). Claude decides which; Codex may build it.

  - id: RUNNER-OLD-CHOICES
    title: "Remove the merge tier, the wide value, runSuites, --changed-since and the frozen suite order from the runners"
    owner: "codex"
    model: "sol"
    cloud: "no"
    lane: "QA"
    size: "M"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/RUNNER-OLD-CHOICES.md"
    # C4, C5 and the package.json lines of C2. Changes run-tests.mjs, so the full set runs once.

  - id: INTEGRATE-LANE-RETIRE
    title: "Teach the merge and lane removal from HOW_WE_WORK only, then delete integrate-lane.mjs and its test"
    owner: "codex"
    model: "sol"
    cloud: "yes"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/INTEGRATE-LANE-RETIRE.md"
    # C6. Closes QA-FACTORY-RECYCLE-JUNCTION. Keep the steps that unlink a lane's shared folders.

  - id: P4-AUDIO-PIN-TODAY
    title: "Record the sound bank fingerprint once over today's bank and drop the exclusion lists"
    owner: "codex"
    model: "sol"
    cloud: "yes"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/P4-AUDIO-PIN-TODAY.md"
    # C7. Every released sound stays checked; one independent review.

  - id: CHECKS-JANITOR-OLD
    title: "Delete the Codex night script, the dead scene names, the October test audit and the six kept change notes"
    owner: "codex"
    model: "sol"
    cloud: "yes"
    lane: "QA"
    size: "S"
    status: "ready"
    needs: []
    locks: []
    details: "docs/board/cards/CHECKS-JANITOR-OLD.md"
    # C3, C9 (tables move into their docs first), C11, C12.
```

## 4. Checked and found clean

People:

- Every builder that writes a body the game loads today (`people-*.py`, the crew fitter, the Ash men) reads only the
  base body from the art library, the person's own photographs and the shared libraries (`crew_rig`, `crew_shell`,
  `crew_review`, `ash_smotherer`, `people-head`, `child_proportions`). None imports `story-walkers.glb`,
  `open-figures*.glb`, `folk.glb`, `test-fighter.glb` or `scablands_folk_body.py`.
- `vesper-blackiron.py` runs the current crew recipe; it is not a second way.
- Movement has one way per kind of person: the story people's posing code, the crew's twelve movements and the Ash
  men's clips. No second walk cycle competes with them; the helicopter's bobbing still poses are P11.
- The child's table is the only source of a child's proportions; nothing scales an adult down.
- `test-story-people.mjs` records the stand-in table (lines 189 to 208) on purpose, so each batch updates it; it holds
  no old output in place.

The checks:

- Every suite named in `NIGHT_ONLY_SUITES` (23), `SMOKE_SUITES` (6) and `LANE_GUARDS` (3), every shared-file owner suite
  and every path the runner reads by name in `tools/run-tests.mjs` exists.
- The seven laptop-only suites that HOW_WE_WORK section 4 names all exist.
- The 25 main game scenes all exist, and every switch they ask for is on, as HOW_WE_WORK requires. Every one of the 346
  scenes matches an area row, and every area path exists. The picture-only, real-time and frame-stage lists name only
  scenes that exist.
- `tools/full-check.mjs` matches HOW_WE_WORK section 5: the usual night and Saturday, the two time limits, frames only
  with a pass on record and a changed scene, combat only for combat files, the last night's failures, picture-only scenes
  left out. `--strict` and `--full` still force a full night, which rule 19 needs.
- The Windows task "The Duel full check" runs exactly the command HOW_WE_WORK names.
- The playbook's table of checks (section 7) and its cloud section (15) match HOW_WE_WORK apart from the lines in C1, C6,
  C7 and C8; FACTORY section 1 matches.
- The 17 night records in `docs/board/checks/` (416 KB) are all read by the status page's release answer, and none is spare
  yet; `full-tier.json` (17 November) is the current full-tier record.

Vehicles, buildings, props, ground and sky:

- The Blender recipes made before the photo kits (`scablands-kit`, `-mall`, `-tintown`, `-everburn`, `-boneyard`,
  `longhaul`, `scarab`, `town-machines-1`, `town-homes`, `town-dome`, `town-stages`, `town-water`, `bowl-crush`,
  `bowl-trucks`, `town-sanitation`, `town-vane`, `water-works`, `scrapdome-yard`, `armor-kits`, `magnus-magnet`): each is
  the only recipe for a file the game loads, so each is current apart from the parts in V4.
- Done properly already: `scablands-vehicles.py` was removed (only the citation in V11 is left); Big Bess has no stand-in
  car; the earlier car prototypes in ASSET_PIPELINE are gone.
- No model falls back to another model. The one choice between two files (`src/lab/lab-scene.js` line 172, a wreck by
  lesson kind) is deliberate.
- Every texture in `public/assets/textures` is named somewhere in `src/`, and every far-off track kit model is loaded.
- The course world has one file per job, as ARCHITECTURE says; no second sky, fog or ground. Fog and background are set
  only in separate scenes (the Dig, the town screen, skiing, the Lab, the Deep, the rear view).
- The Everburn's props reuse `kit.glb`, the adapt-first way; Cinder's ember pot drawn in code does a different job.
- Plain blocks inside carved recipes (`town-outposts.py`, `town-safety.py`) are parts, which ART_LINE allows.
- The car exporters in `tools/art/` write review pictures outside `public/`; the Lab's Node model scripts are its recipe.
- Outside this audit but worth a card of its own: about 29.5 MB of models built with today's kits ship in `public/` and
  nothing loads them yet: `rail/rail-trains.glb` and `rail-props.glb` (6.5 MB; `rail-trains.py` is the worked example in
  ART_LINE and ASSET_PIPELINE, yet its model has never been seen in play), `scablands/crew-favours.glb` (4.05 MB), the sea
  set (7.3 MB; Act 5's `sea-lines.js` is not reached from `main.js`), the peace set (7.1 MB) and the two Lab files in V10.

## 5. Where the method fell short

- The import graph from `src/main.js` finds code, not assets. The cast list builds its file names by joining strings
  (`'skin-' + asset`), so a search for a file name misses who draws what. The cast list had to be run to list each
  body's file.
- The Blender builders borrow from one another by reading a model file or running another builder (`runpy`), which
  the import graph cannot see. Each builder's reads had to be searched for by hand.
- A file can be partly current and partly retired (`first-person-gear.py`, `story-people-view.js`). The classes fit
  files badly in such cases; the findings name the parts.
- The method asks whether an item is live, but the worst interference here came from a live file used the wrong way
  (an old figure as a donor), not from a dead one. The question that found it was "what does each current builder
  read?", followed by "what does each old builder read?".
- The rebuild plan's own tidying steps were checked against the cast list; that is how the gap in P3 was found. The
  method did not ask for it.
- For a check, "is it live" means "does a tool or a person run it". Tools were traced by import and by the command text
  they run; people were traced only through the run log. A builder who types `npm run test:merge` by habit leaves no
  record, and the run log keeps 400 lines, so the integrator's disuse (C6) rests on the log's history in git.
- Fingerprint pins were surveyed by pattern only (39 suites hold one). Only `test-p4-audio.mjs` was read closely,
  because the playbook teaches adding to its exclusion list.
- The minutes each retired scene costs on a Saturday were not measured, because the audit ran no checks.
- For vehicles and ground, file names built by joining strings (track kits, Lab parts, the Deep, the Scablands
  photographs) were traced by hand; a path made another way could hide a user. The Deep's list names `giant-clam` and
  `sunken-boat`, and no loader was found that names them, but the Deep may read its list whole.
- The audit did not check that every car that can wear a kit has a kit file (21 exist), nor how long the box kit shows
  while a kit loads.
- No source says how a new real car's body is built (the Skyline's loft or `carve_object`); V3 asks for it.
