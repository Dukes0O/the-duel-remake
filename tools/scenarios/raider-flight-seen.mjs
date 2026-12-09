// RAIDER-FLIGHT-SEEN: the look from the driver's seat. The car keeps its speed and heading, the
// game's own chase camera draws every frame, and nothing is hidden. Memory-only saves.
import {night2Job} from '../../src/world/jobs/night-2.js';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const KMH = 60;

function prepare() {
  if (!window.name.startsWith('__duel_qa_tab_v2:') ||
      !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value) throw Error('Memory-only saves required');
  const app = window.__qaApp;
  app.stop(); app.audio.setMuted(true); app.setGraphicsQuality('high');
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
  app._saveProfile();
  window.__seenLook = {};
}

// Drive into each camp raider in turn until one gives the wanted ending. The ending is the
// raider's own seeded draw; only the weapon is a fixture.
function race(look, want, kmh) {
  const app = window.__qaApp;
  for (let zone = 0; zone < 3; zone++) for (let index = 0; index < 4; index++) {
    app.startCampaign({mode: 'wasteland', startStage: 0, seed: 1989, opponentCount: 1});
    app.stop();
    const duel = app.duel, state = duel.state;
    duel.course.def = {...duel.course.def, lightPath: {axis: 'race-progress', keyframes: [{at: 0, look}]}};
    const actor = state.raids.zones[zone]?.raiders[index];
    if (!actor) continue;
    actor.weapon = want.rocket ? 'rpg' : 'crossbow';
    Object.assign(state, {status: 'racing', countdown: 0, paused: false, traffic: [], opponents: [],
      s: actor.s - 3, prevS: actor.s - 3, lateral: actor.lateral, prevLateral: actor.lateral,
      speedMph: kmh / 1.609344, headingError: 0, pushVelocity: 0});
    state.combat.aiTimer = state.combat.pickupTimer = Infinity;
    duel.setInput({throttle: 1, brake: 0, steer: 0});
    for (let n = 0; n < 180 && !actor.launch; n++) duel.step(1 / 120);
    if (!actor.launch || actor.launch.fireworks !== want.fireworks) continue;
    if (!actor.launch.seen) throw Error('The switch raider-flight-seen is not on in this page');
    Object.assign(window.__seenLook, {flight: actor.launch, age: actor.launch.age, kmh, burstAge: null});
    app.onFrame?.(state);
    return {zone, index};
  }
  throw Error('No camp raider gave the wanted ending: ' + JSON.stringify(want));
}

function night(job, rocket, kmh) {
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
  duel.setInput({throttle: 1, brake: 0, steer: 0});
  for (let n = 0; n < 3; n++) duel.step(1 / 120);
  const crews = world.actors.filter(row => row.riderCrew);
  if (!crews.length) throw Error('Native wreck did not release a fleeing crew');
  const actor = crews[rocket ? 0 : crews.length - 1];
  // ASH-RIDERS-CLIMB-OUT: the crew climb out of their seats first. The car meets the man once he has stepped down and
  // stands as far from his wreck as the crew used to appear (1.7 m), not while he is still inside it.
  const wreck = actor.leaving?.pose;
  duel.setInput({throttle: 0, brake: 0, steer: 0});
  for (let n = 0; n < 600 && wreck && (actor.leaving || Math.hypot(actor.x - wreck.x, actor.z - wreck.z) < 1.7); n++)
    duel.step(1 / 120);
  if (actor.leaving) throw Error('The crew did not climb out of the wreck');
  duel.setInput({throttle: 1, brake: 0, steer: 0});
  actor.weapon = rocket ? 'rpg' : 'crossbow';
  const at = duel.course.nearest(actor.x, actor.z);
  Object.assign(state, {s: at.s, prevS: at.s, lateral: at.lateral, prevLateral: at.lateral,
    groundHeight: actor.y, prevGroundHeight: actor.y, speedMph: kmh / 1.609344,
    headingError: 0, pushVelocity: 0, airHeight: 0});
  for (let n = 0; n < 12 && !actor.launch; n++) duel.step(1 / 120);
  if (!actor.launch?.seen || !actor.launch.night) throw Error('Night 2 run-over did not launch a seen night flight');
  Object.assign(window.__seenLook, {flight: actor.launch, age: actor.launch.age, kmh, burstAge: null,
    nightReadyAt: performance.now() + 4500});
  app.onFrame?.(state);
  return {fireworks: actor.launch.fireworks, shells: actor.launch.shells.length};
}

