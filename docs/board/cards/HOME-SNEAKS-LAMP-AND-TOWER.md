# HOME-SNEAKS-LAMP-AND-TOWER

The short board entry controls current state, ownership, dependencies and locks.

HOME-SNEAKS driven by hand on 7 December 2026, three dusk raids: at the fence, guarding the greenhouse, and up the
tower. Wren's call, the climb over the tin and the 25 s latch rattle read right, and with the tower manned the sneak
waited 40 s just outside the lamp's 15 m and turned back. His arms at the latch read as reaching, more pushing at the
door than working the latch, which is acceptable (`sneaks-04`, `sneaks-05`). Fence: 2 of 3 fire peppers lost, he
escaped. Greenhouse at 6.5 m: 2 of 3 lost. Tower: all 3 kept. Not ready:

- A lit lamp turns no sneak back unless someone is in the tower (`home-sneak-rule.js` near line 386,
  `avoid = towers.length ? lamps : []`); in raids 1 and 2 he walked within 2 m of the lit lamp. Either let a lamp
  deter on its own or tell the player why it does not.
- From the tower the player cannot see the yard: sight lines from the eye to the greenhouse door, the low panel and the
  waiting sneak all hit the tower's own rail roof 1.6 to 1.8 m out (`home-tower-look.js:31`), and the player is held at
  the tower's middle (`home-raid-rule.js` near line 331). A rocket fired at the sneak burst on the tower's tin
  (`sneaks-06`, `sneaks-07`).
- No sneak could be felled, so taking back a sack is untested by hand: on foot the only weapon was three rockets, he
  runs at 5.2 m/s, and the tower crossbow shoots only riders (`home-raid-rule.js` near line 350).
- Two bikes in the same raid reported the same spot at the pen's west fence for over 100 s and never retreated (seen
  in the game state, not yet on screen).

Done when a hand drive turns a sneak back with a lamp, sees him from the tower, fells one and takes back his sack.
Pictures are in Claude's scratchpad `drives-B` until the card is done.
