# NIGHT-5-COLD-ENDING

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drive of Night 5 on 9 December 2026 (`story-night-5` on, Easy, memory-only saves, the East
Road stand with the furnace stopped and the hearth lost). The picture is on `docs/board/looks/first-cut-play/round-3.jpg`.

## What a player meets

The road fight was won, the town raid was lost (the fighter was knocked down twice and no lamp was lit), and the player
chose "Bank it into Tin Town's kiln." Four things on the screen then disagreed:

1. The top card read "EMBERS 30 / The Long Cold burns two."
2. The next step said "Take the last ember to the Scrapdome yard." (30 embers in store, and "the last ember" in the caption).
3. The ending card was titled "The cold town" and said "You have 30 embers and 0 gas in store. That is enough for 30 nights."
4. The picture showed Cinder beside a tall, bright bonfire.

The rule makes both true at once: `decideLastNight` tops the store up to 30 when the player banks the furnace's fire, and
`chooseLastNightEnding` picks "cold-town" whenever the town's hearth was smothered
(`src/world/jobs/night-5-last-rule.js`). A player cannot tell from the screen whether the town survived. If 30 nights are
in store the town is not cold; if it is cold, the count and the picture are wrong.

## What to do

Settle in writing which is true when the fire was banked and the hearth lost, then make the card, the step caption, the
ending card and the picture say the same thing. The other endings (shared fire, friends, alone) need the same check: each
must show a picture and a count that match its name. The peace ending's card ("There are no nights of fire left in store.")
matched its picture on the play.

## Done when

All four endings show a title, a count and a picture that agree, in a hand drive of the cold-town ending after banking and
in the `story-night-5` scenario. `tools/test-night-5-last.mjs`, the suites naming the files changed, the four guards and the
build pass.
