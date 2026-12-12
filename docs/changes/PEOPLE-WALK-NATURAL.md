# PEOPLE-WALK-NATURAL

Status: ready to merge. The look judge passed round 2 (c/look-verdicts a6225b7e7, round-2-verdict.md): walking 4, setting off 4, the stop 4.

Kyle, 10 December 2026, watching Day 4: the people march in step like soldiers, then halt with a left-right stamp.

## What makes the march and the stamp (read in the code before changing it)

Day 4's town raid brings in three Walkers together (`lastWalkersArrive` in `src/arena/modes/world-job.js`): all three
are told to walk on one frame, each 12 m straight on. `advanceStoryPeople` (`src/world/jobs/story-people.js`) moves
each at the pace of the person's figure, from the first frame at full pace, and stops each dead on the frame the path
ends. The view (`moveFeet` in `src/world/story-people-view.js`) sets every person off on the same count (the foot
behind is half way through its step), and every stride comes from one rule of the leg's length. So people of one
build set off together and stay in step.

When a person stops, `moveFeet` brings the foot in the air down under its hip in a quarter of a second, and then at
once the other foot steps square beside it in three tenths of a second, because a standing foot more than 3.5 cm
from its place steps there. That is the left-right stamp.

## The design (settled before the code)

1. **Out of step.** Each person gets a steady way of walking, drawn from the person's id: a stride from 0.91 to 0.99
   of the rule's stride (shorter with a load), which lengthens and shortens by 5 per cent over 3 to 5 m as the person
   walks on; an arm swing from 0.8 to 1.2 of the usual; and how far through the first step the foot starts. At one
   walking pace a shorter stride means quicker steps, so people walking side by side drift apart in their steps. People
   told to walk together set off at different places in the step: one number for each person (`walkOffset`), spread
   over the cast by the golden ratio, sets both the foot the person leads with and the beat the person waits.
2. **Stopping.** A walker slows over the last 0.7 m of a path that ends, to about a third of the pace at the end.
   The foot in the air finishes its step, shortened, at the step's own speed, and lands a little ahead; it is not
   dropped under the hip. The other foot comes up beside it after a pause of the person's own, slowly and low, not at
   once. A foot a few centimetres ahead of its place (up to 0.07 of the leg) stays there.
3. **Starting.** A person told to walk from standing waits a beat of the person's own (up to 0.45 s, from
   `walkOffset`) and gathers pace over half a second.

Not changed: a run, two people sharing one pace (carrying one windscreen), pushing a cart, and a path that loops keep
their timing exactly. A stop now takes about 0.3 s longer and a start about 0.5 s longer, so the scenes and suites
that wait on arrivals are in the checks.

Pictures for the look judge: `tools/scenarios/people-stand/walk-group.mjs` (`PEOPLE_STAND=walk-group`,
`PEOPLE_STAND_TRIAL=walk-group`) films three Walkers told to walk on one frame, walking, stopping and setting off
again, moved by the game itself a frame at a time, three-quarter from ahead at 7.5 m, and one of them close up
through the stop. It ran
first on the unchanged walk, for the "before" pictures.

## What was built

- `src/world/jobs/story-people.js`: `personNumber(id, use)`, a number from 0 to 1 that is always the same for one
  person and one use; `walkOffset(person)`, the cast order times 0.618 plus 0.15 of the person's own number, its
  fraction; `WALK_EASE` {wait .45 s, gather .5 s, slow .7 m, least .35}; `walkEase` scales a walker's pace each frame
  for the beat (`wait` times the fraction of twice the offset), the gathering and the slowing. A walk, or carrying the
  lamp, on the person's own pace only. A walk moved one leg at a time can name `beyond`, the metres left past the leg.
- `src/world/neighbours/outpost-people.js`: an outpost person walking round a building is moved by a copy for each leg;
  the copy now hands its walking time back to the person and carries `beyond`, so the person sets off once and slows
  only at the end of the walk, not at every corner. Without this Bo never left his first corner (`test-walk-solids`).
