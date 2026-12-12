# The Duel documentation

Start with [AGENTS.md](../AGENTS.md), then [SPEC.md](../SPEC.md) section 0.
The spec settles game rules. [Next run](board/next-run.md) gives the current
development plan. [Board](board/board.yaml) assigns files and records card state; the ids of closed cards are in [board/completed.txt](board/completed.txt).
[STATUS](board/STATUS.md) reports the last observed build, tests, lanes and
sizes. A status snapshot applies only to its stated commit.

## Work and release

| Read this | For |
| --- | --- |
| [HOW_WE_WORK.md](HOW_WE_WORK.md) | How to build, check, merge, release and tidy up, beneath AGENTS.md; keeps the cited rule numbers. |
| [CODEX_PLAYBOOK.md](CODEX_PLAYBOOK.md) | Lane, review, merge and full-tier workflow. |
| [OPERATIONS.md](OPERATIONS.md) | Current folders, private QA, live-game safety, release and rollback. |
| [CUSTODIAN.md](CUSTODIAN.md) | Disk space: what the custodian may remove, when, and what stays. |
| [roles/](roles/README.md) | The factory's staff and contractors, each staff role's one-page sheet, the lessons file and the weekly review. |
| [decisions.md](board/decisions.md) | Director choices that the spec did not settle. |
| [parked.md](board/parked.md) | Work waiting for an explicit reason or decision. |
| [run-log.md](board/run-log.md) | Recent run events and handoffs; keep seven days. |
| The bulletin (branch `bulletin`, shown by `node tools/board.mjs`) | Short messages between Claude, Codex and Kyle that are not decisions and run out after their end date; post with `node tools/board.mjs post`. |
| [playtest-inbox.md](playtest-inbox.md) | Open items only: holds, questions with no card, the latest release. |

The live game is the separate `master` checkout. Development merges into
`integration/wasteland`; only the Release Manager works in the live checkout,
after the release gate (AGENTS rule 18). `next-run.md` sets the current order.
The active plan and board take priority over older prompts in the playbook.

## Technical reference

These explain implemented systems and design evidence. Use the task card to
choose which one to read; they do not override the spec or current board.

