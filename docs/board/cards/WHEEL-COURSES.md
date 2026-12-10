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

### Settled (Claude, cloud lane, 8 December 2026)

**One course: Skylark Downs.** A second course waits until this one has been driven by hand on the wheel; one course
done well by 25 December beats two done in a hurry. Skylark Downs is an original circuit on rolling chalk downland
(open grass, hedgerows, drystone walls, beech clumps on the hills, a radio mast on the ridge). It copies no real
circuit. It is a closed loop of 4.79 km, driven clockwise, 15 m wide (16 m on the long straight), with grass run-off
and fences instead of walls, so a mistake costs time and not the race.

**The plan.** Clockwise, as `tools/track-script.mjs` draws it (the start line is the `=` on Paddock Straight):

```
        Dew Pond (hairpin)
           .-.
          |   \
          |    \        Mast Rise (crest)
 The Drop |     \_  _.----------------._   Beacon (fastest corner)
          |       ''  Long Acre (opens)  '-.
          |                                  '.
          |                                    '.
 Downs    |                                      \  Farm Bend
 Straight |                                       |
 (The     |                                       |
  Brow,   |                                       =  Paddock Straight
  crest)  |                                       |  (start line, pits)
          |                                       |
           \ Skylark 3                             |
            '._ Skylark 2                          |
               '-- Skylark 1 (tightens) -._  _.-._ /  Hilltop
                                 Hedgerow 1 to 4
```

**Corners and speed through each.** Speeds are the game's racing-line calculation for its reference car at the limit
(`buildRacingLine`, the same numbers the computer drivers scale from); a player on Easy will be well under them.
Distances are from the start line.

| # | Corner | Shape | At (m) | Speed |
| --- | --- | --- | ---: | ---: |
| 1 | Paddock Straight | 693 m, climbs 11 m, the start line 250 m along it, pit lane on the right | 0 | to 323 km/h |
| 2 | Hilltop | right 90 degrees, radius 42 m, boards 150/100/50 | 443 | 109 km/h |
| 3 | Hedgerow 1 to 4 | right, left, right, left, 35 degrees each at 160 m, along the ridge | 734 | 182 to 229 km/h |
| 4 | Skylark | one right of 90 degrees that **tightens**: 320 m, then 170 m, then 95 m, with no straight between | 1,543 | 285, 219, 164 km/h, 141 at the exit |
| 5 | Downs Straight and The Drop | 1,020 m, 16 m wide; **The Brow**, a crest 1.2 m high 280 m in, then a 16 m fall to the valley | 1,851 | to 323 km/h |
| 6 | Dew Pond | right hairpin 150 degrees, radius 30 m, at the bottom of the valley: **the hard braking point**, boards 150/100/50 | 2,871 | 92 km/h |
| 7 | Long Acre | one left of 80 degrees that **opens**: 55 m, then 130 m, then 240 m, climbing out of the valley | 3,225 | 131 at the apex, then 167, 206 and 225 km/h at the exit |
| 8 | Mast Rise | 250 m climbing 6 m to a **crest** 1.2 m high, then the road turns | 3,400 | 283 km/h at the top |
| 9 | Beacon | right 70 degrees at 360 m, downhill: **the fastest corner** | 3,650 | 283 km/h and up |
| 10 | Farm Bend | right 40 degrees, radius 60 m, boards, onto Paddock Straight | 4,477 | 132 km/h |

The calculation gives a lap of 1:15.2 at the limit. The reference lap (Stuttgart 959-S on Medium, `docs/CIRCUITS.md`
7b.1) is 1:18.0, beside Tremblant Woods (1:17.1) and Harbour Lights (1:17.6). The Falcone F42, the mid car, laps in
about 1:25 at the test driver's pace, under the 1:30 to 2:15 feel target of `docs/CIRCUITS.md` section 4; its
reference lap is as quick as those two released circuits'. A child's pace on Easy laps in about 1:55, a three-lap
race in about 5:45.