- `src/stride.js`: `walkStride(leg, height, share)`: the person's share is taken before the stride's limits (0.67 to
  0.93 of the height), so no stride leaves them.
- `src/world/story-people-view.js`: `walkHabit` (`HABIT`: stride .91 to .99, with a load .93 of that; `wander` .05
  over a `wave` of 3 to 5 m; arms .8 to 1.2, with a load .7 of that; the lead foot, the right for an offset under one
  half; `into` .4 to .6 of the first step; `pause` .25 to .5 s); `REST` (reach .07 and ahead .05 of the leg, the last
  step's time .15 to .4 s of a .5 s step, the step back into place .4 s at a lift of .035 of the leg). Setting off takes
  the person's lead foot and share; the arms swing by the person's share; a stop finishes the step in the air and
  brings the other foot up after the pause. A run and a seated stop are as before.
- `tools/scenarios/people-stand/walk-group.mjs`: the camera stand for the look sheets (`PEOPLE_STAND=walk-group`).

## Changed numbers in older checks

- `tools/test-story-people.mjs`: the open cast's first walk runs 0.8 s, where it ran 0.32 s, because each person now
  waits a beat of up to 0.45 s before setting off. The check is the same: every one of them has walked.
- `tools/test-town-outposts-scene.mjs`: Dot is given 7 s to step aside from the car, where she had 6 s. Her 7.2 m walk
  took just under 6 s and now takes about 6.6 s, with her beat, her gathering pace and her slowing into the stop. The
  check is the same: she stands within 0.2 m of her spot.

## First tries that the motion check turned back (`tools/test-people-motion.mjs`, unchanged)

- A wider stance at ease (a foot up to a quarter of a stride ahead or behind) left hips at 11 to 15 degrees and a knee
  at 21 to 23 degrees 1.4 s after the stop, where the check allows 15 and 20. A stance of 0.07 of a stride still left
  Wim, whose stride is long for her legs, with a knee at 22 degrees: now 0.07 of the leg.
- A stride of 0.93 to 1.07 put a hip at 31 degrees behind (the limit is 30); a share taken after the stride's limits
  left loaded people below 0.65 of their height: now 0.93 to 1.01 with a wander of 3.5 per cent, taken before the
  limits.
- The first film with a fixed stride for each person still had two of the three in step (0.95, where 1 is marching
  together), because a 7 m walk is too short for a 5 per cent difference to part them; a wander of 3.5 per cent did
  not part them either, since their beats, drawn at random, happened to line them up: hence `walkOffset`. A stronger
  wander (6 per cent over 2.5 to 4.5 m) gave the old woman one running stride of almost nothing where her walk turned
  into a run, and setting the first step anywhere from 0.15 to 0.85 of its swing put hips at 31 degrees: both undone.
- Measured on the stand (`round-1-review.md`): each pair kept step at 1.0, 1.0 and 0.99 before, and at 0.48, 0.5 and
  -0.45 after; the stamp (the other foot stepping at once, 0.3 to 0.5 s after the stop) became the other foot brought
  up 0.55 to 0.7 s after it; the three set off 0.15, 0.35 and 0.45 s after being told, where all three set off at
  0.1 s.
- A pause of up to 0.8 s and a step of 0.45 s left a foot still in the air 1.4 s after the stop: now 0.25 to 0.5 s
  and 0.4 s.

## Checks (11 December, on the lane before integration was merged in)

57 suites passed: the four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), the story
people suites, `test-people-whole`, `test-people-motion`, `test-people-bodies`, `test-walker-looks`, `test-walk-solids`,
`test-town-outposts-scene`, the Day 3, Day 4, Night 1, Night 2 and Night 5 suites, the town raid suites, the open
world suites that name the cast, `test-crew`, `test-crew-motion`, `test-onfoot-figures`, `test-scablands-drawn-feet`,
`test-repo-hygiene`, `test-review-evidence`, `test-feature-flags`, `test-preview-launcher` and `test-course-kit`.
`npm run build` passed, and the scenes `story-night-5`, `story-day-4` and `people-ground` passed.

## Round 2: the stop without a lunge (11 December)

