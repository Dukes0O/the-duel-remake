// Matched look specimens, not a completion drive. Every snapshot is in the harness's memory-only player.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, createNight1, enterNight1, night1Page, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';
import {createJob} from '../../src/world/jobs/job-engine.js';
import {NIGHT_1_ROAD_RISK, night1SheetPosition} from '../../src/world/jobs/night-1-rule.js';
import {startTalk, actOnTalk, talkScreen} from '../../src/story/talk.js';
import {night2DawnMarkup} from '../../src/story/ledger-ui.js';

const call = (context, fn, ...args) => {
  const script = `(${fn.toString()})(...${JSON.stringify(args)})`;
  new Function(script);
  return context.evaluate(script);
};
// How many pixels of the picture a named thing changes: the view is drawn with it and without it and the two are
// compared. `noise` is the same count between two drawings that both have it (moving flames and the like).
// It counts the whole drawing, so a thing seen only in the rear-view mirror or lying under a HUD panel counts too:
// aim the eye so that the thing is ahead and in the open.
export function drawnPixels(name, uuid = null, mainOnly = false) {
  const {renderer, scene, camera: chaseCamera} = window.__render;
  const node = uuid ? scene.getObjectByProperty('uuid', uuid) : scene.getObjectByName(name);
  if (!node) throw Error(name + ' is not in the scene');
  const gl = renderer.getContext(), width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
  const grab = () => {
    window.__render.renderFrame({presentationSeconds: 12.7});
    const data = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return data;
  };
  const differ = (a, b) => {
    let count = 0;
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) count++;
    return count;
  };
  const shown = grab(), again = grab(), original = renderer.render;
  renderer.render = function (current, camera) {
    if (current !== scene || (mainOnly && camera !== chaseCamera)) return original.call(this, current, camera);
    const was = node.visible;
    node.visible = false;
    try { return original.call(this, current, camera); } finally { node.visible = was; }
  };
  let hidden;
  try { hidden = grab(); } finally { renderer.render = original; }
  return {visible: node.visible, count: differ(shown, hidden), noise: differ(shown, again), pixels: width * height};
}
function specimen(id, car, carried, seed = 29) {
  const definition = night1Job(seed), job = createJob(definition);
  const world = {definition, job, night1: createNight1(definition), specimenCar: car ?? null};
  job.stepIndex = job.steps.findIndex(step => step.id === id);
  if (['dot', 'dot-oven', 'give-dot', 'promise-dot', 'pass-dot'].includes(id))
    world.night1.route = world.night1.plannedRoute = 'boneyard';
  if (carried !== undefined) {
    world.night1.ledger.feud = 'Raiding';
    world.night1.ledger.marks.push('ash-saw-pot');
    world.night1.ledger.stocks.embers = 2;
    world.night1.carriedFromGate = true;
    world.night1.lamps[NIGHT_1_SITES.lamp.id] = carried;
  }
  enterNight1(world, car);
  const step = job.steps[job.stepIndex];
  if (step.kind === 'talk') {
    job.stepState = {talk: startTalk(step.scene), screen: talkScreen(step.scene, startTalk(step.scene))};
    world.storySpeaker = step.scene.lines?.[0]?.speaker;
  }
  return world;
}

