# LAPTOP-TURNS

Status: ready to merge

The laptop has a schedule the Director keeps, and a command that every session and every heavy-job tool uses to take a turn in it.
No session books the laptop for itself, Kyle's video calls and the night check are closed windows, and a recording or a frame floor is
a request the Director approves. Rule 7 (three heavy jobs, at most two with a browser or the graphics card) is held by the command.
`docs/HOW_WE_WORK.md` is not edited.

## What changed

- **`tools/laptop-turn.mjs`** (no library, no network). One file, `%LOCALAPPDATA%\duel-laptop\schedule.json`, outside every repository
  folder, changed only under a lock folder and written whole then renamed. It counts the turns in that file only and reads no process
  command line, so it works in a Codex lane. A turn whose process is gone, or that is held past its stated minutes plus 15, is freed
  with a note. The file holds no calendar title: closed windows carry only the reason the Director types.
  - `wait <who> <minutes> [--browser]`: grants an ordinary turn (20 minutes or less, not alone; the standing number is the Director's)
    at once when fewer than three turns are held (fewer than two with `--browser`) and no closed window or booked time is in the way.
    A job that would run into a closed window waits until it is over. A job over the standing length, or alone, is refused with the
    reason: it is a request.
  - `request <who> <job> <minutes> [--alone] [--browser] [--after HH:MM] [--before HH:MM]` prints the request's number;
    `wait <who> --booking <n>` waits for the approved time and takes the booking with its own length, alone and browser. A booking is
    taken once and lapses 20 minutes after its time.
  - `release <who>` and `status` (turns, count against the limits, the next closed windows, open requests and bookings).
  - The Director's commands, refused without `--director` and from a lane folder (under the integration folder's `.lanes`, or a branch named `lane/`,
    `codex/` or `cloud/`; every Claude line's folder is under `.claudeworktrees`, so that path proves nothing): `close <from> <to> <reason>`, `open <n>`, `approve <n> <HH:MM>` (with a note when it runs into a closed window or outside
    what the owner asked), `refuse <n> <reason>`, `assign <who> <job> <HH:MM> <minutes> [--alone] [--browser]`, `standing <minutes>`.
- **The tools that start heavy work take a turn themselves**, through one helper (`gate`): `run-tests.mjs` (a lane tier or a few suites is
  an ordinary turn; a full tier needs `--booking`), `run-browser-scenarios.mjs` (a browser turn; `--timing-only` is alone and needs a
  booking), `hand-drive.mjs start` (a sitting: needs a booking, held until `stop`, and follows the Chrome so a dead Chrome frees it) and
  `full-check.mjs` (the night check takes its own turn that never waits and is never stopped, and its suites pass without another).
  `--no-turn` skips it for a suite run inside a job that already holds a turn; a tool started by one that holds a turn passes anyway.
  `--as <who>` names the booking's owner. `LAPTOP_TURN_EXEMPT=1` is for a release's own checks.
- **`hand-drive.mjs` shows the difficulty** (`tools/hand-drive-difficulty.mjs`). `--difficulty easy|medium|hard` on `start`, `raid` or
  `do`: kept beside the profile, set on the page, read back, and printed as `difficulty: hard` before every step and after `raid`.
  A read-back that is not the one asked for refuses the drive, and so does a menu that says one thing and the running game another.
  With nothing asked, the raid uses Medium and prints it. `stop` also now waits at most 3 s for the page (it could end before cleaning
  up when Chrome closed quickly) and gives the turn back.
- **`docs/FACTORY.md` section 8** is corrected to the built command: the exact words, what each tool takes, and that a lane tier is an
  ordinary turn.

## What no longer exists from the first build

The first version (a turn for any session with `book` and `--alone` by itself, a limit of two, and counting jobs from process command
lines) was replaced when Kyle reshaped the card the same day. Nothing of it was merged.

## Known edges

- **A lane tier often runs longer than 20 minutes** (the card's own suites took about 40 on 10 December). The turn states 20, so it is
  freed for age at 35 minutes while the tier still runs. The Director can raise the standing number, or the gate's minutes for the lane
  tier can be raised; this note leaves it at 20, as the card says.
- **A job started without the command** (an older checkout, a hand-started `vite build`) is invisible to the file. This is the price of
  working in a lane.
- **`npm run build` has no wrapper**: `wait build 5` then `release build` when it matters.
- The `docs/playtest-inbox.md` holds are still read by people, not by the command.

## Checks

- `tools/test-laptop-turn.mjs` (new), on a made-up clock and live-process list and a temporary file: an ordinary turn, three held and a
  fourth waiting, the browser limit of two (a third job goes only without a browser), a closed window now and one a job would run into,
  a job over 20 minutes and an alone job refused into a request, the standing length lowered and set to 0, a request open then
  approved then taken once, an alone booking holding every other start and waiting for the others to finish, an alone booking keeping out
  a job that would run into it, a refusal with its reason, an assignment, a lapsed booking, a gone owner and an old turn freed with a
  note, adopting a Chrome's process, exempt starts, a child of a turn holder passing, `--no-turn`, `--booking`, `--as`, the lock, and the
  Director's commands refused without `--director` and from `.lanes` folders and `lane/`, `codex/` and `cloud/` branches, and allowed from a Claude worktree on another branch.
- `tools/test-hand-drive.mjs` has the difficulty reader, setter and refusal; `tools/test-hand-drive-walk.mjs` still passes.
- By hand on the laptop: a Director command from this `lane/` branch was refused; a hand drive's `start` without a booking was refused with
  the request command; with an approved booking `--as` it started, printed `difficulty: hard` at every step, set it back after the page
  was changed to easy, followed the Chrome, and `stop` gave the turn back.
- The four guards (`src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-repo-hygiene`, `test-full-check`, `test-test-runner` and `npm run build` pass on the final code (e255f04da, with current `integration/wasteland` merged in).
- **Still owed (the card's last line):** one real afternoon with two lines and Tamsin using it; the note for that afternoon says whether
  anyone waited wrongly. Not done.
- **One failure, seen and not mine:** `tools/test-combat-balance.mjs` failed (34 of 34 checks) in the lane tier and again when run beside
  other suites at `--jobs 3`, and passed (34 of 34) when run alone, twice, once through `run-tests`. This branch changes nothing it
  reads, and the failures are an import that did not complete under load. A card for the flake is the Director's to decide.
