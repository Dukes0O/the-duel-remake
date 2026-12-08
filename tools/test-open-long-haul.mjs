// The long haul in the open land (OPEN-T-ROAD part 1): the notice, the three ways to the bend, the Rats' price, the
// broken axle, the stand or the cut, the way home and the second haul. Memory-only worlds; no graphics.
import assert from 'node:assert/strict';
import story from '../src/story/threads/content/long-haul.js';
import {namedThrow} from '../src/story/ledger.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns, threadsAtBankedHearth} from '../src/world/open/parts/threads.js';
import {missionsPart, abandonOpenMission} from '../src/world/open/parts/missions.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {longHaulPlace, longHaulPatience, cartLoadsAtTheBend} from '../src/world/open/content/long-haul-places.js';
import {siteSpot} from '../src/world/open/site-rule.js';
import {landMarks} from '../src/world/scablands-picture.js';
import {FRIEND_STORIES, friendStory} from '../src/world/open/content/friends-threads.js';
import {createHaulerLook} from '../src/world/open/looks/stranded-hauler-look.js';
import {playFriendsHeadless, pageFunctions, pageSource} from './open-friends-harness.mjs';
import {run as scenario} from './scenarios/open-long-haul.mjs';

const id = story.id;
assert.ok(OPEN_THREADS.includes(story), 'the open-land roster includes The long haul');
const apply = (world, effects, key = 'fixture') => applyEffects(world, {id: key, effects}).world;
// Marks of other storylines are written in full; this storyline's own marks are written without its name.
const others = /^(stranded-hauler|mall-road-toll|whose-tools)\//;
const marks = (...names) => names.map(name => ({type: 'mark', id: others.test(name) ? name : id + '/' + name}));
const base = (effects = []) => apply(newWorld({seed: 1234, night: 7, embers: 8}), [{type: 'find', site: 'bus-ring'}, ...effects]);
const from = (beat, effects = []) => base([{type: 'thread', id, to: beat}, ...effects]);
const P = spot => longHaulPlace([id, spot], base());
const parts = [createThreadsPart([story]), missionsPart];
const begin = world => beginOpenLand({id: 'roam', steps: [{kind: 'roam'}], open: {world}});
const frame = (open, at, extra = {}, dt = .1) => stepOpenLand(open, {openRoam: true, checkpointsEnabled: true,
  partOfDay: 'day', player: {position: at}, carPosition: at, missionHeightAt: () => 0, ...extra}, dt, parts);
const step = (...args) => frame(...args).open;
const record = open => open.world.open.threads[id];
const has = (open, name) => open.world.ledger.marks.includes(id + '/' + name);
const said = result => result.requests.filter(row => row.type === 'say').map(row => row.text);
const talk = (open, beat, value, at, extra = {}) => {
  const scene = id + '/' + beat + '/decision';
  return step(open, at, {jobEvents: [{type: 'talkChoice', scene, id: scene + '/' + value}], ...extra});
};
const active = open => open.parts.missions.active;
// Drive beside the convoy until the leg ends. `riders` puts a rider beside the cart for the whole leg.
function driveLeg(open, {riders = false, wreck = false} = {}) {
  for (let i = 0; i < 2000 && active(open)?.mission.kind === 'escort'; i++) {
    const {truck} = active(open).state;
    const cart = {x: truck.x - Math.sin(truck.heading) * 8, z: truck.z - Math.cos(truck.heading) * 8};
    const road = riders ? {id: active(open).id, cars: [{id: 'rat', x: cart.x, z: cart.z, fighting: true}]} : undefined;
    open = step(open, truck, {road, combatWrecking: wreck}, .25);
  }
  return open;
}
const board = longHaulPlace(['tin-town', 'board'], base()) ?? {x: 5988, z: 18};
const signAt = openThreadSigns({world: from('sign'), view: {checkpointsEnabled: true}}).find(row => row.id === id);

