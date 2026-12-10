# FACTORY-STATUS-FEED

The short board entry controls current state, ownership, dependencies and locks.

## Why

Kyle sees the factory only through the director's chat (Kyle, 9 December 2026). He asked for its status in his own
Command Center, fed by a plain script with no AI turn and no new hosting.

## Design (Claude, director, 9 December 2026)

**Two halves, each in its own repository.**

1. **The Duel: `tools/factory-status.mjs`.** A plain Node script that reads and never writes: `docs/board/board.yaml`,
   `docs/roles/README.md`, the bulletin, `docs/board/run-log.md`, and the hand-back branches' last commits and Status
   lines (git inspection only, with `GIT_OPTIONAL_LOCKS=0`, as `tools/build-status.mjs` does). It prints one JSON
   document:
   - `staff`: each seat's role, name, session title or task, and its latest check-in on the bulletin;
   - `lines`: each building card, its branch, the time of its last commit, and whether its Status line says ready;
   - `merge_queue`: branches that say ready and are not merged; the last published batch from the run log;
   - `waiting_on_kyle`: cards with `waiting_on: "kyle"` and bulletin messages addressed to Kyle;
   - `five_nights`: the story cards still open under the `story-*` locks, with each switch's state;
   - `notices`: the bulletin's messages still in date;
   - `generated_at`, so a stale feed shows its age.

   The output never enters the repository, which is public. It holds no money, address, key or account.
2. **My Command Center: a reader beside `project_links.py`.** It runs the Duel script in the integration folder,
   writes `feeds/duel_factory.json`, and runs with `refresh_feeds.py` and the **Refresh calendar & view** button. The
   Desk shows a Duel factory panel. A failed run becomes a plain entry in the feed rather than a failed refresh, as
   project links do. This half is built in the Command Center repository under its own rules and checks.

**The phone.** Command Center's mobile companion deliberately carries no project data (its `docs/ARCHITECTURE.md`,
"Mobile"). The Desk shows the panel on the laptop as soon as both halves exist. Showing it on the phone means giving
the companion one read-only factory panel. That changes a boundary Kyle set for Command Center, so it waits for him.

## Done when

- `node tools/factory-status.mjs` prints the JSON above in under five seconds on the laptop, with a suite
  (`tools/test-factory-status.mjs`) that runs it against a fixture board and bulletin.
- My Command Center's Desk shows the panel, refreshed with its other feeds.
- No AI turn takes part in a refresh.
