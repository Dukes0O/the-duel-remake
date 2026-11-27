# The Duel: rules for every agent

The Duel is a game for Kyle and his son Gratian, played on one laptop. Kyle set three lines for every change (26 and
27 November 2026):

1. **If it works and makes the game better, it merges.**
2. **If it is broken, it does not merge until it is fixed.**
3. **Whatever is left becomes the next card.**

**It works** when these pass on the card's branch, with current `integration/wasteland` merged in: the four guards
(`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), the card's own suites and every older suite
that names what the card changed, and `npm run build`. Code that touches saves, money or pay also needs one independent
review before it merges. **It makes the game better** when it does what its card asked, in the direction Kyle set.
**It is broken** when one of those checks fails, when a night check finds a new failure in it, or when it changes a
save, pay or the released game without the checks those need. **What is left** (a hand drive, a look, a wider suite,
a small fault found later) goes on the board as a card and never holds the merge. Never ship a placeholder as the
finished thing: when a card cannot be done with the tools we have (free services, this laptop), the builder stops,
writes why in the change note and asks Kyle.

## Before starting a card

- Run `node tools/board.mjs` and take only a card your role may start. A card with `waiting_on: "kyle"` waits.
- Kyle's decisions live in one place, `docs/board/decisions.md`. Read it for the card's area before starting. Nobody
  starts a card that one of Kyle's holds there covers, even a card marked ready. The town and the Dig hold of
  20 November 2026 applies to every open card under the `wasteland-town` and `the-dig` switches (Home Ground has its
  own switch and its own cards).
- Never "fix" anything under "Keep these" in `docs/board/decisions.md`.
- Settle the card's design question in writing before writing its code.
- Two cards that edit the same shared files never build at the same time, wherever they are built.

## Never

- Never edit or build in `C:\Users\kyleb\dev\the-duel-remake`. That folder serves the live game, and only the Release
  Manager works there, after the release gate.
- Never use port 5174 for development or checks, and never refresh a live race.
- Never read, write or reset a real player's save. Checks use memory-only storage.
- Never add network requests, accounts or keys. A new runtime library needs a card from Claude that names it.
- Never weaken a test to make a change pass.
- Never rewrite history, force-push or force-remove a worktree (the one exception is in the how-to page, rule 22).
  `master` is pushed only at a release. A cloud session or a Codex lane never merges and never pushes
  `integration/wasteland` or `master`; the laptop merges.
- The GitHub repository is public. No key, address, account or amount of money is ever committed or pushed.

## What waits for Kyle

Everything else is decided by Claude, and Kyle hears about it afterwards. These wait for him: what to build next and
what the game is; anything he asked to try first, until he has tried it; anything that wipes or hides a player's saved
progress, records, credits or cars; money, accounts and keys; the story of the helicopter, the Deep and the Lab.

## Where the rest is

- `docs/HOW_WE_WORK.md`: how to build, check, merge, release and tidy up. The rule numbers that cards and notes cite
  ("rule 18", "rule 23") are kept there.
- `docs/board/decisions.md`: Kyle's decisions, dated. `SPEC.md` section 0: what the game is.
- `docs/board/next-run.md`: the current plan. `docs/board/board.yaml`: every open card, its owner and its locks.
- `docs/OPERATIONS.md`: folders, ports and release steps. `docs/FACTORY.md`: the production lines and locks.
  `docs/CODEX_PLAYBOOK.md`: Codex's workflow. `docs/README.md` lists every other page.

On how we work, this page and the how-to page win over the SPEC, the playbook and any card. Start from your card and
the files it names. Old notes and history are evidence, not instructions.
