# NIGHT-5-ENDING-PAGES

The short board entry controls current state, ownership, dependencies and locks.

Asked for by the look judge when NIGHT-5-SCREENS round 1 passed (9 December 2026). The pictures that passed are on
`docs/board/looks/night-5-screens/round-1.jpg`.

## What a player meets

1. **The ending's name is a small chip, and the headline is the wrong words.** "Shared fire" and "The cold town" sit in a small chip at
   the top, while "What people remember" is the large headline of the page. The name is the news; it should be the page's title.
2. **The paper panel covers the middle of every ending picture.** On "Shared fire" no fire can be seen at all: only an empty plain and one
   figure under the panel. On "The cold town" the panel lies over the hearth.

## What to do

1. Make the ending's name the page's title, large. Keep "What people remember" as the smaller label over the count.
2. Move or shrink the paper panel (to the lower third or to one side) so each ending's picture shows whole: the shared fire with Old
   Smoke, the cold hearth with Auntie and the pot, and the two hearths that hold ("A cold night" and the other that keeps the fire).
   Check the picture's camera too: on "Shared fire" the camera may be aimed at an empty plain.

## Done when

The look sheet shows all five ending pages as the player sees them, each with its picture whole and its name as the title.
`tools/test-night-5.mjs`, `tools/test-day-3-screens.mjs`, the suites naming the files changed, the four guards and the build pass.
Night 1's dawn page and the Story Wall's journal keep their look.

## Settled design (10 December 2026, Claude, cloud line "Night 5 mends")

- *Only the Long Cold's page changes.* The dawn page's markup is shared with Night 1 and Day 3, and the judge's asks are about the Night 5 endings, so the new title and place
  apply to the `night-five-dawn` page only (set where `night2DawnMarkup` is told it is night 5). Night 1's page, Day 3's and the Story Wall's journal keep their look.
- *The title.* The ending's name (`Shared fire`, `The cold town`, `A cold night`, ...) is the panel's `h3` in the large type; "What people remember" is a small label under it,
  over the count. The name is no longer a separate chip.
- *The place.* The panel sits in the lower third (full width up to 760 px, at most 36 percent of the screen high), Continue just under it, so the picture above is clear.
- *The pictures.* Every ending's last picture is framed so its people and fire stand in the upper two thirds. "Shared fire" ended on the road the guests leave by (an empty
  plain and one figure); it now ends on a card of its own, `shared-card`: the lit hearth with Auntie Solder and Old Smoke asleep on his stool. The cold town's card is framed up
  to match.
- *Built on batch 12.* The EMBERS plate and the gate chip stay where the integrator put them (70 px); the dawn page hides the racing HUD, so they do not meet the panel.
