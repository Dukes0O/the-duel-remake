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
The villager returns when the walker has passed and the way back is clear. Ash Men are solid
and do not step aside for the player. Wildlife stays passable. Cars keep their original collision list.

## Hands

On foot, the click that captures the mouse does nothing else. If the browser refuses capture, the next click
can act and moving the mouse over the picture still works.

Night 1 uses the same hand choice for the picture and the action. When you carry the brand, press fire once
to swing it. The swing makes the sound `world.brand.swing` even when nobody is in reach. Only a burning
brand hurts an Ash Man in Night 1. With empty hands, the pot or the tongs, pressing fire does nothing.
With the belt enabled, ordinary exits start with empty hands. Fuel Run, Convoy Raid and Ambush Alley
ready the last weapon used in that fight. The launcher is ready if you have yet to use a weapon.
Only the launcher and your crew member's gear count as a weapon used; the wrench and the hammer are tools.
The watchtower draws the launcher and only permits that weapon. You can fire from the top.

The belt holds the launcher, wrench, your crew member's gear, the hammer and your current story tool.
Drawing again puts the item away. Story handoffs put the item directly in your hand. At Home Ground,
draw the hammer and hold fire to build. B is a shortcut for drawing the hammer. Use the wrench to repair.
Get back into your car to refill your rockets. The HUD shows your count when you hold the launcher.

The hand choice controls what fire can do. Pressing fire while empty does nothing. Drawing or changing
items with fire already held needs a fresh press. Drawing plays `repair.start`, stowing plays
`repair.interrupted`, and using an item keeps its own cue, such as `world.brand.swing` for the brand.

## The fight

Kyle, 3 December 2026: “No risk, no reward...total boredom” and “you should always be able to lose health.”

Night 1 uses the shared foot fight rule for the two Ash Men. The smotherer guards the gate lamp.
The thrower stays near the gate and aims an ash sack where the player stands at the moment of the throw. Both can strike
at arm's length. A burning brand hurts the nearest opponent in front of the player when it connects.

At the hearth, a brazier or an unthreatened lit lamp, the brand relights and health comes back
within 3 m. At zero health the player goes down and wakes at the hearth with half health.
The lamp's clock and the Ash Men keep going, including when the player leaves to heal.
The fight ends when the guard smothers a lit lamp for four seconds, when the lamp is lit and both Ash Men have been
down for two seconds, or when the two-minute clock runs out.
If the lamp goes dark before the player wakes, they still return to the hearth during the closing conversation.

| Ash Man | Walk | Health | Strike | Throws |
| --- | --- | --- | --- | --- |
| Smotherer | 3.2 m/s | 60 | 25 at 1.2 m | |
| Thrower | 3.5 m/s | 40 | 20 at 1.2 m | A sack that takes 1 second to land |

Both wind up for half a second. Easy gives the player more time between strikes than Medium.
A brand swing carries the gloved hand across the view. The burning tip leaves a short amber arc and makes a swish
(`world.brand.swing`). The men's footsteps follow the distance they walk. Before a strike, the right hand draws back.
A landed blow makes a short knock (`night.lamp.strike`). The tied sack leaves the thrower's hand, then bursts into
a grey puff with a soft thud and hiss at its landing point (`night.lamp.sack`).

A fallen man hits the ground with a low thump (`night.ash-man.down`). His body stays together and a small dark red
pool settles beneath him, following Kyle's limit for blood. When the guard reaches a lit lamp, he climbs its rung
and cups his hands around the lantern. Its light sputters across the ground with a broken hiss (`night.lamp.gutter`).
A hit shades the edge of the player's view red for a moment. The health gauge stays visible until health is full.

The fight table in `src/world/jobs/foot-fight-rule.js` holds the settings.
