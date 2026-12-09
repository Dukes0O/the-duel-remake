// RACE-RAIDERS-FLY: one memory-only look run, using native car contacts and
// the Night 2 fleeing-crew path. No effect state is manufactured by the view.
import {night2Job} from '../../src/world/jobs/night-2.js';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

function prepare() {
  if (!window.name.startsWith('__duel_qa_tab_v2:') ||
      !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value) throw Error('Memory-only saves required');
  const app = window.__qaApp;
  app.stop(); app.audio.setMuted(true); app.setGraphicsQuality('high');
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
  app._saveProfile();
  document.head.insertAdjacentHTML('beforeend', '<style>details,#race-hud,#modal-layer,.combat-opponent-marker,.rear-view-frame,.combat-slot-bar,.race-callout,.combat-fight-subtitle{display:none!important}</style>');
  window.__flightLook = {};
}

function race(look, fireworks) {
  const app = window.__qaApp;
  app.startCampaign({mode: 'wasteland', startStage: 0, seed: 1989, opponentCount: 1});
  app.stop();
  const duel = app.duel, state = duel.state;
  duel.course.def = {...duel.course.def, lightPath: {axis: 'race-progress', keyframes: [{at: 0, look}]}};
  const actor = state.raids.zones[fireworks ? 2 : 0].raiders[fireworks ? 1 : 0];
  if (fireworks) actor.weapon = 'rpg'; // Look fixture: an armed rocket carrier.
  Object.assign(state, {status: 'racing', countdown: 0, paused: false, traffic: [], opponents: [],
    s: actor.s - 3, prevS: actor.s - 3, lateral: actor.lateral, prevLateral: actor.lateral,
    speedMph: 60 / 1.609344, headingError: 0, pushVelocity: 0});
  state.combat.aiTimer = state.combat.pickupTimer = Infinity;
  duel.setInput({throttle: 0, brake: 0, steer: 0});
  for (let n = 0; n < 180 && !actor.launch; n++) duel.step(1 / 120);
  if (!actor.launch || actor.launch.fireworks !== fireworks) throw Error('Native race contact did not produce the seeded ending');
  state.speedMph = 0; state.s = state.prevS = 0;
  window.__flightLook.flight = actor.launch;
  window.__flightLook.actor = actor;
  window.__flightLook.age = actor.launch.age;
  app.onFrame?.(state);
}

function night(job) {
  const app = window.__qaApp, duel = app.duel;
  app.returnToMenu();
  if (!app.visitWasteland({arrived: true})) throw Error('Memory-only yard entry failed');
  if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}))
    throw Error('Night 2 review fight did not start');
  app.stop();
  const state = duel.state, world = state.arena.worldJob;
  world.night2.night = true;
  Object.assign(state, {status: 'racing', countdown: 0, paused: false});
  state.opponents[0].combatWrecking = true;
  duel.setInput({throttle: 0, brake: 0, steer: 0});
  for (let n = 0; n < 3; n++) duel.step(1 / 120);
  const actor = world.actors.find(row => row.riderCrew);
  if (!actor) throw Error('Native wreck did not release a fleeing crew');
  // ASH-RIDERS-CLIMB-OUT: the crew climb out of their seats first. The car meets the man once he has stepped down and
  // stands as far from his wreck as the crew used to appear (1.7 m), not while he is still inside it.
  const wreck = actor.leaving?.pose;
  duel.setInput({throttle: 0, brake: 0, steer: 0});
  for (let n = 0; n < 600 && wreck && (actor.leaving || Math.hypot(actor.x - wreck.x, actor.z - wreck.z) < 1.7); n++)
    duel.step(1 / 120);
  if (actor.leaving) throw Error('The crew did not climb out of the wreck');
  actor.weapon = 'rpg';
  const at = duel.course.nearest(actor.x, actor.z);
  Object.assign(state, {s: at.s, prevS: at.s, lateral: at.lateral, prevLateral: at.lateral,
    groundHeight: actor.y, prevGroundHeight: actor.y, speedMph: 60 / 1.609344,
    headingError: 0, pushVelocity: 0, airHeight: 0});
  for (let n = 0; n < 12 && !actor.launch; n++) duel.step(1 / 120);
  if (!actor.launch?.fireworks || !actor.launch.night) throw Error('Night 2 run-over did not launch its seeded night shell');
  state.speedMph = 0;
  window.__flightLook.flight = actor.launch;
  window.__flightLook.actor = actor;
  window.__flightLook.age = actor.launch.age;
  window.__flightLook.nightReadyAt = performance.now() + 4500;
  app.onFrame?.(state);
}