**Why it suits a wheel.** Skylark and Long Acre are the heart of it: corners held and fed, one that asks for more lock
as it goes and one that lets the wheel unwind while the throttle goes down. The track script could not make them before:
two turns one after the other always straightened between, so the car unwound and turned in again. This card adds one
generic, opt-in turn option, `flow: true`, in `src/track-script.js`: a turn flows straight on into the next turn the
same way round, the curvature changing evenly from one radius to the next, each turn still turning its own angle; the
racing line treats the joined turns as one corner, with one apex in the tightest of them. No existing road uses it, and
every existing road builds byte for byte the same (checked by building every scripted road and its racing line with the
old and the new script and comparing). Downs Straight into Dew Pond is the long straight and the hard braking point,
from top speed to 92 km/h at the bottom of a dip you feel compress. The Brow and Mast Rise are the crests, 1.2 m each:
high enough that a fast car goes light and hops for about half a second (the game lifts a car off The Brow above about
215 km/h and off Mast Rise above about 220 km/h; the test driver's Stuttgart hops 0.53 s and 39 m over The Brow, the
fastest car in the game 0.6 s), both on straight road with run-off, so the car always lands straight. A child's pace
never leaves the ground. The Hedgerows are the rhythm: four even sweeps at one speed, the thing a player learns lap
after lap. Fast and slow alternate: no two slow corners come one after the other.

**What makes it different from the fifteen.** It is the only course built around corners that change radius, and it is
fast and open: two places under 110 km/h in 4.8 km (Hilltop and Dew Pond), everything else taken at 130 km/h or more.
The other Grand Circuits are mountain roads (Panorama Ridge, Summit Run, Kogane Pass), a street circuit (Harbour Lights)
or forest (Tremblant Woods, Ardennes Forest, Eifel Crown); none is open grass where the next two corners can be seen
from the one before, which is what lets a player learn the rhythm.

**Where it sits and how a player reaches it.** A Grand Circuit like Ardennes Forest: a pure race with no traffic, no
police and no Mad Max Duel (`noTraffic`, `noCombat`); Rival Duel, Time Trial and Grand Prix. It joins the end of the
course list after Kogane Pass Reverse (release order 17; 14 stays reserved for Eifel Crown Reverse), generation stage
23, `layoutSeed` 1989, `layoutVersion` 1. It is bought in the course list like the other circuits, at 1,800 credits
(between Tremblant Woods at 1,600 and Ardennes Forest at 2,000). Three laps by default, a Grand Prix of three laps
with a field of 8, the field's driver the Stuttgart 959-S at skill .95 like the other circuits. It joins no cup.

**Which cars may enter.** Every car in the garage, as on every Grand Circuit, on every difficulty (`docs/board/decisions.md`:
earned cars race in most places, the same on every setting). Nothing on the road is low or narrow: no tunnel, gallery
or bridge, so the Titan fits too.

**The switch.** `skylark-downs`, state `dev`. With it off the course is nowhere: not in the list, the shop, the Grand
Prix or any cup, and nothing a player meets changes. It stays `dev` until Claude has driven it by hand.

**Scenery, kept clear of the road and of the next corner.** Existing kits only (this lane has no Blender, and a new
model is not needed): the start gantry, pit garages and grandstands on Paddock Straight; armco just beyond the 12 m
grass run-off on the outside of every corner, and a tyre wall on the outside of Dew Pond; marshal posts at Hilltop and
Dew Pond; braking boards before Hilltop, Dew Pond and Farm Bend; hedgerows and drystone walls 17 m out along the
Hedgerows, Downs Straight, The Drop, Long Acre and Mast Rise; four grandstands above the Dew Pond braking zone with the
pond beyond them; a farm at Farm Bend; a radio mast on the ridge that shows over the Mast Rise crest, so the crest has
a landmark to aim at. Trees only beyond the run-off, in beech and fir clumps on the hills, and none within 150 m on the
inside of Skylark, Dew Pond, Long Acre or Beacon, where they would hide the road ahead.
Light is a summer afternoon turning golden over the race. No new sound cue: the course adds no game event, and uses the
existing ambience for its theme.

**Checks this card names.** The four guards; `test-course-kit`; `node tools/test-circuits.mjs` by hand;
`test-feature-flags`; `test-preview-launcher`; the course's own suite `tools/test-circuit-skylark.mjs` (the road and
its numbers, the flowing corners, the crests, the registration behind the switch, and a scripted driver on Easy who
finishes three laps at a child's pace with no crash and no reset); `test-track-script` for the new option;
`test-reference-laps` for the course's reference lap; `npm run build`. A look sheet from the chase camera at the
start, The Brow, the Dew Pond braking point and Beacon (the fastest corner), by a picture scenario
`circuit-skylark-views`.

## Claude answers, 9 December 2026

**Round 5's reference beside the beech clump** (the question was `docs/board/questions/WHEEL-COURSES.md` on
`cloud/WHEEL-COURSES`, removed in the commit that records this answer). The pick stands: the sheet sets a drawn
proportion guide beside the zoomed crop of a clump, labelled "drawn guide, not a photograph". No photograph-style
reference will come from the laptop. The guide is enough to judge the crown's shape, and the director checks the trees
by eye on the hand drive.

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
