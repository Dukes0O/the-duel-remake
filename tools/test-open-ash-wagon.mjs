// The ash wagon in the open land (OPEN-T-ROAD part 3): the ruts, the count at the Walkers' camp, the wagon stopped at
// the crossing, the answer after dark and the stand at the camp, the tail to the Grey Camp, the back road, Tin Town
// paying the tenth, and what Rell says later. Memory-only worlds; no graphics.
import assert from 'node:assert/strict';
import story from '../src/story/threads/content/ash-wagon.js';
import dace from '../src/story/threads/content/dace-goes-looking.js';
import {threadRule} from '../src/story/threads/thread-rule.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns, threadsAtBankedHearth} from '../src/world/open/parts/threads.js';
import {missionsPart, abandonOpenMission} from '../src/world/open/parts/missions.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {DUSK_START, DARK_START} from '../src/world/open/day-rule.js';
import {scablandsSurfaceHeightAt, scablandsFloorsAt} from '../src/world/scablands-ground.js';
import {ashWagonPlace, ashWagonSpot} from '../src/world/open/content/ash-wagon-places.js';
import {QUIET_METRES} from '../src/world/open/content/friends-threads.js';
import {witnessSign} from '../src/story/threads/signs.js';
import {longHaulPlace} from '../src/world/open/content/long-haul-places.js';
import {ashWagonPose, createAshWagonLook} from '../src/world/open/looks/ash-wagon-look.js';
import {playFriendsHeadless, pageFunctions, pageSource} from './open-friends-harness.mjs';
import {run as scenario} from './scenarios/open-ash-wagon.mjs';

const id = story.id;
assert.ok(OPEN_THREADS.includes(story), 'the open-land roster includes The ash wagon');
const apply = (world, effects, key = 'fixture') => applyEffects(world, {id: key, effects}).world;
const plain = ['dace-sent-away', 'walkers-inside', 'walkers-with-clinker', 'wash-camp-taken'];
const marks = (...names) => names.map(name => ({type: 'mark',
  id: plain.includes(name) || name.startsWith('runaway/') ? name : id + '/' + name}));
const base = (effects = [], night = 13) => apply(newWorld({seed: 1234, night, embers: 8}), effects);
const from = (beat, effects = []) => base([{type: 'thread', id, to: beat}, ...effects]);
const P = spot => ashWagonSpot(base(), spot);
const parts = [createThreadsPart([story]), missionsPart];
const begin = world => beginOpenLand({id: 'roam', steps: [{kind: 'roam'}], open: {world}});
const frame = (open, at, extra = {}, dt = .1) => stepOpenLand(open, {openRoam: true, checkpointsEnabled: true,
  partOfDay: 'day', player: {position: at}, carPosition: at, missionHeightAt: () => 0, ...extra}, dt, parts);
const step = (...args) => frame(...args).open;
const record = open => open.world.open.threads[id];
const has = (open, name) => open.world.ledger.marks.includes(id + '/' + name);
const said = result => result.requests.filter(row => row.type === 'say').map(row => row.text);
const onFoot = {onFoot: true}, dusk = {partOfDay: 'dusk'}, dark = {partOfDay: 'dark'};
const talk = (open, beat, value, at, extra = {}) => {
  const scene = id + '/' + beat + '/decision';
  return step(open, at, {jobEvents: [{type: 'talkChoice', scene, id: scene + '/' + value}], ...extra});
};
const later = (world, nights = 1) => ({...world, ledger: {...world.ledger, night: world.ledger.night + nights}});
const nextNight = (open, nights = 1) => begin(later(open.world, nights));
const active = open => open.parts.missions.active;
const rell = P('rell'), ruts = P('ruts'), crossing = P('crossing'), shade = P('yard-shade'), yardBack = P('yard-back');
const store = longHaulPlace(['tin-town', 'store'], base());

