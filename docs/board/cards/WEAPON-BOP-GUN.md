# WEAPON-BOP-GUN

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 3 (Claude, 5 December 2026, 08:32)

For the same lane and the same session, at `5f7361b33`. Round 2's five items are done, the independent review found
no blocking fault, and its 26 suites passed on the laptop. It does not merge, because the design Claude wrote for it
is wrong, and Kyle said so on reading it:

> "you wrote somewhere that one strike takes someone out. that's kind of ridiculous. In no game does on strike take
> someone out except for 007 golden pp7. That's a ridiculously easy and uninteresting game mechanic for the player to
> one-shot everyone." (Kyle, 5 December 2026, about 08:30)

A weight that never runs out, reaches 6 m and drops any man at the first hit makes the brand and every other weapon
pointless. The sentence in round 2 that called this "meant" is withdrawn. **From this round no hand weapon ends a man
who is at full health with one hit.** The rocket launcher and the bombs, which are counted and can be used up, are
not part of this round.

1. **A bop hurts; it does not drop.** Add `damage: 14` and `staggerSeconds: .5` to `FOOT_FIGHT_RULE.bop`. A bop that
   lands takes 14 from the man's health by the same arithmetic as a brand swing, so a man of 40 falls to the third
   bop and a man of 80 to the sixth, and a bop and a brand swing add on the same health. The brand (20, at 1.75 m)
   stays the harder blow; the bop is the longer and weaker one. The event is `footEnemyHit` with the cause and the
   health left, and `footEnemyDown` only when the health reaches 0.
2. **A bop that lands staggers the man.** His wind-up, if one is under way, is cancelled and he cannot begin another
   for `staggerSeconds`. He is not pushed back. Each hit gets the thump of `FIGHT-HIT-FEEL` and `bop.hit`.
3. **Everyone else a bop can reach follows the same rule.** A raider and a hostile crew's fighter take the bop's
   damage through their own calls (`damageRaider`, `damageCpuCrewFighter`), not their whole health; a town enemy
   among the walking people falls at the third bop, not the first. If 14 would end any of them at full health in
   fewer than three hits, give that kind its own figure in the table and name it in the note. One of your own people
   hit by a bop is hurt by the bop's figure too (14, where the branch passes the brand's 20).
4. **The hand flamer, the same rule, the same line** (`src/world/jobs/foot-fight-rule.js`, where `bopped ||
   handFlamerHits` sets a man's health to 0). The flame now burns a man down while it is held on him: add
   `handFlamer: {damagePerSecond: 40}` to the table, so a man of 40 needs one second of flame and a man of 80 two.
   He keeps walking and striking while he burns. `FIGHT-WALL`'s last items are being built in the cloud now and pin
   balance figures for the open land's stands: merge `integration/wasteland` first, and where a pinned figure
   changes because of this rule, change it and list it.
5. **`world.bopHit` is cleared when it is read,** on every step, not only on a `footEnemyDown` event
   (`src/arena/modes/world-job.js`, about lines 1963 and 2879). With round 3 most hits do not end a man, so a hit
   left standing would count again on the next step. Test it: one bop takes 14 once.
6. `spawnBrandAsh` at `world-job.js` about line 2054 passes no `kind`. Give it one or say in the note why it needs
   none.
7. **Tests.** Every assertion that one bop or one touch of flame drops a man changes, because the rule changed: list
   each in the note. Add: one bop does not drop a searcher and the third does; the sixth drops the smotherer; a bop
   cancels a wind-up; a bop and a swing add; half a second of flame does not drop a searcher and a full second does.
   Bring `look-bop-gun`, `look-night-2-fight` and `story-night-2` up to date if they lean on one hit, and run
   `test-night-2.mjs`, `night-2-rest`, `fight-wall`, `everburn-job2`, `open-runaway` and the suites of round 2.
8. **The page.** `docs/ON_FOOT.md` says, in one short paragraph with the figures, how many hits each hand weapon
   needs against each kind of man. The note drops the sentence that one bop drops any raider.

**Claude runs after the merge:** the three looks, and the hand play on `FIGHT-HIT-PLAY`, which now judges the
figures of items 1, 2 and 4 (three men from the belt with the bop alone, then with the brand, then Night 2's Wash
with the flame). The figures are in the table so that the hand play can change them.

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
