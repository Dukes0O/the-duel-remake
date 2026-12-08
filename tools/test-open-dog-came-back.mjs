// OPEN-T-FINDS part 2: The dog that came back, in the open land, with no graphics and memory-only worlds.
import assert from 'node:assert/strict';
import test from 'node:test';
import story from '../src/story/threads/content/dog-came-back.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {feudOf, newWorld} from '../src/world/open/open-record.js';
import {OPEN_THREADS, openThreadSigns, threadsAtBankedHearth, threadsPart} from '../src/world/open/parts/threads.js';
import {missionsPart} from '../src/world/open/parts/missions.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {sitePosition, distance} from '../src/world/open/site-rule.js';
import {isSignAlive} from '../src/story/threads/signs.js';
import {checkThread} from '../src/world/open/check-tables.js';
import {walkThread} from './thread-crossings.mjs';
import {CART_SITE, DOG_FIND, DOG_POCKET_SPOTS, GATE_SPOTS, cartSpotsFor, dogPeople, dogPlace, dogPose, familyAtGate}
  from '../src/world/open/content/dog-came-back-places.js';
import {findStory, findsPeople, findsPlace} from '../src/world/open/content/finds-threads.js';
import {LAND_SITES} from '../src/world/open/content/sites.js';
import {POCKET_ID, POCKET_POSITIONS, radioPlace} from '../src/world/open/content/radio-hill-voice-places.js';
import {SPOKE_CART_SPOTS} from '../src/world/open/content/finds-sites.js';
import {LAND} from '../src/world/scablands-names.js';
import {tinTownGateFor} from '../src/world/tin-town-gate.js';
import {forgePosts} from '../src/world/open/content/people-forge.js';
import {placeForThread} from '../src/story/scenes/burned-camp.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {scablandsRoadDistance} from '../src/world/scablands-ground.js';

const SEED = 1234;
const ID = story.id;
const apply = (world, effects) => applyEffects(world, {id: 'fixture/dog', effects}).world;
const fresh = (night = 3, scrap = 44) => {
  const world = newWorld({seed: SEED, night, scrap});
  return world;
};
const worldAt = (beat, effects = [], night = 3, scrap = 44) => apply(fresh(night, scrap),
  [{type: 'thread', id: ID, to: beat}, ...effects]);
const start = world => beginOpenLand({id: 'open-roam', steps: [{kind: 'roam'}], open: {world}});
const record = open => open.world.open.threads[ID];
const marked = (open, id) => open.world.ledger.marks.includes(ID + '/' + id);
const note = id => ({type: 'mark', id: ID + '/' + id});
const position = id => sitePosition(id, SEED);
const pocket = position(POCKET_ID);
const place = key => dogPlace(key, position) ?? radioPlace(key, position('radio-hill'), pocket) ??
  placeForThread(key, {}, {landSeed: SEED});
const cart = cartSpotsFor(pocket);
const gate = tinTownGateFor(LAND).gate;
const mouth = place([POCKET_ID, 'mouth']);
const parrotAt = radioPlace([POCKET_ID, 'set'], null, pocket);
const mossAt = forgePosts('day', () => 0).find(row => row.id === 'moss').position;
const people = [{id: 'parrot', position: parrotAt}, {id: 'moss', position: mossAt}];
const frame = (open, at = {x: 0, z: 0}, view = {}, dt = .1) => stepOpenLand(open, {
  player: {position: at}, fighter: {position: at}, carPosition: at, partOfDay: 'day', people,
  openRoam: true, checkpointsEnabled: true, ...view,
}, dt, [threadsPart, missionsPart]);
const at = (open, point, view, dt) => frame(open, point, view, dt).open;
const foot = {onFoot: true};
const click = (open, point, option, view = {}) => {
  const scene = ID + '/' + record(open).beat + '/decision';
  return at(open, point, {...foot, ...view, jobEvents: [{type: 'talkChoice', scene, id: scene + '/' + option}]});
};
const talk = (open, point, view = {}) => frame(open, point, {...foot, interact: true, ...view});
const choicesOffered = result => result.requests.find(request => request.type === 'talk' && request.scene?.choices)
  ?.scene.choices.map(row => row.id.split('/').at(-1)) ?? [];
const said = (result, words) => result.requests.some(request => request.type === 'say' && request.text.endsWith(words));
// A beat that ends in a talk keeps its lines for the talk (TALK-READS-WHOLE).
const inTalk = (result, words) => result.requests.some(request => request.type === 'talk' &&
  request.scene.lines?.some(line => line.words.endsWith(words)));
const missionId = open => open.parts.missions?.active?.mission.id;
const beginAt = (beat, marks = [], night = 3, scrap = 44) => start(worldAt(beat, marks.map(note), night, scrap));
const offset = (point, x, z) => ({x: point.x + x, z: point.z + z});

