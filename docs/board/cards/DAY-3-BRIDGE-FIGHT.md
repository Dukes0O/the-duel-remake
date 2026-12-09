# DAY-3-BRIDGE-FIGHT

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drives of Day 3 on 8 December 2026 (`story-day-3` on, Easy and Medium, sound on,
memory-only saves). The pictures are on `docs/board/looks/first-cut-play/round-1.jpg`.

## What a player meets

1. **Driven-off riders box the car in.** After the toll is refused, the three Ash rider cars come in, go for Bess
   and then stop where they are. On the narrow deck beside the first ash bank they parked round the player's car, which
   could not move (0 km/h for over 40 s; sheet tile 6). Bess had three holes open, and her gas fell from 92 to nothing
   in about a minute, so the day ended in the tow. A rider whose run is over should drive off the bridge or out of the
   road, never stand in it.
2. **No way back from a fall.** Day 3 has no recover key. A car that drops off the bridge's approach into the river
   channel has no way back to the road, and the day can only end dry.
3. **The narrow deck.** On Medium, reversing beside Bess tipped the car onto the truss; driving forward set it upright.
   The car can also climb onto Bess's tail. Neither ended the run, but both look broken from the seat.
4. **The wreck is almost out of reach.** The riders aim at Bess (`targetId`), so in about five minutes of fighting on
   Easy and on Medium the player's armour never fell, even at 6 of 121. Decide whether the wrecked ending should be
   reachable by play (the riders turn on a car that attacks them, for example) or removed.
5. **After a wreck the car comes back whole.** With the wreck set by script, Moss's line "Your car can't go any
   farther" played while the car stood whole inside the blue respawn shield on empty salt 2.6 km from the bridge (sheet
   tile 14). Check this with a real wreck before mending: the script set `combatWrecking` and `armor` directly. The
   wrecked talk should show the wreck where it stopped, or Bess, not a fresh car.

## Done when

- Rider cars that have finished their run leave the road and the deck; a hand drive refusing the toll on Easy reaches
  the far bank without being boxed in.
- Day 3 has a recover key, as the other road chapters do, or the bridge's approach keeps a car out of the channel.
- The wreck question in item 4 is settled in writing on this card, and the wrecked talk shows a wrecked car.
- `tools/test-day-3.mjs`, `tools/test-day-3-mesa.mjs`, the four guards and the build pass.
