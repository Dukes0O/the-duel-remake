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
import {longHaulPlace, longHaulPatience, cartLoadsAtTheBend, cartLoadsHome, PAID_MINUTE}
  from '../src/world/open/content/long-haul-places.js';
import {ESCORT_SHADOW} from '../src/world/open/content/mission-kinds.js';
import {allowsCastBody, bodyIdFor} from '../src/world/cast.js';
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
// Drive the leg until it ends. `riders` puts a rider beside the cart for the whole leg. `away(seconds)` says how far
// from the cart the player is at that moment of the leg (none: beside the truck). Every request the leg made is kept.
function driveLeg(open, {riders = false, wreck = false, away = () => 0, requests = []} = {}) {
  for (let i = 0; i < 2000 && active(open)?.mission.kind === 'escort'; i++) {
    const {truck, elapsed} = active(open).state;
    const cart = {x: truck.x - Math.sin(truck.heading) * 8, z: truck.z - Math.cos(truck.heading) * 8};
    const off = away(elapsed), at = off ? {x: cart.x + off, z: cart.z} : truck;
    const road = riders ? {id: active(open).id, cars: [{id: 'rat', x: cart.x, z: cart.z, fighting: true}]} : undefined;
    const result = frame(open, at, {road, combatWrecking: wreck}, .25);
    requests.push(...result.requests);
    open = result.open;
  }
  return open;
}
const ridersSent = requests => requests.filter(row => row.type === 'riders');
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
// LONG-HAUL-ESCORT-STAKES: Tally, a woman of about fifty, is drawn with Walker 7's old drawing (a woman in a leather
// apron) until she has her own body; Marigold's figure is drawn from a man's photograph.
assert.equal(standing.find(row => row.id === 'tally').figure, 'walker-7');
assert.ok(allowsCastBody('tally', bodyIdFor('tally', 'walker-7')), "Tally's stand-in is entered in the cast");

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
  assert.equal(record(driveLeg(started)).beat, 'offer', 'a cart kept guarded reaches the bend whole');
  const wrecked = step(started, P('ring-out'), {combatWrecking: true, ...dark});
  assert.equal(record(wrecked).beat, 'stranded');
  const tow = frame(wrecked, P('ring-out'));
  assert.equal(record(tow.open).beat, 'again');
  assert.ok(has(tow.open, 'haul-interrupted'));
}
const lengths = ['mall', 'crow', 'whites'].map(way => active(step(begin(legOf(way)), P('ring-out'), {partOfDay: 'dark'})).state.route.length);
assert.ok(lengths[0] < lengths[1] && lengths[0] < lengths[2], 'the Ridge Road is the short way: ' + lengths.map(Math.round));

