// WASTE-CARS-IN-CHASES: every story chase refuses or warns, before it starts, for a Workshop car too slow to win it, and says so
// in a plain sentence (docs/board/cards/WASTE-CARS-IN-CHASES.md, "Claude answers"). Memory-only storage throughout.
import assert from 'node:assert/strict';
import {WORKSHOP_CARS} from '../src/vehicles/content/workshop-cars.js';
import {SCABLANDS_LAYOUT} from '../src/world/scablands.js';
import {DRIVE} from '../src/world/scablands-regions.js';
import {OLD_SMOKE} from '../src/world/jobs/old-smoke.js';
import {CHAPTERS} from '../src/story/chapters.js';
import {fieldBattleJob} from '../src/world/jobs/gas-run.js';
import {OPEN_ROAM_ID} from '../src/world/open/roam-job.js';
import {CHASE_HEADROOM, MPS_PER_MPH, STORY_CHASES, chaseFit, workshopCarFit} from '../src/world/jobs/workshop-car-fit.js';

const values = new Map();
globalThis.localStorage = {
  getItem: key => values.get(String(key)) ?? null,
  setItem: (key, value) => values.set(String(key), String(value)),
  removeItem: key => values.delete(String(key)),
};
globalThis.cancelAnimationFrame ??= () => {};
const {App} = await import('../src/app.js');
const {createFeatureFlags} = await import('../src/feature-flags.js');
const {arenaResultsScreen} = await import('../src/screen-arena.js');

const DIFFICULTIES = ['easy', 'medium', 'hard'], CARS = Object.keys(WORKSHOP_CARS);
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };

// The pace a car reaches on a ground, worked out here from the Scablands floor's own numbers (src/sim-driving.js), not read
// back from the rule under test.
const paceOn = (spec, ground) => Math.min(spec.topSpeed, Math.min(spec.topSpeed, SCABLANDS_LAYOUT.floorSpeedMph *
  (spec.topSpeed / SCABLANDS_LAYOUT.floorSpeedReferenceMph) ** SCABLANDS_LAYOUT.floorSpeedExponent) * DRIVE[ground].top) * MPS_PER_MPH;

// ---- 1. Every chase row names jobs the game starts ------------------------------------------------------------------------
{
  const startable = new Set([...CHAPTERS.map(row => row.id), fieldBattleJob({runs: 0, difficulty: 'medium'}).id, OPEN_ROAM_ID]);
  for (const chase of STORY_CHASES) for (const id of chase.jobs)
    check(startable.has(id), `${chase.id}: ${id} is a job the game starts`);
  check(new Set(STORY_CHASES.map(chase => chase.id)).size === STORY_CHASES.length, 'each chase has its own id');
}

// ---- 2. Every chase refuses or warns for a Workshop car too slow to win it, on every difficulty -----------------------------
for (const chase of STORY_CHASES) for (const id of CARS) for (const difficulty of DIFFICULTIES) {
  const car = WORKSHOP_CARS[id], carMps = paceOn(car.spec, chase.ground), targetMps = chase.paceMps(difficulty);
  const label = `${chase.id}, ${car.name}, ${difficulty}`;
  check(Number.isFinite(targetMps) && targetMps > 0, `${label}: the chase has a pace`);
  const expected = carMps <= targetMps ? 'refuse' : carMps < targetMps * CHASE_HEADROOM ? 'warn' : 'suits';
  for (const job of chase.jobs) {
    const fit = workshopCarFit(job, id, difficulty);
    // A job with two chases is judged by the harder one, so it is never kinder than this one.
    const order = {refuse: 0, warn: 1, suits: 2};
    check(order[fit.verdict] <= order[expected], `${label} on ${job}: ${fit.verdict}, expected at most ${expected}`);
    if (carMps <= targetMps) check(fit.verdict === 'refuse', `${label} on ${job}: a car no faster than what it chases is refused`);
    else if (carMps < targetMps * CHASE_HEADROOM) check(fit.verdict !== 'suits', `${label} on ${job}: a car only just faster is warned`);
    if (fit.verdict !== 'suits') {
      check(fit.sentence.includes(`The ${car.name} can do ${Math.round(carMps / MPS_PER_MPH)} mph`), `${label}: the sentence says the car's speed`);
      check(fit.sentence.includes(`${Math.round(targetMps / MPS_PER_MPH)} mph`), `${label}: and the speed of what it chases`);
      check(/faster car in the garage\.$/.test(fit.sentence), `${label}: and what to do instead`);
    }
  }
}