test('the storyline is loaded as a find, with its places, people, cues and no faults', () => {
  assert.ok(OPEN_THREADS.includes(story));
  assert.equal(findStory(ID), DOG_FIND);
  assert.deepEqual(checkThread(story), []);
  assert.deepEqual(walkThread(story).faults, []);
  for (const cue of ['open.dog.paws', 'open.dog.aboard', 'open.dog.toll', 'open.dog.party', 'open.dog.home',
    'open.dog.alert', 'open.pen.chain', 'night.whistle'])
    assert.ok(Object.hasOwn(SOUND_BANK, cue), cue);
  // The cart stands beside the road nearest the Pocket, in the place paired with the Pocket's own.
  const site = LAND_SITES.find(row => row.id === CART_SITE);
  assert.equal(site.beside, POCKET_ID);
  for (const seed of [1, 2, 1989, 4040, 77]) {
    const index = POCKET_POSITIONS.findIndex(at => {
      const point = LAND.at(...at), actual = sitePosition(POCKET_ID, seed);
      return point.x === actual.x && point.z === actual.z;
    });
    assert.deepEqual(sitePosition(CART_SITE, seed), SPOKE_CART_SPOTS[index].roadside);
  }
  for (const spots of SPOKE_CART_SPOTS) {
    assert.ok(distance(spots.roadside, spots['town-turn']) > 50, 'the turn home is clear of the cart');
    assert.ok(distance(spots.roadside, spots['wreck-turn']) > 50, 'the turn to the wrecks is clear of the cart');
    assert.ok(distance(spots['town-turn'], spots['wreck-turn']) > 50, 'the two turns are apart');
  }
  for (const spot of Object.keys(DOG_POCKET_SPOTS)) assert.ok(place([POCKET_ID, spot]), spot);
  assert.deepEqual(place(CART_SITE), cart.roadside);
});

test('the sign is the dog beside the car within 25 m of the burnt cart, for three nights, behind story choices', () => {
  const world = worldAt('cart');
  const signs = view => openThreadSigns({world, view: {openRoam: true, checkpointsEnabled: true, ...view}});
  const sign = signs({}).find(row => row.id === ID);
  assert.deepEqual(sign.at, cart.roadside);
  assert.ok(!signs({checkpointsEnabled: false}).some(row => row.id === ID));
  const r = world.open.threads[ID];
  assert.ok(isSignAlive(story, r, r.began + 2));
  assert.ok(!isSignAlive(story, r, r.began + 3));
  const beside = offset(cart.roadside, 24, 0), past = offset(cart.roadside, 26, 0);
  assert.equal(record(at(start(world), past)).beat, 'cart', 'not seen from 26 m');
  assert.equal(record(at(start(world), beside, foot)).beat, 'cart', 'the dog runs beside a car, not a walker');
  const seen = frame(start(world), beside);
  assert.ok(seen.events.some(event => event.cue === 'open.dog.paws'));
  assert.ok(seen.open.world.open.found.includes(CART_SITE));
  assert.ok(marked(seen.open, 'entered/cart/0') || seen.open.world.ledger.marks.some(id => id.startsWith(ID + '/entered/cart')));
  const off = frame(start(world), beside, {checkpointsEnabled: false});
  assert.ok(!off.open.world.open.found.includes(CART_SITE));
});

test('the director weighs the dog from the second night, only from a car, never at the banked hearth', () => {
  const allows = DOG_FIND.allowsStart;
  assert.equal(allows({view: {onFoot: false}}), true);
  assert.equal(allows({view: {onFoot: true}}), false, 'on foot in Tin Town at dawn the Runaway has the arrival');
  assert.equal(allows({view: {}, bankedHearth: true}), false);
  assert.deepEqual(story.starts, {all: [{fact: 'night', atLeast: 2}, {fact: 'draw', name: 'start', chance: .6}]});
  assert.equal(story.sign.nightsNeeded, 2);
  // Banking the hearth starts no dog, whatever the draw.
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const world = newWorld({seed, night: 4, scrap: 44});
    const banked = threadsAtBankedHearth({world, view: {checkpointsEnabled: true}}, [story]);
    assert.equal(banked.open.threads[ID], undefined, 'seed ' + seed);
  }
});

test('the ride home takes the dog to the gate, where she stays', () => {
  let open = at(beginAt('cart'), offset(cart.roadside, 10, 0));
  open = at(open, cart['town-turn']);
  assert.equal(record(open).beat, 'keep');
  assert.ok(marked(open, 'chose/take-home'));
  assert.equal(dogPose(record(open), open.world, {}, null, 0, pocket), null, 'she rides in the car');
  const home = frame(open, gate);
  assert.ok(said(home, "She heard you coming before I heard the engine."));
  assert.equal(record(home.open).end, 'gate-dog');
  assert.ok(marked(home.open, 'kept-the-dog'));
  const pose = dogPose(record(home.open), home.open.world, {}, null, 0, pocket);
  assert.ok(distance(pose, gate) < 10, 'she sleeps at the gate');
});

// From the cart to Parrot's scene: the drive after the dog, the walk down on foot and the talk at the mouth.
function toThePocket(scrap = 44, marks = []) {
  let open = beginAt('cart', marks, 3, scrap);
  open = at(open, offset(cart.roadside, 10, 0));
  open = at(open, cart['wreck-turn']);
  assert.equal(record(open).beat, 'follow');
  assert.ok(marked(open, 'followed-her'));
  open = at(open, cart['wreck-turn']);
  assert.equal(missionId(open), ID + '/follow');
  const rim = place([POCKET_ID, 'rim']);
  const parked = frame(open, rim);
  assert.ok(parked.events.some(event => event.type === 'threadMissionOutcome' && event.outcome === 'found'));
  open = at(parked.open, rim);
  assert.ok(open.world.open.found.includes(POCKET_ID));
  assert.equal(record(open).beat, 'walk-down');
  open = at(open, rim, foot);
  assert.equal(missionId(open), ID + '/walk-down');
  const walked = frame(open, mouth, foot);
  assert.ok(walked.events.some(event => event.type === 'threadMissionOutcome' && event.outcome === 'at-the-mouth'));
  open = at(walked.open, mouth, foot);
  assert.equal(record(open).beat, 'pocket');
  return open;
}

