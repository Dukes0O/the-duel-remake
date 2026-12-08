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

**Progress.** People (bodies and movement): done. Vehicles, buildings, props, ground, roads and sky: in progress.
The story's form, the town, the lessons and the checks: in progress.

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
| Vehicles, buildings, props | (to follow) | |
| Ground, roads and sky | (to follow) | |
| The story's form | (to follow) | |
| The town | (to follow) | |
| The lessons | (to follow) | |
| The checks | (to follow) | |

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