// Set the East road and its riders up close to the camera, then brake through
// the game's normal input and step. The CPU still warns and releases its bolt.
function brakeForEastBolt(bridge, road) {
  const app = window.__qaApp, duel = app.duel, state = duel.state, world = state.arena.worldJob;
  const place = (actor, where, heading) => {
    const {s, lateral} = duel.course.nearest(where.x, where.z);
    const floor = duel.course.groundAt(s, lateral).y;
    Object.assign(actor, {s, lateral, prevS: s, prevLateral: lateral, groundHeight: floor,
      prevGroundHeight: floor, speedMph: 0, headingError: heading - duel.course.at(s).heading, airHeight: 0});
  };
  Object.assign(state, {onFoot: false, paused: false, status: 'racing', cpuDifficulty: 'easy', stageTimeSec: 12,
    opponents: [], opponentCount: 0});
  state.arena.participants = state.arena.participants.filter(actor => actor.id === 'player');
  Object.assign(world, bridge);
  delete world.riderFight;
  state.combat.projectiles = [];
  const step = world.job.steps[world.job.stepIndex];
  const {tx, tz} = step.bridgeAsh;
  world.night1.ledger.feud = 'Raiding';
  place(state, step.path.at(-1).position, Math.atan2(tx, tz));
  const dt = 1 / 60;
  duel.setInput({throttle: 0, brake: 0, steer: 0});
  duel.step(dt);
  const [shooter, rammer] = state.opponents;
  if (shooter?.roadRider?.weapon !== 'crossbow' || !rammer?.roadRider)
    throw Error('The East road needs its native crossbow rider and rammer');
  world.job = road.job;
  const heading = -4.008, start = {x: 3639.5, z: -74.3}, hornKmh = 95;
  const aheadX = Math.sin(heading), aheadZ = Math.cos(heading);
  for (const car of state.opponents) car.roadRider.approach = false;
  place(state, start, heading);
  state.speedMph = hornKmh / 1.609344;
  place(shooter, {x: start.x - aheadX * 6, z: start.z - aheadZ * 6}, heading);
  shooter.speedMph = state.speedMph;
  place(rammer, {x: start.x - aheadX * 120, z: start.z - aheadZ * 120}, heading);
  rammer.weaponsDisabledUntil = state.stageTimeSec + 10;
  state.combat.aiTimer = 0;
  state.combat.aiTurn = 0;
  const startedAt = state.stageTimeSec;
  let warnedAt, releaseAt, fired, releaseKmh;
  const unlisten = duel.onChange((_, event) => {
    if (event.night1RiderWarning?.kind === 'crossbow' && releaseAt === undefined) {
      warnedAt = state.stageTimeSec;
      releaseAt = event.night1RiderWarning.releaseAt;
    }
    if (event.weaponFired === 'crossbow' && event.actor === shooter && !fired) {
      fired = state.combat.projectiles.at(-1);
      releaseKmh = Math.abs(state.speedMph) * 1.609344;
    }
  });
  try {
    for (let tick = 0; tick < 240; tick++) {
      const now = state.stageTimeSec;
      const lane = duel.course.worldAt(state.s, state.lateral);
      const facing = lane.heading + (state.headingError || 0);
      const bend = heading - facing;
      const brake = releaseAt !== undefined && now >= warnedAt + 1 && now < releaseAt - 1e-9;
      duel.setInput({throttle: !brake && state.speedMph * 1.609344 < hornKmh ? 1 : 0,
        brake: Number(brake), steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(bend), Math.cos(bend)) * 2.8))});
      if (releaseAt !== undefined && releaseAt - now <= dt + 1e-9 && !fired && shooter.roadRider.attack) {
        // Keep the specimen's muzzle lined up so the trajectory is the one that crosses the car.
        const {aim} = shooter.roadRider.attack;
        const dx = aim.x - lane.x, dz = aim.z - lane.z;
        const line = Math.hypot(dx, dz) > 6 ? Math.atan2(dx, dz) : heading;
        place(shooter, {x: lane.x - Math.sin(line) * 5.5, z: lane.z - Math.cos(line) * 5.5}, line);
      }
      duel.step(dt);
      if (fired && state.stageTimeSec >= releaseAt + .25) break;
    }
  } finally {
    unlisten();
  }
  if (!(fired?.night1Overflight && releaseKmh < hornKmh / 2 &&
    Math.abs(releaseAt - warnedAt - 2) < .001 &&
    !state.combat.projectiles.includes(fired)))
    throw Error('The native bolt did not warn, overfly and land: ' +
      JSON.stringify({startedAt, warnedAt, releaseAt, releaseKmh, flight: fired?.night1Overflight,
        shooter: shooter.roadRider, checkpoint: world.checkpointRoad?.id}));
  app.inspectionCamera = null;
  app.cameraMode = 'chase';
  app.onFrame?.(state);
  for (let frame = 0; frame < 15; frame++) window.__render.renderFrame();
  return {releaseKmh, delay: state.stageTimeSec - releaseAt,
    line: document.querySelector('.world-hud-line span')?.textContent};
}

