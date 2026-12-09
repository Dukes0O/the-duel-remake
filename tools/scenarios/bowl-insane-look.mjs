// BOWL-SHOW-3-LOOK: pictures of an insane night in the production UI with memory-only saves: the crowd ramp from the
// floor, a car towed over the wall into the crowd, the missile's sight with a lock, the missile in flight, its burst
// and the replay of the hit. The truck and the things are set where each picture needs them; the rules run as ever.
import assert from 'node:assert/strict';
import {page} from './bowl-night-pay.mjs';

const dt = 1 / 120;
// Puts the player's truck at a place on the course, pointed at another.
const place = (s, lateral, aimS, aimLateral) => `(() => { const app = window.__qaApp, state = app.duel.state, course = app.duel.course;
  const y = course.groundAt(${s}, ${lateral}).y;
  Object.assign(state, {s: ${s}, prevS: ${s}, lateral: ${lateral}, prevLateral: ${lateral}, speedMph: 0, groundHeight: y,
    prevGroundHeight: y, airHeight: 0, prevAirHeight: 0, airborne: false, _jumpY: y, _verticalSpeed: 0, yawVelocity: 0, pushVelocity: 0});
  const from = course.worldAt(${s}, ${lateral}), to = course.worldAt(${aimS}, ${aimLateral});
  state.headingError = Math.atan2(to.x - from.x, to.z - from.z) - course.at(${s}).heading;
  return true; })()`;
const start = (night, eventIndex) => `(() => { const app = window.__qaApp;
  if (!app.setShowNightInsane(true)) throw Error('Insane mode would not turn on');
  if (!app._bowl._launchBowlNight(${night}, {cpuDifficulty: 'easy', eventIndex: ${eventIndex}})) throw Error('The night would not start');
  app.onFrame?.(app.duel.state);
  document.querySelector('[data-action="show-night-weapon"][data-weapon="missile"]')?.click();
  app.start();
  return true; })()`;
const racing = `(() => window.__qaApp.duel.state.status === 'racing')()`;
// Stop the live loop and step the rules by hand, so that a picture is of an exact moment.
const freeze = `(() => { window.__qaApp.stop(); return true; })()`;
const stepFor = (seconds, input = '{throttle: 0, brake: 0, steer: 0}') => `(() => { const app = window.__qaApp;
  for (let i = 0; i < ${Math.round(seconds / dt)}; i++) { app.duel.setInput(${input}); app.duel.step(${dt}); }
  app.onFrame?.(app.duel.state); return true; })()`;
const picture = async (context, name) => {
  for (let i = 0; i < 4; i++) await context.evaluate(page.frame);
  await context.screenshot(name);
};
const drawFrames = `(async () => { const app = window.__qaApp; app.start();
  for (let i = 0; i < 20; i++) await new Promise(resolve => requestAnimationFrame(resolve));
  app.stop(); return true; })()`;

