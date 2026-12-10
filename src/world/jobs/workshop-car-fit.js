// WASTE-CARS-IN-CHASES (docs/board/cards/WASTE-CARS-IN-CHASES.md, "Claude answers"): which story jobs the Workshop's cars may
// drive, and the plain sentence a job says before it starts when the player has chosen one for a chase.
//
// A chase is a story job the player wins by catching, keeping up with or getting away from something that moves. Each row below
// names the story jobs that hold one, what moves, the ground it runs on, and how fast it goes on each difficulty, read from the
// job's own numbers so that a later tuning moves the ruling with it. A Workshop car's pace on that ground is the speed the
// Scablands lets it reach there (src/sim-driving.js: the floor's share of its top speed, then the ground's share).
//   - Slower than what it chases, or no faster: the job is refused, and the sentence says why and what to do.
//   - Faster, but by less than a quarter: the job warns first. Choosing the same job again in the same car goes anyway.
//   - A quarter faster or more, or a job with no chase: the car may drive it, and nothing stops the start.
// Jobs whose pace follows the player's own car (the outrun missions cap their riders at the car's rough-ground speed, the Salt
// Mile's rival runs at a share of the car's own top speed) and jobs where what moves is slower than walking pace for a truck (an
// escort's Big Bess, the train at the Coupling) need no row. Only the Workshop's cars are judged here: every other car keeps the
// floor tools/test-old-smoke.mjs sets. Pure: no DOM, no Three.js, nothing from src/app.js.
import {WORKSHOP_CARS} from '../../vehicles/content/workshop-cars.js';
import {arenaFloorSpeed} from '../../arena/venues.js';
import {SCABLANDS_LAYOUT} from '../scablands.js';
import {DRIVE} from '../scablands-regions.js';
import {NIGHT_1_ROAD_RISK} from './night-1-rule.js';
import {DAY_3_SCOUT} from './day-3-scout.js';
import {FIELD_BATTLE} from './gas-run.js';
import {muleChaseJob} from '../open/content/home-mule-jobs.js';

export const MPS_PER_MPH = .44704;
// The share a car must be faster than what it chases before the job lets it go without a word.
export const CHASE_HEADROOM = 1.25;
const GROUND_WORDS = Object.freeze({road: 'on the road', flats: 'on the open flats'});
const DIFFICULTY_NAMES = Object.freeze({easy: 'Easy', medium: 'Medium', hard: 'Hard'});

// `who` is what moves, `goes` how it moves, `win` what the car must do to it, all words the sentence uses as they stand.
// `paceMps(difficulty)` is its fastest pace in metres a second.
export const STORY_CHASES = Object.freeze([
  Object.freeze({id: 'night-1-pursuit', jobs: Object.freeze(['story-night-1']), ground: 'road',
    who: 'the riders on the East Road', goes: 'ride at up to', win: 'get away from them',
    paceMps: difficulty => NIGHT_1_ROAD_RISK.pursuit.mph[difficulty] * MPS_PER_MPH}),
  Object.freeze({id: 'scout', jobs: Object.freeze(['story-day-3', 'story-day-4']), ground: 'flats',
    who: "Old Smoke's scout", goes: 'rides at up to', win: 'catch him',
    paceMps: difficulty => (difficulty === 'easy' ? DAY_3_SCOUT.easySpeedKmh : DAY_3_SCOUT.speedKmh) / 3.6}),
  Object.freeze({id: 'furnace-battle', jobs: Object.freeze(['gas-run-boneyard-battle']), ground: 'road',
    who: "Old Smoke's furnace", goes: 'rolls at up to', win: 'keep up with it',
    paceMps: difficulty => FIELD_BATTLE.furnace.catchUpSpeed[difficulty]}),
  Object.freeze({id: 'iron-mule', jobs: Object.freeze(['open-roam']), ground: 'flats',
    who: 'the Iron Mule before the bridge', goes: 'runs at', win: 'catch it',
    paceMps: () => muleChaseJob().steps[0].targetSpeed}),
]);

const difficultyOf = value => Object.hasOwn(DIFFICULTY_NAMES, value) ? value : 'medium';
const mph = mps => Math.round(mps / MPS_PER_MPH);

/** The fastest a car's spec reaches on one ground of the Scablands, in metres a second. */
export function scablandsPaceMps(spec, ground) {
  const top = spec.topSpeed;
  return Math.min(top, arenaFloorSpeed(SCABLANDS_LAYOUT, top) * DRIVE[ground].top) * MPS_PER_MPH;
}

/** How one car meets one chase on one difficulty: {chase, carMps, targetMps, share, verdict}. */
export function chaseFit(chase, spec, difficulty) {
  const level = difficultyOf(difficulty);
  const carMps = scablandsPaceMps(spec, chase.ground), targetMps = chase.paceMps(level), share = carMps / targetMps;
  return {chase, difficulty: level, carMps, targetMps, share,
    verdict: share <= 1 ? 'refuse' : share < CHASE_HEADROOM ? 'warn' : 'suits'};
}

function sentence(name, fit) {
  const {chase, difficulty, carMps, targetMps, verdict} = fit;
  const facts = `The ${name} can do ${mph(carMps)} mph ${GROUND_WORDS[chase.ground]}, and ${chase.who} ${chase.goes} ${mph(targetMps)} mph` +
    ` on ${DIFFICULTY_NAMES[difficulty]}`;
  if (verdict === 'refuse') return `${facts}, so the ${name} can never ${chase.win}. Choose a faster car in the garage for this job.`;
  if (verdict === 'warn') return `${facts}, so it will be very hard to ${chase.win}. Choose this job again to go in the ${name} anyway,` +
    ' or choose a faster car in the garage.';
  return `The ${name} is fast enough to ${chase.win} on ${DIFFICULTY_NAMES[difficulty]}.`;
}

/**
 * What a job says about the car chosen for it, before it starts. Returns null for a car that is not one of the Workshop's, and
 * otherwise {verdict: 'suits' | 'warn' | 'refuse', sentence, chase}, judged by the slowest-to-win chase the job holds (chase is
 * null for a job with nothing to catch).
 */
export function workshopCarFit(jobId, carId, difficulty) {
  const car = Object.hasOwn(WORKSHOP_CARS, carId) ? WORKSHOP_CARS[carId] : null;
  if (!car) return null;
  const fits = STORY_CHASES.filter(chase => chase.jobs.includes(jobId)).map(chase => chaseFit(chase, car.spec, difficulty));
  if (!fits.length) return {verdict: 'suits', chase: null,
    sentence: `The ${car.name} can drive this job, because there is nothing on it to catch or get away from.`};
  const worst = fits.reduce((slowest, fit) => fit.share < slowest.share ? fit : slowest);
  return {verdict: worst.verdict, chase: worst.chase.id, sentence: sentence(car.name, worst)};
}
