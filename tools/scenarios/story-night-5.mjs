import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {applyChoice, createLedger} from '../../src/story/ledger.js';
import {advanceNight2Dialogue as advance, pageSource as story} from './story-night-2.mjs';

const mark = id => ({type: 'mark', id});
const word = (person, set) => ({type: 'word', person, set});
const ledgers = {
  four: [mark('dot-pies'), mark('school-fire-long-cold'), mark('rule-fire-for-anyone'),
    mark('paid-ash-toll'), word('walkers', 'Sworn'), word('deck-folk', 'Sworn')],
  two: [mark('school-fire-one-night'), mark('rule-fire-for-work'),
    word('walkers', 'Friendly'), word('deck-folk', 'Sworn')],
  none: [],
};
const ledger = key => applyChoice(createLedger({seed: 37, night: 5, embers: 2}),
  {id: 'night-5-look', effects: ledgers[key]}).ledger;
const js = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

const prepare = ledger => {
  if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
  const app = window.__qaApp;
  document.querySelector('.qa-temporary-saves')?.setAttribute('hidden', '');
  if (app.duel.state.status !== 'menu') app.returnToMenu();
  if (!app.addPlayer('Night 5 QA ' + app.players.players.length).ok) throw Error('No temporary player.');
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true},
    story: {version: 1, ledger: {version: 1, ...ledger}}};
  if (!app._saveProfile() || !app.visitWasteland()) throw Error('The temporary player did not enter the yard.');
};

const atMarker = () => {
  const {duel} = window.__qaApp;
  const world = duel.state.arena.worldJob, step = world.job.steps[world.job.stepIndex];
  if (!step.place?.position || !duel.state.onFoot) throw Error('No walking marker at ' + step.id);
  const {x, y, z} = step.place.position;
  const {s, lateral} = duel.course.nearest(x, z);
  Object.assign(duel.state.fighter, {x, y, z, s, lateral, groundY: y, speed: 0, verticalSpeed: 0, airHeight: 0});
};

const finishRoad = () => {
  const app = window.__qaApp, {duel} = app, {state, course} = duel;
  const world = state.arena.worldJob, step = world.job.steps[world.job.stepIndex];
  if (step.id !== 'bridge-road' || state.onFoot || world.actors.length) throw Error('The quiet bridge drive did not start in the car.');
  const visited = [];
  app.stop();
  try {
    for (const marker of step.path) {
      const {x, z} = marker.position;
      const {s, lateral} = course.nearest(x, z, state.s);
      const ground = course.groundAt(s, lateral);
      Object.assign(state, {s, prevS: s, lateral, prevLateral: lateral,
        groundHeight: ground.y, prevGroundHeight: ground.y, speedMph: 0, airHeight: 0, verticalSpeed: 0});
      app.advance(1 / 60, 1 / 120);
      visited.push(marker.id);
    }
  } finally { app.start(); }
  if (world.job.steps[world.job.stepIndex].id !== 'bridge-talk') throw Error('The road did not reach Clinker.');
  return visited;
};

const briskWait = until => {
  const app = window.__qaApp, world = app.duel.state.arena.worldJob;
  const step = () => world.job.steps[world.job.stepIndex]?.id;
  app.stop();
  try {
    for (let i = 0; step() !== until && i < 325; i++) app.advance(.18, 1 / 60);
    if (step() !== until) {
      const actor = world.actors[0];
      throw Error('Stopped at ' + step() + ' ' + JSON.stringify({position: actor?.position, pathIndex: actor?.pathIndex}));
    }
  } finally { app.start(); }
};

