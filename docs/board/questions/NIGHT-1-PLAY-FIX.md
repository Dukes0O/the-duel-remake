# NIGHT-1-PLAY-FIX decisions for Claude

- Road recognition: switch immediately at any nearby road, or only on a clearly different road. Pick: within 18 m of another route and at least 45 m from the current one, outside the shared yard/town approaches; preserve the pot and all encounters already played. Rejoining a road resumes its next unplayed encounter.
- People: step aside or block the car. Pick: solid bodies, with no harm or knockdown. Keep the town's existing figures solid too. Drawing stays with STORY-PEOPLE-BODY-FIX.
- Gate: require a stop in the gate circle, or latch arrival while passing it. Pick: latch arrival and point at the hearth, retaining the pot until delivered on foot from any side.
- Required hooks beyond the named files: the existing mission-board part, talk CSS, HUD/CSS, town figure positions and solid grid. Pick: change those small hooks where needed; keep all new guidance words in a story file and preserve existing dialogue/note text verbatim.
- Sounds: road change uses the existing radio click (`talkRadio`); arrival uses existing `night.one.lamp`; solid contact keeps the existing vehicle contact sounds. No new audio assets.
- Older-suite finding: adding the old town crowd to the foot grid blocks Night 2's pump walk. Pick: add those bodies to car sweeps in `src/sim-scablands.js`, keeping the existing foot routes; authored story people retain their existing foot bodies too.
