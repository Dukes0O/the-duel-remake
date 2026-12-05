# WEAPON-TASER round 2

At arm’s length the belt taser cancels an attack for three game seconds, costs no health and refills in eight. A sack already airborne when its thrower is stunned still lands. The cue is `taser.spark`.
The target tests cover the Night 2 scout, chase pursuer and bailed Wash crew, open searcher, Tin Town’s standing enemy, roadside and advancing raiders, rival crew fighter, Boneyard guard and escort raider. The town enemy has no strike or throw. Movement, shots, grabs and truck wear resume for the actors that use them.
One Bop hit costs 14 once. The open stand’s hot brand registers one enemy hit or one bystander injury in the outing record. Changed assertions add these outcomes and compare fight and actor health on every Bop. Existing thresholds and fingerprints are intact.
**Removed** The Bop fallback could damage an actor after departure. It now checks that the contacted object still belongs to the world. A replacement reusing its ID keeps its health.
`1f4d8a66a` passed core, replays (306), combat-replays (12), world-composition (65), arsenal-core, board, browser-scenarios, cpu-crews, enemy-aim, everburn-job2/3, fight-hit-feel, fight-wall, night-1, night-1-easy, night-2, night-2-rest, onfoot-weapons, open-runaway/state, p4-audio, raiders, repo-hygiene, run-gas, story-people, under-the-wall and world-job-mode (27 suites). Boneyard finished 10/10 with each driver. Lamp held 64/100 Easy and 49/100 Medium.
`b4564f950` adds the chase-pursuer check. The full Night 2 rest suite passed 15/15 and `npm run build` passed in 1.71 s.

## For Claude to review

All six memory-only scenarios passed on `b4564f950` with 60 pictures and zero warnings or errors (look-taser, look-bop-gun, look-night-1-lamp, look-night-2-fight, open-runaway, story-night-2). `.evidence/2026-12-05/weapon-taser-r2/` holds the game reports, pictures, taser recording and gate logs. The charge reads 0, 2, 4 and 0 cells across two shots. Both targets keep their full 80 and 40 health.

## For Claude to run

During FIGHT-HIT-PLAY, stun one man by hand, wait for four lit cells and stun a second. Judge the reach and cue level.
