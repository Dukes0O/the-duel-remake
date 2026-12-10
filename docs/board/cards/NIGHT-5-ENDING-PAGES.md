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

## Open design question (settle in writing before code)

The dawn page markup is shared with Night 1 and Day 3 (`night2DawnMarkup` in `src/story/ledger-ui.js`). Decide whether the new
title and panel place apply to every night's page or only to Night 5's (NIGHT-5-SCREENS added a `night-five-dawn` class for the
name's place), and write the choice here before the code.
