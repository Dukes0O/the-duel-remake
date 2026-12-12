# The Duel factory: production lines as graphs

Kyle, 12 October 2026: the workflow review showed the work runs in a line, one
thing after another. This plan turns it into a factory: three production
lines (feature, course, car, world), each drawn as a graph of steps with arrows
for "must finish first". Steps without an arrow between them run at the same
time. Shared files are named as locks, so collisions are planned instead of
found at merge. The review page is
https://claude.ai/artifact/Y2aWZKfpCRxsqyj8k34RtJ.

This file is the design packet for the FAC cards. It wins over older playbook
and SPEC text about test tiers, merge order and when heavy checks run.

## 1. Decisions (Kyle agreed to every recommendation, 12 October 2026)

1. **Test by what changed.** A lane runs the smoke set plus the suites that
   import or read the changed files. No "run everything" fallback for an
   unmapped game file; the full check covers it. (FAC-01)
2. **Merge as soon as it is green.** One targeted lane run, a build and one
   review. A merge with no conflict does not run again. A conflict fix runs
   the targeted run once more. (FAC-02)
3. **The night check.** One batch once a day while Kyle sleeps, sized to
   what was merged since the last night, with the full run on Saturday
   (`docs/HOW_WE_WORK.md` section 5). It checks a copy of one commit, so builders keep
   building and merging while it runs; only its frame step needs the laptop
   to itself. A short report names any merge that broke something; its fix
   goes first and other merges continue. (FAC-03, then FAC-FULL-CHECK)
4. **Release.** The release gate of `docs/HOW_WE_WORK.md` section 6 (rule
   19), real saves never touched, no rollback build kept. Claude decides
   go-live (AGENTS rule 18, Kyle, 15 October).
5. **Kyle sets direction.** Art and sound picks are Claude's, with six
   rounds as a guide and not a stop (SPEC 0.11). Kyle can overrule anything.
