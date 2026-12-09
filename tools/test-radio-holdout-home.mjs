// RADIO-HOLDOUT-HOME: Home Ground's raids in waves (docs/board/cards/RADIO-HOLDOUT-HOME.md). The times and the waves by
// the Road Rats' word, the switch, wave 1 as built and the hand-over, the hold-out's place at Home Ground, the climb, the
// end, the loot and the knock-out, Finch, the rule's new place fields, the pick-ups' fields, the line and the feud, the
// sounds, and the measurement: the steady player of tools/holdout-home-player.mjs at Raiding and War party.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {cpus} from 'node:os';
import {fileURLToPath} from 'node:url';
import {probeHome, playHomeRaid, measureHome, DT} from './holdout-home-player.mjs';
import {raidInterval, raidWaveCount, openHomeSitting, startHomeRaid, stepHomeRaid, finishHomeRaid, homeHeartParts,
  homeApproaches, homeRaidRows, homeHoldoutPlace, raidWavesStatus} from '../src/world/open/home-raid-rule.js';
import {createHoldout, stepHoldout, fromHeart, holdoutPowers} from '../src/world/open/holdout-rule.js';
import {HOLDOUT, HOLDOUT_GROUPS, HOLDOUT_TEST_PLACE} from '../src/world/open/content/holdouts.js';
import {HOME_RAID, HOME_RAID_WAVES as W, HOME_RAID_WAVE_WORDS, HOME_CUES, HOME_SNEAK} from '../src/world/open/content/home-ground.js';
import {homeBounds} from '../src/world/open/content/home-bounds.js';
import {groundPoint, groundCentre, outsideBy, buildInLand, pieceInLand} from '../src/world/open/home-rule.js';
import {FOOT_FIGHT_RULE} from '../src/world/jobs/foot-fight-rule.js';
import {FEUD_WORDS} from '../src/world/open/register.js';
import {feudOf, newWorld} from '../src/world/open/open-record.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {homePart} from '../src/world/open/parts/home.js';
import {footRocketCapacity} from '../src/onfoot-weapons.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {RADIO_HOLDOUT_HOME_SOUNDS} from '../src/world/radio/sounds/radio-holdout-home.js';
import * as RADIO_SOUNDS from '../src/world/radio/sounds/index.js';
import {FEATURE_STATES} from '../src/feature-flags.js';
import {holdoutHudPresentation} from '../src/world/open/holdout-hud.js';
import {holdoutLookRows} from '../src/world/open/looks/holdout-look.js';
import {createHomeRaidersLook} from '../src/world/open/looks/home-raiders-look.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const run = promisify(execFile);
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks++; };
const same = (actual, expected, message) => { assert.deepStrictEqual(actual, expected, message); checks++; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const probe = probeHome();

// ---- The times and the waves by the Road Rats' word ----------------------------------------------------------------
{
  const minutes = {Watching: [HOME_RAID.earliest / 60, HOME_RAID.latest / 60], Raiding: [60, 85], Hunting: [45, 65],
    'War party': [35, 50]};
  for (const word of FEUD_WORDS) {
    same(W.gaps[word].map(value => value / 60), minutes[word], `${word}: raids come ${minutes[word].join(' to ')} minutes apart`);
    let inside = true;
    for (let seed = 1; seed <= 200; seed++) for (const number of [0, 1, 4, 9]) {
      const time = raidInterval(seed, number, word);
      inside &&= time >= W.gaps[word][0] && time <= W.gaps[word][1];
    }
    ok(inside, `${word}: every drawn time between raids lies in its range`);
  }
  let watching = true;
  for (let seed = 1; seed <= 200; seed++) for (const number of [0, 3]) {
    watching &&= raidInterval(seed, number, 'Watching') === raidInterval(seed, number) &&
      raidInterval(seed, number, null) === raidInterval(seed, number);
  }
  ok(watching, 'at Watching, and with no word, the time between raids is drawn exactly as built');
  same(Object.fromEntries(FEUD_WORDS.map(word => [word, ['easy', 'medium', 'hard'].map(d => raidWaveCount(word, d))])),
    {Watching: [1, 1, 2], Raiding: [1, 2, 3], Hunting: [2, 3, 4], 'War party': [3, 4, 5]},
    'waves at Easy, Medium and Hard: Medium 1 to 4, Easy one fewer and Hard one more, never fewer than one');
  same(openHomeSitting(probe, 7, 'Watching'), openHomeSitting(probe, 7), 'a sitting at Watching is the sitting as built');
}

// ---- The switch and Watching: the raid as built, rider for rider ---------------------------------------------------
{
  for (const difficulty of ['easy', 'medium']) for (let seed = 1; seed <= 12; seed++)
    same(startHomeRaid(probe, seed, false, difficulty, 'Watching'), startHomeRaid(probe, seed, false, difficulty),
      `${difficulty}, seed ${seed}: at Watching the raid starts as built`);
  ok(startHomeRaid(probe, 3, false, 'hard', 'Watching').waves === 2, 'Hard at Watching brings two waves');
  for (const seed of [2, 5]) {
    const built = playHomeRaid(seed, null, 'medium'), watching = playHomeRaid(seed, 'Watching', 'medium');
    same({outcome: watching.outcome, seconds: watching.seconds, eggs: watching.home.eggs, loot: watching.home.loot},
      {outcome: built.outcome, seconds: built.seconds, eggs: built.home.eggs, loot: built.home.loot},
      `seed ${seed}: a raid at Watching plays out as the raid as built`);
  }
  same(FEATURE_STATES['scablands-radio'], 'dev', 'the radio\'s switch is on in development only');
  // Through Home Ground's part: the switch decides whether the word is read at all.
  const dusk = (word, radio, difficulty = 'medium') => {
    let world = newWorld({seed: 5, night: 2});
    world = {...world, open: {...world.open, feuds: {...world.open.feuds, 'road-rats': word}}};
    let home = {...probe, raids: {...probe.raids, nextDue: 0}};
    for (let n = 0; n < 4; n++) home = openHomeSitting(home, 9);
    const me = {...groundPoint(10, 10), yaw: 0};
    const view = partOfDay => ({openRoam: true, homeGround: true, onFoot: true, fighter: {position: {x: me.x, y: 0, z: me.z}, yaw: 0},
      carPosition: null, interact: false, people: [], playerName: 'Gratian', jobEvents: [], homeKeys: {}, partOfDay,
      difficulty, ...(radio ? {homeRadio: true} : {})});
    let open = beginOpenLand({id: 'roam-test', steps: [{kind: 'roam'}], open: {world: {...world, open: {...world.open, home}}}});
    open = stepOpenLand(open, view('day'), 1, [homePart]).open;
    const out = stepOpenLand(open, view('dusk'), 1, [homePart]);
    return {raid: out.open.parts.home.raid, home: out.open.world.open.home, out};
  };
  const off = dusk('War party', false), watching = dusk('Watching', true), war = dusk('War party', true);
  ok(off.raid && !off.raid.waves && !off.raid.word, 'with the switch off a raid at War party is the raid as built');
  // The independent review found Hard bringing two waves with the switch off; it is the raid as built on every difficulty.
  for (const difficulty of ['easy', 'hard']) {
    const offAt = dusk('War party', false, difficulty);
    const built = startHomeRaid(offAt.home, 5, false, difficulty);
    same(offAt.raid.riders.map(row => [row.id, row.kind]), built.riders.map(row => [row.id, row.kind]),
      `with the switch off, ${difficulty} at War party brings the riders of the raid as built`);
    ok(!offAt.raid.waves && !offAt.raid.word && !offAt.raid.holdout, `and it has no waves (${difficulty})`);
  }
  for (let seed = 1; seed <= 6; seed++) ok(!startHomeRaid(probe, seed, false, 'hard', null).waves,
    `seed ${seed}: with no word, Hard is one wave`);
  // RADIO-HOME-KEEPERS adds three bookkeeping fields to every real raid with the switch on (the player's hand, the keepers'
  // state and what the rule saw); everything else about the raid at Watching is still the raid as built, field for field.
  const bare = ({hand, keepers, saw, ...rest}) => rest;
  same(bare(watching.raid), bare(off.raid), 'with the switch on, a raid at Watching is the raid as built');
  same(watching.home.raids, off.home.raids, 'and its next raid is due when the raid as built would be');
  same([war.raid.waves, war.raid.word], [4, 'War party'], 'with the switch on, War party at Medium brings four waves');
  same(war.raid.riders.map(row => row.id), off.raid.riders.map(row => row.id), 'and wave 1 is the raid as built');
}

// ---- Wave 1 as built, the hand-over, and the hold-out's place at Home Ground ----------------------------------------
{
  for (const seed of [1, 4, 8]) {
    const built = playHomeRaid(seed, null, 'medium'), waves = playHomeRaid(seed, 'War party', 'medium');
    if (built.outcome !== 'won') continue;
    ok(Math.abs(waves.tally.wave1 - built.seconds) < DT / 2, `seed ${seed}: wave 1 ends when the raid as built ends won`);
  }
  same(homeRaidRows(4, 'medium'), HOLDOUT_GROUPS['road-rats'].waves.medium.slice(2, 5),
    'Medium War party: the waves after the first are the Road Rats\' rows 2 to 4');
  same(homeRaidRows(5, 'hard'), HOLDOUT_GROUPS['road-rats'].waves.hard.slice(2, 6), 'Hard War party: rows 2 to 5');
  same(homeRaidRows(3, 'easy'), HOLDOUT_GROUPS['road-rats'].waves.easy.slice(2, 4), 'Easy War party: rows 2 and 3');
  ok(homeRaidRows(4, 'medium').at(-1).includes('lug') && homeRaidRows(4, 'medium').at(-1).includes('ram-truck'),
    'War party\'s last wave is the last push, led by Lug');
  const hearts = homeHeartParts(probe);
  same(hearts.map(row => [row.kind, row.radius]), [['coop', 2], ['shed', 3]], 'the heart is the coop and the shed');
  const bare = homeHeartParts({...probe, builds: []});
  same(bare, [{...groundCentre(probe), radius: 0, kind: 'ground'}], 'with neither standing, the heart is the ground\'s middle');
  const raid = startHomeRaid(probe, 6, false, 'medium', 'War party'), ways = homeApproaches(probe, raid, 6);
  const b = homeBounds(probe), low = groundPoint(b.i0, b.j0), high = groundPoint(b.i1, b.j1);
  same(ways.map(way => way.id), ['north', 'east', 'south', 'west'].map(side => ways.find(way => way.id === side)?.id),
    'each side of the fence is an approach');
  ok(ways.every(way => outsideBy(way.from.x, way.from.z, probe) > 70), 'each approach starts 80 m outside its entry');
  ok(ways.every(way => outsideBy(way.via[0].x, way.via[0].z, probe) > 0 && outsideBy(way.via[1].x, way.via[1].z, probe) === 0),
    'each comes to its entry outside the fence and then inside it');
  ok(ways.every(way => way.entry.x >= low.x - 1e-6 && way.entry.x <= high.x + 1e-6 && way.entry.z >= low.z - 1e-6 &&
    way.entry.z <= high.z + 1e-6), 'every entry lies on the fence line');
  same(ways[raid.side].entry, {x: raid.entry.x, z: raid.entry.z}, 'wave 1\'s side keeps wave 1\'s entry');
  const place = homeHoldoutPlace(probe, raid, 6, 'medium');
  same([place.bar, place.retreat, place.giveUpSeconds, place.lamps.length], [W.bar.medium[4], W.retreat.medium,
    HOME_RAID.medium.blockedSeconds, 0], 'the place takes Home Ground\'s bar, retreat share and blocked time');
  // The hand-over: when wave 1 would end won, the breath begins and the horn follows it.
  let home = probe, state = raid;
  const actors = () => state.riders.map(row => ({id: row.id, health: 0}));
  const step = stepHomeRaid(home, state, {onFoot: false, carPosition: groundCentre(probe), difficulty: 'medium',
    partOfDay: 'dusk', actors: actors()}, DT, 6);
  home = step.home; state = step.raid;
  ok(state.holdout && !state.outcome, 'a won wave 1 hands the raid to the hold-out');
  ok(step.events.some(event => event.type === 'holdoutWaveBroken' && event.wave === -1) &&
    step.events.some(event => event.type === 'homeCue' && event.cue === 'radio.holdout.wave.broken'), 'wave 1\'s pennant falls, with its sound');
  same(raidWavesStatus(state), {waves: 4, broken: [true, false, false, false], heart: place.bar, bar: place.bar, breath: true,
    wave: 1, nextHornIn: HOLDOUT.breathSeconds, outcome: null},
    'the status shows four pennants, the first fallen, and a full heart in the breath before wave 2');
  // The screen: pennants for every wave from the start, and the heart's bar from wave 2.
  const screen = raid => holdoutHudPresentation({arena: {worldJob: {open: {parts: {home: {raid}}}}}});
  same(screen(raid), {label: 'WAVE 1 OF 4', pennants: [{broken: false, current: true}, {broken: false, current: false},
    {broken: false, current: false}, {broken: false, current: false}], heart: null}, 'wave 1 shows four pennants and no heart');
  same(screen(state), {label: 'WAVE 2 IN 10 S', pennants: [{broken: true, current: false}, {broken: false, current: false},
    {broken: false, current: false}, {broken: false, current: false}], heart: {value: place.bar, share: 1}},
    'in the breath the first pennant is down, the next wave is counted in and the heart stands full');
  same(screen(startHomeRaid(probe, 6, false, 'medium')), null, 'a raid of one wave keeps the screen as built');
  same(screen({...state, outcome: 'won'}), null, 'an ended raid shows nothing');
  let horn = null;
  for (let n = 0; n < 30 * 11 && !horn; n++) {
    const next = stepHomeRaid(home, state, {onFoot: false, carPosition: groundCentre(probe), difficulty: 'medium',
      partOfDay: 'dusk', actors: []}, DT, 6);
    home = next.home; state = next.raid;
    horn = next.events.find(event => event.type === 'holdoutHorn');
    if (horn) ok(Math.abs(state.holdout.seconds - HOLDOUT.breathSeconds) < DT, 'the horn for wave 2 sounds after the 10 s breath');
  }
  ok(horn && horn.approaches.every(id => ways.some(way => way.id === id)), 'the horn names the sides the wave comes at');
}

// ---- The climb: a Rat on foot climbs a tin panel as a sneak does; a braced panel holds him --------------------------
{
  const climbOf = (home, seconds = 140) => {
    let raid = startHomeRaid(home, 11, false, 'hard', 'War party'), events = [];
    const view = {onFoot: false, carPosition: groundCentre(home), difficulty: 'hard', partOfDay: 'dusk'};
    let step = stepHomeRaid(home, raid, {...view, actors: raid.riders.map(row => ({id: row.id, health: 0}))}, DT, 11);
    home = step.home; raid = step.raid;
    let climbed = false, inside = false;
    for (let n = 0; n < 30 * seconds; n++) {
      step = stepHomeRaid(home, raid, {...view, actors: []}, DT, 11);
      home = step.home; raid = step.raid; events.push(...step.events);
      climbed ||= raid.riders.some(row => row.holdout === 'wrecker' && row.climb);
      inside ||= raid.holdout?.riders.some(rider => rider.kind === 'wrecker' && outsideBy(rider.position.x, rider.position.z, home) === 0);
      if (raid.outcome) break;
    }
    return {climbed, inside, events};
  };
  const tin = climbOf(probe);
  ok(tin.climbed && tin.events.some(event => event.type === 'homeCue' && event.cue === HOME_CUES.sneakClimb),
    'a wrecker climbs a tin panel, with the sneak\'s sound, and his row carries the climb for the look');
  ok(tin.inside, 'and comes down inside the fence');
  const braced = {...probe, pieces: probe.pieces.map(piece => piece.kind === 'panel' ? {...piece, level: 2} : piece)};
  const held = climbOf(braced, 90);
  ok(!held.climbed, 'a braced fence holds every wrecker');
}

// ---- The end, the loot, a lost raid, the knock-out and Finch -------------------------------------------------------
{
  const won = [3, 4, 5, 6, 7, 8, 9].map(seed => ({seed, waves: playHomeRaid(seed, 'Raiding', 'medium'),
    built: playHomeRaid(seed, null, 'medium')})).find(row => row.waves.outcome === 'won' && row.built.outcome === 'won');
  ok(won, 'a raid in waves can be won');
  const extra = won.waves.home.loot.length - won.built.home.loot.length;
  same(extra, 2 * (won.waves.waves - 1), 'a won raid leaves one more wreck and one more crate for each wave after the first');
  const raid = won.waves.raid, entry = raid.entry;
  const out = ({position: p}) => (p.x - entry.x) * raid.normal.x + (p.z - entry.z) * raid.normal.z;
  const crates = won.waves.home.loot.slice(-2 * (won.waves.waves - 1)).filter(row => row.kind === 'crate');
  const firstCrates = won.built.home.loot.filter(row => row.kind === 'crate');
  ok(crates.every(row => outsideBy(row.position.x, row.position.z, won.waves.home) > 0) &&
    Math.min(...crates.map(out)) > Math.max(...firstCrates.map(out)), 'each later wave\'s crate lies outside, beyond wave 1\'s crates');
  same(won.waves.home.eggs, won.built.home.eggs, 'a won raid takes no eggs');
  // A lost raid in waves costs what a lost raid costs today: at most a tenth of the eggs not in the cellar.
  for (const seed of [2, 3]) {
    const raid = startHomeRaid(probe, seed, false, 'hard', 'War party');
    const lost = finishHomeRaid(probe, raid, 'lost', seed), built = finishHomeRaid(probe, startHomeRaid(probe, seed, false, 'hard'), 'lost', seed);
    same(lost.home.eggs, built.home.eggs, `seed ${seed}: a lost raid in waves takes what the raid as built takes`);
    ok(probe.eggs - lost.home.eggs <= Math.ceil(probe.eggs / 10), 'at most a tenth of the eggs');
  }
  // A knock-out in the hold-out before the last wave has sounded ends the raid lost, and he wakes by the shed.
  let home = probe, state = startHomeRaid(probe, 6, false, 'medium', 'War party');
  const view = {difficulty: 'medium', partOfDay: 'dusk'};
  let step = stepHomeRaid(home, state, {...view, onFoot: false, carPosition: groundCentre(probe),
    actors: state.riders.map(row => ({id: row.id, health: 0}))}, DT, 6);
  home = step.home; state = step.raid;
  const shed = buildInLand(probe.builds.find(row => row.kind === 'shed'));
  for (let t = 0; t <= FOOT_FIGHT_RULE.down.seconds + DT && !state.outcome; t += DT) {
    step = stepHomeRaid(home, state, {...view, onFoot: true, fighter: {position: {x: shed.x + 4, z: shed.z}, health: 0,
      knockedDown: true}, actors: []}, DT, 6);
    home = step.home; state = step.raid;
  }
  same(state.outcome, 'lost', 'a knock-out before the last wave ends the raid lost');
  ok(step.events.some(event => event.type === 'homeCue' && event.cue === HOME_CUES.raidWake) && gap(state.wakeAt, shed) < 6,
    'and he wakes by the shed');
  // A knock-out after the last wave has come, with every rider out but the heart broken (the last rider rode off with a
  // crate while he was down), ends the raid lost and pays no loot (the independent review's case).
  {
    let kh = probe, kr = startHomeRaid(probe, 6, false, 'medium', 'Raiding');
    let ks = stepHomeRaid(kh, kr, {...view, onFoot: false, carPosition: groundCentre(probe),
      actors: kr.riders.map(row => ({id: row.id, health: 0}))}, DT, 6);
    kh = ks.home; kr = ks.raid;
    ok(kr.holdout && !kr.outcome, 'a raid at Raiding hands over to its hold-out');
    const h = kr.holdout;
    kr = {...kr, knockout: FOOT_FIGHT_RULE.down.seconds - DT / 2, riders: kr.riders.filter(row => !row.holdout),
      holdout: {...h, wave: h.waves.length - 1, heart: 0, outcome: 'lost',
        riders: h.riders.map(rider => ({...rider, gone: rider.gone ?? 'home'}))}};
    ks = stepHomeRaid(kh, kr, {...view, onFoot: true, fighter: {position: {x: shed.x + 4, z: shed.z}, health: 0,
      knockedDown: true}, actors: []}, DT, 6);
    same(ks.raid.outcome, 'lost', 'a knock-out after the heart broke ends the raid lost, every rider out or not');
    same(ks.home.loot, kh.loot, 'and it leaves no loot');
    same(ks.home.raids.won, kh.raids.won, 'and it counts no win');
  }
  // Finch in his tower shoots the later waves too.
  const finchHome = {...probe, folk: [{id: 'finch', hut: {i: 16, j: 14}, arrived: true}],
    builds: [...probe.builds, {kind: 'hut', i: 16, j: 14, turn: 0, stage: 4}]};
  let fh = finchHome, fr = startHomeRaid(finchHome, 6, false, 'medium', 'War party'), shot = null;
  step = stepHomeRaid(fh, fr, {...view, onFoot: false, carPosition: groundCentre(probe),
    actors: fr.riders.map(row => ({id: row.id, health: 0}))}, DT, 6);
  fh = step.home; fr = step.raid;
  for (let n = 0; n < 30 * 120 && !shot && !fr.outcome; n++) {
    step = stepHomeRaid(fh, fr, {...view, onFoot: false, carPosition: groundCentre(probe), actors: []}, DT, 6);
    fh = step.home; fr = step.raid;
    shot = step.events.find(event => event.type === 'homeCue' && event.cue === HOME_CUES.crossbow);
  }
  ok(shot && fr.holdout.riders.some(rider => rider.health < rider.maxHealth), 'Finch\'s crossbow hurts a later wave\'s rider');
}

// ---- The rule's new place fields --------------------------------------------------------------------------------
{
  const twoHearts = {...HOLDOUT_TEST_PLACE, hearts: [{x: 0, z: 0, radius: 2}, {x: 20, z: 0, radius: 3}]};
  const h = createHoldout({seed: 1, group: 'road-rats', difficulty: 'medium', place: {...twoHearts, bar: 77, retreat: .5}, firstHorn: 4});
  same([fromHeart(h, {x: 10, z: 0}), fromHeart(h, {x: 26, z: 0}), fromHeart(h, {x: -5, z: 0})], [7, 3, 3],
    'the distance to the heart is to the nearest of its parts\' edges');
  same([h.bar, h.heart], [77, 77], 'a place may set its own bar');
  same([h.breath, h.nextHorn], [true, 4], 'a first horn after a breath');
  const bare = createHoldout({seed: 1, group: 'road-rats', difficulty: 'medium', place: HOLDOUT_TEST_PLACE});
  same([bare.bar, bare.breath, bare.nextHorn], [HOLDOUT.bar.medium, false, 0], 'a place without them is as before');
  // From, via and give-up: riders set off where the approach says, pass its way in, and give up when held.
  const from = {x: 0, z: 60}, via = [{x: 0, z: 20}, {x: 6, z: 12}];
  const place = {heart: {x: 0, z: 0, radius: 2.5}, approaches: [{id: 'north', yaw: 0, from, via}], lamps: [], giveUpSeconds: 5};
  let w = createHoldout({seed: 3, group: 'road-rats', difficulty: 'medium', place, waves: [['bike']]});
  let passed = [false, false], gaveUp = null, start = null;
  const wall = {z: 8};   // a wall across the way at z = 8 holds the bike
  for (let n = 0; n < 30 * 60 && !gaveUp; n++) {
    const step = stepHoldout(w, {move: (rider, a, b) => b.z < wall.z ? {x: b.x, z: wall.z} : b}, DT);
    w = step.holdout;
    const rider = w.riders[0];
    if (rider && start === null) start = {...rider.position};
    if (rider) passed = passed.map((done, k) => done || gap(rider.position, via[k]) < 1);
    gaveUp = step.events.find(event => event.type === 'holdoutGaveUp');
  }
  ok(start && gap(start, from) < 4.01, 'a rider sets off from the approach\'s own start');
  same(passed, [true, true], 'and passes its way-in points in order');
  ok(gaveUp && w.riders[0].retreat, 'held at a wall for the place\'s give-up time, he gives up and turns for home');
  // Held back: a move that answers `back` backs a rammer off to that point before he goes on.
  let r = createHoldout({seed: 4, group: 'road-rats', difficulty: 'medium', place: {...place, approaches: [{id: 'north', yaw: 0}]},
    waves: [['buggy']]});
  let backed = false, told = false;
  for (let n = 0; n < 30 * 40 && !backed; n++) {
    const step = stepHoldout(r, {move: (rider, a, b) => {
      if (!told && b.z < 10) { told = true; return {x: a.x, z: a.z, back: {x: a.x, z: a.z + 4}}; }
      return b;
    }}, DT);
    r = step.holdout;
    backed = told && r.riders[0].heldBack === null && r.riders[0].position.z > 9;
  }
  ok(told && backed, 'a held ram backs off to the point the move gives, then comes on again');
}

// ---- The pick-ups at Home Ground ----------------------------------------------------------------------------------
{
  const T = COMBAT_TUNING;
  same(footRocketCapacity({footWeapons: {}, arena: null}), T.foot.rpgAmmo, 'the launcher carries its own load');
  same(footRocketCapacity({footWeapons: {}, arena: null, holdoutRockets: 2}), T.foot.rpgAmmo + 2,
    'and one rocket more for each rocket crate taken in a hold-out');
  let h = createHoldout({seed: 1, group: 'road-rats', difficulty: 'medium', place: HOLDOUT_TEST_PLACE});
  h = {...h, stack: {...h.stack, plate: 2, rockets: 3}, over: {fireworks: true}};
  const powers = holdoutPowers(h);
  same([powers.carTakes, powers.rockets, powers.fireworks], [.75 ** 2, 3, true], 'the powers the arena reads');
  const source = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
  ok(/state\.holdoutCarTakes > 0 \? state\.holdoutCarTakes : 1/.test(source('combat-armor.js')),
    'the car\'s armour damage reads the plates while the raid lasts');
  ok(/state\.holdoutThirds/.test(source('arena/modes/world-job.js')) && /thirds\?\.tinCan \|\| thirds\?\.hedgehog/.test(source('arena/modes/world-job.js')) &&
    /holdoutThirds\?\.fireworks/.test(source('combat-projectiles.js')),
    'the run-over reads the tin can and the hedgehog, and the rocket the fireworks');
  ok(/syncHoldoutPowers\(duel, world, home\.raid\)/.test(source('arena/modes/home-ground.js')), 'Home Ground\'s adapter sets them');
}

// ---- The look ------------------------------------------------------------------------------------------------------
{
  let h = createHoldout({seed: 1, group: 'road-rats', difficulty: 'medium', place: {...HOLDOUT_TEST_PLACE, bar: 90}});
  same(holdoutLookRows({holdout: h}), {items: [], smoke: []}, 'a whole heart with nothing on the ground draws nothing');
  h = {...h, heart: 50, ground: [{id: 'p', kind: 'plate', x: 1, z: 2}, {id: 'r', kind: 'rockets', x: 3, z: 4}]};
  const rows = holdoutLookRows({holdout: h});
  same(rows.items.map(row => row.kind), ['plate', 'rockets'], 'each pick-up on the ground is drawn where it lies');
  ok(rows.smoke.length === 1 && rows.smoke[0].puffs >= 1, 'a heart below two thirds smokes');
  ok(holdoutLookRows({holdout: {...h, heart: 2}}).smoke[0].puffs > rows.smoke[0].puffs, 'and smokes more as it runs down');
  same(holdoutLookRows(startHomeRaid(probe, 6, false, 'medium')), {items: [], smoke: []}, 'a raid of one wave draws nothing new');
}
// The raid's look draws a later wave's Rats on foot, walking and climbing, from the real figures. The first picture run
// found the look making a walking figure without a path, which the figures refuse.
{
  const loader = new GLTFLoader();
  loader.register(() => ({name: 'NODE_COLOR_IMAGE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
  const loadAsset = async path => {
    const bytes = await readFile(new URL('../public' + path, import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  };
  const view = createHomeRaidersLook(loadAsset), at = groundPoint(9, 9);
  const foot = (id, dx, extra) => ({id, kind: 'wrecker', foot: true, holdout: true, health: 60, maxHealth: 60, fled: false,
    position: {x: at.x + dx, z: at.z}, yaw: 0, travel: 4, ...extra});
  const raid = {id: 'look', seconds: 120, normal: {x: 0, z: 1}, sneaks: [], riders: [foot('look/walk', 0), foot('look/climb', 3,
    {climb: {elapsed: 1.5}}), {id: 'look/bike', kind: 'bike', holdout: true, health: 100, maxHealth: 100, fled: false,
    position: {x: at.x - 4, z: at.z}, yaw: 0, travel: 9}]};
  const world = {open: {parts: {home: {raid}}, world: {open: {home: {loot: []}}}}};
  const draw = () => view.update(world, at, 1, () => 0);
  draw();
  await Promise.all(view.group.children.map(node => node.userData.ready));
  draw(); draw();
  const people = view.group.children.find(node => node.name === 'Wasteland story people');
  same(people.userData.loadError, null, 'the Rats\' figures load');
  same(people.children.filter(node => node.visible).length, 3, 'two Rats on foot and the bike\'s rider are drawn');
  const lifted = people.children.filter(node => node.visible)
    .map(node => node.position.y - scablandsSurfaceHeightAt(node.position.x, node.position.z));
  ok(lifted.some(y => y > 1.5), 'the climbing Rat is drawn halfway over the panel, high in his arc');
}

// ---- The line and the feud ---------------------------------------------------------------------------------------
{
  for (const word of FEUD_WORDS.slice(1)) ok(/^The Rats/.test(HOME_RAID_WAVE_WORDS[word]), `${word} has its line`);
  const allLines = Object.values(HOME_RAID_WAVE_WORDS).flatMap(line => typeof line === 'string' ? [line] : Object.values(line));
  for (const line of allLines) ok(!/—|load-bearing|\bquiet|\bsilent/.test(line), 'the lines keep the writing rules');
  same(Object.keys(HOME_RAID_WAVE_WORDS.thirds).sort(), ['fireworks', 'fullOfPie', 'hedgehog', 'tinCan'],
    'each third that Home Ground can reach has its line');
  for (const [third, line] of Object.entries(HOME_RAID_WAVE_WORDS.thirds)) {
    ok(/^That's your third /.test(line) && /[.!]$/.test(line) && !/[.!?;:]/.test(line.slice(0, -1)) && line.split(' ').length >= 12,
      `the ${third} line is one full sentence that says what the third gives`);
  }
  const say = (word, radio, marks = []) => {
    let world = newWorld({seed: 5, night: 2});
    world = {...world, ledger: {...world.ledger, marks: [...world.ledger.marks, ...marks]},
      open: {...world.open, home: probe, feuds: {...world.open.feuds, 'road-rats': word}}};
    const me = groundPoint(10, 10);
    const open = beginOpenLand({id: 'roam-test', steps: [{kind: 'roam'}], open: {world}});
    return stepOpenLand(open, {openRoam: true, homeGround: true, onFoot: true, fighter: {position: {x: me.x, y: 0, z: me.z}, yaw: 0},
      carPosition: null, interact: false, people: [], playerName: 'Gratian', jobEvents: [], homeKeys: {}, partOfDay: 'day',
      ...(radio ? {homeRadio: true} : {})}, DT, [homePart]);
  };
  const lines = out => out.requests.filter(row => String(row.id ?? row.lineId ?? '').includes('rats-word') ||
    String(row.text ?? row.line ?? '').includes('The Rats'));
  const hunting = say('Hunting', true);
  same(lines(hunting).length, 1, 'reaching Hunting, somebody at Home Ground says it once');
  ok(['raiding', 'hunting'].every(word => hunting.open.world.ledger.marks.includes('home-ground/rats-word/' + word)),
    'and the ledger marks Raiding and Hunting as said');
  same(lines(say('Hunting', true, ['home-ground/rats-word/raiding', 'home-ground/rats-word/hunting'])).length, 0,
    'it is never said twice');
  same(lines(say('Hunting', false)).length, 0, 'with the switch off nothing is said');
  same(lines(say('Watching', true)).length, 0, 'Watching is never announced');
  // A home raid never moves the feud: the raid rule and its end name no feud.
  const rule = readFileSync(new URL('../src/world/open/home-raid-rule.js', import.meta.url), 'utf8');
  ok(!/type: 'feud'/.test(rule), 'a home raid, won, lost or left, never moves the feud');
  const part = readFileSync(new URL('../src/world/open/parts/home.js', import.meta.url), 'utf8');
  ok(/if \(ratsWord && stepped\.raid\.loud\) choices\.push\(\{id: 'home-ground\/raidout-feud\/' \+ stepped\.raid\.id,\s+effects: \[\{type: 'feud', of: 'road-rats', by: 1\}\]\}\)/.test(part),
    'a loud raid-out raises the Road Rats\' word one step, with the switch on');
  same(feudOf(newWorld({seed: 1, night: 1}), 'road-rats'), 'Watching', 'a new world starts the Road Rats at Watching');
}

// ---- The sounds ----------------------------------------------------------------------------------------------------
{
  same(RADIO_SOUNDS.RADIO_HOLDOUT_HOME_SOUNDS, RADIO_HOLDOUT_HOME_SOUNDS, 'the radio\'s sound index carries this card\'s file');
  for (const [id, [sourceId, volume, bus]] of Object.entries(RADIO_HOLDOUT_HOME_SOUNDS)) {
    ok(id.startsWith('radio.'), `${id} is a radio sound`);
    ok(SOUND_BANK[sourceId] && !SOUND_BANK[sourceId].aliasOf, `${id} is an alias of ${sourceId}, a sound the game has`);
    ok(volume > 0 && volume <= 1 && typeof bus === 'string', `${id} has a volume and a bus`);
  }
  const named = ['arena/modes/world-job.js', 'combat-projectiles.js'].map(file =>
    readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')).join('\n').match(/'radio\.holdout\.[a-z.]+'/g) ?? [];
  same([...new Set(named.map(id => id.slice(1, -1)))].sort(), Object.keys(RADIO_HOLDOUT_HOME_SOUNDS).sort(),
    'every sound the arena plays for the hold-out has its alias');
}

// ---- The measurement ----------------------------------------------------------------------------------------------
// The card's targets: at Home Ground with the probe's defences, 100 seeds each, the steady player wins Easy 55 to 70,
// Medium 33 to 47 and Hard 13 to 27. Easy is measured at Hunting and War party, where its raid has waves: at Raiding
// Easy's raid is one wave, the raid as built, which this card leaves alone (the card's Design and its answers of 9 December).
// The six settings run side by side, one process each, as many at once as the machine has cores.
if (!process.argv.includes('--no-measure')) {
  const bands = {easy: [55, 70], medium: [33, 47], hard: [13, 27]};
  const words = {easy: ['Hunting', 'War party'], medium: ['Raiding', 'War party'], hard: ['Raiding', 'War party']};
  const settings = ['easy', 'medium', 'hard'].flatMap(difficulty => words[difficulty].map(word => ({word, difficulty})));
  const player = fileURLToPath(new URL('./holdout-home-player.mjs', import.meta.url));
  const results = new Array(settings.length);
  let next = 0;
  await Promise.all(Array.from({length: Math.min(settings.length, Math.max(1, cpus().length))}, async () => {
    while (next < settings.length) {
      const index = next++, {word, difficulty} = settings[index];
      const {stdout} = await run(process.execPath, [player, word, difficulty, '100', '--json'], {maxBuffer: 1 << 20});
      results[index] = JSON.parse(stdout.trim().split('\n').at(-1));
    }
  }));
  settings.forEach(({word, difficulty}, index) => {
    const result = results[index], [low, high] = bands[difficulty];
    console.log(result.line);
    ok(result.wins >= low && result.wins <= high, `${word} ${difficulty}: the steady player wins ${low} to ${high} of 100`);
  });
  // The measurement repeats exactly: one setting again in this process.
  same(measureHome('Raiding', 'hard', 20).wins, measureHome('Raiding', 'hard', 20).wins, 'the measurement repeats exactly');
}

console.log(`test-radio-holdout-home: ${checks} checks passed`);
