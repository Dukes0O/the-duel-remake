import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {townRaidTrial} from '../../src/world/jobs/town-raid.js';
import {pageFunctions as yard} from './everburn-job2.mjs';

export async function run(context) {
  const call = (fn, ...args) => context.evaluate('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,story-choices,crew-gear');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#wasteland-visit')", 'memory-only menu', 90000);
  await call(yard.prepare);
  await context.waitFor('(' + yard.yard.toString() + ')()', 'yard', 60000);
  await call(job => {
    const app = window.__qaApp;
    if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}))
      throw Error('The named raid did not start.');
    app.setFootCamera('first-person');
  }, townRaidTrial('watching'));
  const raidReady = "window.__qaApp.visualReady && window.__qaApp.duel.state.status === 'racing' && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'";
  await context.waitFor(raidReady, 'Tin Town at dusk', 120000);
  const liveRaid = 'window.__qaApp.duel.state.arena.worldJob.job.stepState';
  const countLit = `Object.values(${liveRaid}.lamps ?? {}).filter(Boolean).length`;
  await context.waitFor(`${liveRaid}.phase === 'dusk' && ${countLit} === 3`, 'three lamps lit at dusk');
  const useKey = {key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70, nativeVirtualKeyCode: 70};
  await context.command('Input.dispatchKeyEvent', {type: 'rawKeyDown', ...useKey});
  try {
    await context.waitFor(`${liveRaid}.phase === 'fight'`, 'the walk begins with the normal Use input', 15000);
  } finally {
    await context.command('Input.dispatchKeyEvent', {type: 'keyUp', ...useKey});
  }
  await context.waitFor(`${countLit} < 2 || ${liveRaid}.elapsed >= 60`, 'the second lamp within the first natural minute', 165000);
  const secondLamp = await call(() => {
    const {job, actors} = window.__qaApp.duel.state.arena.worldJob;
    return {elapsed: job.stepState.elapsed, lamps: job.stepState.lamps,
      raiders: actors.map(({id, x, z, walkedMetres}) => ({id, x, z, walkedMetres}))};
  });
  assert.equal(secondLamp.lamps['forge-yard'], false);
  assert.equal(Object.values(secondLamp.lamps).filter(Boolean).length, 1);
  assert.ok(secondLamp.elapsed < 60, 'the second lamp was smothered by native movement before the minute ended');
  assert.ok(secondLamp.raiders.some(man => man.walkedMetres > 5));
  await context.screenshot('second-lamp-natural-watching');
  await context.waitFor(`${liveRaid}.elapsed >= 60`, 'one full minute of live raid play', 165000);
  const minute = await call(() => {
    const {job, actors} = window.__qaApp.duel.state.arena.worldJob;
    return {elapsed: job.stepState.elapsed, lamps: job.stepState.lamps,
      raiders: actors.map(({id, x, z, walkedMetres}) => ({id, x, z, walkedMetres}))};
  });
  await writeFile(join(context.outputDir, 'natural-minute.json'), JSON.stringify({secondLamp, minute}, null, 2));

  const departure = await call(() => {
    const app = window.__qaApp, {worldJob: world} = app.duel.state.arena;
    app.stop();
    const quiet = () => world.job.stepState.emptyTown;
    for (let i = 0; i < 18000 && !quiet() && world.job.stepState.phase === 'fight'; i++)
      app.advance(1 / 120);
    if (!quiet()) throw Error('The four native raiders did not all leave: ' + JSON.stringify(world.job.stepState.roster));
    app.onFrame(app.duel.state, 0);
    window.__render.renderFrame();
    const meter = document.querySelector('.world-hud-dawn');
    return {at: quiet().at, lamps: quiet().lamps, embers: quiet().embers,
      taken: world.job.stepState.embersTaken, shown: meter?.querySelector('em')?.textContent,
      fill: parseFloat(meter?.querySelector('i')?.style.width ?? '')};
  });
  assert.equal(departure.taken, 4);
  assert.equal(departure.shown, '4 s');
  assert.deepEqual(departure.lamps, []);
  await context.screenshot('dawn-after-the-last-thief');
  const doneAtDawn = await call(() => {
    const app = window.__qaApp, {worldJob: world} = app.duel.state.arena;
    const read = () => parseFloat(document.querySelector('.world-hud-dawn i')?.style.width ?? '');
    const paint = () => { app.onFrame(app.duel.state, 0); window.__render.renderFrame(); };
    for (let i = 0; i < 240; i++) app.advance(1 / 120);
    paint();
    const half = read();
    for (let i = 0; i < 241 && world.job.stepState.phase !== 'closing'; i++) app.advance(1 / 120);
    const {elapsed, result} = world.job.stepState;
    app.start();
    return {elapsed, half, result};
  });
  assert.equal(doneAtDawn.result.outcome, 'dawn');
  assert.ok(Math.abs(doneAtDawn.elapsed - departure.at - 4) < .03);
  assert.ok(Math.abs(doneAtDawn.half - departure.fill * .5) < 1);
  assert.deepEqual(doneAtDawn.result.lampsStillLit, []);
  await writeFile(join(context.outputDir, 'empty-town-dawn.json'), JSON.stringify({departure, doneAtDawn}, null, 2));

  await call(job => {
    const app = window.__qaApp;
    app.returnToYard();
    if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}))
      throw Error('Could not restart for the close-up raid checks.');
    app.setFootCamera('first-person');
  }, townRaidTrial('watching'));
  await context.waitFor(raidReady, 'Tin Town reset for the close-up checks', 120000);
  const lamps = await call(() => {
    const app = window.__qaApp, {state, course} = app.duel, world = state.arena.worldJob, fighter = state.fighter;
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('The raid needs memory-only storage.');
    if (!state.onFoot || state.footWeapons.selected !== 'hand-flamer') throw Error('The raid did not loan the Hand Flamer.');
    app.stop();
    document.querySelector('[data-world-map-close]')?.click();
    document.querySelector('.qa-temporary-saves')?.setAttribute('hidden', '');
    const step = world.job.steps[world.job.stepIndex];
    const events = [];
    const advance = () => {
      const before = world.job;
      app.advance(1 / 120);
      if (world.job !== before) events.push(...world.job.events.filter(event => event.type !== 'footEnemyHit'));
    };
    const put = (place, aim, pitch = -.06) => {
      const point = place.position ?? place, target = aim?.position ?? aim;
      const {x, y, z} = point, near = course.nearest(x, z, fighter.s);
      Object.assign(fighter, {x, y, z, s: near.s, lateral: near.lateral, groundY: y, speed: 0,
        verticalSpeed: 0, airHeight: 0, deckPlate: null, pitch});
      if (target) fighter.yaw = Math.atan2(target.x - x, target.z - z);
    };
    const limit = (test, seconds) => {
      for (let i = 0; i < seconds * 120 && !test(); i++) advance();
      if (!test()) throw Error('Timed out at ' + JSON.stringify({phase: world.job.stepState.phase, elapsed: world.job.stepState.elapsed,
        lamps: world.job.stepState.lamps, men: world.actors.map(({id, x, z, health}) => [id, x, z, health]),
        roster: world.job.stepState.roster, brand: world.job.stepState.brandSeconds}));
    };
    const paint = () => { app.onFrame(state, 0); window.__render.renderFrame(); };
    const litNow = () => Object.entries(world.job.stepState.lamps).filter(([, lit]) => lit).map(([id]) => id);
    // The game takes no keys while its scene is not ready (a model still loading, a warmup), and clears the keyboard;
    // a busy laptop makes that window longer. Each press waits for the scene first, as a player would, and is written
    // down with the lamps lit before and after it, so a failure says which press did what.
    const presses = [];
    const ready = async () => {
      for (let i = 0; i < 1200 && !app.visualReady; i++) { await new Promise(requestAnimationFrame); paint(); }
      if (!app.visualReady) throw Error('The raid scene did not become ready for a key press.');
    };
    const use = async place => {
      await ready();
      const p = place.position, before = litNow(), phase = world.job.stepState.phase;
      put({...p, z: p.z + 2}, place);
      app.keys.KeyF = true; advance();
      app.keys.KeyF = false; advance();
      presses.push({at: place.id, phase, before, after: litNow(), now: world.job.stepState.phase});
    };
    const glow = id => !!window.__render.scene.getObjectByName('Glow of the town lamp: ' + id)?.visible;
    const forge = step.places.find(place => place.id === 'forge-yard');
    const hud = () => document.querySelector('.world-hud-dawn-line')?.textContent;
    window.raidLook = {app, state, fighter, world, step, forge, events, advance, put, limit, paint, use, glow, hud, litNow,
      presses};
    // The clock stopped above: from here every step of the raid is a fixed 1/120 s, the same on every run.
    if (!world.job.stepState?.phase) advance();
    if (world.job.stepState.phase !== 'dusk' || litNow().join() !== step.places.filter(place => step.initialLamps[place.id])
      .map(place => place.id).join())
      throw Error('The raid left dusk or changed its lamps before the clock stopped: ' + JSON.stringify({
        phase: world.job.stepState.phase, elapsed: world.job.stepState.elapsed, lit: litNow()}));
    paint();
    return step.places.map(place => ({id: place.id, exists: !!window.__render.scene.getObjectByName('Town lamp: ' + place.id),
      lit: glow(place.id)}));
  });
  assert.equal(lamps.length, 5);
  assert.ok(lamps.every(lamp => lamp.exists));
  assert.equal(lamps.filter(lamp => lamp.lit).length, 3);
  await call(() => {
    const {paint} = window.raidLook;
    paint();
    const {camera, renderer, scene} = window.__render;
    camera.position.set(6040, 91, 102);
    camera.lookAt(6001, 4, 8);
    camera.updateMatrixWorld(true);
    renderer.render(scene, camera);
  });
  await context.screenshot('five-lamps-at-dusk');
  await call(async () => {
    const {world, step, forge, put, use, limit, paint, glow, litNow, presses} = window.raidLook;
    for (const lamp of step.places.filter(place => ['night-1-gate-lamp', 'pump'].includes(place.id))) await use(lamp);
    if (litNow().join() !== forge.id)
      throw Error('The dusk controls did not leave the forge lamp as the sole light: ' + JSON.stringify(presses));
    await use(step.hearth);
    if (world.job.stepState.phase === 'dusk')
      throw Error('The press at the hearth did not start the night: ' + JSON.stringify(presses));
    put({x: forge.position.x + 14, y: forge.position.y, z: forge.position.z + 3}, forge);
    limit(() => world.job.stepState.lamps[forge.id] === false, 50);
    const until = performance.now() + 4100;
    while (performance.now() < until) { await new Promise(requestAnimationFrame); paint(); }
    paint();
    if (glow(forge.id)) throw Error('The sack landed but the forge lamp still glows.');
  });
  await context.screenshot('forge-lamp-smothered');
  await call(() => {
    const {world, forge, put, limit, paint, glow} = window.raidLook;
    put({x: forge.position.x + 1, y: forge.position.y, z: forge.position.z + 2.3}, forge);
    limit(() => world.job.stepState.lamps[forge.id] === true, 4);
    paint();
    if (!glow(forge.id)) throw Error('The relit forge lamp does not glow.');
  });
  await context.screenshot('forge-lamp-relit');
  const theft = await call(() => {
    const {world, step, events, put, limit, paint, hud} = window.raidLook;
    const store = step.store.position;
    put({x: store.x + 9, y: store.y, z: store.z + 3}, store);
    const storeRobbed = () => events.find(item => item.type === 'storeRobbed');
    limit(storeRobbed, 35);
    const event = storeRobbed();
    const raider = world.actors.find(actor => actor.id === event.id);
    put({x: raider.x + 5, y: raider.y, z: raider.z + 3}, raider);
    paint();
    return {event, stock: world.job.stepState.embers, carried: world.job.stepState.roster[event.id]?.phase,
      lost: world.job.stepState.embersTaken, hud: hud()};
  });
  assert.equal(theft.event.cue, 'story.store.robbed');
  assert.equal(theft.stock, 5);
  assert.equal(theft.carried, 'carrying');
  assert.equal(theft.lost, 0);
  assert.match(theft.hud, /5 embers in the store/);
  await context.screenshot('raider-at-the-store');

  const ending = await call(() => {
    const {app, fighter, world, step, events, advance, put, limit, paint} = window.raidLook;
    const active = actor => ['in', 'carrying'].includes(world.job.stepState.roster[actor.id]?.phase);
    const hostile = () => world.actors.find(active);
    const thief = world.actors.find(actor => world.job.stepState.roster[actor.id]?.phase === 'carrying');
    if (!thief) throw Error('The store close-up lost the carrying thief.');
    const burn = actor => {
      const aim = () => {fighter.yaw = Math.atan2(actor.x - fighter.x, actor.z - fighter.z);};
      for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        if (!active(actor)) break;
        put({x: actor.x + Math.sin(angle) * 4.4, y: actor.y, z: actor.z + Math.cos(angle) * 4.4}, actor);
        aim();
        app._footPointer.fire = true;
        for (let i = 0; i < 290 && active(actor); i++) { aim(); advance(); }
        app._footPointer.fire = false;
        advance();
      }
      if (active(actor)) throw Error('The loaned, aimed flamer did not turn ' + actor.id + ', health ' + actor.health);
      return actor.id;
    };
    const turned = [burn(thief)];
    const returned = events.find(event => event.type === 'storeEmberReturned' && event.id === thief.id);
    const stockAfterReturn = world.job.stepState.embers;
    for (let i = 1; i < 2; i++) {
      limit(hostile, 50);
      turned.push(burn(hostile()));
    }
    const gate = step.gate.position;
    put({x: gate.x - 4, y: gate.y, z: gate.z - 4}, gate);
    limit(() => world.job.stepState.phase === 'closing', 50);
    paint();
    return {turned, returned, stockAfterReturn, result: world.job.stepState.result, gate, events: events.map(e => e.type)};
  });
  assert.equal(ending.returned?.cue, 'world.ember.scoop');
  assert.equal(ending.stockAfterReturn, theft.stock + 1);
  assert.equal(ending.result.outcome, 'broken');
  assert.ok(ending.events.includes('raidBroken'));
  await context.screenshot('raid-broken-at-the-gate');
  await writeFile(join(context.outputDir, 'town-raid.json'), JSON.stringify({lamps, theft, ending}, null, 2));
}
