// The rolling roadblock in the open land (OPEN-T-ROAD part 2): the ditch, Finch, the watch from the Crow's Step, the
// Ring's spikes, the gap between the wrecks, the chase past the burn, the week of cool trips and what is said later.
// Memory-only worlds; no graphics.
import assert from 'node:assert/strict';
import story from '../src/story/threads/content/rolling-roadblock.js';
import {namedThrow} from '../src/story/ledger.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns, threadsAtBankedHearth} from '../src/world/open/parts/threads.js';
import {missionsPart, abandonOpenMission} from '../src/world/open/parts/missions.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {sitePosition, siteSpot} from '../src/world/open/site-rule.js';
import {DUSK_START} from '../src/world/open/day-rule.js';
import {lookoutSees} from '../src/world/open/content/mission-kinds.js';
import {scablandsSurfaceHeightAt, scablandsFloorsAt} from '../src/world/scablands-ground.js';
import {roadblockPlace, roadblockGapWrecks} from '../src/world/open/content/rolling-roadblock-places.js';
import {createGapWrecks} from '../src/world/open/looks/rolling-roadblock-look.js';
import {playFriendsHeadless, pageFunctions, pageSource} from './open-friends-harness.mjs';
import {run as scenario} from './scenarios/open-rolling-roadblock.mjs';

const id = story.id;
assert.ok(OPEN_THREADS.includes(story), 'the open-land roster includes The rolling roadblock');
const apply = (world, effects, key = 'fixture') => applyEffects(world, {id: key, effects}).world;
const others = /^(salt-mile|whose-tools)\//;
const marks = (...names) => names.map(name => ({type: 'mark', id: others.test(name) ? name : id + '/' + name}));
const base = (effects = []) => apply(newWorld({seed: 1234, night: 7, embers: 8}), effects);
const from = (beat, effects = []) => base([{type: 'thread', id, to: beat}, ...effects]);
const P = spot => roadblockPlace(spot, base());
const parts = [createThreadsPart([story]), missionsPart];
const begin = world => beginOpenLand({id: 'roam', steps: [{kind: 'roam'}], open: {world}});
const frame = (open, at, extra = {}, dt = .1) => stepOpenLand(open, {openRoam: true, checkpointsEnabled: true,
  partOfDay: 'day', player: {position: at}, carPosition: at, missionHeightAt: () => 0, ...extra}, dt, parts);
const step = (...args) => frame(...args).open;
const record = open => open.world.open.threads[id];
const has = (open, name) => open.world.ledger.marks.includes(id + '/' + name);
const said = result => result.requests.filter(row => row.type === 'say').map(row => row.text);
const onFoot = {onFoot: true}, dusk = {partOfDay: 'dusk'};
const talk = (open, beat, value, at, extra = {}) => {
  const scene = id + '/' + beat + '/decision';
  return step(open, at, {jobEvents: [{type: 'talkChoice', scene, id: scene + '/' + value}], ...extra});
};
const active = open => open.parts.missions.active;
const ditch = P('ditch'), finch = P('finch'), gap = P('gap'), inside = P('inside'), step_ = sitePosition('crows-step', 1234);
const burnTurn = P('burn-edge-turn'), burnEdge = P('roadblock-burn-edge'), ring = sitePosition('bus-ring', 1234);

// 1. With story-choices off nothing of it loads. It is never offered at the banked hearth; out in the land the director
// offers it from Night 2 on an even nightly draw.
const drawn = (night, wins) => Array.from({length: 60}, (_, n) => n + 1).find(seed =>
  namedThrow({seed}, id + '/night-' + night + '/start', .5) === wins);
const roaming = (night, seed, extra = {}) => record(stepOpenLand(begin(newWorld({seed, night, embers: 8})), {openRoam: true,
  checkpointsEnabled: true, partOfDay: 'day', groundRegion: 'hardpan', player: {position: {x: 0, z: 0}}, ...extra}, .1,
  [createThreadsPart([story])]).open)?.beat;
