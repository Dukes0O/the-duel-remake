# HOME-GROUND-9B

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules, words and the real clock), Home Ground's step 9, second half: an apprentice drives the Timber
Road for him. Kyle's ideas of 27 November 2026 (`docs/HOME_GROUND.md` section 11: "After that, an apprentice can go.
The trip takes two real days and costs more food for the same timber. Going himself is always the better bargain."), and
his ruling of 21 November that a recurring job he has done by hand can be handed to an apprentice, offered in plain
words by name. Behind `home-ground`; it changes the save, so it keeps the lane tier and one independent review.

## Design, settled by Claude before code

**Who and when.** Once Gratian has brought timber home from the Sawpit twice himself, Wren offers on the board: "You've
shown me the road twice. Load the flatbed and I'll take it down to Agnes while you're busy." From then on, F at the
board offers "Press F to send Wren down the Timber Road." when the flatbed is loaded with food at the shed (the same ten
crates at most).

**The trip** takes two real days, counted while the game is off too. The flatbed is away for those two days, so he
cannot use it, and Wren is away from the crew (Rook works alone at half speed). The board says where she is in one
sentence when he comes home ("Wren is on the Timber Road with six crates. She'll be back tomorrow evening.").

**The bargain.** Wren gets less for the same food: a crate of eggs or vegetables buys half a bundle (rounded down per
trip), a crate of power food one bundle. Going himself stays the better bargain, as Kyle settled. The road's danger is
in the sums, not played: one trip in five loses a third of the load to raiders (seeded), and the board says so plainly
("Wren ran into raiders at the ford and lost two crates, but she's home safe with three bundles."). Wren always comes
home.

**What he sees.** The flatbed is gone from beside his gate while she is away, and back with the timber stacked on its bed
when she returns; a tap at the shed unloads it into the store.

**The save:** the next version adds `apprentice` (`{who, crates, began, outcome}`) and his own count of trips home with
timber. Older versions load unchanged after the verified backup.

**Sound cues** to name: `home.apprentice.setout`, `home.apprentice.home`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: offered only after two trips home with timber; two real days across a closed
  game; half a bundle per food crate and one per power-food crate; one trip in five loses a third, seeded; Wren always
  comes home; the flatbed and Wren are away meanwhile and Rook works at half speed; a save from step 10 loads unchanged.
- The lane tier, the rule 23 guards and `npm run build`. One independent review of the save. Claude drives it by hand.

## Claude answers
