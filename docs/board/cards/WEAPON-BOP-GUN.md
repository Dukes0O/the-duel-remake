# WEAPON-BOP-GUN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: its flight and its look are judged on the laptop.
**Order:** after `BELT-CORE` and `FIGHT-NIGHT-2`. It opens `WEAPON-TASER`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 7. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: a bop gun, a "projectile on a cord" that is collected back and has infinite uses.

One entry on the belt. A weight flies out on a cord, knocks down the first man it meets by the fight rule, and
reels back to the hand. It never runs out. Its cost is the time the reel-in takes and its short reach, both set in
the fight table so that the brand and the rocket launcher still have their uses. It injures one of your own people
as a blow does. The cord and the weight are drawn in code. Name a cue for the shot, the hit and the reel.

**Checks:** `test-onfoot-weapons`, `test-arsenal-core`, `test-night-1-easy`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** knock down three men with it in a fight and judge the reel-in.
