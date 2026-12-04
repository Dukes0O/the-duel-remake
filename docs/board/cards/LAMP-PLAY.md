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

## Second sitting, 4 December 2026 (seven runs: five on Easy, one meant as Medium that ran on Easy, one on Medium)

Played with `tools/hand-drive.mjs` on the merged game (integration at `00057b60f`), started at the hearth with the
feud at Raiding and the mark `ash-saw-pot` set, as the story sets them. Every number was read from the game while
it ran. The tool cannot move the mouse, so the view was turned to face a named man or place before each step; the
walking, the sprinting and every swing were real keys and clicks. The tool swings about once a second, and a hand
can swing every 0.6 seconds.

- **The attacked route, lamp held, from the hearth's side of the post (Easy).** The thrower fell to two swings and
  the smotherer to three, all three at the man as he is drawn, 1.1 m away. `LAMP-SMOTHER-PLACE` is cured from this
  side. The fight took 18 seconds from the hearth, and 20 health of 110 was left.
- **From the gate's side of the post (Easy).** With short clicks the thrower cost one hit. Standing 1.6 m from the
  smotherer with the post between, three swings felled him and he never struck back: the brand reaches 1.75 m and
  he reaches 1.2 m, and while he smothers he does not leave his spot. 90 health of 110 was left. A player who
  learns this wins every time on Easy without being touched by him. It reads as fair use of a longer weapon, and it
  is for Kyle to judge at his try.
- **The ring is wider than this card said.** The lamp began to light from 3.2 m away and took two seconds. A player
  can light it from outside the smotherer's reach.
- **Going down (Easy).** Standing still beside the thrower took 110 health to none in nine seconds. The player woke
  at the hearth with the brand whole and health climbing to full within about four seconds. Neither Ash Man left
  the lamp, so a player who wakes at the hearth is safe there.
- **The lamp lost by the clock (Easy).** Claude stayed at the hearth. The top line read "Carry the brand to a dark
  lamp." for the whole two minutes, nothing showed the time, and at 120 seconds the closing talk opened.
- **The lamp lost to the smotherer (Easy).** With the thrower down, the lamp was lit from the ring's edge and left
  alone. He put it out in four seconds and the closing talk opened in the same instant. The top line read "Keep the
  gate lamp alight until dawn." throughout.
- **A loss on Medium.** The first try at Medium ran on Easy: the tool's start must set `app.cpuDifficulty`, since
  the fight reads the player's setting. On Medium, fought the plain way at the tool's pace, the thrower landed two
  hits (21 each) and the smotherer three (26 each). Claude went down beside the lit lamp with the smotherer at 20
  health, woke at the hearth with 58 health, and the lamp was out before a step could be taken. The player woke at
  the hearth and not at the car.
- **The arrival without an attack.** No Ash Men came, the lamp lit in two seconds, and the thought about the
  walkers followed. It works.
- **The closing talk is the same whether the lamp was held or lost.** Auntie Solder speaks only of the ember count.
- **The small dark rectangle is found and cured here.** It was the action chip under the crosshair
  (`.combat-foot-action`), drawn with its border and background while it held no words. It is now hidden while
  empty (`src/combat-hud.css`).
- **The answer to the plan's question.** Once the lamp is lit, going back to the hearth is not a choice: the
  smotherer needs four seconds and the trip needs sixteen, and a lamp put out ends the night at once. The plan says
  a player "can get back in time, or comes back too late to a dark lamp", so the game falls short of the plan.
  `LAMP-RELIGHT` (Codex) makes a smothered lamp dark and able to be lit again, puts the smothering and the coming
  dawn on the screen, and gives Auntie Solder a line for each ending. This card is finished after it, and Kyle's try
  follows.

Not judged in this sitting: the five sounds (Claude cannot hear them; the listening stays owed), and whether the
lamp itself shows that it is being smothered (the pictures of those four seconds faced away from it).

## Third sitting, 4 December 2026, after LAMP-RELIGHT (one run on Easy, one on Medium)

Played on the merged `LAMP-RELIGHT` with the same tool: the walking, the sprinting and every swing were real keys
and clicks, and the turning was set between bursts.

- **Held, with the lamp put out once (Easy).** The thrower fell to two swings. The lamp lit from the ring's edge in
  two seconds. The smotherer put it out in four, the top line read "An Ash Man is smothering the gate lamp. Knock
  him down before it goes out." with the bar emptying under the crosshair, and the night carried on. The line became
  "The gate lamp is out. Light it again before dawn." and the lamp began to light again at once, because Claude was
  still inside the ring. Four swings from 1.3 m felled the smotherer, and two seconds later the closing talk opened
  with "You kept the gate lamp burning with Ash Men at the post, and the whole town watched you do it." The mark
  `held-town-gate` and Auntie Solder's Friendly word were written. 38 seconds from the hearth.
- **Down, back, and then lost by the clock (Medium).** Standing still in front of both men took 110 health to none
  in six seconds. Claude woke at the hearth with a whole brand and 98 health, sprinted back in twelve seconds, felled
  the thrower with two swings and lit the lamp at 48 seconds of the 90. So a player who goes down once can get back
  and light the lamp: the plan's sentence now holds. Claude then stepped out of the ring. The lamp was out four
  seconds later, the DAWN bar ran down, "Dawn is close." showed under the top line for the last thirty seconds, and
  at 90 seconds the closing talk opened with "The Ash Men put the gate lamp out, so I have lit it again with an
  ember from the store." No mark was written.
- **For Kyle to judge at his try.** A player who stands inside the ring and outside the smotherer's 1.2 m reach
  lights the lamp again two seconds after each smothering, without a swing. The lamp then burns four seconds in
  every six, so standing still holds the lamp at dawn two times in three. Knocking him down is quicker and certain,
  and it is the better play, but the lazy way is there.
- **The answer to the plan's question, again.** Going back to the hearth is now a real choice: the trip is about
  twelve seconds each way at a sprint, the lamp can be lit again, and 90 seconds leaves room for one trip and a
  fight, and hardly for two.

Not judged: the five sounds (the listening stays owed), and the smotherer's body beside the lamp, which stands off
the ground while he smothers (the bodies wait for `PEOPLE-REBUILD-NIGHT-1`).

Still to play, and none of it holds Kyle's try (`LAMP-TRY` is open to him since this sitting): the three proofs of
step 1; the walk into each drawn solid; waking with an Ash Man near the hearth; skipping the closing talk while
down; the ash puff from the side; a retry with no stray pool; standing on the smotherer's spot; the thrower on that
spot with the brand out; pushing him off his route; the swing across the post before the lamp is lit; the view of
him from eye level at 1.5 m.
