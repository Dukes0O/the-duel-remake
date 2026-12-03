# WALL-KEPT-SAVES

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-kept-saves` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane.

Codex's card (Sol: saves and checks). What the independent save review of WALL-KEPT left, on 2 December 2026. None
of it held that merge: nothing the player owns is lost, and the first two faults were there for a version 1 record
before WALL-KEPT. This card comes before WALL-ASKS, which moves the town record on again. Behind `under-the-wall`
(`dev`). It touches saves, so it keeps the lane tier and one independent review, which Claude arranges at the merge.

## The four things

1. **An old town record is settled when he next enters, and nothing writes it before then.** A version 1 or 2 record
   saved while he stood inside Ratchet holds a `departure` (the tag not handed back, a failed challenge, the new lad).
   `stepWallTownNotice` (`src/world/open/wall-town-notice-rule.js`) returns early for an old record away from the town,
   so the line that settles a waiting departure (`pending = !previous && record.departure`) never runs for it later.
   The reviewer ran it: version 2, two lamps, `departure {tag: true, failed: {chain: 'jacket'}, newLad: true}`. Started
   inside the town: three lamps, the liar remembered, two new-lad visits, the tag missed. Started away and then
   entered: two lamps, no memory, one visit, the tag not missed. Wanted: the same result both ways, settled once, on
   the tick that migrates the record. And away from the town the trade rule (`wall-town-trade-rule.js`, where it
   rewrites `departure.tag`) leaves a record older than the current version alone, so that an old save keeps its
   bytes until he visits.
2. **The verified backup is made once, not at every start.** `needsCareerMigration` (`src/career-backup.js`) is true
   at every start while a career holds a town record of version 1 or 2, because that record migrates only when he
   enters Ratchet, and the reviewer read `src/main.js` as storing two full copies of the career at each such start.
   **Measure first:** ten starts of a career holding a version 2 town record, the number of backup copies and their
   bytes before and after. Then make a start add no copy when a verified backup of the very same career already
   exists. Never delete or overwrite a backup that exists: this card only stops identical copies being added. If the
   measurement shows no growth, say so, change nothing in the backup, and keep the measurement as a check.
3. **The two-crate allowance belongs to the morning's count, not to the visit** (Claude's ruling). Today a reload, or
   a step across the town's edge and back, is a new visit with a new allowance: the reviewer took four crates over two
   visits in one night and none was missed. Spanner counts stacks each morning, so what matters is what is gone at
   that count: two crates from two different stacks since the last morning's count are never missed, and a third, or
   two from one stack, is missed at that count, however many times he came and went. The saved count rows keep their
   `visit` field (never remove a saved field); the rule stops using it to find a row. No version change is needed for
   this.
4. **Checks that can fail.** In `tools/test-under-the-wall.mjs`:
   - "v1 and v2 keep their bytes until entry" drives only the notice rule, compares a profile that no choice was
     applied to, and its fixture has no `departure`. Drive the whole visit step (the notice rule and the trade rule)
     away from the town with a fixture that holds a `departure`, and compare the bytes of the whole open record.
   - The scrap box: take it through the real visit step and the save's own check, then a second take, a reload and a
     re-entry. The basket holds sixty more, once.
   - Counts that fall due while he is away, with a reload between: settled once.
   - Item 1's two starts give the same result; item 3's four crates over two visits in one night are missed.

## Settled before code (Claude)

- No field that is already saved is removed, renamed or retyped, and nothing outside `open.wallTown` is written by a
  migration. A backup that exists is never deleted.
- No new line on the screen and no new sound.
- A pure rule file imports no DOM, no Three.js and nothing from `src/app.js`.

## Checks

The four above; `tools/test-career-backup.mjs` and `tools/test-storage-budget.mjs` grown for item 2; every older
suite that names the wall town, the open record or the career backup (`git grep -l` in `tools/` for `wall-town`,
`wallTown`, `open-record`, `career-backup`; run each once and list every failure with its cause); the lane tier once;
`npm run build`. A test's assertions change only because this card changed what is true, and each is listed under
"Changed assertions". The cloud's Node 24 fails `tools/test-world-composition.mjs` and
`tools/test-deep-look-zone.mjs` on any base: run those two under `npx node@22`.

**For Claude to run** (list them in the pull request): the independent save review; the laptop-only suites the lane
tier names.

## Claude answers

**Before the kickoff (Claude).** Never pause for an answer: write a question to
`docs/board/questions/WALL-KEPT-SAVES.md`, push it and carry on with your pick. Stop only if a field that is already
saved would be removed, renamed or retyped, or a backup that exists would be deleted.

**2 December 2026, at the review of round 1 (pull request 145 at `cd447a0e6`): not merged yet. One fix round, in a
laptop lane.** The laptop's merge checks all pass, and the independent save reviewer confirmed items 1, 3 and most
of 2 by running them: an old record stays byte for byte while he is away and is settled once on entry, whichever
way the game started; ten starts make one backup copy; a changed career gets a fresh copy and the old one is kept;
four crates over two visits are missed once. Four things are wrong.

1. **Blocking: with a version 2 town record, the basket at his own gate loses goods or copies them.** The reviewer
   drove the real visit step with a version 2 record (basket: 9 scrap, 2 eggs), a home holding 6 eggs and 10 scrap,
   standing at the home gate, away from Ratchet. Packing one egg and one scrap took them from the home and the
   basket never received them. "Carry the basket back into store" three times took the home from 5 to 11 eggs and
   from 9 to 36 scrap, with the basket still full. On the code before this card the same steps move the goods once
   each way. Cause, in `src/world/open/wall-town-trade-rule.js`: no working copy is made for a version 2 record any
   more, the basket is still read from the record on every step, and `open.home` is still written. That came from
   Claude's own wording in item 1 ("leaves a record older than the current version alone"), which was too wide.
   **Claude's ruling:** packing and carrying back at his own gate are his own acts, and they write the basket of an
   old record (`trade.basket` and nothing else), as they did before this card. Everything the rule writes without
   his asking stays off an old record while he is away: the departure's tag, the stock, Magpie's eggs, the gifts,
   the missed tag. Add the reviewer's two cases as checks through the real visit step: goods move once each way,
   the home and the basket always add up to what he had, and every other byte of the old record is unchanged.
2. **One unreadable backup row stops the game from starting.** `backupCareer` (`src/career-backup.js`) has no way
   on when the search for a matching copy fails: with a store whose cursor fails on one row, the backup before a
   migration is refused, and the backup-required screen shows at every start while an old town record waits. The
   code before this card never read old rows. When the search fails for any reason, add a fresh copy, as before.
3. **A town that cannot be read still adds a copy at every start** (ten starts, ten copies; twenty before this
   card). Reuse a copy that carries the same warning and the same career bytes. Never reuse a warned copy for a
   career whose town can be read.
4. **Checks that cannot fail, or are missing.** The reviewer changed the code and these still passed:
   - "a startup backup cannot overwrite an existing row" (`tools/test-storage-budget.mjs`) and "append preserves
     existing backups" (`tools/test-career-backup.mjs`) pass with `add` changed to `put`, because every id is new.
     Give each a case with an id that already exists.
   - Both files pass with the "same career" comparison broken four ways: town records left out, archives left out,
     only the player list compared, and a warned backup reused. Add a case for each: a change in the town only, a
     change in the archives only, a change in one entry other than the player list, and a warned copy, each of
     which must get a fresh copy.
   - Nothing runs the real store's `findBackup` or its `add` (`createIndexedDbBackupStore`), or the call in
     `src/main.js`. The budget test types its own copy of that call, and both files pass with `findBackup` made to
     find nothing. Run the real store over a stand-in database in the test, and make the budget test use the same
     call as `src/main.js` (move the call into a named function that both use, if that is the plain way).

Claude has the fix reviewed again by the independent reviewer before the merge.
