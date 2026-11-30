# Raider flight, round 1: builder review, 30 November 2026

Sheet: [round-1.jpg](round-1.jpg), 236,031 bytes. Claude's art verdict and hand drive are pending.
Captured at `a44d4b701`: High, headless browser, memory-only saves, private port 7356.
The `raider-flight` scenario passed: 12 pictures, no warnings or errors. No frame check.

- **Day and dusk:** three native run-over frames at 0.22, 1.30 and 2.35 seconds, then a separate seeded fireworks ending.
  The flying figure travels 48.2 m by the third frame; its limbs flail and its body spins. The shell leaves no figure.
- **Night 2:** a wreck releases its fleeing crew through the real story path. Running over a rocket carrier launches
  it into the native Scablands night lighting. The last three pictures show successive shells at 2.08, 2.46 and 2.84 seconds.
- **Drawing fixes:** softened the smoke and gave sparks radial alpha masks after the first captures showed square
  sprites and hard smoke spheres. Drawing repeated frames leaves flight and scoring state unchanged.
- **Limits:** these are inspection-camera views, with some HUD still visible. They prove the pose and burst sequence;
  Claude's normal-camera drive must judge readability at speed and the comic timing. Daylight makes the coloured stars faint.
- **Independent code review:** approved through `a44d4b701`. Fixed crowded live-figure slots, inherited reinforcement
  flights, lost limb poses on repeated frames, and callers without a particle pool. No remaining code blocker.

Recipe: `node tools/run-browser-scenarios.mjs --scenarios raider-flight --jobs 1 --output-dir <evidence>`;
then `python tools/art/raider-flight-sheet.py <evidence>/raider-flight`. The sheet only resizes and labels native captures.
