# LAMP-FIGHT-LOOK

The gate fight shows the brand arc, walking legs, a raised fist, the flying sack and its ash puff, and the fall onto a small dark red pool. The lantern sputters under both hands. Hurt briefly colours the screen edge and shows remaining health.
Cues are `world.brand.swing`, `night.lamp.strike`, `night.lamp.sack`, `night.ash-man.down` and `night.lamp.gutter`.
On `6de271548`, all 22 suites passed with four workers, including the five named checks, the four guards and older lamp, foot, road, HUD and sound suites. Production build passed.
Replays passed 306 race and 12 combat checks. World composition passed 65 checks. The lamp-only trial held 26/40 on Easy and 6/40 on Medium.
The memory-only browser scenario `look-night-1-lamp` passed with eight inspected pictures, zero warnings and zero errors. Receipts and pictures are in this lane under `.evidence/2026-12-03/LAMP-FIGHT-LOOK/`.
Changed assertions: the historical P4 sound projection excludes the three new named cues and checks each cue separately. Its pinned fingerprint is unchanged. New pose and visible-pixel checks cover the fight.
**Removed** The gate fight replaces the stationary legs, generic ash ball and old spark, bridge and ember-out sounds. Other jobs keep their drawings and cues.

## For Claude to review

Compare the two 20 m pictures and the close view of both hands over the lamp. Review the P4 cue list and the PG fall.

## For Claude to run

Play the merged fight with sound for LAMP-PLAY. Listen to the five cues at their sources. The scripted look is `node tools/browser-harness.mjs scenario look-night-1-lamp`.
