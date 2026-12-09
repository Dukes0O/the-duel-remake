// RADIO-HOLDOUT-RULE: the hold-out's rule and tables, without drawing (docs/board/cards/RADIO-HOLDOUT-RULE.md).
// The waves, the breath, the riders of three groups, the lamps, the shove, mending, the pick-ups, the friends' crate,
// the whistle, the end, the sounds, and the measurement: a scripted player with a child's aim plays one Road Rats
// hold-out on seeds 1 to 100 a difficulty, and Easy must be won 55 to 70 times. Memory only: nothing is saved.
// `node tools/test-radio-holdout.mjs --all-groups` also prints the same player against the Ash Men and the water men.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {createHoldout, stepHoldout, holdoutPowers, holdoutStatus, holdoutDraw, fromHeart, HOLDOUT_PICKUP_KINDS}
  from '../src/world/open/holdout-rule.js';
import {HOLDOUT, HOLDOUT_RIDERS, HOLDOUT_GROUPS, HOLDOUT_PICKUPS, HOLDOUT_CUES, MISS_PELL_CARDS, HOLDOUT_TEST_PLACE}
  from '../src/world/open/content/holdouts.js';
import {FOOT_FIGHT_RULE} from '../src/world/jobs/foot-fight-rule.js';
import {HOME_RAID} from '../src/world/open/content/home-ground.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {RADIO_HOLDOUT_RULE_SOUNDS} from '../src/world/radio/sounds/radio-holdout-rule.js';
import * as RADIO_SOUNDS from '../src/world/radio/sounds/index.js';

let checks = 0;
const ok = (value, label) => { assert.ok(value, label); checks++; };
const same = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const near = (actual, expected, within, label) => { assert.ok(Math.abs(actual - expected) <= within,
  `${label}: ${actual} is not within ${within} of ${expected}`); checks++; };

const DT = 1 / 30, place = HOLDOUT_TEST_PLACE, R = place.heart.radius;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const fresh = (group = 'road-rats', difficulty = 'easy', seed = 11) =>
  createHoldout({seed, group, difficulty, place, id: 'test'});
const FAR = Object.freeze({car: {x: 0, z: -300}});
const live = h => h.riders.filter(rider => rider.gone === null && h.seconds + 1e-6 >= rider.setOff);
// Steps in thirtieths for `seconds`, or until `until(h)` or the end. `view` may be a function of the hold-out.
function run(h, view, seconds, until = () => false) {
  const events = [];
  for (let n = 0; n < Math.round(seconds * 30) && !h.outcome && !until(h); n++) {
    const step = stepHoldout(h, typeof view === 'function' ? view(h) : view, DT);
    h = step.holdout;
    for (const event of step.events) events.push({...event, when: h.seconds});
  }
  return {h, events};
}
const wreckAll = h => ({...FAR, hits: live(h).map(rider => ({id: rider.id, damage: 1e6}))});
const frozen = (from) => from;   // view.move: nobody moves
const lift = (h, changes) => ({...h, ...changes});

// ---- The tables -----------------------------------------------------------------------------------------------------
const CARD_COUNTS = {easy: [2, 3, 5, 7], medium: [2, 3, 5, 6, 8], hard: [3, 4, 5, 7, 8, 10]};
for (const [group, table] of Object.entries(HOLDOUT_GROUPS)) {
  for (const [difficulty, waves] of Object.entries(table.waves)) {
    same(waves.map(wave => wave.length), CARD_COUNTS[difficulty], `${group} ${difficulty} has the card's riders a wave`);
    ok(waves.every((wave, k) => k === 0 || wave.length > waves[k - 1].length),
      `${group} ${difficulty}: each wave is larger than the one before`);
    const last = waves.at(-1);
    ok(last.includes(table.heaviest) && last.includes(table.named),
      `${group} ${difficulty}: the last push brings ${table.heaviest} and ${HOLDOUT_RIDERS[table.named].name}`);
    ok(waves.slice(0, -1).every(wave => !wave.includes(table.named) && !wave.includes(table.heaviest)),
      `${group} ${difficulty}: the named rider and the heaviest machine come only in the last push`);
    ok(waves.flat().every(kind => HOLDOUT_RIDERS[kind]), `${group} ${difficulty}: every rider is in the riders' table`);
  }
}
for (const [kind, row] of Object.entries(HOLDOUT_RIDERS)) {
  ok(row.drops.every(drop => HOLDOUT_PICKUPS[drop]), `${kind}'s drops are pick-ups`);
  ok(row.body === 'car' || FOOT_FIGHT_RULE.kinds[row.foot], `${kind} on foot is a row of the foot fight's table`);
}
same(HOLDOUT_RIDERS.bike.health('easy'), HOME_RAID.easy.bikeHealth, 'a Rats bike has Home Ground\'s raid health');
same(HOLDOUT_RIDERS.buggy.mps, HOME_RAID.buggyMps, 'a Rats buggy has the raid\'s pace');
same(HOLDOUT_RIDERS['ash-rider'].health('hard'), 100 * 1.9, 'an Ash rider carries the riders\' Hard armour');
same(HOLDOUT_RIDERS['ram-truck'].look, 'rats-flatbed', 'the ram truck is drawn as the Rats\' flatbed');
same(HOLDOUT_RIDERS['fuel-bowser'].look, 'town-fuel-bowser', 'the water men bring the fuel bowser');
same(HOLDOUT_RIDERS['ember-hauler'].look, 'ash-ember-hauler', 'the Ash Men bring the ember hauler');
same([HOLDOUT_RIDERS.lug.name, HOLDOUT_RIDERS.clinker.name, HOLDOUT_RIDERS['miss-pell'].name], ['Lug', 'Clinker', 'Miss Pell'],
  'the named riders');
// The foot fight's table gains the wrecker, and no row that was there changes.
same({...FOOT_FIGHT_RULE.kinds.wrecker}, {pace: 3.2, health: 60, reach: 1.2, damage: 20, throws: null},
  'the wrecker walks 3.2 m/s, has 60 health and strikes for 20 at 1.2 m');
