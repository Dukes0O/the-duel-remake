import assert from 'node:assert/strict';
import * as THREE from 'three';
import {followGround} from '../src/vehicle-grounding.js';
import {applyChoice, bankHearth, createLedger} from '../src/story/ledger.js';
import {replayTelling} from '../src/story/ledger-replay.js';
import {brazierSpotsFor} from '../src/world/ember-pot.js';
import {newWorld} from '../src/world/open/open-record.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {night5Job} from '../src/world/jobs/night-5.js';
import {potLight} from '../src/world/jobs/night-5-last.js';
import {chooseNight5, createNight5, night5Midnight, seeNight5Lights} from '../src/world/jobs/night-5-rule.js';
import {stepTownRaid} from '../src/world/jobs/town-raid-rule.js';
import {chooseLastNightEnding, decideLastNight, finishLastNight, startLastNight} from '../src/world/jobs/night-5-last-rule.js';
import {enterLastNight, hearthColdNow, night5RoadBattle, night5TownBattle, potGlow} from '../src/world/jobs/night-5-last.js';

const mark = id => ({type: 'mark', id});
const word = (person, set) => ({type: 'word', person, set});
const allies = [word('walkers', 'Friendly'), word('deck-folk', 'Sworn'), mark('ships-watch'), mark('dot-pies')];

function drive({effects = [], embers = 2, standing = 'stand-on-road', bill = 'refuse-last-toll', shared = false,
    fire = 'leave-his-fire', surround = false, lostHearth = false, driveOn = false} = {}) {
  const start = newWorld({night: 5, seed: 45, embers});
  const {ledger} = applyChoice(start.ledger, {id: 'last-night-test', effects});
  const world = {...start, ledger};
  const definition = night5Job(45, {world});
  const live = {definition, job: createJob(definition), actors: []};
  let chapter = createNight5(world);
  if (shared) {
    chapter = chooseNight5(chapter, 'give-boy-ember');
    chapter = chooseNight5(chapter, 'borrow-dot');
    chapter = seeNight5Lights(chooseNight5(chapter, 'accept-parley'));
    chapter = chooseNight5(chapter, 'invite-smoke');
  }
  live.chapter = enterLastNight(night5Midnight(chapter), live.job);
  const steps = [], events = [], cues = [], rows = {};
  let budget = 900;
  while (!live.job.done && budget-- > 0) {
    const previous = live.job.stepIndex;
    const row = live.job.steps[previous], progress = live.job.stepState, view = {};
    if (!steps.includes(row.id)) steps.push(row.id);
    rows[row.id] = row;
    if (row.ember) assert.deepEqual(brazierSpotsFor(row), [], 'the pot on the cold road brings no braziers with it');
    if (row.kind === 'talk' && progress.screen) {
      if (progress.screen.phase === 'options') {
        const answer = {'last-stand': standing, 'last-bill': bill, 'his-fire': fire,
          'cold-surround': driveOn ? 'drive-last-lump' : 'hand-down-last-lump'}[row.id];
        assert.ok(answer, 'fixture choice for ' + row.id);
        view.talkAction = {type: 'select', index: row.scene.choices.findIndex(choice => choice.id === answer)};
      } else view.talkAction = {type: 'advance'};
    }
    if (row.kind === 'escort') {
      const end = row.path.at(-1).position;
      live.actors = [{id: 'big-bess', position: end, pathIndex: row.path.length - 1, atDestination: true, health: row.actor.health},
        {id: 'old-smoke-furnace', health: 0, position: row.path.at(-2).position, heading: 1.5}];
      view.actors = live.actors;
    }
    if (row.kind === 'night-5-escape') {
      view.carPosition = row.path[progress.reached ?? 0].position;
      view.speedKmh = 20;
      view.combatWrecking = surround;
    }
    const job = stepJob(live.job, view, 1);
    // A raid the town lost: the hearth is put out (the chapter reads a raid with no result as smothered).
    if (lostHearth && row.id === 'last-town' && job.stepIndex !== previous)
      job.events = job.events.filter(event => event.type !== 'townRaidResult');
    events.push(...job.events);
    definition.chapterLifecycle.advance(live, previous, job);
    cues.push(...job.requests.filter(row => row.type === 'chapterCue').map(row => row.cue));
    live.job = job;
  }
  assert.ok(live.job.done, 'finished from ' + live.job.steps[live.job.stepIndex]?.id);
  assert.ok(live.chapter.completed);
  return {steps, cues, events, rows, state: live.chapter};
}

