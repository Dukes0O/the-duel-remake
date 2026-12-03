# MENU-AMOUNTS

## Back to Codex, round 2

Claude's review of `c7f8f7d8b` on 3 December 2026, with a second reviewer who read every batch path. The amounts
phase, its bounds, the single write for each batch, the kept cargo and the escape menu's order are right and stay as
they are. Five things keep it from merging. Build them on the same branch, `codex/menu-amounts`.

1. **A batch never takes more presses than the game took before.** Kyle asked for amounts because one press for each
   thing was slow. Before this card one press of F at a nest box or a coop gathered every egg there. Now it takes F,
   a move to the row with Tab or the mouse, one press of Up for each egg (54 eggs, 54 presses), Confirm, the same
   again for dark eggs, and "Leave the nests." Put right:
   - When an amounts menu opens, the first row's amount has the focus, so Up, Down and Enter work at once.
   - Every row gets an **All** button beside the up arrow, and End sets the most and Home sets none on the focused
     row. Holding Up or Down repeats, as now.
   - A row that only takes what is lying there (gathering eggs and dark eggs, taking kept cargo) **starts at the
     most**. Rows that spend or give something away (buying, selling, packing the basket, lunch tins) start at zero.
   - The egg menu closes itself when its last row is emptied, and the spoken line that gave the count gathered and
     the count in the store comes back. F and then Enter gathers every egg at a nest: two presses.
2. **Ma Clutch's delivery and the fifth-trade bonus, in one batch.** In `wall-town-trade-rule.js` the unit that brings
   `eggDelivered` to 12 calls `done('ma-clutch')`, which raises the market's word on the local `ledger`, and then
   `fair()` reads `ledger.words` for the same unit. With the market at Strangers, the ask accepted, and that unit also
   the fifth trade, repeated single trades give Strangers, then Friendly, then Sworn; the batch appears to stop at
   Friendly, so the rest of the batch and everything after it is priced differently. This was found by reading.
   Write the test at that boundary first (trades at 4 of 5, word Strangers, ask accepted, a batch that crosses 12
   eggs), compared with the same trades made one at a time. If it fails, `fair` reads the words as they stood before
   that unit's `done`. If it passes, say so in the change note with the numbers and keep the test.
3. **Bikes and buggies.** Each single purchase started a ride (`state.ride` with a new id). A batch of n raises
   `t.rides[goods]` by n and starts one ride. Either each one is started as n single purchases would, or the row's
   most is 1; say which in the change note and test it against single purchases.
4. **The row says what the confirm will move.** A price can change inside a batch, so the row shows the total for the
   chosen amount beside it ("3 for 42 scrap", "sell 12 for 30 scrap"), worked out by the same rule that makes the
   trade.
5. **Tidy:** `gatherCoop` in `home-rule.js` is now used by a test only. Use it for the batch or remove it and the
   test's use of it. The prompt "Press F to gather the eggs from the coop." stays true after item 1.

**Checks for this round:** the card's eight suites, the four guards once, `test-browser-scenarios` and
`npm run build`. List each changed assertion in the change note with its reason.

**For Claude to run, after this round:** `story-talk-look`, `open-home-ground`, `look-wall-town-people`, the laptop
suites named in round 1's note, and the hens by hand: F and Enter at a nest.

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in the talk's own files.
**Order:** can start now. It opens `MENU-DIRECTIONS`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2e. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/menu-amounts` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Kyle, 3 December 2026: collecting eggs and trading take one click for each single thing, and each click closes and
reopens the conversation. He asked for "an up and down arrow for quantity".

Today a choice ends a talk (`src/story/talk.js:102-103`), a new talk starts again at its `lines` (`talk.js:31-46`),
and the list is replaced in `src/story/talk-view.js:384`. `packMenu` and `menuShop`
(`src/world/open/wall-town-trade-rule.js`, lines 159-190, 224-230 and 287) make one item for each choice.
`packTownBasket(home, basket, id, amount = 1)` already takes an amount.

## Build

A new `amounts` phase in `src/story/talk.js` and `talk-view.js`: the conversation stays open and shows one row for
each kind of thing, with an amount. Up and down set the amount, limited by what the player has or can pay for, and
one confirm moves the lot. Use it in `packMenu`, `menuShop`, the hens' eggs, the raid plan
(`src/world/open/parts/home.js:794-826`) and the kept menu (`src/world/open/wall-town-kept-rule.js:261, 300-327`).
The audit's section 4 lists 13 menus that take one click for each thing: each either moves to the new phase in this
card or is listed in the change note for a follow-up. What is paid and what is saved for an amount of n equals n
single trades today.

**Checks:** `test-story-talk`, `test-story-talk-input`, `test-under-the-wall`, `test-home-ground`, `test-home-hens`, `test-mission-board`, `test-night-1`, `test-night-2`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent review, because Ratchet's shops save what is traded; the `story-talk-look` scenario.