assert.equal(roaming(2, drawn(2, true)), 'sign');
assert.equal(roaming(2, drawn(2, false)), undefined, 'the night draw can pass it by');
assert.equal(roaming(1, drawn(1, true)), undefined, 'the director waits for the second night');
assert.equal(roaming(2, drawn(2, true), {checkpointsEnabled: false}), undefined);
assert.equal(roaming(2, drawn(2, true), {onFoot: true}), undefined, 'offered to a driver');
assert.equal(roaming(2, drawn(2, true), {player: {position: {x: 6100, z: 0}}}), undefined, 'not in Tin Town');
for (const night of [2, 3, 7]) assert.equal(threadsAtBankedHearth({world: newWorld({seed: drawn(night, true), night, embers: 8}),
  view: {checkpointsEnabled: true}}, [story]).open.threads[id], undefined, 'never offered at the hearth');
assert.ok(!openThreadSigns({world: from('sign'), view: {checkpointsEnabled: false}}).some(row => row.id === id));

// 2. The ditch is on the East Road below the Crow's Step, the only road the Step can see, clear of the bridge.
const signAt = openThreadSigns({world: from('sign'), view: {checkpointsEnabled: true}}).find(row => row.id === id);
assert.equal(signAt.sign.kind, 'wreckage');
assert.ok(Math.hypot(signAt.at.x - ditch.x, signAt.at.z - ditch.z) < 1);
for (const spot of ['ditch', 'gap', 'inside', 'roadblock-turn', 'roadblock-gap-exit', 'burn-edge-turn', 'roadblock-burn-edge'])
  assert.equal(scablandsFloorsAt(P(spot).x, P(spot).z, []), 1, spot + ' is clear of bridges');
const turn = P('roadblock-turn');
assert.ok(lookoutSees({x: turn.x, z: turn.z, eye: 1.8}, step_, scablandsSurfaceHeightAt), "the trucks' lamps reach the Crow's Step");
const approach = {x: ditch.x + (ditch.x - gap.x) / 2, z: ditch.z + (ditch.z - gap.z) / 2};
let open = step(begin(from('sign')), approach, {}, 1);
assert.equal(record(open).beat, 'sign', 'the wreckage is seen for three seconds');
const seen = frame(open, approach, {}, 2.2);
assert.equal(record(seen.open).beat, 'finch');
assert.deepEqual(said(seen), story.beats.sign.thoughts);
assert.ok(seen.events.some(row => row.cue === 'open.roadblock.cart'));
assert.equal(record(step(begin(from('sign')), {x: ditch.x + 500, z: ditch.z}, {}, 4)).beat, 'sign', 'too far to see');
const toldBy = frame(seen.open, ditch);
assert.equal(record(toldBy.open).beat, 'plan');
assert.equal(said(toldBy).length, 4);

// 3. Finch stands by his cart. His plan opens once his lines are heard at the ditch, from the car or on foot: each
// place a plan is made at is marked on the map by name, and driving there chooses it. Walking up to him opens a talk that
// holds every plan open to the driver; saying one chooses it as driving there does (ROADBLOCK-PLAN-AND-GAP).
const cast = world => stepOpenLand(begin(world), {player: {position: finch}, carPosition: finch, checkpointsEnabled: true,
  openRoam: true, onFoot: true, partOfDay: 'day'}, .1, [peoplePart]).open.parts.people.cast.filter(row => row.id === 'finch');
assert.equal(cast(from('plan')).length, 1, 'one Finch');
assert.ok(Math.hypot(cast(from('plan'))[0].position.x - finch.x, cast(from('plan'))[0].position.z - finch.z) < 1);
const planLines = effects => said(frame(begin(from('plan', effects)), finch, onFoot));
assert.equal(planLines([]).length, 0);
assert.ok(planLines(marks('salt-mile/won-clean')).some(text => text.startsWith('Finch: Lug is in the middle truck')));
assert.ok(planLines(marks('whose-tools/ring-refused-the-rats')).some(text => text.includes("I'll lend you our road spikes")));
assert.ok(!planLines(marks('whose-tools/ring-refused-the-rats', 'borrowed-spikes')).some(text => text.includes('road spikes')));
const planned = (effects = []) => step(begin(from('plan', effects)), finch, onFoot);
const mapMarks = result => result.requests.find(row => row.type === 'missionDestinations')?.places.map(row => row.name);
const GAP_NAME = 'The gap, past the Girder Bridge';
const heardFromCar = step(toldBy.open, ditch);
assert.deepEqual(mapMarks(frame(heardFromCar, ditch)), ["The Crow's Step", GAP_NAME, 'The burn edge']);
assert.equal(record(step(heardFromCar, inside)).beat, 'gap', 'driving to the gap chooses it without walking up to Finch');
const ringOffered = step(begin(from('plan', marks('whose-tools/ring-refused-the-rats'))), ditch);
assert.deepEqual(mapMarks(frame(ringOffered, ditch)), ["The Crow's Step", 'The Bus Ring', GAP_NAME, 'The burn edge'],
  'the Ring is marked only when Gasket offers the spikes');
