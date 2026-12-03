# GEARBOX-KICKDOWN-PULL

The short board entry controls current state, ownership, dependencies and locks.

Codex's card, built in Codex's cloud on Sol (the cloud environment builds only on Sol). Found by the night check of 3 December 2026 (commit `1f4f5d1a7`), suite
`tools/test-arena-ramp-side.mjs`. The cause is ENGINE-SOUND-NITRO (merge `9d83fcd41`, 2 December): the suite passes on
the commit before that merge and fails on the merge itself. Not released yet: the live game (30 November) does not have
the new gearbox. It must be cured before the next release.

## What happens

ENGINE-SOUND-NITRO added a kick-down to the automatic box (`src/sim-driving.js`, `_drive`): on ground that holds the
car's speed, one gear down whenever the lower gear would turn at 0.96 of its revs or less. It was meant to change what
the player hears after nitro (the revs no longer sag to idle). It also changes how fast the car goes, because in the
standard engine model a lower gear near the top of its revs pulls less (`accelFactor`, which falls off above half
revs).

Measured, Banshee placed at 100 mph 20 m before the Scrapdome's second ramp, full throttle (the floor holds 71 mph):

| | gear at the ramp | speed at take-off | jump height | jump length |
| --- | --- | --- | --- | --- |
| before ENGINE-SOUND-NITRO | 2 | 98.42 mph | 3.2181 m | 36.1 m |
| now | 1 (kicked down after 0.5 s) | 96.35 mph | 3.1481 m | 35.1 m |

In gear 2 the car sheds about 0.01 mph a step above the floor's limit; after the kick-down, about 0.12 mph a step. The
Titan at 100 mph changes too (2.6823 m to 2.6654 m, 28.8 m to 28.5 m). On ordinary off-road ground the scrub is much
stronger, so the difference there is at most about 1 mph for a moment and the settled speed is the same (F42, Banshee
and Aurora from 110 and 150 mph onto Pacific Canyon's verge).

## What should happen (settled by Claude)

The kick-down changes what the player hears and sees on the rev counter, never how fast the car goes. With the same
inputs, every speed, take-off, jump height and jump length is what it was before ENGINE-SOUND-NITRO. How to get there is
the builder's choice; two ways that fit:

- the box picks the kicked-down gear for the engine's sound and the rev counter, while the pull keeps using the gear
  the base shift points chose; or
- the kick-down waits until the car is no longer shedding speed above the ground's limit, and the pull in the lower
  gear is never less than the pull in the gear it left.

Whichever is chosen, ENGINE-SOUND-NITRO's own sound checks in `tools/test-audio.mjs` keep their meaning: after nitro on
ground that holds the speed, the heard revs settle in the lowest gear the kick-down allows and never sag to idle.

## Checks

- `tools/test-arena-ramp-side.mjs` passes unchanged. Its nine straight-jump pins were recorded before the gearbox change
  and stay as they are.
- `tools/test-audio.mjs` (the ENGINE-SOUND-NITRO checks), `test-p4-audio`, `test-titan-handling`, `test-arena-steering`,
  `test-arena-steering-ceiling`, `test-arena-shove`, `test-onfoot-hints`, every other suite that names
  `sim-driving.js` (`git grep -l sim-driving tools/`), the four guards once and `npm run build`.
- If the race state changes shape again, the full-state pins in `tools/replays/` may be re-recorded only after showing
  that removing the new field gives back every old pin exactly (the method used on 3 December, see the run log).
- A test's assertions change only because this card changed what is true, and each is listed in the change note.