{
  const rich = drive({effects: allies});
  const plain = drive({standing: 'stand-in-town'});
  const short = drive({embers: 1, surround: true});
  assert.equal(rich.state.lastNight.coldAtMidnight, false);
  assert.equal(rich.state.midnight.hearth.burned, 2);
  assert.equal(rich.state.lastNight.ending, 'friends', 'a full hearth holds with an empty store');
  assert.equal(plain.state.midnight.hearth.burned, 2);
  assert.equal(plain.state.lastNight.ending, 'alone', 'two embers keep a lone hearth lit even with an empty store');
  assert.equal(short.state.midnight.hearth.burned, 1);
  assert.equal(short.state.lastNight.ending, 'cold-town', 'a one-short hearth is cold by dawn');
  assert.equal(short.state.lastNight.potHandedDown, true);
  assert.ok(short.steps.includes('cold-breakout'), 'there is still a road to drive after the surround');
  assert.ok(short.state.ledger.marks.includes('cinder-last-reserve'));
  // NIGHT-5-FURNACE-WORDS: the second front begins with Moss's line over a cut to the place (last-gate, last-to-road).
  assert.deepEqual(rich.steps.slice(0, 5), ['last-stand', 'last-road', 'last-gate', 'last-town', 'his-fire']);
  assert.deepEqual(plain.steps.slice(0, 5), ['last-stand', 'last-town', 'last-to-road', 'last-road', 'his-fire']);
  // The move to the hearth puts the player there while Moss says why; the move back to the car puts the car on the East Road's start, in view of Bess.
  const gate = rich.rows['last-gate'], toRoad = plain.rows['last-to-road'], plainRoad = plain.rows['last-road'];
  assert.equal(gate.then, 'last-town');
  assert.ok(gate.scene.lines[0].radio && gate.chapterStage.footStart, 'the road ends, and the player is put on foot at the hearth, with the radio saying so');
  assert.equal(toRoad.then, 'last-road');
  assert.deepEqual({x: toRoad.chapterStage.carStart.x, z: toRoad.chapterStage.carStart.z}, {x: plainRoad.carStart.x, z: plainRoad.carStart.z}, 'the car is put where the road starts');
  assert.ok(toRoad.camera && toRoad.scene.lines[0].radio);
  assert.ok(rich.cues.includes('story.furnace.doors'));
  const news = rich.state.ledger.history.filter(row => row.type === 'read' && row.choiceId === 'night-5/who-stood-with-us');
  assert.ok(news.some(row => row.fact === 'mark' && row.key === 'ships-watch'));
  assert.ok(news.some(row => row.fact === 'word' && row.key === 'walkers'));
  assert.equal(short.cues.filter(cue => cue === 'story.hearth.out').length, 1);
  assert.deepEqual(rich, drive({effects: allies}), 'both fights and dawn replay from the same seed');
  assert.equal(drive({effects: [...allies, mark('school-fire-long-cold')], shared: true}).state.lastNight.ending, 'shared-fire');
  const passage = drive({effects: [mark('tunnel-open')]});
  assert.ok(passage.steps.includes('last-tunnel') && passage.cues.includes('night.whistle'));
  const blocked = drive({effects: [mark('tunnel-open'), mark('ash-men-know-tunnel')]});
  assert.ok(blocked.steps.includes('last-tunnel') && blocked.cues.includes('world.ashmen.horn'));
  const paid = drive({effects: [mark('paid-ash-toll'), mark('paid-over-wall')], bill: 'pay-for-peace'});
  assert.equal(paid.state.lastNight.ending, 'cold-town');
  assert.deepEqual(paid.steps.slice(0, 2), ['last-bill-walk', 'last-bill']);
  assert.ok(!paid.steps.includes('last-road') && !paid.steps.includes('last-town'));
  assert.equal(paid.state.ledger.night, 6);
  for (const [effects, haven] of [[[word('walkers', 'Friendly')], 'walkers'], [[mark('dot-pies')], 'dot'],
      [[word('deck-folk', 'Friendly')], 'ships'], [[], 'yard']]) {
    const delivery = drive({effects, embers: 1});
    assert.equal(delivery.state.lastNight.coldRoad, haven);
    assert.deepEqual(delivery.steps.slice(-3), ['cold-road', 'cold-arrive', 'cold-card'], 'the last lump can be driven to ' + haven);
    assert.equal(delivery.rows['cold-arrive'].showYard, haven === 'yard' ? true : undefined,
      'only the road that ends at the Scrapdome yard has the yard drawn');
  }
}

