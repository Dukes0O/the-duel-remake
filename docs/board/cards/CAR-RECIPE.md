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

## The cars Gratian meets first, worst first (round 1, 8 December)

Found from the menus and the first courses: the two starters, the six cars bought with credits, and the three earned
cars. They are ordered by how often a player drives each one and how far it falls short, judged from the before
pictures and the measuring check (`tools/test-car-whole.mjs`). Each car gets a round of its own.

| Order | Car | Follows | Where it stands |
| --- | --- | --- | --- |
| done, rounds 1 and 2 | McLaren F1 | McLaren F1 | 35% to 74% as seen in round 1, 79% after round 2; the five faults left are in `docs/board/looks/car-recipe/round-2-review.md` |
| 1 | Falcone F42 (the default starter) | Ferrari F40 | 11 to 27% too large in every size; boxy and toy-like. Needs photographs |
| 2 | Stuttgart 959-S (starter) | Porsche 959 | 13 to 31% too large; does not read as a 959. Needs photographs |
| 3 | Dusthawk Rally | a rally hatch | a box on wheels, toy-like at both cameras |
| 4 | Viper Prototype | a circuit prototype | toy-like, a bubble canopy and a tall wing |
| 5 | Banshee Muscle | a muscle coupe | closest of the bought cars to its type; boxy panels |
| 6 | Ferrari Enzo (earned) | Ferrari Enzo | tracks 4% wide, front wheels 7% large; photographs in the art library |
| 7 | Bugatti Bolide (earned) | Bugatti Bolide | 19% too tall, 3% too wide; photographs in the art library |
| 8 | Falcone Heritage and Aurora GTR | the earlier F42 body, a carbon GT | the best drawn of the list; one shared lofted body |
| 9 | Titan Monster | a stadium monster truck | judged last: its course is its own |

Photographs needed before the starters' rounds (none is in the art library): the Ferrari F40 and the Porsche 959, each
in the views the F1's folder has: square side, front, front three-quarter, rear three-quarter and straight behind. The fictional cars are judged against photographs of their type of car, also not yet in
the library. Until those arrive, the next round is the F1's third or the Enzo, whose photographs are there.