const sack = {reach: 8, damage: 24, flightSeconds: 1, radius: 1.4, cooldown: 3.2};
same(JSON.parse(JSON.stringify(FOOT_FIGHT_RULE.kinds)), {
  'ash-smotherer': {pace: 3.2, health: 80, reach: 1.2, damage: 25, throws: null},
  'night-2-scout': {pace: 2.4, health: 40, reach: 1.2, damage: 25, throws: null},
  'night-2-pursuer': {pace: 3.2, health: 80, reach: 1.2, damage: 25, throws: null},
  'night-2-wash-crew': {pace: FOOT_FIGHT_RULE.kinds['night-2-wash-crew'].pace, health: 40, reach: 1.2, damage: 20, throws: null},
  'ash-searcher': {pace: 3.2, health: 40, reach: 1.2, damage: 16, throws: null},
  'home-sneak': {pace: 3, run: 5.2, health: 40, reach: 1.2, damage: 15, fixedDamage: true, throws: null},
  'ash-thrower': {pace: 3.5, health: 40, reach: 1.2, damage: 20, throws: sack},
  'wrecker': {pace: 3.2, health: 60, reach: 1.2, damage: 20, throws: null},
}, 'the foot fight\'s other rows are as they were');
ok(MISS_PELL_CARDS.length >= Math.max(...Object.values(HOLDOUT_GROUPS['water-men'].waves).map(w => w.length)),
  'Miss Pell has a card for every water men\'s wave');
ok(MISS_PELL_CARDS.every(line => /^[A-Z][^—]*[.!?]$/.test(line)), 'each of Miss Pell\'s cards is a full sentence');
same(Object.keys(HOLDOUT_PICKUPS), ['plate', 'spikes', 'rockets', 'pie', 'oil', 'whistle'], 'six pick-ups');
same(Object.fromEntries(Object.entries(HOLDOUT_PICKUPS).map(([kind, row]) => [kind, row.taken])),
  {plate: 'car', spikes: 'car', rockets: 'either', pie: 'foot', oil: 'foot', whistle: 'either'},
  'each pick-up is taken the way the design\'s table says');

// ---- The clock: the horn, the riders setting off, the breath ---------------------------------------------------------
{
  let {h, events} = run(fresh(), FAR, DT);
  const horn = events.find(event => event.type === 'holdoutHorn');
  ok(horn && horn.wave === 0 && events.some(event => event.cue === HOLDOUT_CUES.horn), 'a horn starts the first wave');
  const first = h.riders.filter(rider => rider.wave === 0);
  same(first.map(rider => +(rider.setOff - h.horn).toFixed(6)), [3, 13], 'riders set off 3 s after the horn, spread over 20 s');
  ok(first.every(rider => Math.abs(fromHeart(h, rider.position) - HOLDOUT.startMetres) < 4.2),
    'riders set off from the approach\'s start, 80 m out');
  ok(h.place.approaches.some(way => way.id === first[0].approach), 'riders come by one of the place\'s approaches');
  // Clearing a wave: every rider wrecked as soon as he sets off. The breath starts at 40 s and the next horn is 10 s later.
  const cleared = run(h, wreckAll, 70);
  const broken = cleared.events.find(event => event.type === 'holdoutWaveBroken');
  const next = cleared.events.find(event => event.type === 'holdoutHorn');
  near(broken.when - h.horn, HOLDOUT.shortestWave, DT * 1.5, 'a wave broken early still lasts 40 s');
  near(next.when - broken.when, HOLDOUT.breathSeconds, DT * 1.5, 'clearing a wave brings the next after 10 s of breath');
  ok(next.wave === 1 && cleared.h.riders.filter(rider => rider.wave === 1).length === 3, 'the next wave is the next row');
  ok(cleared.events.some(event => event.cue === HOLDOUT_CUES.broken), 'a broken wave has its sound');
}
{
  // A wave broken late: the breath starts then, and the next horn is 10 s later.
  let {h} = run(fresh(), FAR, DT);
  const horn = h.horn;
  ({h} = run(h, {...FAR, move: frozen}, 44.5));
  const late = run(h, wreckAll, 30);
  const broken = late.events.find(event => event.type === 'holdoutWaveBroken');
  const next = late.events.find(event => event.type === 'holdoutHorn');
  ok(broken.when - horn > 44, 'the wave breaks when its last rider is out');
  near(next.when - broken.when, HOLDOUT.breathSeconds, DT * 1.5, 'the breath is 10 s after a late break too');
}
{
  // A wave nobody breaks: the next horn sounds at 68 s and the first wave's riders stay.
  const {h, events} = run(fresh(), {...FAR, move: frozen}, 70);
  const horns = events.filter(event => event.type === 'holdoutHorn');
  near(horns[1].when - horns[0].when, HOLDOUT.longestWave, DT * 1.5, 'an unbroken wave gives way to the next at 68 s');
  ok(h.riders.filter(rider => rider.wave === 0).every(rider => rider.gone === null), 'its riders stay');
  ok(!events.some(event => event.type === 'holdoutWaveBroken'), 'and it is not called broken');
}

// ---- The heart ------------------------------------------------------------------------------------------------------
{
  const {h, events} = run(fresh(), FAR, 600);
  same([h.outcome, h.heart, h.settled], ['lost', 0, 'heart'], 'the heart at nothing loses the hold-out');
  ok(events.some(event => event.cue === HOLDOUT_CUES.lost), 'a lost hold-out has its sound');
  ok(h.endedAt < 480, 'left alone, the Road Rats break the heart before the fight would have ended');
}
{
  // Mending: the wrench held within 3.5 m mends 30 in 3 s, as a fence panel; beyond reach or from the car, nothing.
  const base = lift(fresh(), {heart: 600});
  const at = {x: 0, z: -(R + 3)};
  const mended = run(base, {...FAR, onFoot: true, player: at, mending: 'wrench'}, 3).h;
  near(mended.heart, 630 - 0, 1e-6, 'three seconds of the wrench mend a panel\'s worth');
  same(run(base, {...FAR, onFoot: true, player: {x: 0, z: -(R + 4)}, mending: 'wrench'}, 3).h.heart, 600,
    'beyond the wrench\'s reach nothing is mended');
  same(run(base, {...FAR, onFoot: false, player: at, mending: 'hammer'}, 3).h.heart, 600, 'nobody mends from the car');
  same(run(lift(fresh(), {heart: fresh().bar - 5}), {...FAR, onFoot: true, player: at, mending: 'hammer'}, 3).h.heart,
    fresh().bar, 'the heart mends no higher than its bar');
}

