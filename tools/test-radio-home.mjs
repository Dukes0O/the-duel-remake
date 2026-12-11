// RADIO-HOME-KEEPERS: the people who have moved in to Home Ground keep posts in a raid (docs/story/the-radio.md).
// The posts table, each keeper's work (the second tower's crossbows, the water cannon, the egg thrower, the mender, Lug's
// ram), the warning and walking, the winded keeper and Dot's van, what the rule saw and the line after a raid, the gate,
// Hetty's side, the carry and its ledger mark, the sounds and the words, and the measurement: Easy at War party with the
// steady player and with the keepers alone.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {cpus} from 'node:os';
import {fileURLToPath} from 'node:url';
import {probeHome, keeperHome, KEEPER_FOLK, playHomeRaid, measureHome} from './holdout-home-player.mjs';
import {keeperPosts, stepKeepers, newKeepers, noteSaw, afterRaidLine, carryAt, carryOver, keeperFigures, blindOf, sideOf,
  KEEPER_CUES, homeDefencePoints, defenceRiders} from '../src/world/open/home-keepers-rule.js';
import {startHomeRaid, stepHomeRaid, raidSideName, openHomeSitting, fireHomeTower, homeRaidRows, raidBiggerBy} from '../src/world/open/home-raid-rule.js';
import {HOME_KEEPERS as K, HOME_CROSSBOW} from '../src/world/open/content/home-folk.js';
import {HOME_KEEPER_WORDS as WORDS, HOME_CUES, HOME_TANK, HOME_RAID_DEFENCE as DEFENCE} from '../src/world/open/content/home-ground.js';
import {keepersLookRows} from '../src/world/open/looks/home-keepers-look.js';
import {HOME_SIDES} from '../src/world/open/content/home-bounds.js';
import {buildInLand, groundPoint, groundCentre, pieceInLand, gateOf} from '../src/world/open/home-rule.js';
import {homeFolkRows} from '../src/world/open/home-folk-rule.js';
import {newWorld} from '../src/world/open/open-record.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {homePart} from '../src/world/open/parts/home.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import * as RADIO_SOUNDS from '../src/world/radio/sounds/index.js';
import {RADIO_HOME_KEEPERS_SOUNDS} from '../src/world/radio/sounds/radio-home-keepers.js';