test('following the dog drives to the rim, walks down to the mouth on foot and meets Parrot without a search', () => {
  assert.equal(story.beats['walk-down'].mission.kind, 'onfoot');
  const rim = place([POCKET_ID, 'rim']);
  assert.ok(distance(rim, mouth) > 40, 'the walk down is a real walk');
  let open = toThePocket();
  const entered = frame(open, mouth, foot);
  assert.equal(record(entered.open).beat, 'pocket');
  assert.ok(said(entered, "Our cart burned on the road, and the scrap we'd put by for the toll went with it."));
  assert.ok(!said(entered, "so I hope you've come to take us out."), 'the extra night is not mentioned yet');
  assert.ok(!entered.requests.some(request => request.type === 'searchCast' && request.lamps?.length), 'no lamp search');
  open = entered.open;
  // Parrot is spoken to where she sits. With 44 scrap all five ways are open; the party is chosen at the gate.
  const offered = choicesOffered(talk(open, parrotAt));
  assert.deepEqual(offered, ['pay', 'parrots-price', 'night-car', 'leave-tonight']);
  assert.deepEqual(choicesOffered(talk(at(toThePocket(11), mouth, foot), parrotAt)), ['night-car', 'leave-tonight'],
    'under twelve scrap only the night rescue and leaving remain; the party is asked for at the gate');
  assert.deepEqual(choicesOffered(talk(at(toThePocket(20), mouth, foot), parrotAt)), ['parrots-price', 'night-car', 'leave-tonight']);
});

test('Parrot remembers the car that drove out and Lug\'s fair race', () => {
  const both = toThePocket(44, []);
  both.world.ledger.marks.push('radio-hill-voice/drove-out', 'salt-mile/won-clean');
  const result = frame(both, mouth, foot);
  const asked = talk(result.open, parrotAt);
  assert.ok(inTalk(asked, 'you drove out with all four wheels. I still can\'t think how you did it.'));
  assert.ok(inTalk(asked, "I'll leave you room to turn round here, if that's what you want."));
  const plain = frame(toThePocket(), mouth, foot);
  assert.ok(!inTalk(talk(plain.open, parrotAt), 'I still can\'t think how you did it.'));
});

const wheelGap = place([POCKET_ID, 'wheel-gap']);
const carTurn = place([POCKET_ID, 'car-turn']);
const postAt = row => LAND.at(...row.routine.day.at);
// Paid out, the family and the dog wait by the last stack until the car stops beside them, and ride to the gate in it.
function walkOut(open, view = {}) {
  open = at(open, carTurn, view);
  open = at(open, carTurn, view);
  assert.equal(missionId(open), ID + '/walk-out');
  return at(open, wheelGap, {...view, carSpeedMph: 2});
}
const rideHome = (open, view = {}) => at(at(at(walkOut(open, view), gate, view), gate, view), gate, view);

