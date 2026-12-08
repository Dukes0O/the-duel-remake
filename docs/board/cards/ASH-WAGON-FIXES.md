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

## Design (Claude, 7 December 2026)

- **The ruts** are a line of grooves 150 m long, drawn from just behind the camp towards the crossing. A tracks sign may
  now name how far its line runs (`along`, metres from its spot along the spot's heading), and the ruts count as seen
  within 40 m of any point on that line, in sight for three seconds. A driver crossing them anywhere close enough to read
  them hears the thought; one 200 m off does not.
- **After the win** the player says what comes next, as a line of the intercept's won outcome: the wagon goes home
  empty, Rell said Clinker's men would come to her camp next, so the player goes back before dark. A wrecked rider car
  is no longer hunting anyone: its tag drops "HUNTING YOU" at once, and once its fight is over the wreck has no tag at
  all.
- **Waiting for dark** is offered in words. Back at the camp at dusk, within 4 m of Rell on foot, Rell says why nothing
  happens yet, and a talk offers "I'll wait here with you until dark." Choosing it moves the clock on to dark, and the
  answer scene then opens within the same 4 m. The talk is offered again each time the player comes back into reach.
  The mechanism is general (`waitTalk` on a scene, the person's line written in the beat with `moment: 'wait'`), and only
  this scene uses it now.
- **The defence**: each Ash Man walking in carries a lamp at his belt, a small lantern with a soft glow seen across the
  camp's 55 m, dropped beside him when he falls. The hand flamer is drawn as the hand flamer, not as the launcher, in any
  defence that lends it (until now only Night 2 drew it). The difficulty is not changed: it is judged with a real mouse
  on the OPEN-T-ROAD second drive (CLAUDE-HAND-DRIVES).
- **The gear line** is refreshed whenever a defence lends or returns the crew's gear, so it names what is in the
  player's hands.
