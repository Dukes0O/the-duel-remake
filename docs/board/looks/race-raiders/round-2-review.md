# Raider fireworks, round 2: builder review, 30 November 2026

Sheet: [round-2.jpg](round-2.jpg), 497,302 bytes. Claude's art and sound verdict is pending.
Captured at `e60364c0e`: High, private port 48626, headless Chrome, memory-only saves.
The unchanged `raider-flight` scenario passed once: 12 captures, no warnings or errors.
The first browser startup closed DevTools before any capture; the permitted retry passed outside the sandbox.

- Every round-one view sits beside its new view, at the same native age and inspection-camera recipe.
  Old panels come from the kept round-one sheet; new panels are resized native captures, without retouching.
- Shells now use three-times launch speed, with peony, gold willow and red/gold crackling ring shapes cycling
  by the existing burst ID. Night shells retain the native 0.38-second spacing and three-to-five-shell ending.
  The willow visibly trails and droops; the ring spreads wide while the older shells fade around it.
- The shared pool gives a lone shell 64 heads plus 128 trailing samples (192 points), versus 24 points before.
  At eight cars the ceiling remains 768 star points plus 32 smoke sprites; star draws fall from at most 32 to one.
  Crowded shells share that ceiling. One shadowless point light remains; its range now reaches the ground and cars.
- The launch keeps `raider.launch`, the existing short bomb-flight whistle. Taller overlapping smoke puffs trace
  the rise. `raider.fireworks` now has a stronger report, bass body and five crackles; no sound events were added.
- Builder scores (1 to 5): shape/colour 4, inspection-view readability 4, grounding 4, scene consistency 4,
  frame cost 4 by bounded counts only. No frame timing was required or run; normal-camera speed needs Claude's drive.
- Remaining limits: old expanding shells reach the edge of the matched close camera; the HUD remains in some views;
  sky transition varies slightly; smoke is still a soft sprite approximation; a still sheet cannot judge sound timing.
- Independent code review approved `e60364c0e` after fixing history-dependent shapes and a per-frame allocation.
  The drawing uses existing IDs, ages and seeded velocities; it changes no flight, chance, score or simulation state.

Recipe: `node tools/run-browser-scenarios.mjs --scenarios raider-flight --jobs 1 --output-dir <evidence>`;
then `python tools/art/raider-flight-sheet.py <evidence>/raider-flight --round 2`.