test('paying the full toll: the family waits by the last stack, rides home in the car and names the dog', () => {
  let open = at(toThePocket(), mouth, foot);
  open = click(open, parrotAt, 'pay');
  assert.equal(open.world.scrap, 8);
  assert.ok(marked(open, 'paid-toll'));
  assert.equal(record(open).beat, 'walk-out');
  // They walk out with the driver: in sight by the gap beside the last stack, the dog with them (DOG-FINDS-POLISH).
  const waiting = dogPeople(open.world, position, {});
  assert.deepEqual(waiting.map(row => row.id), ['vera-spoke', 'ned-spoke']);
  for (const row of waiting) assert.ok(distance(postAt(row), wheelGap) < 3, row.id + ' waits by the gap');
  const dog = dogPose(record(open), open.world, {}, null, 0, pocket);
  assert.ok(dog && distance(dog, wheelGap) < 3, 'the dog waits with them');
  // In the car, the map marks the gap; a car that rolls past does not take them, one that stops does.
  const first = frame(open, carTurn), car = frame(first.open, carTurn);
  assert.equal(missionId(car.open), ID + '/walk-out');
  assert.ok([...first.requests, ...car.requests].some(request => request.type === 'marker' && request.place &&
    distance(request.place, wheelGap) < 1), 'the gap is marked');
  assert.equal(car.open.parts.missions.active.state.phase, 'pickup');
  assert.equal(frame(car.open, wheelGap, {carSpeedMph: 8}).open.parts.missions.active.state.phase, 'pickup');
  const stopped = frame(car.open, wheelGap, {carSpeedMph: 2});
  const climb = stopped.events.find(event => event.type === 'threadMissionMoment' && event.moment === 'aboard');
  assert.equal(climb?.cue, 'open.dog.aboard', 'they are heard climbing in');
  const aboard = frame(stopped.open, wheelGap, {carSpeedMph: 2});
  assert.ok(said(aboard, "Ned's got the dog on his knee, so we're ready to go whenever you are."));
  assert.ok(!aboard.requests.some(request => request.type === 'riders'), 'nobody chases a car whose toll is paid');
  const riding = {threadMission: aboard.open.parts.missions.active};
  assert.deepEqual(dogPeople(aboard.open.world, position, riding), [], 'the family rides in the car');
  assert.equal(dogPose(record(aboard.open), aboard.open.world, riding, null, 0, pocket), null, 'and the dog with them');
  open = aboard.open;
  const arrived = frame(open, gate);
  assert.ok(arrived.events.some(event => event.type === 'threadMissionOutcome' && event.outcome === 'all-home'));
  open = at(arrived.open, gate);
  assert.equal(record(open).beat, 'homecoming');
  const home = frame(open, gate);
  assert.ok(said(home, "Her name's Spoon. When she was little she used to steal the spoon out of Mum's bowl."));
  assert.equal(record(home.open).end, 'family-safe');
  assert.ok(marked(home.open, 'family-home'));
  assert.equal(open.world.ledger.words['cart-family'] ?? 'Strangers', 'Strangers');
  assert.equal(home.open.world.ledger.words['cart-family'], 'Friendly', "the family's word rises a step");
  assert.ok(familyAtGate(home.open.world));
  const family = dogPeople(home.open.world, position, {});
  assert.deepEqual(family.map(row => row.id), ['vera-spoke', 'ned-spoke']);
  // At the gate they stand outside it, clear of the road, where a car arriving from the south sees them while Vera
  // speaks: to the right, clear of the map in the screen's lower left, and within 40 degrees of straight ahead from
  // 18 m out on the road.
  const dogAtGate = dogPose(record(home.open), home.open.world, {}, null, 0, pocket);
  const arriving = {x: gate.x, z: gate.z + 18};
  for (const [name, point] of [...family.map(row => [row.id, postAt(row)]), ['the dog', dogAtGate]]) {
    assert.ok(point.z > gate.z + 1.5, name + ' stands outside the fence');
    assert.ok(point.x > gate.x, name + ' stands to the right of the road');
    assert.ok(scablandsRoadDistance(point.x, point.z) >= 7, name + ' stands clear of the road');
    const angle = Math.atan2(Math.abs(point.x - arriving.x), arriving.z - point.z) * 180 / Math.PI;
    assert.ok(angle <= 40, name + ' is in sight from the road (' + angle.toFixed(0) + ' degrees)');
  }
  assert.deepEqual([dogAtGate.x, dogAtGate.z], [GATE_SPOTS.dog.x, GATE_SPOTS.dog.z]);
});

test("Parrot's price is paid at dusk, and changing your mind keeps the first choices", () => {
  let open = click(at(toThePocket(), mouth, foot), parrotAt, 'parrots-price');
  assert.equal(record(open).beat, 'parrots-release');
  assert.equal(open.world.scrap, 44, 'nothing is paid until dusk');
  assert.equal(record(at(open, mouth, foot)).beat, 'parrots-release');
  const dusk = {partOfDay: 'dusk'};
  const met = frame(open, mouth, {...foot, ...dusk});
  assert.ok(said(met, "The watch has gone to eat. If you've still got the twelve, I'll go and take the wheels off their tally."));
  assert.deepEqual(choicesOffered(talk(met.open, parrotAt, dusk)), ['pay-parrot', 'back-from-price']);
  const back = click(met.open, parrotAt, 'back-from-price', dusk);
  assert.equal(record(back).beat, 'pocket');
  assert.equal(back.world.scrap, 44);
  const paid = click(met.open, parrotAt, 'pay-parrot', dusk);
  assert.equal(paid.world.scrap, 32);
  assert.ok(marked(paid, 'parrots-price-paid'));
  assert.equal(record(paid).beat, 'walk-out');
  assert.equal(record(rideHome(paid, dusk)).end, 'family-safe', 'the family rides home at dusk');
});

test('leaving for tonight is offered once, and Vera names the extra night on the return', () => {
  let open = click(at(toThePocket(), mouth, foot), parrotAt, 'leave-tonight');
  assert.ok(marked(open, 'left-for-tonight'));
  assert.equal(record(open).beat, 'pocket-wait');
  // The wait reads `since: 'pocket-wait'`: the same night does not reopen the Pocket, the next one does.
  assert.equal(record(at(open, mouth, foot)).beat, 'pocket-wait');
  open.world.ledger.night += 1;
  open = at(open, mouth, foot);
  assert.equal(record(open).beat, 'pocket');
  const again = frame(open, mouth, foot);
  assert.ok(inTalk(talk(again.open, parrotAt), "We slept one more night by the wheel stack. Ned gave his blanket to the dog, so I hope you've come to take us out."));
  assert.deepEqual(choicesOffered(talk(again.open, parrotAt)), ['pay', 'parrots-price', 'night-car'],
    'the second evening has no way to leave them again');
});

function toTheNightPickup() {
  let open = click(at(toThePocket(), mouth, foot), parrotAt, 'night-car');
  assert.equal(record(open).beat, 'night-pickup');
  const dark = {partOfDay: 'dark'};
  open = at(open, carTurn, dark);
  open = at(open, carTurn, dark);
  assert.equal(missionId(open), ID + '/night-rescue');
  return open;
}

