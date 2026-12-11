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
  two: [mark('school-fire-one-night'), mark('rule-fire-for-work'), mark('ships-watch'),
    mark('ash-raid-lamp/4/pump'), mark('ash-raid-lamp/4/forge-yard'), mark('ash-raid-lamp/4/night-1-gate-lamp'),
    word('walkers', 'Friendly'), word('deck-folk', 'Sworn')],
  none: [],
  // NIGHT-5-COLD-ENDING: the night of `none`, with the furnace stopped and its fire banked after the hearth is lost.
  kiln: [],
  alone: [mark('paid-ash-toll'), mark('paid-over-wall')],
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
  const expected = step.path.map(marker => marker.id), visited = [];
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
  return {expected, visited};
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
    // NIGHT-5-SCREENS: the gate shows the talk's own embers chip, in the plate's place under the logo, not on it.
    stock: document.querySelector('.story-stock')?.textContent,
    stockAt: (rect => rect && [Math.round(rect.left), Math.round(rect.top)])(document.querySelector('.story-stock')?.getBoundingClientRect()),
    logoBottom: Math.round(document.querySelector('.wordmark')?.getBoundingClientRect().bottom ?? 0),
    tileShown: [...document.querySelectorAll('.world-hud-tile')].some(node => getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility === 'visible'),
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


const reachBattleEnd = (where, stopFurnace) => {
  const app = window.__qaApp, {duel} = app;
  const state = duel.state, world = state.arena.worldJob;
  const current = () => world.job.steps[world.job.stepIndex];
  const step = current(), ids = [];
  if (step.id !== 'last-' + where) throw Error('Wrong fight ' + step.id);
  app.stop();
  try {
    app.advance(.1, 1 / 60);
    if (where === 'town') {
      const raid = world.job.stepState;
      if (raid.phase !== 'fight') throw Error('The raid did not start at midnight');
      world.job.stepState.elapsed = step.seconds - .15;
      app.advance(.2, 1 / 60);
      for (let i = 0; i < 110 && current().id === step.id; i++) app.advance(.2, 1 / 60);
      if (current().id === step.id) throw Error('The town raid did not end');
      return {hearthSmothered: world.chapter.lastNight.fights.town?.hearthSmothered, roster: Object.keys(raid.roster).length};
    }
    const bess = world.actors.find(actor => actor.id === 'big-bess'), points = step.path.map(row => row.position);
    const locate = metres => {
      let index = 1;
      for (; index < points.length; index++) {
        const from = points[index - 1], to = points[index], distance = Math.hypot(to.x - from.x, to.z - from.z);
        if (metres <= distance) return {index, x: from.x + (to.x - from.x) * metres / distance, z: from.z + (to.z - from.z) * metres / distance};
        metres -= distance;
      }
      throw Error('The furnace cue is outside its road');
    };
    if (stopFurnace) {
      const mark = locate(step.furnaceActor.battle.comesOutAtMetres + 2);
      Object.assign(bess.position, {x: mark.x, z: mark.z});
      bess.pathIndex = mark.index;
      app.advance(.1, 1 / 60);
      const actor = world.actors.find(row => row.furnace);
      if (!actor) throw Error('The furnace never came out');
      const furnace = actor.furnace;
      const behind = () => {
        const prior = {x: furnace.x - Math.sin(furnace.heading) * 16, z: furnace.z - Math.cos(furnace.heading) * 16};
        const road = duel.course.nearest(prior.x, prior.z, state.s);
        Object.assign(state, {s: road.s, prevS: road.s, lateral: road.lateral, prevLateral: road.lateral, speedMph: 0});
      };
      for (let i = 0; i < furnace.battle.doorsToStop; i++) {
        behind();
        for (let time = 0; furnace.phase !== 'glow' && time < 260; time++) app.advance(.16, 1 / 60);
        if (furnace.phase !== 'glow') throw Error('Furnace door did not glow: ' + furnace.phase);
        ids.push(furnace.door);
        // The stock field-battle scenario reports the same combat hit on a glowing vent.
        state.worldJobThingsHit = [{id: 'old-smoke-furnace:door-' + furnace.door, actorId: actor.id,
          kind: 'furnace-vent', door: furnace.door, damage: 1, glowing: true}];
        app.advance(.1, 1 / 60);
        if (furnace.hits !== i + 1) throw Error('A glowing door took no hit.');
      }
      if (!furnace.dead) throw Error('The furnace still runs after its doors were broken');
    }
    Object.assign(bess.position, points.at(-1));
    Object.assign(bess, {pathIndex: points.length - 1, atDestination: true, pathProgress: 1, health: Math.max(bess.health, 1)});
    for (let i = 0; i < 25 && current().id === step.id; i++) app.advance(.2, 1 / 60);
    if (current().id === step.id) throw Error('Bess did not finish her escort');
    return {doors: ids, stopped: world.chapter.lastNight.fights.road?.stopped};
  } finally { app.start(); }
};