// 1. With story-choices off nothing of it loads. The director offers it only on the night before a collection (13, 23,
// 33), and only while the Walkers keep their own camp outside Tin Town.
const roaming = (night, effects = [], extra = {}) => record(stepOpenLand(begin(base(effects, night)), {openRoam: true,
  checkpointsEnabled: true, partOfDay: 'day', groundRegion: 'hardpan', player: {position: {x: 0, z: 0}}, ...extra}, .1,
  [createThreadsPart([story])]).open)?.beat;
for (const night of [13, 23, 33]) assert.equal(roaming(night), 'sign', 'offered on Night ' + night);
for (const night of [12, 14, 18, 22, 24]) assert.equal(roaming(night), undefined, 'not on Night ' + night);
assert.equal(roaming(13, [], {checkpointsEnabled: false}), undefined);
for (const name of ['walkers-inside', 'walkers-with-clinker', 'wash-camp-taken'])
  assert.equal(roaming(13, marks(name)), undefined, 'no camp outside Tin Town with ' + name);
const atHearth = night => threadsAtBankedHearth({world: base([], night), view: {checkpointsEnabled: true}}, [story]).open.threads[id];
assert.equal(atHearth(13)?.beat, 'sign', 'the hearth can offer it on the night before a collection');
assert.equal(atHearth(14), undefined);
assert.ok(!openThreadSigns({world: from('sign'), view: {checkpointsEnabled: false}}).some(row => row.id === id));

// 2. The ruts run 140 metres from the Walkers' camp towards the Grey Camp, and are seen from within 40 metres of any part
// of them for three seconds (ASH-WAGON-FIXES: at 200 metres they could not be read).
const signAt = openThreadSigns({world: from('sign'), view: {checkpointsEnabled: true}}).find(row => row.id === id);
assert.equal(signAt.sign.kind, 'tracks');
assert.ok(Math.hypot(signAt.at.x - ruts.x, signAt.at.z - ruts.z) < 1);
for (const spot of ['rell', 'ruts', 'crossing', 'wagon', 'escort-front', 'escort-back', 'lookout', 'yard-shade', 'yard-back',
  'back-road-bend', 'back-road-exit']) assert.equal(scablandsFloorsAt(P(spot).x, P(spot).z, []), 1, spot + ' is on open ground');
// The wagon's road and the back road stay on ground a car can drive: no step of more than a metre in two metres.
for (const path of [P('road'), [yardBack, P('back-road-bend'), P('back-road-exit')], [rell, crossing]])
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], span = Math.hypot(b.x - a.x, b.z - a.z);
    for (let t = 2; t <= span; t += 2) {
      const h = s => scablandsSurfaceHeightAt(a.x + (b.x - a.x) * s / span, a.z + (b.z - a.z) * s / span);
      assert.ok(Math.abs(h(t) - h(t - 2)) < 1, 'the road between ' + JSON.stringify(a) + ' and ' + JSON.stringify(b) + ' is drivable');
    }
  }
const away = (metres, out = P('camp-road')) => {
  const span = Math.hypot(out.x - ruts.x, out.z - ruts.z);
  return {x: ruts.x + (out.x - ruts.x) / span * metres, z: ruts.z + (out.z - ruts.z) / span * metres};
};
assert.equal(signAt.sign.seenWithin, 40);
assert.equal(signAt.sign.along, 140);
const beside = (metres, side) => ({x: ruts.x + Math.sin(ruts.heading) * metres + Math.cos(ruts.heading) * side,
  z: ruts.z + Math.cos(ruts.heading) * metres - Math.sin(ruts.heading) * side});
let open = step(begin(from('sign')), away(120), {}, 1);
assert.equal(record(open).beat, 'sign', 'the ruts are seen for three seconds');
const seen = frame(open, away(120), {}, 2.2);
assert.equal(record(seen.open).beat, 'count');
assert.deepEqual(said(seen), story.beats.sign.thoughts);
assert.ok(seen.events.some(row => row.cue === 'open.wagon.ruts'));
assert.equal(record(step(begin(from('sign')), beside(90, 35), {}, 4)).beat, 'count', 'read from beside the middle of them');
assert.equal(record(step(begin(from('sign')), beside(-30, 0), {}, 4)).beat, 'count', 'read from behind the camp end');
assert.equal(record(step(begin(from('sign')), away(200), {}, 4)).beat, 'sign', 'too far past their end to make out');
assert.equal(record(step(begin(from('sign')), beside(90, 50), {}, 4)).beat, 'sign', 'too far to the side to make out');

