# LAMP-KNOCKED-OUT

The short board entry controls current state, ownership, dependencies and locks.

**Claude's design card, waiting for Kyle's answer to one question.** Nothing is built from it until he answers.
**Design:** Kyle's own try of Night 1's lamp on 4 December 2026 (`LAMP-TRY`).

## What Kyle said (4 December 2026)

"I accidentally got knocked down. I woke up at the hearth. Running back for the second lighting is fine. But I kind
of think that why should I run back for the second lighting? Shouldn't it be something like, once you get yourself
knocked out, you need medical attention, like you're done for the day."

## What the game does today

A player whose health reaches nothing lies for 2.5 seconds, wakes at the hearth with half health
(`down` in `src/world/jobs/foot-fight-rule.js`), and can run back to the lamp in about twelve seconds. The fight goes
on until dawn at 90 seconds. On Easy the lamp is held about six times in ten and on Medium about five, and those
counts include plays in which the player was knocked down and came back.

## The question for Kyle

Should being knocked out end the player's part in the night?

**Claude's recommendation: yes.** The screen goes dark, and the player wakes at the hearth at dawn with Auntie Solder
tending the hurt. The lamp is lit at dawn only if it was lit and no smotherer was left standing when the player
fell; otherwise it is dark, and the closing scene says the player was carried in. What this gains: the choice Kyle
liked (go back to the hearth to get warm, or stay and fight) carries a real cost, because staying too long ends the
night. What it costs: a player knocked out early watches the ending instead of trying again in the same night, and
the two held rates above fall, so the fight is measured again and the men's damage is lowered until Easy is back at
about six in ten. `LAMP-STRIKE-CUES` adds the line that says the player is badly hurt in time to act on it, and this
change should not be built before that card is in.

**The middle way, if Kyle prefers it:** the first knock-down stays as today, and the second ends the night.

## When Kyle answers

Claude writes the build card for Codex (the rule, the closing lines for each ending, the new measurement and its
bounds) and removes this card. `HARM-PEOPLE-RULE` ("your own people are injured and tended") is read first, so
that the player's own hurt and the crew's follow one rule.
