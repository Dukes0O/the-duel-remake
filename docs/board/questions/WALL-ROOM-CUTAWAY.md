# WALL-ROOM-CUTAWAY

Decision: retain material batches or split every room into separate meshes?
Options: separate meshes simplify visibility but add many draws; tagged triangle ranges keep the existing draws.
Pick: tag roofs, walls and their dress, then update each material batch's index only when the active room changes.
Use the ordinary room camera's south cutaway. Hide overhead loft decking only below it; retain floors and far walls.
The site view reads the existing inside-room projection. No rules, people, saves, collision or signatures change.
Checks: tools/test-wall-room-cutaway.mjs, the requested rule 23 set, build, and three memory-only room shots.
