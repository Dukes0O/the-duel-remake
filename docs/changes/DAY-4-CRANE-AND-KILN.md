# DAY-4-CRANE-AND-KILN

- The fight panel used armed mode as its cue. The game already stops movement and fighting during stationary work. The panel and rear view now follow that state at the crane, the Mesa cutter, the Day 3 rides and kiln, and Night 5’s stationary scenes.
- The crane used a 1.2-second exit timer and played its sound at the cut. It now plays `story.tower.raised` as the frame stands, keeps its camera for three seconds, and lets Cinder, Odessa and Moss wave.
- Before dialogue, the kiln drew the ordinary on-foot view and printed every count. Day 4 now opens beside Cinder at the kiln with empty hands and no combat prompts. Both days show a count only when there are embers to bake.
- Baseline `70222037b` reproduced the cold-count test failure and all four browser failures. Before and after pictures and receipts are in `.evidence/2026-12-06/DAY-4-CRANE-AND-KILN/` in integration.
- The four guards and 65 named suites passed on `12d49ec44` (306 race fingerprints, 12 combat fingerprints and 65 exact world checks). The build and six native scenarios passed on `9c9779c05`.
- With the Ash riders and Dot’s van joined, six focused suites, the production build and `story-day-4` passed on `5c6e16c5ade7c114677077dbde5726abacdeb0dc`. The last browser run captured 11 pictures with zero warnings or errors.
- The additional `test-manifest-await` check found Three.js in the headless bundle. The rules reach `watchtower-look.js` via `forge-look.js`, and the model’s import-time vectors predate this card.
- **Removed.** Driving gauges during stationary work, the early cut from the tower, weapons and the car arrow at the kiln, and the zero-of-zero counter.

## For Claude to review

The crane assertion now requires one cue at full lift, a full hold and one completion event. The added kiln case requires an empty cold display and a live count with fuel. The Director independently checked timing, cues and counts on `802e54dee`.

## For Claude to run

Play the tower outing by hand with sound. Hook, swing and lift the frame, watch the crew and listen for the pins, then check the first cold-kiln frame.