// Advance the real simulation to an age after the hit, the car holding its speed, and draw with the
// game's own camera after every step so that the camera follows as it does in play.
function frame(age) {
  const app = window.__qaApp, duel = app.duel, review = window.__seenLook, flight = review.flight;
  for (let n = 0; review.age + 1e-6 < age && n < 2000; n++) {
    const dt = Math.min(1 / 60, age - review.age);
    duel.state.speedMph = review.kmh / 1.609344;
    duel.step(dt); review.age += dt;
    app.onFrame?.(duel.state);
    window.__render.renderFrame();
  }
  for (let n = 0; n < 3; n++) window.__render.renderFrame();
  const bursts = duel.state.combat.bursts;
  return {age: +review.age.toFixed(2), fireworks: flight.fireworks, night: flight.night,
    shellsFired: flight.fired, shells: flight.shells.length, figureHidden: !!flight.hidden,
    metresAlong: +Math.hypot(flight.figure.x - flight.x, flight.figure.z - flight.z).toFixed(1),
    height: +(flight.figure.airHeight ?? 0).toFixed(1), duration: +flight.duration.toFixed(2),
    liveFireworks: bursts.filter(row => row.kind === 'raider-fireworks').length,
    liveDust: bursts.filter(row => row.kind === 'raider-dust').length};
}

export async function run(context) {
  await context.navigate('/tools/menu-check.html?flags=raider-flight-seen,hidden-road,story-choices,scablands-runs,road-riders,scablands-realism');
  await context.waitFor('!!window.__qaApp && !!window.__render && window.__qaApp.visualReady === true', 'flight review app', 60000);
  await context.evaluate(`(${prepare})()`);
  const shots = [];
  const take = async (name, ages) => {
    for (const [index, age] of ages.entries()) {
      const detail = await context.evaluate(`(${frame})(${age})`);
      shots.push({name: `${name}-${index + 1}`, ...detail});
      await context.screenshot(`${name}-${index + 1}`);
    }
  };
  for (const look of ['day', 'dusk']) {
    for (const [name, want] of [['tumble', {fireworks: false, rocket: false}],
      ['fireworks', {fireworks: true, rocket: false}], ['rocket', {fireworks: true, rocket: true}]]) {
      await context.evaluate(`(${race})(${JSON.stringify(look)}, ${JSON.stringify(want)}, ${KMH})`);
      await context.waitFor('window.__qaApp.visualReady === true', 'race figure assets', 60000);
      const duration = await context.evaluate('window.__seenLook.flight.duration');
      await take(`${look}-${name}`, want.fireworks
        ? [duration * .25, duration / 2 + .06, duration / 2 + .35]
        : [.3, .9, 1.5, duration + .12]);
    }
  }
  const job = night2Job(1989, {washFight: true});
  job.steps = [job.steps.find(step => step.id === 'wash-fight'),
    {id: 'review-hold', kind: 'reach', place: {position: {x: 0, z: 0}}, radius: 1}];
  for (const rocket of [true, false]) {
    const got = await context.evaluate(`(${night})(${JSON.stringify(job)}, ${rocket}, ${KMH})`);
    await context.waitFor('window.__qaApp.visualReady === true && performance.now() > window.__seenLook.nightReadyAt',
      'Scablands flight assets and native night transition', 60000);
    const duration = await context.evaluate('window.__seenLook.flight.duration');
    await take(`night-${rocket ? 'rocket' : 'man'}`, got.fireworks
      ? [duration * .25, duration / 2 + .06, duration / 2 + .4, duration / 2 + .9]
      : [.3, .9, 1.5, duration + .12]);
  }
  await writeFile(join(context.outputDir, 'shots.json'), JSON.stringify(shots, null, 2));
  console.log(`Driver's seat at ${KMH} km/h, day, dusk and Night 2: ${shots.length} frames, seeded endings, memory-only saves.`);
}