// ---- The riders --------------------------------------------------------------------------------------------------------
{
  // A bike takes a crate in 2 s and rides off; 60 m away the crate is lost and costs 30.
  let {h, events} = run(fresh(), FAR, 30, h => h.riders.some(rider => rider.crate));
  const grabbed = h.riders.find(rider => rider.crate);
  ok(grabbed && grabbed.kind === 'bike' && fromHeart(h, grabbed.position) <= HOLDOUT.contactMetres + 1e-3,
    'a bike takes a crate at the heart');
  const before = h.heart;
  ({h, events} = run(h, FAR, 20, h => h.riders.some(rider => rider.gone === 'fled')));
  ok(events.some(event => event.type === 'holdoutCrateLost' && event.id === grabbed.id), 'the crate gets away 60 m out');
  near(before - h.heart, h.bar * HOLDOUT.crateShare, 1e-9, 'a lost crate takes 6% of the bar off the heart (78 on Easy)');
}
{
  // The same bike wrecked with the crate on his back drops it unharmed.
  let {h} = run(fresh(), FAR, 30, h => h.riders.some(rider => rider.crate));
  const thief = h.riders.find(rider => rider.crate), before = h.heart;
  const step = stepHoldout(h, {...FAR, hits: [{id: thief.id, damage: 999}]}, DT);
  ok(step.events.some(event => event.type === 'holdoutCrateSaved'), 'a bike wrecked with a crate drops it');
  same(step.holdout.heart, before, 'and the heart loses nothing for it');
}
{
  // A buggy rams for 25, backs off 12 m and comes again.
  let h = lift(fresh(), {});
  ({h} = run(h, wreckAll, 60, h => h.wave === 1));
  const safe = h => ({...FAR, hits: live(h).filter(rider => rider.kind !== 'buggy').map(rider => ({id: rider.id, damage: 1e6}))});
  const rams = run(h, safe, 40);
  const hits = rams.events.filter(event => event.type === 'holdoutRam');
  ok(hits.length >= 3 && hits.every(event => event.damage === 25), 'a buggy rams the heart for 25, again and again');
  const gaps = hits.slice(1).map((event, n) => event.when - hits[n].when);
  near(gaps[0], (HOLDOUT.backOffMetres - HOLDOUT.contactMetres) * (1 / HOLDOUT.backOffMps + 1 / HOLDOUT_RIDERS.buggy.mps), .2,
    'between rams he backs off 12 m and comes again');
}
{
  // A wrecker pries with the foot fight's strike: windup, the difficulty's damage, recovery.
  let {h} = run(fresh('road-rats', 'medium'), wreckAll, 200, h => h.wave === 2);
  const spare = h => ({...FAR, hits: live(h).filter(rider => rider.kind !== 'wrecker').map(rider => ({id: rider.id, damage: 1e6}))});
  const pry = run(h, spare, 60).events.filter(event => event.type === 'holdoutHeart' && event.why === 'pry');
  const tune = FOOT_FIGHT_RULE.difficulty.medium;
  ok(pry.length >= 4 && pry.every(event => Math.abs(event.damage - 20 * tune.damage) < 1e-9),
    'a wrecker\'s strike is 20 at the difficulty\'s strength');
  const one = pry.filter(event => event.id === pry[0].id);
  near(one[1].when - one[0].when, FOOT_FIGHT_RULE.strikeWindup + tune.recoverySeconds, DT * 1.5,
    'his strikes come a windup and a recovery apart');
}
{
  // Retreat at the difficulty's share, except the named rider.
  let {h} = run(fresh('road-rats', 'easy'), FAR, 4);
  const bike = live(h)[0];
  const hurt = stepHoldout(h, {...FAR, hits: [{id: bike.id, damage: bike.maxHealth * .2}]}, DT).holdout;
  ok(hurt.riders.find(rider => rider.id === bike.id).retreat, 'on Easy a rider turns for home after losing a fifth');
  const named = {...h, riders: h.riders.map(rider => rider.id === bike.id ? {...rider, name: 'Lug'} : rider)};
  const stays = stepHoldout(named, {...FAR, hits: [{id: bike.id, damage: bike.maxHealth * .9}]}, DT).holdout;
  ok(!stays.riders.find(rider => rider.id === bike.id).retreat, 'the named rider never turns for home');
}
{
  // The Ash Men: lamps first. A smotherer puts a lamp out in 4 s; the riders keep off while one burns.
  let {h, events} = run(fresh('ash-men', 'hard', 4), FAR, 60, h => h.lamps.some(lamp => !lamp.lit));
  const out = events.find(event => event.type === 'holdoutLampOut');
  ok(out, 'a smotherer puts out a lamp');
  ok(h.riders.filter(rider => rider.kind === 'ash-rider' && rider.gone === null && h.seconds >= rider.setOff)
    .every(rider => rider.order === 'wait' && fromHeart(h, rider.position) >= HOLDOUT.waitMetres - .01),
  'Ash riders keep off while a lamp burns');
  const relit = stepHoldout(h, {...FAR, relit: [out.lamp]}, DT);
  ok(relit.holdout.lamps[out.lamp].lit && relit.events.some(event => event.type === 'holdoutLampLit'), 'a lamp can be lit again');
  ({h} = run(h, FAR, 120, h => !h.lamps.some(lamp => lamp.lit)));
  ok(!h.lamps.some(lamp => lamp.lit), 'left alone, every lamp goes out');
  ({h} = run(h, FAR, 20));
  ok(live(h).every(rider => ['pry', 'ram', 'throw'].includes(rider.order) || rider.retreat || rider.home),
    'with the last lamp out they go for the heart, and a smotherer pries');
}
{
  // The water men: the car within 25 m is shoved; pinned within 6 m, the heart loses 8 a second. Otherwise they ram.
  const pinned = {x: 0, z: -(R + 4)};
  let {h} = run(fresh('water-men'), {car: pinned}, 30, h => h.pinned);
  ok(h.pinned && h.shove && Math.abs(h.shove.z - 1) < 1e-6, 'a pickup shoves the car against the heart');
  const held = run(h, {car: pinned}, 1);
  const rammed = held.events.filter(event => event.type === 'holdoutHeart' && event.why !== 'pin')
    .reduce((sum, event) => sum + event.damage, 0);
  same(held.events.filter(event => event.why === 'pin').map(event => event.damage), [HOLDOUT.shove.perSecond],
    'each second pinned is told to the caller');
  near(h.heart - held.h.heart - rammed, HOLDOUT.shove.perSecond, .3, 'pinned, the heart loses 8 a second');
  ok(!held.events.some(event => event.type === 'holdoutRam'), 'the pickups never ram while they shove');
  const away = run(fresh('water-men'), FAR, 40).events.filter(event => event.type === 'holdoutRam');
  ok(away.length && away.every(event => event.damage === 15), 'with the car away they ram the heart for 15');
}