const visual = key => {
  const app = window.__qaApp, draw = window.__render;
  const world = app.duel.state.arena.worldJob;
  const step = world.job.steps[world.job.stepIndex];
  const node = name => draw.scene.getObjectByName(name);
  const namedPerson = id => {
    const person = world.storyPeople.find(item => item.id === id);
    return 'story-person-' + (person?.figure ?? id);
  };
  const rendered = name => {
    const object = node(name);
    if (!object?.visible) return false;
    const point = object.getWorldPosition(object.position.clone()).project(draw.camera);
    return point.z >= -1 && point.z <= 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1;
  };
  const fireIds = ['dot', 'school', 'ships', 'walkers'];
  if (key === 'gate') return {
    boys: world.storyPeople.filter(person => ['bo', 'clinkers-boy'].includes(person.id)).map(person => person.id),
    seen: ['clinkers-boy', 'bo'].filter(id => rendered(namedPerson(id))),
    stock: document.querySelector('.world-hud-dawn-line')?.textContent,
    nameplate: document.querySelector('.story-speaker')?.textContent,
    nameCase: getComputedStyle(document.querySelector('.story-speaker')).textTransform,
  };
  if (key === 'bridge') return {
    clinker: world.storyPeople.find(person => person.id === 'clinker')?.action,
    seen: rendered('story-person-clinker'),
    blanket: node("Clinker's sack blanket")?.visible,
    pot: node("Cinder's ember pot, off the car")?.visible,
    step: step.id,
  };
  if (key === 'smoke') return {
    seen: rendered(namedPerson('old-smoke')),
    foot: world.storyPeople.some(person => person.id === 'old-smoke'),
    furnace: world.actors.find(actor => actor.id === 'old-smoke-furnace')?.position,
    furnacesFiring: world.actors.some(actor => actor.furnace?.phase === 'glow'),
  };
  const camera = draw.camera.position;
  return {fires: world.chapter.farFires, seen: fireIds.filter(id => rendered('Long Cold fire / ' + id)),
    counter: rendered('story-bubble-old-smoke'), y: camera.y, step: step.id};
};

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-night-5,crew-gear,warlord-cards,mission-board&harness=story-night-5');
  await context.waitFor(story('ready'), 'temporary chapter menu', 90000);
  const wait = (id, phase) => context.waitFor(story('step', id, phase), id + ' ' + (phase ?? ''), 90000);
  const choose = words => context.evaluate(story('choose', words));
  const move = () => context.evaluate(js(atMarker));
  const see = key => context.evaluate(js(visual, key));
  const ready = () => context.waitFor("window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'",
    'Scablands art ready', 120000);
  const proofs = {};
  for (const key of ['four', 'two', 'none']) {
    await context.evaluate(js(prepare, ledger(key)));
    await context.waitFor(story('control', 'story-night-5'), 'Night 5 offered in the yard', 90000);
    await context.evaluate(story('control', 'story-night-5', true));
    if (key === 'four') {
      await wait('hearth', 'lines');
      await context.waitFor(js(() => {
        const band = document.querySelector('.world-hud-line.is-long-cold-hearth .world-hud-dawn-line');
        return band && getComputedStyle(band).visibility === 'visible' &&
          band.textContent === 'EMBERS 2\nThe Long Cold burns two.';
      }), 'the hearth’s visible heat caption');
      await ready();
      await context.screenshot('the-long-cold-hearth');
    } else await ready();
    await wait('walk-to-gate');
    await move();
    await wait('gate', 'lines');
    const wanted = key === 'two' ? ['clinkers-boy', 'bo'] : ['clinkers-boy'];
    await context.waitFor(js(fixture => {
      const world = window.__qaApp.duel.state.arena.worldJob;
      return fixture.every(id => {
        const person = world.storyPeople.find(item => item.id === id);
        return person && window.__render.scene.getObjectByName('story-person-' + (person.figure ?? id))?.visible === true;
      });
    }, wanted), 'named gate figures drawn');
    if (key === 'two') {
      const gate = await see('gate');
      assert.deepEqual(gate.boys, wanted);
      assert.deepEqual(gate.seen, wanted);
      assert.equal(gate.nameplate, "Clinker's boy");
      assert.equal(gate.nameCase, 'none');
      assert.match(gate.stock, /EMBERS 2\nThe Long Cold burns two\./);
      proofs.gate = gate;
      await context.screenshot('two-boys-at-the-gate');
    }
    await advance(context, 'gate', 'lines', key === 'two' ? 7 : 6);
    await advance(context, 'gate', 'thoughts', 2);
    await wait('gate', 'options');
    assert.ok(await context.evaluate(story('wordsFit')));
    if (key === 'two') {
      await choose('Who told you');
      await wait('gate', 'answer');
      await advance(context, 'gate', 'answer', 1);
      await wait('gate', 'options');
    }
    await choose(key === 'four' ? "I'll carry it" : 'Take this ember');
    if (key === 'two') {
      await wait('bo', 'options');
      await choose('No ember for Bo.');
    } else if (key === 'four') {
      await wait('bridge-road');
      await context.screenshot('ember-on-the-east-road');
      proofs.road = await context.evaluate(js(finishRoad));
      assert.ok(proofs.road.length >= 20);
      await wait('bridge-talk', 'lines');
      await context.waitFor("window.__render.scene.getObjectByName('story-person-clinker')?.visible === true", 'Clinker drawn');
      proofs.bridge = await see('bridge');
      assert.deepEqual(proofs.bridge, {clinker: 'sleep', seen: true, blanket: true, pot: true, step: 'bridge-talk'});
      await context.screenshot('clinker-under-the-sacks');
    }

    await wait('walk-hearth');
    await move();
    if (key !== 'none') {
      await wait('one-short', 'options');
      await choose(key === 'four' ? 'Ask Dot' : 'Ask the ships');
    }
    await wait('furnace-arrives');
    await context.evaluate(js(briskWait, 'parley-offer'));
    await wait('parley-offer', 'options');
    await context.waitFor("window.__render.scene.getObjectByName('story-person-clinker-folk')?.visible === true", 'Old Smoke drawn');
    if (key === 'four') {
      proofs.smoke = await see('smoke');
      assert.ok(proofs.smoke.seen && proofs.smoke.foot && proofs.smoke.furnace && !proofs.smoke.furnacesFiring);
      await context.screenshot('old-smoke-at-the-edge-of-the-light');
    }
    await choose('Hear Old Smoke out.');
    await wait('tower-ladder');
    await move();
    await wait('tower-view');
    const expected = {four: ['dot', 'school', 'ships', 'walkers'], two: ['ships', 'walkers'], none: []}[key];
    await context.waitFor(js(ids => {
      const {scene} = window.__render;
      return ids.every(id => scene.getObjectByName('Long Cold fire / ' + id)?.visible);
    }, expected), 'tower fires drawn');
    proofs[key] = await see('tower');
    assert.deepEqual(proofs[key].fires, expected);
    assert.deepEqual(proofs[key].seen, expected);
    assert.ok(proofs[key].y > 7);
    await context.screenshot('tower-' + key + '-fires');
    if (key === 'four') {
      await wait('tower-view', 'lines');
      await advance(context, 'tower-view', 'lines', 1);
      await wait('tower-view', 'options');
      await choose('There\'s room for you');
    }
    await context.waitFor("window.__qaApp.duel.state.status === 'arena_result'", 'midnight handoff', 90000);
    const result = await context.evaluate(`(() => {
      const app = window.__qaApp;
      return {savedNight: app.profile.story.ledger.night, savedEmbers: app.profile.story.ledger.stocks.embers,
        midnight: app.duel.state.arena.worldJob.chapter.midnight};
    })()`);
    assert.equal(result.savedNight, 5);
    assert.equal(result.savedEmbers, 2);
    assert.equal(result.midnight.fewerRaiders, key === 'two' ? 2 : 0);
    assert.equal(result.midnight.oldSmokeIn, key === 'four');
    proofs[key].midnight = result.midnight;
  }
  await writeFile(join(context.outputDir, 'night-5.json'), JSON.stringify(proofs, null, 2));
}