// 3. Rell, Wim and Dace are at the carts. Dace is not there once he has been sent away or has gone looking.
const cast = world => stepOpenLand(begin(world), {player: {position: rell}, carPosition: rell, checkpointsEnabled: true,
  openRoam: true, onFoot: true, partOfDay: 'day'}, .1, [peoplePart]).open.parts.people.cast;
const who = world => cast(world).filter(row => ['rell', 'wim', 'dace', 'auntie-solder'].includes(row.id) &&
  Math.hypot(row.position.x - rell.x, row.position.z - rell.z) < 6).map(row => row.id).sort();
assert.deepEqual(who(from('count')), ['dace', 'rell', 'wim']);
assert.deepEqual(who(from('count', marks('dace-sent-away'))), ['rell', 'wim']);
assert.deepEqual(who(from('count', [{type: 'thread', id: dace.id, to: Object.keys(dace.beats)[0]}])), ['rell', 'wim'],
  'Dace is out looking');
assert.deepEqual(who(from('intercept')), ['rell', 'wim']);
const near = (world, person, at) => cast(world).filter(row => row.id === person)
  .some(row => Math.hypot(row.position.x - at.x, row.position.z - at.z) < 3);
assert.ok(near(from('store'), 'rell', store) && near(from('store'), 'auntie-solder', store), 'Rell and Auntie Solder at the store');

// 4. The count: walking up to Rell starts it at once. Its talk holds the count's lines, so the question stands above the
// choices, which are said to her; nothing of it is captioned (TALK-READS-WHOLE).
const counting = (effects = []) => frame(begin(from('count', effects)), rell, onFoot);
const inTalk = result => (result.requests.find(row => row.type === 'talk')?.scene.lines ?? [])
  .map(row => row.speaker.charAt(0).toUpperCase() + row.speaker.slice(1) + ': ' + row.words);
const counted = counting();
assert.equal(said(counted).length, 0);
assert.equal(inTalk(counted).length, 5);
assert.ok(inTalk(counted)[0].startsWith('Wim: There are fewer jars'));
assert.ok(inTalk(counted).some(text => text.startsWith('Dace: I hate seeing her count')));
assert.ok(!inTalk(counting(marks('dace-sent-away'))).some(text => text.startsWith('Dace:')));
const drawn = counting(marks('runaway/drew-the-camp'));
assert.ok(inTalk(drawn).some(text => text.startsWith('Rell: Then you can start from the unloading yard')));
const offer = result => result.requests.find(row => row.type === 'talk')?.scene.choices.map(row => row.id.split('/').pop());
assert.deepEqual(offer(counted), ['stop', 'follow', 'pay', 'leave']);
assert.deepEqual(offer(drawn), ['stop', 'take-back-way', 'pay', 'leave']);
assert.equal(record(frame(begin(from('count')), {x: rell.x + 5, z: rell.z}, onFoot).open).beat, 'count', 'Rell talks within reach');
const left = talk(counted.open, 'count', 'leave', rell, onFoot);
assert.equal(record(left).end, 'left');
assert.ok(has(left, 'tenth-left'));
const chosen = choice => talk(counted.open, 'count', choice, rell, onFoot);

// 5. The wagon comes the night after the count, at dusk, to the crossing. Waiting there by day waits for dusk; on the
// night of the count there is nothing to wait for.
const stopping = chosen('stop');
assert.equal(record(stopping).beat, 'intercept');
assert.equal(active(step(stopping, crossing, dusk)), undefined, 'the wagon is due tomorrow');
// A day-clocked land: pressing to wait moves the clock on.
const clocked = (world, seconds = 300) => beginOpenLand({id: 'roam', steps: [{kind: 'roam'}],
  open: {world: {...world, open: {...world.open, day: {night: world.ledger.night, seconds}}}, dayClock: true}});