// NIGHT-5-COLD-ENDING: each ending's title, count and picture agree.
{
  const lines = row => row.scene.lines.map(line => line.words).join(' ');
  // The furnace's fire banked into the kiln and the hearth lost: one cold night, and the kiln holds thirty.
  for (const [banked, how] of [[drive({embers: 1, fire: 'bank-his-fire'}), 'cold at midnight'],
      [drive({embers: 5, fire: 'bank-his-fire', lostHearth: true}), 'smothered in the raid']]) {
    const {state, steps, rows} = banked;
    assert.equal(state.lastNight.ending, 'cold-night', 'a banked kiln under a ' + how + ' hearth is a cold night');
    assert.equal(state.remembered, 'A cold night');
    assert.equal(state.ledger.stocks.embers, 30);
    assert.deepEqual([state.page.embers, state.page.nights], [30, 30], 'the card counts the kiln');
    assert.ok(state.ledger.marks.includes('long-cold-ending/cold-night'));
    assert.ok(!state.ledger.marks.some(id => id.startsWith('cold-road/')), 'a cold night has no cold road');
    assert.deepEqual(steps.slice(-2), ['last-dawn', 'last-picture']);
    const picture = rows['last-picture'];
    assert.equal(rows['last-dawn'].hearthEmbers, 2, 'the dawn shows a fire caught in the hearth, enough for the forge to light its named flames');
    assert.equal(picture.hearthEmbers, 2);
    assert.equal(picture.deadHearth, undefined, 'the relit hearth is not drawn as ash');
    // NIGHT-5-LAST-NIGHT-MENDS item 5: Auntie Solder says the hearth is out (line 1) and Cinder says the fire was carried over from the kiln
    // (line 2), so the hearth is cold ash for her line and the dawn still before it, and lit from Cinder's.
    assert.deepEqual(picture.scene.lines.map(line => line.speaker), ['auntie-solder', 'cinder']);
    assert.match(picture.scene.lines[0].words, /hearth out/);
    assert.match(picture.scene.lines[1].words, /carried fire over from the kiln/);
    assert.equal(picture.hearthLitFromLine, 2, 'the hearth is lit from the second line');
    const live = (row, history) => ({done: false, stepState: history === null ? {} : {screen: {history: Array.from({length: history})}}});
    assert.equal(hearthColdNow(rows['last-dawn'], live(rows['last-dawn'], null)), true, 'the dawn still before the words shows the cold hearth');
    assert.equal(hearthColdNow(picture, live(picture, 1)), true, 'the hearth is cold for Auntie Solder\'s line');
    assert.equal(hearthColdNow(picture, live(picture, 2)), false, 'and lit from Cinder\'s');
    assert.equal(hearthColdNow(picture, {...live(picture, 2), done: true}), false, 'it stays lit behind the card');
    assert.equal(hearthColdNow({hearthEmbers: 4}, live({}, 1)), false, 'a picture that names no line keeps its fire the whole time');
    assert.equal(picture.greyDawn, true, 'a cold night is lit as a grey dawn, not midday');
    assert.equal(rows['last-dawn'].greyDawn, true, 'so is its dawn still');
    // Tin Town's forge (its flames, its glow) is drawn and run only while the car is near the town. After the road fight the car is
    // out on the East Road, so the lit hearth showed a pot and a glow but never a flame: the picture brings the car back, behind the camera.
    for (const row of [rows['last-dawn'], picture]) {
      const car = row.chapterStage.carStart, pot = row.pot, apart = Math.hypot(car.x - pot.x, car.z - pot.z);
      assert.ok(apart > 8 && apart < 45, 'the car is back in Tin Town, clear of the pot (' + apart.toFixed(1) + ' m) so the hearth fire is drawn');
    }
    assert.equal(picture.potHeat, .92, 'the kiln pot beside the hearth is bright');
    assert.deepEqual(picture.dawnLamps, [], 'the raid took the lamps');
    assert.match(lines(picture), /one cold night/);
    assert.match(lines(picture), /enough banked in there for thirty nights\./);
    const wrapped = picture.chapterStage.positions.filter(row => row.wrap);
    assert.equal(wrapped.length, 3, "three of the town's people wrapped in blankets");
    assert.ok(wrapped.every(row => !['auntie-solder', 'cinder'].includes(row.id)), 'the speakers wear no blanket');
  }
  // A lost hearth with nothing banked: the cold town, a dead hearth and the true count all the way to the haven.
  const one = drive({embers: 1, surround: true});
  assert.equal(one.state.lastNight.ending, 'cold-town');
  assert.equal(one.state.remembered, 'The cold town');
  assert.equal(one.rows['last-picture'].hearthEmbers, undefined, 'the hearth in the cold town has no fire');
  assert.equal(one.rows['last-picture'].potHeat, .2, 'one lump glows dull red');
  assert.equal(one.rows['last-picture'].potEmbers, 1, 'the pot is told it holds one ember, so it shows one lump and a low flame');
  assert.equal(one.rows['cold-arrive'].potEmbers, 1);
  assert.match(lines(one.rows['last-picture']), /^Take the last ember and go/);
  assert.equal(one.rows['cold-road'].what, 'Take the last ember to the Scrapdome yard.');
  assert.equal(one.rows['cold-arrive'].what, 'The last ember reached the Scrapdome yard.');
  const arrive = one.rows['cold-arrive'], car = arrive.chapterStage.carStart;
  assert.ok(Math.hypot(car.x - arrive.pot.x, car.z - arrive.pot.z) > 8,
    'the car is parked clear of the pot: its damage fire on the pot\'s own spot read as a bonfire over one ember');
  assert.equal(arrive.showYard, true, 'the road that ends at the Scrapdome yard has the yard drawn (it was open ground under the night sky)');
  assert.equal(one.rows['cold-road'].showYard, true);
  const card = one.rows['cold-card'];
  assert.ok(card, 'the cold town ends on its own picture');
  assert.deepEqual(card.chapterStage.positions.map(row => row.id), ['auntie-solder'], 'Auntie Solder at the dead hearth');
  assert.equal(card.hearthEmbers, undefined, 'the hearth on the card is dead');
  assert.equal(card.potEmbers, 1, 'the pot on the card holds what the count left');
  assert.equal(card.showYard, undefined, 'the card is Tin Town, not the yard');
  assert.equal(card.deadHearth, true, 'the card draws the dead hearth as a grate of ash');
  assert.equal(card.greyDawn, undefined, 'the cold town keeps its night');
  assert.equal(one.rows['last-picture'].deadHearth, true, 'so does the cold town\'s ending picture');
  // The pot's light follows its count: one ember a small dim red glow, two a little wider and warmer, never the old wide pool.
  {
    const light = [arrive.sceneLight, card.sceneLight, one.rows['last-picture'].sceneLight];
    assert.ok(light.every(row => row.intensity < 5 && row.distance < 5 && row.color === 0xff3a14), 'one ember: small, dim, red');
    const two = potLight({x: 0, y: 0, z: 0}, 2), more = potLight({x: 0, y: 0, z: 0}, 4);
    assert.ok(two.intensity > light[0].intensity && two.distance > light[0].distance, 'two embers: wider and brighter');
    assert.ok((two.color >> 8 & 255) > (light[0].color >> 8 & 255), 'two embers: warmer (more green in the red)');
    assert.ok(more.intensity > two.intensity && more.distance > two.distance && more.intensity < 25, 'more embers go on growing, below the old lamp');
  }
  assert.ok(Math.hypot(card.chapterStage.carStart.x - card.pot.x, card.chapterStage.carStart.z - card.pot.z) > 8 &&
    Math.hypot(card.chapterStage.carStart.x - card.pot.x, card.chapterStage.carStart.z - card.pot.z) < 40,
    'the car is back in Tin Town (the hearth is drawn only while it is near), behind the camera and clear of the pot');
  assert.ok(Math.hypot(card.pot.x - arrive.pot.x, card.pot.z - arrive.pot.z) > 1000, 'the card is at the hearth, a long way from the yard');
  assert.deepEqual([one.state.page.embers, one.state.page.nights], [1, 1]);
  const three = drive({embers: 5, lostHearth: true});
  assert.equal(three.state.lastNight.ending, 'cold-town', 'a smothered hearth with nothing banked is the cold town');
  assert.equal(three.state.remembered, 'The cold town');
  assert.match(lines(three.rows['last-picture']), /^Take the town's three embers and go/);
  assert.ok(three.rows['last-picture'].potHeat > one.rows['last-picture'].potHeat, 'three embers glow brighter than one');
  assert.equal(three.rows['last-picture'].potEmbers, 3);
  assert.equal(three.rows['cold-arrive'].potEmbers, 3);
  assert.ok(potGlow(2) - potGlow(1) >= .25, 'the step from one ember to two is easy to see');
  assert.equal(three.rows['cold-road'].what, "Take the town's three embers to the Scrapdome yard.");
  assert.equal(three.rows['cold-arrive'].what, "The town's three embers reached the Scrapdome yard.");
  assert.deepEqual([three.state.page.embers, three.state.page.nights], [3, 3], 'the card counts the three the pot carried');
  const handed = drive({embers: 5, lostHearth: true, surround: true});
  assert.match(handed.rows['cold-surround'].scene.lines[0].words, /Put the pot down/);
  assert.equal(handed.state.lastNight.potHandedDown, true);
  assert.equal(handed.rows['cold-breakout'].what, 'Take the last ember to the Scrapdome yard.',
    'after the pot is handed down only Cinder\'s kept-back ember goes on');
  assert.equal(handed.rows['cold-arrive'].what, 'The last ember reached the Scrapdome yard.');
  assert.deepEqual([handed.state.page.embers, handed.state.page.nights], [1, 1]);
  assert.match(one.rows['cold-surround'].scene.lines[0].words, /Put the lump down/);
  const droveOn = drive({embers: 5, lostHearth: true, surround: true, driveOn: true});
  assert.ok(!droveOn.state.lastNight.potHandedDown, 'driving on keeps the whole pot');
  assert.equal(droveOn.rows['cold-arrive'].what, "The town's three embers reached the Scrapdome yard.");
  assert.deepEqual([droveOn.state.page.embers, droveOn.state.page.nights], [3, 3], 'the pot driven on arrives whole');
  // The other endings keep the hearth lit behind their people, and their cards count the store left after the dawn bank.
  for (const [run, ending, name] of [[drive({effects: allies}), 'friends', 'The hearth holds, with friends on the fence'],
      [drive({standing: 'stand-in-town'}), 'alone', 'The hearth holds, alone'],
      [drive({effects: [...allies, mark('school-fire-long-cold')], shared: true}), 'shared-fire', 'Shared fire']]) {
    assert.equal(run.state.lastNight.ending, ending);
    assert.equal(run.state.remembered, name);
    assert.ok(run.rows['last-picture'].hearthEmbers >= 2, ending + ' has the hearth burning behind its people');
    assert.ok(run.rows['last-picture'].dawnLamps.length > 0, ending + ' is lit at dawn');
    assert.equal(run.state.page.embers, run.state.ledger.stocks.embers);
  }
  // PEOPLE-REBUILD-LATER-NIGHTS: when the line of families stood the fence, the line stands behind the others at the
  // hearth with its pole and pans lowered; when it did not, Tin Town's cook and porter and two Walkers stand there.
  const behind = run => run.rows['last-picture'].chapterStage.positions.slice(-4).map(row => row.id + (row.watch ? ' ' + row.watch : ''));
  const withLine = drive({effects: [...allies, mark('rule-fire-for-anyone')]});
  assert.equal(withLine.state.lastNight.ending, 'friends');
  assert.equal(withLine.state.lastNight.aid.families, true);
  assert.deepEqual(behind(withLine), ['day-4-family-1 ease', 'day-4-family-4 ease', 'day-4-family-3 ease', 'day-4-family-2 ease']);
  assert.deepEqual(behind(drive({effects: allies})), ['tin-cook', 'tin-porter', 'walker-1', 'walker-2']);
}

{
  const start = newWorld({seed: 51, night: 5, embers: 2});
  const {ledger} = applyChoice(start.ledger, {id: 'last-night-tower-test', effects: [
    {type: 'made', id: 'tower-wash'}, mark('tower-wash/keeper/rell'), mark('ash-raid-lamp/4/pump'),
  ]});
  const player = {onFoot: true, fighter: {position: {x: 6100, y: 0, z: 0}, health: 100}};
  const battle = (world, asked) => night5TownBattle(decideLastNight(startLastNight(
    night5Midnight(chooseNight5(createNight5(world), 'invite-boy', asked))), 'stand-in-town'));
  const asked = battle({...start, ledger}, ['smoke-knows']);
  const first = stepTownRaid(asked, {}, player, 0);
  const foe = first.requests.find(row => row.type === 'spawnBrandAsh');
  assert.notEqual(first.state.roster[foe.id].side, asked.tower.side, 'the surviving watch tower blocks its side');
  assert.equal(first.state.lamps.pump, true);
  const pump = asked.places.find(row => row.id === 'pump');
  const drop = (step, state, target) => {
    const place = target.position;
    const actor = {id: foe.id, position: {...place}, health: 40};
    const man = state.brandAsh.men[foe.id];
    man.ash = {remaining: .01, flightSeconds: 1, from: place, position: place, targetId: target.id};
    return stepTownRaid(step, state, {...player, ashMen: [actor]}, .1);
  };
  const relit = drop(asked, first.state, pump);
  assert.equal(relit.state.lamps.pump, true, 'the boy relights the pump after the first sack');
  assert.ok(relit.requests.some(row => row.type === 'lastStoryMove' && row.id === 'clinkers-boy'));
  assert.equal(relit.state.boyActed, true);
  const lostPump = drop(asked, relit.state, pump);
  assert.equal(lostPump.state.lamps.pump, false, 'the boy relights it once');

  const ordered = battle({...start, ledger}, []);
  const opened = stepTownRaid(ordered, {}, player, 0);
  assert.ok(opened.events.some(row => row.id === 'boy-gate'));
  assert.ok(opened.requests.some(row => row.type === 'lastStoryMove' && row.place.id === 'last-west-gate'));

  const road = night5RoadBattle(decideLastNight(startLastNight(night5Midnight(createNight5(start))), 'stand-in-town'));
  const escort = createJob({steps: [{...road, then: 'done'}]});
  const atStart = {id: road.actor.id, position: road.actor.start.position, pathIndex: 1,
    pathProgress: 1 / (road.path.length - 1), health: road.actor.health};
  assert.equal(stepJob(escort, {actors: [atStart]}, .01).done, false, 'the damaged escort cannot arrive on its first tick');

  const high = drop(asked, first.state, asked.hearth);
  assert.equal(high.state.hearthSmothered, false, 'a full hearth takes two sacks');
  assert.equal(drop(asked, high.state, asked.hearth).state.hearthSmothered, true);
  const low = {...asked, lastNight: {...asked.lastNight, hearthLow: true}};
  const oneSack = drop(low, stepTownRaid(low, {}, player, 0).state, low.hearth);
  assert.equal(oneSack.state.hearthSmothered, true, 'half the ash puts out a hearth burning one short');
}

{
  const dayFour = createLedger({seed: 45, night: 4, embers: 7});
  const version = effects => bankHearth(applyChoice(dayFour, {id: 'test-day-four-watch', effects}).ledger).ledger;
  const watched = version([mark('ships-watch')]), changed = version([]);
  const opened = newWorld({night: 5, seed: 45});
  const midnight = night5Midnight(createNight5({...opened, ledger: watched}));
  const state = finishLastNight(chooseLastNightEnding(startLastNight(midnight)));
  assert.ok(replayTelling(state.ledger, changed, 4).ledger.toldBeforeChange.includes(5),
    'a past telling changes what the night read, while the saved Night 5 ending remains');
}

// NIGHT-5-BUGGY-LOOK: a waiting buggy tilts to the ground under its four wheels.
{
  const buggy = () => {
    const car = new THREE.Group(), wheels = [];
    for (const [x, z] of [[.95, 1.35], [-.95, 1.35], [.95, -1.23], [-.95, -1.23]]) {
      const pivot = new THREE.Group(), wheel = new THREE.Group();
      pivot.position.set(x, .4, z); wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .3, 8)));
      pivot.add(wheel); car.add(pivot); wheels.push(wheel);
    }
    car.userData.wheels = wheels;
    return car;
  };
  const stand = (heading, heightAt) => {
    const car = buggy(); car.position.set(10, 0, 20); car.rotation.y = heading;
    car.updateMatrixWorld(true);
    assert.equal(followGround(car, {heading, position: {x: 10, y: 0, z: 20}}, heightAt), true);
    return car;
  };
  const level = stand(0, () => 0);
  assert.ok(Math.abs(level.rotation.x) < 1e-9 && Math.abs(level.rotation.z) < 1e-9 && Math.abs(level.position.y) < 1e-9, 'level ground leaves a buggy level');
  const nose = stand(0, (x, z) => .2 * z);
  assert.ok(nose.rotation.x < -.05 && Math.abs(nose.rotation.z) < 1e-9, 'a rise ahead lifts the nose');
  assert.ok(Math.abs(Math.tan(-nose.rotation.x) - .2) < 1e-9, 'the pitch follows the ground under the wheels');
  const turned = stand(Math.PI / 2, (x, z) => .2 * x);
  assert.ok(turned.rotation.x < -.05 && Math.abs(turned.rotation.z) < 1e-9, 'facing +x, a rise along +x lifts the nose');
  const side = stand(0, x => .1 * x);
  assert.ok(side.rotation.z > .02 && Math.abs(side.rotation.x) < 1e-9, 'a rise on the +x side rolls the body to it');
  assert.ok(Math.abs(side.position.y - (.1 * 10 - .1 * 10)) < 1e-9, 'the body stands at the mean ground of its four wheels');
  const high = stand(0, () => 3);
  assert.ok(Math.abs(high.position.y) < 1e-9, 'only the slope changes the stand, not the ground level the actor already holds');
}

console.log('Night 5 last: both job routes, five endings, furnace, reserve road and midnight heat passed.');
