# SCENE-WAITS-WITHOUT-A-CLOCK

The short board entry controls current state, ownership, dependencies and locks.

In batch 73 on 12 December 2026 the `people-stand` browser scene ran out of a wait under load and then passed when it
ran alone. A check whose verdict depends on how busy the laptop is tells us nothing on the day it fails, and it trains
everyone to shrug at a red result, which is worse than the fault it was watching for.

This is **not** the same fault as `DRAWN-FEET-TIMING-UNDER-LOAD`, and the two must not be cured together. That card's
check times our own code and holds it to a speed limit, so batches and a median steady it. These waits are waits for
something to load (15 seconds a pose, 60 seconds for the yard): there is nothing to take a median of, and a longer wait
is not a cure. The distinction is the people builder's, on 12 December, and it is the reason this card exists.

## What the cure has to be

A wait must end when the thing it waits for is ready, or when it can show that nothing is happening any more. Never on a
clock alone.

- Wait on the scene's own word that a pose, a yard or a drawing is ready, with no deadline of its own.
- Where a deadline must exist so a hung scene does not run for ever, measure it against progress rather than against
  the whole job: every step the page reports starts the clock again, and the scene fails only when nothing at all has
  moved for that long. A laptop under load makes every step slower; it does not make the steps stop.
- A scene that does run out says what it was waiting for and what the last thing to happen was. "Timed out waiting for
  the yard" cost us a morning of guessing; "nothing has loaded since pose 4 of 9" would not have.
- Raising a limit is not allowed as the fix here. If a wait must grow for an honest reason, say why in the change note
  and say what it is now measured against.

## Where to start and what to cover

- Tamsin's batch 73 entry on the bulletin records that batch's suites as text; ask her which wait ran out before you
  touch anything.
- Find every browser scene with a fixed wait, list them in the change note, and fix the mechanism once in whatever the
  scenes share rather than scene by scene.
- Say in the note which of our suites hold a speed limit and which wait for a load. `test-ground-edit` (10,000 cuts
  under 5,000 ms) is a speed limit and belongs to the other card; the people builder is measuring its headroom.

Checks: the scenes you touch, `people-stand` run under load and alone, the four guards, the build.
