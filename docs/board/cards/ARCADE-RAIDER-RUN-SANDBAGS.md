# ARCADE-RAIDER-RUN-SANDBAGS

The short board entry controls current state, ownership, dependencies and locks.

Left by the look judge's pass of ARCADE-RAIDER-RUN round 3 (10 December 2026, `docs/board/looks/arcade-raider-run/`).

## What the player sees

The sandbag ring round the ground turret, and the ring on one of the double rig's mounts, read at full size as a smooth
pale cream disc. Everything else on the sheet scores 4/5 or better.

## What to do

Draw each ring as a ring of bags: darker, dusty khaki and brown, each bag a rounded lump with a seam, two layers, the
top layer offset, a little shadow between them, in code like the rest of Raider Run's art. Keep the ring's size and
place, and change nothing in the rules. A before-and-after pair at full size and at the play camera goes to the look
judge.

## Checks

The four arcade suites, the four guards and the build. The headed `arcade-games` scene runs on the laptop at the merge.

## The design, settled (Claude, 10 December 2026)

- One code builder for both rings, `sandbags(...)` in `arcade/games/raider-run/scene.js`, used by the ground turret
  and by the double rig's sandbag mount (and the single rig's, which is the same mount).
- Each ring is two courses of separate bags, the same radii and heights as today's two rings, so the ring keeps its
  size and place. The top course sits half a bag round from the one under it, as bags are laid.
- A bag is a low, rounded lump (a squashed sphere with few faces, flat-shaded so its facets catch the sun), a little
  shorter than its share of the circle, so a dark seam of shadow shows between neighbours; each has a dark stitched seam
  along its top. Sizes and turns vary a little from bag to bag, by a fixed hash, so the same ring is drawn every time.
- Three dusty tones, khaki, brown and a dun between them, darker than today's cream, so the ring sits below the
  bright ground in tone. A dark ring under the bags fills the seams and the line between the courses.
- The pale rim stays round the turret's foot plate only, not round each bag (round the bags it drew the pale disc).
- Melded, as the rest of Raider Run's code art, one mesh for each material, so a turret costs about what it does now.
- No rule changes. Before and after pictures, cut at full size and shown at the play camera's 0.4, go to the judge.