// ---- The review's cases ------------------------------------------------------------------------------------------------
{
  // A wave broken late still gets its full 10 s of breath.
  let {h} = run(fresh(), FAR, DT);
  const horn = h.horn;
  ({h} = run(h, {...FAR, move: frozen}, 62));
  const late = run(h, wreckAll, 30);
  const broken = late.events.find(event => event.type === 'holdoutWaveBroken');
  const next = late.events.find(event => event.type === 'holdoutHorn');
  ok(broken.when - horn > 62, 'a wave can break after 62 s');
  near(next.when - broken.when, HOLDOUT.breathSeconds, DT * 1.5, 'a wave broken after 62 s still gives 10 s of breath');
}
{
  // A rider left over from an earlier wave cannot hold the hold-out open after the last wave breaks.
  for (const [group, kind] of [['ash-men', 'ash-rider'], ['road-rats', 'buggy']]) {
    let spared = null;
    const view = h => {
      spared ??= live(h).find(rider => rider.kind === kind)?.id ?? null;
      return {...FAR, hits: live(h).filter(rider => rider.id !== spared).map(rider => ({id: rider.id, damage: 1e6})),
        // The spared rider is held 30 m out by a solid, and every lamp burns.
        move: (rider, from, to) => rider.id === spared && fromHeart({place}, to) < 30 ? from : to};
    };
    const {h} = run(fresh(group), view, 900);
    ok(spared && h.outcome === 'won' && h.endedAt <= 480,
      `${group}: a ${kind} from an earlier wave held off still lets the hold-out end, at ${h.endedAt?.toFixed(0)} s`);
  }
}
{
  // A rider who turns for home sheds what he carries, once; wrecked afterwards he drops nothing more.
  let {h} = run(fresh(), wreckAll, 200, h => h.wave === 1 && live(h).some(rider => rider.kind === 'buggy'));
  const buggy = live(h).find(rider => rider.kind === 'buggy');
  const turned = stepHoldout(h, {...FAR, hits: [{id: buggy.id, damage: buggy.maxHealth * .25}]}, DT);
  same(turned.events.filter(event => event.type === 'holdoutDrop').map(event => event.kind), ['plate'],
    'a buggy that turns for home sheds his plate');
  const wrecked = stepHoldout(turned.holdout, {...FAR, hits: [{id: buggy.id, damage: 1e6}]}, DT);
  ok(!wrecked.events.some(event => event.type === 'holdoutDrop'), 'wrecked afterwards, he drops nothing more');
}
{
  // Smothering starts again when nobody is at the lamp, as on the fourth night.
  const h = lift(fresh('ash-men'), {lamps: fresh('ash-men').lamps.map((lamp, n) => n ? lamp : {...lamp, smother: 3.9})});
  same(stepHoldout(h, FAR, DT).holdout.lamps[0].smother, 0, 'a lamp left alone starts its smothering again');
}
{
  // The water men give up a shove that pins nothing and ram the heart once, so a car kept 15 m out does not stop them.
  const parked = {car: {x: 0, z: -(R + 15)}};
  const {events} = run(fresh('water-men'), parked, 60);
  ok(events.some(event => event.type === 'holdoutRam' && event.damage === 15),
    'with the car parked 15 m out the pickups still ram the heart');
  // The Ash Men's patience: lamps lit again and again hold the riders off for 30 s at most.
  const relight = h => ({...FAR, relit: h.lamps.filter(lamp => !lamp.lit).map(lamp => lamp.index),
    hits: live(h).filter(rider => rider.kind !== 'ash-rider').map(rider => ({id: rider.id, damage: 1e6}))});
  const ash = run(fresh('ash-men', 'easy'), relight, 140);
  ok(ash.h.lamps.every(lamp => lamp.lit), 'every lamp is kept burning');
  const first = ash.events.find(event => event.type === 'holdoutRam');
  ok(first, 'an Ash rider still comes for the heart when his patience runs out');
  const rider = ash.h.riders.find(row => row.id === first.id);
  ok(first.when - rider.setOff >= HOLDOUT.waitSeconds, 'and not before he has waited 30 s');
}