// ---- 3. A car that can never win is refused: Old Smoke's bolt, from the retired Everburn chase, against the trucks -----------
{
  const bolt = {id: 'old-smoke-bolt', jobs: [], ground: 'road', who: 'Old Smoke', goes: 'bolts at', win: 'catch him',
    paceMps: difficulty => OLD_SMOKE.boltSpeed[difficulty]};
  for (const difficulty of DIFFICULTIES) {
    check(chaseFit(bolt, WORKSHOP_CARS.bully.spec, difficulty).verdict === 'refuse', `${difficulty}: a 65 mph Bully cannot catch Old Smoke's bolt`);
    check(chaseFit(bolt, WORKSHOP_CARS.longhaul.spec, difficulty).verdict !== 'suits', `${difficulty}: the Longhaul is not let go without a word`);
  }
  check(chaseFit(bolt, WORKSHOP_CARS.longhaul.spec, 'medium').verdict === 'refuse', 'Medium: the Longhaul cannot catch the 45 m/s bolt either');
}

// ---- 4. The card's rulings for the two trucks --------------------------------------------------------------------------------
{
  const jobs = [...new Set(STORY_CHASES.flatMap(chase => chase.jobs))];
  for (const job of jobs) for (const difficulty of DIFFICULTIES)
    check(workshopCarFit(job, 'longhaul', difficulty).verdict === 'suits', `the Longhaul may drive ${job} on ${difficulty}`);
  for (const job of jobs) check(workshopCarFit(job, 'bully', 'easy').verdict === 'suits', `the Bully may drive ${job} on Easy`);
  for (const job of ['story-night-1', 'story-day-3', 'story-day-4']) for (const difficulty of ['medium', 'hard'])
    check(workshopCarFit(job, 'bully', difficulty).verdict === 'warn', `the Bully is warned before ${job} on ${difficulty}`);
  for (const job of ['gas-run-boneyard-battle', OPEN_ROAM_ID]) for (const difficulty of DIFFICULTIES)
    check(workshopCarFit(job, 'bully', difficulty).verdict === 'suits', `the Bully may drive ${job} on ${difficulty}`);
  // Hauls, the tow, the fence run, the Bowl and every other job with nothing to catch.
  for (const job of ['story-night-2', 'story-night-5', 'gas-run-long', 'gas-run-boneyard', 'far-side-visit']) for (const id of CARS) {
    const fit = workshopCarFit(job, id, 'hard');
    check(fit.verdict === 'suits' && fit.chase === null, `${id} may drive ${job}, which has no chase`);
    check(/^The \w+ can drive this job, because there is nothing on it to catch or get away from\.$/.test(fit.sentence), `${id} on ${job}: a whole sentence`);
  }
  check(workshopCarFit('story-night-1', 'titan_monster', 'hard') === null, 'a garage car is not judged here');
  check(workshopCarFit('story-night-1', 'nobody', 'hard') === null, 'nor an unknown car');
  check(workshopCarFit('story-night-1', 'bully', 'unknown').verdict === 'warn', 'an unknown difficulty is read as Medium');
  for (const id of CARS) for (const difficulty of DIFFICULTIES) for (const job of jobs) {
    const {sentence} = workshopCarFit(job, id, difficulty);
    check(!/[—–]/.test(sentence) && /^[A-Z].*\.$/.test(sentence), `${id} on ${job}, ${difficulty}: plain whole sentences, no dashes`);
  }
}