const waitedTo = (world, at, seconds, extra = {}) => step(clocked(world, seconds), at, {interact: true, ...extra}).daySeconds;
assert.ok(waitedTo(stopping.world, crossing, 300) < DUSK_START, 'no wait on the night of the count');
assert.ok(waitedTo(later(stopping.world), crossing, 300) >= DUSK_START);
const intercepting = step(nextNight(stopping), crossing, dusk);
const fight = active(intercepting);
assert.equal(fight?.mission.kind, 'rider-fight');
assert.equal(fight.state.route.starts.length, 2);
assert.ok(Math.hypot(fight.state.route.starts[0].x - P('escort-front').x, fight.state.route.starts[0].z - P('escort-front').z) < 1);
const fought = (outcome, extra = {}) => frame(intercepting, crossing, {...dusk, ...extra,
  jobEvents: outcome ? [{type: 'riderFight', id: fight.id, outcome}] : []});
const turned = fought('won');
assert.equal(record(turned.open).beat, 'answer');
assert.ok(has(turned.open, 'wagon-stopped'));
assert.ok(turned.events.some(row => row.cue === 'open.wagon.turned'));
const wrecked = frame(fought(null, {combatWrecking: true}).open, crossing, dusk);
assert.equal(record(wrecked.open).end, 'left');
assert.ok(has(wrecked.open, 'tenth-left') && !has(wrecked.open, 'wagon-stopped'));
assert.ok(said(wrecked).includes('Rell: ' + story.beats.missed.lines[0].words));
// The wagon stands on its road with its escorts, and only while they are out.
const look = createAshWagonLook();
look.update(intercepting, crossing);
assert.ok(look.parts.wagon.visible && Math.hypot(look.parts.wagon.position.x - P('wagon').x, look.parts.wagon.position.z - P('wagon').z) < 1);
look.update(turned.open, crossing);
assert.equal(look.parts.wagon.visible, false);

// 6. The win says what comes next. Back at the camp at dusk, Rell says the Ash Men come once it is dark, and a talk
// offers to wait with her; choosing it waits for dark, and the use key alone does not (ASH-WAGON-FIXES). After dark
// Rell sees the lamps coming back. Going home doubles the tenth and is remembered; standing starts the fight on foot at
// the head of the ruts.
const answered = turned.open;
assert.ok(said(turned).some(text => text.endsWith(story.beats.intercept.mission.outcomes.won.lines[0].words)),
  'the player says where to go after the win');
const waitId = id + '/answer/wait', waitLine = story.beats.answer.lines.find(row => row.moment === 'wait');
const byRell = {x: rell.x + 3.5, z: rell.z}, pastRell = {x: rell.x + 5, z: rell.z};
const waitTalkOf = result => result.requests.find(row => row.type === 'talk' && row.id === waitId);
const arrived = frame(clocked(answered.world, DUSK_START + 10), byRell, onFoot);
assert.deepEqual(waitTalkOf(arrived)?.scene.lines.map(row => row.words), [waitLine.words], 'Rell says why nothing happens yet');
assert.deepEqual(waitTalkOf(arrived).scene.choices.map(row => [row.id, row.words]),
  [[waitId + '/yes', "I'll wait here with you until dark."]]);