const offered = frame(planned(), finch, {onFoot: true, interact: true}).requests.find(row => row.type === 'talk');
assert.deepEqual(offered.scene.choices.map(row => row.id.split('/').pop()), ['watch', 'gap', 'burn', 'leave']);
assert.match(offered.scene.choiceHint, /drive to its place marked on the map/);
assert.equal(frame(planned(), ditch, {interact: true}).requests.find(row => row.type === 'talk'), undefined,
  'the talk is had on foot beside Finch');
const toldFinch = talk(planned(), 'plan', 'gap', finch, onFoot);
assert.equal(record(toldFinch).beat, 'gap', 'saying a driven plan to Finch chooses it');
assert.ok(has(toldFinch, 'chose/gap'));
const left = talk(planned(), 'plan', 'leave', finch, onFoot);
assert.equal(record(left).end, 'left');
assert.ok(has(left, 'road-shut-at-dusk'));
assert.equal(record(step(planned(), gap)).beat, 'plan', 'driving along the road through the gap does not choose it');
for (const [choice, at, beat] of [['watch', step_, 'watch'], ['gap', inside, 'gap'], ['burn', burnTurn, 'chase']]) {
  const chosen = step(planned(), at);
  assert.equal(record(chosen).beat, beat, choice);
  assert.ok(has(chosen, 'chose/' + choice));
}
assert.equal(record(step(planned(), ring)).beat, 'plan', 'no spikes without the Ring refusing the Rats');
const toRing = step(planned(marks('whose-tools/ring-refused-the-rats')), ring);
assert.equal(record(toRing).beat, 'ring');
const lent = frame(toRing, ring);
assert.equal(record(lent.open).beat, 'plan');
assert.ok(has(lent.open, 'borrowed-spikes'));
assert.deepEqual(mapMarks(frame(lent.open, ditch)), ["The Crow's Step", GAP_NAME, 'The burn edge'],
  'the Ring is no longer marked once the spikes are lent');
assert.ok(said(lent).includes("Gasket: Here are the spikes. Bring them back when you're done, and don't leave them out for a bean cart."));
assert.equal(record(step(lent.open, ring)).beat, 'plan', 'the spikes are lent once');

// 4. The watch waits for dusk on the Crow's Step. Driving off its far side unseen shows the turn; lingering in the
// trucks' lamps gets the car seen.
assert.equal(active(step(begin(from('watch')), step_)), undefined, 'the trucks run at dusk');
const watching = step(begin(from('watch')), step_, dusk);
assert.equal(active(watching)?.mission.kind, 'lookout');
const unseen = frame(step(watching, step_, dusk, .5), P('roadblock-watch-exit'), dusk);
assert.equal(record(unseen.open).beat, 'plan');
assert.ok(has(unseen.open, 'watched-the-turn') && !has(unseen.open, 'lookout-seen'));
let lingering = watching;
for (let i = 0; i < 100 && active(lingering); i++) lingering = step(lingering, step_, dusk, 1);
assert.equal(record(lingering).beat, 'plan');
assert.ok(has(lingering, 'watched-the-turn') && has(lingering, 'lookout-seen'));
assert.equal(record(step(planned(marks('watched-the-turn')), step_)).beat, 'plan', 'the turn is watched once');

