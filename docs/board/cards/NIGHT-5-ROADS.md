# NIGHT-5-ROADS

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drive of Night 5 on 9 December 2026 (`story-night-5` on, Easy, sound on, memory-only
saves). The pictures are on `docs/board/looks/first-cut-play/round-3.jpg`.

## What a player meets

1. **The road to Clinker is about 170 s of empty driving.** After the player carries the ember, the bridge road runs 2,730 m
   (`bridge-road` in `src/world/jobs/night-5.js`). At 90 km/h that took 167 s with nothing on the road, no rider and no
   line, and the ember stayed at 100 the whole way. The scenes before and after it (Clinker's boy at the gate, Clinker
   beside the pot on the bridge) are among the best in the game, so the road reads as dead time between them. Decide: shorten
   the road, or give it one thing to meet, as Day 3's two empty roads were treated (`docs/story/day-3-pace.md`).
2. **A driver who goes ahead of Big Bess leaves the fight behind and is told nothing.** On the East Road Big Bess drives at
   about 10 m/s (36 km/h) for 2,770 m. A car at 70 km/h was 950 m ahead of her within 80 s. The furnace, which comes out at
   620 m, and the ambush riders (placed at 33, 66 and 85 per cent of the road and sent from Bess's progress) never reached
   the car. Bess meanwhile burned down to 8.9 of 100, rested and restarted 270 m along with 100 again. The top card said
   "Follow Big Bess. Break the furnace doors while they glow." the whole time, the rest and give-up lines are switched off in
   `night5RoadBattle` (`restLineId`, `giveUpLineId` and `startLineId` are null), and the mini-map showed Bess and the furnace
   behind the car. Nothing said to go back. Add a line, and point the marker back at her, when the car is more than about
   150 m ahead; or hold the lead the way the haul's cart does.
3. **The caption does not say how to break a door.** One ram at the glowing left door ended the furnace on Easy (one door
   is enough there). Holding the mouse down from 18 to 44 m straight behind it during a 6 s glow scored no hit. The aim in
   that drive was a fixed point on the screen, so it proves nothing about the guns; but the card names neither a weapon nor
   the ram. Say it ("Ram the glowing side"), and check with a real mouse that the guns reach a side door.
4. **Riders on Bess are not called.** After the furnace died, Bess went on losing health to the first two ambush groups
   (35 down to 16 in 25 s, then 5.9) while the car followed 100 m behind, and the third group took 48 of the car's 121
   armor in about 10 s. No line or marker named them.

## Done when

Items 1 and 2 are decided and mended, items 3 and 4 are mended or answered on this card, and a hand drive of the East Road on
Easy and on Medium, once driving 300 m ahead of Bess and once keeping behind her, shows the player told and able to recover.
`tools/test-night-5.mjs`, `tools/test-night-5-last.mjs`, the suites naming the files changed, the `story-night-5` scenario,
the four guards and the build pass.
