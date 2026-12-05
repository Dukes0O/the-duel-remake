# HARM-CAR-BUMP

- With `people-harm` on, a townsperson steps clear, leans and sounds `fight.boof` once. The car keeps 94% of its speed. If both sides are blocked, the car stops. A parked cart and its passenger stay put when the carter moves.
- Only the player's car charges an injury above 8 mph of closing speed, capped at 35 health. Bumps cannot kill or raise health. Opponent flights and switch-off collisions keep their existing rules.
- The 31-suite gate started at `ad9900cb7` and passed 31/31. Core 804, race replay 306, combat replay 12 and world composition 65 passed with the existing pins. The complete suite list is in `suites.txt`.
- Final source `bb192c2a0` passed story-people, the three affected Scablands driving cases and the 1.78 s production build. All five memory-only Chrome scenarios passed with 40 pictures and zero warnings or errors. The 9/32/70 km/h Moss drives left 120/110/91 health, moved him 1.79 m aside and recorded one cue each.
- Evidence in integration `.evidence/2026-12-05/harm-car-bump/` includes the suite log, focused checks, build and native game frames in `game/harm-car-bump/`.

## For Claude to review

- Existing assertions and fingerprints stay intact. Added native speed, reverse, overflight, two-person, repeated-contact, rival, occupied-cart, wall and nonlethal low-health cases. All ten authored Tin Town roads passed. Four routes circle the solid shack block at their common map endpoint.
- **Removed** the post-like stop against a story person who has room to step aside with the switch on.

## For Claude to run

- For HARM-PLAY, drive every Tin Town road and bump one resident at three speeds. Judge the lean, clearance and cue. Review the nonlethal floor in the existing harm-record consumer.