// 1. With story-choices off nothing of it loads. With it on, the director offers it from Night 3 once the Bus Ring is
// found, on an even nightly draw like The night mail's.
const drawn = (night, wins) => Array.from({length: 60}, (_, n) => n + 1).find(seed =>
  namedThrow({seed}, id + '/night-' + night + '/start', .5) === wins);
const offeredOn = (night, seed, found = true) => threadsAtBankedHearth({world: apply(newWorld({seed, night, embers: 8}),
  found ? [{type: 'find', site: 'bus-ring'}] : []), view: {checkpointsEnabled: true}}, [story]).open.threads[id]?.beat;
assert.equal(threadsAtBankedHearth({world: base(), view: {checkpointsEnabled: false}}, [story]).open.threads[id], undefined);
assert.equal(offeredOn(7, drawn(7, true)), 'sign');
assert.equal(offeredOn(7, drawn(7, false)), undefined, 'the night draw can pass the haul by');
assert.equal(offeredOn(7, drawn(7, true), false), undefined, 'no notice before the Bus Ring is found');
assert.equal(offeredOn(2, drawn(2, true)), undefined, 'no notice on Night 2');
assert.equal(offeredOn(3, drawn(3, true)), 'sign');
assert.ok(!openThreadSigns({world: from('sign'), view: {checkpointsEnabled: false}}).some(row => row.id === id));
assert.equal(record(stepOpenLand(begin(from('sign')), {openRoam: true, checkpointsEnabled: false, onFoot: true,
  player: {position: signAt.at}, carPosition: signAt.at}, .1, parts).open).beat, 'sign', 'with the switch off the notice is not read');

// 2. The notice is on Tin Town's board and is read on foot beside it, where Tally is pinning it up.
assert.equal(signAt.sign.kind, 'notice');
assert.ok(Math.hypot(signAt.at.x - board.x, signAt.at.z - board.z) < 1);
assert.equal(record(step(begin(from('sign')), signAt.at)).beat, 'sign', 'a car beside the board does not read it');
assert.equal(record(step(begin(from('sign')), {x: signAt.at.x + 20, z: signAt.at.z}, {onFoot: true})).beat, 'sign');
const read = frame(begin(from('sign')), signAt.at, {onFoot: true});
assert.equal(record(read.open).beat, 'loading');
assert.deepEqual(said(read), ['Tally: ' + story.beats.sign.lines[0].words, story.beats.sign.thoughts[0]]);
assert.ok(read.events.some(row => row.cue === 'open.haul.notice'));
const standing = stepOpenLand(begin(from('sign')), {player: {position: signAt.at}, carPosition: signAt.at,
  checkpointsEnabled: true, openRoam: true, onFoot: true, partOfDay: 'day'}, .1, [peoplePart]).open.parts.people.cast;
assert.ok(standing.some(row => row.id === 'tally' && Math.hypot(row.position.x - board.x, row.position.z - board.z) < 3),
  'Tally stands at the board while the notice is up');

// 3. Ignored for four banked nights: the parts stay at the Ring, and Gasket says so there.
const later = (world, night) => ({...world, ledger: {...world.ledger, night}});
assert.equal(record(step(begin(later(from('sign'), 10)), P('ring-gate'))).end, null, 'three nights is not yet four');
const left = step(begin(later(from('sign'), 11)), P('ring-gate'));
assert.equal(record(left).end, 'unanswered');
assert.ok(has(left, 'notice-left'));
const gasket = siteSpot('bus-ring', base().open.landSeed, 'gasket');
assert.equal(longHaulPlace(['bus-ring', 'gasket'], base()), null, "the haul leaves the Ring's own spots to the land");
const told = frame(step(left, gasket, {onFoot: true}), gasket, {onFoot: true, interact: true});
assert.ok(said(told).some(text => text.startsWith('Gasket: Tally drove off with her cart empty.')));