// ---- A wrecked car, and a knock-out --------------------------------------------------------------------------------
{
  const onFoot = {car: {x: 0, z: -30}, onFoot: true, player: {x: 40, z: -40}};
  const a = run(fresh(), {...onFoot, carWrecked: true}, 90), b = run(fresh(), onFoot, 90);
  same([a.h.heart, a.h.wave, a.h.outcome], [b.h.heart, b.h.wave, b.h.outcome], 'a wrecked car changes nothing in the fight itself');
  ok(a.h.outcome === null, 'with the car wrecked the fight goes on, on foot');
  const lying = lift(fresh(), {ground: [{id: 'p', kind: 'plate', x: 0, z: -30}, {id: 'q', kind: 'pie', x: 40, z: -40}]});
  const wrecked = stepHoldout(lying, {car: {x: 0, z: -30}, carWrecked: true, onFoot: true, player: {x: 40, z: -40}}, DT).holdout;
  same([wrecked.stack.plate, wrecked.stack.pie], [0, 1], 'a wrecked car takes no plate, and the player on foot takes the pie');
  const driving = stepHoldout(lying, {car: {x: 0, z: -30}}, DT).holdout;
  same([driving.stack.plate, driving.stack.pie], [1, 0], 'a whole car takes the plate and leaves the pie');
}
{
  let {h} = run(fresh(), FAR, 40, h => live(h).some(rider => fromHeart(h, rider.position) <= HOLDOUT.knockoutMetres));
  const at = h.seconds;
  const down = stepHoldout(h, {...FAR, onFoot: true, player: {x: 0, z: -5}, knockedOut: true}, DT);
  same([down.holdout.outcome, down.holdout.settled, down.holdout.endedAt], ['lost', 'knockout', at],
    'knocked out with a rider at the heart, the fight is lost at that moment');
  const empty = run(fresh(), FAR, 2).h;
  const quiet = stepHoldout(empty, {...FAR, onFoot: true, player: {x: 0, z: -5}, knockedOut: true}, DT).holdout;
  same([quiet.outcome, quiet.settled], ['won', 'knockout'], 'knocked out with nobody at the heart, it is a win settled then');
  ok(stepHoldout(h, {...FAR, onFoot: false, knockedOut: true}, DT).holdout.outcome === null, 'only a knock-out on foot settles it');
}

// ---- Pick-ups ----------------------------------------------------------------------------------------------------------
{
  const four = (kind, at) => Array.from({length: 4}, (_, n) => ({id: `${kind}-${n}`, kind, x: at.x, z: at.z}));
  const car = {x: 10, z: -20}, player = {x: -10, z: -20};
  const base = lift(fresh(), {ground: [...four('plate', car), ...four('spikes', car), ...four('rockets', car),
    ...four('pie', player), ...four('oil', player)]});
  let step = stepHoldout(base, {car}, DT);
  step = stepHoldout(step.holdout, {car, onFoot: true, player}, DT);
  const h = step.holdout, events = [...stepHoldout(base, {car}, DT).events, ...step.events];
  same({...h.stack, whistle: 0}, {plate: 3, spikes: 3, rockets: 3, pie: 3, oil: 3, whistle: 0}, 'each kind stacks to three');
  same(h.ground.map(item => item.kind).sort(), ['oil', 'pie', 'plate', 'rockets', 'spikes'], 'a fourth is left lying');
  const powers = holdoutPowers(h);
  near(powers.carTakes, .75 ** 3, 1e-12, 'three plates: the car takes 0.42 of a knock');
  same([powers.ram, powers.spiked, powers.rockets], [2.5, true, 3], 'three spikes ram at 2.5; three rockets more');
  near(powers.flame, 2, 1e-12, 'three lamp oils burn twice as hot');
  same([powers.tinCan, powers.hedgehog, powers.fireworks, powers.fullOfPie, powers.torch], [true, true, true, true, true],
    'the third of each kind sets its moment');
  const one = holdoutPowers(stepHoldout(lift(fresh(), {ground: four('spikes', car).slice(0, 1)}), {car}, DT).holdout);
  same([one.ram, one.hedgehog], [1.5, false], 'one spikes is the arsenal\'s own spiked ram, and no hedgehog yet');
  same(events.filter(event => event.type === 'holdoutThird').map(event => event.moment).sort(),
    ['fireworks', 'fullOfPie', 'hedgehog', 'tinCan', 'torch'], 'each kind\'s third sets its moment once');
  ok(
    events.some(event => event.cue === HOLDOUT_CUES.third), 'the third has its sound and its moment');
  ok(step.events.filter(event => event.type === 'holdoutPie').length === 3, 'each pie fills the player\'s health');
  const wrong = stepHoldout(lift(fresh(), {ground: [...four('plate', player), ...four('pie', car)]}),
    {car, onFoot: false, player}, DT).holdout;
  same([wrong.stack.plate, wrong.stack.pie], [0, 0], 'a plate is not taken on foot, nor a pie by car');
  same(HOLDOUT_PICKUP_KINDS.length, 6, 'the rule knows the six pick-ups');
}
{
  // Drops: a wrecked buggy leaves a plate; the ram truck a plate and a rocket crate; a fallen Ash man lamp oil;
  // one bike in three spikes, by a named draw.
  const drops = (group, kind) => {
    let {h} = run(fresh(group, 'easy', 3), FAR, 400, h => live(h).some(rider => rider.kind === kind));
    const rider = live(h).find(row => row.kind === kind);
    return stepHoldout(h, {...FAR, hits: [{id: rider.id, damage: 1e6}]}, DT).events
      .filter(event => event.type === 'holdoutDrop').map(event => event.kind);
  };
  same(drops('road-rats', 'buggy'), ['plate'], 'a wrecked buggy drops armour plate');
  same(drops('ash-men', 'ash-smotherer'), ['oil'], 'a fallen Ash man drops lamp oil');
  let bikes = 0, spiked = 0;
  for (let seed = 1; seed <= 300; seed++) {
    bikes++;
    if (holdoutDraw(seed, `test/0/0/spikes`).chance(HOLDOUT.spikesChance)) spiked++;
  }
  ok(spiked > bikes * .25 && spiked < bikes * .42, 'about one wrecked bike in three drops spikes');
  same(HOLDOUT_RIDERS['ram-truck'].drops, ['plate', 'rockets'], 'the ram truck drops a plate and a rocket crate');
}