// 5. The gap: four wreck stacks narrow the East Road to an opening one truck wide while the storyline runs. At dusk the
// trucks come back from their turn abreast; a car in the opening when they reach the wrecks jams them, and holding it
// wins the road. Anywhere else when they arrive, out of the opening too long, or firing first, loses it.
const across = at => (at.x - gap.x) * Math.cos(gap.heading) - (at.z - gap.z) * Math.sin(gap.heading);
const wrecks = roadblockGapWrecks(base());
assert.equal(wrecks.length, 4);
const opening = 2 * (Math.min(...wrecks.map(at => Math.abs(across(at)))) - 1.85);
assert.ok(opening > 6 && opening < 7, 'an opening one truck wide: ' + opening.toFixed(1) + ' m');
const gapSolids = result => result.requests.find(row => row.type === 'solids' && row.id === id + '/wrecks')?.solids;
assert.equal(gapSolids(frame(begin(from('plan')), ditch))?.length, 4, 'the wrecks stand while the storyline runs');
assert.deepEqual(gapSolids(frame(left, finch, onFoot)), [], 'and are gone when it ends');
// OPEN-T-ROAD-SECOND-DRIVE: each stack is drawn as two wrecked cars, one crushed on top of the other, inside its solid.
{
  const wrecks = roadblockGapWrecks(base()), look = createGapWrecks(wrecks);
  assert.deepEqual(look.children.map(mesh => mesh.name), ['Gap wrecks sheet', 'Gap wrecks frame', 'Gap wrecks rubber']);
  const reach = wrecks.map(() => ({across: 0, along: 0, low: Infinity, high: -Infinity}));
  for (const mesh of look.children) {
    const points = mesh.geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getZ(i);
      const index = wrecks.reduce((best, at, k) =>
        Math.hypot(x - at.x, z - at.z) < Math.hypot(x - wrecks[best].x, z - wrecks[best].z) ? k : best, 0);
      const at = wrecks[index], stack = reach[index], dx = x - at.x, dz = z - at.z;
      const height = points.getY(i) - scablandsSurfaceHeightAt(at.x, at.z);
      stack.across = Math.max(stack.across, Math.abs(dx * Math.cos(at.heading) - dz * Math.sin(at.heading)));
      stack.along = Math.max(stack.along, Math.abs(dx * Math.sin(at.heading) + dz * Math.cos(at.heading)));
      stack.low = Math.min(stack.low, height);
      stack.high = Math.max(stack.high, height);
    }
  }
  for (const [index, stack] of reach.entries()) {
    assert.ok(stack.across <= 1.85 && stack.along <= 3, 'stack ' + index + ' stays inside its solid');
    assert.ok(stack.low > -.3 && stack.low < .3, 'stack ' + index + ' stands on the road');
    assert.ok(stack.high > 2.4 && stack.high < 3.2, 'stack ' + index + ' is two cars high: ' + stack.high.toFixed(2) + ' m');
  }
  look.traverse(node => node.geometry?.dispose());
}
const gapMission = (effects = []) => active(step(begin(from('gap', effects)), gap, dusk));
assert.equal(active(step(begin(from('gap')), gap)), undefined, 'the trucks run at dusk');
assert.equal(gapMission().mission.kind, 'gap');
assert.equal(gapMission().mission.rule.lanes.length, 3);
assert.equal(gapMission(marks('borrowed-spikes')).mission.rule.lanes.length, 2, 'the spikes turn the last truck back');
const holdOf = effects => gapMission(effects).mission.rule.holdSeconds;
assert.equal(holdOf([]), 20);
assert.equal(holdOf(marks('watched-the-turn')), 15, 'a clean scout gets there first');
assert.equal(holdOf(marks('watched-the-turn', 'lookout-seen')), 20, 'the Rats saw the lookout');
assert.equal(holdOf(marks('salt-mile/won-clean')), 15, 'Lug gives room once');
assert.equal(holdOf(marks('salt-mile/won-clean', 'ran-the-gap-again')), 20, 'Lug has spent his lift');
assert.equal(holdOf(marks('watched-the-turn', 'salt-mile/won-clean')), 10);
assert.equal(gapMission(marks('lookout-seen')).mission.rule.outOfLineSeconds, 4, 'alerted Rats line up sooner');
assert.equal(gapMission().mission.rule.outOfLineSeconds, 6);
const roadOf = effects => {
  const {path} = gapMission(effects).mission.rule;
  assert.ok(path.every(point => scablandsFloorsAt(point.x, point.z, []) === 1), "the trucks' road is clear of bridges");
  return path.slice(1).reduce((sum, point, i) => sum + Math.hypot(point.x - path[i].x, point.z - path[i].z), 0);
};
assert.ok(Math.abs(roadOf([]) - 230) < 1);
assert.ok(Math.abs(roadOf(marks('watched-the-turn')) - 290) < 1, 'a clean scout sees them coming sooner');
assert.ok(Math.abs(roadOf(marks('watched-the-turn', 'lookout-seen')) - 170) < 1, 'alerted Rats come sooner');
const trucks = result => result.requests.find(row => row.type === 'missionLookouts' && row.id === id + '/gap')?.posts;
const fromGap = at => Math.hypot(at.x - gap.x, at.z - gap.z);
const started = frame(begin(from('gap')), gap, dusk);
assert.equal(trucks(started).length, 3);
assert.ok(trucks(started).every(at => fromGap(at) > 200), 'the trucks start back at their turn');
const atGap = {x: gap.x, z: gap.z}, aside = {x: inside.x, z: inside.z};
let held = started.open, closest = Infinity;
const heldLines = [];
for (let i = 0; i < 120 && active(held); i++) {
  const result = frame(held, atGap, dusk, .5);
  heldLines.push(...said(result));
  for (const at of trucks(result) ?? []) closest = Math.min(closest, fromGap(at));
  assert.notDeepEqual(gapSolids(result), [], 'the wrecks stand through the run and its end');
  held = result.open;
}
assert.equal(record(held).beat, 'week-open');
assert.ok(has(held, 'road-open-at-dusk'));
assert.equal(held.world.ledger.words.glasshouse, 'Friendly');
assert.ok(heldLines.includes("They've turned in together and jammed against the wrecks. I'll keep the car right here."));
assert.ok(closest > 7.5, 'the jammed trucks stop short of the car in the opening: ' + closest.toFixed(1) + ' m');
let late = step(begin(from('gap')), gap, dusk);
for (let i = 0; i < 40 && active(late); i++) late = step(late, aside, dusk, 1);
assert.equal(record(late).beat, 'lost', 'a car beside the road when the trucks arrive loses the gap');
const lostLines = frame(late, gap, dusk);
assert.equal(record(lostLines.open).end, 'left');
assert.ok(has(lostLines.open, 'pushed-off') && has(lostLines.open, 'road-shut-at-dusk'));
assert.ok(said(lostLines).includes(`Finch: ${story.beats.lost.lines[0].words}`));
let leaving = step(begin(from('gap')), gap, dusk);
for (let i = 0; i < 25; i++) leaving = step(leaving, atGap, dusk, 1);
assert.ok(active(leaving)?.state.wedged, 'the trucks have jammed');
for (let i = 0; i < 5; i++) leaving = step(leaving, aside, dusk, 1);
assert.ok(active(leaving), 'a few seconds out of the opening are forgiven');
leaving = step(leaving, aside, dusk, 1);
assert.equal(record(leaving).beat, 'lost', 'six seconds out of the opening let a truck through');
// OPEN-T-ROAD-SECOND-DRIVE: the wait in the opening was 28 seconds after a clean scout. The trucks now come faster
// and brake into the wrecks, so the jam comes in about 13 to 16 seconds, and never so soon that the car cannot get there.
const jamSeconds = effects => {
  let open = step(begin(from('gap', effects)), gap, dusk);
  for (let seconds = .5; seconds <= 40; seconds += .5) {
    open = step(open, atGap, dusk, .5);
    if (active(open)?.state.wedged) return seconds;
  }
  return Infinity;
};
const plainJam = jamSeconds([]), scoutedJam = jamSeconds(marks('watched-the-turn'));
const alertedJam = jamSeconds(marks('watched-the-turn', 'lookout-seen'));
assert.ok(plainJam >= 11 && plainJam <= 15, 'the trucks jam in about 13 seconds: ' + plainJam);
assert.ok(scoutedJam >= 14 && scoutedJam <= 18, 'a clean scout waits about 16 seconds, not 28: ' + scoutedJam);
assert.ok(alertedJam >= 8 && alertedJam < plainJam, 'alerted Rats come sooner, with time still to reach the gap: ' +
  alertedJam);