export async function run(context) {
  await context.navigate('/tools/menu-check.html?flags=titan-bowl,bowl-insane');
  await context.waitFor(page.ready, 'isolated test game', 60000);
  await context.evaluate(page.enter);

  // The tow: Car Crush of night 1, a junk car hauled from the ramp's foot into the crowd.
  await context.evaluate(start(1, 0));
  await context.waitFor(page.drawn, 'the Bowl is drawn', 120000);
  await context.waitFor(racing, 'the first event is running', 30000);
  await context.evaluate(freeze);
  const ramp = await context.evaluate('window.__qaApp.duel.course.features.bowl.crowdRamp.s');
  await context.evaluate(place(ramp - 12, 2, ramp, 20));
  await context.evaluate(stepFor(.2));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-ramp-from-the-floor');
  await context.evaluate(`(() => { const course = window.__qaApp.duel.course;
    const car = course.features.crushables.find(entry => entry.sourceKind === 'junkCar');
    Object.assign(car, course.groundAt(${ramp}, 8), {s: ${ramp}, off: 8, lateral: 8}); return true; })()`);
  await context.evaluate(place(ramp, -2, ramp, 30));
  await context.evaluate(stepFor(.1, '{tow: true, throttle: 0, brake: 0, steer: 0}'));
  await context.evaluate(stepFor(.6, '{tow: false, throttle: 0, brake: 0, steer: 0}'));
  assert.equal(await context.evaluate('window.__qaApp.duel.state.bowlTow.phase'), 'towing', 'the hook bit');
  // Drive up the ramp with the car behind, drawing as it goes so the ruts are laid.
  await context.evaluate(`(async () => { const app = window.__qaApp, duel = app.duel;
    for (let i = 0; i < 480; i++) {
      const state = duel.state, from = duel.course.worldAt(state.s, state.lateral), to = duel.course.worldAt(${ramp}, 56);
      const turn = Math.atan2(to.x - from.x, to.z - from.z) - duel.course.at(state.s).heading - (state.headingError || 0);
      duel.setInput({steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(turn), Math.cos(turn)) * 2)),
        throttle: state.speedMph < 30 && state.lateral < 46 ? 1 : 0, brake: state.lateral >= 46 ? 1 : 0});
      duel.step(1 / 120);
      if (i % 12 === 0) { app.onFrame?.(state); await new Promise(resolve => requestAnimationFrame(resolve)); }
    }
    return true; })()`);
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-car-in-the-crowd');
  await context.evaluate(place(ramp - 14, -4, ramp, 34));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-ramp-used');

  // The missile: night 5's Last Truck Rolling, a rival held 24 m ahead in the ring.
  await context.evaluate('(() => { window.__qaApp.returnToMenu(); return true; })()');
  await context.evaluate(`(() => { const app = window.__qaApp;
    app.profile.bowl = {...(app.profile.bowl || {}), nightsWon: [1, 2, 3, 4]}; app._saveProfile(); return true; })()`);
  await context.evaluate(start(5, 1));
  await context.waitFor(racing, 'Last Truck Rolling is running', 60000);
  await context.waitFor(page.drawn, 'the Bowl is drawn again', 120000);
  await context.evaluate(freeze);
  const hold = `(() => { const duel = window.__qaApp.duel, state = duel.state;
    state.armor = state.maxArmor;
    state.opponents.forEach((truck, index) => {
      const s = index ? 220 + index * 8 : 70, lateral = index ? 12 : 0, y = duel.course.groundAt(s, lateral).y;
      Object.assign(truck, {s, prevS: s, lateral, prevLateral: lateral, speedMph: 0, pushVelocity: 0, groundHeight: y, headingError: 0});
    });
    return true; })()`;
  const aimed = (seconds, shots) => `(() => { const app = window.__qaApp;
    for (let i = 0; i < ${Math.round(seconds / dt)}; i++) {
      ${hold};
      app.duel.setInput({throttle: 0, brake: 0, steer: 0, sight: true, sightYaw: 0, sightPitch: -.02, shots: ${shots}, skips: 0});
      app.duel.step(${dt});
    }
    app.onFrame?.(app.duel.state); return true; })()`;
  await context.evaluate(place(46, 0, 90, 0));
  await context.evaluate(aimed(.2, 0));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-sight');
  await context.evaluate(aimed(2, 0));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-sight-locked');
  await context.evaluate(aimed(.25, 1));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-missile-flying');
  // Step until the burst, then draw it a few frames old.
  await context.evaluate(`(() => { const app = window.__qaApp;
    for (let i = 0; i < 600 && !app.duel.state.bowlMissile.burst; i++) {
      ${hold};
      app.duel.setInput({throttle: 0, brake: 0, steer: 0, sight: true, sightYaw: 0, sightPitch: -.02, shots: 1, skips: 0});
      app.duel.step(${dt});
    }
    app.onFrame?.(app.duel.state); return true; })()`);
  await context.evaluate(page.frame);
  await context.screenshot('insane-look-burst');
  await context.evaluate(aimed(1.6, 1));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-replay');
  assert.deepEqual(context.issues, [], 'no page error');
}
