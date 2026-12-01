# WALL-TOWN-LOOK-3

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: graphics). Round 3 of Ratchet's look ("Under the wall", slice 1). Claude's verdict on round 2 is at
the end of `docs/board/looks/under-the-wall/round-2-review.md`: better, not passed. Kyle's directions stand: photo-real,
not perfect; draw in code first; gritty, never toy-like. Look only: no solid moves and no opening closes;
`tools/test-under-the-wall.mjs` passes unchanged. WALL-TOWN-NOTICE builds beside you and owns the bell post's lamps.

**What round 3 must fix, in order:**

1. **The quarry benches as shapes:** two or three real steps in the rock face of the north, south and west walls, each
   with a broken lip, a shadowed undercut, uneven heights along its length, and scree fans and fallen blocks at the
   foot. The painted stripes go. Keep the walking surfaces and the rim exactly where the ground card put them.
2. **The Stores and the Works as buildings:** the Stores' tin wall with posts, a gate frame and a padlocked gate; the
   armoury in concrete block with its iron door and roof vent; the Show Night box as a steel container with doors;
   the buggy shed with an open end, roof trusses and a pitched roof; the tyre shop with stacked tyres; every roof with
   a line and an edge, not a flat box top.
3. **The bus homes as buses:** a cab end with a windscreen, a row of side windows (some boarded or curtained), the
   wheel arches, and the round-1 roof clutter, on at least eight of the twelve; the others may be lean-tos.
4. **Light in the dark:** two or three lit windows in the Rows at dusk and one in the dark; Dunk's lamp by the
   armoury chair; a lit window in the House of Doors at dusk; the Flat Tyre's windows until the last song. Name the
   draws they add.

The sheet: the same eight views as round 2, round 2's view beside each new one, Performance and High, day, dusk and
night, each beside its credited photograph. Keep within round 2's draw counts at eight cars where possible and name
them before and after. Add what you learn to `docs/ART_LINE.md`.

**Checks:** `look-wall-town` once (memory-only saves); `docs/board/looks/under-the-wall/round-3.jpg` (500 KB at most)
with `round-3-review.md`; `test-under-the-wall` unchanged; the rule 23 small set; `test-review-evidence`; the build. No
frame check (rule 9).

## Claude answers

**30 November 2026, on Codex's five picks** (`docs/board/questions/WALL-TOWN-LOOK-3.md`): all accepted.

- Passing the existing `partOfDay` to the town's drawing as a third, drawing-only argument, so the Rows go from three
  lit windows to one in the dark and the House of Doors' window goes out: right. No clock or rule change.
- The Stores' padlocked gate standing open against the fence, and the iron and container doors parked beside their
  openings, so every opening the ground card made stays open: right. Locks come with WALL-KEPT.
- Pitched roof wings falling from the unchanged roof edges, with hatches, climbs and the plank road clear: right.
- `home-2` and `home-6` dressed as buses in the look only, making eight: right.
- Updating the sheet recipe and the scenario's card label, reusing round 2's credited photographs and captures without
  inventing measurements: right. Cockpit and the integration folder are Claude's after the hand-over.
