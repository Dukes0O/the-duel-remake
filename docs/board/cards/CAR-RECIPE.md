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
| done, rounds 1 to 4 | McLaren F1 | McLaren F1 | 35% to 74% as seen in round 1, 79% after round 2, 80% after round 3 (creases added to the recipe), passed by Argus; round 4 (scoop shading, shoulder line and tail, wider sunk lamps) 3 of 5 as seen in Argus's corrected verdict (d75cc35ee), merged as better than the old car; round 5 (the bubble cabin, hard creases) after the F42's round 3, `docs/board/looks/car-recipe/round-4-review.md` |
| done, rounds 1 and 2 | Falcone F42 (the default starter) | Ferrari F40 | 41% to 77% as seen in round 1, at the F40's factory sizes, passed by Argus; round 2 (the front wings' ripple, the nose, the fins, the lamp covers) 2.5 of 5 as seen in Argus's corrected verdict (d75cc35ee), merged as better than the old car; round 3 (a sculpted nose) after the Boss 429's round 3, `docs/board/looks/falcone-f42/round-2-review.md` |
| done, rounds 1 and 2 | Banshee Muscle, now the '69 Boss 429 | 1969 Ford Mustang Boss 429 | 25% to 74% as seen in round 1, at the Boss 429's factory sizes, passed by Argus at 3 of 5; round 2 (the stance, scoop, nose, side crease and roof) 2 of 5 as seen by Kyle and Argus's corrected verdict, merged as better than the old car; a real round 3 is next, `docs/board/looks/banshee-muscle/round-2-review.md` |
| 3 | Stuttgart 959-S (starter) | Porsche 959 | 13 to 31% too large; does not read as a 959. Codex's pictures in the art library |
| 4 | Dusthawk Rally | a rally hatch | a box on wheels, toy-like at both cameras |
| 5 | Viper Prototype | a circuit prototype | toy-like, a bubble canopy and a tall wing |
| 6 | Ferrari Enzo (earned) | Ferrari Enzo | tracks 4% wide, front wheels 7% large; photographs in the art library |
| 7 | Bugatti Bolide (earned) | Bugatti Bolide | 19% too tall, 3% too wide; photographs in the art library |
| 8 | Falcone Heritage and Aurora GTR | the earlier F42 body, a carbon GT | the best drawn of the list; one shared lofted body |
| 9 | Titan Monster | a stadium monster truck | judged last: its course is its own |

The F40, the 959 and the Boss 429 are judged against pictures Codex made on 8 December 2026 (Kyle: "ask codex to
generate pics"), not downloaded photographs: five views each in the art library's `ferrari-f40/generated`,
`porsche-959/generated` and `ford-mustang-boss-429-1969/generated`. Claude looked at all fifteen and passed them as
reference. Each folder's `pictures.json` lists every prompt and the faults left: every side view stands 4 to 5 per
cent too tall for its length, the F40's door intake and rear vents are not exact, and the Boss keeps small faults in
its mirrors, bonnet pins, scoop, decal and lamps. So each car's sizes come from the factory figures, the pictures
give its look, and the scorer is told the pictures are generated. The fictional cars are judged against pictures of their type of car.

## The Boss 429 (Kyle, 8 December 2026)

Kyle: "make the muscle car into a '69 BOSS 302 or 429, just an absolute beast." Claude chose the Boss 429: the bigger
engine and the car people mean when they call a Mustang a beast, with the huge black scoop on its bonnet, the wide
tyres and the heavy, low stance. The Banshee Muscle becomes the 1969 Mustang Boss 429, judged whole against its
pictures like every car here.

- The menu calls it "'69 Boss 429". Its id stays `banshee_muscle`, so a player who bought it still owns it, and Jules
  Reyes's bonus still applies to it.
- This card changes how it looks. How it drives (power, weight, grip) stays as it is, because those numbers set races,
  replays and its price; making it drive like a beast too would be a card of its own with a balance check.

## Where it stands (the Director, 12 December 2026)

Published in batches to f96ca03ca: the recipe itself, the McLaren F1, the Falcone F42 rebuilt as the F40, and the
Banshee Muscle rebuilt as the 1969 Mustang Boss 429 (Kyle's rename of 8 December 2026). The F42 has come off the
excused list in `test-car-whole`, so it now has to meet the real car's length, width, wheelbase, tracks and tyre
sizes within tolerance.

Still drawn to an earlier model's sizes, worst first: `stuttgart_959s`, `ferrari_enzo`, `bugatti_bolide`. Each is one
round of the recipe, and the line that built the first four has closed, so the card is unclaimed and the next builder
starts from the recipe and the photographs, not from a method of its own.
