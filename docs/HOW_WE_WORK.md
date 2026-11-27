# How we work

`AGENTS.md` holds the three lines and the protections. This page says how to carry them out. Each paragraph keeps the
rule number that cards and notes cite, so "rule 18" or "rule 23" still points somewhere. Kyle's reasons for each rule
are dated in `docs/board/decisions.md`, under "Kyle's decisions on how we work" and the entries after it.

## 1. Who works on what

- `node tools/board.mjs` shows the split. Codex starts only cards listed under CODEX CAN START NOW. A card with
  `owner: claude` is Claude's (design, rules, looks, sound, releases). Every card for Codex names the model that builds
  it: Astra for graphics and physics, Sol for the rest (Kyle, 20 November 2026).
- **Kyle sets direction (rule 15).** Claude makes the art and sound picks. Six rounds is a guide, not a stop: a card gets
  another round or slice for as long as each one makes it better, and changes method after two that have not (Kyle,
  16 November 2026; SPEC 0.11).
- **Limits (rule 14).** At most six build lanes at once, no more than three of them course lanes. A card lists its locks
  (`locks:`, `docs/FACTORY.md` section 2), and two cards with the same lock never build at once. Edits to the board,
  the inbox and `STATUS.md` on integration are committed at once.
- **Questions (rule 16).** Claude answers a question in the card's own file, under "Claude answers", and clears its
  `waiting_on` in the same commit. The inbox carries only questions that have no card. When a card has waited on
  Claude for more than an hour while Kyle is away, Codex's lead may settle a small question within what the card
  already says, under "Codex decided (Claude to review)"; Claude may reverse it at the next check-in. Art and sound
  verdicts, money and pay, saves, Kyle's decisions and released courses still wait.

## 2. Building a card

- Keep race rules repeatable from seed and inputs, and runnable without graphics. Use the seeded generator in
  `src/rng.js`. The renderer, HUD and menus never change race state.
- Put a new player feature behind a switch in `src/feature-flags.js`. Name the sound cue for every game event a card adds.
- Stay inside the card's own files and named hooks. Ask the Director to re-slice the card when another file is needed.
- Use readable code and LF line endings. Never regenerate world signatures without a reviewed visual difference.
- A card that changes or replaces a job, a rule or a screen brings every older suite and browser scenario that names
  it up to date in the same card, or removes it and says why. Search `tools/` for the job's id and name before calling
  the card done (nine of the 31 failures of 18 November were checks of jobs remade days before).
- Lanes never edit `README.md` or `docs/VERIFICATION.md`.
- **The change note (rule 5).** `docs/changes/<card>.md`, about 15 lines at most: what changed, the checks run and on
  which commit, any changed assertion with its reason, and a **Removed** line. Record less: one `run-log.md` line per
  merge and per night check, and no commit whose only purpose is a result or a status.
- **Thirty minutes (rule 4)** at most on any one failure or tool problem. Then write what is known, make a card if
  needed, and go back to building.

## 3. The checks the builder runs

- **The card names its checks (Gates)** before code: one to three checks that prove its point, and the laptop-only
  checks it needs (a browser scenario, a look, a frame check). A card names at most one scripted drive that proves a job
  can be finished. Prefer checking behaviour over pinning exact numbers.