// 5b. LONG-HAUL-ESCORT-STAKES: Sump's lads ride beside the first leg, each way bringing them differently. They keep
// their distance from a guarded cart and come in for one left alone.
const legRequests = (way, effects = [], options = {}) => {
  const requests = [];
  const dark = way === 'whites' ? {partOfDay: 'dark'} : {};
  const started = step(begin(from(way + '-leg', effects)), P('ring-out'), dark);
  return {open: driveLeg(started, {...options, requests}), requests, length: active(started).state.route.length};
};
{
  // The Mall Road: two lads 30 s in, three when Sump's pole is gone.
  const mall = legRequests('mall');
  const [sent] = ridersSent(mall.requests);
  assert.equal(sent.vehicles.length, 2);
  assert.ok(sent.shadow && sent.escort === id + '/mall-leg', 'the lads shadow the convoy');
  assert.ok(mall.requests.some(row => row.type === 'say' && row.text.includes("Sump's lads have come out to ride along")));
  assert.equal(ridersSent(legRequests('mall', marks('mall-road-toll/gate-broken', 'chose/mall')).requests)[0].vehicles.length, 3);
  // The Crow's Step: nobody comes down for a cart kept guarded up the climb; the lookout signals once it is left alone.
  const guarded = legRequests('crow');
  assert.equal(ridersSent(guarded.requests).length, 0, 'a driver who stays beside the cart meets nobody on the climb');
  assert.equal(record(guarded.open).beat, 'offer');
  const alone = legRequests('crow', [], {away: () => 60});
  assert.equal(ridersSent(alone.requests)[0].vehicles.length, 2);
  assert.ok(alone.requests.some(row => row.type === 'say' && row.text.includes("That lookout's lamp has just turned twice")));
  const lookout = longHaulPlace([id, 'crow-lookout'], base());
  const crowPeople = stepOpenLand(begin(legOf('crow')), {player: {position: P('ring-out')}, carPosition: P('ring-out'),
    checkpointsEnabled: true, openRoam: true, partOfDay: 'day'}, .1, [peoplePart]).open.parts.people.cast;
  assert.ok(crowPeople.some(row => row.id === 'crow-lookout' && Math.hypot(row.position.x - lookout.x, row.position.z - lookout.z) < 1),
    'the lookout stands beside the climb');
  // The Whites: nobody on the salt; the lads ride out from the shore lamps 400 m from the bend.
  const whites = legRequests('whites');
  const shore = ridersSent(whites.requests)[0];
  assert.equal(shore.vehicles.length, 2);
  for (const {start} of shore.vehicles) assert.ok(Math.hypot(start.x - P('meet').x, start.z - P('meet').z) < 250, 'they wait at the shore');
}
{
  // The rule: a Rat beside a guarded cart takes nothing; left alone for ESCORT_SHADOW.aloneSeconds, he hooks a load.
  assert.deepEqual([ESCORT_SHADOW.guardMetres, ESCORT_SHADOW.aloneSeconds], [35, 5]);
  const guarded = legRequests('mall', [], {riders: true});
  assert.equal(record(guarded.open).beat, 'offer', 'a Rat beside a guarded cart takes nothing');
  // Left alone from the 2nd second to the 12th: the cart is unguarded from the 7th, and one load goes at the 11th.
  const once = legRequests('mall', [], {riders: true, away: seconds => seconds > 2 && seconds < 12 ? 60 : 0});
  assert.ok(once.requests.some(row => row.type === 'say' && row.text.includes('One of them is going for the cart')));
  assert.ok(once.requests.some(row => row.type === 'say' && row.text === 'There is 1 load on the cart.'));
  assert.equal(record(once.open).beat, 'lads-took-one');
  // At the bend Sump's rider counts the hooked load as Sump's price, and the convoy goes on as a paid passage.
  const tookOne = frame(once.open, P('meet'));
  assert.ok(said(tookOne).some(text => text.startsWith("Sump's rider: My lad has already had one load off your cart. I'll call that")));
  assert.equal(record(tookOne.open).beat, 'paid-leg');
  assert.ok(has(tookOne.open, 'lads-took-a-load') && !has(tookOne.open, 'paid-a-load'), 'a hooked load does not raise the next price');
  assert.equal(active(step(tookOne.open, P('meet'))).mission.rule.load.count, 1);
  const repeat = legRequests('mall', marks('second-run', 'paid-a-load'), {riders: true, away: seconds => seconds > 2 && seconds < 12 ? 60 : 0});
  assert.ok(said(frame(repeat.open, P('meet'))).some(text => text.includes('I wanted two today')));
  // Left alone all the way, both cart loads go; the convoy goes on with the truck's load.
  const clean = legRequests('mall', [], {riders: true, away: () => 60});
  assert.equal(record(clean.open).beat, 'lads-took-two');
  const tookTwo = frame(clean.open, P('meet'));
  assert.ok(said(tookTwo).some(text => text.startsWith("Sump's rider: My lads have both the loads off your cart.")));
  assert.equal(record(tookTwo.open).beat, 'paid-two-leg');
  assert.ok(has(tookTwo.open, 'cart-picked-clean'));
  assert.equal(longHaulPatience(clean.open).loads, 0, 'the picked cart is drawn empty at the bend');
  // Coming back within 35 m makes the cart guarded again at once.
  const back = legRequests('mall', [], {riders: true, away: seconds => seconds > 2 && seconds < 8 ? 60 : 0});
  assert.equal(record(back.open).beat, 'offer', 'a driver back within a second of the Rat reaching the cart saves the load');
}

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
// LONG-HAUL-ESCORT-STAKES: he no longer wears Parrot's figure, and "See my lads behind me?" is true: his empty buggy
// stands beside him and two lads wait in theirs behind it.
assert.equal(atOffer.find(row => row.id === 'sumps-rider').figure, 'walker-2');
assert.ok(allowsCastBody('sumps-rider', bodyIdFor('sumps-rider', 'walker-2')));
{
  const parked = frame(begin(from('offer')), P('meet')).requests.find(row => row.type === 'missionLookouts' && row.id === id + '/parked');
  assert.equal(parked.posts.length, 3);
  assert.deepEqual(parked.posts.map(row => !!row.empty), [true, false, false], 'the lads sit in their buggies');
  const door = parked.posts[0];
  assert.ok(Math.hypot(door.x - rider.x, door.z - rider.z) < 3, 'the rider stands at his own buggy');
  for (const lad of parked.posts.slice(1)) assert.ok(Math.hypot(lad.x - rider.x, lad.z - rider.z) < 25, 'his lads are behind him');
  const gone = frame(step(begin(from('offer')), P('meet')), P('meet'));
  assert.ok(!gone.requests.some(row => row.type === 'missionLookouts'), 'the buggies are staged once');
}