test('the night pickup takes both from the gap, brings the watch out after them, and ends at the gate', () => {
  const dark = {partOfDay: 'dark'};
  let open = toTheNightPickup();
  const waiting = dogPeople(open.world, position, {...dark}).map(row => [row.id, row.routine.dark.at]);
  assert.equal(waiting.length, 2, 'Vera and Ned wait by the gap');
  assert.equal(record(at(open, wheelGap, {...dark, carSpeedMph: 8})).beat, 'night-pickup');
  const stopped = frame(open, wheelGap, {...dark, carSpeedMph: 2});
  assert.ok(stopped.events.some(event => event.type === 'threadMissionMoment' && event.moment === 'aboard'));
  // The watch was told by Sump, and comes out after the unpaid pickup, as Parrot warned.
  const chased = frame(stopped.open, wheelGap, {...dark, carSpeedMph: 2});
  const riders = chased.requests.find(request => request.type === 'riders' && request.id === ID + '/night-rescue');
  assert.ok(riders, 'the watch rides out');
  assert.equal(riders.group, 'road-rats');
  assert.equal(riders.vehicles.length, 2);
  assert.deepEqual(dogPeople(chased.open.world, position, {...dark, threadMission: chased.open.parts.missions.active}), [],
    'the family rides in the car');
  const home = frame(chased.open, gate, dark);
  assert.ok(home.events.some(event => event.type === 'threadMissionOutcome' && event.outcome === 'all-home'));
  const settled = frame(home.open, gate, dark);
  assert.ok(settled.requests.some(request => request.action === 'clear' && request.id === ID + '/night-rescue'),
    'the watch is sent home when the family is at the gate');
  open = settled.open;
  assert.ok(marked(open, 'drove-them-out'));
  assert.equal(record(open).beat, 'homecoming');
});

test('a wreck on the night drive sends the family back to the stack and the driver to Moss', () => {
  const dark = {partOfDay: 'dark'};
  const open = toTheNightPickup();
  const wrecked = frame(open, carTurn, {...dark, combatWrecking: true});
  assert.ok(wrecked.events.some(event => event.type === 'threadMissionOutcome' && event.outcome === 'back-to-stack'));
  const after = frame(wrecked.open, carTurn, dark);
  assert.ok(said(after, "The tow driver saw two people turn back to the stack. The dog slipped away between the wrecks before he came for you."));
  assert.ok(marked(after.open, 'first-try-failed'));
  assert.equal(record(after.open).beat, 'party-talk');
});

const {prepareThreadMission} = await import('../src/world/open/parts/missions.js');
const ending = (open, mission, outcome, point = gate, view = {}) => {
  open.previousEvents = [{type: 'threadMissionOutcome', id: mission, outcome}];
  return frame(open, point, view);
};

test('every mission of the storyline finds all its places in the land', () => {
  const scoped = key => key === 'moss' ? mossAt : place(key);
  for (const beat of Object.values(story.beats)) {
    if (!beat.mission) continue;
    assert.ok(prepareThreadMission(beat.mission, scoped), beat.mission.id);
  }
  // The pen and the road home stay off the dog's track.
  const track = place([POCKET_ID, 'dog-track']);
  for (const spot of ['wheel-gap', 'watch-car', 'first-buggy', 'second-buggy', 'car-turn'])
    assert.ok(distance(track, place([POCKET_ID, spot])) > 14, spot);
  assert.ok(distance(track, mouth) > 20);
});

function toTheParty(ready = false) {
  let open = at(toThePocket(), mouth, foot);
  if (ready) open.world.ledger.words.walkers = 'Friendly';
  open = at(open, offset(gate, 0, 10));
  assert.equal(record(open).beat, 'party-talk', 'driving home asks Moss for a party');
  assert.ok(marked(open, 'chose/raise-party'));
  const met = frame(open, mossAt, foot);
  return met;
}

test('Moss gathers the party at the Bess shed, with Rell when the Walkers are Friendly', () => {
  const plain = toTheParty();
  assert.ok(inTalk(talk(plain.open, mossAt), "I'll bring Bess and open the pen when you've drawn the buggies out. When I get them aboard, stay with me all the way to the gate."));
  assert.deepEqual(choicesOffered(talk(plain.open, mossAt)), ['ride-out', 'put-off']);
  const later = click(plain.open, mossAt, 'put-off');
  assert.equal(record(later).beat, 'party-talk');
  let open = click(plain.open, mossAt, 'ride-out');
  assert.equal(record(open).beat, 'party');
  open = at(open, mossAt);
  assert.equal(missionId(open), ID + '/party-rescue-moss');
  const friendly = toTheParty(true);
  assert.ok(inTalk(talk(friendly.open, mossAt), "I'll bring Bess, and Rell has offered to open the pen if you draw the buggies out."));
  open = at(click(friendly.open, mossAt, 'ride-out'), mossAt);
  assert.equal(record(open).beat, 'party-with-rell');
  assert.equal(missionId(open), ID + '/party-rescue-rell');
});

