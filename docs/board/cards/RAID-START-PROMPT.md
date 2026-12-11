# RAID-START-PROMPT

The short board entry controls current state, ownership, dependencies and locks.

From the look judge's verdict on RAID-AND-RACE-SIGNALS (11 December 2026, `c/look-verdicts` 2b025077b): when a Home
Ground raid begins, a leftover teaching prompt ("Walk inside to plant your power food seeds in the pots.") stays on
screen beside the raid's call. When a raid begins, the raid's call wins: earlier teaching prompts step aside for the
raid and come back after it if they still apply. Say in the change note the order prompts take when a raid starts.

Checks: `test-home-ground`, `test-home-sneaks-2`, the raid scene `open-home-sneaks-start`, the four guards and the build.

## Design (Claude, 11 December 2026, before the code)

Where the prompt comes from: Home Ground works out its one prompt line again on every step (`src/world/open/parts/home.js`,
`next.prompt`), from whatever the fighter stands beside or faces: a finished greenhouse gives "Walk inside to plant
your power food seeds in the pots.", a crop or pot its planting words, the news board its reading words, a hen her name.
Nothing in that line knows a raid has begun, so the raid's call (a caption) and a teaching prompt share the screen.

The order prompts take while a raid is live (it has begun and has no outcome yet; the radio's holdout is a raid too):

1. The raid's call, the caption naming the side, as RAID-AND-RACE-SIGNALS made it.
2. The prompts that serve the raid and nothing else: the tower ("Press ... to climb", climbing, coming down), the sack
   of food to carry back to the store, and the power that throws bikes and buggies (with the fence bundle he carries).
3. The prompts for what the player has chosen to do himself in that moment: the view from above, naming, and building
   while he hammers, holds the belt, or has touched a build key in the last 2 seconds. He asked for these, so they are
   answers, not leftover teaching. Build mode stays on for 10 seconds after the last build key, so a build-mode line
   left over from before the raid steps aside once those 2 seconds have passed.
4. Every other prompt steps aside: the line is empty while the raid is live.

After the raid has its outcome the line is worked out as before on the next step, so a teaching prompt that still
applies (he still faces the greenhouse with seeds to plant) comes back, and one that no longer applies does not. No
prompt is stored or replayed; the step-aside is a filter on the line at the end of Home Ground's step, so the words and
the control-key text (`controlPrompt`, made from the line) step aside together.

Not changed: what a key does. A player who presses the interact key at a pot during a raid still plants; only the words
wait. The raid's own captions, Hetty's call and the news are not prompts and are unchanged.

Checks: a test in `test-home-sneaks-2` that stands the fighter at a finished greenhouse with seeds, sees "Walk inside
..." before the raid, sees the line empty while the raid is live, sees the tower, sack and throwing prompts kept, and
sees the greenhouse line come back after the raid. `test-home-ground`, `open-home-sneaks-start` (its first picture with
no teaching prompt beside the call), the four guards and the build.
