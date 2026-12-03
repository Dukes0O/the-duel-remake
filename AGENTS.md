# The Duel: rules for every agent

The Duel is a game for Kyle and his son Gratian, played on one laptop. Kyle set three lines for every change:

1. **If it works and makes the game better, it merges.**
2. **If it is broken, it does not merge until it is fixed.**
3. **Whatever is left becomes the next card.**

**It works** when these pass on the card's branch, with current `integration/wasteland` merged in: the four guards
(`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), the card's own suites, every older suite
that names what the card changed, and `npm run build`. Code that touches saves, money or pay also needs one independent
review before it merges. **It makes the game better** when it does what its card asked, in the direction Kyle set.
**It is broken** when one of those checks fails, when a night check finds a new failure in it, or when it changes a
save, pay or the released game without the checks those need. **What is left** (a hand drive, a look, a wider suite,
a small fault found later) goes on the board as a card and never holds the merge. Never ship a placeholder or a stub
as the finished thing: when a card cannot be done with the tools we have (free services, this laptop), the builder
stops, writes why in the change note and asks Kyle.

## Before starting a card

- Run `node tools/board.mjs` and take only a card your role may start. Codex starts only cards listed under CODEX CAN
  START NOW. A card with `owner: claude` is Claude's. A card with `waiting_on: "kyle"` waits.
- Read `docs/board/decisions.md` for the card's area. It holds Kyle's standing rules for the game. His holds and the
  current plan are in `docs/board/next-run.md` and on the cards.
- Settle the card's open design question in writing before writing its code.
- Two cards with the same lock never build at the same time, wherever they are built.

## Never

- Never "fix" anything listed under "Keep these" in `docs/board/decisions.md`.
- Never edit or build in `C:\Users\kyleb\dev\the-duel-remake`. That folder serves the live game, and only the Release
  Manager works there, after the release gate.
- Never use port 5174 for development or checks, and never refresh a live race.
- Never read, write or reset a real player's save. Checks use memory-only storage.
- Never add network requests, accounts or API keys. A new runtime library needs a card from Claude that names it, and
  a permissive licence (`docs/MACHINES.md` section 12).
- Never weaken a test to make a change pass, and never regenerate world signatures without a reviewed visual
  difference.
- Never edit `README.md` or `docs/VERIFICATION.md` in a lane.
- Never rewrite history, force-push or force-remove a worktree (the one exception is rule 22 in the how-to page).
  `master` is pushed only at a release. A Codex lane or a cloud session never merges and never pushes
  `integration/wasteland` or `master`. The laptop merges.
- The GitHub repository is public. Never commit or push a key, an address, an account or an amount of money.

## What waits for Kyle

Claude decides everything else, and Kyle hears about it afterwards. These wait for him:

- direction: what to build next and what the game is;
- anything he asked to try first, until he has tried it;
- anything that wipes or hides a player's saved progress, records, credits or cars;
- money, accounts and keys;
- the helicopter's story (with Gratian).

## Rules are added only by Kyle

**Never add a standing rule to `AGENTS.md`, `docs/HOW_WE_WORK.md` or `docs/board/decisions.md` unless Kyle explicitly
says "make that a rule." Conversational feedback applies only to the task at hand.** Keep one current statement of
each rule: when a rule changes, replace the old text in the same commit.

## Where the rest is

- `docs/HOW_WE_WORK.md`: how to build, check, merge, release and tidy up. It keeps the rule numbers that cards, notes
  and tools cite ("rule 13", "rule 18", "rule 23"). Older citations of this page's "Always" and "Gates" sections point
  there too.
- `docs/board/decisions.md`: Kyle's standing product and creative rules. `SPEC.md` section 0: what the game is, which
  wins over later SPEC text.
- `docs/board/next-run.md`: the current plan and Kyle's holds. `docs/board/board.yaml`: every open card, its owner and
  its locks.
- `docs/OPERATIONS.md`: folders, ports and release steps. `docs/FACTORY.md`: the production lines and locks.
  `docs/CODEX_PLAYBOOK.md`: Codex's workflow, on the laptop and in its cloud. `docs/README.md` lists every other page.

On how we work, this page and the how-to page win over the SPEC, the playbook and any card. Start from your card and
the files it names. Old notes and history are evidence, not instructions.
