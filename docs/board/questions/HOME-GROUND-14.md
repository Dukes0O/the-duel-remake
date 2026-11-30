# HOME-GROUND-14 implementation picks for Claude

- The named `docs/story/under-the-wall.md` is absent. Options: block recovery, or provide a physical depot recovery now. Pick: mark a depot beside the Dry Dam rail gate, with F at the seized load returning it without a fee. A later scout card can reuse this point.
- Home Ground has no water-cannon or pumpkin-thrower rule or model yet. Options: omit those endings, or add small physical defence stations using the existing tank, stored eggs, water-stream rule and view. Pick: F at the tank-side cannon or garden-side thrower during collection; water knocks clerks down and eggs blind the truck. Reuse the existing raid solver for the escort and the existing flatbed model for the truck.
- Auntie must read the order before noon, but the truck arrives at noon. Pick: Mr Crisp waits at the collection point from dawn on the appointment sitting; F takes the order, while a separate payment tray accepts 60 scrap. Noon is 540 play seconds, midway through daylight. No dialogue menu chooses an ending.
- Three forms stop collection. A clerk drops one per distinct knock or blocked approach, then gets up and tries again. Collection takes 90 seconds to hook and 45 seconds to tow away. A void order permits a new appointment three sittings later, with its notice one sitting before.

## Recovery route after Claude's answer

The merged railway reaches the Rail Halt, not the home fence. Pick: the wagons are hooked with the Mule engine and driven on the existing rail route from the depot to the Halt; he then drives his car home under the same two-bike pursuit. The goods return only when he reaches his ground. The settling tank travels on his flatbed all the way. Release at the depot gate costs sixty scrap. Leaving or a defeat keeps the load recoverable, never lost.

## Inherited lane failure, 30 November

`test-manifest-await` rejects the top-level `await prepareShipsSolids()` at `src/world/ships-solids.js:16`. Both that file and the test are unchanged from `origin/integration/wasteland`; the source came from `4222a968e` (SHIPS-SCENE startup loading). Options: change another lane's ships loader here, or leave that fix with its owner. Pick: leave the ships files untouched, rerun this check once as rule 3 requires, and hand HOME-GROUND-14 to Claude with the inherited gate failure named. No green lane claim is made.
