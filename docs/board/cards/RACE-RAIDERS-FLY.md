# RACE-RAIDERS-FLY

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: combat, physics, effects), after RACE-RAIDERS-DOWN. Kyle, 29 November 2026 ("Over the top on
purpose", `docs/board/decisions.md`): "if you hit a person in the mad max, you could send them just flying off into the
distance. and if they had a rocket launcher shooting at you, maybe go flying far enough into the air and then explode into
fireworks." RACE-RAIDERS-DOWN makes a race camper stay down when run over or blown up; this card makes it funny. It
changes the released Wasteland races, so it keeps the lane tier, combat balance and one independent review.

## Design, settled by Claude before code

1. **Run over at speed:** a camp raider struck at 25 km/h or more is launched, not just flung: a long, high, spinning arc
   along the car's heading, comically far (about 40 to 80 m, more the faster the car), arms and legs flailing on the
   existing fighter figure, landing with a puff of dust and a bounce, then lying out for the race. A small "+STYLE" call
   and the existing knockdown score, counted once.
2. **Rocket raiders go up in fireworks:** a raider carrying a rocket launcher who is run over or blown up rockets
   straight up, trailing smoke, and at the top bursts into a fireworks shell (coloured stars that fall and fade), with a
   firework bang. Nothing of the raider falls back; he is out for the race. Code-drawn particles in the existing pooled
   bursts (`src/combat-scene.js`), made by the simulation and only read by the drawing.
   **Not all of them explode** (Kyle, 29 November: "maybe not all of them explode. some might just go flying. others
   might explode"). Each downed raider's ending is drawn from the seed: a raider with a rocket launcher bursts into
   fireworks about two times in three, any other raider about one time in four, and the rest just fly and land. The
   player never knows which it will be.
3. **The Scablands story raiders too** (Kyle, 29 November: when you chase the raiders away on Night 2 and run some down,
   "that'd be a perfect, absolutely perfect way to show the guy flying into the darkness and explode into a series of
   fireworks"). The same launch and the same mix of endings apply wherever the player's car downs a raider on foot in
   the story and the open land: the world jobs' run-over path (`src/arena/modes/world-job.js`, around line 1397), Night
   2's chase, the open land's raids and Home Ground's raids. At night the flight is longer, the raider sails off into the
   dark, and a fireworks ending is a **series** of three to five bursts, one after another, lighting the night. Make the
   launch and the fireworks one shared effect that each place calls, not a copy per mode. Each mode keeps its own rules
   for scoring and waves.
4. **No gore for people**, ever: no blood, no parts.
5. Repeatable from seed and inputs; the arc and the burst are simulation state, so replays show them the same.
6. Name the cues: `raider.launch` (a cartoon whoosh, from the existing library as an alias where one fits) and
   `raider.fireworks` (a firework bang and crackle).

## Checks

The ambusher card's headless check extended: a strike at 60 km/h launches the raider at least 40 m and he stays out; the
mix of endings follows the seed (rocket raiders about two in three, others about one in four, over many seeds); a
fireworks ending leaves nothing behind, and at night it is a series of three to five bursts; the same shared effect in a
race camp, a world job's run-over and a Home Ground raid; repeatable from the seed. Every suite
naming raiders or knockdowns, `node tools/combat-balance.mjs --check`, the replays (re-record a moved race fingerprint
with a one-line reason each), `test-p4-audio` or the cue check that applies, the lane tier and `npm run build`. One
sheet `docs/board/looks/race-raiders/round-1.jpg` with its note `round-1-review.md`: the launch arc in three frames and
the fireworks at the top, by day and at dusk, and a night run-over in the Scablands with its series of bursts. Claude drives a race by hand.

## Claude answers

## Builder notes

- Switch: `raider-flight`, on for this released-behaviour card; off keeps the previous short camp fall.
- Shared effect: `src/raider-flight.js`; hooks in raiders, world-job, road-riders and the Home Ground adapter. No shared core file changed.
- Detached figures preserve mode-owned actor coordinates, score and waves. Camps currently shoot crossbows; an explicit `weapon: 'rpg'` identifies a rocket carrier.
- Checks named before the look run: `test-race-raiders-fly`, `test-race-raiders-down`, `test-p4-audio`; `raider-flight` is the one memory-only browser look scenario. The card's wider suites, balance, replays, lane and build still apply.
- Independent review found three faults, now fixed and checked: resting figures crowded live raiders; reinforcements inherited old flight state; repeated held animation frames lost limb poses.
- Changed assertions for Claude's rule 18 review: DOWN now follows the detached figure through its longer flight and landing (distance raised from 3 m to 40 m), and checks launch plus landing cues. The audio test pins the two new cues separately and retains the old bank fingerprint.
- The switch inventory now names `raider-flight: on` and raises the exact count from 68 to 69; no old state check is removed. This also repairs the course-kit fixture that runs the same inventory.
- Independent code review approved through `a44d4b701`, including the later missing-particle-pool guard and shared radial textures. No code blocker remains.
- The final memory-only look passed at `a44d4b701`: twelve High screenshots, zero warnings or errors; sheet and builder note in `docs/board/looks/race-raiders/`. Claude's art verdict, hand drive and written assertion review remain due.