const fired = step(step(begin(from('gap')), gap, dusk), gap, {...dusk, missionShot: true});
assert.equal(record(fired).beat, 'lost', 'an early shot lets the trucks close the gap');

// 6. The chase past the burn: three trucks follow from the turn. Reaching the burn's lookouts starts the quarrel.
const chasing = (effects = []) => step(begin(from('chase', effects)), burnTurn, dusk);
assert.equal(active(step(begin(from('chase')), burnTurn)), undefined, 'the trucks run at dusk');
assert.equal(active(chasing()).mission.kind, 'outrun');
assert.equal(active(chasing()).state.route.starts.length, 3);
const middle = effects => active(chasing(effects)).state.route.starts[1];
assert.ok(Math.hypot(middle(marks('salt-mile/won-clean')).x - burnTurn.x, middle(marks('salt-mile/won-clean')).z - burnTurn.z) >
  Math.hypot(middle().x - burnTurn.x, middle().z - burnTurn.z) + 50, "Lug's truck hangs back");
const away = frame(chasing(), burnEdge, dusk);
assert.equal(record(away.open).end, 'quarrel');
assert.ok(has(away.open, 'set-two-enemies-on'));
assert.equal(away.open.world.open.feuds['road-rats'], 'Raiding');
assert.equal(away.open.world.ledger.feud, 'Raiding', "the Ash Men's feud is the ledger's own");
assert.ok(away.events.some(row => row.cue === 'open.roadblock.alarm'));
assert.equal(record(step(chasing(), burnTurn, {...dusk, combatWrecking: true})).beat, 'lost');

