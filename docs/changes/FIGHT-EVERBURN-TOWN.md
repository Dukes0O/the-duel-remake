# FIGHT-EVERBURN-TOWN

The smotherer now walks towards the player when no lamp is alight. The town shares the fight poses, stains and flamer ash with the two nights, and each thrower keeps his own sack. Brand rewards stay at 100, 70 and 50 scrap.

## For Claude to review

- `test-everburn-job2` checks each throw’s fixed origin and target, one-second flight, damage and brand loss on a hit, and no harm on a dodge. It replaces the former two-metre impact and five-second cooldown with the shared 1.4 m and 3.2 s rules. The 8 m release boundary stays.
- Its old retreat assertions now check damage from a hot brand, one hit per cooldown, misses out of reach or facing away, and cover. A spent brand leaves health unchanged. A flamer hit drops the man and ends his smothering. The wall-removal assertion becomes a downed man staying put. With every lamp dark, the mover list includes the smotherer and both throwers.
- The alley fixtures use the arena’s grade and non-exact target options. The drawn brand sweeps in a real empty-air swing. The same aim control still fires the flamer at range. The flamer tests hit at 6 m and 1.99 m of height difference, and miss past 6 m or at 2 m of height difference.
- `test-world-job-mode` uses the shared walking pace and checks player and foe solidity. It replaces retreat at full health and wall removal with foe damage, a windup, a player hit and knockdown, and one swing per press. The throw warning moves from the target to the thrower. Flame aimed away misses. A good hit leaves shared ash and removes the collision body.
- `test-everburn-easy` exempts downed, smothering, winding-up, recovering and throwing men from the idle timer. The existing Easy threshold stays. `test-scablands-scene` looks for the sack. `test-scablands-drawn-feet` retains the exact single height query at both ends and checks throws from a moved or hidden man. `test-p4-audio` checks the two Everburn aliases and the original bank pin.
- Cinder’s full sentence explains that the flamer drops an Ash Man and keeps the close-range brand instruction. Everburn uses the shared swing and poof recipes through its own switch. Sacks warn with `world.ash.throw` from the thrower and land with `world.bridge.ash` or `night.lamp.sack`.
- **Removed** instant retreat on hit, wall removal, the town ash ball, its two radius constants and the old throw timers.

On `cd78a4111`, the named and older Node suites passed 109/110 and all three native scenarios passed. The drawn-feet fix at `5d0926bfa` passed 9/9, including all four guards, and the lamp browser recheck and production build passed. Easy, Medium and Hard each finished 10/10 with one brand per run. Evidence is in `.evidence/2026-12-05/FIGHT-EVERBURN-TOWN/round-2/`.

## For Claude to run

Play Light the Town by hand. Check the empty-air swing, flamer ash, sack dodge and recovery with sound.
