# LAMP-PLAY

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `LAMP-WALK-SOLIDS`, `LAMP-REACH`, `LAMP-HANDS`, `LAMP-FIGHT-RULE` and `LAMP-FIGHT-LOOK`. It opens `LAMP-TRY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), "The plan in one view" and step 4, "Two endings at Night 1's lamp". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

With `tools/hand-drive.mjs` (visible Chrome, real keys), on the merged game:

- the three proofs of step 1: every doorway at a walk and at a sprint, F from behind a wall (and at the gate lamp from
  outside its fence, asked for by LAMP-REACH), a villager in a doorway;
- a walk into each drawn solid of Night 1 (the diner's walls, the bread oven, the Wash's track stones), asked for by
  LAMP-WALK-SOLIDS: a low stone that stops a walker must read as a thing to step around, or it gets a lower cut-off;
- the attacked route with the lamp held, and again with the lamp lost after waking at the hearth;
- the arrival without an attack, once;
- from LAMP-FIGHT-RULE: the fight is decided in about half a minute. The smotherer puts a lit lamp out in four
  seconds, so a player who leaves to heal loses the lamp; go to the hearth and come back, and judge whether four
  seconds is fair or needs to be longer. The lamp counts as held two seconds after the last Ash Man falls (changed
  at the merge; before, a winner stood for about 90 seconds until the two-minute clock ran out): judge whether the
  fall is seen before the closing talk opens. Waking at the hearth has no moment of safety: go down with an Ash Man
  near the hearth and see whether he strikes at once. Skip the closing talk quickly while down and check that the
  player still wakes at the hearth and not at the car;
- from LAMP-FIGHT-LOOK: listen to the five cues at their sources (`world.brand.swing`, `night.lamp.strike`,
  `night.lamp.sack`, `night.ash-man.down`, `night.lamp.gutter`). Walk round the ash puff as a sack lands: it is
  drawn on flat sheets, and the review doubted that it shows from the side. Lose, try again, and check that no red
  pool lies where nobody has fallen (a pool showed under a standing man in the first pictures and was cured at the
  merge). Judge the fallen man and his pool against Kyle's mark for blood. A small dark rectangle sits just below
  the middle of the view in every picture of the fight and of Tin Town: find what draws it;
- at least one loss on Medium.

Pictures are taken in the real game with its screens up and go to Kyle with a note on which earlier choices bring
the attack. A small fault is fixed here. Anything that needs another round becomes a Codex card on the board.

## First sitting, 3 December 2026 (Easy, the attacked route, started at the hearth)

Played with `tools/hand-drive.mjs`. Every number below was read from the game while it ran.

- **The run.** From the hearth the brand burns for 90 seconds and the lamp is 72 m away, about 8 seconds at a
  sprint. The screen says "Carry the brand to a dark lamp." and rings the lamp in orange. The lamp lights after
  about a second within 1.2 m of it.
- **The fight.** The thrower falls to two swings and the smotherer to three. The whole fight, from the hearth to
  the lamp held, took 17 to 20 seconds of play. A clean run still cost 40 health at the thrower and 50 at the
  smotherer, leaving 20 of 110. The tool swings about once a second, slower than a hand on the mouse, so a player
  takes fewer hits than this: the health left over is to be judged again by hand after `LAMP-SMOTHER-PLACE`.
- **Going down.** Standing turned away from the thrower took the player from 110 health to none in about 9
  seconds. The screen said "Down. Returning to the hearth." The player woke at the hearth with the brand relit and
  health climbing from 55 to 85 within two seconds.
- **The lamp held.** Two seconds after the second man fell, the closing talk opened at the hearth with Auntie
  Solder. The thrower's fall and his mark were seen in that time.
- **The lamp lost.** The smotherer put the lit lamp out in four seconds, twice.
- **Fault, carded as `LAMP-SMOTHER-PLACE`.** While he smothers, the smotherer is drawn on the lamp post and
  measured 1.1 m away. Three swings at the drawn man did nothing, and a swing at an empty place took his health.
  The attacked route is played again, from both sides of the post, when that card has merged.
- **Not a fault.** Two things looked wrong and were the tool's doing: only a `hold:Mouse2` step swings, and a start
  that sets the feud to Raiding without the mark `ash-saw-pot` skips the closing talk.

Still to play: the three proofs of step 1, the walk into each drawn solid, the arrival without an attack, the lamp
lost after waking with its closing talk, the trip to the hearth and back against the four seconds, waking with an
Ash Man near the hearth, skipping the closing talk while down, the ash puff from the side, a retry with no stray
mark, the small dark rectangle, and a loss on Medium.

## After LAMP-SMOTHER-PLACE (merged 3 December 2026): to play and judge

The smotherer now walks to a spot on the hearth's side of the post, 0.76 m from it, and the four seconds begin
only while he stands exactly there. Play the attacked route from both sides of the post, and judge these, which
the review raised from the code:

- a player standing within about 0.7 m of that spot keeps him off it, and the lamp then counts as held at two
  minutes. Stand there and see whether guarding the post by standing at it reads as fair play or as a trick, and
  whether he fights the player while he is kept off;
- the thrower, who walks to the lamp when the brand is out, may stand on the smotherer's spot. Put the brand out
  on purpose and watch;
- his route to the spot is worked out once. Push him away from the post with the car or by standing in his way,
  then step aside, and see whether he finds the spot again or stands still;
- before the lamp is lit the post still shields him from a swing made across it;
- the pictures of him on the post were taken looking up. See from eye level at 1.5 m whether he is in the view.