assert.equal(waitTalkOf(frame(arrived.open, byRell, onFoot)), undefined, 'offered once on arriving');
assert.ok(waitTalkOf(frame(arrived.open, byRell, {...onFoot, interact: true})), 'and again on the use key');
assert.equal(waitTalkOf(frame(clocked(answered.world, DUSK_START + 10), pastRell, onFoot)), undefined, 'not from 5 m');
assert.equal(waitTalkOf(frame(clocked(answered.world, DUSK_START + 10), byRell)), undefined, 'not from the car');
const away4 = frame(arrived.open, pastRell, onFoot).open;
assert.ok(waitTalkOf(frame(away4, byRell, onFoot)), 'offered again on coming back');
assert.ok(waitedTo(answered.world, byRell, DUSK_START + 10, onFoot) < DARK_START, 'the use key alone does not wait');
const waited = frame(arrived.open, byRell, {...onFoot, jobEvents: [{type: 'talkChoice', id: waitId + '/yes'}]}).open;
assert.ok(waited.daySeconds >= DARK_START, 'choosing to wait waits for dark');
const answerTalk = frame(answered, byRell, {...onFoot, ...dark});
assert.ok(inTalk(answerTalk).some(text => text.startsWith("Rell: Clinker's wagon went home empty")));
assert.ok(!inTalk(answerTalk).some(text => text.endsWith(waitLine.words)), 'the wait is not asked again after dark');
assert.deepEqual(offer(answerTalk), ['stand', 'go-home']);
const home = frame(talk(answerTalk.open, 'answer', 'go-home', rell, {...onFoot, ...dark}), rell, {...onFoot, ...dark});
assert.equal(record(home.open).end, 'doubled');
assert.ok(has(home.open, 'went-home-first') && has(home.open, 'double-tenth'));
assert.equal(home.open.world.ledger.words.walkers, 'Wary');
assert.equal(home.open.world.ledger.feud, 'Raiding');
const standFrame = frame(talk(answerTalk.open, 'answer', 'stand', rell, {...onFoot, ...dark}), rell, {...onFoot, ...dark});
const standing = standFrame.open;
assert.equal(active(standing)?.mission.kind, 'defend');
assert.equal(active(standing).state.route.entries.length, 3);
// OPEN-T-ROAD-SECOND-DRIVE: the three Ash Men come one at a time, and Rell says where each one is coming from. The man
// on the road sets out four seconds in, the man in the dark on one side at twelve and the man on the other side at
// twenty. A man still waiting stands at his entry and is given no order to walk.
const rellSays = moment => 'Rell: ' + story.beats.defend.mission.lines.find(row => row.moment === moment).words;
assert.ok(said(standFrame).includes(rellSays('begin')), 'Rell says how they will come as the stand begins');
assert.equal(standFrame.requests.find(row => row.type === 'say' && row.text === rellSays('begin'))?.urgent, true,
  "Rell's warning goes ahead of the talk's last lines on screen");
const defence = active(standing), homes = defence.state.homes, roadMan = defence.id + '/1';
const facingRoad = Math.atan2(homes[roadMan].x - ruts.x, homes[roadMan].z - ruts.z);
const atEntries = Object.entries(homes).map(([actorId, at]) => ({id: actorId, position: at}));
const wave = (open, fighter, seconds = 24) => {
  const setOut = {}, warnings = [];
  for (let second = 1; second <= seconds && active(open)?.id === defence.id; second++) {
    const result = frame(open, fighter.position, {...onFoot, ...dark, actors: atEntries, fighter: {health: 100, ...fighter}}, 1);
    for (const row of result.requests.filter(row => row.type === 'moveBrandAsh')) setOut[row.id] ??= second;
    assert.ok(result.requests.every(row => row.type !== 'say' || row.urgent === true), 'each warning goes first');
    warnings.push(...said(result));
    open = result.open;
  }
  return {setOut, warnings};
};
const waveAtRuts = wave(standing, {position: ruts, yaw: facingRoad});
assert.deepEqual(waveAtRuts.setOut, {[roadMan]: 4, [defence.id + '/0']: 12, [defence.id + '/2']: 20});
assert.deepEqual(waveAtRuts.warnings, [rellSays('coming-ahead'), rellSays('coming-right'), rellSays('coming-left')],
  'facing down the road, the first man is ahead and the other two come from each side');
const byRellFacingRoad = Math.atan2(homes[roadMan].x - rell.x, homes[roadMan].z - rell.z);
assert.deepEqual(wave(standing, {position: rell, yaw: byRellFacingRoad}).warnings,
  [rellSays('coming-ahead'), rellSays('coming-right'), rellSays('coming-left')],
  'from beside Rell, the two out in the dark are off to each side of the screen, not straight ahead');