The look judge held round 1 (`docs/board/looks/people-walk-natural/round-1-verdict.md`, c36b757ed on
c/look-verdicts): walking 4, setting off 4 and the stop 3, but 200 ms after the first stop Walker 2 (left, with the
bedroll) stood in a deep, wide split with the hips dropped, a fencer's lunge at 7.5 m. Wanted: no step at the stop
longer than the walker's own walking stride, and the hips not dropping.

**Why.** Each step lands where the body will be if it walks on. The body arrives wherever the step happens to be, and
in round 1 Walker 2 arrived with both feet planted a full stride apart (0.54 m) and the hips 8 cm down; the stop then
held that stance until the foot behind stepped up, after the walker's pause. Measured in node with the game's own walk
for all three Walkers on the stand: at the stop the feet stood 0.54, 0.61 and 0.54 m apart (walking steadily, 0.58,
0.61 and 0.63 at most), with the hips 8, 8 and 7 cm below standing for 0.1 s and 3 to 5 cm below for 0.4 s more.

**The change** (`src/world/story-people-view.js`, `ARRIVE` {strides 3, pass 0.775 of the cycle, longer 1.12,
tallest 0.82}, and `walkLeft`): over the last three strides of a walk the walker lengthens (by no more than 12 per
cent, and to no more than 0.82 of the height) or shortens the stride, within the stride's limits (0.67 to 0.93 of the
height), so the body arrives as one foot swings past the other. The plan is made against the person's own stride without its wander, so once found it holds to the end. A
person told to stand has no walk left.

**Measured after**, on the browser stand for every walker and both walks (hips above the lower foot, since the
stand's ground is not level): from the stop to 0.6 s after, the feet stand at most 0.04 to 0.13 m apart (before: up to
0.60 m) and the hips at most 0.5 cm below rest (before: up to 11 cm). In the last second before each stop the feet are
within 1.5 cm of the walker's widest while walking steadily. The pairs keep step at 0.41, 0.57 and -0.44 (round 1:
0.48, 0.5, -0.45). Sheet and table: `docs/board/looks/people-walk-natural/round-2.jpg` and `round-2-review.md`.

**First tries turned back.**
- Shorter steps as the person slows (down to 0.7 of the stride) and no landing past the end of the walk: the last
  stride fell to 0.55 to 0.64 of the height, below the motion check's 0.65.
- Fitting the arrival with strides up to the stride's upper limit put a hip at 31 degrees behind (the limit is 30):
  hence no more than 5 per cent longer.
- Planning over the last 2.2 strides only, against the stride with its wander: the wander moved the limit under the
  plan, the plan was dropped, and two walkers still arrived in mid-stride.
- Planning over four strides with strides at most 5 per cent longer: in node every walker arrived with the feet
  together, but on the browser stand Walker 4 still stopped with the feet 0.6 m apart and the hips 11 cm down; there
  was not room enough to fit the plan.
- Planning over five strides with strides up to 12 per cent longer: all six stops on the stand were right, but the
  plan reached back into the middle of the walk, and Walkers 2 and 5 kept step at 0.71 (round 1: 0.5).

**The stand** (`tools/scenarios/people-stand/walk-group.mjs`) records the hips' height in every frame, and the sheet
shows the stop a frame every 0.1 s from the first stop to 0.6 s for all three, in place of round 1's close-up row.

No number in any check changed in round 2.

**Checks for round 2** (11 December, on 25592b317, the lane with integration 059a14ad0 merged in): 57 of the 58
suites in `tools/run-tests.mjs` passed (the four guards, `test-story-people`, `test-people-motion`, `test-people-whole`,
`test-walk-solids`, `test-town-outposts-scene`, the Day, Night and open-world suites, hygiene, review evidence and
feature flags among them). `test-scablands-drawn-feet` failed once on its timing limit (twelve figures in 0.21 ms a
frame, against 0.15 ms) with four suites and other jobs running at once; run alone four times it took 0.05 to 0.06 ms
and passed. It times the drawn ground under the feet, which this card does not change. `npm run build` passed, and the
scenes story-night-5, story-day-4 and people-ground passed.