// 4. At the Ring the crossings change what is said, and the big map shows the three ways to choose by driving.
const loadingLines = effects => said(frame(begin(from('loading', effects)), P('ring-gate'), {onFoot: true}));
assert.equal(loadingLines([]).length, 3);
assert.ok(loadingLines(marks('stranded-hauler/helped')).some(text => text.includes('watching the Mall Road last week')));
assert.ok(loadingLines(marks('mall-road-toll/gate-broken')).some(text => text.includes('The pole is gone')));
assert.ok(!loadingLines(marks('mall-road-toll/gate-broken')).some(text => text.includes('If Sump has his pole')));
assert.ok(loadingLines(marks('whose-tools/ring-refused-the-rats')).some(text => text.startsWith("Gasket: I've turned the Rats' work away")));
let open = step(begin(from('loading')), P('ring-gate'), {onFoot: true});
const shown = frame(open, P('ring-gate'), {onFoot: true}).requests.find(row => row.type === 'missionDestinations');
assert.deepEqual(shown.places.map(row => row.id).sort(), ['crow', 'mall', 'whites']);
// ROUTE-NAMES-NOT-NULL: each way carries its name to the map, and a mark the register cannot name is not drawn as NULL.
assert.deepEqual(shown.places.map(row => row.name).sort(), ["The Crow's Step", 'The Mall Road', 'Across the Whites'].sort());
{
  const labels = havens => landMarks({world: open.world, havens}).places.map(place => place.label);
  const named = labels(shown.places);
  for (const name of ["The Crow's Step", 'The Mall Road', 'Across the Whites']) assert.ok(named.includes(name), name + ' is on the map');
  assert.ok(!landMarks({world: open.world, havens: [{id: 'nameless-way', x: 0, z: 0}]}).places.some(place => place.id === 'nameless-way'),
    'a nameless mark is left off the map');
  for (const {id} of FRIEND_STORIES) for (const [scene, staging] of Object.entries(friendStory(id).scenes ?? {}))
    if (staging.identifyDestinations) for (const [way, row] of Object.entries(staging.destinations ?? {}))
      assert.ok(typeof row.name === 'string' && row.name, id + '/' + scene + ' names its way ' + way + ' for the map');
}
for (const way of ['mall', 'crow', 'whites']) {
  const chosen = step(step(open, P('ring-gate'), {onFoot: true}), P(way + '-way'));
  assert.equal(record(chosen).beat, way + '-leg');
  assert.ok(has(chosen, 'chose/' + way));
}

// 5. Each way is its own leg to the same bend: the Whites only after dark, and a wreck ends the haul in a tow.
const legOf = way => from(way + '-leg');
for (const way of ['mall', 'crow', 'whites']) {
  const dark = way === 'whites' ? {partOfDay: 'dark'} : {};
  if (way === 'whites') assert.equal(active(step(begin(legOf(way)), P('ring-out'))), undefined, 'the Whites wait for dark');
  const started = step(begin(legOf(way)), P('ring-out'), dark);
  assert.equal(active(started)?.mission.kind, 'escort');
  assert.deepEqual(active(started).state.route.path.at(-1), longHaulPlace('haul-meet', base()));
  assert.equal(record(driveLeg(started)).beat, 'offer');
  const wrecked = step(started, P('ring-out'), {combatWrecking: true, ...dark});
  assert.equal(record(wrecked).beat, 'stranded');
  const tow = frame(wrecked, P('ring-out'));
  assert.equal(record(tow.open).beat, 'again');
  assert.ok(has(tow.open, 'haul-interrupted'));
}
const lengths = ['mall', 'crow', 'whites'].map(way => active(step(begin(legOf(way)), P('ring-out'), {partOfDay: 'dark'})).state.route.length);
assert.ok(lengths[0] < lengths[1] && lengths[0] < lengths[2], 'the Ridge Road is the short way: ' + lengths.map(Math.round));

