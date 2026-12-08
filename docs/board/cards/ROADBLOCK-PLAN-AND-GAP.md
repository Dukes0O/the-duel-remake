# ROADBLOCK-PLAN-AND-GAP

The short board entry controls current state, ownership, dependencies and locks.

OPEN-T-ROAD, the rolling roadblock, driven by hand on 7 December 2026. Finch's plan choices are made by driving to
places the map does not mark (`rolling-roadblock-places.js` near line 79, no `identifyDestinations`), so the talk shows
only "leave" (`roadblock-01`); with `home-ground` off, Escape and S cannot close that talk (`world-job.js` near line
2396); driving to the inside did nothing until the player had walked to Finch. At the gap at dusk no wrecks were in
sight, and four wagons boxed the car in within about 10 s with no instruction (`roadblock-02` to `roadblock-04`; the
squeeze rule near line 95). The straight line to the gap runs into the Girder Bridge pier (`roadblock-05`). When the
plan places go on the map (`identifyDestinations`), give each a `name`: since ROUTE-NAMES-NOT-NULL (fixed 7 December), a way with no
name is left off the map, and `tools/test-open-long-haul.mjs` asks for one for every way a scene marks. Done when
a hand drive reads the plan, sees the gap coming, and has a fair chance to take it. Pictures are in Claude's scratchpad `drives-B` until the card is done.

## Design (Claude, 7 December 2026)

- **The plan reads.** Finch's plan begins as soon as his four lines have been said at the ditch, from the car or on
  foot, so driving to a plan place works without walking up to him first. Each place is marked on the map by name
  while the plan is open: "The Crow's Step", "The Bus Ring" (only when Gasket offers the spikes), "The gap, past the
  Girder Bridge" and "The burn edge"; the marks go when a plan is chosen. The week's second run marks the gap the same
  way. The name of the gap tells the driver to cross by the bridge: the straight line from the ditch runs down into
  the gully under it.
- **Finch's talk holds every plan.** Walking up to Finch opens a talk that lists every plan open to the driver, not
  only "leave", under the hint that a plan can be said here or chosen by driving to its mark. Saying a driven plan to
  Finch chooses it as driving there would. This holds for every friends storyline whose talk mixes spoken and driven
  choices (the long haul's next run too), so no such talk offers only the choice that gives up.
- **The gap is drawn and fought as written.** Four wreck stacks narrow the East Road at the gap to an opening about
  6.5 m wide, one truck wide, drawn and solid from the moment the storyline starts until it ends. At dusk the gap's
  own play replaces the squeeze borrowed from the toll (which drew the gap itself as a parked truck): the trucks come
  back from their turn three abreast, 230 m beyond the gap at 10 m/s, and the driver hears "I'll stop the car
  between the wrecks before their lamps get here, and stay there until they give up." If the car is in the opening
  when the first truck reaches the wrecks, the trucks turn in together and jam against the wrecks, and the car holds
  the gap for 20 seconds (15 after a clean watch from the Crow's Step, 5 less again when Lug gives room once). Leaving
  the opening for 6 seconds (4 if the Rats saw the lookout) lets a truck through, as does being anywhere else when
  they arrive. A clean watch also starts the trucks 60 m further back; Rats who saw the lookout start 60 m nearer.
  Gasket's spikes still turn the third truck back, and firing first still loses the gap.
