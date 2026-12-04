# Rook’s off-belt shock charge

May the builder fit the off-belt charge to Rook’s hand by moving its coil and light together on the existing wrench mount? The pot stays on Night 1’s approved mount.

The released off-belt charge plays `idle` while it hangs from `wrench-mount`. Its nearest coil surface is 90.2 mm from the fixed right thumb knuckle. The longest path from that knuckle through the two other joints to any fingertip vertex is 85.9 mm. Even without anatomical restrictions, at least 4.3 mm of air remains. With the round 2 anatomical limits the measured gap in the second fit is 66.7 mm. The belt version is a different model.

**Recommended.** Permit one local position and orientation for the off-belt coil and its light within `loadFootTool` in `src/first-person-gear.js`. Fit that transform against the actual thumb and fingers, show the result in the game, and retain both current mounts, the pot placement and all eight movements.

**Alternative.** Permit an item-specific hand position for this charge. This would extend the approved fingers-only presentation change to the wrist. Keeping both the existing hand and charge placement would require accepting a visible thumb gap.

The pot’s fixed index and little knuckles are 80 mm apart vertically in mount space, perpendicular to the bail at its crown. The middle, ring and thumb touch. The index’s inside middle pad needs 13.3 mm down and the little pad needs 6.2 mm up. A carry-specific wrist roll could align the row with the fixed rail. The builder is checking how much static palm shaping can improve first. The private measurement is `.evidence/2026-12-04/people-arms-r2/rook-curl-3-contact.json`. Repeat with `node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check`.

A separate ideal-ring placement study brought all five current tip points within 0.8 mm of its surface with the centre at [−48.1, 19.1, 2.5] mm in mount space, 95.5 mm from today’s centre. These are starting values for a real game fit. The study used a smooth torus and did not test full-finger penetration.
