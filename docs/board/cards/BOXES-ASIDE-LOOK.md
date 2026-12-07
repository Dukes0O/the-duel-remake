# BOXES-ASIDE-LOOK

The short board entry controls current state, ownership, dependencies and locks.

BOXES-ASIDE-ALL (Kyle, 7 December 2026) moved every information box off the middle of the play screens. Its pictures
show the fuel way in the car and on foot, the helicopter's notices and hook prompt, and Home Ground's hammer prompt.
Four moved boxes appear only at moments no scenario reaches, so nobody has seen them in play yet:

1. The car's reward line ("+N NOTORIETY · FINISH TO KEEP") after the player wrecks a rival in an arena, just above
   the speed readout and clear of the standings table; and in a gas, load or water job, where it stands above the
   ember bar.
2. The SEEN bar in Everburn job 1 while the furnace sees the car, at the upper left under the heading.
3. Home Ground's burst gauge (switch `home-ground`), at the lower left between the small map and the health strip.
4. A ticked goal in the Deep ("Badge found"), at the right edge above the logging ring.

**Done when** each has a picture in the running game at 1280 by 720 (memory-only saves, never port 5174), taken by
driving to the moment or by a short scenario that reaches it through the game's own rules, and each stands clear of
the boxes beside it. A box that overlaps another gets its place fixed in the same card, with `tools/test-screen-places.mjs`
and the suites that name the file passing. The pictures go under `docs/board/looks/boxes-aside-look/`.
