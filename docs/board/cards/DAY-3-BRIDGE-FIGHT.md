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

## Settled, 9 December 2026

The director settled item 4: the wreck stays, and it is reached by play. The rest follows from that ruling.

**Riders left alone go for Bess.** An Ash rider car that the player has not touched drives in from the side of the road,
takes its place beside Bess and opens holes in her tank, as before. Nothing about that changes.

**A rider the player hits turns on the player's car.** The first time the player's car knocks a rider, or the flame or
another weapon catches it, that rider stops going for Bess and makes no more holes. For the rest of its run it charges
the player's car instead. Each charge that meets the car costs armour by the speed of the meeting, by the rule the
bellows riders already use: nothing for a meeting under 8 km/h, then 0.3 for each km/h over, never more than 15 a
meeting, and half of that on Easy. After each charge the rider pulls back 30 m along the road for three seconds and
comes again. Moss says so the first time it happens on a road, and the road's line tells the player how to send a
rider off. Moving away from a charge makes the meeting slower and so cheaper; standing still takes the full cost.

**A rider's run is over** after it has charged the car twice on Easy, three times on Medium and four times on Hard;
when a later burst of flame catches it after it has turned; when the player's car gets 200 m away from it; or when the
player gets out of the car, since a rider never runs a player down on foot. The car's weapons do not wreck a rider: a
bolt or a burst only turns it, and a later burst sends it off. Day 3 starts every car whole (121 armour). With all
three bridge riders turned and never sent off, Medium can take 135 armour, so a wreck can happen in play; on Easy the
three take at most 45, so a car comes through unless it was knocked about earlier in the day (one hard crash in the
check drives took 42). The ships road sends up to three raids, so it can wreck a car on Easy too.

**A rider whose run is over leaves.** It drives away from the player's car along Bess's road: if it is on the Girder
Bridge's deck (from about 480 m to 670 m along her bridge road, measured with the ground's floors on 9 December 2026),
it first drives to the nearer end of the deck in that direction and 30 m past it, keeping 4 m to its own side of the
road so that it slides past Bess, or to the open side of a standing ash bank it comes to (each bank closes one half of
the deck), and trying the other side if something holds it still. Then it turns off the road to its own side and stops
70 m out, each rider of a raid 9 m farther out than the one before it so that they do not crowd one spot. It never stops
on the road or the deck. A leaving rider does not turn again, however it is hit.

**The wrecked talk.** A wreck taken through the game's own armour path keeps the car wrecked where it stopped through
Moss's line and the ride home: the talk freezes the wreck clock, and the ride and the kiln are stationary steps. The
whole car in the blue shield on sheet tile 14 came from the script setting `combatWrecking` with no wreck clock, so the
game respawned the car in the same tick. The new check reaches the wreck by play on Medium, from a car already down to
30 armour: a rider knocked by the car charges it until its armour runs out, and the car stays wrecked where it stopped
through the talk.

**The recover key.** On every Day 3 road, R (the key Night 1 uses on its bridge, or the pad button bound to it) puts the
car back on Bess's road 20 m behind her, upright and facing along the road, with its armour as it was. Moss says "Back
on the road behind Bess." The road's line offers it, "Press R to put the car back on the road behind Bess.", when the
car is down in the river channel below the deck, more than 100 m from Bess's road (a car chasing a rider is often 40 m
out), or has not moved 2 m in six seconds with the accelerator held (a car held on the brake behind Bess at an ash bank
is waiting, so the brake does not count). That also rights a car tipped onto the truss (item 3) or perched on Bess's
tail. The tipping itself is left for a later card.
