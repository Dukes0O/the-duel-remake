# ARCADE-RAIDER-RUN-SANDBAGS: Raider Run's sandbag rings drawn as bags

Status: ready to merge. Round 1 passed the look judge (10 December 2026: "pass, merge and close";
`docs/board/looks/arcade-raider-run-sandbags/round-1.jpg`, before and after).

Built by Claude (cloud), 10 December 2026, on `cloud/ARCADE-RAIDER-RUN-SANDBAGS`, from Raider Run's tip 9f8f1136e with
`origin/integration/wasteland` merged in. The card is the look judge's one leftover from Raider Run round 3: the
sandbag ring round the ground turret and on the rigs' sandbag mount read at full size as a smooth pale cream disc.

## What was built

`arcade/games/raider-run/scene.js` only; no rule changes. The design is settled on the card.

- `sandbags(...)` draws a ring as two courses of separate bags at the old rings' radii and heights, the top course
  laid half a bag round. Each bag is a low, flat-shaded lump in one of three dusty tones, darker than before, shorter
  than its share of the ring so a dark seam shows, with a dark stitch along its top; a dark ring inside each course
  fills the seams. Small differences between bags come from a fixed hash, so the same ring is drawn every time.
- The ground turret and the rigs' sandbag mount (the single rig's and the double rig's) both use it.
- `meld` leaves out of the pale rim any piece marked `noRim`: the rim runs round the turret's foot plate, not round
  the bags, which is what drew the disc.
- The turret's bunker is built once and shared by every turret, as the bikes are.

Draw calls, before and after, for the same moments: the Wash 70 then 73, the war rig 74 then 74, the double rig 126
then 129.

## Checks

On the branch with integration 8e45d5462 merged in: the four arcade suites (`test-arcade-raider-run` 190,
`test-arcade-cabinet` 385, `test-arcade-games` 604 for three games, `test-arcade-junk-giant` 174), the four guards
(`core` 804, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65), `test-review-evidence` 11,
`test-repo-hygiene` and `npm run build` all pass.

## What is left

- The headed `arcade-games` scene runs on the laptop at the merge.