const completeEscape = () => {
  const app = window.__qaApp, {duel} = app, {state, course} = duel;
  const world = state.arena.worldJob, step = world.job.steps[world.job.stepIndex];
  if (step.id !== 'cold-road' || state.onFoot) throw Error('The last lump did not go into the car');
  app.stop();
  try {
    app.advance(3.2, 1 / 60);
    if (!world.job.stepState.riders) throw Error('The last lump had no riders following');
    for (const mark of step.path) {
      const {s, lateral} = course.nearest(mark.position.x, mark.position.z, state.s);
      Object.assign(state, {s, prevS: s, lateral, prevLateral: lateral, speedMph: 8, combatWrecking: false});
      app.advance(1 / 30, 1 / 60);
    }
    return world.job.steps[world.job.stepIndex]?.id;
  } finally { app.start(); }
};

const savedResult = () => {
  const app = window.__qaApp, result = app.duel.state.arena.result;
  const stored = app.profile.story['night-5'];
  return {night: app.profile.story.ledger.night, embers: app.profile.story.ledger.stocks.embers, ending: stored?.endings[0], choices: stored?.choices.length,
    ledger: Boolean(result.night2Page), everburn: app.profile.story.everburn ?? null};
};

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-night-5,crew-gear,warlord-cards,mission-board&harness=story-night-5');
  await context.waitFor(story('ready'), 'temporary chapter menu', 90000);
  const wait = (id, phase) => context.waitFor(story('step', id, phase), id + ' ' + (phase ?? ''), 90000);
  const choose = words => context.evaluate(story('choose', words));
  const openOptions = async id => {
    await wait(id, 'lines');
    const count = await context.evaluate(js(() => {
      const job = window.__qaApp.duel.state.arena.worldJob.job;
      return job.steps[job.stepIndex].scene.lines.length;
    }));
    await advance(context, id, 'lines', count);
    await wait(id, 'options');
  };
  const move = () => context.evaluate(js(atMarker));
  const see = key => context.evaluate(js(visual, key));
  const ready = () => context.waitFor("window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'",
    'Scablands art ready', 120000);
  const proofs = {};
  const cases = ['four', 'two', 'none', 'kiln', 'alone'];
  const selected = process.env.DUEL_NIGHT5_CASE?.split(',') ?? cases;
  if (selected.some(key => !cases.includes(key))) throw new Error('Unknown Night 5 scenario case');
  for (const key of selected) {
    await context.evaluate(js(prepare, ledger(key)));
    await context.waitFor(story('control', 'story-night-5'), 'Night 5 offered in the yard', 90000);
    await context.evaluate(story('control', 'story-night-5', true));
    if (key === 'four') {
      await wait('hearth', 'lines');
      await context.waitFor(js(() => {
        const band = document.querySelector('.world-hud-tile.is-hearth');
        return band && getComputedStyle(band).visibility === 'visible' && getComputedStyle(band).display !== 'none' &&
          /^EMBERS\s*2/.test(band.textContent) && band.textContent.endsWith('Tonight the Long Cold burns two embers.');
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
      assert.match(gate.stock, /embers\s*2/i, 'the gate shows its embers chip');
      assert.ok(gate.stockAt[1] >= gate.logoBottom + 4, 'the chip stands under the logo, not on it: ' + gate.stockAt + ' logo bottom ' + gate.logoBottom);
      assert.equal(gate.tileShown, false, 'the plate gives way to the chip: one embers tile, not two');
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
    await choose(key === 'four' ? "I'll carry it" : key === 'alone' ? 'Go home' : 'Take this ember');
    if (key === 'two') {
      await wait('bo', 'options');
      await choose("I'm sorry, Bo, but I can't spare an ember tonight.");
    } else if (key === 'four') {
      await wait('bridge-road');
      await context.screenshot('ember-on-the-east-road');
      proofs.road = await context.evaluate(js(finishRoad));
      // Every marker of the road's own path is driven, counted from the road's data, so a later change to the road cannot slip under a number.
      assert.ok(proofs.road.expected.length > 0);
      assert.deepEqual(proofs.road.visited, proofs.road.expected);
      await wait('bridge-talk', 'lines');
      await context.waitFor("window.__render.scene.getObjectByName('story-person-clinker')?.visible === true", 'Clinker drawn');
      proofs.bridge = await see('bridge');
      assert.deepEqual(proofs.bridge, {clinker: 'sleep', seen: true, blanket: true, pot: true, step: 'bridge-talk'});
      await context.screenshot('clinker-under-the-sacks');
    }

    if (key !== 'alone') {
      await wait('walk-hearth');
      await move();
      if (key !== 'none' && key !== 'kiln') {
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
      await choose('Listen to what Old Smoke has to say.');
      await wait('tower-ladder');
      await move();
      await wait('tower-view');
      const expected = {four: ['dot', 'school', 'ships', 'walkers'], two: ['ships', 'walkers'], none: [], kiln: []}[key];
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
    } else {
      await wait('walk-hearth');
      await move();
      await openOptions('last-bill');
      await choose('Refuse to pay, and fight.');
    }
    await wait(key === 'four' ? 'last-picture' : 'last-stand');
    const resultDuring = await context.evaluate(js(() => {
      const app = window.__qaApp, chapter = app.duel.state.arena.worldJob.chapter;
      return {savedNight: app.profile.story.ledger.night, savedEmbers: app.profile.story.ledger.stocks.embers, midnight: chapter.midnight};
    }));
    assert.equal(resultDuring.savedNight, 5);
    assert.equal(resultDuring.savedEmbers, 2);
    assert.equal(resultDuring.midnight.fewerRaiders, key === 'two' ? 2 : 0);
    assert.equal(resultDuring.midnight.oldSmokeIn, key === 'four');
    (proofs[key] ??= {}).midnight = resultDuring.midnight;
    if (key !== 'four') {
      await openOptions('last-stand');
      if (key === 'two') await context.screenshot('choose-where-to-stand');
      const first = key === 'two' ? 'road' : 'town', other = first === 'road' ? 'town' : 'road';
      await choose(first === 'road' ? "I'll take the car and stop the furnace on the East Road." : "I'll stay on foot and hold the lamps in Tin Town.");
      await wait('last-' + first);
      proofs[key][first] = await context.evaluate(js(reachBattleEnd, first, key === 'two'));
      await wait('last-' + other);
      proofs[key][other] = await context.evaluate(js(reachBattleEnd, other, key === 'kiln'));
      if (key === 'two') {
        await wait('his-fire', 'lines');
        await context.waitFor(js(() => {
          const rig = window.__render.scene.getObjectByName("Old Smoke's moving furnace rig");
          return rig?.visible === true && rig.userData.doorsOpen === true;
        }), 'furnace doors open');
        await context.screenshot('the-open-furnace');
        await openOptions('his-fire');
        await choose('Leave his fire burning');
      }
      if (key === 'kiln') {
        await openOptions('his-fire');
        await choose("Take his fire home, and bank it in Tin Town's kiln.");
      }
    }
    const ending = {four: 'shared-fire', two: 'friends', none: 'cold-town', kiln: 'cold-night', alone: 'alone'}[key];
    await wait('last-picture', 'lines');
    assert.equal(await context.evaluate(js(() => window.__qaApp.duel.state.arena.worldJob.chapter.lastNight.ending)), ending);
    await context.waitFor(js(() => {
      const people = window.__render.scene.getObjectByName('Wasteland story people');
      return people?.visible && people.children.some(person => person.visible);
    }), 'ending cast drawn');
    // NIGHT-5-COLD-ENDING: the cold town is a dead hearth with the pot glowing at Auntie's feet; a cold night is the hearth
    // just lit from the kiln's pot with three of the town's people in blankets.
    const hearthFire = () => {
      const {scene} = window.__render, pot = scene.getObjectByName("Cinder's ember pot, off the car");
      return {pot: pot?.visible === true, flames: scene.getObjectsByProperty('name', 'Forge flame').some(flame => flame.visible),
        glow: scene.getObjectByName('Firelight at the forge mouth')?.visible === true,
        wraps: scene.getObjectsByProperty('name', 'story-wrap').filter(wrap => wrap.visible && wrap.parent).length,
        caption: window.__qaApp.duel.state.arena.worldJob.job.steps.find(row => row.id === 'cold-road')?.what ?? null};
    };
    if (ending === 'cold-town') {
      await context.waitFor(js(() => window.__render.scene.getObjectByName("Cinder's ember pot, off the car")?.visible), 'the pot by the dead hearth');
      proofs[key].picture = await context.evaluate(js(hearthFire));
      assert.deepEqual(proofs[key].picture, {pot: true, flames: false, glow: false, wraps: 0,
        caption: 'Take the last ember to the Scrapdome yard.'});
    }
    if (ending === 'cold-night') {
      await context.waitFor(js(() => window.__render.scene.getObjectsByProperty('name', 'story-wrap')
        .filter(wrap => wrap.visible).length === 3), 'three people wrapped in blankets');
      // NIGHT-5-LAST-NIGHT-MENDS: at Auntie Solder's first line the hearth is cold (hearthColdNow), then lit from Cinder's line; check both.
      assert.deepEqual(await context.evaluate(js(hearthFire)), {pot: true, flames: false, glow: false, wraps: 3, caption: null},
        'at Auntie Solder\'s first line the hearth is cold: no flame, no glow');
      await context.waitFor(js(() => window.__render.scene.getObjectsByProperty('name', 'Forge flame').some(flame => flame.visible)), 'the hearth lit from Cinder\'s line'); // same final picture as before
      proofs[key].picture = await context.evaluate(js(hearthFire));
      assert.deepEqual(proofs[key].picture, {pot: true, flames: true, glow: true, wraps: 3, caption: null});
    }
    await context.screenshot('ending-' + ending);
    if (ending === 'cold-town') {
      await wait('cold-road');
      assert.equal(await context.evaluate(js(completeEscape)), 'cold-arrive');
    }
    await context.waitFor("window.__qaApp.duel.state.status === 'arena_result'", 'ending and saved ledger', 90000);
    proofs[key].result = await context.evaluate(js(savedResult));
    assert.equal(proofs[key].result.night, 6);
    assert.equal(proofs[key].result.ending, ending);
    if (key === 'kiln') assert.equal(proofs[key].result.embers, 30, 'the banked kiln holds thirty');
    assert.ok(proofs[key].result.ledger);
    assert.equal(proofs[key].result.everburn, null);
    if (key === 'alone') {
      await context.evaluate(js(() => window.__qaApp.night2Continue()));
      await context.waitFor(js(() => !!document.querySelector('[data-action="yard-cards"]')), 'the yard Story Wall button');
      await context.evaluate(js(() => document.querySelector('[data-action="yard-cards"]').click()));
      const count = 'Endings found: 1 of 5. Choices seen: ' + proofs[key].result.choices + ' of 36.';
      await context.waitFor(js(expected => {
        const panel = document.querySelector('.yard-home-content');
        if (!panel) return false;
        const line = Array.from(panel.querySelectorAll('p')).find(node => node.textContent.trim() === expected);
        if (!line) return false;
        line.scrollIntoView({block: 'center'});
        const bounds = panel.getBoundingClientRect();
        const text = line.getBoundingClientRect();
        return text.top >= bounds.top && text.bottom <= bounds.bottom;
      }, count), 'visible Story Wall ending and choice counts');
      await context.screenshot('story-wall-endings-found');
    }

  }
  await writeFile(join(context.outputDir, 'night-5.json'), JSON.stringify(proofs, null, 2));
}
