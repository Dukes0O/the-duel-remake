# DAY-3-SCREENS

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drives of Day 3 on 8 December 2026 (`story-day-3` on, Easy and Medium, sound on,
memory-only saves). The pictures are on `docs/board/looks/first-cut-play/round-1.jpg`.

## What a player meets

1. **The forge's map covers the choices.** When the forge talk reaches the four ways, the map of the four ways opens by
   itself over the choices and hides them until CLOSE is pressed (sheet tile 1). On the map the ways are lettered A to
   D; in the talk the same ways are numbered 5 to 8. Show the map beside the choices, or open it from a choice, and use
   the same mark for a way in both places.
2. **"Ask Moss" over questions for everyone.** The forge's question list sits under the header "Ask Moss", but its
   questions are answered by other people too (Odessa answers the one about the mesa). Name the header for the people who answer, or for
   no one.
3. **The cut names no keys.** Mabel's caption says "Raise the thrust lever to cut, lower it to clear a stall, and use
   the slope controls to follow the survey" (tile 8). The lever is W and S, the slope the Up and Down arrows
   (`src/input-contexts.js`), and a pad has its own. Name the keys from the player's own bindings, as the other machine
   captions do.
4. **The results page has no backing.** "What people remember" is pale text straight over the sky and the town; a line
   can sit over a building and become hard to read (tile 15). Give it the panel the other result pages use.
5. **A wreck claims a crossing.** After a wreck at the first ash bank, the results say "You fought your way across the
   Girder Bridge", though the car never crossed. Say what happened: the fight was chosen, the car was wrecked.
6. **Rell speaks at the kiln without being there.** In the towed ending, Rell's line "What I can give you is my people on
   your fence tonight" plays at the kiln with no Rell in the yard. Stage her there when she speaks.

## Done when

Each item above is mended or answered on this card, a hand drive sees the forge, the cut and the results page, and
`tools/test-day-3.mjs`, `tools/test-day-3-mesa.mjs`, the four guards and the build pass.