- **Check once, sized to the change (rules 1 and 11).** The builder runs the card's checks, the lane tier once
  (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`, on a branch with current
  `integration/wasteland` merged in. The lane tier runs the smoke set, the guards and the suites that import a changed
  file within two steps, never through a hub. A long suite (three minutes or more, `NIGHT_ONLY_SUITES` in
  `tools/run-tests.mjs`) runs in a lane only when the card names it.
- **Behind an off switch (rule 23; Kyle, 20 November 2026).** A card that players cannot reach and that changes no save,
  no pay and nothing the released game does runs a smaller set, once, and merges when it is green:
  `node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter test-combat-replays --filter test-world-composition --filter <each suite the card names>`
  and `npm run build`. Nothing waits for a hand drive, a look or a browser scenario.
- **A fix after that (rule 19)** runs only the suites for the files changed since:
  `node tools/run-tests.mjs --tier lane --changed --since <that run's commit> --jobs 4`. Never redo a passing check;
  a pass counts for a later commit when only docs, the board, notes or files no test reads changed since.
- **An unreliable suite (rule 3)** that fails with no game code changed gets one rerun on the same commit. If the rerun
  passes, carry on and open a small card. Never change an assertion or a tolerance to make a test pass.
- **A changed assertion (rule 18)** is recorded with its reason, and Claude reviews it in writing. A deliberate change
  that moves pinned numbers (replays, lap times, counts) re-records them with a one-line reason each.
- **Docs, notes and board-only changes** run `node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs`.
- **No new test machinery (rule 10)** unless a card asks for it. Write a new test only when it proves the card's point.
- **Extra helpers (rule 6)**, such as a critic, a second reviewer or a save checker, only for saves, releases, money and
  pay, and art rounds.

## 4. The merge

- **Merge as soon as it is green (rule 12).** The merge does not repeat the builder's checks. With no code conflict,
  the laptop runs only the four guards, the card's own suites, the laptop-only suites in the card's area
  (`test-course-kit`, `test-earned-cars-ui`, `test-medals`, `test-drive-through`, `test-full-check`,
  `test-salt-flats`, `test-salt-flats-art`), the card's browser scenario and look, and `npm run build`. Never the whole
  lane tier at the merge. A conflict resolved at the merge reruns only the suites for those files.
- **Reviews by kind (rule 17).** Code, saves, money and pay, and design numbers get one independent review. Documents
  and wording that Kyle or Claude already decided get none. A reviewer's fixes go back for confirmation only when the
  review found a real fault. Style notes never hold a merge.
- **Small faults are fixed at the merge;** anything that needs another round becomes a card.
- The merge's commit message carries the change note's essentials, and the same commit deletes the note and the
  card's file. A design that must outlive the card moves into the current docs for its area first.
- After each batch of merges, the laptop pushes `integration/wasteland` to GitHub as a plain fast-forward (Kyle,
  18 November 2026), and at session end runs `node tools/build-status.mjs` and commits `docs/board/STATUS.md`.
- **Cockpit (rule 20).** Kyle follows the build in Cockpit, project "The Duel". After every batch of merges and at
  session end, run `tools/cockpit-sync.py` by its full path through
  `C:\Users\kyleb\dev\command-center\scripts\run_command_center_postgres.ps1`. It never holds a merge. A card with no
  Cockpit task gets one.
- **Claude drives the merged game** a batch of cards at a time, from the integration folder. A fault found there
  becomes a small fix card.

## 5. The night check, heavy jobs and frames

- **The night check (rules 2 and 13; Kyle, 18 November 2026)** runs at 04:00 on a copy of one commit:
  `node tools/full-check.mjs --idle-awake --no-push`. The tool sizes it from what was merged since the last one: none
  (only docs, board, notes or art sheets), partial (one area: every suite that reaches a changed file at any depth),
  or full (a shared file, the save shape or the physics changed; Saturday; or a release is next). Claude reads every
  night check and cures or cards its failures. A failure on `docs/board/checks/standing-failures.json` is known; any
  other failure is news, and its fix goes first while other merges continue. A night that was due and did not run is
  news too: the day's first session starts one before its own heavy work. The scenarios that guard saved progress or
  pay run on every partial and full night, and a full night adds the frame check and combat balance
  (`combat-balance.mjs --check`). The standing list never passes a release.
- **Heavy jobs (rule 7).** A lane or full tier, a build, a balance run, a browser check and a Blender render are
  heavy. At most two run at once across all sessions, each `--jobs 4` or fewer; take a turn as `docs/FACTORY.md`
  section 8 says. A timeout while the laptop is busy is rerun once alone and is not a failure. Only a frame check and
  a release's full tier need the laptop alone.
- **A frame check (rule 8)** is one run at the track's busiest view with eight cars, on Performance, passing at
  delivered p95 of 18.5 ms or less with the world build under 1 s, with the laptop's own screen off and nothing else
  using the graphics card. High is timed only when its scene or code changed. A first-race load over 5 s is a warning.
- **No frame checks (rule 9)** on art rounds, look tests or anything a player cannot reach yet.

## 6. Releases

- **Standing approval (rule 18).** A green change merges. A finished, green feature goes live when Claude decides, with
  Claude or Codex as Release Manager, one at a time, announced in the inbox. Kyle hears afterwards in the release note.
  `AGENTS.md` lists the few things that wait for him.
- **The release gate:** a full-tier pass that covers the release commit (rule 19), the build, combat balance, browser
  scenarios, frame pacing, the art and save budget checks that apply, the card's own checks, and Claude's drive of the
  whole feature before its switch goes on. The release note names the passed commit and what changed since. Then the
  Release Manager follows `docs/OPERATIONS.md` and pushes `integration/wasteland` as a plain fast-forward. A new world
  or story stays off until Claude has driven it by hand and Kyle has tried it.

## 7. Codex and cloud sessions

- Codex builds in a laptop lane (`codex exec`) or in its cloud. A cloud session builds each card only on its own
  branch (`codex/<card>` or `cloud/<card>`), cut from `origin/integration/wasteland`, and opens one pull request into
  it. `docs/CODEX_PLAYBOOK.md` section 15 says what a cloud cannot do and what the laptop then does.
- Work that Claude and Codex must pass back and forth, and cards that edit the same shared files, are built in laptop
  lanes or one after another, never as parallel cloud cards (Kyle, 27 November 2026: the cloud "isn't working nearly
  as well" for that). The cloud suits work in its own files: looks, lines, isolated fixes.
- A cloud session never stops to ask in chat. It writes the question to `docs/board/questions/<CARD>.md` on its
  branch, pushes, and carries on with its own recommended pick. Claude answers and deletes the file when the card
  merges.

## 8. Keeping the repository small (SPEC 0.7 and 0.8)

- Fix forward, including live releases. Keep the recipe, not the output: scripts, prompts and settings are committed;
  models, renders and reports are rebuilt from them. Blender `.blend` files are not committed.
- One version of every binary; replace means remove, in the same change. Delete, do not archive.
- Evidence (pictures, videos, logs) goes in the ignored `.evidence/<date>/<card>/` and is deleted after the review.
  Keep the verdict and one comparison sheet per round (JPG, 500 KB at most) under `docs/board/looks/<family>/`.
- Never discard what cannot be regenerated: real saves and their backups, Kyle's decisions and notes, licensed files
  and their credits, the current game assets.
- `public/` holds only files the game loads. Scratch output stays in `.qa-dist/`. Nothing new in the repository root
  unless it is on the allow-list in `tools/test-repo-hygiene.mjs`. Sizes are targets in `tools/size-targets.json`.
- A lane may link `node_modules` only to the integration folder's copy, and unlinks it before the lane is removed.
  After a merge, the lane's branch and folder are deleted. Never delete a branch for being idle, or one Kyle made.
- **History (rule 22).** Claude may run the SPEC 0.8 binary compaction of `integration/wasteland` and force-push it,
  in a window when merges are paused and announced in the inbox. `master` is never rewritten. Never merge a branch
  that still holds commits from before 24 September 2026; rebase it first with
  `docs/history/history-rewrite-2026-09-24-map.txt`.
- **The factory learns (rule 21).** Whoever finds a new kind of fault writes it where the next job will read it (art:
  `docs/ART_LINE.md`) in the same commit as the fix.
- **The sweep,** at the end of every run and after every 10 merges: list idle unmerged branches on the status page,
  fold still-needed facts from old notes into the current docs, remove what `node tools/repo-audit.mjs` proves unused,
  compare sizes with the targets, and write one janitor line in `run-log.md`. Anything uncertain becomes a card.