// 6. The rider's price at the bend: one load the first time, both cart loads after a paid first haul.
const rider = P('sumps-rider'), onFoot = {onFoot: true};
const offer = (effects = []) => step(begin(from('offer', effects)), rider, onFoot);
assert.ok(!frame(begin(from('offer')), P('meet')).requests.some(row => row.type === 'talk'), 'the rider talks to a driver on foot');
const offered = frame(begin(from('offer')), rider, onFoot).requests.find(row => row.type === 'talk');
assert.deepEqual(offered.scene.choices.map(row => row.id.split('/').pop()), ['pay', 'refuse']);
const repeatOffer = frame(begin(from('offer', marks('second-run', 'paid-a-load'))), rider, onFoot).requests.find(row => row.type === 'talk');
assert.deepEqual(repeatOffer.scene.choices.map(row => row.id.split('/').pop()), ['pay-two', 'refuse']);
const paid = talk(offer(), 'offer', 'pay', rider, onFoot);
assert.equal(record(paid).beat, 'paid-leg');
assert.ok(has(paid, 'paid-a-load'));
const paidTwo = talk(offer(marks('second-run', 'paid-a-load')), 'offer', 'pay-two', rider, onFoot);
assert.equal(record(paidTwo).beat, 'paid-two-leg');
assert.ok(has(paidTwo, 'paid-two-loads'));
assert.equal(record(talk(offer(), 'offer', 'refuse', rider, onFoot)).beat, 'refused-leg');
const atOffer = stepOpenLand(offer(), {player: {position: P('meet')}, carPosition: P('meet'), checkpointsEnabled: true,
  openRoam: true, partOfDay: 'day'}, .1, [peoplePart]).open.parts.people.cast;
assert.ok(atOffer.some(row => row.id === 'sumps-rider'), "Sump's rider waits at the bend");

// 7. A paid leg is quiet; a refused leg brings riders: two, two more if the Ring turned the Rats away, and one more on
// the Mall Road when Sump's gate is gone.
assert.equal(active(step(begin(from('paid-leg')), P('meet'))).mission.cars, 0);
const riders = effects => active(step(begin(from('refused-leg', effects)), P('meet'))).mission.cars;
assert.equal(riders([]), 2);
assert.equal(riders(marks('whose-tools/ring-refused-the-rats')), 4);
assert.equal(riders(marks('mall-road-toll/gate-broken', 'chose/mall')), 3);
assert.equal(riders(marks('mall-road-toll/gate-broken', 'chose/crow')), 2, 'the gate counts only on the Mall Road');
assert.equal(riders(marks('whose-tools/ring-refused-the-rats', 'mall-road-toll/refused-together', 'chose/mall')), 5);
assert.equal(record(driveLeg(step(begin(from('paid-leg')), P('meet')))).beat, 'paid-break');
const refusedLeg = () => step(begin(from('refused-leg')), P('meet'));
const kept = driveLeg(refusedLeg());
assert.equal(record(kept).beat, 'break');
assert.equal(cartLoadsAtTheBend(kept.world), 2);
const robbed = driveLeg(refusedLeg(), {riders: true});
assert.equal(record(robbed).beat, 'break');
assert.ok(has(robbed, 'cart-picked-clean') || has(robbed, 'lost-a-load'));
assert.equal(cartLoadsAtTheBend(robbed.world), has(robbed, 'cart-picked-clean') ? 0 : 1);
const overrun = step(refusedLeg(), P('meet'), {combatWrecking: true});
assert.equal(record(overrun).beat, 'lost-haul');
const lost = frame(overrun, P('meet'));
assert.equal(record(lost.open).beat, 'again');
assert.ok(has(lost.open, 'cart-lost') && has(lost.open, 'load-lost'));
assert.equal(lost.open.world.open.feuds['road-rats'], 'Raiding', 'losing the haul starts a feud with the Road Rats');

