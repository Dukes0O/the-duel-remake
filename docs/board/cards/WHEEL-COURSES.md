# WHEEL-COURSES

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: Gratian will love the courses when the steering wheel comes. The wheel (T128P) and the
joystick arrive on 25 December. This card builds one or two new courses made for a wheel, ready by then.

## What Kyle asked for, and what is settled

- A course for a wheel rewards steering that is held and fed: long fast corners whose radius tightens or opens, a
  hard braking point after a long straight, crests felt through the car, and a rhythm a player learns over laps.
- Original courses, not real circuits (`docs/COURSE_EXPANSION.md`, "Reference principles"). The pages in `docs/courses/`
  are the form for a course's page.
- Keyboard and mouse stay complete on their own; the wheel adds feel and needs nothing the keyboard cannot do
  (`docs/board/decisions.md`, the controls).
- Each course stays behind its own switch until Claude has driven it by hand.
- Every existing course's replays stay byte for byte the same.

## Design (settle in writing before code)

Which course or courses, each as a drawn plan with its corners named and the speed through each; where it sits among
the existing courses and how a player reaches it; which cars may enter; what makes it different from the fifteen
courses the game already has; its scenery, kept clear of the road and of the next corner.

## Checks

The four guards; `test-course-kit`; `tools/test-circuits.mjs` (run it by hand: the lane tier misses it after a road
change); the course's own suite, in which a scripted driver finishes it on Easy at a child's pace; `npm run build`; a
look sheet `docs/board/looks/wheel-courses/round-1.jpg` from the chase camera at the start, the fastest corner, the
braking point and a crest, with `round-1-review.md` beside it.

## How this lane works

- Branch `cloud/WHEEL-COURSES` from `origin/integration/wasteland`. Push that branch when a round is ready; never push
  `integration/wasteland` or `master`, and never merge. The laptop's integration session merges after its checks.
- First commit: this card, with the design settled in writing under "Design" (the open questions answered, with
  reasons). Code comes after.
- Write `docs/changes/WHEEL-COURSES.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md` and `docs/HOW_WE_WORK.md` first. Never read or write a real player's save (checks use memory-only
  storage), never add network requests, accounts, keys or libraries, never weaken a test, never make a world signature
  again without a reviewed picture.
