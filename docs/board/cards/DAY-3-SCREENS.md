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

## Settled, 9 December 2026

Taken by Claude in the cloud on `cloud/DAY-3-SCREENS`, with the director's leave for the Day 3 mends line.

1. **The forge's map sits beside the choices.** When a chapter map opens by itself at a talk's choices (Day 3's forge is
   the only one), it stands at the left of the screen and the talk's choices stay at the right, readable and pressable,
   with the number keys working as before. The map keeps its list of ways (number, name and what is known of each)
   under the land, in two columns, and the choices are unchanged. If the player asks a question, the map steps aside
   for the answer and comes back with the choices.
   CLOSE puts it away for the rest of the talk. Night 1's gate keeps its own map, as it is.
2. **The same mark in both places.** On the map each of Bess's ways is marked with the number its choice has in the talk
   (5 to 8 when every question is there, 4 to 6 when the ford is not offered), in the ring on its line and in the map's
   list. Each ring stands on its own way's stretch (the bridge, the ships, the ford, the mesa crossing), not where the
   ways leave Tin Town together. A way the talk does not offer today has no number on the map.
3. **The header names who answers.** A talk's question list is headed "Ask" and the one person who answers every
   question in it. When the questions are answered by more than one person, as at the forge, the header names no one:
   "Ask a question". This is the talk's own rule, so it holds for every talk, not only Day 3's.
4. **The cut names its keys from the player's own bindings.** "Raise the thrust lever with W to cut, lower it with S to
   clear a stall, and follow the survey with ↑ and ↓." On a pad the same sentence names the pad's controls (the left
   stick up and down for the lever, the right stick for the slope), read from the machine bindings, as the controls
   help names them.
5. **The results page has the panel.** Every dawn page that shows what people remember (Day 3, Day 4 and The Long Cold,
   as Night 1 already did) has Night 1's paper panel behind it.
6. **The ending lines say what happened.** When the bridge was fought and the car was wrecked, or Bess was towed in at
   dawn, the page says "You refused the toll and fought at the Girder Bridge." beside "Your car was wrecked and can't
   answer the night's alarm.", and the line at the top says "The Ash Men remember that you refused their toll and
   fought them at the bridge." Only a crossing made says "You fought your way across the Girder Bridge." The marks
   saved in the ledger do not change.
7. **Rell stands at the kiln when she speaks there.** In the towed ending with the Walkers, Rell stands beside Cinder
   at the kiln mouth for the count and her line, instead of at the hearth out of sight.
