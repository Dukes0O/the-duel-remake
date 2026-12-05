# WEAPON-TASER

One belt slot stuns at 1.35 m from the hand for 3 seconds, does no damage and refills in 8 seconds. A four-cell gauge and local spark use the game clock. `taser.spark` uses the weapons bus. Ratchet hears the discharge within crate range. Rockets ring the bell.
Bop takes 14 once when a fight does not claim the hit. Clinker and Tin Town folk 5/6 never strike or throw. The untyped Wash scout only spots cars, ordinary bailed crews walk or stand, and active ambushers suspend movement, aim, truck wear and grabs when staggered.
Surviving typed men can remain in open `roam` after a stand, Night 1 `carried-in`, Light the Town’s ending, and Night 2 `wash-fight` at goal, `wash-fight-won`, `wash-drive-home`, `wash-walk-to-cut`, `wash-walk-to-gap`, `wash-walk-home`, `close`, `carried-in` and `carried-dawn`. The chase pursuer leaves with his step. The lingering scout is already down.
The gate started at `290a106c8` and passed core and 42 suites in 1,192 s. Card checks were onfoot-weapons, arsenal-core, night-1-easy (all routes, ten seeds; lamp 64/100 Easy and 49/100 Medium), browser-scenarios. 
Baseline guards passed 306 race replay, 12 combat replay and 65 world composition checks. Pre-P4 audio fingerprint `b09a955954e4d66a4d4c3cfe121f4b5160bab663c4971ad2d1a77ed592f3628a` held.
Older checks passed for arena-ambush-alley, arsenal-core-audio, cpu-crews, crew-gear, crew-gear-modules, enemy-aim, everburn-job2, fight-hit-feel, fight-wall, fighter-presentation, first-person-contact/gear/polish/presentation, night-1/2/2-rest, onfoot/figures, open-roam/routines/runaway/state, p4-audio, race-raiders-down/fly, raiders, run-gas, sound-bank, story-people, under-the-wall, walk-solids, world-job-mode, board and repo-hygiene.
On `12bc96e39` five checks passed for onfoot-weapons, story-people, under-the-wall, crew and control-courses. After joining HARM, `15a9c1258` passed the six shared checks (onfoot-weapons, story-people, p4-audio, sound-bank, browser-scenarios, open-state) and `npm run build` (2.21 s).
Changed assertions add the belt slot and its cue outside the unchanged pre-P4 pin, retain both original Ratchet draw timings and add the taser, and cover a brand hitting a friend while another man burns.
**Removed** Lost Bop damage outside fights, duplicate Bop raider-down notices and flame frames consuming a bystander’s brand hit.
## For Claude to review

Memory-only `look-taser` and `look-bop-gun` passed 2/2 on `12bc96e39` and the joined `15a9c1258` (6 and 9 pictures, no warnings or errors). The two targets kept their full 80 and 40 health. The lower second hand keeps all four cells below the HUD and the cyan arc visible. `.evidence/2026-12-05/weapon-taser/game/look-taser/` holds the pictures, readings and 4.38 s stereo game recording (peak −9.6 dBFS).
## For Claude to run

Stun one man, wait for four lit cells and stun another. Judge reach, charge time, spark and cue level through the normal hand controls.
