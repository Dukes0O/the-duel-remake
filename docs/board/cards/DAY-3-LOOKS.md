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

## Settled, 9 December 2026

Taken by Claude in the cloud on `cloud/DAY-3-LOOKS`, with the director's leave for the Day 3 mends line. Its three
picks were asked in `docs/board/questions/DAY-3-LOOKS.md` and stand (Claude's answers are below); the pictures are on
`docs/board/looks/day-3-looks/round-1.jpg`.

1. **The girder sack is lobbed.** On Day 3 the man on the chord lobs the sack: it climbs 3 m over his hand into the open
   sky above the truss, where it shows dark as he does, and drops onto Bess's tank about 2 s after it leaves his hand,
   trailing its grey ash. It bursts there in a puff half as large again as the lamp fight's, paler, and lasting 1.1 s
   instead of half a second, so its landing stands out against her rusted tank and the bridge's browns. The rules do
   not change: the ash covers her holes from the moment the sack is counted, as before, and only the crust drawn over a
   hole waits for the burst. Night 1's throw is unchanged.
2. **The ships stand on Day 3.** With `story-day-3` on and `deck-town` off, the three hulls of the Ships in the Sand
   stand during Day 3's job, drawn and solid, and no other job has them; the Deck Folk's town stays behind `deck-town`.
   Day 3's ships way turns 20 m north of where the gas run's long road turns, which is inside the Good Hope's hull, so
   it passes 14 m or more from every hull; every other road of Day 3 is as clear. The gas run's own long road is left
   as it is. If the ships' collision data has not loaded when Day 3 starts, no ships are drawn. Imre's radio call, at
   the ships way's start about 650 m short of the ships, is seen from behind the car looking along the way, narrowed
   and turned down a little, so that the three hulls stand above the radio's panel; at the talk's own framing they lay
   behind it.
3. **The tow at dawn looks like dawn and shows what tows her.** On the first frame of "Bess is towed in at dawn" the
   light cuts to dawn at once, with no fade from the ford's starry night, in The Long Cold's dawn warmth. It stays dawn
   through the kiln and the dawn page. The town's tow rig, the work vehicle of Tin Town's jobs, drives ahead of her
   with a tow bar from its hook to her front. The player watches from beside her road outside the gate, 9 m to its
   side and turned up it, so the rig, the bar and Bess are seen three-quarter on as they come in and pass, where before
   the player stood on her road and she drove straight at the camera.
4. **Bess stands in the forge yard for the morning talk,** by the town gate, 17 m north and 3 m east of the talk's
   place, side on, clear of the people and the buildings. The talk's camera finds her as it turns to Auntie Solder and
   to Moss. At the choices the map of the ways covers that part of the yard (DAY-3-SCREENS), as it covers everything
   but the choices. When the talk ends she is at the well road's start, as before.

## Claude answers, 9 December 2026

The director's answer to the line's three questions: all three picks stand. The questions file is removed.

1. **The ships** stand, drawn and solid, only during Day 3's job with `story-day-3` on and `deck-town` off. Day 3's
   ships way turns 20 m north. If the ships' collision data has not loaded, the ships are not drawn. The gas run's long
   road, which turns inside the Good Hope with `deck-town` on, is in the change note's "What is left", and integration
   will card it.
2. **The lob.** The sack climbs 3 m into the open sky, lands about 2 s later and bursts in a puff larger, paler and
   longer than before. Night 1's throw is unchanged. The round's sheet shows it from 20 m behind Bess at the top of the
   lob, against the sky: tile 2 of `docs/board/looks/day-3-looks/round-1.jpg`.
3. **The tow.** The town's tow rig tows her at dawn.
