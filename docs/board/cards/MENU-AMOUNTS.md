# MENU-AMOUNTS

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
