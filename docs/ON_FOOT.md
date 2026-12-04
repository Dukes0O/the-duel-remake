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

## Using a thing

Night 1 checks range and a straight line from the player to the place being used. The lamp
uses the post as its target. The hearth and oven use the working side. A wall blocks the
action even inside its marker. The existing arrival and lighting clocks still apply.

## People in the way

In Night 1, a villager on the walker's path steps to the nearest open place to either side.
The villager returns when the walker has passed and the way back is clear. Ash Men hold
their ground. Wildlife stays passable. Cars keep their original collision list.

## Hands

On foot, the click that captures the mouse does nothing else. If the browser refuses capture, the next click
can act and moving the mouse over the picture still works.

Night 1 uses the same hand choice for the picture and the action. When you carry the brand, press fire once
to swing it. The swing makes the sound `world.brand.swing` even when nobody is in reach. Only a burning
brand can drive an Ash Man back. With empty hands, the pot or the tongs, pressing fire does nothing.
With the belt enabled, ordinary exits start with empty hands. Fuel Run, Convoy Raid and Ambush Alley
ready the last weapon used in that fight. The launcher is ready if you have yet to use a weapon.
The watchtower draws the launcher and only permits that weapon. You can fire from the top.

The belt holds the launcher, wrench, your crew member's gear, the hammer and your current story tool.
Drawing again puts the item away. Story handoffs put the item directly in your hand. At Home Ground,
draw the hammer and hold fire to build. B is a shortcut for drawing the hammer. Use the wrench to repair.
Get back into your car to refill your rockets. The HUD shows your count when you hold the launcher.

The hand choice controls what fire can do. Pressing fire while empty does nothing. Drawing or changing
items with fire already held needs a fresh press. Drawing plays `repair.start`, stowing plays
`repair.interrupted`, and using an item keeps its own cue, such as `world.brand.swing` for the brand.
