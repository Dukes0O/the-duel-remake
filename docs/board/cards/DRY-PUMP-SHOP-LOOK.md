# DRY-PUMP-SHOP-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from the look judge's round 2 verdict on PEOPLE-CARRY-VALVE-LAMP.

## The fault

Beside the new brass valve, the Dead Mall shoe shop around the dry pump reads as toy blocks
(`src/world/open/looks/dry-pump-look.js`): the counter is a flat rust-coloured box, the sacks and blanket rolls are one
grey box, and the walls are bare plaster blocks.

## What to build

Draw them in code, at the valve's level of detail, using the kits ART_LINE.md names before inventing anything:

- **The counter:** a shop counter with a top that overhangs, a front of panels, worn edges and rust or paint wear.
- **Sacks and blanket rolls:** separate sacks that slump, with tied necks, and rolled blankets with visible ends, not one
  box.
- **The walls:** plaster with cracks, stains and patches where it has fallen away to show brick or lath, and a shop's
  marks (a shelf line, a faded sign) so it reads as a shoe shop.

Keep every collision and walking outline the same. If a shape's footprint changes, recut the outlines with
`node tools/world-outlines.mjs <place> --write` and run test-walk-solids.

## Done when

A sheet from the chase camera and the nearest camera at the counter, with the valve on it, scores 4/5 or better from the
look judge on the counter, the sacks and the walls. The open-dry-pump scene, test-walk-solids, the four guards and the
build pass.
