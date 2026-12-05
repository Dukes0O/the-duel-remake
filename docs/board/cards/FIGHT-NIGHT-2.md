# FIGHT-NIGHT-2

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 20:42 (Claude): the shared fight's blows are a tenth harder since `LAMP-EASY-RATE` merged.** In
`FOOT_FIGHT_RULE.difficulty` (`src/world/jobs/foot-fight-rule.js`) the blow is now multiplied by 1.1 on Easy, 1.3 on
Medium and 1.35 on Hard (it was 1, 1.2 and 1.25). Merge current `integration/wasteland` before measuring Night 2,
and take any measure of this card on those numbers. `FIGHT-HIT-FEEL` merged too: its holds come from the rule's own
events, so Night 2's fight gets them with nothing to build.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in Night 2's own files.
**Order:** after `LAMP-STRIKE-CUES` and `WALK-SOLIDS-NIGHT-2`. Kyle tried the lamp on 4 December 2026. It opens `FIGHT-NIGHT-2-LOOK`, `FIGHT-EVERBURN-TOWN`, `FIGHT-WALL`, `FIGHT-HOME-RAIDS`, `HARM-PEOPLE-RULE` and `WEAPON-BOP-GUN`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4b. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/fight-night-2` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Read Kyle's answer on his try of the lamp first (under "Claude answers" at the foot of this card). The rule of
`src/world/jobs/foot-fight-rule.js` (`docs/ON_FOOT.md`, "The fight") is used for every man on foot in Night 2.

- Night 2's men are new rows in the table. The scout's own rules stay (`scoutTurned` and `scoutDowned` in
  `src/arena/modes/world-job.js` near 1806 and 2438).
- A man hit by the flamer goes down, and the rule sends an event that FIGHT-NIGHT-2-LOOK draws as a thump and a
  poof of ash.
- The player can be hurt, as at the lamp.
- Night 2's tests that check for no damage are rewritten on purpose, each one listed. The proof that Easy can be
  won about six times in ten is run again.

What is in the player's hand in Night 2 does not change here. BELT-CORE does that.

**Checks:** `test-night-2`, `test-night-2-polish`, `test-night-2-scenario`, `test-world-job-mode`, `test-night-1-easy`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** play Night 2's scout and chase by hand and lose at least once on Medium.

## Claude answers

**4 December 2026: Kyle tried Night 1's lamp twice on the preview, with W, A, S and D and the mouse.** The fight is
copied to Night 2 as it stands, with the cues of `LAMP-STRIKE-CUES`. His words, by subject:

- **The fight and the choice.** "The choice between running back to the hearth and staying and fight was actually a
  decision that I didn't realize I was making. I took a bunch of damage, then I'm like, whoa, gotta put an end to
  this. But it was too late." "You gotta take the guy out. And that's, that's good."
- **Reach and a man's health.** "I kept lighting the lamp without being able to strike him. I didn't realize I was
  too far away from him." "I don't even remember if he had a damage bar." Both are built in `LAMP-STRIKE-CUES`,
  in the shared rule and view, so Night 2 shows them too. Do not build a second set here.
- **The fall.** "He just went flat. He didn't collapse." A fall that is seen is in `PEOPLE-REBUILD-ASH-MEN`.
- **Lighting the lamp again from the ring, out of reach.** "It's not a cheat because the lamp relights, but then he
  puts it out and the lamp relights and he puts it out. And eventually, this battle is going to end because there
  are other timers. So I think that's a fine thing to leave in." Keep the same behaviour wherever Night 2 has a
  thing to keep alight.
- **Being knocked out.** Kyle answered on 4 December 2026: a knock-out ends the player's part in the night
  ("Yes, it ends"). `LAMP-OUT-ENDS-NIGHT` built the shared rule and Night 1's ending (merged 4 December 2026): the rule sends `footKnockout` once, and Night 1's own step `night-1-carried` darkens the screen for 2.5 seconds and wakes the player at the hearth.
  In each of Night 2's foot fights a knocked-out player does not get up: the fight is decided at that moment by
  what is already true (a thing kept alight counts only if it is lit and the man who puts it out is down), the
  player wakes at the hearth at dawn with one line from Auntie Solder that says he was carried in and what became
  of the fight, and nothing about the hurt is saved. Read the knock-out from the shared rule's one event and read
  no number of it anywhere else.
- **The endings.** Both closing scenes matched what happened at the gate. He said nothing against the walking.

**Left by the merge of `WALK-SOLIDS-NIGHT-2` (Claude, 4 December 2026).** Its test of the scout struck by the car now
parks the car beside the watch post before the whistle, and the fighter walks 2.5 m to it. Nothing tests the walk a
player really makes: from the watch post by the pump to the car at its home (`sites.car`) and into it while the scout
is still on the road. Add that test in this card with real walking inputs, and report how many seconds the walk
leaves him. If he cannot reach the car in time on Easy, say so in the change note and change no number.