const backToRoad = wave(standing, {position: ruts, yaw: facingRoad + Math.PI}, 5);
assert.deepEqual(backToRoad.warnings, [rellSays('coming-behind')], 'with the road behind the player, Rell says so');
const sideMan = homes[defence.id + '/2'];
const walkedUp = wave(standing, {position: {x: sideMan.x + 6, z: sideMan.z}, yaw: 0}, 2);
assert.equal(walkedUp.setOut[defence.id + '/2'], 1, 'a waiting man sets out at once when the player walks up to him');
// OPEN-T-ROAD-SECOND-DRIVE: near the camp, from the answer to the end of the stand, another storyline's radio call
// waits, so its words do not run over the stand's opening. It is heard once the player has driven off.
const withMail = beat => apply(from(beat), [{type: 'thread', id: 'night-mail', to: 'call'}], 'mail');
const mailHeard = (world, at) => {
  const view = {checkpointsEnabled: true, partOfDay: 'dark', player: {position: at}, carPosition: at, onFoot: false};
  const entry = openThreadSigns({world, view}).find(row => row.id === 'night-mail');
  assert.ok(entry, 'the night mail is calling');
  return witnessSign(entry, view, 0, .1).witnessed;
};
const fromRell = metres => ({x: rell.x + (away(1).x - ruts.x) * metres, z: rell.z + (away(1).z - ruts.z) * metres});
const farFromCamp = fromRell(QUIET_METRES + 50);
assert.equal(mailHeard(withMail('answer'), fromRell(QUIET_METRES - 20)), false, 'the call waits as the player drives up to Rell');
assert.equal(mailHeard(withMail('answer'), farFromCamp), true, 'the call is heard on the way, before the camp');
assert.equal(mailHeard(withMail('defend'), ruts), false, 'the call waits through the stand');
assert.equal(mailHeard(withMail('defend'), farFromCamp), true, 'the call is heard once the player has gone');
assert.equal(mailHeard(withMail('count'), rell), true, 'the count is no fight, so the call is heard there');
assert.equal(mailHeard(apply(withMail('defend'), [{type: 'thread', id, end: 'stood'}], 'stood'), ruts), true,
  'after the stand the call is heard at the camp');
const stand = (open, won) => {
  if (!won) return step(open, ruts, {...onFoot, ...dark, fighter: {position: ruts, knockedDown: true}});
  const mission = active(open);
  const actors = Object.keys(mission.state.homes).map((actorId, i) => ({id: actorId, position: {...ruts, z: ruts.z + .95 + .2 * i}}));
  let state = open;
  for (let swings = 0; swings < 10 && active(state)?.id === mission.id; swings++)
    state = step(state, ruts, {...onFoot, ...dark, actors, brandSwing: true, fighter: {position: ruts, yaw: 0, health: 100}}, .6);
  return state;
};
const stood = stand(standing, true);
assert.equal(record(stood).end, 'stood');
assert.ok(has(stood, 'stood-with-them'));
assert.equal(stood.world.ledger.words.walkers, 'Friendly');
assert.equal(stood.world.ledger.feud, 'Raiding');
const overrun = frame(stand(standing, false), ruts, {...onFoot, ...dark});
assert.equal(record(overrun.open).end, 'doubled');
assert.ok(has(overrun.open, 'double-tenth') && !has(overrun.open, 'went-home-first'));
assert.ok(said(overrun).includes('Wim: ' + story.beats['answer-lost'].lines[0].words));

