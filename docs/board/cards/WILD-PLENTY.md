# WILD-PLENTY

The short board entry controls current state, ownership, dependencies and locks.

**Round 2, 15:56, 6 December 2026 (Claude): parts 1 and 2 are merged at `eb601f3f1` behind `wildlife-plenty`.** The laptop ran the join check on the branch merged into current `integration/wasteland`: the four guards, the lane tier including `test-full-check` and `test-lab-radio`, the scenes `wildlife-crossing` and `wildlife-hits` and the build all passed. In the pictures the deer comes out to the verge, looks at the car, crosses and falls on its side, as asked. Two things are left for this round:

- **The pool of blood does not show.** In `heap.png` and `hit-from-seat.png` no pixel near the heap is red; the few reddish ones are the deer's coat. The scene finds the pool and its radius, so the pool is there but hidden. `wildlife-view.js` lays it at the ground's height plus 4 cm, and a crossing hit lies on the road, whose surface is drawn above the ground, so the road most likely covers it. Lay the pool on whatever surface the heap lies on (the road deck on the road), and add a check that the pool is drawn above the surface under it. Kyle asked for a pool of blood, deep red and still, so it must read from the driver's seat.
- **Pictures of a busy verge.** `wildlife-crossing` shows one deer. Add two pictures to it, or a small scene of its own, of the verge in a race with the switch on at Tremblant Woods and at Panorama Ridge, so the laptop can judge how many animals a driver passes.

Still the laptop's after round 2: the frame check on Performance at Tremblant Woods with the switch on, and the hand drive on `CLAUDE-HAND-DRIVES`. Then both switches go on and the change ships in the next release.

Kyle, 6 December 2026: "for the Duel itself, we need more animals on the courses. There weren't nearly enough. We can
even periodically have a deer or other animal cross the road requiring us to dodge or hit it. It would get knocked
back into a heap with a pool of blood."

**Builder:** a Claude cloud session (branch `cloud/WILD-PLENTY`), which keeps the course animals as its line of work.
Its pull request goes to `integration/wasteland`. The laptop makes the pictures, the frame check and the hand drives at
the merge. **Switch:** `wildlife-plenty` (dev) for everything here. `wildlife-hits` (dev since 19 November) goes on with
it. **Lock:** `wildlife`.

## Settled (Claude, 13:50, 6 December 2026)

What is there: `docs/HELI_WILDLIFE.md` section 3 and `src/wildlife.js`, `wildlife-view.js`, `wildlife-models.js`.
Today a course gets one herd per 45 seconds of reference lap (at most 8), 15 to 70 m from the road, with at most 12
animals drawn at once. With `wildlife-hits` a car knocks an animal near the road into a heap with a small stain, and
a roadside herd stands between each two herds (section 3.5). Animals are drawing only and never touch the race.

1. **More animals beside every course.** With the switch on: one herd per 15 seconds of reference lap, at least 3 and
   at most 20 a lap, at least 10 seconds of reference lap apart, so a driver at racing pace passes animals every 10 to
   20 seconds. They stand 10 to 60 m from the road edge (the roadside herds stay 3 to 12 m). Herds keep the sizes in
   the species table. Up to 24 animals are drawn at once, faded beyond 300 m. The rare animal and the lake animals
   keep their rules. The seed and every rule about where an animal may stand stay as they are.
2. **Now and then one crosses the road.** A race has one crossing for every two minutes of its expected race time,
   at least one and at most three, drawn from the wildlife seed. The animal is a medium or large ground animal of the
   course: a deer where the course has deer, otherwise its largest common ground animal. Never a bird, a lake animal
   or the rare animal; a course with none has no crossings. A crossing waits for the leading player's car (a person
   at the keyboard, not a computer racer) and never comes in the first 15 seconds or the last 10 seconds of a race. It
   is placed only where the road ahead is straight enough to see the animal for at least 3 seconds at the car's
   speed. The animal comes out of cover to the verge, stops a moment and looks at the car, then crosses at a trot or
   in bounds (about 6 m/s) and runs on into cover on the far side. A driver who brakes or steers misses it.
3. **Hitting it.** The animal is knocked back into a heap with a pool of blood, as section 3.5 draws it, with a stain
   about half again as wide as a roadside hit's: a pool, deep red, matte, still. The car feels it: a medium animal
   costs about 15% of the car's speed and a short jolt of the camera, a large one (a moose, an elk, a bear) about 35%,
   both with a heavy thump. No damage, no pay or result rule changes beyond the lost speed. A computer racer that
   reaches a crossing animal steers round it when it can and otherwise hits it under the same rule. The heap stays
   for the race, beside or on the road where it fell; cars pass through a heap.
4. **Replays and fingerprints.** With the switch off nothing changes: `test-replays`, `test-combat-replays` and the
   world signatures stay exactly as they are. With it on, a crossing is a race event: drawn from the wildlife seed and
   the race's own progress, recorded, and shown identically when a race is replayed from its recording. A test plays
   one race twice from the same recording and gets the same crossing, the same hit and the same finish.
5. **Kept as it is.** Pure drawing for every other animal; the helicopter's view and the wildlife count; the
   look of the knocked-down heap (only its stain grows for a crossing hit).

## The work, in order

- Part 1, more animals (rule and drawing caps), with tests in `tools/test-wildlife*.mjs`.
- Part 2, the crossing and the hit, with their tests and the replay test.
- One pull request may carry both parts; say what each push holds.

## Checks

Each part's tests seen failing first; every older suite that names a changed file (`git grep -l` in `tools/`); the
four guards; `npm run build`. **For Claude to run (laptop):** pictures of a busy verge at Tremblant Woods and one more
course; a crossing seen from the driver's seat, dodged and hit; the frame check on Performance at Tremblant Woods with
the switch on (folded in from `WILD-FRAMES`); a hand drive of three courses with the switch on. Then both switches go
on and the change ships in the next release.
