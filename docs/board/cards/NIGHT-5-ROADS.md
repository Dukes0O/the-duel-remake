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

## Director's picks, 9 December 2026

1. Shorten the bridge road to about 1,400 m, following `docs/story/day-3-pace.md`, and let Clinker's pot-light show on the
   bridge from far off, so the road has a goal in sight.
2. When the car is more than 150 m ahead of Big Bess, say one line ("Bess is falling behind, so get back to her before the
   furnace finds her.") and point the marker back at her.
3. The caption names the way: "Ram the glowing door, or shoot it while it glows." Keep a test that the guns' reach covers a
   side door.
4. When riders hit Bess, say a line and mark them.

Every spoken line is a full conversational sentence with a clear job.

## Settled design (Claude, 9 December 2026, before the code)

**1. The bridge road.** Day 3's answer was to start a stretch partway along (the road home "starts 450 m from the gate"),
and this card does the same: the car's drive starts 1,400 m before the bridge, at a cut from the boy's run at the gate, so
the 2,730 m becomes 1,400 m (about 56 s at 90 km/h, about 100 s at Bess's own pace). The route marks and the small map's
way start there too. The ember stays at 100: nothing on this road changes it, and the card does not ask for that.
What the road has in sight: Clinker's pot-light. From the first metre of the road the pot stands on the bridge, Clinker
stands beside it in his sack blanket, and the pot's near light is on; beyond about 100 m the real pot is a speck, so a
warm halo is drawn over it, as big on the screen at 1,400 m as a lantern would be and shrinking to nothing as the real
pot takes over. The halo is drawn in the Scablands' Long Cold view (`createLongColdView`, which already draws the tower's
far fires the same way). It is a look only.

**2. Falling behind (the East Road, the last night).** The escort step gets an opt-in `roadWatch` that nothing else uses
(Day 3's and the Everburn's escorts do not carry it, so their runs do not change). When the car is more than 150 m ahead
of Big Bess along the road, Moss says the director's line once, and the marker the road draws moves from the road's end to
Bess. It comes back when the car is within 90 m of her again (so a car hovering at 150 does not flicker), and the line is
said again only if the car goes ahead of her a second time.

**3. The caption.** The East Road's top card reads "Follow Big Bess. Ram the glowing door, or shoot it while it glows."
The test that keeps the reach (`tools/test-night-5-roads.mjs`) reads the game's own numbers: a side door sits 2.4 m off the
furnace's centre line with a hit radius of 1.2 m (2 m on Easy), the road is wide enough to drive that line 18 to 44 m
behind, and a bolt from the car's guns flies farther than 44 m. It cannot move a mouse; the hand drive on the laptop still
owes that.

**4. Riders on Bess.** The wear the ambush raiders put on Bess (any standing raider within 30 m) is already counted every
tick. The job now also keeps who they are, and the escort step with `roadWatch` says a line when a group first reaches her
(Moss: "There are riders on Bess, so drive at them before they burn her down." for the first group, and "More riders are on
Bess, so drive at them." for each group after) and draws the marker on the riders while they are on her. The riders' mark
takes priority over the falling-behind mark, because Bess is losing health now.

**Saves.** Nothing is saved. No rule, number, pay or ledger entry changes except the road's length and these lines; the
replay of the night is the same.
