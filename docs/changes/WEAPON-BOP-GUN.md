# WEAPON-BOP-GUN
Round 2 joined Everburn at `78db06ee7`. On `ab3f3c74c`, a belt press downs the town smotherer or thrower through the shared fight rule. The town counts them down and a released sack lands once. Hostile CPU crews take their own hit, repair interruption, knockdown and recovery events.
One bop drops any standing raider regardless of health. The cost is the six-metre reach and 0.82-second reel. A Night 1 lamp man falls and leaves a pool but cannot launch because the vehicle launch paths admit the Night 2 scout and road crews. Night 1 also uses the dark ready mark.
The first-person grip uses the wrench pose. In third person the amber reel sits in the right hand, the cord starts at its mouth, and its single weight leaves the hand until it docks.
Friendly hits emit one `personInjured {personId,cause:'blow',item:'bop-gun',damage:20,position:{x,y,z},at}`, with a local flinch and tally. HARM owns the saved consequences. The three cues, `bop.shot`, `bop.hit` and `bop.reel`, use native synthesis. No suite requires entries in the recorded-audio catalog.
Round 2 passed onfoot-weapons, everburn-job2, cpu-crews, arsenal-core, arsenal-core-audio, first-person-gear, sound-bank, p4-audio and browser-scenarios (9/9), production build, and the private memory-only look with nine pictures, zero warnings and zero errors.
The 06:30 gate passed 18/18 on the same source. Core, replays, combat-replays, world-composition, walk-solids, night-1-easy, night-1, night-2, fight-hit-feel, onfoot-figures, race-raiders-down/fly, world-job-mode, first-person-presentation, fighter-presentation, scablands-drawn-feet/scene and story-people passed. Light the Town also finished 10/10 Easy seeds through real controls.
Round 1 ran 41 suites on `5d93b2850`. The two failures exposed the extra idle brand field. Both and the guards passed on `dd55461cc`. The note at `572ff2e31` lists those 41 suites. Replay and world fingerprints held.
The earlier assertion updates cover the new belt wrap and three gated sounds outside the original P4 fingerprint. Round 2 added assertions for the town count, airborne sack, crew recovery and overhead hand.
**Removed** the old town shortcut that marked an Ash Man gone and erased his sack. Hostile CPU fighters no longer have a direct-health fallback.

## For Claude to review

The original reach, sound and hand evidence is under `.evidence/2026-12-05/weapon-bop-gun/`. Round 2 records the corrected overhead cord, three opponents and Auntie Solder’s single friendly flinch under `.evidence/2026-12-05/weapon-bop-round-2/`.

## For Claude to run

After merging, run `look-bop-gun`, `look-night-1-lamp` and `look-night-2-fight`. In FIGHT-HIT-PLAY, drop three opponents and judge reach, impact volume and reel time.
