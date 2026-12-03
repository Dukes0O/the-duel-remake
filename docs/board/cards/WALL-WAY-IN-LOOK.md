# WALL-WAY-IN-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: graphics). From Claude's hand play of Under the Wall slices 1 and 2 on 3 December 2026. Behind
`under-the-wall` (`dev`). The rules half of the gate (the chain's day gap as a solid) is WALL-FIRST-VISIT; this card
draws it and the way through the Gate Yard, and touches no rule.

## What the play showed

- **The back door could not be found from the Gate Yard.** It is a narrow gap in a rock spur at `guard-back-door`.
  Walking from the gate toward the Market the player met bare rock twice, stood within 10 m of the gap without seeing
  it, and found it only from the Market side, where it reads clearly as a door with a guard.
- **The street from the back door to the bell post is bare.** About 70 m of open dirt with a barrel or two; the
  stalls and people sit at the edges and the middle reads as empty ground, not a market.
- What reads well and stays: the view down the cutting into the quarry, the Flat Tyre's room (benches, counter,
  ladder to the loft), Sump's shack (the bonnet desk and the map with rings), the pen.

## What to build

1. **The chain's day gap:** a post at each side of a 1 m gap beside Chain's hut, the chain sagging from the far post
   across the cutting to the near one at waist height, and Chain's slate hung on the near post. At dusk the chain is
   whole (WALL-FIRST-VISIT moves the solid; this draws the same two states).
2. **The back door seen from the gate:** a lamp on a bracket over the gap and a painted board, "MARKET", fixed to the
   rock beside it, both visible from the gate at eye height; a trodden track in the dirt from the gate to the gap.
3. **The street's middle:** two or three traders' blankets with goods, a handcart, crates stacked by the stalls, so
   that the line from the back door to the bell post passes things and people, not bare ground. Nothing new is solid
   unless it stands where people already walk round it.

## Checks

The `look-wall-town` and `look-wall-town-people` browser scenarios with a sheet of before and after from the gate,
from the back door and down the street by day and at dusk; `test-wall-room-camera`; the four guards once (the town is
in no world signature with the switch off: prove it); `npm run build`.
