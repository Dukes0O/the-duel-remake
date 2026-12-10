# DAY-4-RAID-RENDER-BURSTS

Status: ready to merge

Day 4's raid no longer has the frames of 100 to 290 ms that came at the same moments of every drive. They were not the
drawing: they were the Ash Men's route searches. The raiders now take their route samples from one pool of 600 a step,
a man standing still first. Nothing is switched on or off; the raid is behind `story-day-4` as before, and Night 5's
town raid uses the same code.

## What was measured, and what it showed

Recordings of the hunting raid (`tools/hand-drive.mjs raid hunting`, then F at the hearth) on 10 December, in a visible
Chrome on the laptop's NVIDIA card, with a recorder in the page that logged every frame gap over 40 ms and every
`renderer.render` call over 20 ms, the counts of geometries, textures and shader programs at each change, and (for the
cause) a V8 CPU profile and per-step timing of the route search.

- **A clean laptop does not cure it.** The first recording taken with no other test, scenario or hand drive (04:11 to
  04:15, processor 12 percent on average, 33 at most) still had gaps of 124 to 231 ms, at 31.3 to 31.8 s and 53.6 to
  53.9 s after F. Three earlier recordings overlapped other sessions' runs and showed the same moments, with more and
  longer gaps while the other work ran.
- **The same raid seconds every time.** Counted from the F press, the long gaps were at about 12, 19, 31, 39, 53 and
  60 s in every drive.
- **Not the drawing.** `renderer.render` took over 20 ms only at the first sights of Auntie Solder, Clinker, Cinder, the
  RPG man and Rook (a new shader program and 4 to 5 new textures each: 107 to 252 ms at the start, 83 to 130 ms at Rook's
  first sight at about 136 s). Those are DAY-4-JOB-START-STALL's. At the long gaps the render call was under 20 ms and no
  geometry, texture or program was made. A GPU trace was therefore not needed.
- **It is the route search.** A CPU profile over the first 62 s showed `alleyRouteSearch` (`src/world/jobs/brand-sites.js`)
  taking 332 ms of the 31st second and 275 ms of the 54th, with `scablandsSurfaceHeightAt` and `pushOutOfSolids` inside it.
  Timing each step: a step of one man's search spends the 1000 samples `RAID_ROUTE_SAMPLES_PER_STEP` allowed him, about
  9 ms (0.009 ms a sample). The raiders search in bursts, when one arrives and when a lamp changes hands, and each searching
  man had his own 1000. At 12 and 19 s one man searched (9 ms a step); at 31 s two did and at 53 s three (27 ms a
  step), and the frames after such steps were 100 to 250 ms. DAY-4-RAID-STALLS had spread a search over steps, but a step
  of that size still held the frame.

## What changed

- **One pool a step** (`src/arena/modes/world-job.js`, `src/world/jobs/brand-sites.js`). The raiders' searches take their
  samples from one pool of 600 a step (about 5.4 ms), made new at the start of every step of the job
  (`worldJob.routePool`), first come first served: the man who arrived first is away as soon as if he were alone and the
  others follow. A man who already has a route, and so is walking while his new one is worked out, gives way while anyone
  else stands waiting for a first route (`someoneStanding`, the `giveWay` option of `brandAshAim`). Samples are counted,
  not timed, so every run is the same as the last, and the route is the one worked out at once (the suite checks that).
- **Why 600.** Lower would stand a lone raider still longer than the five seconds `tools/test-town-raid-walking.mjs`
  allows: its longest idle was 2.50 s at 1000, 4.17 s at 600 and 5.03 s at 400.
- **Which of the two ways to keep men from waiting too long** (the director's question): neither a floor for each man nor a
  turn for a man who has waited over 2 s; instead a man who has a route gives way to a man who has none. With a floor of 120
  to 200 for each man, five men still waited 4.7 to 6 s. With the pool first come first served and the walkers giving
  way, the man standing still waits exactly as long as he would alone.
- **What a player sees.** A raider who arrives now stands still about 1 s on the average route (it was about 0.5 s); with
  five at once the fifth waits 4.9 s. The raiders' own routes are the same.

### The largest group

Night 5's last town raid sends 14 Ash Men (10 for the highest feud, 2 for an early raid, 2 for the last night; Day 4's
raid at most 12), 10 to 34 s apart. The most that search together is when a lamp changes hands and every man whose way
was to it searches again, still walking his old route. `tools/test-raid-stalls.mjs` has that case: 13 walkers searching
again and a newcomer standing still behind them in the order. The newcomer is away after 2.0 s, as long as alone; the
13 walkers all have their new routes within 12 s; no step spends more than the pool. It also keeps five men all standing
still at once (first away after 1.6 s, last after 4.9 s, inside the 5 s the walking suite allows).

