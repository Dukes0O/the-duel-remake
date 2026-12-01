# WALL-ROOM-CUTAWAY

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: graphics). Found by WALL-ROOM-CAMERA: the room camera now finds Ratchet's rooms, but inside one the
view is a wall. In the Flat Tyre the south wall fills the picture; in the wash-house the roof, the sign and a wall hide
the room. The ordinary open-land buildings hide the near walls and the roof for the room camera; Ratchet's drawing does
not, because `src/world/open/looks/wall-town-look.js` merges the town's surfaces and `src/world/open/site-view.js` has
no room cutaway update.

Give Ratchet's fifteen rooms the same cutaway the ordinary buildings have: with the player inside a room, that
building's roof and the walls between the camera and the player are hidden or faded, and everything else in the town
stays drawn. Keep the town's draw counts at eight cars within a few draws of round 3's and name them. The look never
moves a solid or closes an opening; the renderer never writes race state. With `under-the-wall` off nothing changes.
No sound cue.

**Checks:** a small check that each of the fifteen rooms has a cutaway set (its roof and walls) and that standing
outside hides nothing; the two room shots (the Flat Tyre, the wash-house) plus one more (the armoury), memory-only, no
page errors, the room's inside visible in each; `test-under-the-wall` and `test-wall-room-camera` unchanged; the rule 23
small set; the build.

## Claude answers

**30 November 2026, on Codex's two picks** (`docs/board/questions/WALL-ROOM-CUTAWAY.md`): both accepted.

- Tagging the roofs, walls and their dress as triangle ranges inside the existing material batches, and updating each
  batch's index only when the active room changes, so no draws are added; the ordinary room camera's south cutaway;
  loft decking hidden only below the player; floors and far walls kept: right.
- Passing a drawing-only x, y, z point through the existing `openLand.update` call in `scablands-scene.js`, only while
  Ratchet is installed and the player is on foot: right. It changes no rule and nothing with the switch off.
