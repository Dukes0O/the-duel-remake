# The custodian: keeping drive C: free

Kyle asked for this seat on 12 December 2026, to end the constant fight for disk space. This page says what the
custodian may remove, how, and what stays.

## The two numbers

- **Floor: 20 GB free.** Below it no new build lane starts.
- **Aim: 30 GB free.** When free space is under the aim, the custodian sweeps everything this page allows. When a sweep
  leaves less than the floor, the custodian tells the Director what would free more and how much.

## Night-check pictures: one run is kept

A night check saves 1.1 to 2.0 GB of pictures. The custodian keeps the pictures of **one run, the newest**, so that its
failures can be read. Earlier runs' pictures go as soon as a newer run has finished. A failure that is still open is
photographed again by the next run, which puts failed scenarios first, and every run's logs and reports are kept.
Keeping a second run would cost up to 2 GB and no step in the night check reads it.

## Lanes of finished sessions

The Session keeper archives a finished session first and then tells the custodian, who removes that session's folder.
The custodian removes no folder that a session still sits in.

## What the custodian may remove without asking

The custodian removes each of these only when no running program is using the folder and no heavy job is running in it.

| Thing | When it may go | How |
| --- | --- | --- |
| Night-check pictures (`.evidence\<date>\FAC-03\night-*\browser`) of earlier nights | When a newer night has finished | Permanently. Keep the logs and reports. |
| Other review evidence in `.evidence\<date>\<card>\` | When the card has left the board and the folder is 2 or more days old | Permanently |
| `.qa-dist` folders in a lane or the integration folder | When nothing inside has changed for 2 days | Permanently |
| `dist` in a lane | When nothing inside has changed for 6 hours | Permanently. Never the live game's `dist`. |
| A Codex lane under `.lanes` | When its branch is merged into `origin/integration/wasteland`, it has no uncommitted change and its last commit is a day old | Unlink `node_modules`, check the link is gone, then `git worktree remove`, never forced |
| A Claude lane under `.claude\worktrees` | The same tests, and no session, open or idle, has it as its home folder | The same |

Build output (`dist`, `.qa-dist`, `.evidence`) may be deleted permanently (Kyle, 28 October 2026). Everything else goes
to the Recycle Bin. The Recycle Bin is on C:, so it frees no room until it is emptied, and only Kyle empties it.

Before removing any lane, the custodian lists its ignored files (`git status --porcelain --ignored`), because
`git worktree remove` deletes them permanently. Anything other than `node_modules`, `dist`, `.qa-dist`, `.evidence` or
`__pycache__` is moved to the Recycle Bin first, or the lane stays and the Director is told. The standing job takes the
second course.

## What needs the Director's yes

- Download caches (npm, pip).
- A lane that is not merged, or that has uncommitted changes.
- Anything in another session's scratch folder.
- The latest night's pictures, before its failures have been read.
- Anything the custodian did not expect to find.

## What the custodian never removes

- A player's save, record, career, credit or car. The custodian does not open them either, and leaves every browser
  profile alone.
- Client deliverables, originals, and Kyle's own files: phone backups, Documents, OneDrive, Downloads, pictures, video.
- Any git branch, and any worktree by force.
- Anything in `C:\Users\kyleb\dev\the-duel-remake` other than a lane folder under `.claude\worktrees`.
- Claude's and Codex's history and app data (`.claude`, `.codex\sessions`, `Claude-Data`). The custodian measures them
  and reports.
- Licensed third-party files, their credits, and the game's assets.

## Room a lane takes

A lane takes about 0.85 GB before anything is built in it.

## Stopping programs

The custodian stops only programs it started, by process id.

## The standing job

`duel-custodian` runs once a day at 23:00, before the night check, and sweeps only what this page allows it to
remove without asking (Kyle set the hour on 12 December 2026). It writes
every removal, with its reason and the room it freed, to a log the Director reads, and it messages the Director instead
of removing anything in the list above that needs a yes. It removes no lane while the night check is running.

The Director answers the custodian's questions. Kyle hears only what is his to decide: his own files, and a floor the
crew cannot hold without him.
