# DAY-3-LOOKS

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drives of Day 3 on 8 December 2026 (`story-day-3` on, Easy and Medium, sound on,
memory-only saves). The pictures are on `docs/board/looks/first-cut-play/round-1.jpg`.

## What a player meets

1. **The girder sack still cannot be followed** (the CLAUDE-HAND-DRIVES item NIGHTS-THINGS, after
   GIRDER-SACK-READABLE). From the car 20 m behind Bess the thrower on the top chord reads well. The soot-dark sack is
   seen at the throw, then only as a faint pale streak for a frame or two, and its puff on Bess's tank shows as a pale
   cloud in the rear-view mirror (tile 5 is enlarged four times). A player cannot watch a sack fall onto Bess. The fall
   needs to last long enough to follow, or the sack and its landing need to stand out against the bridge's own browns.
2. **The ships are not drawn on the ships way.** Day 3's long road by the ships and Captain Imre's talk run beside the
   Ships in the Sand, but the ships are drawn only when `deck-town` is on, and that switch is still for development
   (`src/feature-flags.js`; `src/arena/modes/world-job.js` and `src/world/scablands-scene.js` test it). Imre calls by
   radio over an empty plain (tile 7). Decided by Claude: the ships are drawn whenever `story-day-3` is on, whatever
   `deck-town` says; the Deck Folk's town stays behind `deck-town`.
3. **The tow at dawn.** The first frames of "Bess is towed in at dawn" keep the ford's starry night (tile 13), then the
   sky jumps to full daylight; no tow truck is seen. Dawn should look like dawn from the first frame, and the tow
   should show what tows her.
4. **Bess is not in the forge yard** for the morning talk about her run. Stand her where the talk can see her.

## Done when

Each item is mended, a hand drive sees the girder crossing from the car, the ships way and the tow, and
`tools/test-day-3.mjs`, the four guards and the build pass. A changed world signature needs a reviewed picture.