// 7. The wait `{nights: 1, since: 'answer'}` is never met while the answer has not been entered, however many nights
// pass, so the answer is never thought missed. Once the answer has come and a night is banked without a choice, the
// Walkers pay double.
const missed = story.ignored[0].when, since = {nights: 1, since: 'answer'};
const ask = (world, when) => threadRule(story, {world, placeAt: () => null}, world.open.threads[id]).ask(when);
const waiting = later(stopping.world, 30);
assert.equal(ask(waiting, since), false, 'the answer was never entered');
assert.equal(ask(waiting, missed), false);
assert.equal(ask(waiting, story.beats.answer.when.all[2]), true, 'the answer can still come');
assert.equal(record(step(begin(waiting), {x: 0, z: 0})).beat, 'intercept', 'nothing expires while the wagon is still due');
assert.equal(ask(answered.world, since), false, 'the same night');
assert.equal(ask(later(answered.world), since), true);
assert.equal(record(step(answered, {x: 0, z: 0})).beat, 'answer');
const unanswered = step(nextNight(answered), {x: 0, z: 0});
assert.equal(record(unanswered).end, 'doubled');
assert.ok(has(unanswered, 'double-tenth') && !has(unanswered, 'went-home-first'));
assert.equal(unanswered.world.ledger.words.walkers, 'Wary');

// 8. The tail: from the crossing at dusk the next night, to the shade outside the Grey Camp's yard, out of the gate
// lamp for eight seconds at a time. Lingering in its sweep gets the car seen.
const following = step(nextNight(chosen('follow')), crossing, dusk);
const tail = active(following);
assert.equal(tail?.mission.kind, 'lookout');
assert.equal(tail.mission.rule.turnsIn, 90);
assert.ok(Math.hypot(tail.state.route.destination.x - shade.x, tail.state.route.destination.z - shade.z) < 1);
assert.ok(ashWagonPose(following), 'the wagon drives ahead of the tail');
const wagonLater = ashWagonPose(step(following, crossing, dusk, 10));
assert.ok(Math.hypot(wagonLater.x - crossing.x, wagonLater.z - crossing.z) > Math.hypot(ashWagonPose(following).x - crossing.x,
  ashWagonPose(following).z - crossing.z) + 40, 'and pulls away up its road');
const unseen = frame(step(following, crossing, dusk), shade, dusk);
assert.equal(record(unseen.open).beat, 'back-road');
assert.ok(has(unseen.open, 'knows-the-yard'));
const lamp = P('lookout'), inTheSweep = {x: lamp.x + (crossing.x - lamp.x) * .08, z: lamp.z + (crossing.z - lamp.z) * .08};
let lingering = following;
for (let i = 0; i < 100 && active(lingering); i++) lingering = step(lingering, inTheSweep, dusk, 1);
assert.equal(record(lingering).beat, 'spotted');
const spotted = frame(lingering, inTheSweep, dusk);
assert.equal(record(spotted.open).end, 'left');
assert.ok(has(spotted.open, 'tenth-left'));
assert.equal(spotted.open.world.ledger.feud, 'Raiding');

// 9. The back road: from behind the yard, past the bend, out on the Tin Town road. The exit alone does not teach it.
const backRoad = open => step(open, yardBack);
const learning = backRoad(unseen.open);
assert.equal(active(learning)?.mission.kind, 'reach');
assert.equal(active(step(learning, P('back-road-exit'))) !== undefined, true, 'the exit before the bend is not the road');
const learned = frame(step(learning, P('back-road-bend')), P('back-road-exit'));
assert.equal(record(learned.open).end, 'learned');
assert.ok(has(learned.open, 'knows-the-back-road') && has(learned.open, 'followed-the-tenth'));
assert.ok(!has(learned.open, 'tenth-left'));
assert.ok(learned.events.some(row => row.cue === 'open.wagon.back-road'));
const lostRoad = frame(step(learning, P('back-road-bend'), {combatWrecking: true}), P('back-road-bend'));
assert.equal(record(lostRoad.open).end, 'left');
assert.ok(has(lostRoad.open, 'tenth-left'));
// The boy's drawing of the Grey Camp skips the tail: the yard the next night, then the back road.
const shown = talk(drawn.open, 'count', 'take-back-way', rell, onFoot);
assert.equal(record(shown).beat, 'back-road');
assert.equal(active(backRoad(shown)), undefined, 'the yard the next night');
assert.equal(active(backRoad(nextNight(shown)))?.mission.kind, 'reach');