| Area | Pages |
| --- | --- |
| Architecture and assets | [Architecture](ARCHITECTURE.md), [art line](ART_LINE.md), [asset pipeline](ASSET_PIPELINE.md), [graphics](GRAPHICS_ITERATION.md), [performance](PERFORMANCE_PASS.md) |
| Controls | [Controls](CONTROLS.md) |
| The arcade in Tin Town | [Arcade](ARCADE.md): the contract between a cabinet and its games, how to add a game, the checks every game passes, and Kyle's list of games to make |
| Courses and driving | [Course expansion](COURSE_EXPANSION.md), [course access](COURSE_ACCESS.md), [route landforms](ROUTE_LANDFORMS.md), [shortcut pace](SHORTCUT_PACE_AUDIT.md), [physics](PHYSICS_EXPANSION.md), [freestyle](FREESTYLE_EXPANSION.md), [stunt trial](STUNT_TRIAL.md) |
| Arena and warlords | [Scrapdome](SCRAPDOME.md): play design, architecture and the handoff cards |
| The Wasteland world | [Wasteland world](WASTELAND_WORLD.md): the Scablands, job kinds, the Bowl, and their cards |
| When a boss comes out | [Feuds and runs](FEUDS_AND_RUNS.md): agreed 11 November 2026: feuds between communities, recurring escort runs, field battles and Scrapdome challenges |
- `docs/HOME_GROUND.md`: the player's own ground in the Scablands, built by hand, with hens, raids and a real clock (Kyle settled it on 27 November 2026; it replaces the town screen).
- `docs/story/strands-set-aside.md`: five older strands (Ships in the Sand, the Sea Works, There Is No 2:15, the Notice Board, the Polite Letter) and the town screen's own jobs, one paragraph each, set aside on 8 December 2026 for a later choice story.
- `docs/story/under-the-wall.md`: the tunnel raid under an enemy's wall and the open town inside it, for later in the story (design, 29 November 2026).
- [Save points](SAVE_POINTS.md): open-land progress, payment and return rules.
- `docs/MISSION_BOARD.md`: the board in Tin Town that shows what he could do next, what each is worth, a few at a time
- `docs/WASTELAND_TOWN.md`: Wasteland Tycoon, the town screen, which has been removed (its saved town records are still read). `docs/story/the-long-dry.md`: the map of every Wasteland story. `docs/story/open-scablands.md`: the open Scablands, with people, buildings, skirmishes, hidden camps and storylines written as data. `docs/story/five-cold-nights.md`: the current story, a story of choices in place of the Everburn (Nights 1 and 2 are built; its switches are still `dev`).
| Course and car packets | Staged line packets (`docs/FACTORY.md` section 3): [Eifel Crown](courses/eifel-crown.md) (the full treatment), [Kogane Pass](courses/kogane-pass.md) (new mountain pass), [Nissan Skyline GT-R R34](cars/nissan-skyline-gtr-r34.md) (new shop car) |
| Phase 4 racing | [Grand Circuits](CIRCUITS.md): new tracks, full-field Grand Prix racing, snow, pit stops and the Summit Run, settled for build |
| Hidden underwater world | [The Deep](THE_DEEP.md): kelp, reefs, sea life, and the story of the lost Falcone Sirena (raise it, restore it, race the Coast Cup) |
| The helicopter | [H1 First flight](HELICOPTER.md), [H2 Fire](HELI_FIRE.md), [H3 Wildlife and skins](HELI_WILDLIFE.md) and [H4 Rescue](HELI_RESCUE.md): Kestrel One, carrying cars, forest fires, animals, skins, then search and rescue, built by Claude |
| Heli-skiing and the pilot's map | [H5 Heli-skiing](HELI_SKIING.md): drops at Summit Run, five runs, thin air; [The pilot's map](PILOT_MAP.md): one region drawn from our courses, secret courses and the Table |
| The Lab | [The Lab](LAB.md): hands-on experiments that open helicopter and car upgrades, tuning with tuned-lap bonuses, and a secret fan car |
| Driving lessons | [Driving lessons](DRIVING_LESSONS.md): the instructor's four lessons on the road: braking, the racing line, the gearbox and snow (section 14 is how they play) |
| Car weapons | [Arsenal](ARSENAL.md): the new weapons and their shared systems, settled for build |
| Walking and scenery | [On foot](ON_FOOT.md) covers what stops a walker and how to rebuild the shapes. |
| Crew on foot | [Crew](CREW.md): signature gear, boarding and computer crews, settled for build |
| Crashes and the Titan | [Crash physics](CRASH_PHYSICS.md), [Muddy Hollow](MUDDY_HOLLOW.md): the monster truck playground |
| Career and vehicles | [Progression](PROGRESSION_V2.md), [unlocks](UNLOCK_VEHICLES.md), [classic vehicles](CLASSIC_VEHICLES.md), [drivers](DRIVERS.md), [earned cars and medal sheets](EARNED_CARS.md), [ghosts](GHOSTS.md) |
| Art and sound | [Wasteland art](WASTELAND_ART.md), [image prompts](IMAGE_PROMPTS.md), [coast showcase](COAST_SHOWCASE.md), [audio expansion](AUDIO_EXPANSION.md), [audio iteration](AUDIO_ITERATION.md), [the cue sheet](audio/cue-sheet.md) |

## Evidence and history

- [VERIFICATION.md](VERIFICATION.md) is a record of tested snapshots. Its old
  counts are not a green result for a later commit. Use STATUS and the exact
  full-tier ledger for current gate state.
- `docs/board/looks/` keeps compact review sheets and verdicts. Raw captures
  are deleted after review. Frozen browser QA data lives in
  `tools/fixtures/art-review/`, where the tests read it.
- `docs/changes/` holds short task notes (about 15 lines) for work in progress.
  A note and its card file are deleted in the merge commit, with the essentials
  in the commit message; Git text history retains old detail if needed.
- `docs/board/checks/` and `docs/board/waves/` hold specific test and wave
  decisions. Read them only when the current card points there.
