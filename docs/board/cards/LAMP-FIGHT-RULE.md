# LAMP-FIGHT-RULE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it shares Night 1's files, and its numbers are settled against Claude's play.
**Order:** after `LAMP-HANDS` and `LAMP-REACH`. It opens `LAMP-FIGHT-LOOK` and `LAMP-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4a. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "No risk, no reward...total boredom", and "you should always be able to lose health".
Today nobody loses health on either side at the lamp, the Ash Men are not solid, and the sound of thrown ash plays
where the player stands.

## What exists and stays

`stepNight1Lamp` (`src/world/jobs/night-1-rule.js:188`) ends an attacked lamp step when the lamp is smothered or at
120 seconds, and sends `night1Lamp` with `held`. `src/world/jobs/night-1.js:372-381` records the ending: a held lamp
gives the mark `held-town-gate` and Auntie Solder's good word, and a lost lamp costs the town one ember unless the
mark `night-1-reserve` exists. When the feud is not `Raiding`, no Ash Men come and the lamp is lit without a fight.
All of this stays as it is.

## Build

1. **One fight rule for people on foot**, in a new file `src/world/jobs/foot-fight-rule.js`, with a table of enemy
   kinds: pace, health, reach, damage, what it throws. Night 1's two Ash Men are its first rows. The FIGHT cards add
   rows later.
2. **The Ash Men.** They are solid to a walker. They walk on clear ways of the walking grid. They strike at arm's
   length, about 1.2 m, after a wind-up of about half a second. The thrower's ash is a sack with a flight of at least
   0.8 seconds, so it can be seen and sidestepped. The cue `world.ash.throw` is placed at the thrower.
3. **The brand.** A swing that connects takes health from an Ash Man. He goes down when it is gone, and the rule
   sends an event for the look card to draw.
4. **The player.** A strike or a sack that lands takes health. A sack that lands can also put the brand out, and it
   is relit at the hearth, at a brazier or at a lit lamp. Health comes back while the player stands within about 3 m
   of the hearth, a brazier or a lit lamp that is not being smothered (Claude's recommendation, judged in play).
   First measure what a world job does today when the fighter's health is gone
   (`src/arena/modes/world-job.js` near 1521 and 1532) and write it in the change note. The rule here: a player with
   no health goes down and wakes at the hearth with half of it back.
5. **The clock keeps running** while the player is down or away. `elapsed` and the smothering never pause. A player
   can get back in time, or comes back to a dark lamp, and the story carries on with the lost ember.
6. **The lamp step sends an event** while an Ash Man is smothering the lamp, for the look card.
7. **Easy is won about six times in ten.** Add a plain scripted player to `tools/test-night-1-easy.mjs`: walk to the
   nearer Ash Man, swing when in reach, go to the hearth under a third of health, come back. Over at least 40 seeds
   the lamp is held in 50 to 70 of every 100 on Easy, and less often on Medium than on Easy. Every number sits in
   one table in the rule's file.

## Do not

Change the lamp's two endings or what they do to the story, the arrival without an attack, or what a brand earns.

## Design home

`docs/ON_FOOT.md`, section "The fight": the rule, the table, and Kyle's words above.

**Checks:** `test-night-1`, `test-night-1-easy`, `test-world-job-mode`, `test-everburn-job2`, `test-everburn-easy`, `test-onfoot`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent review of the numbers (rule 17), then LAMP-PLAY.