// 10. Tin Town pays: two bundles and a jar from the store, said at the store, and the Walkers owe Tin Town.
const paying = chosen('pay');
assert.equal(record(paying).beat, 'store');
const paid = frame(paying, store, onFoot);
assert.equal(record(paid.open).end, 'paid');
assert.ok(has(paid.open, 'paid-their-tenth'));
assert.ok(paid.open.world.ledger.obligations.some(row => row.type === 'debt' && row.id === id + '/walkers-owe-tin-town'));
assert.equal(paid.open.world.ledger.words.walkers, 'Friendly');
assert.deepEqual(said(paid), story.beats.store.lines.map(row => (row.speaker === 'rell' ? 'Rell' : 'Auntie Solder') + ': ' + row.words));
assert.ok(paid.events.some(row => row.cue === 'open.wagon.tenth'));

// 11. Left alone for three banked nights, the ruts fade and the tenth goes on.
const ignored = step(begin(later(from('sign'), 3)), {x: 0, z: 0});
assert.equal(record(ignored).end, 'ignored');
assert.ok(has(ignored, 'tenth-left'));
assert.equal(record(step(begin(later(from('sign'), 2)), {x: 0, z: 0})).beat, 'sign');

// 12. What Rell says later, at the carts, and that she stands there while one of her lines is owed.
// Rell gives one later line each time she is spoken to; a player owed two hears them one after the other.
const heard = (effects, end = 'left') => {
  let open = step(begin(base([{type: 'thread', id, to: 'count'}, {type: 'thread', id, end}, ...effects])), rell, onFoot);
  const lines = [];
  for (let visit = 0; visit < 3; visit++) {
    const result = frame(open, rell, {onFoot: true, interact: true});
    lines.push(...result.requests.filter(row => row.lineId?.includes('/later/')).map(row => row.text));
    open = step(result.open, rell, onFoot);
  }
  return lines;
};
assert.ok(heard(marks('tenth-left')).some(text => text.startsWith('Rell: I used to count the days till we could rest')));
assert.ok(heard(marks('double-tenth'), 'doubled').some(text => text.startsWith('Rell: We borrowed wood for supper')));
const leftHer = heard(marks('went-home-first', 'double-tenth'), 'doubled');
assert.equal(leftHer.length, 2);
assert.ok(leftHer[1].startsWith('Rell: You stopped the wagon and then went home'), 'going home first has its own line');
assert.ok(heard(marks('followed-the-tenth'), 'learned').some(text => text.startsWith("Rell: You know the wagon's back road now")));
const ended = (effects, end) => base([{type: 'thread', id, to: 'count'}, {type: 'thread', id, end}, ...effects]);
assert.ok(near(ended(marks('tenth-left'), 'left'), 'rell', rell), 'Rell waits at the carts to say her piece');
assert.ok(!near(ended(marks('stood-with-them'), 'stood'), 'rell', rell), 'after the stand the Walkers move off by the ford');

// 13. A stand interrupted by closing the land starts again on reload, and the save keeps the record.
const pending = abandonOpenMission(intercepting);
const memory = settleOpenWorld({}, pending.world);
assert.ok(memory.ok, memory.reason);
const reopened = savedOpenRecord(JSON.parse(JSON.stringify(memory.profile)));
assert.equal(active(step(begin({...pending.world, open: reopened}), crossing, dusk)).mission.id, id + '/stop');

// 14. The browser scenario's page calls parse, and its placements play through the production game headless.
for (const name of Object.keys(pageFunctions)) new Function('return ' + pageSource(name, 'sample'));
const played = await playFriendsHeadless(scenario);
assert.equal(played.open.threads[id].end, 'learned');
assert.ok(['knows-the-yard', 'knows-the-back-road', 'followed-the-tenth'].every(name => played.ledger.marks.includes(id + '/' + name)));
assert.ok(ashWagonPlace('ash-wagon-crossing', base()));
console.log('The ash wagon: the ruts, the count, the wagon stopped, the stand, the tail, the back road, the tenth paid and later lines passed.');
