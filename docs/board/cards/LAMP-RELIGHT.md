# LAMP-RELIGHT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rule code, words on the screen and checks, with no laptop picture
needed to build it.
**Order:** can start now. It no longer waits for `NIGHT-1-RISK-TUNE` (Claude, 4 December 2026): that card went to
round 8 and changes the riders' part of `src/world/jobs/night-1-rule.js`, `src/world/world-hud.js` and
`tools/test-night-1-easy.mjs`, while this card changes the lamp's part. Leave the riders' and the road's code and
tests as they are. Whichever of the two is handed back second merges current `integration/wasteland` first and keeps
both. `LAMP-PLAY` (Claude's hand play) is finished after this card, and `LAMP-TRY` (Kyle's try) follows that.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), "Two endings at Night 1's lamp, as
today": "A player who is knocked down wakes at the hearth and can get back in time, or comes back too late to a dark
lamp and the ember is lost." and "A lamp shows when an Ash Man is smothering it."

## What the hand play found (Claude, 4 December 2026, `LAMP-PLAY`, second sitting)

The game does not do what the plan's sentence says. Measured in play:

- The smotherer puts a lit lamp out in four seconds, and the night closes in that instant
  (`src/world/jobs/night-1-rule.js`, `complete = smothered || ...`). The closing talk opens at once.
- The hearth is 72 m from the gate lamp, about eight seconds at a sprint, and a player who goes down lies for
  2.5 seconds first. On Medium Claude went down beside the lit lamp with the smotherer at 20 health, woke at the
  hearth, and the lamp was out before a step could be taken. No player can get back in time once the lamp is lit.
- While he smothers, the top line still reads "Keep the gate lamp alight until dawn." A player who has turned to
  fight the thrower is told nothing.
- Nothing on the screen shows how long the night at the lamp lasts. Claude stood at the hearth for the whole two
  minutes under "Carry the brand to a dark lamp.", and the night closed without a word.
- The closing talk is the same whether the lamp was held or lost. Nobody thanks the player, and nobody says that an
  ember was spent.

## What to build

1. **A smothered lamp is dark, and it can be lit again.** Putting the lamp out no longer ends the night. The lamp
   goes dark (`lamps[lamp.id]` false), the four seconds start again from nothing, and the smotherer stays on his
   spot beside the post and strikes whoever comes within his reach, as he does today before the lamp is first lit.
   The player lights it again exactly as the first time: a burning brand inside the ring for the same seconds. When
   it is lit again he smothers again.
2. **The night at the lamp ends in two ways only.** Held: the lamp is burning and every Ash Man has been down for
   two seconds (as today), or the lamp is burning when the two minutes end. Lost: the lamp is dark when the two
   minutes end. The clock keeps running while the player is down and while the player is at the hearth. The effects
   of each ending (the mark, Auntie Solder's word, the ember) stay exactly as they are in `night-1.js`.
3. **The screen says what is happening**, each as one full sentence on the top line, the first that applies:
   - while he smothers: "An Ash Man is smothering the gate lamp. Knock him down before it goes out.", with the four
     seconds drawn as a bar that empties (use the lamp-lighting bar's place and look);
   - while the lamp is dark after it has been lit once: "The gate lamp is out. Light it again before dawn.";
   - in the last thirty seconds, whatever else is true, a second line under the first: "Dawn is close."
   Beside the BRAND bar, on the attacked route only, a second bar labelled DAWN empties over the two minutes.
4. **The closing talk says how the gate went.** One line by Auntie Solder before the ember count, on the attacked
   route only:
   - held: "You kept the gate lamp burning with Ash Men at the post, and the whole town watched you do it."
   - lost, with no reserve: "The Ash Men put the gate lamp out, so I have lit it again with an ember from the
     store."
   - lost, with the reserve kept: her line of today stays ("That's our last ember. I'm keeping it right here in the
     hearth.").
   These are Claude's words. Do not reword them.
5. **Measure Easy and Medium again.** `tools/test-night-1-easy.mjs` measured the lamp at 26 wins of 40 on Easy and
   6 of 40 on Medium before this change. A lamp that can be lit again will be held more often. Report the new
   numbers. Easy stays near six in ten (the plan: "Easy is won about six times in ten"): if Easy rises above 30 of
   40, make at most two tuning passes, in this order, and report each: the two minutes shortened (not below 90
   seconds), then the smotherer's health raised (not above 80). Change no assertion to make a number pass; if the
   bound cannot be met in two passes, leave the assertion failing and say so in the change note.

## Not in this card

The Ash Men's bodies (they wait for the people trial), any new sound, and the fight rule of any other night.

## Checks

`test-night-1`, `test-night-1-easy` (the lamp route, Easy and Medium), `test-world-job-mode`, `test-combat-hud`,
`test-story-talk`, every other suite that names `night1Lamp`, `smother` or the closing talk
(`git grep -l -E "night1Lamp|smother|night1Closing" -- tools`), the four guards and the build. New tests, written
to fail first: a smothered lamp does not end the night; a lamp lit again and burning at two minutes is held; a
lamp dark at two minutes is lost and costs the ember; a player who goes down with the lamp lit, wakes at the
hearth, returns and lights it again holds it; each top line and the bar show in their case; each closing line shows
in its case and in no other.

**For Claude to run:** the browser scenario `look-night-1-lamp`, and the attacked route by hand both ways
(`LAMP-PLAY`).
