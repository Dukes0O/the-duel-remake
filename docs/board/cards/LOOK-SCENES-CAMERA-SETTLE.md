# LOOK-SCENES-CAMERA-SETTLE

The short board entry controls current state, ownership, dependencies and locks.

Clear-out found the cause of LOOK-GIRDER-MEN-SACK's unsteady counts (lane/LOOK-GIRDER-MEN-SACK 15b625873, 11 December
2026): the chase camera in `src/render3d.js` eases toward its place by `1 - exp(-14 dt)` a render, with dt the real time
between renders, so after a pose it stays a few centimetres off for a hundred renders or more. A scene that compares two
renders straight after a pose therefore throws away pixels as "moving", and how many depends on the laptop's speed. The
mend for look-girder-men renders until the camera has been still for five renders (a cap of 600) before it measures.

Find every other look scene that measures straight after a pose, and give them the same settling step, shared from one
place in the scene kit rather than copied. Change no count a scene needs and no game code. List the scenes changed in the
change note.

Checks: each changed scene three times, test-browser-scenarios, hygiene.