// 7. On a paid leg the two lads from the bend follow in sight and keep off a guarded cart; a refused leg brings riders:
// two, two more if the Ring turned the Rats away, and one more on the Mall Road when Sump's gate is gone.
assert.equal(active(step(begin(from('paid-leg')), P('meet'))).mission.cars, 2);
{
  const quietPaid = driveLeg(step(begin(from('paid-leg')), P('meet')), {riders: true});
  assert.equal(record(quietPaid).beat, 'paid-break', 'they keep their word while somebody stays beside the cart');
  assert.equal(cartLoadsAtTheBend(quietPaid.world), 1);
  const robbedPaid = driveLeg(step(begin(from('paid-leg')), P('meet')), {riders: true, away: () => 60});
  assert.equal(record(robbedPaid).beat, 'paid-break');
  assert.ok(has(robbedPaid, 'lost-a-load'));
  assert.equal(cartLoadsAtTheBend(robbedPaid.world), 0, 'a cart left alone on the paid leg reaches the bend empty');
  // With both cart loads paid away the riders only follow: the truck's load is out of their reach.
  const truckOnly = driveLeg(step(begin(from('paid-two-leg')), P('meet')), {riders: true, away: () => 60});
  assert.equal(record(truckOnly).beat, 'paid-break');
  assert.ok(!has(truckOnly, 'lost-a-load'));
  // On the refused leg the riders follow for 30 s and then come for the cart, guarded or not.
  const requests = [];
  const early = driveLeg(step(begin(from('refused-leg')), P('meet')), {requests,
    riders: true, away: seconds => seconds < 30 ? 60 : 0});
  assert.equal(ridersSent(requests)[0].vehicles.length, 2);
  assert.ok(has(early, 'cart-picked-clean') || has(early, 'lost-a-load'), 'after 30 s a guarded cart is not safe from them');
  const refusedHeld = [];
  driveLeg(step(begin(from('refused-leg')), P('meet')), {requests: refusedHeld, riders: true, away: () => 60});
  const firstLoss = refusedHeld.findIndex(row => row.type === 'say' && row.text === 'There is 1 load on the cart.');
  assert.ok(firstLoss > 0, 'the refused riders take loads');
}
{
  // The first leg's lads went home when it ended; on the Whites their home is by the bend, so their road is still out
  // when the next leg starts. The next leg's riders take it over (a reviewer found the refused riders held back by it).
  const lads = {id: id + '/whites-leg', cars: [{id: 'lad', x: P('meet').x + 150, z: P('meet').z, fighting: false}]};
  const taken = [];
  let open = step(begin(from('refused-leg')), P('meet'), {road: lads});
  for (let i = 0; i < 8 && !ridersSent(taken).length; i++) {
    const result = frame(open, P('meet'), {road: lads}, .25);
    taken.push(...result.requests);
    open = result.open;
  }
  const clear = taken.findIndex(row => row.action === 'clear' && row.id === id + '/whites-leg');
  assert.ok(clear >= 0 && clear < taken.findIndex(row => row.type === 'riders'), "the refused riders take the lads' road");
  assert.equal(ridersSent(taken)[0].vehicles.length, 2);
  // Another storyline's road is not taken over.
  const other = [];
  open = step(begin(from('refused-leg')), P('meet'), {road: {id: 'salt-mile/race', cars: []}});
  for (let i = 0; i < 8; i++) {
    const result = frame(open, P('meet'), {road: {id: 'salt-mile/race', cars: []}}, .25);
    other.push(...result.requests);
    open = result.open;
  }
  assert.equal(ridersSent(other).length, 0);
}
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

