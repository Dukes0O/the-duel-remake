// BOWL-SHOW-3-LOOK: pictures of an insane night in the production UI with memory-only saves: the crowd ramp from the
// floor, a car towed over the wall into the crowd, the missile's sight with a lock, the missile in flight, its burst
// and the replay of the hit. The truck and the things are set where each picture needs them; the rules run as ever.
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
  await context.evaluate(page.clean);
  for (let i = 0; i < 4; i++) await context.evaluate(page.frame);
  await context.screenshot(name);
};
// Where a point in the world falls on the screen, for cutting an enlarged picture out of the sheet afterwards.
const spots = {};
const spot = async (context, name, world) => {
  spots[name] = await context.evaluate(`(() => { const r = window.__render; r.camera.updateMatrixWorld(true);
    const p = (${world}).project(r.camera); return [Math.round((p.x * .5 + .5) * innerWidth), Math.round((1 - (p.y * .5 + .5)) * innerHeight)]; })()`);
  fs.mkdirSync('.evidence', {recursive: true});
  fs.writeFileSync('.evidence/insane-look-spots.json', JSON.stringify(spots));
};
const objectAt = name => `(o => o.getWorldPosition(o.position.clone()))(window.__render.scene.getObjectByName('${name}'))`;
const burstAt = rise => `(b => window.__render.camera.position.clone().set(b.x, b.y + ${rise}, b.z))(window.__qaApp.duel.state.bowlMissile.burst || window.__qaApp.duel.state.bowlMissile.last)`;
const drawFrames = `(async () => { const app = window.__qaApp; app.start();
  for (let i = 0; i < 30; i++) await new Promise(resolve => requestAnimationFrame(resolve));
  app.stop(); return true; })()`;
// Run the game's own loop until something is true, then stop it.
const liveUntil = test => `(async () => { const app = window.__qaApp; app.start();
  for (let i = 0; i < 1800 && !(${test}); i++) await new Promise(resolve => requestAnimationFrame(resolve));
  app.stop(); if (!(${test})) throw Error('never came: ' + ${JSON.stringify(test)}); return true; })()`;
