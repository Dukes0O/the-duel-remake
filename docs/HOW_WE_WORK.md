# How we work

`AGENTS.md` holds Kyle's three lines and the protections. This page says how to carry them out. Each paragraph keeps
the rule number that cards, notes and tools cite, so "rule 13" or "rule 23" still points to one place. Each rule is
stated once. Only Kyle adds a rule (`AGENTS.md`, "Rules are added only by Kyle").

## 1. Who works on what

- `node tools/board.mjs` shows the split. Codex starts only cards listed under CODEX CAN START NOW. A card with
  `owner: claude` is Claude's (design, rules, looks, sound, releases). Every card for Codex names the model that builds
  it: Astra for graphics and physics, Sol for the rest.
- **Kyle sets direction (rule 15).** Claude makes the art and sound picks. A count of rounds or slices is not a limit:
  a card gets another round or slice for as long as each one makes it better. When two in a row have not, change the
  method (SPEC 0.11).
- **Limits (rule 14).** At most six build lanes at once, no more than three of them course lanes. A lane is one card's
  own folder. A card lists its locks (`locks:`, `docs/FACTORY.md` section 2), and two cards with the same lock never
  build at once. Edits to the board, the inbox and `STATUS.md` on integration are committed at once.
- **The hiring check (rule 24, Kyle, 9 December 2026).** Before starting any new agent session, answer these in the
  message or card that starts it:
  1. Do we even need a new agent session, or can a plain script, a checklist or an existing session's turn do it?
  2. Is it a contractor (one card or one line, ending with its work) or staff (a standing role)?
  3. Does a staff role on the roster (`docs/roles/README.md`) already cover it?
  4. For staff: is its role sheet written first?
  5. Are its model and effort set? A cloud session's first turn waits until Kyle has set them and typed "go".
  6. Is it on the roster, or named as a line in `docs/board/next-run.md`?
  7. When does it end, and who archives it?
- **Questions (rule 16).** Claude answers a question in the card's own file, under "Claude answers", and clears its
  `waiting_on` in the same commit. The inbox carries only questions and notes that have no card.

## 2. Building a card

- Keep race rules repeatable from seed and inputs, and runnable without graphics. Use the seeded generator in
  `src/rng.js` for simulation randomness. The renderer, HUD and menus never change race state.
- Put a new player feature behind a switch in `src/feature-flags.js`. Name the sound cue for every game event a card
  adds.
- Stay inside the card's own files and named hooks. Ask the Director to re-slice the card when another file is needed.
- Use readable code and LF line endings. Unpack a packed file when rewriting it.
- A card that changes or replaces a job, a rule or a screen brings every older suite and browser scenario that names
  it up to date in the same card, or removes it with the reason on the **Removed** line. Search `tools/` for the job's
  id and name before calling the card done.
- **The change note (rule 5).** `docs/changes/<card>.md`, about 15 lines at most: what changed, the checks run and on
  which commit, any changed assertion with its reason, any re-recorded race fingerprint, and a **Removed** line naming
  what the work replaced and removed. Record less: one short `run-log.md` line per merge and per night check, and no
  commit whose only purpose is a result or a status.
- **Thirty minutes (rule 4)** at most on any one failure or tool problem. Then write what is known in one short note,
  make a card if needed, and go back to building.

## 3. The checks the builder runs

Each check runs once, at the builder, on a branch with current `integration/wasteland` merged in.

- **The card names its checks** before code: the one to three checks that prove its claim, and the laptop-only checks
  it needs (a browser scenario, a look, a frame check). A card names at most one scripted drive that proves a job can
  be finished. Prefer checking behaviour over pinning exact numbers. Checks that do not drive prove the rules; what a
  player would meet is found by hand, in Claude's drive and then Kyle's.
