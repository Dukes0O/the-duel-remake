# BOWL-REPLAY

Status: ready to merge

Insane mode only: the replay of a missile hit. Branch `lane/BOWL-REPLAY`, cut from `lane/BOWL-MISSILE`.

## What changed

- **When:** a missile hit that knocks a truck out, and the first missile hit in each event.
- **The hold** starts one second after the hit. The event's clock and the trucks stay still until the replay ends, and a
  knock-out that ends the fight shows its result afterwards.
- **The camera** follows the missile for the first half of its flight, then stays put and watches it fly on and burst.
- **On screen** REPLAY and two thin bars. Any new key or click after half a second skips it.
- The replay draws from what the view stored. The rules do not run again.

## Checks

- The four guards, `test-bowl-replay` and `test-bowl-missile`: 6 suites, 6 passed, 0 failed.
- `npm run build`: built.
- `test-bowl-missile` now expects the skip count the replay adds to what the sight reads. `test-bowl-turns` drives the
  replay with its skip input.
- Current `integration/wasteland` (`9de671e38`) is merged into this branch. The suites below ran before the last two merges of integration, which changed only switch lists (merged with both sides kept) and board documents; the top branch, `lane/RAIDER-DOWN-SOUND`, ran the four guards, every `test-bowl-` suite and the build again after the first of them (see its note).

## Independent review (code)

One reviewer that had not seen the builder's reasoning read the missile, replay, fireworks, look and sound cards
together. First verdict: **fail**. Three of the faults are this card's:

1. The camera never followed the missile: it stopped for good before the launch.
2. A restart during a replay carried it into the new event.
3. Every replay was followed by one more explosion.

All were fixed, and the reviewer then passed the fixes.

## Removed

Nothing.

## What is left

- Three replays watched by hand (a long shot, a short one, a knock-out), with pictures for Kyle.
- The crowd and the sparks are not rewound.