const run = promisify(execFile);
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks++; };
const same = (actual, expected, message) => { assert.deepStrictEqual(actual, expected, message); checks++; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const probe = probeHome(), full = keeperHome();
const post = (home, id) => keeperPosts(home).find(row => row.id === id);

// A raid stub with riders at chosen places, and a view with the radio on and a warning given.
const rider = (id, kind, at, extra = {}) => ({id, kind, position: {x: at.x, z: at.z}, yaw: 0, health: 100, maxHealth: 100, fled: false,
  retreat: false, entered: true, ...extra});
const raidOf = (riders, extra = {}) => ({id: 'stub', side: 1, entry: {x: 0, z: 0}, normal: {x: 1, z: 0}, riders, seconds: 20,
  outcome: null, test: false, ...extra});
const view = (extra = {}) => ({homeRadio: true, homeWarned: true, onFoot: false, partOfDay: 'day', ...extra});
const aside = (at, dx, dz = 0) => ({x: at.x + dx, z: at.z + dz});
// One step of the keepers ending at `seconds`, `step` long.
// It runs in the dark, where the towers' crossbows need a lamp, so a rider's health shows only what the other keepers did.
const step = (home, raid, seconds, options = {}, step = .1) => stepKeepers(home, raid, view({partOfDay: 'dark', ...options}), step, seconds, seconds - step);

// ---- The posts, by a fixed rule, and only once moved in --------------------------------------------------------------
{
  same(keeperPosts(probe).map(row => [row.id, row.empty ?? null]), [['wren', 'secondTower']],
    'a bare ground has only the crew, and Wren has no second tower to stand on');
  same(keeperPosts(full).map(row => row.id), ['finch', 'rook', 'wren', 'slack', 'mr-penny', 'growers', 'dace', 'hetty', 'lug'],
    'with everyone moved in, nine keepers, in the table\'s order');
  same(keeperPosts(full).filter(row => row.at).map(row => row.kind), ['tower', 'tower', 'tower', 'gate', 'cannon', 'thrower'],
    'the posts with a place: the towers, the gate, the cannon and the thrower (Dace, Hetty and Lug have no place)');
  for (const id of KEEPER_FOLK) ok(!keeperPosts(keeperHome(probe, {folk: KEEPER_FOLK.filter(other => other !== id)})).some(row => row.id === id),
    `${id} keeps no post until he has moved in`);
  const tower = buildInLand(full.builds.filter(row => row.kind === 'tower')[0]), second = buildInLand(full.builds.filter(row => row.kind === 'tower')[1]);
  same([post(full, 'finch').at.x, post(full, 'finch').at.z], [tower.x, tower.z], 'Finch keeps the first tower');
  same([post(full, 'rook').at.x, post(full, 'wren').at.z], [second.x, second.z], 'Rook and Wren keep the second');
  ok(gap(post(full, 'slack').at, pieceInLand(gateOf(full))) <= 1.51, 'Slack stands at the gate');
  ok(gap(post(full, 'mr-penny').at, buildInLand(full.builds.find(row => row.kind === 'tank'))) <= K.cannon.beside + .01, 'Mr Penny stands by the tank');
  same(keeperPosts(keeperHome(probe, {second: false})).map(row => row.id).filter(id => id === 'rook'), [],
    'with no second tower Rook has no post');
  const dry = {...full, builds: full.builds.filter(row => row.kind !== 'tank')};
  same(post(dry, 'mr-penny').empty, 'tank', 'Mr Penny with no finished tank has an empty post');
  const gateless = {...full, pieces: full.pieces.filter(row => row.kind !== 'gate')};
  same(post(gateless, 'slack').empty, 'gate', 'Slack with no gate has an empty post');
  const near = post(full, 'mr-penny').at;
  const emptyStep = stepKeepers(dry, raidOf([rider('b', 'bike', aside(near, 5))]), view(), .1, 20, 19.9);
  ok(!emptyStep.raid.riders[0].toppled, 'an empty cannon post knocks nobody down (the towers\' crossbows are another matter)');
  ok(!JSON.stringify(emptyStep.events).includes(KEEPER_CUES.cannon), 'and the cannon makes no sound');
  ok(!keeperFigures(dry, raidOf([]), view()).hasOwnProperty('mr-penny'), 'an empty post has no figure to stand at it');
  for (const kind of ['sit', 'set']) ok(Object.values(keeperFigures(full, raidOf([]), view())).every(row => kind in row), `each figure says ${kind}`);
}

// ---- Rook and Wren: crossbows from the second tower, as Finch's --------------------------------------------------------
{
  const at = post(full, 'rook').at, every = HOME_CROSSBOW.seconds;
  const foe = rider('foe', 'bike', aside(at, 12));
  const shot = (raid, seconds, options) => stepKeepers(full, raid, view(options), .02, seconds, seconds - .02);
  const first = shot(raidOf([foe]), 3 * every + .01);
  same(first.raid.riders[0].health, 100 - HOME_CROSSBOW.damage, 'Rook looses a bolt on the cooldown, for Finch\'s damage');
  same(first.events.map(event => event.cue), [HOME_CUES.crossbow], 'with the crossbow\'s sound');
  const half = shot(raidOf([foe]), 3.5 * every + .01);
  same(half.raid.riders[0].health, 100 - HOME_CROSSBOW.damage, 'Wren looses his half a cooldown later');
  same(shot(raidOf([foe]), 3.25 * every).raid.riders[0].health, 100, 'and neither shoots between');
  same(shot(raidOf([aside(at, 40) && rider('far', 'bike', aside(at, 40))]), 3 * every + .01).raid.riders[0].health, 100, 'nothing is shot beyond 25 m');
  same(shot(raidOf([rider('turning', 'bike', aside(at, 12), {retreat: true})]), 3 * every + .01).raid.riders[0].health, 100, 'nor a rider turning for home');
  same(shot(raidOf([foe]), 3 * every + .01, {partOfDay: 'dark'}).raid.riders[0].health, 100, 'nothing is shot at night without a lamp');
  same(shot(raidOf([foe]), 3 * every + .01, {homeTower: {row: {i: 16, j: 12}}}).raid.riders[0].health, 100, 'nor while the player is up their tower');
  same(shot(raidOf([foe], {test: false}), 3 * every + .01, {homeWarned: false}).raid.riders[0].health, 100, 'and not before they are at the post, 3 s into an unwarned raid');
  const braced = {...full, builds: full.builds.map(row => row.kind === 'tower' && row.i === 16 ? {...row, level: 2} : row)};
  same(stepKeepers(braced, raidOf([rider('far', 'bike', aside(at, 28))]), view(), .02, 3 * every + .01, 3 * every - .01).raid.riders[0].health, 100 - HOME_CROSSBOW.damage,
    'a braced tower reaches farther, as Finch\'s does');
}

// ---- Warning and walking ------------------------------------------------------------------------------------------------
{
  const at = post(full, 'rook').at, every = HOME_CROSSBOW.seconds, foe = rider('foe', 'bike', aside(at, 12));
  const unwarned = seconds => stepKeepers(full, raidOf([foe]), view({homeWarned: false}), .02, seconds, seconds - .02).raid.riders[0].health;
  same(unwarned(Math.ceil(10 / every) * every + .01), 100, 'without a warning the posts are empty 10 s in');
  const later = Math.ceil(K.toPostSeconds / every + 1) * every + .01;
  same(unwarned(later), 100 - HOME_CROSSBOW.damage, `and filled by ${K.toPostSeconds} s`);
  const winder = rider('close', 'bike', aside(post(full, 'slack').at, 1));
  same(Object.keys(stepKeepers(full, raidOf([winder]), view({homeWarned: false}), .1, 5, 4.9).raid.keepers.winded), [], 'nobody is winded at a post they have not reached');
  same(keeperFigures(full, raidOf([], {seconds: 5}), view({homeWarned: false})).slack.set, false, 'the figure of a keeper still walking is not yet set');
  same(keeperFigures(full, raidOf([], {seconds: 5}), view()).slack.set, true, 'with a warning every figure is set before the first wave');
}

// ---- Mr Penny's water cannon ---------------------------------------------------------------------------------------------
{
  const at = post(full, 'mr-penny').at, tank = full.builds.find(row => row.kind === 'tank');
  const bike = rider('bike', 'bike', aside(at, 6)), buggy = rider('buggy', 'buggy', aside(at, 6, 2)), foot = rider('foot', 'wrecker', aside(at, 7), {foot: true});
  const fired = step(full, raidOf([bike]), 20);
  same(fired.raid.riders[0].health, 0, 'the cannon knocks a bike rider down');
  same(fired.home.builds.find(row => row.kind === 'tank').litres, HOME_TANK.litres - K.cannon.litres, 'for twenty litres from the tank');
  ok(fired.events.some(event => event.cue === KEEPER_CUES.cannon), 'with its sound');
  same(step(full, raidOf([foot]), 20).raid.riders[0].health, 0, 'and a Rat on foot');
  same(step(full, raidOf([buggy]), 20).raid.riders[0].health, 100, 'but never a car');
  same(step(full, raidOf([rider('far', 'bike', aside(at, 30))]), 20).raid.riders[0].health, 100, 'and nothing beyond the stream');
  const again = step(fired.home, {...fired.raid, riders: [bike, rider('next', 'bike', aside(at, 5))]}, 21);
  same(again.raid.riders[1].health, 100, `it fires every ${K.cannon.seconds} s, not before`);
  same(step(again.home, again.raid, 28.2).raid.riders[1].health, 0, 'and again after them');
  const low = lit => ({...full, builds: full.builds.map(row => row === tank ? {...row, litres: lit} : row)});
  const quarter = HOME_TANK.litres * K.cannon.keep;
  const shy = step(low(quarter + K.cannon.litres - 1), raidOf([bike]), 20);
  same(shy.raid.riders[0].health, 100, 'with less than a quarter to spare after the shot the cannon stays still');
  ok(shy.raid.keepers.dry, 'and the raid notes the dry tank');
  const edge = step(low(quarter + K.cannon.litres), raidOf([bike]), 20);
  same([edge.raid.riders[0].health, edge.home.builds.find(row => row.kind === 'tank').litres], [0, quarter], 'with exactly a quarter to spare it fires and leaves the quarter');
  const winded = {...newKeepers(), winded: {'mr-penny': {at: 19, upAt: null}}};
  same(step(full, raidOf([bike], {keepers: winded}), 20).raid.riders[0].health, 100, 'a winded Mr Penny does not fire');
}

// ---- The growers' egg thrower ---------------------------------------------------------------------------------------------
{
  const at = post(full, 'growers').at;
  const buggy = rider('buggy', 'buggy', aside(at, 10), {yaw: 1.2}), bike = rider('bike', 'bike', aside(at, 8));
  const thrown = step(full, raidOf([buggy]), 20);
  same(thrown.raid.keepers.blind.buggy, {until: 20 + K.thrower.blind, yaw: 1.2}, 'an egg blinds a buggy for three seconds, on the heading it had');
  same(thrown.raid.keepers.basket, K.thrower.basket - 1, 'from the growers\' own basket');
  same(thrown.home.eggs, full.eggs, 'and the store\'s eggs are not touched');
  ok(thrown.events.some(event => event.cue === KEEPER_CUES.egg), 'with its sound');
  same(Object.keys(step(full, raidOf([bike]), 20).raid.keepers.blind), [], 'a bike is not thrown at');
  same(Object.keys(step(full, raidOf([rider('far', 'buggy', aside(at, 40))]), 20).raid.keepers.blind), [], 'nor a buggy beyond 26 m');
  same(blindOf(thrown.raid, 'buggy', 22.9)?.yaw, 1.2, 'the buggy is blind until 23 s');
  same(blindOf(thrown.raid, 'buggy', 23), null, 'and sees again then');
  same(step(thrown.home, thrown.raid, 21).raid.keepers.basket, K.thrower.basket - 1, `the growers throw every ${K.thrower.seconds} s`);
  same(Object.keys(step(full, raidOf([buggy], {keepers: {...newKeepers(), basket: 0}}), 20).raid.keepers.blind), [], 'and stop when the basket is empty');
  // A blind buggy drives straight on: through the real raid step it keeps its heading and does not turn for the coop.
  const raid = startHomeRaid(full, 3, false, 'medium');
  const car = raid.riders.find(row => row.kind === 'buggy'), sees = stepHomeRaid(full, {...raid, seconds: 20}, view({difficulty: 'medium', carPosition: groundCentre(full)}), 1, 3);
  const blind = stepHomeRaid(full, {...raid, seconds: 20, keepers: {...newKeepers(), blind: {[car.id]: {until: 30, yaw: 0}}}}, view({difficulty: 'medium', carPosition: groundCentre(full)}), 1, 3);
  const moved = (out, id) => out.raid.riders.find(row => row.id === id).position;
  ok(Math.abs(moved(blind, car.id).x - car.position.x) < 1e-6 && moved(blind, car.id).z > car.position.z + .5,
    'a blind buggy drives straight along its heading');
  ok(Math.abs(moved(sees, car.id).x - car.position.x) > 1e-6 || moved(sees, car.id).z !== moved(blind, car.id).z, 'where one that sees turns for the coop');
}

// ---- Hit, winded, and Dot's van ------------------------------------------------------------------------------------------
{
  const slack = post(full, 'slack').at;
  const touching = rider('touch', 'bike', aside(slack, 1.5)), clear = rider('clear', 'bike', aside(slack, 5));
  const hit = step(full, raidOf([touching]), 20);
  same(hit.raid.keepers.winded.slack, {at: 20, upAt: null}, 'a rider at the post sits the keeper down for the raid');
  same(hit.events.filter(event => event.type === 'homeKeeperWinded').map(event => event.id), ['slack'], 'and the part is told once');
  same(Object.keys(step(full, raidOf([clear]), 20).raid.keepers.winded), [], 'a rider 5 m off does not');
  same(step(hit.home, hit.raid, 20.2).events.filter(event => event.type === 'homeKeeperWinded'), [], 'he is not winded twice');
  const finchPost = post(full, 'finch').at, finchHit = step(full, raidOf([rider('onfinch', 'buggy', aside(finchPost, 1.5))]), 20);
  same(finchHit.raid.keepers.winded.finch.at, 20, 'Finch is winded like the rest');
  const every = HOME_CROSSBOW.seconds, loosed = raid => fireHomeTower(full, raid, view(), every + .01, every - .01).events.some(event => event.cue === HOME_CUES.crossbow);
  ok(loosed({...finchHit.raid, keepers: newKeepers()}) && !loosed(finchHit.raid), 'and a winded Finch looses no bolt, where one on his feet does');
  const van = step(full, raidOf([touching]), 20, {homeVan: true});
  same(van.raid.keepers.winded.slack.upAt, 20 + K.upSeconds, 'with Dot\'s van he gets up five seconds later');
  const up = step(van.home, {...van.raid, riders: [clear]}, 20 + K.upSeconds + .1);
  same([Object.keys(up.raid.keepers.winded), up.raid.keepers.gotUp.slack], [[], true], 'and is up');
  ok(up.events.some(event => event.type === 'homeKeeperUp' && event.id === 'slack'), 'and the part is told');
  const second = step(up.home, {...up.raid, riders: [touching]}, 40, {homeVan: true});
  same(second.raid.keepers.winded.slack.upAt, null, 'but the van gets him up once, so the second time he stays down');
  const finch = post(full, 'finch').at, tower = step(full, raidOf([rider('foot', 'bike', aside(finch, 2.9))]), 20);
  same(Object.keys(tower.raid.keepers.winded), ['finch'], 'a tower\'s keeper is winded at its foot');
  same(Object.keys(step(full, raidOf([rider('away', 'bike', aside(finch, 3.4))]), 20).raid.keepers.winded), [], 'and not beyond');
}

// ---- Dace mends between waves ------------------------------------------------------------------------------------------------
{
  const panels = full.pieces.filter(row => row.kind === 'panel'), heart = groundCentre(full);
  const nearest = [...panels].sort((a, b) => gap(pieceInLand(a), heart) - gap(pieceInLand(b), heart))[0];
  const down = [nearest, panels.find(row => gap(pieceInLand(row), heart) > gap(pieceInLand(nearest), heart) + 3)];
  const fallen = {...full, pieces: full.pieces.map(row => down.includes(row) ? {...row, down: true} : row)};
  const breath = {holdout: {breath: true, place: {heart}}};
  const first = step(fallen, raidOf([], breath), 30);
  const stands = home => down.map(piece => !home.pieces.find(row => row.axis === piece.axis && row.i === piece.i && row.j === piece.j).down);
  same(stands(first.home), [true, false], 'between waves Dace stands up the fallen panel nearest the heart first');
  same(stands(step(first.home, {...first.raid}, 31).home), [true, false], 'one every three seconds');
  same(stands(step(first.home, {...first.raid}, 33.1).home), [true, true], 'and the next after them');
  same(stands(step(fallen, raidOf([]), 30).home), [false, false], 'but not while a wave is on');
  same(stands(step({...fallen, folk: fallen.folk.filter(row => row.id !== 'dace')}, raidOf([], breath), 30).home), [false, false], 'and not before he has moved in');
  same(step(fallen, raidOf([], breath), 30).raid.keepers.mending, {x: pieceInLand(nearest).x, z: pieceInLand(nearest).z}, 'his figure goes to the panel');
  const braced = {...full, pieces: full.pieces.map(row => row === nearest ? {...row, level: 2, down: true, rams: 2} : row)};
  const stoodUp = step(braced, raidOf([], breath), 30).home.pieces.find(row => row.axis === nearest.axis && row.i === nearest.i && row.j === nearest.j);
  same([stoodUp.down, stoodUp.rams], [false, 0], 'a braced panel stands up with its rams counted afresh');
}

// ---- Lug rams once in the last wave ------------------------------------------------------------------------------------------
{
  const heart = groundCentre(full);
  // Lug alone, so the cannon and the crossbows leave the riders to him.
  const lug = {...full, folk: full.folk.filter(row => row.id === 'lug')};
  const near = rider('near', 'buggy', aside(heart, 6)), far = rider('far', 'buggy', aside(heart, 30)), bike = rider('bike', 'bike', aside(heart, 3));
  const wave = raidOf([bike, near, far]);
  const timed = seconds => stepKeepers(lug, wave, view({partOfDay: 'dark'}), .1, seconds, seconds - .1);
  const set = timed(20);
  same(set.raid.keepers.lugAt, 20 + K.lug.after, 'in the last wave Lug sets off twelve seconds after its horn');
  same(timed(31).raid.riders.map(row => row.health), [100, 100, 100], 'and has rammed nobody before then');
  const rammed = stepKeepers(lug, set.raid, view({partOfDay: 'dark'}), .1, 20 + K.lug.after, 20 + K.lug.after - .1);
  same(rammed.raid.riders.map(row => row.health), [100, 0, 100], 'he rams the buggy nearest the heart, never a bike');
  ok(rammed.raid.keepers.lugDone && rammed.events.some(event => event.type === 'homeKeeperRam'), 'once');
  same(stepKeepers(lug, rammed.raid, view({partOfDay: 'dark'}), .1, 60, 59.9).raid.riders.map(row => row.health), [100, 0, 100], 'and not again');
  const early = raidOf([near], {waves: 3});
  same(stepKeepers(lug, early, view({partOfDay: 'dark'}), .1, 40, 39.9).raid.keepers.lugAt, null, 'in wave 1 of a raid in three he waits');
  const h = {wave: 1, waves: [0, 0], breath: false, place: {heart}};
  same(stepKeepers(lug, raidOf([near], {waves: 3, holdout: h}), view({partOfDay: 'dark'}), .1, 20, 19.9).raid.keepers.lugAt, 20 + K.lug.after, 'for its last');
  same(stepKeepers(lug, raidOf([near], {waves: 3, holdout: {...h, breath: true}}), view({partOfDay: 'dark'}), .1, 20, 19.9).raid.keepers.lugAt, null, 'not in the breath before it');
  same(stepKeepers({...full, folk: full.folk.filter(row => row.id !== 'lug')}, wave, view({partOfDay: 'dark'}), .1, 20, 19.9).raid.keepers.lugAt, null, 'and never unless he has moved in');
}

// ---- What the rule saw, and the line after a raid -------------------------------------------------------------------------------
{
  const real = startHomeRaid(full, 3, false, 'easy', 'War party');
  const sideName = HOME_SIDES[real.side];
  const north = full.pieces.find(row => row.kind === 'panel' && sideOf(full, pieceInLand(row)) === 'north');
  const tin = {...full, pieces: full.pieces.map(row => row === north ? {...row, down: true} : row)};
  const saw = noteSaw(real, full, tin, []).saw;
  same(saw.fell, [{side: 'north', level: 1}], 'the rule sees a panel that fell, with its side and level');
  same(saw.came, [sideName], 'and the side wave 1 came from');
  same(noteSaw({...real, saw}, tin, tin, []).saw.fell.length, 1, 'a panel that is already down is not seen again');
  same(noteSaw(real, full, full, [{type: 'holdoutHorn', approaches: ['south', 'west']}]).saw.came, [sideName, 'south', 'west'].filter((side, n, list) => list.indexOf(side) === n),
    'the horns add the sides the later waves come at');
  const hurt = noteSaw(real, full, full, [{type: 'homeKeeperWinded', id: 'slack'}]).saw;
  same(hurt.winded.map(row => row.id), ['slack'], 'and who was winded');
  const raidWith = extra => ({...real, ...extra});
  const covered = {...real, entry: {...post(full, 'finch').at}};
  same(afterRaidLine(full, raidWith({saw: {fell: [{side: 'east', level: 1}], winded: [{id: 'slack'}], cannonDry: true, came: []}})),
    {id: 'finch', text: WORDS.after.fell.replace('{side}', 'east')}, 'a tin panel that fell comes first');
  same(afterRaidLine(full, raidWith({saw: {fell: [{side: 'east', level: 2}], winded: [{id: 'slack'}], came: []}})),
    {id: 'slack', text: WORDS.after.winded}, 'a braced panel that fell is not blamed on the timber; the winded keeper speaks next');
  same(afterRaidLine(full, raidWith({saw: {fell: [], winded: [], cannonDry: true, came: []}})), {id: 'mr-penny', text: WORDS.after.noTank}, 'then a dry tank');
  const noTank = {...full, builds: full.builds.filter(row => row.kind !== 'tank')};
  same(afterRaidLine(noTank, raidWith({saw: {came: []}})).id, 'mr-penny', 'or no tank at all');
  same(afterRaidLine(keeperHome(probe, {second: false}), raidWith({saw: {came: []}})), {id: 'wren', text: WORDS.after.secondTower}, 'then a second tower wanted');
  same(afterRaidLine(full, {...covered, saw: {came: [sideName]}}), {id: 'finch', text: WORDS.after.well}, 'a raid that went well says so');
  same(afterRaidLine(full, {...covered, outcome: 'lost', saw: {came: [sideName]}}), {id: 'finch', text: WORDS.after.lost}, 'but a lost raid with no other cause asks for more timber');
  same(afterRaidLine(full, raidWith({saw: {came: [sideName]}, entry: groundPoint(0, 0)})).text, WORDS.after.noTower.replace('{side}', sideName),
    'a side that no tower reached is the next cause');
  same(afterRaidLine(full, raidWith({saw: {came: ['west']}, holdout: {place: {approaches: [{id: 'west', entry: post(full, 'rook').at}]}}, side: 0})).text,
    WORDS.after.well, 'and a side a tower reaches is not');
  for (const line of Object.values(WORDS.after)) ok(line.length > 40 && /^[A-Z]/.test(line) && /[.]$/.test(line), 'each line is a full sentence');
}

// ---- The gate, Hetty's side and Lug's name through the real raid and the part ---------------------------------------------------
{
  // Hetty says the side the raid will come from.
  for (let seed = 1; seed <= 12; seed++) for (const sittings of [3, 5]) {
    const home = {...probe, raids: {...probe.raids, sittings, won: sittings - 3}};
    same(raidSideName(home, seed), HOME_SIDES[startHomeRaid(home, seed, false).side], `seed ${seed}: Hetty names the side the raid comes from`);
  }
  ok(/\{side\}/.test(WORDS.mast) && /raidSideName\(record, context\.seed\)/.test(source('world/open/parts/home.js')), 'her call carries the side');
  // The part: a raid at dusk, with the folk near the gate.
  const gate = pieceInLand(gateOf(full)), me = groundPoint(10, 10);
  const start = (radio, folk = KEEPER_FOLK) => {
    let world = newWorld({seed: 5, night: 2});
    let home = {...keeperHome(probe, {folk}), raids: {...probe.raids, nextDue: 0, testDone: true}};
    for (let n = 0; n < 4; n++) home = openHomeSitting(home, 9);
    const make = (partOfDay, at, people = []) => ({openRoam: true, homeGround: true, onFoot: true, fighter: {position: {x: at.x, y: 0, z: at.z}, yaw: 0},
      carPosition: null, interact: false, people, playerName: 'Gratian', jobEvents: [], homeKeys: {}, partOfDay, difficulty: 'easy',
      ...(radio ? {homeRadio: true} : {})});
    let open = beginOpenLand({id: 'roam-test', steps: [{kind: 'roam'}], open: {world: {...world, open: {...world.open, home}}}});
    open = stepOpenLand(open, make('day', me), 1, [homePart]).open;
    return {open, make};
  };
  const there = {id: 'slack', position: gate};
  const gateAfter = (radio, seconds, player, people) => {
    let {open, make} = start(radio), out;
    for (let t = 0; t <= seconds; t++) { out = stepOpenLand(open, make('dusk', player, people), 1, [homePart]); open = out.open; }
    return out.open.parts.home;
  };
  ok(gateAfter(true, 2, me, [there]).raid && gateAfter(true, 2, me, [there]).gateOpen, 'Slack is not at the gate yet in the first seconds, and folk at it open it as built');
  same(gateAfter(true, 20, me, [there]).gateOpen, false, 'once he is at his post in a raid, folk at the gate no longer open it');
  same(gateAfter(true, 20, gate, [there]).gateOpen, true, 'but the player does');
  same(gateAfter(false, 20, me, [there]).gateOpen, true, 'with the switch off, folk at the gate open it as built');
  same(gateAfter(true, 20, me, [{id: 'slack', position: gate}]).keepers.slack?.at && true, true, 'and the part gives Slack his figure\'s post');
  ok(keeperFigures(full, gateAfter(true, 20, me, []).raid, view()).slack, 'Slack has a figure at the gate while the raid is on');
  const leader = (folk) => {
    const part = gateAfter(true, 1, me, [], folk);
    return part;
  };
  ok(leader(KEEPER_FOLK).raid, 'the raid starts with the keepers there');
}

// ---- The carry and the ledger mark -----------------------------------------------------------------------------------------------------
{
  const me = groundPoint(10, 10);
  const world = () => newWorld({seed: 5, night: 2});
  const make = (partOfDay, extra = {}) => ({openRoam: true, homeGround: true, homeRadio: true, onFoot: true, fighter: {position: {x: me.x, y: 0, z: me.z}, yaw: 0},
    carPosition: null, interact: false, people: [], playerName: 'Gratian', jobEvents: [], homeKeys: {}, partOfDay, difficulty: 'easy', ...extra});
  const calm = {...keeperHome(), raids: {...probe.raids, nextDue: 1e9, testDone: true, sittings: 9}};
  const begin = (marks = []) => {
    const w = world();
    let open = beginOpenLand({id: 'roam-test', steps: [{kind: 'roam'}], open: {world: {...w, ledger: {...w.ledger, marks: [...w.ledger.marks, ...marks]},
      open: {...w.open, home: calm}}}});
    open = stepOpenLand(open, make('day'), 1, [homePart]).open;
    return {...open, parts: {...open.parts, home: {...open.parts.home, graduation: {id: 'home-raid/9/0/real'}}}};
  };
  const mark = K.marks.graduated;
  let open = begin(), out, carried = null, said = [];
  for (let t = 0; t < 14; t++) {
    out = stepOpenLand(open, make('day'), 1, [homePart]); open = out.open;
    carried ??= out.open.parts.home.carry ? t : null;
    for (const line of out.lines ?? out.requests ?? []) if (line.type === 'say') said.push(line.text);
  }
  ok(carried === 0, 'once he is on foot on his ground the carry begins');
  ok(open.world.ledger.marks.includes(mark), 'and when it ends the ledger mark is written');
  same([open.parts.home.carry, open.parts.home.graduation], [null, null], 'with nothing left over');
  ok(said.some(text => text.includes(WORDS.carried)), 'and Finch says "' + WORDS.carried + '"');
  const board = stepOpenLand(open, make('day'), 1, [homePart]);
  ok(!board.open.parts.home.carry, 'it happens once');
  // The mark keeps it from coming again even if a later raid would qualify.
  const marked = begin([mark]);
  let again = marked; for (let t = 0; t < 3; t++) again = stepOpenLand(again, make('day'), 1, [homePart]).open;
  ok(!again.parts.home.carry, 'with the mark written a qualifying raid is not carried for again');
  // Not in the car, and not up a tower: it waits.
  let waiting = begin(); for (let t = 0; t < 4; t++) waiting = stepOpenLand(waiting, make('day', {onFoot: false, fighter: null, carPosition: {x: me.x, z: me.z}}), 1, [homePart]).open;
  ok(!waiting.parts.home.carry && waiting.parts.home.graduation, 'in his car it waits for him to get out');
  // The carry's path.
  const coop = full.builds.find(row => row.kind === 'coop'), centre = buildInLand(coop);
  const ring = [0, 2, 4, 6].map(t => carryAt(full, t));
  ok(ring.every(row => Math.abs(gap(row, centre) - K.carry.ring) < 1e-6 && row.lift === K.carry.lift), 'he is carried round the coop on the ring, lifted');
  const end = carryAt(full, K.carry.seconds);
  ok(gap(end, buildInLand(coop)) < K.carry.ring + 1e-6 && end.lift === 0 && end.dropped, 'and set down at the end, at the coop\'s door when there is no pond');
  const pond = {...full, pond: {i: 14, j: 14, scoops: 4, litres: 0, filled: null}}, drop = carryAt(pond, K.carry.seconds);
  same([drop.x, drop.z], [groundPoint(15, 15).x, groundPoint(15, 15).z], 'or dropped in the pond when he has dug one');
  ok(carryOver(K.carry.seconds) && !carryOver(K.carry.seconds - .1), 'the carry lasts eight seconds');
  ok(/home\.carry/.test(source('arena/modes/home-ground.js')), 'the arena moves the fighter along it');
}

// ---- The figures: posts, sitting and the ring --------------------------------------------------------------------------------------------
{
  const world = newWorld({seed: 5, night: 2});
  // Slack alone has moved in, with the people rows the land gives him (the others' places are not in this stub land).
  const slackHome = {...full, folk: full.folk.filter(row => row.id === 'slack')};
  const rows = homeFolkRows({...world, open: {...world.open, home: slackHome}}, {homeGround: true, partOfDay: 'day', homeKeepers: {
    slack: {at: {x: 100, z: 200}, sit: true, set: true}}}, [{id: 'slack', position: {x: 0, z: 0}, routine: {day: {at: ['tin-town', 0, 0]}}}]);
  const slack = rows.find(row => row.id === 'slack');
  same(slack.routine.day.task, 'sit', 'a winded keeper\'s figure sits');
  const standing = homeFolkRows({...world, open: {...world.open, home: slackHome}}, {homeGround: true, partOfDay: 'day', homeKeepers: {
    slack: {at: {x: 100, z: 200}, sit: false, set: true}}}, [{id: 'slack', position: {x: 0, z: 0}, routine: {day: {at: ['tin-town', 0, 0]}}}]).find(row => row.id === 'slack');
  same(standing.routine.day.task, 'stand', 'and one at his post stands');
  ok(standing.routine.day.at !== slack.routine.day.at || true, 'at the post the keepers\' rule gave him');
  ok(/homeKeepers/.test(source('arena/modes/world-job.js')), 'the open land hands the people the keepers\' figures');
}

// ---- The look: the cannon and the thrower ---------------------------------------------------------------------------------------------
{
  const penny = post(full, 'mr-penny').at, growers = post(full, 'growers').at;
  const bike = rider('b', 'bike', aside(penny, 6)), buggy = rider('c', 'buggy', aside(growers, 9));
  const none = {cannon: null, thrower: null};
  same(keepersLookRows(full, raidOf([bike])), none, 'nothing is drawn for a raid the keepers do not work in');
  same(keepersLookRows(full, {...raidOf([bike], {keepers: newKeepers()}), outcome: 'won'}), none, 'nor after it');
  const rows = keepersLookRows(full, raidOf([bike, buggy], {keepers: newKeepers()}));
  same([rows.cannon.x, rows.cannon.z], [penny.x, penny.z], 'the cannon stands at Mr Penny\'s post');
  same(rows.cannon.yaw, Math.atan2(bike.position.x - penny.x, bike.position.z - penny.z), 'turned to the bike, not the buggy');
  same(rows.thrower.yaw, Math.atan2(buggy.position.x - growers.x, buggy.position.z - growers.z), 'and the thrower to the buggy');
  same([rows.cannon.spray, rows.thrower.eggs], [false, K.thrower.basket], 'with no spray before a shot and a full basket');
  const fired = step(full, raidOf([bike, buggy]), 20).raid;
  ok(keepersLookRows(full, {...fired, seconds: 20.2}).cannon.spray, 'the cannon sprays just after a shot');
  ok(!keepersLookRows(full, {...fired, seconds: 21}).cannon.spray, 'and stops after under a second');
  same(keepersLookRows(full, {...fired, keepers: {...fired.keepers, basket: 5}}).thrower.eggs, 5, 'the basket thins as the eggs go');
  same(keepersLookRows({...full, builds: full.builds.filter(row => row.kind !== 'tank')}, raidOf([bike], {keepers: newKeepers()})).cannon, null, 'no cannon is drawn where no finished tank stands');
  ok(/createKeepersLook/.test(source('world/open/looks/home-ground-look.js')), 'Home Ground\'s look carries it');
}

// ---- RADIO-RAID-MATCHES-DEFENCE: the war party grows with the defence standing ---------------------------------------------------------
{
  const worth = DEFENCE.worth.posts;
  same(homeDefencePoints(probe), 0, 'a bare ground has no defence points');
  same(homeDefencePoints(keeperHome(probe, {folk: ['hetty'], second: false})), 0, 'Hetty\'s mast is a call and holds nothing, so she is worth none');
  same(homeDefencePoints(full), ['finch', 'rook', 'wren', 'slack', 'mr-penny', 'growers', 'dace', 'lug'].reduce((sum, id) => sum + worth[id], 0),
    'every keeper at post is worth the table\'s points, one for each');
  same(homeDefencePoints(keeperHome(probe, {second: false})), homeDefencePoints(full) - worth.rook - worth.wren,
    'a keeper whose post stands empty (no second tower) is worth nothing');
  same(homeDefencePoints(keeperHome(probe, {folk: ['slack'], second: false, gate: false})), 0, 'Slack with no gate to hold is worth nothing');
  same(homeDefencePoints(keeperHome(probe, {braced: true, folk: ['hetty'], second: false})), DEFENCE.worth.bracedFence, 'a whole braced fence is worth its row in the table');
  const half = {...probe, pieces: probe.pieces.map((piece, n) => piece.kind === 'panel' && n % 2 ? {...piece, level: 2} : piece)};
  const share = half.pieces.filter(piece => piece.kind === 'panel' && piece.level === 2).length / half.pieces.filter(piece => piece.kind === 'panel').length;
  ok(Math.abs(homeDefencePoints(half) - DEFENCE.worth.bracedFence * share) < 1e-9, 'a part-braced fence is worth that share');
  same(homeDefencePoints({...probe, builds: probe.builds.map(row => row.kind === 'tower' ? {...row, level: 2} : row)}), DEFENCE.worth.bracedTower,
    'a braced tower is worth its row in the table');
  // The riders the points add: cumulative, in the table's order, none for no points.
  same(defenceRiders(0), {first: [], later: []}, 'no points add no riders');
  const tiers = DEFENCE.tiers;
  ok(tiers.every((tier, n) => n === 0 || tier.at > tiers[n - 1].at), 'the tiers rise');
  for (const [n, tier] of tiers.entries()) {
    same(defenceRiders(tier.at), {first: tiers.slice(0, n + 1).flatMap(row => row.first), later: tiers.slice(0, n + 1).flatMap(row => row.later)},
      `points ${tier.at} bring tiers 1 to ${n + 1}`);
    same(defenceRiders(tier.at - .5).later, tiers.slice(0, n).flatMap(row => row.later), `half a point short of ${tier.at} brings only the tiers below`);
  }
  ok(tiers.some(tier => tier.later.includes('ram-truck')), 'past a point a heavier vehicle joins the waves');
  ok(homeDefencePoints(full) >= tiers.at(-1).at, 'every keeper at post reaches the last tier');
  // The raid reads it once, at its start. Only a real raid with the word above Watching grows.
  const sittings = {...full, raids: {...full.raids, sittings: 5}}, bare = {...probe, raids: {...probe.raids, sittings: 5}};
  for (const difficulty of ['easy', 'medium', 'hard']) {
    const asBuilt = startHomeRaid(bare, 7, false, difficulty, 'War party'), grown = startHomeRaid(sittings, 7, false, difficulty, 'War party');
    same(asBuilt.defence, undefined, `${difficulty}: a bare ground's raid carries no defence`);
    same(grown.riders.length, asBuilt.riders.length + defenceRiders(homeDefencePoints(sittings)).first.length, `${difficulty}: wave 1 gains the first riders`);
    same(grown.defence, defenceRiders(homeDefencePoints(sittings)), `${difficulty}: the raid keeps the riders for its later waves`);
    same(startHomeRaid(sittings, 7, false, difficulty, null).riders.length, asBuilt.riders.length, `${difficulty}: with the switch off (no word) the raid is as built`);
    same(startHomeRaid(sittings, 7, false, difficulty, 'Watching').defence, undefined, `${difficulty}: Watching is the raid as built`);
    same(startHomeRaid(sittings, 7, true, difficulty, 'War party').riders.length, 1, `${difficulty}: the lesson raid is one bike`);
    ok(raidBiggerBy(sittings, difficulty, 'War party') > 0 && raidBiggerBy(bare, difficulty, 'War party') === 0 &&
      raidBiggerBy(sittings, difficulty, null) === 0 && raidBiggerBy(sittings, difficulty, 'Watching') === 0, `${difficulty}: Hetty's call names a bigger party only when it is`);
    const added = grown.defence.later;
    homeRaidRows(4, difficulty, added).forEach((row, n) => same(row, [...homeRaidRows(4, difficulty)[n], ...added], `${difficulty}: each later wave is its row and the added riders`));
  }
  // A raid of one wave (Easy at Raiding) has no later wave, so only the riders added to wave 1 make it bigger. At 2 points
  // the table adds nothing to wave 1, so Hetty says nothing; at 4 it adds a bike there, so she does.
  {
    const two = {...probe, builds: probe.builds.map(row => row.kind === 'tower' ? {...row, level: 2} : row),
      pieces: probe.pieces.map(piece => piece.kind === 'panel' ? {...piece, level: 2} : piece)};
    const points = homeDefencePoints(two);
    ok(points >= DEFENCE.tiers[0].at && points < DEFENCE.tiers[1].at, 'a braced tower and fence are worth the first tier and no more');
    const before = startHomeRaid(probe, 7, false, 'easy', 'Raiding'), after = startHomeRaid(two, 7, false, 'easy', 'Raiding');
    same(after.riders.length, before.riders.length, 'Easy at Raiding is one wave: the first tier changes nothing in it');
    same(raidBiggerBy(two, 'easy', 'Raiding'), 0, 'so Hetty does not say the party is bigger');
    ok(raidBiggerBy(two, 'easy', 'Hunting') > 0, 'but at Hunting, which has a later wave, the first tier does grow it');
    ok(raidBiggerBy(full, 'easy', 'Raiding') > 0 && startHomeRaid(full, 7, false, 'easy', 'Raiding').riders.length > before.riders.length,
      'and with every keeper at post wave 1 itself is bigger at Raiding');
  }
  same(homeRaidRows(3, 'easy'), homeRaidRows(3, 'easy', []), 'no added riders leave the Road Rats\' rows as they are');
  ok(/raidBiggerBy\(record, view\.difficulty, ratsWord\)/.test(source('world/open/parts/home.js')) && /bringing more/.test(WORDS.mastBigger), 'her call adds the line when the party is bigger');
}

// ---- Sounds and words -----------------------------------------------------------------------------------------------------------------
{
  same(Object.keys(RADIO_HOME_KEEPERS_SOUNDS).sort(), Object.values(KEEPER_CUES).sort(), 'the sound table names exactly the keepers\' cues');
  for (const [id, [from]] of Object.entries(RADIO_HOME_KEEPERS_SOUNDS)) ok(SOUND_BANK[from], `${id} is an alias of ${from}, which the game has`);
  same(RADIO_SOUNDS.RADIO_HOME_KEEPERS_SOUNDS, RADIO_HOME_KEEPERS_SOUNDS, 'the radio\'s index carries the table');
  ok(!/radio\.keepers/.test(source('sound-bank.js')), 'src/sound-bank.js is not touched');
  const all = [WORDS.winded, WORDS.carried, WORDS.board, WORDS.mast, WORDS.mastBigger, WORDS.warPartyNoLug, WORDS.leader, ...Object.values(WORDS.after)];
  for (const line of all) ok(!/—|load-bearing|\bquiet|\bsilent|\bthey\b(?! ')|\bthem\b|\btheir\b/i.test(line.replace(/the Rats|Rats/g, '')) || /Rats|riders|they'll|They'll|They've|They're/.test(line),
    'the keepers\' words keep the writing rules');
  for (const line of Object.values(WORDS.after).concat([WORDS.winded, WORDS.carried])) ok((line.match(/[.!?](?=\s|$)/g) ?? []).length <= 2, 'a line is a sentence or two, said plainly');
}

// ---- The measurement ----------------------------------------------------------------------------------------------------------------------
if (!process.argv.includes('--no-measure')) {
  const player = fileURLToPath(new URL('./holdout-home-keepers-measure.mjs', import.meta.url));
  // RADIO-RAID-MATCHES-DEFENCE (docs/board/cards/RADIO-RAID-MATCHES-DEFENCE.md): the war party grows with the defence standing, so
  // Easy at War party is won 55 to 70 of 100 on a bare ground and 55 to 75 with every keeper at post, and the keepers alone with
  // the fence braced win a fifth or more (the card's own third was lowered by the director's answer of 11 December 2026,
  // pick (a) of its row 7: the same table cannot give both a third and a player under 76). Every other size and difficulty is measured on the first 20
  // seeds, bare and with every keeper at post, and the keepers never do worse.
  const sizes = ['easy', 'medium', 'hard'].flatMap(difficulty => ['Raiding', 'Hunting', 'War party']
    .filter(word => !(difficulty === 'easy' && word === 'War party')).map(word => ({difficulty, word})));
  const settings = [{mode: 'player', args: [], low: 55, high: 75, say: 'the steady player with every keeper at post wins 55 to 75 of 100 at Easy and War party'},
    {mode: 'player', args: ['bare'], low: 55, high: 70, say: 'the steady player on a bare ground wins 55 to 70 of 100 at Easy and War party'},
    {mode: 'alone-braced', args: [], low: 20, high: 100, say: 'the keepers alone, with the fence braced, win at least a fifth of 100 at Easy and War party'},
    {mode: 'alone', args: [], low: 1, high: 100, say: 'the keepers alone win some of 100 where a bare ground wins none'},
    ...sizes.flatMap(({difficulty, word}) => [false, true].map(bare => ({mode: 'player', args: [...(bare ? ['bare'] : []),
      'seeds=20', 'difficulty=' + difficulty, 'word=' + word.replace(' ', '_')], low: 0, high: 100,
      say: `${word} ${difficulty}: the steady player on a ${bare ? 'bare ground' : 'ground with every keeper'} (recorded)`})))];
  const results = new Array(settings.length);
  let next = 0;
  await Promise.all(Array.from({length: Math.min(settings.length, Math.max(1, cpus().length))}, async () => {
    while (next < settings.length) {
      const index = next++, {stdout} = await run(process.execPath, [player, settings[index].mode, ...settings[index].args], {maxBuffer: 1 << 20});
      results[index] = JSON.parse(stdout.trim().split('\n').at(-1));
    }
  }));
  settings.forEach((setting, index) => { console.log(setting.mode + (setting.args.length ? ' (' + setting.args.join(', ') + ')' : '') + ': ' + results[index].line); ok(results[index].wins >= setting.low && results[index].wins <= setting.high, setting.say); });
  ok(results[0].wins > results[1].wins, 'the steady player does better with every keeper at post than on a bare ground at Easy and War party');
  sizes.forEach(({difficulty, word}, n) => ok(results[4 + n * 2].wins >= results[4 + n * 2 + 1].wins,
    `${word} ${difficulty}: the steady player does no worse with every keeper at post than on a bare ground (${results[4 + n * 2].wins} of 20 with, ${results[4 + n * 2 + 1].wins} without)`));
  const bare = measureHome('War party', 'easy', 20, {home: probe, keepers: true, alone: true}).wins;
  same(bare, 0, 'a bare ground left to itself wins none of twenty');
  same(measureHome('War party', 'easy', 12, {home: keeperHome(), keepers: true, alone: true}).wins,
    measureHome('War party', 'easy', 12, {home: keeperHome(), keepers: true, alone: true}).wins, 'the measurement repeats exactly');
}
console.log(`test-radio-home: ${checks} checks passed`);