// The test driver stands the truck still and gives these inputs at every step.
const driver = (input, each = '') => `(() => { const app = window.__qaApp;
  app._driveAutopilot = function () { const duel = this.duel; ${each}
    duel.setInput(${input}); };
  app.autopilot = true; return true; })()`;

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
  await context.evaluate(driver('{throttle: 0, brake: 1, steer: 0, tow: false}'));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-on-the-terraces');
  // Let go up there, go back down, and look up at what was left in the crowd.
  await context.evaluate(driver('{throttle: 0, brake: 1, steer: 0, tow: true}'));
  await context.evaluate(drawFrames);
  const left = await context.evaluate(`(() => { const things = Object.values(window.__qaApp.duel.state.bowlTow.things);
    return things.length ? {s: things[0].s, lateral: things[0].lateral} : null; })()`);
  assert.ok(left && left.lateral > 22.4, 'a car lies in the crowd');
  await context.evaluate(driver('{throttle: 0, brake: 1, steer: 0, tow: false}'));
  await context.evaluate(place(left.s - 6, 0, left.s, left.lateral));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-car-in-the-crowd');
  fs.writeFileSync('.evidence/crowd-debug.json', JSON.stringify(await context.evaluate(`(() => { const u = window.__render.scene.getObjectByName('Bowl crowd').userData.uniforms, tow = window.__qaApp.duel.state.bowlTow;
    return {things: u.uCrowdThings.value.map(v => v.toArray()), scatter: u.uCrowdScatter.value, truck: u.uCrowdTruck.value.toArray(), tow: Object.values(tow.things).map(t => ({x: t.x, z: t.z, s: t.s, lateral: t.lateral})), delivered: tow.delivered, phase: tow.phase, gates: window.__qaApp.duel.course.features.bowl.gates.map(g => g.s), length: window.__qaApp.duel.course.length,
    cards: (c => { const seat = window.__render.scene.getObjectByName('Bowl crowd').geometry.attributes.crowdSeat, near = [3, 6, 10, 15].map(() => new Set()), counts = [0, 0, 0, 0];
      for (let i = 0; i < seat.count; i += 4) { const d = Math.hypot(seat.getX(i) - c.x, seat.getY(i) - c.z); [3, 6, 10, 15].forEach((r, k) => { if (d < r) counts[k]++; }); } return counts; })(Object.values(tow.things)[0])}; })()`)));
  await spot(context, 'car-gap', `(c => window.__render.camera.position.clone().set(c.x, window.__qaApp.duel.course.groundAt(c.s, c.lateral).y + 1, c.z))(Object.values(window.__qaApp.duel.state.bowlTow.things)[0])`);
  // The same car moved along the stands, away from the pit gate's open cut and the ramp, so its own gap shows in an ordinary crowd.
  await context.evaluate(`(() => { const duel = window.__qaApp.duel, course = duel.course, thing = Object.values(duel.state.bowlTow.things)[0];
    const dy = thing.y - course.groundAt(thing.s, thing.lateral).y, s = 100, p = course.worldAt(s, thing.lateral);
    Object.assign(thing, {x: p.x, z: p.z, s, y: course.groundAt(s, thing.lateral).y + dy}); return true; })()`);
  await context.evaluate(place(94, 0, 100, 30));
  await context.evaluate(drawFrames);
  await picture(context, 'insane-look-car-gap-clear');
  await spot(context, 'car-gap-clear', `(c => window.__render.camera.position.clone().set(c.x, c.y, c.z))(Object.values(window.__qaApp.duel.state.bowlTow.things)[0])`);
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
  const hold = `{ const state = duel.state; state.armor = state.maxArmor;
    state.opponents.forEach((truck, index) => {
      const s = index ? 220 + index * 8 : 66, lateral = index ? 12 : 7, y = duel.course.groundAt(s, lateral).y;
      if (truck.bowlFlight || truck.combatWrecking) return;
      Object.assign(truck, {s, prevS: s, lateral, prevLateral: lateral, speedMph: 0, pushVelocity: 0, groundHeight: y, headingError: 0});
    }); }`;
  // The rival stands to one side, 7 m across, so the round crosses the picture and is seen from the side, not end-on from
  // behind. The sight is turned to it: the sight's yaw is the truck's heading less the bearing of the rival.
  await context.evaluate(place(46, 0, 76, 0));
  const yaw = await context.evaluate(`(() => { const duel = window.__qaApp.duel, state = duel.state, course = duel.course;
    const from = course.worldAt(state.s, state.lateral), to = course.worldAt(66, 7);
    return (course.at(state.s).heading + state.headingError) - Math.atan2(to.x - from.x, to.z - from.z); })()`);
  assert.ok(Math.abs(yaw) < 1.2, 'the rival is inside the sight reach');
  const aim = (sight, shots) => driver(`{throttle: 0, brake: 0, steer: 0, sight: ${sight}, sightYaw: ${yaw}, sightPitch: -.065, shots: ${shots}, skips: 0}`, hold);
  await context.evaluate(place(46, 0, 76, 0));
  await context.evaluate(aim(true, 0));
  // The ring on a rival in range: open at first, closing as the lock comes, then whole and red.
  await context.evaluate(liveUntil('app.duel.state.bowlMissile?.target != null'));
  await picture(context, 'insane-look-sight-open');
  await context.evaluate(liveUntil('app.duel.state.bowlMissile.progress > .22 && !app.duel.state.bowlMissile.locked'));
  await picture(context, 'insane-look-sight-closing');
  await context.evaluate(liveUntil('app.duel.state.bowlMissile?.locked'));
  await picture(context, 'insane-look-sight-locked');
  // Fire, drop the sight, and watch the round go from behind the truck.
  await context.evaluate(aim(true, 1));
  await context.evaluate(liveUntil('app.duel.state.bowlMissile.flight'));
  await context.evaluate(aim(false, 1));
  await context.evaluate(liveUntil('(app.duel.state.bowlMissile.flight?.age ?? 9) > .12'));
  await picture(context, 'insane-look-missile-launch');
  await context.evaluate(liveUntil('(app.duel.state.bowlMissile.flight?.age ?? 9) > .26'));
  await picture(context, 'insane-look-missile-flying');
  await spot(context, 'flying', objectAt('Bowl missile'));
  await context.evaluate(liveUntil('app.duel.state.bowlMissile.burst && app.duel.state.bowlNight.clock - app.duel.state.bowlMissile.burst.at > .08'));
  await picture(context, 'insane-look-burst');
  await context.evaluate(liveUntil("(o => o.visible && o.material.uniforms.uFade.value < .96)(window.__render.scene.getObjectByName('Bowl missile fireball 6'))"));
  await picture(context, 'insane-look-burst-largest');
  await spot(context, 'fireball-02', burstAt(1.5));
  await context.evaluate(liveUntil("(o => o.visible && o.material.uniforms.uFade.value < .62)(window.__render.scene.getObjectByName('Bowl missile fireball 6'))"));
  await picture(context, 'insane-look-burst-later');
  await spot(context, 'fireball-06', burstAt(2.2));
  await context.evaluate(liveUntil("!window.__render.scene.getObjectByName('Bowl missile fireball 5').visible"));
  await picture(context, 'insane-look-burst-smoke');
  await spot(context, 'smoke', burstAt(4));
  await spot(context, 'truck-smoke', burstAt(2.5));
  await context.evaluate(liveUntil('app.duel.state.bowlNight.replay?.elapsed > .5'));
  await picture(context, 'insane-look-replay');
  await context.evaluate(liveUntil('app.duel.state.bowlNight.replay && app.duel.state.bowlNight.replay.elapsed > app.duel.state.bowlNight.replay.length - .9'));
  await picture(context, 'insane-look-replay-hit');
  assert.deepEqual(context.issues, [], 'no page error');
}
