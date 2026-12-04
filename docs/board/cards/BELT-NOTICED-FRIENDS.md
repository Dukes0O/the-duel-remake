# BELT-NOTICED-FRIENDS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it shares Ratchet's rule files with open cards.
**Order:** after `BELT-NOTICED`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3. This card finishes what the review of `BELT-NOTICED` found on 3 December 2026. All of it is behind `belt`.

`BELT-NOTICED` merged: with a weapon drawn, the people of Tin Town and Ratchet step back and say so, traders refuse
to deal, and Ratchet's guards raise the alarm sooner. The review found no change with the switch off, and none with
empty hands or a tool in the hand. It found six places where the new behaviour is uneven.

## Build (settled by Claude)

1. **Friends trust you.** A person whose group is Sworn to the player does not step back, does not warn and can
   still be talked to while a weapon is drawn. Today only the shout and the bell leave the Sworn out: the step back
   (`armedRetreat` in `src/world/open/parts/people.js`, and the `!guard && view.weaponDrawn` block in
   `src/world/open/wall-town-notice-rule.js`) checks no group.
2. **A Sworn guard does not count the weapon.** Today the armed branch of `stepTownNotice` skips
   `protectedByGroup`, so a Sworn guard's count reaches 3, sets `noticed` and plays the "sure" cue, with no shout
   after it. A Sworn guard's count stays where it would be with empty hands.
3. **A guard who let you pass minds a weapon.** A guard who was paid, or whose challenge the player passed, does
   raise the alarm at a drawn weapon. This is kept, because a drawn weapon is a new offence. Write it in the
   rule's comment and assert it.
4. **A refused visit is not a meeting.** In `src/world/open/parts/buildings.js` the choice `row.id + '/meet'` is
   recorded before the weapon is checked, so a trader who refuses is still recorded as met. Record the meeting only
   when the trader deals.
5. **One warning for each person.** A person warns once, and warns again only after the weapon has been put away
   and drawn again. Today a player who walks in and out of 17 m of a person hears the line each time.
6. **A step back onto ground.** The place a person steps back to is 1.25 m straight behind. Check it against the
   walking grid in both towns, and if it is not walkable ground the person turns to face the player and stays.

## Proof

- `tools/test-under-the-wall.mjs`, `tools/test-story-people.mjs` and `tools/test-open-doors.mjs`: one assertion for
  each of the six items, each with a Sworn person or guard beside one who is not.
- One test with `belt` off and the launcher selected: nobody steps back, no trader refuses and the guards' counts
  equal the counts with empty hands. No test covers this today.
- `tools/test-open-roam.mjs`: the bell rings once while three guards see the weapon, and not again until the
  weapon has been put away and drawn again.

**Checks:** `test-under-the-wall`, `test-story-people`, `test-home-ground`, `test-open-doors`, `test-open-market-day`, `test-open-roam`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** nothing beyond the walk through both towns that `FOUNDATIONS-FINISH` already holds.
