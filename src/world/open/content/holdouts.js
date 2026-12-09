// RADIO-HOLDOUT-RULE: the hold-out's tables (docs/story/the-radio.md, section 5; the card's Design section).
// The rule is src/world/open/holdout-rule.js. Nothing here is saved, and nothing in the game calls it yet: its first
// caller, RADIO-HOLDOUT-HOME, checks the `scablands-radio` flag.
import {HOME_RAID} from './home-ground.js';
import {FOOT_FIGHT_RULE} from '../../jobs/foot-fight-rule.js';
import {RIDER_RULE} from '../../jobs/rider-rule.js';

const freeze = value => Object.freeze(value);

// Distances are measured from the heart's edge, so a big heart and a small one keep the same fight.
export const HOLDOUT = freeze({
  tick: 1 / 30,
  hornLead: 3,             // seconds from the horn to the first rider setting off
  spreadSeconds: 20,       // a wave's riders set off evenly over this long
  startMetres: 80,         // where an approach starts
  goneMetres: 60,          // a rider leaving and this far off is out of the fight
  leavingSeconds: 20,      // a rider who has been leaving this long is out of it too, wherever he is
  breathSeconds: 10,
  shortestWave: 40,        // the breath never starts sooner than this after the horn
  longestWave: 68,         // the next horn sounds this long after the last, broken or not
  waitMetres: 30,          // Ash riders keep this far out while a lamp burns
  waitSeconds: 30,         // and wait no longer than this
  contactMetres: 1.5,      // a car's ram lands this close to the heart
  backOffMetres: 12,
  backOffMps: 3,           // Home Ground's raid backs a rammer off at this pace
  grabSeconds: 2,
  crateShare: .06,         // a crate that gets away costs this share of the bar: the card's 30 of 500
  // The heart's bar: the card's 500, 450 and 400, scaled by the measurement (tools/test-radio-holdout.mjs) until the
  // child's-aim player won Easy about six times in ten.
  bar: freeze({easy: 1300, medium: 1170, hard: 1040}),
  // A rider turns for home when his health falls to this share: Home Ground's raid shares (Easy after losing a fifth).
  retreat: freeze({easy: HOME_RAID.easy.retreatHealth, medium: HOME_RAID.medium.retreatHealth,
    hard: HOME_RAID.hard.retreatHealth}),
  mend: freeze({reach: 3.5, perSecond: 30 / 3}),   // a fence panel: 3 s of hammering for 30 of the heart
  knockoutMetres: 12,
  shove: freeze({carMetres: 25, contactMetres: 3.5, pinMetres: 6, perSecond: 8, mps: 2.5, giveUpSeconds: 8}),
  friendsCrate: freeze({metres: 6, below: .5, favourKm: 1.5, spread: 1.5}),
  pickReach: freeze({car: 3, foot: 1.5}),
  most: 3,
  spikesChance: 1 / 3,
});

const raid = difficulty => HOME_RAID[difficulty] ?? HOME_RAID.medium;
const ashArmour = difficulty => (RIDER_RULE.difficulty[difficulty] ?? RIDER_RULE.difficulty.medium).armor;
const foot = kind => FOOT_FIGHT_RULE.kinds[kind];

