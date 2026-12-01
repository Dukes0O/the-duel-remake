# WALL-ROOM-CUTAWAY

Decision: retain material batches or split every room into separate meshes?
Options: separate meshes simplify visibility but add many draws; tagged triangle ranges keep the existing draws.
Pick: tag roofs, walls and their dress, then update each material batch's index only when the active room changes.
Use the ordinary room camera's south cutaway. Hide overhead loft decking only below it; retain floors and far walls.
The site view reads the existing inside-room projection. No rules, people, saves, collision or signatures change.
Checks: tools/test-wall-room-cutaway.mjs, the requested rule 23 set, build, and three memory-only room shots.

Height hook needed: `scablands-scene.js` currently sends only x/z to the open views.
Options: always hide the loft floor, infer height from the camera, or pass the existing fighter height through that view hook.
Pick: pass a local drawing-only x/y/z point at the existing `openLand.update` call, only while wallTown is installed and on foot.
This one-line hook extension is outside the listed look files; Claude should review it with this card. It avoids hiding the floor upstairs and changes no rules or switch-off behaviour.