// ---- The friends' crate and the whistle ------------------------------------------------------------------------------
{
  const favours = [{people: 'walkers', km: 1.2}, {people: 'tinkers', km: 2.5}];
  const above = run(fresh(), h => ({...wreckAll(h), favours}), 60);
  ok(!above.events.some(event => event.type === 'holdoutCrate'), 'with the heart above half no crate comes');
  let {h} = run(fresh(), FAR, DT);
  h = lift(h, {heart: h.bar * .45});
  const below = run(h, h => ({...wreckAll(h), favours}), 60, h => h.crates > 0);
  const crate = below.events.find(event => event.type === 'holdoutCrate');
  ok(crate, 'with the heart below half at the end of a wave the friends\' crate comes');
  near(fromHeart(below.h, crate.at), HOLDOUT.friendsCrate.metres, 1e-6, 'it lands 6 m from the heart');
  same(below.h.ground.map(item => item.kind).sort(), ['pie', 'rockets', 'whistle'], 'a rocket crate, a pie and a whistle');
  same(below.h.ground.find(item => item.kind === 'whistle').people, 'walkers', 'the whistle calls the nearest friend who owes');
  const whistle = below.h.ground.find(item => item.kind === 'whistle');
  const blown = stepHoldout(below.h, {car: {x: whistle.x, z: whistle.z}, favours}, DT);
  same(blown.events.filter(event => event.type === 'holdoutFavour'), [{type: 'holdoutFavour', people: 'walkers'}],
    'taking the whistle spends one favour');
  same(holdoutPowers(blown.holdout).friend, 'walkers', 'the friend rides in for the rest of the fight');
  const again = lift(blown.holdout, {ground: [{id: 'w2', kind: 'whistle', x: whistle.x, z: whistle.z, people: 'tinkers'}]});
  const twice = stepHoldout(again, {car: {x: whistle.x, z: whistle.z}, favours}, DT);
  ok(!twice.events.some(event => event.type === 'holdoutFavour') && twice.holdout.friend === 'walkers',
    'a whistle spends a favour once');
  // The second crate has no whistle, and no favour within 1.5 km means no whistle at all.
  let second = lift(blown.holdout, {heart: blown.holdout.bar * .4});
  second = run(second, h => ({...wreckAll(h), favours}), 80, h => h.crates > 1).h;
  ok(second.crates === 2 && second.ground.filter(item => item.kind === 'whistle').length === 0, 'only the first crate holds a whistle');
  let far = run(fresh(), FAR, DT).h;
  far = run(lift(far, {heart: far.bar * .4}), h => ({...wreckAll(h), favours: [{people: 'tinkers', km: 2}]}), 60,
    h => h.crates > 0).h;
  ok(!far.ground.some(item => item.kind === 'whistle'), 'no friend within 1.5 km, no whistle');
}

// ---- Powers and foods --------------------------------------------------------------------------------------------------
{
  const fed = stepHoldout(fresh(), {...FAR, foods: ['ironBeets', 'ironBeets', 'firePeppers']}, DT).holdout;
  same(holdoutPowers(fed).foods, ['ironBeets', 'firePeppers'], 'foods eaten in the fight are listed until it ends');
  same(holdoutPowers(fresh()), {carTakes: 1, ram: 1, spiked: false, rockets: 0, flame: 1, tinCan: false, hedgehog: false,
    fireworks: false, fullOfPie: false, torch: false, friend: null, foods: []}, 'a fight starts with no powers');
  same(holdoutStatus(fresh()).bar, HOLDOUT.bar.easy, 'the status gives the heart\'s bar');
}

// ---- The same seed, the same fight; every hold-out three to eight minutes -------------------------------------------
const dtFree = (h, seconds, view) => {
  // Uneven dt from the caller still steps in thirtieths.
  const events = [];
  for (let left = seconds, n = 0; left > 0 && !h.outcome; n++) {
    const dt = [.011, .05, .023, .1][n % 4];
    const step = stepHoldout(h, view(h), dt); h = step.holdout; events.push(...step.events); left -= dt;
  }
  return {h, events};
};
{
  const a = dtFree(fresh('road-rats', 'medium', 21), 200, wreckAll), b = dtFree(fresh('road-rats', 'medium', 21), 200, wreckAll);
  same(a, b, 'the same seed and inputs give the same fight, whatever the caller\'s step');
  same(a.h.tick, Math.round(a.h.seconds * 30), 'the rule steps in thirtieths of a second');
  const approaches = seed => run(fresh('road-rats', 'hard', seed), wreckAll, 400).h.riders.map(rider => rider.approach).join();
  ok(new Set([1, 2, 3, 4, 5, 6].map(approaches)).size > 1, 'other seeds bring the riders by other approaches');
}
for (const group of Object.keys(HOLDOUT_GROUPS)) for (const difficulty of ['easy', 'medium', 'hard']) {
  const quick = run(fresh(group, difficulty), wreckAll, 600).h;
  ok(quick.outcome === 'won' && quick.endedAt >= 180 && quick.endedAt <= 480,
    `${group} ${difficulty}: cleared at once, the hold-out still lasts ${quick.endedAt.toFixed(0)} s, three to eight minutes`);
  // Nobody ever breaks: riders held 10 m out by a solid ring never reach the heart and never leave.
  const ring = (rider, from, to) => fromHeart({place}, to) < 10 && fromHeart({place}, to) < fromHeart({place}, from) ? from :
    rider.home ? from : to;
  const slow = run(fresh(group, difficulty), {...FAR, move: ring}, 600).h;
  ok(slow.outcome === 'won' && slow.endedAt <= 480,
    `${group} ${difficulty}: unbroken, every wave still ends and the hold-out lasts ${slow.endedAt.toFixed(0)} s`);
}