- **An ordinary card (rules 1 and 11)** runs its own checks, the lane tier once
  (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`. The lane tier runs the smoke set,
  the replay and world-signature guards, and the suites that import a changed file or name its path within two steps,
  never through a hub and never for importing a shared file (`docs/CODEX_PLAYBOOK.md` section 7). A long suite (three
  minutes or more alone; `NIGHT_ONLY_SUITES` in `tools/run-tests.mjs`) runs in a lane only when the card names it, in
  its narrowest form. The lane tier prints the long suites it left to the night.
- **A card behind an off switch (rule 23)** runs a smaller set instead, once, and merges when that is green. A card
  qualifies when a player cannot reach what it adds (its switch is `dev` or off) and it changes no save, no pay and
  nothing the released game does with the switch off. The set is the card's own checks, the four guards and the build:
  `node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter test-combat-replays --filter test-world-composition --filter <each suite the card names>`
  and `npm run build`. Nothing waits for a hand drive, a look or a browser scenario. The wide suites run on the merged
  batch in the night check, and Claude drives the merged game a batch of cards at a time. A card that touches saves or
  pay, or changes released behaviour, is an ordinary card.
- **After a fix, and a pass that still counts (rule 19).** A fix runs only the suites picked for the files changed
  since the card's run (`node tools/run-tests.mjs --tier lane --changed --since <that run's commit> --jobs 4`), or for
  an off-switch card the checks it touched and the guards. Never redo a passing check. A pass counts for a later commit
  when only docs, the board, notes, art sheets or files no test reads changed since. A frame-check pass counts while
  the scene and its code are unchanged.
- **An unreliable suite (rule 3)** that fails with no game code changed since it last passed gets one rerun on the same
  commit. If the rerun passes, carry on and open a small card. It never holds a merge.
- **A changed assertion (rule 18)** is recorded with its reason, and Claude reviews it in writing: why it changes, and
  that nothing is loosened. For an off-switch card that review may follow the merge. A deliberate change that moves
  pinned numbers (replays, lap times, counts) re-records them with a one-line reason each. That is not weakening a
  test.
- **Docs, notes and board-only changes** run `node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs`.
- **No new test machinery (rule 10)**, such as guards, negative controls, harness recipes or scenario frameworks,
  unless a card asks for it. Write a new test only when it proves the card's point.
- **Extra helpers (rule 6)**, such as a critic, a second reviewer, a save checker or a balance analyst, only for work
  that touches saves, releases, money and pay, or art rounds.

## 4. The merge

- **Merge as soon as it is green (rule 12).** Two clean lanes never wait for each other. The merge does not repeat the
  builder's checks. With no conflict in code, the laptop runs only the four guards, the card's own suites, the
  laptop-only suites when the change touches their areas (`test-course-kit`, `test-earned-cars-ui`, `test-medals`,
  `test-drive-through`, `test-full-check`, `test-salt-flats`, `test-salt-flats-art`), the card's browser scenario and
  look, and `npm run build` on the merged result. Never the whole lane tier at the merge. A code conflict resolved at
  the merge reruns only the suites for those files.
- **Reviews by kind (rule 17).** Code, saves, money and pay, and design numbers get one independent review. Documents
  and rule wording that Kyle or Claude already decided get none. A reviewer's fixes go back for confirmation only when
  the review found a real fault. Line length and style notes never hold a merge.
- **Small faults are fixed at the merge.** Anything that needs another round becomes a card.
- **The merge's commit message** carries the change note's essentials. The same commit deletes the note and the card's
  file (`docs/board/cards/<id>.md`). A finished card never stays in `docs/board/cards/`. A design that must outlive the
  card moves into the current docs for its area first, and the card names which.
- **After each batch of merges** the laptop pushes `integration/wasteland` to GitHub as a plain fast-forward, so that
  Codex's cloud reads the current cards and rules. At session end, run `node tools/build-status.mjs` and include
  `docs/board/STATUS.md` in that commit. A status snapshot never grants a pass to another commit.
- **Cockpit (rule 20).** Kyle follows the build in Cockpit, project "The Duel" (`pers-the-duel`). Each task's notes
  name its board cards, and `tools/cockpit-sync.py` sets task status from the board. Run it after every batch of merges
  and at session end, by its full path, through
  `C:\Users\kyleb\dev\command-center\scripts\run_command_center_postgres.ps1`. It never holds a merge. A card with no
  task gets one.

## 5. The night check, heavy jobs and frames

- **The night check (rules 2 and 13)** runs at 04:00 with a six-hour ceiling (Windows task "The Duel full check"), on
  a copy of one commit: `node tools/full-check.mjs --idle-awake --no-push`. The builder already ran the suites and
  scenes that reach a change when its card merged, so on a usual night the check runs only what a player meets every
  day and what is left over, and on Saturday it runs everything (Kyle, 8 December 2026: five to seven hours of checks
  every day is too much). The report says what it ran and why. Nobody chooses the size by hand.
  - **No night check:** nothing was merged since the last night that ran, or only docs, board, notes, art sheets or
    files no test reads.
  - **On a usual night** the check runs the smoke set, the four guards, the scenarios that guard saved progress or pay, the
    main-game scenarios (`MAIN_GAME_SCENARIOS` in `tools/run-browser-scenarios.mjs`: races, the menus, the Bowl, the
    hidden road, the arena, on foot, the helicopter, the Lab and the Deep; only what a player can reach, so none needs a
    switch that is off), and any scenario whose own file or helper changed. Combat balance runs when a combat file
    changed, and the frame check when the timed scene or its code changed since the last frame pass; with no frame pass
    on record, the frame check runs only on Saturday. The suites and scenarios that reach a change only through its
    wider area or its imports, and the long drives, also run only on Saturday. A usual night's check takes about an
    hour.
  - **The full night** is Saturday's: the full tier (always `--jobs 4`), the frame check, combat balance and every
    browser scenario but the picture-only ones.
  - **Picture-only scenarios** (`PICTURE_ONLY_SCENARIOS`), which take pictures for a look review and check nothing a
    player meets, leave every night, Saturday's too, when their card closes. One runs again when its own files change.
  - **The time budget:** the browser stage starts no scenario once the night's budget is spent: an hour and a half on
    a usual night (`USUAL_NIGHT_BUDGET_MS`) and five hours and a quarter on Saturday (`NIGHT_BUDGET_MS`, both in
    `tools/full-check.mjs`), so the night always writes its record inside the six-hour limit. A scenario left for time
    runs first the next night, and so does a browser scenario that failed; a suite that failed joins the next usual
    night's pick (a full night runs every suite).

  Claude reads every night check and cures or cards its failures. Its result is one of three. **Passed.** **Passed
  with standing failures:** every failure is on the list in `docs/board/checks/standing-failures.json`, where each has
  its card, its cause and the date it joined; an item that passes leaves the list that night. **Failed:** a failure
  that is not on the list. That result names the first merge after the last night that ran, and its fix goes first
  while other merges continue. The list never passes a release. A night that was due and did not run is news too: the
  day's first session starts one before its own heavy work.
- **Heavy jobs (rule 7, Kyle, 10 December 2026).** A lane or full tier, a build, a balance run, a browser check, a
  hand drive and a Blender render are heavy. At most three run at once across all sessions, each `--jobs 4` or fewer,
  and at most two of the three use a browser or the graphics card (a browser check, a hand drive, a Blender render).
  The Director keeps the laptop's schedule: a job takes its turn as `docs/FACTORY.md` section 8 says, and no heavy job
  runs in a window the Director has closed, such as Kyle's video calls. A timeout while the laptop is busy is rerun
  once alone and is not a failure. Only a frame check needs the laptop alone.
- **A frame check (rule 8)** is one run at the track's busiest view with eight cars, on Performance, passing at
  delivered p95 of 18.5 ms or less with the world build under 1 s. Run it with the laptop's own screen off and nothing
  else using the graphics card; never count a run that had company. High is timed only when its scene or code changed,
  after timing the last passing commit as a control. A first-race load over 5 s in a fresh browser is a warning.
- **No frame checks (rule 9)** on art rounds, look tests or anything a player cannot reach yet.

## 6. Releases

- **Going live (rule 18).** A finished, green feature or course goes live when Claude, as Director, decides. Claude or
  Codex acts as Release Manager, one at a time, announced in the inbox. Kyle hears about each release afterwards in
  the release note. `AGENTS.md` lists the few things that wait for him.
- **The release gate (rule 19):** the last full night (Saturday's) and every night since it cover every change up to
  the release commit, and every failure they found in what a player can reach is cured and has passed again. A
  failure in work behind an off switch gets its card and never holds a release. A change merged after the last night
  is covered by the lane tier since that night's commit. Then the build, the frame check and combat balance as
  of their last change, the art and save budget checks that apply, the card's own visual, audio, gameplay and save
  checks, and Claude's drive of the whole feature before its switch goes on. The release note names the nights, the
  released commit and what changed since. The Release Manager then follows `docs/OPERATIONS.md` and pushes
  `integration/wasteland` as a plain fast-forward.
- **Claude plays by hand first.** A new world, story or mode stays off until Claude has driven it by hand. Anything
  Kyle asked to try first stays off until he has tried it.
- **Voice lines.** A green release may ship voice lines that Kyle has not listened to.

## 7. Codex and cloud sessions

- Codex builds in a laptop lane or in its cloud. `docs/CODEX_PLAYBOOK.md` holds its workflow; section 15 covers the
  cloud: one branch and one pull request for each card, what a cloud cannot do, how it asks a question, and what the
  laptop then runs.
- A cloud card is one whose work stays in its own files. Cards that share files, and work that Claude and Codex must
  pass back and forth, are built in laptop lanes or one after another.

## 8. Keeping the repository small (SPEC 0.7 and 0.8)

- **Fix forward, including live releases.** A mistake is a failing test, a fix and a pass. Keep no rollback builds.
- **Keep the recipe, not the output.** Commit scripts, prompts and settings; rebuild models, renders, reports and
  screenshots from them. Commit generated output only when the game loads it. Blender `.blend` files are not
  committed.
- **One version of every binary.** Replace means remove, in the same change. Delete, do not archive: once a note's
  facts live in the current docs, delete the note.
- **Keep standing decisions current.** Put only Kyle's standing product and creative rules in
  `docs/board/decisions.md`. This page and `AGENTS.md` govern how we work. While a card is active, its open questions
  and answers stay in the card's own file (rule 16). Put a card's final implementation rulings in
  `docs/changes/<id>.md` and the merge's commit message, and delete both files at the merge. When a rule overrides
  text in `SPEC.md`, `README.md` or `docs/board/decisions.md`, replace or delete the superseded text in the same
  commit.
- **Evidence is used once.** Screenshots, videos and logs go in the ignored `.evidence/<date>/<card>/` of the
  integration folder and are deleted after the review. Keep the verdict. While a family is in review, keep one
  comparison JPG per round (500 KB at most) with its review note under `docs/board/looks/<family>/`. When the family is
  complete, keep only the final accepted sheet and its verdict, and remove intermediate sheets and round notes.
- **Never discard what cannot be regenerated:** real player saves and their backups, Kyle's decisions and notes,
  licensed third-party files and their credits, the current game assets.
- **Where files live.** `public/` holds only files the game loads. Compressed sounds go in `public/assets/audio/`,
  takes that cannot be regenerated in `audio-src/` (FLAC, one version), and library sounds as recipes in
  `tools/audio/catalog.json`. API keys live only in Kyle's environment. Scratch output stays in `.qa-dist/`. Nothing new
  goes in the repository root unless it is on the allow-list in `tools/test-repo-hygiene.mjs`. Sizes are targets in
  `tools/size-targets.json`, reported on the status page, never merge blockers.
- **A branch lives as long as its work.** A lane may link `node_modules` only to the integration folder's copy, and
  unlinks it before the lane is removed. After a merge, or when a card is dropped or replaced, delete that lane's
  branch and folder (`git worktree remove`, never forced) and its review evidence once the verdict is committed. Never
  delete a branch for being idle, and never delete a branch Kyle created.
- **History (rule 22).** Claude may run the SPEC 0.8 binary compaction of `integration/wasteland` and force-push it,
  in a window when merges are paused, announced in the inbox. `master` is never rewritten. Never merge a branch that
  still holds commits from before the history rewrite; rebase it first with
  `docs/history/history-rewrite-2026-09-24-map.txt`.
- **The factory learns (rule 21).** Whoever finds a new kind of fault writes it where the next job will read it (art:
  `docs/ART_LINE.md`), in the same commit as the fix, not in a chat or a private brief.
- **The sweep,** at the end of every run and after every 10 merges: list idle unmerged branches on the status page;
  fold still-needed facts from old notes into the current docs and delete the notes; remove what
  `node tools/repo-audit.mjs` proves unused, each removal passing the lane tier with unchanged replay fingerprints;
  compare sizes with the targets; write one janitor line in `run-log.md`. Anything uncertain becomes a card.
