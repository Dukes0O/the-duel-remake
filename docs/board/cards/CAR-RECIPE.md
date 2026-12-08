# CAR-RECIPE

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: Gratian took one look at the McLaren F1 and thought it was garbage. It looked underdrawn.
The wheel arrives on 25 December, and the cars must hold up when he drives them on it.

## What the card does

1. **The recipe first.** Cars get what people got on 8 December (`docs/ART_LINE.md`, "A person, whole, before any
   detail"): a car is judged whole, at the nearest camera the player uses, against photographs of the real car, before
   any detail. Proportions, stance, ride height, the wheels' size and place in the arches, the glass, the lights and
   the shut lines come first; surfaces next; small parts last. A check measures what can be measured (wheelbase, track,
   height, wheel diameter against the photographs' scale). Someone other than the builder scores the car at 95 per cent
   as seen. Write it in `docs/ART_LINE.md` as one recipe, beside the people's.
2. **The McLaren F1** (`src/mclaren-f1-vehicle.js`) rebuilt on the recipe, from photographs, judged at the chase camera
   and the nearest camera, before and after on one sheet.
3. **The cars Gratian drives most,** found from the menus and the courses a player meets first, each judged the same
   way and rebuilt where it falls short.

## Checks

The recipe's measuring check; the car suites that name the files changed; every replay unchanged (a car's drawing
changes no race rule); `npm run build`; a before-and-after sheet for each car with its review beside it.