// 8. The axle breaks at the bend; the player stays for the minute or cuts the cart loose.
const breakFrom = (beat, effects = []) => frame(begin(from(beat, effects)), P('axle-bend'));
const paidBreak = breakFrom('paid-break');
assert.equal(record(paidBreak.open).beat, 'axle');
assert.ok(said(paidBreak).some(text => text.includes('Those riders have stopped like they said they would')));
assert.ok(paidBreak.events.some(row => row.cue === 'open.haul.axle'));
assert.ok(said(breakFrom('break')).some(text => text.includes('I can see the Rats coming back')));
const tally = P('tally-axle');
assert.ok(!frame(paidBreak.open, P('axle-bend')).requests.some(row => row.type === 'talk'), 'Tally asks a driver on foot');
const axleTalk = frame(paidBreak.open, tally, onFoot);
assert.ok(axleTalk.requests.some(row => row.type === 'talk' && row.id === id + '/axle/decision'), 'Tally asks at once');
const axle = axleTalk.open;
assert.equal(record(talk(axle, 'axle', 'hold', tally, onFoot)).beat, 'hold-road');
const cut = talk(axle, 'axle', 'cut', tally, onFoot);
assert.equal(record(cut).beat, 'truck-home');
assert.ok(has(cut, 'cart-lost'));
const truck = active(step(cut, P('axle-bend')));
assert.equal(truck.mission.rule.loadOn, 'truck');
assert.equal(longHaulPatience(step(cut, P('axle-bend'))).cart, false, 'Patience leaves the cart behind');
// Patience is drawn where the haul has her: tipped at the bend while the axle is down, and without the cart once cut.
const look = createHaulerLook(), drawnAt = open => { look.update(open, P('axle-bend'), 5); return look.parts; };
assert.equal(longHaulPatience(begin(from('sign'))), null, 'while the notice is up Patience is left to The stranded hauler');
const atBend = drawnAt(axle), patience = look.root.getObjectByName('Patience');
assert.ok(look.root.visible && Math.hypot(patience.position.x - P('axle-bend').x, patience.position.z - P('axle-bend').z) < 1);
assert.ok(atBend.cart.visible && atBend.cart.rotation.z > 0 && atBend.tyres.filter(row => row.visible).length === 8 * cartLoadsAtTheBend(axle.world));
assert.equal(drawnAt(step(cut, P('axle-bend'))).cart.visible, false);
look.dispose();

// 9. On the paid run Tally gets a quiet minute while the player stays beside her on foot. Getting back in the car
// starts the minute again.
const quiet = from('hold-road', marks('entered/paid-break'));
let mending = step(begin(quiet), P('axle-bend'), {onFoot: true});
assert.equal(active(mending), undefined, 'nobody comes for a paid cart');
for (let i = 0; i < 40; i++) mending = step(mending, P('axle-bend'), {onFoot: true}, 1);
mending = step(mending, P('axle-bend'));
for (let i = 0; i < 40; i++) mending = step(mending, P('axle-bend'), {onFoot: true}, 1);
assert.equal(record(mending).beat, 'hold-road', 'forty seconds twice is not a minute');
const mended = frame(mending, P('axle-bend'), {onFoot: true}, 25);
assert.equal(record(mended.open).beat, 'mended-home');
assert.ok(said(mended).includes("Tally: The wheel is back on. Get in your car and I'll get this lot home."));
assert.ok(mended.events.some(row => row.cue === 'open.haul.repaired'));

// 10. On the refused run the Rats come on foot: drive both out to keep the cart, or lose the haul.
const foot = P('axle-bend');
const stand = step(begin(from('hold-road', marks('entered/break'))), foot, {onFoot: true});
assert.equal(active(stand)?.mission.kind, 'defend');
const fight = (open, won) => {
  if (!won) return step(open, foot, {onFoot: true, fighter: {position: foot, knockedDown: true}});
  const mission = active(open);
  const actors = Object.keys(mission.state.homes).map((actorId, i) => ({id: actorId, position: {...foot, z: foot.z + .95 + .2 * i}}));
  let state = open;
  for (let swings = 0; swings < 10 && active(state)?.id === mission.id; swings++)
    state = step(state, foot, {onFoot: true, actors, brandSwing: true, fighter: {position: foot, yaw: 0, health: 100}}, .6);
  return state;
};
assert.equal(record(fight(stand, true)).beat, 'mended-home');
assert.equal(record(fight(stand, false)).beat, 'lost-haul');

