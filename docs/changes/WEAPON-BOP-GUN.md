# WEAPON-BOP-GUN
Behind `belt`, one weight flies six game metres, drops the first opponent and reels to the moving hand in 0.82 seconds. Cover stops it. The belt shows READY, CORD OUT or REELING IN. Cues are `bop.shot`, `bop.hit` and `bop.reel`.
For HARM-PEOPLE-RULE, an ordinary friendly hit emits `personInjured {personId, cause:'blow', item:'bop-gun', damage:20, position:{x,y,z}, at}`. The current world records blow count and total damage, and the person flinches. HARM owns saved injuries and treatment.
Checks on `5d93b2850` ran 41 suites. Two caught an extra field in the idle brand view. Its old shape was restored. On `dd55461cc`, the two regressions, onfoot-weapons, night-2, fight-hit-feel, core and the three replay/world guards passed (9/9). Browser recipe checks (22/22) and the production build passed. Replay and world signatures held.
The four card suites were onfoot-weapons, arsenal-core, night-1-easy and browser-scenarios. The guards were core, replays, combat-replays and world-composition.
Older suites covered arsenal-core-audio, arsenal-runtime, p4-audio, fight-hit-feel, first-person-{gear,presentation,contact,cloth,polish}, combat-hud, crew-gear{,-modules}, cpu-crews, raiders, race-raiders-{down,fly}, onfoot-{race,car-contacts,figures} and fighter-presentation.
Also checked night-1, night-2{,-polish,-rest}, story-people, home-ground, scablands-{drawn-feet,scene}, town-view-art, everburn-job2, world-job-mode, board and repo-hygiene. Candidate search covered belt cycling, the fall, scout endings, hand tools, people, cues and fingerprints.
The changed assertions cover two facts. The belt wraps through the bop after the hammer. P4 checks the three gated cues separately from its original bank hash. The lamp and Night 2 look now share the same scenario paths.
**Removed** the old wrap from hammer directly to RPG. A fallen Night 1 lamp man has no launch, even under a later car, and his pool stays. The dark ready mark also applies on Night 1.

## For Claude to review

Private game port 60755 passed with memory-only saves, eight frames and zero warnings or errors. Both lamp men and the scout went down. Auntie Solder flinched after one 20-point blow. The final mix peaks at −2.8 dB. See `.evidence/2026-12-05/weapon-bop-gun/` for `bop-strip.jpg`, original PNGs, `shot-hit-reel.webm`, interaction data and logs.

## For Claude to run

Knock down three opponents from the belt and judge the reach, impact volume and wait for the weight to dock.
