# HARM-PEOPLE-RULE

The short board entry controls current state, ownership, dependencies and locks.

**03:32, 5 December 2026 (Claude): `FIGHT-EVERBURN-TOWN` merged after round 2 (`97d515459`), so this card is next
for the same laptop session.** From that review, small, in this card's first hand-over:
1. `tools/test-everburn-job2.mjs`: the sack's place at release was pinned in x, y and z and is now pinned in x
   alone. Pin its height and z again.
2. `src/world/brand-carried.js` line 62 reads `worldJob.clockSec` with no check that a world job exists.
3. The note left unsaid, so say it in this card's note: the town's smotherer walks to the player only when the
   player is on foot; and the landing ring at Night 1's gate has the same outer edge with a band 0.10 m wide where it
   was 0.07 m (accepted).

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it adds to the saved record and shares files with open story cards.
**Order:** after `FIGHT-NIGHT-2` and `CAST-LIST`. It opens `HARM-CAR-BUMP`, `HARM-MISSION-FAILED` and `HARM-EXILE-DESIGN`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, "Everyone else can be hurt too". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026. Gratian will test shooting his own villagers, and "they should actually get injured. If he
shoots an RPG, they should be injured, and they have to go get medical help." "They require multiple shots or
multiple beatings. They will run away." "If you actually kill someone, you get a warning ... the warning is that
you'll be thrown out of Tin Town if you do that again." "If you blow up or kill a main character, then there needs
to be like a mission failure screen." "There are some untouchables ... you cannot kill them. If you injure them,
they get medical assistance. If you kill them, you just fail and restart."

No person has health today (`src/world/jobs/story-people.js`, `src/world/open/parts/people.js`,
`src/world/open/routine-rule.js`).

## Build, behind a new switch `people-harm` (`dev`)

| Who | Shot or beaten | Killed |
|---|---|---|
| An opponent | Goes down by the fight rule | Yes |
| One of your own people who is not a main character | Injured. It takes several shots or blows. The person runs away and goes for help | Can be killed. The first killing brings the warning. The second sends the event that HARM-THROWN-OUT uses |
| A main character (the mark on the cast list) | Injured, and gets help | The mission is failed: send the event that HARM-MISSION-FAILED uses |

1. **Health for every person**, from one table by kind of person.
2. **Injured.** The person runs from the player and goes for help. Claude's ruling: in Tin Town the injured go to
   the hearth, where Auntie Solder tends them, and Dot tends Auntie Solder. In another town they go to its nearest
   tended fire. An injured person is back, bandaged, at the next dawn.
3. **A person the story needs.** An injured main character still keeps every story appointment, bandaged. Check each
   night's steps against this and list any step that would break.
4. **Killed.** A person who is not a main character stays dead for that career.
5. **The warning,** at the first killing of one of your own. Cinder on the radio: "What are you doing? That was one
   of ours. Do that again and you are out of Tin Town." Auntie Solder aloud, when she is within earshot: "Put that
   down! You have killed one of our own. Once more and the gate is shut to you." Name the cue for each.
6. **The record.** Injuries, the count of killings and the warning join the open land's one record, and are written
   with it at a save, never between saves (`docs/SAVE_POINTS.md`, or the plan's step 8 until that page exists). A
   career saved today opens unchanged.

## Design home

`docs/ON_FOOT.md`, section "Harm and what follows", with Kyle's words and the table.

**Checks:** `test-story-people`, `test-open-state`, `test-night-1`, `test-night-2`, `test-under-the-wall`, `test-home-ground`, `test-feature-flags`, `test-preview-launcher`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent review of the saved record; HARM-PLAY.