// body: 'car' or 'foot'. does: what he does at the heart. drops: what his wreck leaves on the ground.
// Car health comes from Home Ground's raid (Road Rats and water men) and the riders' armour (Ash cars, 100 each as
// the Everburn's riders). The heaviest machines carry twice a buggy's.
export const HOLDOUT_RIDERS = freeze({
  bike: freeze({body: 'car', look: null, mps: HOME_RAID.bikeMps, health: d => raid(d).bikeHealth, does: 'grab',
    drops: freeze([]), spikes: true}),
  buggy: freeze({body: 'car', look: null, mps: HOME_RAID.buggyMps, health: d => raid(d).buggyHealth, does: 'ram',
    ram: 25, drops: freeze(['plate'])}),
  lug: freeze({body: 'car', look: null, mps: HOME_RAID.buggyMps, health: d => raid(d).buggyHealth, does: 'ram',
    ram: 25, drops: freeze(['plate']), name: 'Lug'}),
  'ram-truck': freeze({body: 'car', look: 'rats-flatbed', mps: HOME_RAID.bikeMps, health: d => raid(d).buggyHealth * 2,
    does: 'ram', ram: 60, drops: freeze(['plate', 'rockets'])}),
  wrecker: freeze({body: 'foot', foot: 'wrecker', mps: foot('wrecker').pace, health: () => foot('wrecker').health,
    does: 'pry', drops: freeze([])}),
  'ash-rider': freeze({body: 'car', look: 'ash-raider-buggy', mps: HOME_RAID.buggyMps, health: d => 100 * ashArmour(d),
    does: 'ram', ram: 25, lamps: true, drops: freeze(['plate'])}),
  'ember-hauler': freeze({body: 'car', look: 'ash-ember-hauler', mps: HOME_RAID.bikeMps, health: d => 200 * ashArmour(d),
    does: 'ram', ram: 60, lamps: true, drops: freeze(['plate'])}),
  'ash-smotherer': freeze({body: 'foot', foot: 'ash-smotherer', mps: foot('ash-smotherer').pace,
    health: () => foot('ash-smotherer').health, does: 'pry', smothers: true, drops: freeze(['oil'])}),
  clinker: freeze({body: 'foot', foot: 'ash-smotherer', mps: foot('ash-smotherer').pace,
    health: () => foot('ash-smotherer').health, does: 'pry', smothers: true, drops: freeze(['oil']), name: 'Clinker'}),
  'ash-thrower': freeze({body: 'foot', foot: 'ash-thrower', mps: foot('ash-thrower').pace,
    health: () => foot('ash-thrower').health, does: 'throw', lamps: true, drops: freeze(['oil'])}),
  'water-pickup': freeze({body: 'car', look: null, mps: HOME_RAID.buggyMps, health: d => raid(d).buggyHealth,
    does: 'shove', ram: 15, drops: freeze(['plate'])}),
  'miss-pell': freeze({body: 'car', look: null, mps: HOME_RAID.buggyMps, health: d => raid(d).buggyHealth,
    does: 'shove', ram: 15, drops: freeze(['plate']), name: 'Miss Pell'}),
  'fuel-bowser': freeze({body: 'car', look: 'town-fuel-bowser', mps: HOME_RAID.bikeMps, health: d => raid(d).buggyHealth * 2,
    does: 'shove', ram: 30, drops: freeze(['plate'])}),
});

const w = (...parts) => freeze(parts.flatMap(([count, kind]) => Array(count).fill(kind)));