// ---- 5. Through the App: the chosen Bully is warned before Night 1 on Hard, and goes when the job is chosen again ------------
function startApp(car, difficulty, overrides = {}) {
  values.clear();
  const app = new App(); app.audio.unlock = () => {};
  app.duel.featureFlags = createFeatureFlags({storage: null, overrides: {'hidden-road': true, 'scablands-runs': true,
    'wasteland-town': true, 'story-choices': true, 'wasteland-cars': true, ...overrides}});
  app.profile = {...app.profile, unlockedCars: [...app.profile.unlockedCars, car],
    wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}};
  assert.equal(app._saveProfile(), true);
  const state = app.duel.state; state.status = 'exploring'; state.playerId = app.player.id;
  state.hiddenRoadJourney = {id: 'test-yard', phase: 'arrived', departed: true}; state.wastelandGateDiscovered = true;
  app.menuCar = car; app.cpuDifficulty = difficulty;
  assert.equal(app.isYardHomeActive(), true, 'fixture is the real arrived yard');
  return app;
}
{
  const app = startApp('bully', 'hard'), before = [...values.entries()].sort().join('\n');
  check(app.startChapter('story-night-1') === false, 'the Bully does not start Night 1 on Hard straight away');
  check(app.jobCarMessage === workshopCarFit('story-night-1', 'bully', 'hard').sentence, 'the yard has the sentence to say');
  check(app.duel.state.arena?.mode !== 'world-job', 'no job has begun');
  check([...values.entries()].sort().join('\n') === before, 'the warning writes nothing to the save');
  check(app.startChapter('story-night-1') === true, 'chosen again, Night 1 starts in the Bully');
  check(app.duel.state.car === 'bully' && app.jobCarMessage === '', 'in the Bully, with nothing left to say');
}
{
  const app = startApp('bully', 'easy');
  check(app.startChapter('story-night-1') === true && app.duel.state.car === 'bully', 'on Easy the Bully starts Night 1 at once');
}
{
  const app = startApp('longhaul', 'hard');
  check(app.startChapter('story-night-1') === true && app.duel.state.car === 'longhaul', 'the Longhaul starts Night 1 on Hard at once');
}
{
  const app = startApp('bully', 'hard', {'wasteland-cars': false});
  check(app.startChapter('story-night-1') === false && app.duel.state.arena?.mode !== 'world-job' && app.jobCarMessage === '',
    'with the switch off a Workshop car goes out on no job, as before this card, and this card says nothing');
}

// ---- 6. Arriving at a chapter in a Workshop car, the results screen says it before BEGIN THE CHAPTER --------------------------
{
  const screen = (car, difficulty) => arenaResultsScreen({car, cpuDifficulty: difficulty, arena: {mode: 'world-job',
    worldJob: {definition: {id: OPEN_ROAM_ID}}, result: {winnerId: 'player', openExit: {to: 'story-chapter', id: 'story-day-3'}}}},
  {metric: () => '', action: (label, verb) => `[${label}:${verb}]`, escapeHTML: text => String(text)});
  const warned = screen('bully', 'hard');
  check(warned.description.endsWith(workshopCarFit('story-day-3', 'bully', 'hard').sentence), 'the arrival says the warning');
  check(warned.actions.includes('[BEGIN THE CHAPTER:world-job-retry]'), 'and the chapter can still begin');
  check(!screen('longhaul', 'hard').description.includes('Longhaul'), 'a car that suits the chase is not talked about');
  check(!screen('titan_monster', 'hard').description.includes('mph'), 'nor is a garage car');
}

console.log(`Workshop cars in chases: ${checks} checks passed across ${STORY_CHASES.length} chases and ${CARS.length} Workshop cars.`);