// ---- Off until its caller, and nothing saved --------------------------------------------------------------------------
{
  const files = [];
  const walk = dir => { for (const name of readdirSync(dir)) { const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path); else if (/\.(m?js)$/.test(name)) files.push(path); } };
  walk('src');
  const callers = files.filter(path => !path.endsWith('holdout-rule.js') && /\/holdout-rule\.js['"]/.test(readFileSync(path, 'utf8')));
  // RADIO-HOLDOUT-HOME is the first caller: Home Ground's raid in waves, behind the radio's switch.
  same(callers.map(path => path.replace(/\\/g, '/')).sort(), ['src/arena/modes/home-ground.js', 'src/world/open/home-raid-rule.js'],
    'only Home Ground calls the hold-out');
  ok(/homeRadio: duel\.featureFlags\?\.enabled\('scablands-radio'\) === true/.test(readFileSync('src/arena/modes/world-job.js', 'utf8'))
    && /const ratsWord = view\.homeRadio === true \? feudOf\(world, 'road-rats'\) : null;/.test(readFileSync('src/world/open/parts/home.js', 'utf8')),
    'Home Ground reaches the hold-out only with scablands-radio on (tools/test-radio-holdout-home.mjs checks the raid itself)');
  const text = ['src/world/open/holdout-rule.js', 'src/world/open/content/holdouts.js'].map(path => readFileSync(path, 'utf8')).join('\n');
  ok(!/localStorage|indexedDB|open-save|fetch\(/.test(text), 'the hold-out saves nothing and asks no network');
}

// ---- Sounds -------------------------------------------------------------------------------------------------------------
same(Object.keys(RADIO_HOLDOUT_RULE_SOUNDS).sort(), Object.values(HOLDOUT_CUES).sort(), 'every cue the rule names has a sound');
for (const [id, [source, volume, bus]] of Object.entries(RADIO_HOLDOUT_RULE_SOUNDS)) {
  ok(SOUND_BANK[source] && !SOUND_BANK[source].aliasOf, `${id} is an alias of ${source}, a sound the game has`);
  ok(volume > 0 && volume <= 1 && ['vehicle', 'impacts', 'interface'].includes(bus), `${id} has a volume and a bus`);
  ok(!SOUND_BANK[id], `${id} is not yet in the bank (RADIO-SOUNDS-WIRE adds the radio's sounds)`);
}
same(RADIO_SOUNDS.RADIO_HOLDOUT_RULE_SOUNDS, RADIO_HOLDOUT_RULE_SOUNDS, 'the radio\'s sound index carries this card\'s table');

// ---- The measurement --------------------------------------------------------------------------------------------------
// A scripted player with a child's aim, the card's recipe. He drives at the nearest rider who is not leaving (a bike
// with a crate always counts) at up to 20 m/s, turning at most 1.5 rad/s and lifting off to 8 m/s when his aim is more
// than 0.6 rad off; his aim is updated every quarter second without leading and is off by a seeded ±0.08 rad. A ram
// lands within 2.5 m at a closing speed over 40 km/h and does the arsenal's ram damage. When a man on foot reaches the
// heart he parks 4 m from it on that side, gets out (0.4 s, below 40 km/h), runs at 5 m/s and swings the brand with a
// seeded reaction of 0.03 to 0.18 s and a seeded error of ±1.35 rad (tools/fight-wall-balance.mjs), and gets back in
// (0.6 s within 3.5 m) when the heart is clear. In a breath he mends when the heart is below 60%. He takes the
// pick-ups he passes over, and lets a shove push his car. No rockets, no foods, no friends.
const ARMOR = COMBAT_TUNING.armor, FOOT = COMBAT_TUNING.foot, BRAND = FOOT_FIGHT_RULE.brand;
const PLAYER = Object.freeze({mps: 20, accel: 6, turn: 1.5, turnAngle: .6, turnMps: 8, aimEvery: .25, aimError: .08,
  ramReach: 2.5, runMps: 5, parkMetres: 4, mendBelow: .6});
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

export function playHoldout(seed, difficulty, group = 'road-rats') {
  const rng = holdoutDraw(seed, 'measurement/player'), P = PLAYER;
  let h = createHoldout({seed, group, difficulty, place, id: 'measure'});
  const car = {x: 0, z: -15, yaw: 0, speed: 0}, rams = new Map(), seen = new Map();
  let onFoot = false, player = null, aimYaw = 0, aimClock = 0, getOut = 0, getIn = 0, mending = false, swingAt = null, readyAt = 0;
  const tally = {rams: 0, swings: 0, ram: 0, pry: 0, crate: 0, sack: 0, pin: 0, taken: 0};
  for (let n = 0; n < 30 * 600 && !h.outcome; n++) {
    const t = h.seconds, powers = holdoutPowers(h), hits = [], standing = live(h);
    const atHeart = standing.filter(rider => rider.body === 'foot' && !rider.retreat && !rider.home &&
      fromHeart(h, rider.position) <= 2.5);
    if (!(h.breath && h.heart < h.bar)) mending = false;
    if (h.breath && h.heart < h.bar * P.mendBelow) mending = true;
    const wantFoot = atHeart.length > 0 || mending;
    if (!onFoot) {
      let target, park = false;
      if (wantFoot) {
        const goal = atHeart[0]?.position ?? car, d = Math.hypot(goal.x, goal.z) || 1, r = R + P.parkMetres;
        target = {x: goal.x / d * r, z: goal.z / d * r}; park = true;
      } else {
        const prey = standing.filter(rider => rider.body === 'car' && !(rider.retreat || rider.home) || rider.crate)
          .sort((a, b) => gap(car, a.position) - gap(car, b.position))[0];
        if (prey) target = prey.position; else { target = {x: 0, z: -12}; park = true; }
      }
      aimClock -= DT;
      if (aimClock <= 0) {
        aimClock += P.aimEvery;
        aimYaw = Math.atan2(target.x - car.x, target.z - car.z) + rng.range(-P.aimError, P.aimError);
      }
      car.yaw += Math.max(-P.turn * DT, Math.min(P.turn * DT, wrap(aimYaw - car.yaw)));
      const far = gap(car, target);
      let want = park ? Math.min(P.mps, Math.sqrt(2 * P.accel * Math.max(0, far - .5))) : P.mps;
      if (Math.abs(wrap(aimYaw - car.yaw)) > P.turnAngle) want = Math.min(want, P.turnMps);
      car.speed = car.speed < want ? Math.min(want, car.speed + P.accel * DT) : Math.max(want, car.speed - P.accel * 2 * DT);
      car.x += Math.sin(car.yaw) * car.speed * DT; car.z += Math.cos(car.yaw) * car.speed * DT;
      for (const rider of standing) {
        if (rider.body !== 'car' || gap(car, rider.position) > P.ramReach || t - (rams.get(rider.id) ?? -9) < 1) continue;
        const was = seen.get(rider.id) ?? rider.position, d = gap(car, rider.position) || 1;
        const v = {x: (rider.position.x - was.x) / DT, z: (rider.position.z - was.z) / DT};
        const closing = (Math.sin(car.yaw) * car.speed - v.x) * (rider.position.x - car.x) / d +
          (Math.cos(car.yaw) * car.speed - v.z) * (rider.position.z - car.z) / d;
        rams.set(rider.id, t);
        if (closing * 3.6 <= ARMOR.ramThresholdKph) continue;
        hits.push({id: rider.id, damage: Math.min(ARMOR.maximumRamDamage, closing * 3.6 * ARMOR.ramDamagePerKph * powers.ram)});
        car.speed *= .3; tally.rams++;
      }
      if (park && wantFoot && far < 2.5 && car.speed * 3.6 < FOOT.stepOutBelowKph) {
        getOut += DT;
        if (getOut >= FOOT.stepOutHoldSeconds) { onFoot = true; getOut = 0; player = {x: car.x + 1.2, z: car.z}; car.speed = 0; }
      } else getOut = 0;
    } else {
      const foe = atHeart.sort((a, b) => gap(player, a.position) - gap(player, b.position))[0];
      const target = foe ? foe.position : mending ? {x: 0, z: -(R + 2)} : car;
      const far = gap(player, target), stop = foe ? BRAND.reach - .25 : target === car ? FOOT.reentryRangeMeters - .5 : .2;
      if (far > stop) {
        const step = Math.min(far - stop, P.runMps * DT), yaw = Math.atan2(target.x - player.x, target.z - player.z);
        player = {x: player.x + Math.sin(yaw) * step, z: player.z + Math.cos(yaw) * step};
      }
      if (foe && gap(player, foe.position) <= BRAND.reach) {
        if (t >= readyAt) swingAt ??= t + rng.range(.03, .18);
        if (swingAt !== null && t >= swingAt) {
          tally.swings++;
          if (Math.abs(rng.range(-1.35, 1.35)) <= BRAND.halfArc) hits.push({id: foe.id, damage: BRAND.damage * powers.flame});
          swingAt = null; readyAt = t + BRAND.cooldown;
        }
      } else swingAt = null;
      if (!foe && !mending && gap(player, car) <= FOOT.reentryRangeMeters) {
        getIn += DT;
        if (getIn >= FOOT.reentryHoldSeconds) { onFoot = false; getIn = 0; player = null; }
      } else getIn = 0;
    }
    if (h.shove) { car.x += h.shove.x * h.shove.mps * DT; car.z += h.shove.z * h.shove.mps * DT; }
    for (const rider of h.riders) seen.set(rider.id, rider.position);
    const step = stepHoldout(h, {car: {x: car.x, z: car.z}, onFoot, player, hits,
      mending: onFoot && mending && fromHeart(h, player) <= HOLDOUT.mend.reach ? 'wrench' : null}, DT);
    h = step.holdout;
    for (const event of step.events) {
      if (event.type === 'holdoutHeart') tally[event.why] += event.damage;
      if (event.type === 'holdoutTaken') tally.taken++;
    }
  }
  return {outcome: h.outcome, seconds: h.endedAt, heart: h.heart, wave: h.wave, stack: h.stack, tally};
}

const measure = (group, difficulty) => {
  const rows = Array.from({length: 100}, (_, n) => playHoldout(n + 1, difficulty, group));
  const wins = rows.filter(row => row.outcome === 'won');
  const seconds = rows.map(row => row.seconds).sort((a, b) => a - b);
  const mean = key => Math.round(rows.reduce((sum, row) => sum + row.tally[key], 0) / rows.length);
  return {wins: wins.length, rows, line: `${group} ${difficulty}: ${wins.length}/100 won; fights ${seconds[0].toFixed(0)} to ` +
    `${seconds[99].toFixed(0)} s (median ${seconds[50].toFixed(0)}); the heart lost on average ${mean('ram')} to rams, ` +
    `${mean('pry')} to prying, ${mean('crate')} to crates, ${mean('pin')} to pinning, ${mean('sack')} to sacks; ` +
    `${mean('rams')} rams, ${mean('swings')} swings and ${(rows.reduce((sum, row) => sum + row.tally.taken, 0) / 100).toFixed(1)} ` +
    `pick-ups a fight`};
};
for (const difficulty of ['easy', 'medium', 'hard']) {
  const result = measure('road-rats', difficulty);
  console.log(result.line);
  ok(result.rows.every(row => row.seconds <= 480), `road-rats ${difficulty}: every fight is over by eight minutes`);
  ok(result.rows.every(row => row.outcome !== 'won' || row.seconds >= 180), `road-rats ${difficulty}: every win takes three minutes`);
  if (difficulty === 'easy') ok(result.wins >= 55 && result.wins <= 70, 'the child\'s-aim player wins Easy 55 to 70 times in 100');
  same(measure('road-rats', difficulty).wins, result.wins, `road-rats ${difficulty}: the measurement repeats exactly`);
}
if (process.argv.includes('--all-groups')) for (const group of ['ash-men', 'water-men'])
  for (const difficulty of ['easy', 'medium', 'hard']) console.log(measure(group, difficulty).line);

console.log(`test-radio-holdout: ${checks} checks passed`);
