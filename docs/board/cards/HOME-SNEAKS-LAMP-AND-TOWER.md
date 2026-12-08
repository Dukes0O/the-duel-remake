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

## Design (settled 8 December 2026)

- **A lit lamp turns a sneak back on its own.** At dusk and after dark a sneak will not cross ground that a lit lamp
  lights (15 m), whether or not anyone is in the tower: he goes round to the dark side, and a greenhouse lit on every
  side keeps him out until he gives up after 40 seconds. Section 8 says a latch, a lamp and the dog stop sneaks, and in
  the drive nothing told the player that the lamp needed a manned tower as well. The tower keeps its own jobs: it sees
  him at dusk and its lamp lets the crossbow see riders at night. `docs/HOME_GROUND.md`'s lamp bullet says so, replacing
  the old sentence.
- **From the tower the lookout sees the yard.** The tower is the old town's watchtower, stretched 1.8 times across and
  1.5 times above its deck, which put the tin apron at 1.28 m, the top rail at 1.44 m and the roof's eave at 1.69 m, all
  about the 1.62 m eye of a man held in the middle. Above the deck the model now keeps the heights of a real rail (1.15
  times the model's, so the top rail is at about 1.1 m and the apron below 1 m), and the roof rises 0.8 m on its corner
  posts, so its eave is at about 2.1 m and its ridge at about 2.6 m. The climb ends at the ladder head, 0.4 m from the
  middle on the ladder side, clear of the lookout's low stool in the deck's middle (a walker set down inside it was sent
  back to his car) and of a short board at the rail's corner on one side of the ladder, which reaches 25 cm further in
  than the rest of the rail (from 0.6 m out, that board stopped him 0.64 m from the middle). The lookout then walks the
  platform as on the ground, held within 1 m of its middle in each direction so the ladder's gap never lets him off, and
  the rail's walking outline stops him about 0.9 m out. There he sees the ground from about 7 m out from the tower's
  foot, and from the middle from about 16 m (on the back, behind the model's broad top board, about 11 m and 21 m); the
  old tower hid all ground within 40 m of the middle. A rocket fired from the rail clears the apron.
- **A running player catches a sneak.** On foot at Home Ground the player carries only the launcher (three rockets) and
  the repair wrench, and a sneak strikes back only when he is cornered, with nothing the player can strike him with; so
  nothing brought a running sneak down. Now a player who runs into a sneak (within 1 m of him while running faster than
  5 m/s; the player walks at 4.5 m/s and sprints at 7.5 m/s, a sneak runs at 5.2 m/s) brings him down, unless he is on
  the tin: he is felled as a rocket fells him, drops his sack where he falls, and lies there until the raid ends. F
  picks the sack up as before.
- **A rider held at a fence inside Home Ground turns back.** A rider blocked for the difficulty's give-up time (45, 65
  or 85 seconds) turned back only before he was inside the fence, so two bikes held at the pen's fence inside stood
  there until the raid ended. Inside or out, a rider blocked that long now turns back.

Checks. `tools/test-home-ground.mjs`: the lamp alone keeps a sneak in the dark until he leaves (the old case asserted
the opposite); a sprinting player within a metre fells a sneak and his sack drops, a walking one does not, and a sneak
on the tin is not caught; a bike held inside by a fence turns back after the give-up time. The tower: the eye at the
rail and in the middle, with the new heights, sees the greenhouse door and the ground at the stated distances with no
part of the tower in the way, measured by rays against the drawn tower; the lookout cannot walk off the platform. A look
of the tower before and after, from the ground and from the rail. `tools/test-home-sneaks-2.mjs` and the suites naming
the changed files.
