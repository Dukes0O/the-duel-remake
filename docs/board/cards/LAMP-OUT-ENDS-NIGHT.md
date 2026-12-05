# LAMP-OUT-ENDS-NIGHT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the rule, the words and their tests are in Night 1's own files and the
shared foot fight.
**Order:** before `FIGHT-NIGHT-2`, which builds its own endings on this rule.
**Design:** Kyle's try of Night 1's lamp on 4 December 2026, and his answer the same day. Behind `story-choices`
(rule 23).

**For Codex's cloud:** build on `codex/lamp-out-ends-night` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run a browser: list those
checks under "For Claude to run".

## What Kyle said (4 December 2026)

"I accidentally got knocked down. I woke up at the hearth. Running back for the second lighting is fine. But I kind
of think that why should I run back for the second lighting? Shouldn't it be something like, once you get yourself
knocked out, you need medical attention, like you're done for the day."

Claude asked him: "Should being knocked out end your part in the night?" Kyle: "Yes, it ends".

## What the game does today

A player whose health reaches nothing lies for 2.5 seconds and wakes at the hearth with half health (`down` in
`src/world/jobs/foot-fight-rule.js`; `footFightRecovery` and the `brandRecovery` request in
`src/arena/modes/world-job.js`). He can run back to the lamp in about twelve seconds, and the fight goes on until
dawn at 90 seconds (`lamp.deadline`). The notice reads "Down. Returning to the hearth."

## The rule to build

1. **A knock-out ends the player's part in the night.** When the player's health reaches nothing in a story night's
   foot fight, he does not get up again that night. The screen goes dark over the 2.5 seconds he lies there. The
   notice reads "You are knocked out. Your night ends here." There is no return to the hearth with half health, and
   `healthShare` leaves the rule.
2. **The fight is decided at that moment, without him.** In Night 1 the lamp counts as held only if it is lit and
   the smotherer (`guardsLamp`) is down when the player falls. Otherwise it is dark. The step sends the same
   `night1Lamp` event as today, with `held` set by that test and a new field `carried: true`. The ledger's effects
   for a held and a dark lamp stay exactly as they are (`src/world/jobs/night-1.js`, the `lampResult` block).
3. **He wakes at the hearth at dawn.** The scene that follows the lamp opens with one new line from Auntie Solder
   before its present lines, chosen by the ending:
   - lamp held: "Lie still. They carried you in from the gate, and the lamp is still burning because you put the
     smotherer down first."
   - lamp dark: "Lie still. They carried you in from the gate. The lamp went out after you fell, so we will light
     it again tomorrow."
   Each line gets its voice file by the voice line's usual steps. The player stands at the hearth, on foot, at full
   health when the scene opens.
4. **The warning stays the player's chance to act.** "You are badly hurt. The hearth will warm you." (from
   `LAMP-STRIKE-CUES`) shows as it does now. Going back to the hearth to get warm still restores health, so the
   choice Kyle liked (go back to the hearth, or stay and fight) now carries a real cost.
5. **Nothing is saved about the hurt.** The player is whole again at the next night, as an injured person is "back,
   bandaged, at the next dawn" on `HARM-PEOPLE-RULE`. No save field is added and a career saved today opens
   unchanged.
6. **Night 2 and later fights.** The shared rule reports the knock-out once (one event the night's own step reads),
   and each night decides its own ending from it. This card builds Night 1's ending only. `FIGHT-NIGHT-2` builds
   Night 2's on the same event.

## The measurement

`tools/test-night-1-easy.mjs` plays the lamp 100 times on Easy and on Medium (`defendLamp`). Its bounds stay as they
are: the Easy lamp is held 50 to 70 times in 100, and Medium less often than Easy. With this rule both counts fall,
because a play in which the player fell and came back no longer counts as held.

- Measure first with no number changed, and write the two counts in the change note.
- Then lower only the Ash Men's damage (`sack.damage` and the smotherer's blow in `FOOT_FIGHT_RULE`) until the Easy
  count is back inside 50 to 70. Three passes at most. Write each pass and its counts in the change note.
- Add to the printed line the number of Easy plays that ended with a knock-out. Report only. If more than 30 plays
  in 100 end that way after the last pass, stop and ask on the card.
- Change no bound and no part of the scripted player.

## Checks

`tools/test-night-1.mjs` gains, each seen failing first: a knock-out with the lamp lit and the smotherer down ends
the step held and carried; a knock-out with the smotherer standing ends it dark and carried; the player does not rise
during the fight; the scene after the lamp opens with the right line of the two; the ledger's effects match today's
for held and for dark. `tools/test-night-1-easy.mjs` passes with its bounds unchanged. Every older suite that names
`footFightRecovery`, `brandRecovery`, `healthShare` or the old notice is brought up to date, and each changed
assertion is listed in the change note. Rule 23's small set and `npm run build`.

**For Claude to run:** play the lamp on Easy by hand, fall once with the smotherer down and once with him standing,
and read both waking scenes on the real screen; the `look-night-1-lamp` and `night-1-look` scenarios.

## Claude answers