test('the party ends in each of its four outcomes as the page says', () => {
  const started = () => at(click(toTheParty().open, mossAt, 'ride-out'), mossAt);
  const party = ID + '/party-rescue-moss';
  // A wreck before the pen is open turns the party back for real.
  const early = frame(started(), mouth, {combatWrecking: true});
  assert.ok(early.events.some(event => event.type === 'threadMissionOutcome' && event.outcome === 'none-home'));
  const results = {};
  for (const outcome of ['all-home', 'bess-holed', 'some-home', 'none-home']) {
    const result = ending(started(), party, outcome);
    results[outcome] = {result, open: at(result.open, gate)};
  }
  const feud = open => feudOf(open.world, 'road-rats');
  for (const won of ['all-home', 'bess-holed']) {
    const {open} = results[won];
    assert.ok(marked(open, 'party-drove'), won);
    assert.ok(['homecoming'].includes(record(open).beat) || record(open).end === 'family-safe', won);
  }
  assert.ok(said(results['all-home'].result, "They're both here. The dog came up the bank after we'd parked Bess, and she hasn't left Vera's side."));
  assert.ok(said(results['bess-holed'].result, "They're both here. Bess took a knock on the road, but she got them to the gate."));
  for (const lost of ['some-home', 'none-home']) {
    assert.ok(marked(results[lost].open, 'first-try-failed'), lost);
    assert.equal(record(results[lost].open).beat, 'party-talk', lost);
    assert.ok(!marked(results[lost].open, 'party-drove'), lost);
  }
  assert.ok(said(results['some-home'].result, "The family turned back for each other when your car stopped. The dog got clear, and we can try again when you're ready."));
  assert.ok(said(results['none-home'].result, "We had to turn back before the pen opened. The dog is clear of the wrecks, and we can try again when you're ready."));
  const effects = story.beats.party.mission.outcomes['all-home'].effects;
  assert.deepEqual(effects[0], {type: 'feud', of: 'road-rats', by: 1}, 'the Rats feud goes up a step');
  assert.equal(feud(results['none-home'].open), feudOf(started().world, 'road-rats'), 'a failed party leaves the feud');
  assert.notEqual(feud(results['all-home'].open), feud(results['none-home'].open), 'a party that gets them out raises it');
  assert.equal(feud(results['bess-holed'].open), feud(results['all-home'].open));
});

const standing = (world, view = {}) => dogPeople(world, position, view).map(row => ({id: row.id,
  position: LAND.at(...row.routine.day.at)}));
const laterCall = (open, point, extra = []) => frame(open, point, {...foot, interact: true,
  people: [...people, ...extra]}).requests.find(request => request.type === 'talk' && request.id.startsWith(ID + '/later/'));

test('ignoring the cart for three nights ends the storyline, and Dot hears of the dog', () => {
  let open = beginAt('cart', [], 3);
  open.world.ledger.night = 5;
  assert.equal(record(at(open, gate)).beat, 'cart', 'she still waits on the third night');
  open.world.ledger.night = 6;
  open = at(open, gate);
  assert.equal(record(open).end, 'missed');
  assert.ok(marked(open, 'left-cart'));
  assert.equal(dogPose(record(open), open.world, {}, null, 0, pocket), null, 'the dog has gone back to the wrecks');
  const dot = {id: 'dot', position: offset(LAND.place('tin-town'), 5, 5)};
  const call = laterCall(open, dot.position, [dot]);
  assert.equal(call?.id, ID + '/later/empty-road');
  assert.match(call.scene.lines[0].words, /A dog was waiting by a burnt cart for three nights\./);
});

test('the later lines: Vera at the gate on the one night the family stays, Moss after they have gone', () => {
  let open = at(toThePocket(), mouth, foot);
  open = rideHome(click(open, parrotAt, 'pay'));
  assert.equal(record(open).end, 'family-safe');
  const family = standing(open.world);
  const vera = family.find(row => row.id === 'vera-spoke');
  assert.ok(distance(vera.position, gate) < 15, 'the family sleeps by the gate');
  const call = laterCall(open, vera.position, family);
  assert.equal(call?.id, ID + '/later/paid-our-toll');
  assert.equal(laterCall(open, mossAt), undefined, 'Moss does not tell of the Spokes leaving while they are still here');
  // At daylight the family walks on with Spoon, and Vera's later line goes with her.
  open.world.ledger.night += 1;
  assert.deepEqual(standing(open.world), []);
  assert.equal(familyAtGate(open.world), false);
  assert.equal(laterCall(open, vera.position, []), undefined, 'nobody speaks for Vera once she has gone');
  const moss = laterCall(open, mossAt);
  assert.equal(moss?.id, ID + '/later/left-with-family', 'the key `since: homecoming` waits a night');
  assert.equal(dogPose(record(open), open.world, {}, null, 0, pocket), null, 'there is no second dog at the gate');
});

test('the dog that stayed warns Moss, and the night drive earns Vera\'s word about the stop', () => {
  let kept = at(beginAt('cart'), offset(cart.roadside, 10, 0));
  kept = at(at(kept, cart['town-turn']), gate);
  kept = at(kept, gate);
  assert.equal(record(kept).end, 'gate-dog');
  assert.equal(laterCall(kept, mossAt)?.id, ID + '/later/gate-warning');
  let drove = toTheNightPickup();
  const dark = {partOfDay: 'dark'};
  drove = at(drove, wheelGap, {...dark, carSpeedMph: 2});
  drove = at(at(drove, gate, dark), gate, dark);
  drove = at(drove, gate, dark);
  assert.equal(record(drove).end, 'family-safe');
  const family = standing(drove.world);
  const vera = family.find(row => row.id === 'vera-spoke');
  assert.equal(laterCall(drove, vera.position, family)?.id, ID + '/later/heard-you-stop');
});