// 9. On the paid run Tally mends for a minute that counts only while the player stays beside her on foot, and says how
// long is left. Getting back in the car stops the minute; coming back goes on with it (LONG-HAUL-ESCORT-STAKES: it used
// to start again). Two riders wait in sight up the road.
const quiet = from('hold-road', marks('entered/paid-break'));
const sayings = [];
const keep = result => { sayings.push(...said(result)); return result.open; };
let mending = keep(frame(begin(quiet), P('axle-bend'), {onFoot: true}));
assert.equal(active(mending), undefined, 'nobody comes for a paid cart');
assert.ok(sayings.includes('Tally: Stay where those riders can see you. I need a minute.'));
for (let i = 0; i < 40; i++) mending = keep(frame(mending, P('axle-bend'), {onFoot: true}, 1));
assert.ok(sayings.includes("Tally: That's the old pin out. Give me another forty-five seconds."));
assert.ok(sayings.includes("Tally: The new pin's in. I need half a minute more to tighten the hub."));
mending = keep(frame(mending, P('axle-bend')));
assert.ok(sayings.some(text => text.startsWith("Tally: I've stopped until you come back.")));
for (let i = 0; i < 15; i++) mending = keep(frame(mending, P('axle-bend'), {onFoot: true}, 1));
assert.ok(sayings.includes('Tally: Fifteen more seconds and the wheel will be back on.'));
assert.equal(record(mending).beat, 'hold-road', 'fifty-five seconds beside her is not yet a minute');
const mended = frame(mending, P('axle-bend'), {onFoot: true}, 6);
assert.equal(record(mended.open).beat, 'mended-home', 'forty seconds and twenty more make her minute');
assert.ok(said(mended).includes("Tally: The wheel is back on. Get in your car and I'll get this lot home."));
assert.ok(mended.events.some(row => row.cue === 'open.haul.repaired'));
{
  // Away for AWAY_CALL seconds she calls the player back; away for AWAY_TAKEN the riders take what is on the cart, and
  // the convoy goes home with the truck's load.
  assert.deepEqual([PAID_MINUTE.awayCall, PAID_MINUTE.awayTaken], [10, 20]);
  const lines = [];
  let left = step(begin(quiet), P('axle-bend'), {onFoot: true});
  for (let i = 0; i < 25 && record(left).beat === 'hold-road'; i++) {
    const result = frame(left, P('axle-bend'), {}, 1);
    lines.push(...said(result));
    left = result.open;
  }
  assert.ok(lines.includes("Tally: Come back where they can see you! They're looking at the cart now, not at me."));
  assert.ok(lines.includes("Tally: They've had the load off the cart while you were away. The wheel's on well enough, so let's get going."));
  assert.equal(record(left).beat, 'mended-home');
  assert.ok(has(left, 'lost-a-load'));
  assert.equal(cartLoadsHome(left.world), 0);
  assert.equal(active(step(left, P('axle-bend'))).mission.rule.loadOn, 'truck', 'the riders took the cart load');
  // A cart already empty gives the riders nothing to take.
  const emptyCart = applyEffects(applyEffects(from('paid-two-leg'), {id: id + '/paid-two-leg/result/all-kept',
    effects: [{type: 'thread', id, to: 'paid-break'}]}).world, {id: 'next', effects: [{type: 'thread', id, to: 'hold-road'},
    ...marks('entered/paid-break')]}).world;
  let waiting = step(begin(emptyCart), P('axle-bend'), {onFoot: true});
  for (let i = 0; i < 30; i++) waiting = step(waiting, P('axle-bend'), {}, 1);
  assert.equal(record(waiting).beat, 'hold-road');
  // The two riders wait in their buggies up the road while she mends, and follow the convoy home after.
  const paidHold = applyEffects(applyEffects(from('paid-leg'), {id: id + '/paid-leg/result/all-kept',
    effects: [{type: 'thread', id, to: 'paid-break'}]}).world, {id: 'next', effects: [{type: 'thread', id, to: 'hold-road'},
    ...marks('entered/paid-break')]}).world;
  const watched = frame(begin(paidHold), P('axle-bend'), {onFoot: true});
  const posts = watched.requests.find(row => row.type === 'missionLookouts' && row.id === id + '/parked').posts;
  assert.equal(posts.length, 2);
  for (const post of posts) {
    const off = Math.hypot(post.x - P('axle-bend').x, post.z - P('axle-bend').z);
    assert.ok(off > 60 && off < 100 && !post.empty, 'they wait in sight, ' + Math.round(off) + ' m up the road');
  }
  const homeAfterPaid = applyEffects(paidHold, {id: id + '/hold-road/quiet', effects: [{type: 'thread', id, to: 'mended-home'}]}).world;
  assert.equal(active(step(begin(homeAfterPaid), P('axle-bend'))).mission.cars, 2);
}

