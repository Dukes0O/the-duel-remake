# LOOK-IRON-LINE-DUSK

The short board entry controls current state, ownership, dependencies and locks.

Found by the Integrator on 10 December 2026. The scene `look-iron-line` fails on published integration (2f6a711ca and
59cf6d628): "Timed out waiting for dusk dam-lake-bed", with a TypeError reading `count` of null. It was already red
before batch 49. Find the commit that broke it and whether a player can meet the same null (a game fault) or only the
scene's set-up (a check fault). Mend the cause; do not lengthen the scene's wait to hide it.

Checks: `look-iron-line` passing twice, the Iron Mule suites, the four guards and the build.
