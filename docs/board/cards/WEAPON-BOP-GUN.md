# WEAPON-BOP-GUN

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 2 (Claude, 5 December 2026, 03:32)

For the same lane and the same session, at `572ff2e31`. The independent review found no blocking fault and no
weakened assertion: the bop gun is behind `belt`, it uses the fight rule's own table, it writes nothing into a save,
and the three head items are answered. One thing stops the merge.

1. **Merge `integration/wasteland` and join `src/arena/modes/world-job.js`.** `FIGHT-EVERBURN-TOWN` merged tonight
   and changed the same passages (`brandCombatView` and the fight's event block). Keep the town's rule and your
   `bopHit`.
2. **The town's Ash Men now fight by the shared rule,** so a bop on one of them goes through `world.bopHit` like a
   lamp man. The branch of `hitPerson` in `src/bop-gun.js` that sets `man.gone` and `man.ash` on a `brandAsh` man was
   written for the old town rule: remove it, or name the man who still reaches it. Add a test in Light the Town: a
   bop drops a thrower and the smotherer by the rule, the town's count of men takes him, and his sack in the air
   lands as the rule says.
3. **A hostile crew's fighter.** `hitPerson` hands him to `damageRaider`, and when that refuses, sets his health to
   0 itself, which passes the crew's own rule by. Use the crew's own call (`damageCpuCrewFighter`), as the friendly
   case does, and test it.
4. **One sentence in the note for each of these:** whether a Night 1 lamp man can be both fallen and launched, and
   why not; that one bop drops any raider whatever his health (it is meant: the cost is the reach and the wait);
   what the hand shows in the third-person view, since the item borrows the wrench's hold.
5. Add `walk-solids` to the suites the note lists (it names `night-1-walk.js`), and say whether any suite needs the
   three cues in `tools/audio/catalog.json`.

**Claude runs after the merge:** `look-bop-gun`, `look-night-1-lamp`, `look-night-2-fight`, and the hand play (three
men from the belt: the reach, the sound of the hit, the wait for the weight), which joins `FIGHT-HIT-PLAY`.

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