// 10. On the refused run the Rats come on foot: drive both out to keep the cart, or lose the haul.
const foot = P('axle-bend');
const standFrame = frame(begin(from('hold-road', marks('entered/break'))), foot, {onFoot: true});
const stand = standFrame.open;
assert.equal(active(stand)?.mission.kind, 'defend');
// OPEN-T-ROAD-SECOND-DRIVE: as the stand begins Tally says the two have left their buggies, one on each side of the road.
// They come one at a time, the first four seconds in and the second at sixteen, and she says where each one is coming
// from. A man still waiting by his buggy is given no order to walk.
const tallySays = moment => 'Tally: ' + story.beats['hold-road'].mission.lines.find(row => row.moment === moment).words;
assert.ok(said(standFrame).includes(tallySays('begin')), 'Tally warns the player as the stand begins');
assert.equal(standFrame.requests.find(row => row.type === 'say' && row.text === tallySays('begin'))?.urgent, true,
  "Tally's warning goes ahead of the talk's last lines on screen");
const holdId = active(stand).id, buggies = active(stand).state.homes;
const facingFirst = Math.atan2(buggies[holdId + '/0'].x - foot.x, buggies[holdId + '/0'].z - foot.z);
const byBuggies = Object.entries(buggies).map(([actorId, at]) => ({id: actorId, position: at}));
let holding = stand;
const holdSetOut = {}, holdWarnings = [];
for (let second = 1; second <= 20 && active(holding)?.id === holdId; second++) {
  const result = frame(holding, foot, {onFoot: true, actors: byBuggies, fighter: {position: foot, yaw: facingFirst, health: 100}}, 1);
  for (const row of result.requests.filter(row => row.type === 'moveBrandAsh')) holdSetOut[row.id] ??= second;
  holdWarnings.push(...said(result));
  holding = result.open;
}
assert.deepEqual(holdSetOut, {[holdId + '/0']: 4, [holdId + '/1']: 16});
assert.deepEqual(holdWarnings, [tallySays('coming-ahead'), tallySays('coming-behind')],
  'facing the first man, the second comes from the other side of the road, behind the player');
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
assert.equal(active(step(begin(homeWorld), P('axle-bend'))).mission.cars, 0, 'after a refused run the way home is quiet');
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