function frame(age, shell = false) {
  const app = window.__qaApp, duel = app.duel, review = window.__flightLook, flight = review.flight;
  for (let n = 0; review.age + 1e-6 < age && n < 1000; n++) {
    const dt = Math.min(1 / 120, age - review.age);
    duel.step(dt); review.age += dt;
  }
  if (Math.abs(review.age - age) > .02) throw Error('Simulation stopped before the requested frame');
  const burst = [...duel.state.combat.bursts].reverse().find(row => row.kind === 'raider-fireworks');
  const at = shell ? burst : flight.figure;
  if (!at || shell && !flight.hidden) throw Error('Missing native shell or visible raider after shell');
  const distance = shell ? 20 : 16;
  app.inspectionCamera = {position: [at.x + distance, at.y + (shell ? 6 : 4), at.z + distance * .65],
    target: [at.x, at.y + 1, at.z]};
  app.onFrame?.(duel.state);
  const before = JSON.stringify({flight, scoring: duel.state.combat.scoring});
  for (let n = 0; n < 4; n++) window.__render.renderFrame();
  if (JSON.stringify({flight, scoring: duel.state.combat.scoring}) !== before) throw Error('Drawing changed the simulation');
  return {age: review.age, fireworks: flight.fireworks, night: flight.night, shells: flight.fired,
    horizontalMetres: Math.hypot(flight.figure.x - flight.x, flight.figure.z - flight.z),
    heightMetres: flight.figure.y - flight.y};
}

export async function run(context) {
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,scablands-runs,road-riders,scablands-realism');
  await context.waitFor('!!window.__qaApp && !!window.__render && window.__qaApp.visualReady === true', 'flight review app', 60000);
  await context.evaluate(`(${prepare})()`);
  const shots = [];
  for (const look of ['day', 'dusk']) {
    await context.evaluate(`(${race})(${JSON.stringify(look)}, false)`);
    await context.waitFor('window.__qaApp.visualReady === true', 'race figure assets', 60000);
    for (const [index, age] of [.22, 1.3, 2.35].entries()) {
      const detail = await context.evaluate(`(${frame})(${age})`);
      const name = `${look}-arc-${index + 1}`;
      shots.push({name, ...detail}); await context.screenshot(name);
    }
    await context.evaluate(`(${race})(${JSON.stringify(look)}, true)`);
    await context.waitFor('window.__qaApp.visualReady === true', 'rocket figure assets', 60000);
    const detail = await context.evaluate(`(${frame})(1.64, true)`);
    const name = `${look}-fireworks`;
    shots.push({name, ...detail}); await context.screenshot(name);
  }
  const job = night2Job(1989, {washFight: true});
  job.steps = [job.steps.find(step => step.id === 'wash-fight'),
    {id: 'review-hold', kind: 'reach', place: {position: {x: 0, z: 0}}, radius: 1}];
  await context.evaluate(`(${night})(${JSON.stringify(job)})`);
  await context.waitFor('window.__qaApp.visualReady === true && performance.now() > window.__flightLook.nightReadyAt',
    'Scablands flight assets and native night transition', 60000);
  for (const [index, age] of [.8, 2.08, 2.46, 2.84].entries()) {
    const detail = await context.evaluate(`(${frame})(${age}, ${index > 0})`);
    const name = index === 0 ? 'night-flight' : `night-shell-${index}`;
    shots.push({name, ...detail}); await context.screenshot(name);
  }
  await writeFile(join(context.outputDir, 'shots.json'), JSON.stringify(shots, null, 2));
  console.log('Native race/day/dusk and Night 2 run-over: 12 frames, seeded endings, read-only drawing, memory-only saves.');
}
