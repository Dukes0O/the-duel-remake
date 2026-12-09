# NIGHT-5-SCREENS

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drive of Night 5 on 9 December 2026 (`story-night-5` on, Easy, sound on, memory-only
saves). The pictures are on `docs/board/looks/first-cut-play/round-3.jpg`.

## What a player meets

1. **The "EMBERS 2" tile sits on top of the game's logo** during the gate talk (sheet tile 3); at other steps the same tile
   sits in the top caption. Put it in one place.
2. **In the car the top caption covers the rear-view mirror's top edge.** The step line, the EMBERS tile and "The Long Cold
   burns two." take three lines and reach the mirror's frame (tiles 8 and 9). Move the mirror down or shorten the caption.
3. **"YOUR CAR 2,776 m" stays on screen** while the player walks at the hearth and the tower, 2.7 km from the car. At that
   distance it is a number nobody can act on (the same pill is on `DAY-4-SHIPS`). Show it only when the car is within about
   300 m.
4. **The ending cards put their name over the picture.** "Shared fire" (tile 7) lies across the line of people and "The cold
   town" lies across the fire. Put the name above the picture or beside it.
5. **The gate offers eight choices in one list**: four questions, then four actions. It played without trouble (the questions
   cost nothing), so this is a note, not a fault: if a tween finds it long, group the actions first.

## Done when

Items 1 to 4 are mended and a hand drive sees the gate talk, a car step and both ending cards. `tools/test-night-5.mjs`, the
suites naming the files changed, the `story-night-5` scenario, the four guards and the build pass.

## Director's picks, 9 December 2026

1. Item 1 and item 2: the EMBERS tile goes in one place on every Night 5 screen, and out of the top caption, so the caption is only the
   step's own line.
2. Item 3: the "YOUR CAR" distance pill shows only when the car is within about 300 m, in every chapter, not only Night 5.
3. Item 4: the ending cards put their name above the picture, not across it.
4. Item 5: at the gate, group the choices as Dot's are on Day 4: the actions first under "Choose what to do", then the questions
   under "Ask".
5. Every spoken line a card adds is a full conversational sentence with a clear job.

## Settled design

Written before the code, as the rules ask. The pictures and the measurements are in `docs/board/looks/night-5-screens/`.

- *The tile (items 1 and 2).* The tile is no longer a second line of the top caption. It is its own small plate, drawn in one fixed
  place in the top-left corner under the game's logo (below the QA banner when it shows, clear of the lap map), with the count in bold and
  "The Long Cold burns two." under it. The top caption goes back to the step's one line, centred, so it cannot grow into the
  rear-view mirror. In a talk the tile stays hidden, except at the hearth, where it explains the two embers the talk is about
  (as before). The gate talk no longer shows it on the logo: that was the same line, restyled by the mission-pocket rule.
- *The car pill (item 3).* A marker that names the player's own car ("Your car") is shown only while the car is within 300 m
  (`CAR_PILL_METRES`). It is one rule for every chapter, in the place that builds the pill, with a test.
- *The ending cards (item 4).* On a Night 5 dawn page the "what people remember" name (`Shared fire`, `The cold town`, and the rest) is
  pinned to the top of the screen, above the picture and the panel, instead of standing in the middle stack.
- *The gate (item 5).* A scene may say `actionsFirst`. The talk engine then lists its actions before its questions; the view's existing
  headings give "Choose what to do" and then "Ask". Only the gate says it. Number keys and the choice by position follow the new order.
