# WEAPON-BOP-GUN

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 23:32 (Claude): `FIGHT-NIGHT-2-LOOK` merged (laptop lane, `7df1574bb`), so this card can start,
in the session that built it.** Night 2's three kinds of men walk, wind up, fall and leave a pool by one function,
`footFightPose` in `src/world/brand-ash-view.js`, and a hand-flamer hit gives the thump and the ash
(`night.ash-man.poof`). Its review left three small things for this session:
1. The scenario `look-night-2-fight` has no row in `SCENARIO_AREAS` (`tools/run-browser-scenarios.mjs`), so it runs
   in every full pass. Give it the row the lamp's look has.
2. A fallen man who is also launched shows no pool since the stains were split out (`!actor.launch`). Say whether a
   lamp man can be both, and test the answer.
3. The dark ring on the aim mark (`src/combat-hud.css`) shows wherever a strike is ready, Night 1 included. That is
   accepted; name it in this card's note, since the look card's note did not.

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
