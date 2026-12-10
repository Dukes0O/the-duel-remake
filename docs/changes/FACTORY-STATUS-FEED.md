# FACTORY-STATUS-FEED

Status: done, Command Center half merged to master on 9 December; live on the Desk when its checkout returns to master

## What changed

The Duel half of the card only. The Command Center half is a later job in that repository and is not touched here.

- `tools/factory-status.mjs` prints the factory's status as one JSON document on standard output. It reads and never writes: `docs/board/board.yaml`, `docs/roles/README.md`, `docs/board/run-log.md`, `src/feature-flags.js`, the bulletin (the `bulletin` branch as this checkout last saw it, or a file given with `--bulletin`) and the hand-back branches' change notes, using git inspection only with `GIT_OPTIONAL_LOCKS=0`. It does not fetch, and neither does the Command Center reader that runs it (that reader may make no network request), so the branches are as fresh as the last fetch made in the integration folder. It reuses `parseBoard`, `workSplit`, `parseBulletin` and `liveMessages` from `tools/board.mjs`.
- The document holds `generated_at`, `staff` (each seat's role, seat name, who holds it, model, sheet and newest check-in on the bulletin), `lines` (each card being built with its branch, the time of its last commit, the Status line of its change note and whether that says ready and the branch is not merged), `merge_queue` (branches whose change note says "ready to merge" and are not in integration, once per card, and the newest published batch from the run log), `waiting_on_kyle` (cards that wait and bulletin messages to him), `five_nights` (cards still open under a `story-*` lock, with each card's switch and its state), `notices` (bulletin messages still in date) and `problems` (a plain sentence for anything it could not read, so a missing piece never crashes it).
- A card that the board or the run log already shows as closed is left out of the merge queue, and a note that a branch only inherited from the branch it was cut from counts for the branch with the card's own name.
- Options for a test or another checkout: `--root`, `--bulletin`, `--integration`, `--now`.
- `tools/test-factory-status.mjs` (10 cases) runs it against a made-up board, roster, run log, switches, bulletin and branches in a temporary repository. It checks every part of the document, that nothing in the fixture (refs, files, work folder) changes, that the source has no file write or changing git command, that the script prints one JSON document in under five seconds, and that a missing board, roster or bulletin becomes a sentence. Each rule was confirmed to fail when its code was broken.
- `docs/board/board.yaml`: the card is claimed (`building`, this branch). `docs/FACTORY.md`: a short paragraph names the script, says its output is never committed and that it does not fetch.

The output is never committed: nothing writes it into the repository, which is public. Run against the real repository it took about 2.8 seconds on this laptop.

## Checks

Run from PowerShell after the heavy-job gate, on the branch cut from current `integration/wasteland` (0cf6f9481): `test-factory-status` (10 of 10), `test-board`, `test-repo-hygiene`, `test-repo-hygiene-rules`, `test-boarding`, `test-test-runner`, and the four guards (`core` `src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`): all passed. `npm run build` passed. No other suite names `factory-status`.

## What is left

- The Command Center half: a reader beside `project_links.py` that runs this script in the integration folder (after a `git fetch origin`), writes `feeds/duel_factory.json` and shows the Desk panel. It belongs to the Command Center repository and its own rules.
- The roster table's seat names are read from `docs/roles/README.md`. A seat whose name is not on the bulletin shows no check-in, and a check-in is found by the seat's name in the first 90 characters of a bulletin message; if the seats post in another form, the match needs adjusting.
- The phone view waits for Kyle (the card).
