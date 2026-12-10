# ARMOR-KIT-COUNTDOWN-LOAD

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from the look judge's round 2 verdict on ARMOR-KIT-NO-BOXES (kit arrival
3/5; `docs/board/looks/armor-kit-no-boxes/round-2-review.md`).

## The fault

Since ARMOR-KIT-NO-BOXES, a kit that is still loading draws nothing. In a fight, all four cars run bare for 0.5 to 0.7
seconds after "go", and then every kit appears at once.

## What to build

Start loading each car's kit file when the fight is set up, so the loads finish during the 3 s countdown. If a kit
still is not ready when the countdown ends, the car keeps running bare until it arrives, as now. Do not hold the start
for it, and do not bring back any stand-in shape.

## Done when

- A look sheet shows the player and three opponents at the last second of the countdown and at 00:00.20, each already
  wearing its fitted kit, and the look judge scores kit arrival 4/5 or better.
- `test-armor-kit-visuals` gains a check that the kit loads are started before the countdown ends.
- `test-armor-kit-visuals`, `test-armor-kit-authored`, the scene `armor-kit-visuals`, the four guards and the build pass.