6. **Work in progress limits.** At most six build lanes at once across all
   lines, no more than three of them course lanes, each test run `--jobs 4`
   or fewer. The laptop has 20 threads; the full check's frame step runs alone. A world
   uses as many of the six as its graph allows (The Deep starts six: five
   Codex cards and Claude's water look).

## 2. Locks: the shared files

A card lists the locks it holds in `locks:`. Two cards holding the same lock
never build at the same time; the board shows the second as waiting.

| Lock | Files | Removed by |
|---|---|---|
| `circuit-registry` | `src/circuits/index.js`, circuit lines in `src/feature-flags.js`, `src/course-access.js`, `src/race-field.js`, `start-preview.bat`, stage numbers | FAC-04 (each course registers itself) |
| `reference-laps` | `src/generated/reference-laps.json` (one line) | FAC-04 (one file per course) |
| `replay-fixtures` | `tools/replays/recorded-inputs.json`, `expected-fingerprints.json`, the hash in `salt-flats-controls.json` | FAC-04 (one case file per course) |
| `world-signatures` | baseline map in `tools/test-world-composition.mjs` | FAC-04 (one file per course) |
| `busy-game-files` | `src/game.js`, `src/main.js`, `src/render3d.js`, `src/app.js` | stays; one owner at a time |
| `save-shape` | a change to what is already saved: renaming, moving or removing a saved field, a save's version number, a migration, `tools/fixtures/saves/` | stays; save checker required. A card that only adds new fields, each read with a default when an older save lacks it, takes no lock (Kyle, 9 December 2026); its independent review checks that an older save still loads |
| `career-storage` | `src/career-budget.js`, `src/career-backup.js`, `src/career-copy.js`, `src/career-recovery.js`, `src/career-save-signal.js`, `src/show-board.js`, `src/show-board-client.js`, `tools/career-copy-plugin.mjs`, `tools/show-board-plugin.mjs` | stays; independent review required |
| `audio-mix` | `src/audio-output.js` mastering | stays |
| `sound-bank` | `src/sound-bank.js` cue registry | stays; one card adding cues at a time |
| `surfaces` | `src/race-surfaces.js` surface and tyre tables | stays; one card changing surfaces at a time |
| `track-kit-placement` | `src/track-kits.js`, named kit collision transforms in `src/track-script-course.js` | stays; one placement-hook builder at a time, frozen readers do not edit |
| `release` | switch flips, README, VERIFICATION, COURSE_ACCESS | stays; one release at a time, several cards per release |
| `bowl-floor` | `src/bowl/bowl-course.js`, the Bowl's wall pieces in `src/course.js`, the Bowl's branch in `src/sim-contacts.js` | BOWL-FINISH |
| `bowl-night` | `src/bowl/bowl-night.js`, `src/bowl/bowl-show.js` | BOWL-FINISH |
| `bowl-screens` | `src/bowl/bowl-screens.js`, `src/bowl/bowl-screens.css` | BOWL-FINISH |
| `bowl-rivals` | `src/bowl/bowl-rivals.js` | BOWL-FINISH |
| `walk-solids` | `src/world/scablands-solids.js`, the walking outlines and loaders under `src/world/` (`*-walk*.js`), the rule that frees a walker from a wall | stays; one card fitting walking solids at a time |

After FAC-04, a new course holds only `release`, and only at release time.

`src/bowl/bowl-lines.js` has no lock: each Bowl card adds its own lines and cue names there, and two cards' additions
are joined at the merge.

A merge under `walk-solids` also runs every browser scenario that places a person by script at a changed site
(`git grep -l` in `tools/scenarios/` for the site's name and its table of positions), and the weapon looks
`look-bop-gun`, `look-taser`, `look-night-2-fight` and `look-fight-hit-feel`. On 5 December 2026 a round that
returns a body placed inside a wall to where it last stood was merged without `look-bop-gun`, whose stance was
inside the pump house wall, and the failure first showed two hours later inside another card's check. A scenario
that fails only because its scripted stance is now inside a wall is corrected at the merge by moving the stance to
open ground, with its expected numbers unchanged.

## 3. The production lines

Arrows mean "must finish first". Steps on the same row run at the same time.
Kyle, 28 October 2026: courses and cars are built on staged lines (below),
not in one large job each, so stages run in parallel, reuse comes first and
every stage has its own check.
Who: **K** Kyle, **C** Claude, **X** Codex, **T** test machine.

### Course line (staged; Kyle, 28 October 2026; up to three courses at once)

Each course moves through numbered stages. A stage is one card on the board,
named `<COURSE>-C1` to `<COURSE>-C7`, made in one go by
`node tools/new-line-cards.mjs course <id> "<Name>"`. A stage starts only when
the stages it needs have passed their gate; stages on the same row run at once.

```mermaid
flowchart LR
  P[C: C0 packet] --> REF[X: C1 reference and reuse list]
  P --> ROAD[X: C2 rough road, plain shapes]
  REF --> KIT[X: C4 scenery rounds, max 3; C judges]
  ROAD --> PACE[X: C3 pace and reference lap]
  ROAD & KIT --> LAND[X: C5 landmark, water, sound]
  PACE & LAND --> FIN[C: C6 finishing pass]
  FIN --> REL[X then C: C7 dev switch, full check, release]
```

| Stage | Done when (the gate) | Who judges |
|---|---|---|
| C0 packet | The checklist in section 6 is answered in `docs/courses/<id>.md` | Claude |
| C1 reference and reuse | Photos or descriptions of the real place (landforms, trees, buildings, road edges, light) and a reuse list: which existing kits, models, textures and sounds fit, from `public/assets/`, `C:/Users/kyleb/dev/art-library/` and other courses. New art only where nothing fits | Claude |
| C2 rough road | `src/circuits/<id>.js` drives end to end with existing kits; drive-through check clean; `test-circuits.mjs` passes; a lap feels right on the keyboard (Claude drives it) | Claude |
| C3 pace | Field pace and the reference lap file; computer drivers finish without crashes on every difficulty | Tests |
| C4 scenery | Reused kits placed first; new models as Blender recipes, about six rounds (a guide, SPEC 0.11), one comparison sheet per round under `docs/board/looks/<id>/` | Claude, on pictures |
| C5 landmark, water, sound | The signature landmark, the lake or water body (fire bucket), burnable forest decision, ambient sound cues | Claude |
| C6 finishing pass | Claude drives every sector on Casual and Pro; pictures to Kyle | Claude |
| C7 release | Switch on behind `dev`, full check including frames, then live with the next batch | Release Manager |

- Real places, original roads: a course may take its setting, landforms,
  plants and buildings from a famous racing region; its layout is our own.
- Reverse, dusk and night versions come almost free from a finished course
  (`src/circuit-variants.js`); add them at C7 unless the packet says no.
- Switch-on rehearsal: the course's own test runs with its switch on in the
  lane, so counts and signatures move with the course.

### Car line (staged; Kyle, 28 October 2026; up to two cars at once)

Stage cards `<CAR>-V1` to `<CAR>-V7`, made by
`node tools/new-line-cards.mjs car <id> "<Name>"`.

```mermaid
flowchart LR
  P[C: V0 packet] --> REF[X: V1 photo set and donor]
  P --> NUM[X: V4 handling numbers]
  P --> SND[X: V5 engine sound]
  REF --> SHAPE[X: V2 shape, max 3 rounds; C judges on photos]
  SHAPE --> PAINT[X: V3 detail, lights, paint, damage]
  NUM & SND & PAINT --> EARN[X: V6 price or earn rule, garage and shop]
  EARN --> REL[C: V7 drive it, frames, release]
```

| Stage | Done when (the gate) | Who judges |
|---|---|---|
| V0 packet | `docs/cars/<id>.md`: what the car is, class, top speed and acceleration targets against the current cars, price or earn rule, sound character | Claude |
| V1 photos and donor | At least six reference photos (front, rear, sides, three-quarter, interior glimpse) noted by source; the closest existing model or recipe to start from | Claude |
| V2 shape | Blender recipe; side, front, top and three-quarter compared against the photos on one sheet; about six rounds (a guide, SPEC 0.11) | Claude, against photos |
| V3 detail | Lights, wheels, mirrors, paint options, damage and dirt; triangle and texture budgets met | Claude |
| V4 handling | Car numbers in config; lap times against two current cars on two courses inside the packet targets; replay fingerprints of other cars unchanged | Tests |
| V5 sound | Engine and shift sounds from the sound catalog recipe; loudness matched | Claude, by listening tool numbers |
| V6 earn or buy | Shop or earned-car rule, garage card, upgrades | Tests |
| V7 release | Claude drives it on three courses; frame check with a field of it; live with the next batch | Release Manager |

- Every real car is judged against photos, never a description.
- Reuse first: an existing body, wheel set, interior or sound is the start
  point when it is close.

### Feature line

```mermaid
flowchart LR
  P[C: feature packet] --> T[X: tests first]
  P --> A[X: sound cues / art, if any]
  T --> B[X: build]
  A --> B
  B --> V[T: targeted run + one review]
  V --> M[X: merge, dev switch]
  M --> N[T: full check]
  N --> REL[X: release batch]
```

- The packet answers every open question first: numbers, CPU behaviour, what
  the switch changes, sound cues and loudness, which locks it needs.
- A feature that needs `busy-game-files` or `save-shape` holds that lock. Adding a new saved field with a default is not a
  `save-shape` change; if a card finds while building that it must change or migrate an existing field, it takes the lock
  then.

### World line (The Deep is the first)

```mermaid
flowchart LR
  P[C: world packet per coast] --> L[C: look test, max 3 rounds]
  P --> SIM[X: simulation surface]
  P --> SAVE[X: save fields + save checker]
  P --> SND[X: sound cues]
  L --> ART[X: art set]
  SIM & ART --> Z1[course line: coast 1]
  SIM & ART --> Z2[course line: coast 2]
  SIM & ART --> Z3[course line: coast 3]
  SAVE & SND & Z1 --> R1[release coast 1]
  R1 --> R2[release coast 2] --> R3[release coast 3]
```

- Art, simulation, saves and sound are separate lanes with separate files.
- Each coast is a course-line run inside the world, reusing the course DAG.

### Art line

Models that have to look real are built by [ART_LINE.md](ART_LINE.md): the
method, which kit suits which shape, and what to watch for. Every art job reads
it first. **The list grows:** whoever finds a new kind of fault, Kyle, Claude or
a job, adds it there in the same commit as the fix. Claude adds a verdict's new
fault before sending the next round. Tasks stay short, with one piece first and
a worked example, because long lists failed.

## 4. The factory build order (FAC cards)

```mermaid
flowchart LR
  F1[FAC-01 test picker] --> F2[FAC-02 merge on green]
  F1 --> F3[FAC-03 full check + report]
  F1 --> F4[FAC-04 course kit: register by files]
  F4 --> F5[FAC-05 counts read from the course list]
  F1 --> F7[FAC-07 browser checks: one build, parallel]
  F4 --> F8[FAC-08 drive-through check]
  F6[FAC-06 lean board + locks field]
  F2 & F3 & F5 & F6 --> GO[three course lanes at once]
```

FAC-01, FAC-06 and FAC-07 can start at once. FAC-04 and FAC-05 need the
`circuit-registry` lock, so no new course work starts until they merge.

## 5. Cards

- **FAC-01 Test picker (Claude, done in this lane).** Selection follows
  imports plus the paths each file names (`new URL(...)`, `join(root,...)`,
  `'../public/...'+name`, runtime `'assets/...'`) and `// test-reads:` lines.
  Only build configs, lockfiles and the runner itself select everything.
  `src/config.js` is game data and follows its importers.
- **FAC-02 Merge on green (Codex, OPS).** Change AGENTS and the playbook to
  drop the re-run on a conflict-free merge and the one-at-a-time queue wait.
  Integrator script merges, runs the janitor and writes the run-log line from
  the test result. Acceptance: two green lanes merge within five minutes. (That script was removed in December 2026;
  `docs/HOW_WE_WORK.md` section 4 describes the merge.)
- **FAC-03 The full check (Codex, TOOL).** `tools/full-check.mjs`: full tier
  `--jobs 4`, frame check (both qualities, busiest view, eight cars),
  combat balance (`--check`, current rules), browser scenarios; writes
  `docs/board/checks/night-<date>.json` and a short report that names
  the first merge after the last green full check for each failure. Kyle
  approves the Windows scheduled task himself. FAC-FULL-CHECK runs the
  stages in a detached sibling copy of one commit while builders keep
  merging. Only frames need the laptop alone; other stages count toward
  the heavy-job limit (rule 7). The command is
  `node tools/full-check.mjs --idle-awake --no-push`.
- **FAC-04 Course kit (Claude design, Codex build, SIM).** Each circuit file
  exports its manifest (id, flag, state, price, grandPrix, releaseOrder,
  driver). `src/circuits/index.js` discovers circuit files and sorts by
  releaseOrder. Flags, prices, Grand Prix list and preview flags derive from
  the manifests. Reference laps, replay cases and world signatures become one
  file per course. Replay fingerprints stay exact.
- **FAC-05 Derived counts (Codex, TOOL).** The about 30 hard-coded course,
  flag and signature counts in 14 suites read their numbers from the course
  list. Per-course price, flag and order checks move into
  `test-circuit-<id>.mjs`. Changed assertions are listed in the change note.
- **FAC-06 Lean board (Codex Director).** Open cards only, one short entry
  each, details in `docs/board/cards/<id>.md`; finished cards leave at merge.
  `tools/board.mjs` reads `locks:` and holds a card whose lock is taken.
  Fix the YAML error at board.yaml line 4567.
- **FAC-07 Browser checks (Codex, TOOL).** Build the QA bundle once per run
  and run scenarios side by side with private ports and profiles.
- **FAC-08 Drive-through check (Codex, TOOL).** An automated lap per
  difficulty that flags leaving the road surface, passing through solid
  barriers, and objects floating above the ground. Runs on course cards.

## 6. The packet checklist

Every course, feature and world starts with a Claude packet that answers
these before any lane starts, so builders never stop to ask:

1. What the player sees and does, in a few sentences.
2. Numbers: speeds, prices, counts, timings, thresholds.
3. The graph: cards, who owns each, arrows, which start at once.
4. Contracts between parallel lanes: data formats, ids, events, cue names.
5. Locks each card holds, and the files each card owns.
6. What stays exact: fingerprints, signatures, saves, other courses.
7. The switch, and what turning it on changes (counts, lists, prices).
8. Sound cues and loudness; art sources and the look target.
9. How it is checked: the card's own suites, the guards, the night check,
   the drive-through check, and Claude's go-live (`docs/HOW_WE_WORK.md`).
10. Water and trees (Kyle, 14 October 2026): where the course's lake or
    other body of water is (every new course has one, for the helicopter's
    fire bucket), and whether its forest can burn (`docs/HELI_FIRE.md`
    section 4.1); a burnable course orders its burnt look with its art.

The first packets written this way: `docs/FACTORY.md` itself (FAC cards)
and `docs/THE_DEEP.md` section 10.

Under item 9, for enemies that walk (Claude, 5 December 2026): a card for a fight, a raid or anything where enemies
walk to targets asks for a test that walks one enemy from every entry to every target with the real walking data,
failing when a route is empty or a place does not change for five seconds, and for one unscripted minute in its
browser scenario with nobody placed by script. Claude plays the merged step by hand (`tools/hand-drive.mjs`) in the
hour it merges, before the next card builds on it, printing each enemy's place and walking target every few seconds.
`NIGHTS-RAID` passed 148 suites and its look scenario, which placed every raider by script, and in the hand play
every raider stood still once the nearest lamp was out.

## 7. Who runs which session

- **Claude, design session:** packets, look judging, finishing passes.
  One packet unblocks a whole course or feature graph.
- **Claude, build sessions (Sonnet):** Claude-owned cards in their own lanes.
- **Codex Director:** keeps every line full within the limits in section 1.
- **Codex lanes:** one card each; three course lanes at most.
- **The full check:** once a day, by default while Kyle sleeps, on a copy of
  one commit; only its frame step takes the laptop alone.

## 8. Taking a heavy-job turn (every chat, Claude QA-SHARED-HEAVY-ADMISSION, 15 October 2026)

A heavy job is a lane or full gate, a build, a balance run, a browser check,
a hand drive or a Blender render. At most three run at once across every
chat, and at most two of them use a browser or the graphics card (rule 7,
Kyle, 10 December 2026). The Director keeps the laptop's schedule (Kyle, 10
December 2026): no session books the laptop for itself. Since 11 December 2026
(Kyle) the laptop runs as a queue: a job of 90 minutes or less that is not
alone waits for the next free place and needs no booking; only longer jobs,
alone jobs and hand plays are booked.

**The command is `node tools/laptop-turn.mjs`** (LAPTOP-TURNS). It counts only the turns in its own file,
`C:\Users\kyleb\.duel-laptop\schedule.json` (the home folder: every shell sees the same one; the old place, `%LOCALAPPDATA%`, was
a different file for the Claude app's own sessions, LAPTOP-TURNS-PATH), so it works in a Codex lane too; the jobs a session starts without it are not seen.

- `wait <who> <minutes> [--browser]` before a heavy job and `release <who>` after. It grants an ordinary turn (90 minutes or
  less since 11 December 2026, not alone; the Director sets the number) on the Director's standing approval, at once, when fewer than three turns are held
  (fewer than two for `--browser`: a browser, a hand drive, Blender or the graphics card) and no closed window or booked time is in the
  way. A job that would run into a closed window waits until it ends. One that is longer or alone is refused with the reason: it is a request.
- `request <who> <job> <minutes> [--alone] [--browser] [--after HH:MM] [--before HH:MM]` files a request and prints its number. The
  Director approves it at a time, refuses it (with a reason) or assigns a time unasked. `wait <who> --booking <n>` waits for that
  time and takes the booking, with its own length and `--alone`.
  `approve` and `assign` write the seat's line on the booking (`SEAT_LINES` in `tools/laptop-turn.mjs`), or the session when given
  `--session <id>`; the Watcher (`tools/watcher-checks.mjs`, run by line-watch) wakes that session once, up to 35 minutes before its
  time, to run `wait <seat> --booking <n>`, and tells the Director once of a booking that lapsed unused.
- The doorbell (`tools/doorbell.mjs`, WATCHER-DOORBELL) is what wakes the Director when something happens, so nobody checks on a timer.
  `doorbell watch` is a plain loop with no Claude in it; every 2 minutes it looks for a Codex lane whose log has ended, a branch with a new
  push, a change note newly saying "ready to merge", a question file, a booking starting within 2 minutes, a booking that lapsed, a branch
  waiting over 3 hours, and a free gap, and writes each finding once to `~/.duel-laptop/doorbell.jsonl`. `doorbell wait` blocks until a line
  nobody has read exists, or a booking is 2 minutes away, then prints the lines and exits: the Director runs it as a background command, and
  its exit wakes the Director with the list. A restart ends background commands, so the alarm clock stays as the fallback (hourly): it starts
  `doorbell watch` if it is not running and reminds the Director to start `wait` again. Nothing is lost while nobody waits, because lines stay
  until read (`doorbell read` also prints them). The first look only records the branches it sees, so nothing old rings. `doorbell ring <kind>
  <words>` writes a line at once; a lane's run script can call it when the lane exits, but `watch` finds the exit within 2 minutes anyway.
- Every HH:MM is the laptop's own (Windows') clock, which on 10 December 2026 read an hour ahead of Node's: the tool asks Windows for its
  offset.
- `status` shows who holds what, who is waiting and why (a job waiting for a turn is listed until it starts or its process ends), the next
  closed windows and the open requests, and which schedule file it read. A lane tier longer than its stated minutes keeps its turn while it
  makes progress: each suite that finishes renews it, and it is freed only after the stated minutes plus 15 with no suite finishing (a suite
  is stopped by the runner after 15 minutes, LANE-TIER-LONG-SUITES). A turn whose process is gone, or held past its minutes
  plus 15, is freed with a note. The closed windows (Kyle's video calls, the night check, any hold) and the Director's commands
  (`close`, `open`, `approve`, `refuse`, `assign`, `standing`) are the Director's alone: they need `--director` and are refused from a
  lane folder (under the integration folder's `.lanes`, or on a
  `lane/`, `codex/` or `cloud/` branch).
- The tools that start heavy work take a turn themselves: `run-tests.mjs` (a lane tier or a few suites is an ordinary turn; a full tier
  needs `--booking <n>`), `run-browser-scenarios.mjs` (a browser turn; `--timing-only` is alone, so it needs `--booking <n>`),
  `hand-drive.mjs start` (a sitting: `--booking <n>`, held until `stop`) and `full-check.mjs` (the night check takes its own window and is
  never stopped), and since LAPTOP-TURNS-GAPS `browser-harness.mjs` started directly, `fidelity-sheet.mjs` and `build-vesper.mjs` (the Blender
  renders; each counts as using the graphics card). A Blender run started by hand with no script (`blender -b ...`) is not hooked: wait for
  a turn yourself. `--no-turn` skips it for a suite run inside a job that already holds a turn. `npm run build` has no wrapper: wait for
  it yourself. A release's own checks set `LAPTOP_TURN_EXEMPT=1`.

Frame timing still needs the laptop alone (rule 8). What a release needs is
`docs/HOW_WE_WORK.md` section 6 (rule 19).

The factory's status for Kyle's Command Center is `node tools/factory-status.mjs` (FACTORY-STATUS-FEED). It reads the board, 
the staff roster, the run log, the switches, the bulletin and the hand-back branches, writes nothing, and prints one JSON 
document in under five seconds. Its output is never committed: the repository is public. It does not fetch, so the reader 
that runs it fetches `origin` first when it wants fresh branches.