test('with story choices off nothing of the dog loads', () => {
  const world = worldAt('cart');
  const off = frame(start(world), offset(cart.roadside, 5, 0), {checkpointsEnabled: false});
  assert.equal(record(off.open).beat, 'cart');
  assert.ok(!off.open.world.open.found.includes(CART_SITE));
  assert.equal(off.open.parts.threads.finds?.[ID]?.dog, undefined, 'no dog is drawn');
  assert.ok(!off.requests.some(request => request.type === 'solids' && request.id === POCKET_ID));
  assert.ok(!openThreadSigns({world, view: {openRoam: true, checkpointsEnabled: false}}).some(row => row.id === ID));
  assert.equal(findsPlace(CART_SITE, {checkpointsEnabled: false}, position), null, 'the land does not know the cart');
  assert.deepEqual(findsPeople(world, {checkpointsEnabled: false}).length >= 0, true);
  const fresh = newWorld({seed: SEED, night: 4, scrap: 44});
  const driving = frame(start(fresh), offset(LAND.place('boneyard'), 200, 0), {checkpointsEnabled: false});
  assert.equal(record(driving.open), undefined);
  assert.ok(!driving.open.world.ledger.marks.some(id => id.startsWith(ID)));
});

test('the director weighs the dog when the player drives into a new part of the land', () => {
  const tried = [];
  const boneyard = {regionId: 'boneyard'};
  for (const seed of [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
    const fresh = newWorld({seed, night: 4, scrap: 44});
    const car = frame(start(fresh), offset(LAND.place('boneyard'), 150, 0), boneyard);
    const walk = frame(start(fresh), offset(LAND.place('boneyard'), 150, 0), {...boneyard, ...foot});
    const night2 = frame(start(newWorld({seed, night: 1, scrap: 44})), offset(LAND.place('boneyard'), 150, 0), boneyard);
    tried.push({
      car: car.open.world.ledger.marks.includes(ID + '/director/eligible-4'),
      walk: walk.open.world.ledger.marks.includes(ID + '/director/eligible-4'),
      first: night2.open.world.ledger.marks.some(id => id.startsWith(ID + '/director/')),
    });
  }
  assert.ok(tried.some(row => row.car), 'eligible from the car on some draws');
  assert.ok(tried.some(row => !row.car), 'six chances in ten, not every time');
  assert.ok(tried.every(row => !row.walk), 'never on foot');
  assert.ok(tried.every(row => !row.first), 'never on the first night');
});

test('the dog keeps clear of every moving car', () => {
  const world = worldAt('cart');
  const r = world.open.threads[ID];
  const near = offset(cart.roadside, 30, 0);
  const beside = dogPose(r, world, {carPosition: {...near, heading: 0}, carHeading: 0, carSpeedMph: 20}, null, 0, pocket);
  assert.ok(Math.abs(distance(beside, near) - 2.6) < 1e-9 && beside.moving, 'she runs beside the door');
  const away = dogPose(r, world, {carPosition: offset(cart.roadside, 400, 0)}, null, 0, pocket);
  assert.deepEqual([away.x, away.z], [cart.roadside.x, cart.roadside.z], 'she waits at the cart');
  // Following, she keeps to her own track beside the line to the rim and waits when the car falls behind.
  const follow = {...r, beat: 'follow'};
  const rim = place([POCKET_ID, 'rim']), from = cart['wreck-turn'], length = distance(from, rim);
  const onLine = metres => ({x: from.x + (rim.x - from.x) * metres / length, z: from.z + (rim.z - from.z) * metres / length});
  const along = point => ((point.x - from.x) * (rim.x - from.x) + (point.z - from.z) * (rim.z - from.z)) / length;
  let dog = null;
  for (let i = 0; i < 800; i++) {
    const car = onLine(Math.min(1, i / 600) * length);
    dog = dogPose(follow, world, {carPosition: car}, dog, .1, pocket);
    assert.ok(distance(dog, car) >= 6 - 1e-9, 'never under the wheels: 6 m to the side of the line');
  }
  assert.ok(distance(dog, rim) < 12, 'she reaches the rim');
  // A car at the 55 km/h of the hand drive keeps her about 14 m in front of it and in sight (DOG-FINDS-POLISH).
  assert.ok(length > 120, 'the way to the rim is long enough to try');
  let ahead = null;
  for (let t = 0; t * 15.3 < length - 20; t += .1) {
    const car = onLine(t * 15.3);
    ahead = dogPose(follow, world, {carPosition: car}, ahead, .1, pocket);
    if (t < 4) continue;
    assert.ok(along(ahead) - along(car) >= 12, 'she stays in front at ' + t.toFixed(1) + ' s');
    assert.ok(distance(ahead, car) <= 18, 'and close enough to see at ' + t.toFixed(1) + ' s');
  }
  const waiting = dogPose(follow, world, {carPosition: cart['wreck-turn']}, {x: rim.x, z: rim.z}, .1, pocket);
  assert.equal(waiting.moving, false, 'she stops when she loses sight of the car');
  // While the night pickup or the party runs, she sits on her track away from the mouth and the gap.
  for (const beat of ['night-pickup', 'party', 'party-with-rell', 'party-talk']) {
    const pose = dogPose({...r, beat}, world, {}, null, 0, pocket);
    assert.ok(distance(pose, wheelGap) > 14 && distance(pose, mouth) > 20, beat);
  }
  assert.ok(distance(dogPose({...r, beat: 'pocket'}, world, {}, null, 0, pocket), place([POCKET_ID, 'vera'])) < 3,
    'at the stack she watches Vera\'s hands');
});

// Parrot is wanted at dusk in two places: at Lug's start while the Salt Mile runs, and at her post in the Pocket while
// the family waits on her release. She stands at whichever is nearer the player, so neither scene waits for ever.
test('when the Salt Mile and the family both want Parrot at dusk, she stands where the player is going', async () => {
  const {peoplePart} = await import('../src/world/open/parts/people.js');
  const {saltMilePlace} = await import('../src/world/open/content/salt-mile-places.js');
  const start = saltMilePlace(['salt-course', 'parrot']);
  // The Salt Mile is at Lug's tin; on the night of a race (SALT-MILE-AND-TOLL) she waits by the line instead.
  const withDog = beat => apply(fresh(), [{type: 'thread', id: ID, to: beat}, {type: 'thread', id: 'salt-mile', to: 'stake'},
    {type: 'find', site: POCKET_ID}]);
  const both = withDog('parrots-release');
  const parrots = (world, here) => stepOpenLand(beginOpenLand({id: 'roam', steps: [{kind: 'roam'}], open: {world}}), {
    player: {position: here}, carPosition: here, openRoam: true, onFoot: true, checkpointsEnabled: true, partOfDay: 'dusk',
  }, .1, [peoplePart]).open.parts.people.cast.filter(row => row.id === 'parrot');
  const near = (row, point) => Math.hypot(row.position.x - point.x, row.position.z - point.z) < 2;
  const atMouth = parrots(both, mouth);
  assert.equal(atMouth.length, 1, 'one Parrot in the cast');
  assert.ok(near(atMouth[0], parrotAt), 'at the Pocket she keeps her post for the family');
  const atStart = parrots(both, start);
  assert.equal(atStart.length, 1);
  assert.ok(near(atStart[0], start), 'at the Salt Mile she waits by the driver\'s door');
  // Once the family has gone home, the Salt Mile has her at dusk wherever the player is.
  assert.ok(near(parrots(withDog('homecoming'), mouth)[0], start));
});

// The dog leads the car off the road at the cart, past the turn towards the wrecks and on to the rim. Wherever the Pocket
// stands, that way is off every deck, and the car can drive all of it.
test('wherever the Pocket stands, the car can follow the dog from the cart to the rim', async () => {
  const {sampleLine} = await import('../src/world/scablands-ways.js');
  const {stepMover} = await import('../src/world/scablands-movers.js');
  const {scablandsFloorsAt} = await import('../src/world/scablands-ground.js');
  const {distanceToNet} = await import('../src/world/scablands-road.js');
  for (const [index, at] of POCKET_POSITIONS.entries()) {
    const pocketAt = LAND.at(...at), spots = SPOKE_CART_SPOTS[index], label = 'the Pocket at ' + at.join(', ');
    const rim = dogPlace([POCKET_ID, 'rim'], id => id === POCKET_ID ? pocketAt : null);
    assert.deepEqual(cartSpotsFor(pocketAt), spots);
    assert.ok(distanceToNet(spots['town-turn'].x, spots['town-turn'].z) < 1, label + ': the turn home is on the road');
    const samples = sampleLine([spots.roadside, spots['wreck-turn'], rim], 2);
    for (const point of samples) assert.equal(scablandsFloorsAt(point.x, point.z, []), 1, label + ': off every deck');
    for (const [step, to] of samples.slice(1).entries())
      assert.equal(stepMover(samples[step], to, {radius: 1.2}).blocked, false, label + ': a clear, grippy way to the rim');
  }
});

test('the look draws the burnt cart and the dog only with story choices on, and loads the camp dog once', async () => {
  const {createDogLook} = await import('../src/world/open/looks/dog-came-back-look.js');
  const asked = [];
  const look = createDogLook(url => { asked.push(url); return new Promise(() => {}); }, (mesh, point) =>
    mesh.position.set(point.x, 0, point.z));
  const cartMesh = look.group.getObjectByName('The burnt cart');
  let open = at(beginAt('cart'), offset(cart.roadside, 10, 0));
  look.update(open, cart.roadside, 1, null);
  assert.equal(cartMesh.visible, true);
  assert.deepEqual([cartMesh.position.x, cartMesh.position.z], [cart.roadside.x, cart.roadside.z]);
  assert.equal(asked.length, 1, 'the dog model is asked for when she is near');
  look.update(open, cart.roadside, 2, null);
  assert.equal(asked.length, 1);
  look.update(null, cart.roadside, 3, null);
  assert.equal(cartMesh.visible, false, 'story choices off draw nothing');
  look.dispose();
  const {createSignView} = await import('../src/world/open/sign-view.js');
  const view = createSignView({loadAsset: () => new Promise(() => {})});
  assert.ok(view.group);
  view.dispose();
});

test('every browser-side expression of the dog scenario parses', async () => {
  const {pageFunctions, pageSource} = await import('./scenarios/open-dog-came-back.mjs');
  for (const name of Object.keys(pageFunctions)) assert.doesNotThrow(() => new Function('return ' + pageSource(name)), name);
  const {scablandsFloorsAt} = await import('../src/world/scablands-ground.js');
  const startAt = {x: cart.roadside.x + (cart['town-turn'].x - cart.roadside.x) * 70 / distance(cart.roadside, cart['town-turn']),
    z: cart.roadside.z + (cart['town-turn'].z - cart.roadside.z) * 70 / distance(cart.roadside, cart['town-turn'])};
  assert.equal(scablandsFloorsAt(startAt.x, startAt.z, []), 1, 'the scenario starts off every deck');
  assert.equal(scablandsFloorsAt(gate.x, gate.z + 70, []), 1);
});
