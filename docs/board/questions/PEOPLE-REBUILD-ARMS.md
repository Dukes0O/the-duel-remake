# Rook’s off-belt shock charge and ember pot

May the builder fit the off-belt charge to Rook’s hand by moving its coil and light together on the existing wrench mount? The pot stays on Night 1’s approved mount.

The released off-belt charge plays `idle` while it hangs from `wrench-mount`. Its nearest coil surface is 90.2 mm from the fixed right thumb knuckle. The third fit had 85.9 mm of thumb reach and a 66.7 mm posed gap. The sixth fit restores the terminal thumb segment to the base hand’s proportions. Its maximum reach is 88.9 mm even with unrestricted joint turns, leaving at least 1.3 mm of air. The actual anatomically posed gap is 71.0 mm. The belt version is a different model.

**Recommended.** Permit one local position and orientation for the off-belt coil and its light within `loadFootTool` in `src/first-person-gear.js`. Fit that transform against the actual thumb and fingers, show the result in the game, and retain both current mounts, the pot placement and all eight movements.

**Alternative.** Permit an item-specific hand position for this charge. This would extend the approved fingers-only presentation change to the wrist. Keeping both the existing hand and charge placement would require accepting a visible thumb gap.

**Ember pot decision.** May the pose include a carry-specific wrist roll, leaving the pot on the approved Night 1 mount? The alternative is to keep the current wrist and accept the measured pad gaps or assign a separate hand-and-carry redesign. I recommend the wrist roll if it can keep the forearm angle within 10° on the sheet.

The pot’s fixed index and little knuckles are 80 mm apart vertically in mount space, perpendicular to the bail at its crown. The middle, ring and thumb touch. The index’s inside middle pad needs 11.4 mm down and the little pad needs 7.2 mm up. A carry-specific wrist roll could align the row with the fixed rail. Static palm shaping cleared most shaft penetration but still leaves an 11.8 mm index gap at the bail. The private measurement is `.evidence/2026-12-04/people-arms-r2/rook-curl-6-contact.json`. Repeat with `node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check`.

A separate ideal-ring placement study brought all five current tip points within 0.8 mm of its surface with the centre at [−48.1, 19.1, 2.5] mm in mount space, 95.5 mm from today’s centre. These are starting values for a real game fit. The study used a smooth torus and did not test full-finger penetration.