## After the change

A full raid of 236 s on the final code (the first-come pool, `e9c92f728`), 07:29:58 to 07:33:56, on the laptop's NVIDIA card
with the frame recorder in the page (processor 11 percent on average, 67 at most). Another session's test (`test-boar...`)
ran for the first 36 s of the recording, which covers the job start; nothing else was running after that.

- The only frames over 50 ms are at the job's start: 53, 53, 262 and 389 ms at 0.6, 1.1, 1.4 and 1.8 s after F, with render
  calls of 260 and 362 ms for the first sight of Cinder, the RPG man, Auntie Solder and the Ash Men (new shader programs and
  photographs). These are the first sights DAY-4-JOB-START-STALL owns, and the other session's test ran at this time.
- After 2 s the longest frame gap is 41 ms (at 57 s). Nothing at 12, 19, 31, 39, 53 or 60 s, where every drive before the change
  had gaps of 100 to 290 ms, and nothing at any of those moments during the 36 s with the other test running.
- Rook's first sight (about 136 s on the earlier recording, 124 ms) did not show on this drive; it is the second first sight
  of DAY-4-JOB-START-STALL and was not seen to hold the frame here.
- An earlier clean recording of the equal-share version of the pool (05:04 to 05:08, processor 12 percent on average) showed the
  same: only the start and Rook's first sight.

## What did not help

Remembering grid points that are themselves solid (found solid from each of the eight points beside them) saved 2.7 percent
of the samples over 640 routes (24.0 million against 24.7 million). It was taken out.

## What is left (cards, not holds)

- **The first sights** (DAY-4-JOB-START-STALL, open): the job's start and Rook's first sight, 120 to 270 ms on a quiet laptop.
- **A route costs 38,000 samples on average** (the 640 entry-and-goal pairs of the town: 24.7 million). Searching toward the
  goal first instead of across the whole town should cost far fewer (not measured) and let every raider move sooner, but it
  changes the routes and so the raid's replays and walking suites: a card of its own.
- **Searches outside the town raid are not sliced.** The field battle's and Night 1's Ash men search the whole route in one
  step (`routeOptions` is empty outside `town-raid`). Not measured here.

## Checks

On the card's branch with current `integration/wasteland` merged in (merge 586668464; final code e9c92f728):

- **Lane tier** (`node tools/run-tests.mjs --tier lane --changed --since origin/integration/wasteland --jobs 4`): 104 passed,
  1 failed, 29 left to the night. The one failure, `tools/test-scablands-drawn-feet.mjs`, is a timing limit (twelve river
  shifts at most .15 ms; it read .161 ms while other sessions' runs were on the laptop). Run alone seven more times it
  passed six times (.148 and .134 ms in the first two runs, one more miss of the same limit). Seen and not mine: this
  branch changes no file under `src/world/scablands*` and nothing the suite times.
- **The raid's own suites, on the final code:** `tools/test-raid-stalls.mjs` (with the five-men and fourteen-men cases) and
  `tools/test-town-raid-walking.mjs` (longest idle 4.17 s of the allowed 5). The walking suite had failed at 5.03 s on an
  earlier version of the pool that was refilled in one step path only; the pool is now made new whenever the job's clock
  has moved.
- **Suites the lane tier left to the night, named by `world-job.js`:** `test-field-battle`, `test-old-smoke`,
  `test-opponents` and `test-convoy-tanker-art` all pass.
- **`npm run build`** passes.
- **Browser scenes:** `story-day-4` (11 pictures), `story-night-5` (17) and `look-town-raid` (7) pass with no warnings and no
  errors.
- **The frame recordings** are above. They were taken with a recorder typed into the page (a requestAnimationFrame gap log
  and a wrapper on `renderer.render`); no tool in the repository changed for them.
