# RAID-START-PROMPT: when a raid begins, its call wins the screen and teaching prompts wait until it is over

Status: done, ready to merge. Built on `cloud/RAID-START-PROMPT` from `cloud/RAID-AND-RACE-SIGNALS` at ea2709450 (it
needs that work), with `integration/wasteland` at 05333121f merged in. Every named check passes. Nothing here touches a
save, money or pay, so no independent review is owed.

Built by Claude (cloud), 11 December 2026. The design was settled on the card before the code
(`docs/board/cards/RAID-START-PROMPT.md`, "Design").

## What the game did

Home Ground works out its one prompt line (the box at the lower right) again on every step, from whatever the fighter
stands beside or faces. Nothing in that line knew a raid had begun. In the look judge's picture of RAID-AND-RACE-SIGNALS
the fighter stood in the yard beside a finished greenhouse, so "Walk inside to plant your power food seeds in the pots."
stayed on the screen beside the raid's call. A probe of the same yard showed the line reaches a long way: the greenhouse
line held from anywhere between the greenhouse and the tower, and a pot gave its planting words.

## What changed

`src/world/open/parts/home.js`: at the end of Home Ground's step, while a raid is live (it has begun and has no outcome
yet; the radio's holdout is a raid too), the prompt line passes a filter, `raidPromptKept`. These are the order prompts
take when a raid starts:

1. The raid's call, the caption naming the side ("Rats are on the road from the west, so get up the tower!").
2. The raid's own prompts, which stay: the tower (to climb, climbing, to climb down), the sack of food to carry back
   to the store, and the power that throws bikes and buggies, with the fence bundle carried while it lasts.
3. The answer to what the player is doing himself at that moment, which also stays: the view from above, naming, and
   building while he hammers, holds the belt, or has touched a build key in the last 2 seconds. Build mode stays on
   for 10 seconds after the last build key, so a build line left from before the raid steps aside after those 2 seconds.
4. Every other prompt steps aside: the line is empty while the raid is live.

When the raid has its outcome the line is worked out as before on the next step, so a teaching prompt that still
applies comes back (the fighter still beside the greenhouse sees its line again), and one that no longer applies does
not. Nothing is stored or replayed. The prompt's control-key text is made from the line after the filter, so it steps
aside with it. Keys still do what they did: pressing the interact key at a pot during a raid still plants; only the
words wait.

## Checks

All run on this branch with `integration/wasteland` at 05333121f merged in, every one with exit 0.

- The four guards: `node src/test.js` (804 passed, 0 failed), `test-replays` (306 checks), `test-combat-replays` (12),
  `test-world-composition` (65). `npm run build` built.
- `test-home-sneaks-2`, now 7 tests. The new one stands the fighter at three places in the yard and steps Home Ground
  before, during and after a raid. At the greenhouse, "Walk inside ..." shows before the raid, the line and its
  control-key text are empty while the raid is live, and the line comes back after the raid. At a pot the planting words
  do the same. At the tower's ladder the climbing prompt stays through the raid. It also checks the rest of the kept
  prompts and the 2-second rule for build mode. With the filter taken out, the test fails on the greenhouse line, so it
  catches the fault the look judge saw.
- `test-home-ground` (7473 checks), `test-home-hens`, `test-home-hens-look`, `test-home-vane-walking`,
  `test-radio-holdout-home`, `test-radio-holdout`, `test-radio-home`, `test-mission-board`, `test-under-the-wall`: every
  suite that loads Home Ground's part.
- The raid scene `open-home-sneaks-start` passed. It now also fails if any prompt shows in the prompt box once the raid's
  call is on the screen.

## Picture

`docs/board/looks/raid-start-prompt/round-1.jpg`: the same stand as the look judge's picture, at the player's camera,
the raid's first second. The call is on the screen, and the prompt box beside the greenhouse is empty.

## Left for the board

Nothing new. The weapon box in the corner still shows the browser's "Click the picture to capture the mouse" hint
until the mouse is captured; that is the page's own, not a teaching prompt, and it leaves once the player clicks.