// Each wave is larger than the one before. The last is the last push: the group's heaviest machine and its named rider.
export const HOLDOUT_GROUPS = freeze({
  'road-rats': freeze({name: 'the Road Rats', heaviest: 'ram-truck', named: 'lug', waves: freeze({
    easy: freeze([w([2, 'bike']), w([2, 'bike'], [1, 'buggy']), w([2, 'bike'], [1, 'buggy'], [2, 'wrecker']),
      w([3, 'bike'], [1, 'lug'], [1, 'ram-truck'], [2, 'wrecker'])]),
    medium: freeze([w([2, 'bike']), w([2, 'bike'], [1, 'buggy']), w([2, 'bike'], [1, 'buggy'], [2, 'wrecker']),
      w([3, 'bike'], [1, 'buggy'], [2, 'wrecker']), w([3, 'bike'], [1, 'lug'], [1, 'ram-truck'], [3, 'wrecker'])]),
    hard: freeze([w([2, 'bike'], [1, 'buggy']), w([3, 'bike'], [1, 'buggy']), w([2, 'bike'], [1, 'buggy'], [2, 'wrecker']),
      w([3, 'bike'], [2, 'buggy'], [2, 'wrecker']), w([3, 'bike'], [2, 'buggy'], [3, 'wrecker']),
      w([4, 'bike'], [1, 'buggy'], [1, 'lug'], [1, 'ram-truck'], [3, 'wrecker'])]),
  })}),
  'ash-men': freeze({name: 'the Ash Men', heaviest: 'ember-hauler', named: 'clinker', waves: freeze({
    easy: freeze([w([2, 'ash-smotherer']), w([2, 'ash-smotherer'], [1, 'ash-rider']),
      w([2, 'ash-smotherer'], [1, 'ash-thrower'], [2, 'ash-rider']),
      w([2, 'ash-smotherer'], [2, 'ash-thrower'], [1, 'ash-rider'], [1, 'ember-hauler'], [1, 'clinker'])]),
    medium: freeze([w([2, 'ash-smotherer']), w([2, 'ash-smotherer'], [1, 'ash-rider']),
      w([2, 'ash-smotherer'], [1, 'ash-thrower'], [2, 'ash-rider']),
      w([2, 'ash-smotherer'], [2, 'ash-thrower'], [2, 'ash-rider']),
      w([2, 'ash-smotherer'], [2, 'ash-thrower'], [2, 'ash-rider'], [1, 'ember-hauler'], [1, 'clinker'])]),
    hard: freeze([w([2, 'ash-smotherer'], [1, 'ash-rider']), w([2, 'ash-smotherer'], [1, 'ash-thrower'], [1, 'ash-rider']),
      w([2, 'ash-smotherer'], [1, 'ash-thrower'], [2, 'ash-rider']),
      w([3, 'ash-smotherer'], [2, 'ash-thrower'], [2, 'ash-rider']),
      w([3, 'ash-smotherer'], [2, 'ash-thrower'], [3, 'ash-rider']),
      w([3, 'ash-smotherer'], [2, 'ash-thrower'], [3, 'ash-rider'], [1, 'ember-hauler'], [1, 'clinker'])]),
  })}),
  'water-men': freeze({name: 'the water men', heaviest: 'fuel-bowser', named: 'miss-pell', waves: freeze({
    easy: freeze([w([2, 'water-pickup']), w([3, 'water-pickup']), w([5, 'water-pickup']),
      w([5, 'water-pickup'], [1, 'fuel-bowser'], [1, 'miss-pell'])]),
    medium: freeze([w([2, 'water-pickup']), w([3, 'water-pickup']), w([5, 'water-pickup']), w([6, 'water-pickup']),
      w([6, 'water-pickup'], [1, 'fuel-bowser'], [1, 'miss-pell'])]),
    hard: freeze([w([3, 'water-pickup']), w([4, 'water-pickup']), w([5, 'water-pickup']), w([7, 'water-pickup']),
      w([8, 'water-pickup']), w([8, 'water-pickup'], [1, 'fuel-bowser'], [1, 'miss-pell'])]),
  })}),
});

// Miss Pell reads one card before each of the water men's waves, in order.
export const MISS_PELL_CARDS = freeze([
  'The company regrets any damage that may shortly occur.',
  'This property is in breach of the company\'s terms, and the company will now remove the breach.',
  'Please stand clear of the vehicles. The company accepts no blame for anyone who does not.',
  'The company thanks you for your patience while it settles this account.',
  'Any complaint must be made in writing, to an office the company does not have.',
  'This is the company\'s final notice, and Mrs Vane has signed it herself.',
]);

// taken: 'car', 'foot' or 'either'. third: the over-the-top moment the third of a kind sets.
export const HOLDOUT_PICKUPS = freeze({
  plate: freeze({taken: 'car', third: 'tinCan'}),
  spikes: freeze({taken: 'car', third: 'hedgehog'}),
  rockets: freeze({taken: 'either', third: 'fireworks'}),
  pie: freeze({taken: 'foot', third: 'fullOfPie'}),
  oil: freeze({taken: 'foot', third: 'torch'}),
  whistle: freeze({taken: 'either', third: null, most: 1}),
});

export const HOLDOUT_CUES = freeze({
  horn: 'radio.holdout.horn',
  broken: 'radio.holdout.wave.broken',
  pickup: 'radio.holdout.pickup',
  third: 'radio.holdout.third',
  won: 'radio.holdout.won',
  lost: 'radio.holdout.lost',
});

// The measurement's place and the tests': a heart on open ground with two approaches and three lamps.
export const HOLDOUT_TEST_PLACE = freeze({
  heart: freeze({x: 0, z: 0, radius: 2.5}),
  approaches: freeze([freeze({id: 'north', yaw: 0}), freeze({id: 'east', yaw: Math.PI / 2})]),
  lamps: freeze([freeze({x: 0, z: 9}), freeze({x: 7.8, z: -4.5}), freeze({x: -7.8, z: -4.5})]),
});
