# On foot

## Solid unless marked otherwise

Night 1 uses the meshes drawn by `src/world/night-1-look.js`, including its fitted diner and oven models.
The outline tool cuts them into quarter-metre cells. A part that crosses the band from 0.2 m to 2 m
above the ground stops a walker. The cars keep their separate collision shapes.

Put a short reason in `mesh.userData.walkThrough` only when a person can pass through the mesh.
Examples include flame, smoke, light, cloth, grass and marks on the ground. A transparent material alone
still counts as solid. The test lists every exception. A solid prop that appears during a step uses
the same story condition for its drawing and its collision.

Run `node tools/world-outlines.mjs night-1 --write` after changing the drawing or models.
Run `node tools/test-walk-solids.mjs` to compare the committed cells with a fresh cut and walk the gaps.
The same tool accepts `ships` and `dam` to rebuild their existing model outlines.
