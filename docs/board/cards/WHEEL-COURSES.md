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
high enough that a fast car goes light and floats clear of the road for about half a second (the game lifts a car off
The Brow above about 215 km/h and off Mast Rise above about 220 km/h; the test driver's Stuttgart at Pro is in the air
0.53 s and 39 m over The Brow and 0.46 m high, the fastest car in the game 0.6 s; a Falcone at the casual pace comes to
The Brow at 230 to 245 km/h and rises only 0.15 to 0.3 m, see "Claude answers, 10 December 2026"), both on straight
road with run-off, so the car always lands straight. A child's pace never leaves the ground. The Hedgerows are the rhythm: four even sweeps at one speed, the thing a player learns lap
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

## Claude answers, 10 December 2026

The play-tester drove Skylark Downs by hand on the laptop (Falcone, Grand Prix of 8, Medium, casual, three first laps,
2:09 and 1:53.8; the note is `docs/changes/PLAY-TEST-OWED.md` on `lane/PLAY-TEST-OWED`). It read as clean and handsome,
and two things were sent here to answer.

**1. The Brow lifted the car 0.15 m, not a hop.** The game agrees with the play-tester. I drove the same road with the
line driver (headless, the real Duel rules) and measured each flight over The Brow. A Falcone at the casual pace comes to
The Brow at 230 to 244 km/h on every lap and is off the road for 27 to 32 m, 0.42 to 0.47 s, rising 0.15 to 0.28 m. At
the Pro pace it is 252 km/h, 36 m, 0.51 s, 0.38 m. The Stuttgart at Pro, whose 39 m and 0.53 s the card quoted, rises
0.46 m. So the time the card gave, about half a second, holds, and the car does go light above 215 km/h. What the card
got wrong is the word "hop": at the speeds a casual Falcone reaches, a 1.2 m crest floats the car clear and sets it down
again, and the lift is a hand's width at most. Mast Rise is the same, 23 to 31 m and 0.09 to 0.25 m, as the play-tester
saw. Nothing is broken. The card's sentence now says what the game does.

Whether the crest should lift more is a feel choice, and one number decides it. I tried The Brow at 1.4 m and 1.8 m on a
copy of the course (not kept). At 1.4 m a casual Falcone rises 0.40 m at 229 km/h and 0.59 m at 243 km/h (35 to 39 m,
about 0.55 s), and a child's pace (189 km/h) still stays on the ground. At 1.8 m it rises 1.1 to 1.4 m over 45 to 51 m,
but a child's pace then leaves the ground too, which this card rules out. I left the road at 1.2 m: a change re-opens
every check that reads The Brow (the sight lines into Dew Pond, the laps, the field races, the course test's Pro bound of
0.6 s and 0.8 m for the Stuttgart, the sheets), and Kyle has not driven it yet. If Kyle wants a livelier Brow after his
own drive, the next card is one line, `crest: 1.4` on Downs Straight, with those checks.

**2. The stop 100 m after The Brow (170 to 3 km/h in about a second, once, no crash counted).** I could not reproduce
it, and I cannot clear it from the road alone. What I checked:

The road has nothing there to stop a car. Between s 2132 and 2332 the nearest solid to the centre line is a drystone
wall at 25 m, a tree at 38 m and a rock at 41 m. The point of the stop (s 2232, 5.5 m left of centre) is 19.5 m from the
nearest of them, on a 16 m road, on the main surface. The only lap gate near it is at s 2397.

The size of the drop says what kind of event it was. A full brake takes 75 km/h off a Falcone every second, so brakes
alone need 2.2 s to take 170 km/h down to 3. A crash does it in 0.9 s: the game cuts the speed to 0.3 of what it was at
the impact and lets it decay at a rate of 3.2 a second, so 170 becomes 51 and then 3 km/h in 0.89 s, after which it puts
the car back on the road at the crash site at 19 km/h and the car picks up again. That matches "3 km/h, then picked up
again". A rival touch is the other thing I looked at: in a Grand Prix a contact counts as a crash when it changes the player's
own speed by 22 mph (35 km/h) or more, and a lighter one is a scrape that takes less than that off, never a stop.

I held the player at 5.5 m left, the centre and 5.5 m right at 170 km/h from s 2100 to 2450 in the real eight-car field,
on Medium and on Hard, 78 seeded races in all. In none did the car lose speed suddenly, crash, scrape or reset. Held at
137 km/h so that rivals pass, six more races showed no sudden loss there either.

So two readings fit the play-tester's sample and one more number tells them apart. If the log has a sample between the
170 and the 3, a brake held down reads about 130 km/h half a second after the first sample, and a crash reads about
10 km/h. A crash needs a cause, most likely a rival touching the car, which I have not seen happen there; a held brake needs none, only a log gap longer than the half second
the play-tester assumed. The next hand drive can settle it by recording, with each speed sample, `state.stageCrashes`,
`state.lastCrashReason`, `state.impactTimer`, the brake key and any car within 20 m, and by noting whether the IMPACT
callout showed (in a Grand Prix a crash costs time to recover, not a penalty, and the screen shows only that callout and
"RECOVERED AT CRASH SITE"). This does not hold the merge: no check fails, nothing in the road explains it, and the
repeat drive is the card that is left.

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
