# CREW-BOOT-SOLES

The short board entry controls current state, ownership, dependencies and locks.

Found on PEOPLE-MOTION-CREW's sheet (8 December 2026, `docs/board/looks/people/crew-motion.sheet.jpg`, the run
rows). The run now lifts each heel behind the body as a real stride does, so the overhead walking camera sees the
underside of the boot on every step, and it is drawn black: a black disc flicks under the figure twice a stride. The
soles were never photographed, so the crew bodies' textures leave them black.

## What to build

1. Find where the crew bodies' textures leave the soles black (`tools/blender/people-crew.py` and the photo-model kit,
   `tools/blender/photo_model.py`).
2. Give every crew body's soles a worn dark rubber, darker than the boot's upper but not black, from the boot's own
   photographed colour.
3. Re-export the crew; every mesh and skin buffer stays as it was (compare them, as `docs/ART_LINE.md` says for the
   crew batch), and only the images change.
4. A sheet of the run from the overhead walking camera, before and after.

## Checks

`test-crew-fighters`, `test-crew-motion`, `test-blender-output`, `test-people-bodies`, the suites that name the files
changed and the four guards.