export async function run(context) {
  const oven = NIGHT_1_SITES.oven.position;
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices&harness=story-talk');
  await context.waitFor('!!window.__qaApp?.visualReady && !!window.__render', 'memory-only menu', 90000);
  const definition = night1Job(29);
  const first = definition.steps.find(step => step.id === 'dot-oven');
  definition.steps = [{...first, carStart: {x: oven.x + 12, z: oven.z - 10, heading: 0},
    footStart: {x: oven.x, z: oven.z - 4.7, heading: 0}}, ...definition.steps.filter(step => step !== first)];
  await call(context, definition => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
    const app = window.__qaApp;
    app.profile = {...app.profile, wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}};
    app._saveProfile();
    document.querySelector('#wasteland-visit').click();
  });
  await context.waitFor('window.__qaApp.isYardHomeActive() && window.__qaApp.visualReady', 'the yard arrival', 60000);
  await call(context, definition => {
    const app = window.__qaApp;
    if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: definition})) throw Error('Night 1 look failed to start');
    const style = document.createElement('style');
    style.textContent = '.qa-temporary-saves, body > details { display: none !important }'; document.head.append(style);
  }, definition);
  await context.waitFor('window.__qaApp.visualReady && !!window.__render.scene.getObjectByName("Carry it in")', 'the Night 1 scene', 90000);
  await call(context, () => window.__qaApp.stop());
  const snapshots = [];
  for (const quality of ['performance', 'high']) {
    await call(context, quality => { window.__qaApp.setGraphicsQuality(quality); }, quality);
    await context.waitFor('window.__qaApp.visualReady', quality + ' drawing ready', 90000);
    async function shot(name, world, feet, pitch = -.18, inspection = null, footMode = 'first-person') {
      await call(context, (world, feet, pitch, inspection, footMode) => {
        const app = window.__qaApp, s = app.duel.state;
        document.querySelector('#night-one-page-specimen')?.remove();
        Object.assign(s.arena.worldJob, world);
        s.onFoot = !!feet; s.paused = false; s.status = 'racing'; s.stageTimeSec = 12;
        if (feet) {
          Object.assign(s.fighter, feet, {groundY: feet.y, yaw: feet.heading ?? 0, pitch, speed: 0, knockedDown: false});
          const near = app.duel.course.nearest(feet.x, feet.z);
          Object.assign(s.fighter, {s: near.s, lateral: near.lateral});
        }
        const at = feet ?? world.specimenCar ?? world.storyPeople[0].position;
        const car = world.specimenCar ?? {x: at.x + 10, z: at.z - 10};
        const near = app.duel.course.nearest(car.x, car.z);
        Object.assign(s, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral, speedMph: 0});
        if (world.job.steps[world.job.stepIndex]?.escape) {
          s.opponents = []; s.opponentCount = 0;
          s.arena.participants = s.arena.participants.filter(p => p.id === 'player');
          delete s.arena.worldJob.riderFight;
          app.duel.step(1 / 60);
          if (s.opponents.length !== 4) throw Error('The bridge needs four native riders');
        }
        if (world.job.steps[world.job.stepIndex]?.scavengers) {
          const job = s.arena.worldJob;
          job.spawnedWaveKeys = [];
          job.waveZones = {};
          job.actors = [];
          s.raids = {zones: [], shots: 0};
          s.combat.raiderFlights = [];
          app.duel.step(1 / 60);
          if (s.raids.zones.find(zone => zone.night1Scavengers)?.raiders.length !== 3)
            throw Error('The door specimen needs the three native Boneyard scavengers');
        }
        app.inspectionCamera = inspection; app.setFootCamera(footMode);
        app.onFrame?.(s);
        document.querySelector('[data-world-map-close]')?.click();
        window.__render.renderFrame();
      }, world, feet, pitch, inspection, footMode);
      try { await context.waitFor(`(() => {
        window.__render.renderFrame();
        const scene = window.__render.scene;
        const look = scene.getObjectByName('Carry it in');
        const people = scene.getObjectByName('Wasteland story people');
        if (look?.userData.loadError || people?.userData.loadError) throw Error(look?.userData.loadError || people?.userData.loadError);
        return look?.userData.assetStatus === 'ready' &&
          ${feet && ['dot-oven', 'walk-hearth', 'walk-bridge-home', 'light-gate'].includes(world.job.steps[world.job.stepIndex].id)
            ? footMode === 'overhead' ? "scene.getObjectByName('Night 1 overhead carried tool')?.visible" : "scene.getObjectByName('First-person hands and gear')?.userData.assetStatus === 'ready'"
            : world.storyPeople.some(person => person.id === 'clinker') ? "!!scene.getObjectByName('story-person-clinker')" : 'true'};
      })()`, name + ' assets', 90000); } catch (error) {
        await context.screenshot(quality + '-' + name + '-failed');
        const state = await call(context, () => ({
          gear: window.__render.scene.getObjectByName('First-person hands and gear')?.userData,
          oven: window.__render.scene.getObjectByName('Carry it in')?.children.map(node => node.name),
          ready: window.__qaApp.visualReady, onFoot: window.__qaApp.duel.state.onFoot,
        }));
        throw Error(error.message + ': ' + JSON.stringify(state));
      }
      await call(context, async frames => {
        for (let i = 0; i < frames; i++) { window.__render.renderFrame({presentationSeconds: 12 + i / 60}); await new Promise(requestAnimationFrame); }
      }, name === 'auntie-hearth-night' ? 255 : 45);
      await context.waitFor(`window.__qaApp.visualReady && document.querySelector('#view3d')?.dataset.warmupStatus === 'ready'`,
        quality + ' result background drawn', 90000);
      await call(context, () => {
        window.__qaApp.onFrame?.(window.__qaApp.duel.state);
        window.__render.renderFrame();
      });
      await context.screenshot(quality + '-' + name);
    }
    async function auntieViews(handoff) {
      const dayCamera = await call(context, () => {
        const {scene, camera} = window.__render;
        const auntie = scene.getObjectByName('Auntie Solder in Tin Town');
        const at = auntie.getWorldPosition(camera.position.clone());
        return {position:[at.x+.8,at.y+1.5,at.z+3],target:[at.x,at.y+1.05,at.z]};
      });
      const townByDay = {...handoff, night1:null, storyPeople:[]};
      await shot('auntie-gate-day', townByDay, null, -.18, dayCamera);
      await call(context, () => {
        if (!window.__render.scene.getObjectByName('Auntie Solder in Tin Town').visible)
          throw Error('The actual standing resident must be visible in the daylight picture');
      });
      const hearth = specimen('hearth', NIGHT_1_SITES.hearth.position);
      hearth.night1.night = true;
      await shot('auntie-hearth-night', hearth, null);
    }
    async function clinkerViews(car) {
      const taking = specimen('bridge-lost', car);
      await shot('clinker-taking', taking, null);
      // Pull back along the talk camera's own bearing to include both boots and the coat hem.
      const fullBody = await call(context, () => {
        const {scene, camera} = window.__render;
        const actor = scene.getObjectByName('story-person-clinker');
        const target = actor.getWorldPosition(camera.position.clone());
        target.y += .93;
        const bearing = camera.position.clone().sub(target);
        bearing.y = 0;
        const position = bearing.normalize().multiplyScalar(5.6).add(target);
        position.y += .20;
        return {position:{x:position.x,y:position.y,z:position.z}, target:{x:target.x,y:target.y,z:target.z}, fov:48};
      });
      // A chapter camera takes precedence over the general inspection camera during a spoken line.
      taking.night1.camera = fullBody;
      await shot('clinker-coat-and-boots', taking, null);
      const bodyBounds = await call(context, () => {
        const {camera, scene} = window.__render;
        const skin = scene.getObjectByName('story-person-clinker').getObjectByProperty('isSkinnedMesh', true);
        const point = camera.position.clone();
        let bottom = Infinity, top = -Infinity;
        for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
          skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld).project(camera);
          bottom = Math.min(bottom, point.y);
          top = Math.max(top, point.y);
        }
        if (bottom < -.98 || top > .98 || top - bottom < .5) throw Error('Bridge coat and boots must fit in the picture');
        return {bottom, top};
      });
      snapshots.push({quality, name:'clinker-coat-and-boots', ...bodyBounds});
    }
    if (process.env.PEOPLE_LIGHT === '1') {
      await shot('dot-close', specimen('dot'), null);
      const handoff = specimen('walk-hearth', NIGHT_1_SITES.home.position);
      await shot('gate-hearth-handoff', handoff, null);
      await auntieViews(handoff);
      await clinkerViews({...NIGHT_1_SITES.bridge.position, heading:-.7});
      continue;
    }
    for (const id of ['note', 'gate', 'dot']) await shot(id + '-close', specimen(id), null);
    const dotClearance = await call(context, () => {
      const {renderer, scene, camera} = window.__render;
      const actor = scene.getObjectByName('story-person-dot');
      const speech = document.querySelector('.story-speech');
      if (!actor || !speech?.checkVisibility()) throw Error('Dot and her speech plate must both be visible');
      const skin = actor.getObjectByProperty('isSkinnedMesh', true);
      const rect = renderer.domElement.getBoundingClientRect();
      const point = camera.position.clone();
      let top = Infinity;
      for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
        skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld).project(camera);
        top = Math.min(top, rect.top + (1 - point.y) * .5 * rect.height);
      }
      return top - speech.getBoundingClientRect().bottom;
    });
    if (dotClearance <= 0) throw Error('The plate overlaps her scarf by ' + (-dotClearance) + ' px');
    snapshots.push({quality, name:'dot-close', scarfClearancePx:dotClearance});
    for (const held of [true, false]) {
      const world = specimen('close', null, held);
      await shot(held ? 'waking-gate-held' : 'waking-gate-dark', world, NIGHT_1_SITES.hearth.position);
      await call(context, words => {
        const line = document.querySelector('.story-words');
        if (!line?.checkVisibility() || line.textContent !== words) throw Error('Missing waking line: ' + words);
      }, world.job.stepState.screen.line.words);
    }
    const gateOptions = specimen('gate');
    const gateStep = gateOptions.job.steps[gateOptions.job.stepIndex];
    let gateTalk = startTalk(gateStep.scene);
    while (gateTalk.phase !== 'options') gateTalk = actOnTalk(gateStep.scene, gateTalk, {type: 'advance'}).state;
    gateOptions.job.stepState = {talk: gateTalk, screen: talkScreen(gateStep.scene, gateTalk)};
    await shot('gate-options-labelled', gateOptions, null);
    const choices = await call(context, () => {
      const root = document.querySelector('.story-talk');
      const headings = [...root.querySelectorAll('.story-option-heading')].map(node => node.textContent);
      const roads = [...root.querySelectorAll('.story-option-say')];
      if (headings.join('|') !== 'Ask Cinder|Choose your road' || roads.length !== 3 || roads.some(node => !node.querySelector('.story-option-detail')))
        throw Error('Gate questions and decisions need headings and play details');
      const box = root.querySelector('.story-options').getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) throw Error('Road choices leave the screen');
      return {headings, roads: roads.map(node => node.textContent)};
    });
    snapshots.push({quality, name: 'gate-options-labelled', choices});
    const handoff = specimen('walk-hearth', NIGHT_1_SITES.home.position);
    await shot('gate-hearth-handoff', handoff, null);
    await call(context, () => {
      const prompt = document.querySelector('.world-hud-prompt');
      if (!prompt.checkVisibility() || !prompt.textContent.includes('Stop and hold F') || parseFloat(getComputedStyle(prompt).fontSize) < 20)
        throw Error('The gate must show the large exit instruction');
      const line = document.querySelector('.world-hud-line');
      if (!line.textContent.includes('You are at Tin Town.')) throw Error('The top line must confirm arrival');
      const mirror = document.querySelector('.rear-view-frame');
      if (mirror?.checkVisibility() && prompt.getBoundingClientRect().top < mirror.getBoundingClientRect().bottom)
        throw Error('The handoff overlaps the mirror');
      if (!document.querySelector('.world-hud-map').hidden) throw Error('The map covers the hearth handoff');
    });
    await auntieViews(handoff);
    const road = specimen('wash-home');
    const fire = road.job.steps[road.job.stepIndex].braziers[0].position;
    road.specimenCar = {...fire, x: fire.x + 10};
    await shot('brazier-stop-pot-on-car', road, {...fire, x: fire.x + 6, heading: Math.PI / 2});
    await call(context, () => {
      const scene = window.__render.scene;
      if (!scene.getObjectByName("Cinder's ember pot")?.visible) throw Error('The pot must stay on the parked car');
      if (!scene.getObjectByName('Night 1 brazier stop circle')?.visible) throw Error('The nearby brazier needs a fixed stop circle');
    });
    await shot('dot-diner-closed', specimen('wash-home', NIGHT_1_SITES.diner.position), null);
    await shot('dot-oven-road-side', specimen('dot-oven'),
      {...oven, z: oven.z - 5, heading: 0});
    const routes = specimen('dot-oven');
    routes.night2 = {routes: [{name: 'Through the alleys', point: {...oven, x: oven.x + 7}, metres: 7},
      {name: 'Round by the gate', point: {...oven, z: oven.z + 15}, metres: 15}], holstered: true, props: {}};
    await shot('night-2-route-lines', routes, {...oven, z: oven.z - 5, heading: 0});
    const routeBounds = await call(context, () => {
      const rows = [...document.querySelectorAll('.combat-foot-town')].map(node => {
        const rect = node.getBoundingClientRect();
        return {left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, visible: node.checkVisibility(), text: node.textContent};
      });
      return {rows, width: innerWidth, height: innerHeight};
    });
    // FOOT-BOXES-ASIDE (Kyle, 7 December 2026): the route lines stand in the way column at the right edge, clear of the
    // middle half of the view, one under the other.
    const {width, height} = routeBounds;
    const inMiddle = row => row.left < width * .75 && row.right > width * .25 && row.top < height * .75 && row.bottom > height * .25;
    if (routeBounds.rows.some(row => !row.visible || inMiddle(row) || row.right > width || row.left < width / 2) ||
        routeBounds.rows[0].bottom > routeBounds.rows[1].top) throw Error('Night 2 route lines overlap or stand in the middle of the view');
    snapshots.push({quality, name: 'night-2-route-lines', routeBounds});
    const wreck = specimen('bone-home');
    wreck.night1.route = 'boneyard';
    wreck.night1.wreckSheet = {progress: 0, hit: false};
    wreck.night1.night = true;
    wreck.night1.evening = 1;
    const passage = wreck.job.steps[wreck.job.stepIndex].scavengers;
    const {dragSeconds} = NIGHT_1_ROAD_RISK.boneyard;
    const door = night1SheetPosition(passage, 1 / (60 * dragSeconds));
    const eye = {x: door.x - passage.tx * 40, z: door.z - passage.tz * 40};
    wreck.specimenCar = {x: eye.x - passage.tx * 8, z: eye.z - passage.tz * 8};
    const doorShot = 'boneyard-door-from-forty-metres';
    await shot(doorShot, wreck, null, -.18,
      {position: [eye.x, passage.y + 2.6, eye.z], target: [door.x, passage.y + .75, door.z]});
    const {figureId, ...specimenDetails} = await call(context, eye => {
      const state = window.__qaApp.duel.state, scene = window.__render.scene;
      const carrier = state.raids.zones.find(zone => zone.night1Scavengers).raiders[0];
      // Several crew models share roster slot names. Match the visible render
      // node at the native carrier's position so hidden pool nodes never count.
      const fighters = scene.getObjectByName('Rigged on-foot fighters');
      const figure = fighters.children.find(node => node.visible && node.name.startsWith('rigged-fighter-') &&
        Math.hypot(carrier.x - node.position.x, carrier.z - node.position.z) < .1);
      if (!figure) throw Error(carrier.id + ' needs a visible fighter at its simulation position');
      const door = scene.getObjectByName('Night 1 Boneyard door skin');
      return {carrier: carrier.id, figureId: figure.uuid,
        distance: Math.hypot(door.parent.position.x - eye.x, door.parent.position.z - eye.z),
        opaque: !door.material.transparent && door.material.opacity === 1 && door.material.depthWrite};
    }, eye);
    const doorSeen = await call(context, drawnPixels, 'Night 1 Boneyard door');
    const carrierSeen = await call(context, drawnPixels, specimenDetails.carrier, figureId);
    const doorPixels = doorSeen.count - doorSeen.noise, carrierPixels = carrierSeen.count - carrierSeen.noise;
    if (!specimenDetails.opaque || Math.abs(specimenDetails.distance - 40) > .05 ||
      !doorSeen.visible || !carrierSeen.visible || carrierPixels <= 0 || doorPixels < carrierPixels)
      throw Error('The opaque door at 40 m must draw at least as many pixels as the native carrier beside it: ' +
        JSON.stringify({specimenDetails, doorPixels, carrierPixels}));
    snapshots.push({quality, name: doorShot, ...specimenDetails, doorSeen, carrierSeen, doorPixels, carrierPixels});
    await call(context, () => { window.__qaApp.duel.state.raids.zones = []; });
    const car = {...NIGHT_1_SITES.bridge.position, heading: -.7};
    await call(context, () => { window.__qaApp.duel.state.arena.worldJob.night2 = null; });
    await clinkerViews(car);
    const walking = specimen('walk-bridge-home', car);
    walking.night1.pot = {...walking.night1.pot, lumps: 1};
    walking.night1.carUnavailable = true;
    await shot('bridge-walk-pot', walking, {...car, x: car.x + 3}, -.25);
    await shot('bridge-walk-pot-overhead', walking, {...car, x: car.x + 3}, -.25, null, 'overhead');
    // NIGHT-1-BRIDGE-LOOK: the deck in the warning second and in the fall, and an ash bank, each proved to be on the
    // screen (the first warning patch passed every check and was never seen: it lay under the drawn planks). The eye
    // is a driver's, 2.6 m above the deck and looking along it.
    const deckView = async (name, elapsed, object, least, place) => {
      const world = specimen('cross-bridge', car), step = world.job.steps[world.job.stepIndex], plan = step.bridgeAsh;
      const gap = plan.gaps[Math.floor(elapsed / 2) % plan.gaps.length];
      const to = place?.(step) ?? gap, back = place ? 24 : gap.halfLength + 14;
      const eye = {x: to.x - plan.tx * back, z: to.z - plan.tz * back};
      world.specimenCar = {x: eye.x - plan.tx * 12, z: eye.z - plan.tz * 12};
      world.job.stepState = {...world.job.stepState, bridgeAsh: {started: true, elapsed}};
      // No riders left over from the break-out specimen of the quality before.
      await call(context, () => {
        const s = window.__qaApp.duel.state;
        s.opponents = []; s.opponentCount = 0;
        s.arena.participants = s.arena.participants.filter(p => p.id === 'player');
        delete s.arena.worldJob.riderFight;
      });
      await shot(name, world, null, -.18, {position: [eye.x, car.y + 2.6, eye.z], target: [to.x, car.y + 1.2, to.z]});
      const seen = await call(context, drawnPixels, object);
      if (!seen.visible || seen.count - seen.noise < least)
        throw Error(`${name}: "${object}" changes ${seen.count} pixels of the picture (${seen.noise} by chance); at least ${least} are needed`);
      snapshots.push({quality, name, seen});
    };
    await deckView('bridge-ash-warning', 2.7, 'Night 1 ash warning on the deck', 12000);
    await deckView('bridge-ash-fall', 3.5, 'Ash falling under the Girder Bridge', 80000);
    await deckView('bridge-ash-bank', 0.2, 'Night 1 ash banks', 4000, step => step.barriers[1].position);
    // NIGHT-1-WASH-LOOK: the Wash's soft sand from the chase camera, driving down the road toward it, 150 m and 100 m
    // from its middle. From farther back the gorge's near bank hides the river bed; the top line names the sand there.
    // The count is of the chase camera's own pass, so the mirror does not add to it.
    const washView = async back => {
      const world = specimen('wash-road'), sand = world.job.steps[world.job.stepIndex].washDanger.sand;
      const from = {x: 2001, z: 1199}, run = Math.hypot(sand.x - from.x, sand.z - from.z);
      const tx = (sand.x - from.x) / run, tz = (sand.z - from.z) / run;
      const name = 'wash-sand-from-' + back + '-metres';
      await call(context, (world, at, heading) => {
        const app = window.__qaApp, duel = app.duel, s = duel.state;
        document.querySelector('#night-one-page-specimen')?.remove();
        s.opponents = []; s.opponentCount = 0;
        s.arena.participants = s.arena.participants.filter(p => p.id === 'player');
        delete s.arena.worldJob.riderFight;
        Object.assign(s.arena.worldJob, world);
        s.onFoot = false; s.paused = false; s.status = 'racing'; s.stageTimeSec = 12;
        const {s: along, lateral} = duel.course.nearest(at.x, at.z), floor = duel.course.groundAt(along, lateral).y;
        Object.assign(s, {s: along, lateral, prevS: along, prevLateral: lateral, groundHeight: floor, prevGroundHeight: floor,
          speedMph: 0, headingError: heading - duel.course.at(along).heading, airHeight: 0});
        app.inspectionCamera = null; app.cameraMode = 'chase';
        app.onFrame?.(s);
        document.querySelector('[data-world-map-close]')?.click();
      }, world, {x: sand.x - tx * back, z: sand.z - tz * back}, Math.atan2(tx, tz));
      // The road and the gorge are built a piece a frame as the car nears them.
      for (let frames = 0; frames < 45; frames += 9) await call(context, async frames => {
        for (let i = frames; i < frames + 9; i++) {
          window.__qaApp.onFrame?.(window.__qaApp.duel.state);
          window.__render.renderFrame({presentationSeconds: 12 + i / 60});
          await new Promise(requestAnimationFrame);
        }
      }, frames);
      await context.waitFor('window.__qaApp.visualReady', name + ' drawn', 90000);
      await call(context, () => { window.__qaApp.onFrame?.(window.__qaApp.duel.state); window.__render.renderFrame(); });
      await context.screenshot(quality + '-' + name);
      const seen = await call(context, drawnPixels, 'Night 1 Wash soft sand', null, true);
      const least = back > 120 ? 4000 : 25000;
      if (!seen.visible || seen.count - seen.noise < least)
        throw Error(`${name}: the Wash's soft sand changes ${seen.count} pixels of the chase camera's picture ` +
          `(${seen.noise} by chance); at least ${least} are needed`);
      snapshots.push({quality, name, seen});
    };
    await washView(150);
    await washView(100);
    await shot('bridge-four-riders', specimen('escape-bridge', car), null, -.18,
      {position: [car.x + 35, car.y + 25, car.z + 30], target: [car.x, car.y, car.z]});
    await shot('clinker-surround', specimen('surround', car), null);
    const ledger = structuredClone(specimen('dot-oven').night1.ledger);
    ledger.stocks.embers = 3; ledger.marks = ['held-town-gate', 'dot-oven-lit'];
    ledger.encounters = {cinder: 'She gave you the last of the Everburn\'s fire.', dot: 'You met at Dot\'s Diner.', moss: 'Bess will be ready to go when you are.'};
    const markup = night2DawnMarkup({page: night1Page(ledger)}, String);
    const before = await call(context, () => ({
      state: JSON.stringify(window.__qaApp.duel.state),
      plates: [...document.querySelectorAll('.story-talk .story-speech')].filter(node => node.checkVisibility()).length,
    }));
    if (!before.plates) throw Error('The result specimen needs a visible talk plate underneath');
    await call(context, markup => {
      const host = document.createElement('div'); host.id = 'night-one-page-specimen';
      Object.assign(host.style, {position: 'fixed', inset: '0', zIndex: 100}); host.innerHTML = markup;
      document.body.append(host);
    }, markup);
    const visiblePlates = await call(context, () =>
      [...document.querySelectorAll('.story-talk .story-speech')].filter(node => node.checkVisibility()).length);
    if (visiblePlates) throw Error('A talk plate is visible while the Night 1 result shows');
    await context.screenshot(quality + '-result');
    const fits = await call(context, () => {
      const panel = document.querySelector('.night-one-dawn .story-ledger'), rect = panel.getBoundingClientRect();
      return {width: innerWidth, height: innerHeight, top: rect.top, bottom: rect.bottom, scroll: panel.scrollHeight > panel.clientHeight,
        text: panel.innerText};
    });
    if (fits.top < 0 || fits.bottom > fits.height || / gas|Bess/.test(fits.text)) throw Error('Night 1 page shows unrevealed text or leaves the viewport');
    const after = await call(context, () => {
      document.querySelector('#night-one-page-specimen').remove();
      return {state: JSON.stringify(window.__qaApp.duel.state),
        plates: [...document.querySelectorAll('.story-talk .story-speech')].filter(node => node.checkVisibility()).length};
    });
    if (after.plates !== before.plates || after.state !== before.state)
      throw Error('Showing and closing the Night 1 result changed the conversation or game state');
    snapshots.push({quality, name: 'result', fits, visiblePlates, restoredPlates: after.plates, stateUnchanged: true});

    const brake = await call(context, brakeForEastBolt, specimen('cross-bridge', null, undefined, 3), specimen('east-home', null, undefined, 3));
    const trail = await call(context, drawnPixels, 'Night 1 brake bolt trail', null, true);
    if (!trail.visible || trail.count <= trail.noise + 10 ||
        brake.line !== 'You braked in time and the bolt went over the car.')
      throw Error(quality + ' chase camera did not show the braked bolt: ' + JSON.stringify({brake, trail}));
    snapshots.push({quality, name: 'east-braked-bolt', ...brake, trail});
    await context.screenshot(quality + '-east-braked-bolt');
  }
  await writeFile(join(context.outputDir, 'night-1-look.json'), JSON.stringify(snapshots, null, 2));
}