// 11. Home: the mended convoy carries what was left at the bend; the store counts what came home.
const homeLoads = effects => active(step(begin(from('mended-home', effects)), P('axle-bend'))).mission.rule;
const after = (beat, choiceId) => [{type: 'thread', id, to: beat}];
assert.equal(homeLoads([]).load.count, 2);
const homeWorld = applyEffects(applyEffects(from('refused-leg'), {id: id + '/refused-leg/result/some-kept',
  effects: [{type: 'thread', id, to: 'break'}]}).world, {id: 'next', effects: [{type: 'thread', id, to: 'mended-home'}]}).world;
assert.equal(active(step(begin(homeWorld), P('axle-bend'))).mission.rule.load.count, 1);
const paidTwoHome = applyEffects(applyEffects(from('paid-two-leg'), {id: id + '/paid-two-leg/result/all-kept',
  effects: [{type: 'thread', id, to: 'paid-break'}]}).world, {id: 'next', effects: [{type: 'thread', id, to: 'mended-home'}]}).world;
assert.equal(active(step(begin(paidTwoHome), P('axle-bend'))).mission.rule.loadOn, 'truck', 'an empty cart leaves the truck load');
const home = driveLeg(step(begin(from('mended-home')), P('axle-bend')));
assert.equal(record(home).beat, 'delivery');
const store = longHaulPlace(['tin-town', 'store'], base());
const delivered = frame(home, store, {onFoot: true});
assert.equal(record(delivered.open).beat, 'again');
assert.ok(has(delivered.open, 'parts-home'));
assert.ok(delivered.events.some(row => row.cue === 'open.haul.home'));
assert.equal(delivered.open.world.ledger.words.tally, 'Friendly', 'Tally thinks better of the driver who got the parts home');

// 12. Two nights later Tally's next haul waits at the Ring; the second haul plays afresh and ends the storyline.
let again = step(delivered.open, P('tally-store'), {onFoot: true});
const offerAgain = frame(again, P('tally-store'), {onFoot: true, interact: true}).requests.find(row => row.type === 'talk');
assert.deepEqual(offerAgain.scene.choices.map(row => row.id.split('/').pop()), ['finish'], 'the next haul is two nights off');
assert.equal(record(step(again, P('ring-out'))).beat, 'again', 'the Ring is empty the same night');
const twoLater = step(later(again.world, again.world.ledger.night + 2) && begin(later(again.world, again.world.ledger.night + 2)), P('ring-out'));
assert.equal(record(twoLater).beat, 'loading');
assert.ok(has(twoLater, 'second-run'));
const secondLoading = frame(twoLater, P('ring-gate'), {onFoot: true});
assert.ok(said(secondLoading).some(text => text.includes("That's why there's room in the store")), 'the second haul reads the first delivery');
const secondHome = step(begin(from('again', marks('second-run', 'entered/again/again'))), P('tally-store'), {onFoot: true});
const finished = talk(secondHome, 'again', 'finish', P('tally-store'), {onFoot: true});
assert.equal(record(finished).end, 'finished');

// 13. A haul interrupted by closing the land starts its leg again on reload, and the save keeps the record.
const pending = abandonOpenMission(step(begin(legOf('mall')), P('ring-out')));
const memory = settleOpenWorld({}, pending.world);
assert.ok(memory.ok, memory.reason);
const reopened = savedOpenRecord(JSON.parse(JSON.stringify(memory.profile)));
assert.equal(active(step(begin({...pending.world, open: reopened}), P('ring-out'))).mission.id, id + '/mall-leg');

// 14. The browser scenario's page calls parse.
for (const name of Object.keys(pageFunctions)) new Function('return ' + pageSource(name, 'sample'));
const played = await playFriendsHeadless(scenario);
assert.equal(played.open.threads[id].end, 'finished');
assert.ok(['chose/mall', 'paid-a-load', 'parts-home'].every(name => played.ledger.marks.includes(id + '/' + name)));
console.log('The long haul: the notice, the three ways, the price, the axle, the way home and the second haul passed.');