// 7. A week of cool trips: Finch's choice at the ditch, and one more run once the trucks are back after seven nights.
const week = step(begin(from('week-open', marks('salt-mile/won-clean'))), finch, onFoot);
const weekTalk = frame(week, finch, {onFoot: true, interact: true}).requests.find(row => row.type === 'talk');
assert.deepEqual(weekTalk.scene.choices.map(row => row.id.split('/').pop()), ['end-week']);
assert.equal(record(talk(week, 'week-open', 'end-week', finch, onFoot)).end, 'open-for-a-week');
assert.equal(record(step(week, inside)).beat, 'week-open', 'the trucks are not back yet');
const later = (world, nights) => ({...world, ledger: {...world.ledger, night: world.ledger.night + nights}});
const again = step(begin(later(week.world, 7)), inside);
assert.equal(record(again).beat, 'gap');
assert.ok(has(again, 'ran-the-gap-again'));
assert.equal(active(step(again, gap, dusk)).mission.rule.holdSeconds, 20, 'no second lift from Lug on the return run');

// 8. Ignored for three banked nights, the trucks keep the road.
const ignored = step(begin(later(from('sign'), 3)), {x: 0, z: 0});
assert.equal(record(ignored).end, 'ignored');
assert.ok(has(ignored, 'road-shut-at-dusk'));

// 9. What is said later: Finch at the Glasshouse, Rell by the wash in Tin Town.
const heard = (effects, at) => frame(step(begin(base([{type: 'thread', id, to: 'plan'}, {type: 'thread', id, end: 'left'},
  ...effects])), at, onFoot), at, {onFoot: true, interact: true}).requests.filter(row => row.lineId?.includes('/later/'))
  .map(row => row.text);
const atCart = siteSpot('glasshouse', base().open.landSeed, 'cart');
assert.ok(heard(marks('road-shut-at-dusk'), atCart).some(text => text.startsWith("Finch: We're making the bean runs in daylight")));
assert.ok(heard(marks('pushed-off'), atCart).some(text => text.startsWith('Finch: Marigold heard you went at those trucks')));
assert.ok(heard(marks('set-two-enemies-on'), P('rell')).some(text => text.startsWith('Rell: The Ash Men stopped our carts')));

// 10. A gap run interrupted by closing the land starts again on reload, and the save keeps the record.
const pending = abandonOpenMission(step(begin(from('gap')), gap, dusk));
const memory = settleOpenWorld({}, pending.world);
assert.ok(memory.ok, memory.reason);
const reopened = savedOpenRecord(JSON.parse(JSON.stringify(memory.profile)));
assert.equal(active(step(begin({...pending.world, open: reopened}), gap, dusk)).mission.id, id + '/gap');

// 11. The browser scenario's page calls parse, and its placements play through the production game headless.
for (const name of Object.keys(pageFunctions)) new Function('return ' + pageSource(name, 'sample'));
const played = await playFriendsHeadless(scenario);
assert.equal(played.open.threads[id].end, 'open-for-a-week');
assert.ok(['watched-the-turn', 'road-open-at-dusk'].every(name => played.ledger.marks.includes(id + '/' + name)));
assert.ok(DUSK_START > 0);
console.log('The rolling roadblock: the ditch, the plan, the watch, the spikes, the gap, the chase, the week and later lines passed.');
