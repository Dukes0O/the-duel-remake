# ASH-WAGON-FIXES

The short board entry controls current state, ownership, dependencies and locks.

OPEN-T-ROAD, the ash wagon, driven by hand on 7 December 2026: the ruts, Rell's count, the intercept fight, back to
Rell, dark, "I'll stand here with you" and the defence on foot. The intercept won by hand in 23 s (`wagon-02` to
`wagon-04`). Not ready:

- The ruts count as seen at 200 m, where they cannot be read (`ash-wagon.js`, `seenWithin` 240).
- After the win nothing is said but "+150 NOTORIETY", and both wrecked escorts keep "The Ash Men · HUNTING YOU" tags
  at 639 and 754 m through the answer and the defence (`combat-hud.js` near line 706; `wagon-05`, `wagon-07`).
- At Rell at dusk nothing happens at 2.7 m, F included: the answer waits for dark, and the clock jumps to dark only
  from within 2.5 m (`ash-wagon-places.js` near lines 103 and 114). Nothing tells the player to wait for dark.
- The defence: three Ash Men walk in from 55 m in near darkness without the lamps Rell and Wim speak of (`wagon-07`);
  the flamer and its flame cover the middle of the view; at arm's length the player's health fell about 25 a second
  and the drive lost (`wagon-09`, `wagon-10`). Two flame bursts did not fire because the drive tool cannot hold the
  mouse, so the loss does not measure the difficulty: drive the defence again with a real mouse before changing it.
- After the knockout the player holds the rocket launcher but the screen reads "HAND FLAMER / HOLD FIRE TO BURN"
  (`wagon-11`; the crew is restored near `world-job.js` line 2505 without refreshing the gear line).

The escort legs do not feel alike: the wagon's leg on the stand path is a short car fight with the wagon parked
(`ash-wagon-look.js:18`), so no leg-difference design is needed. Done when a hand drive of the stand path reads clearly
from the ruts to the defence and the defence is judged fair with a real mouse. Pictures are in Claude's scratchpad `drives-B` until the card is done.
