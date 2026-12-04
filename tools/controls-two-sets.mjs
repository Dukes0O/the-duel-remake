import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createPretendPads} from './pretend-pads.mjs';
import {CONTROLLER_INPUT_STORAGE_KEY} from '../src/input-setup.js';

const entry = '/tools/menu-check.html?flags=controls-setup,helicopter,belt,story-choices,lab,heli-skins&memory-backups=1';
const ready = 'window.__qaApp?.visualReady && window.__duelQaBackupStore';
const dialog = 'document.querySelector(".controller-setup")';
const wheelId = 'Pretend T128P Wheel';
const joystickId = 'Pretend T.16000M Joystick';
const storage = JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY);
const settings = 'JSON.parse(__qaPhysicalStorage.getItem(' + storage + '))';
function inBrowser(useWheel) {
  const app = window.__qaApp;
  app.audio.setMuted(true);
  const dt = 1 / 120;
  const pads = window.__pretendPads;
  let clock = performance.now();
  const key = (code, down) => {
    if (useWheel) throw Error('Wheel play must not send keys');
    if (Boolean(app.keys[code]) === down) return;
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, cancelable: true}));
  };
  const advance = (seconds = dt) => {
    // Run the same device poll and menu release as the stopped render loop.
    if (pads) {
      app._controllerFrame = navigator.getGamepads().filter(Boolean);
      app._readMenuNavigation(app._controllerFrame, clock);
      clock += seconds * 1000;
    }
    app.advance(seconds, dt);
  };
  const render = () => {
    window.__render.renderFrame();
    app.onFrame?.(app.duel.state);
  };
  const clamp = value => Math.max(-1, Math.min(1, value));
  const signedError = value => Math.atan2(Math.sin(value), Math.cos(value));
  const axes = (x, y, z = 0) => {
    pads.axis('joystick', 0, x);
    pads.axis('joystick', 1, y);
    pads.axis('joystick', 2, z);
  };
  function flightEdge(index, code) {
    if (useWheel) pads.button('joystick', index, true);
    else key(code, true);
    advance();
    if (useWheel) pads.button('joystick', index, false);
    else key(code, false);
    advance();
  }
  function pauseWithJoystickOnly() {
    if (!useWheel) return;
    pads.disconnect('wheel');
    flightEdge(7);
    if (!app.duel.state.paused) throw Error('The joystick base button did not pause ' + app.activeInputContext());
    flightEdge(7);
    if (app.duel.state.paused) throw Error('The joystick base button did not resume ' + app.activeInputContext());
    pads.connect('wheel');
    advance();
  }
  const pulse = {};
  function flightKey(positive, negative, amount) {
    const total = (pulse[positive] ?? 0) + amount;
    const direction = total >= .5 ? 1 : total <= -.5 ? -1 : 0;
    pulse[positive] = total - direction;
    key(positive, direction > 0);
    key(negative, direction < 0);
  }
  function flyControls(view, target, assistedSlider) {
    const h = view.heli;
    const fx = Math.sin(h.heading), fz = Math.cos(h.heading);
    const dx = target.x - h.x, dz = target.z - h.z, span = Math.hypot(dx, dz) || 1;
    const speed = Math.min(target.speed ?? 3, span * .4);
    const ex = dx / span * speed - h.vx, ez = dz / span * speed - h.vz;
    const pitch = clamp((ex * fx + ez * fz) * .25);
    const roll = clamp((ex * -fz + ez * fx) * .25);
    const climb = Math.max(-2.5, Math.min(4, (target.y - h.y) * .65));
    if (!useWheel) {
      flightKey('ArrowUp', 'ArrowDown', pitch);
      flightKey('ArrowRight', 'ArrowLeft', roll);
      flightKey('KeyW', 'KeyS', climb / 5);
      return;
    }
    const raw = value => value === 0 ? 0 : Math.sign(value) * (.12 + Math.abs(value) * .88);
    axes(raw(roll), -raw(pitch));
    let slider;
    if (assistedSlider) slider = .5 + (climb / 5) * .35 + Math.sign(climb) * .15;
    else {
      const ground = .15 * Math.max(0, 1 - (h.y - h.groundY) / 10);
      const weight = (1150 + 80 + h.fuelKg) * 9.81;
      const hover = weight / (32966 * Math.exp(-Math.max(0, h.y + h.altitudeOffset) / 8500) *
        (1 + ground) * Math.max(.2, h.rotor ** 2 * Math.cos(h.roll) * Math.cos(h.pitch)));
      slider = hover + (climb - h.vy) * .085;
    }
    pads.axis('joystick', 3, 2 * Math.max(0, Math.min(1, slider)) - 1);
  }
  function quietFlight() {
    if (useWheel) axes(0, 0);
    else for (const code of ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) key(code, false);
  }
  const view = () => app.heliView();
  function fly(seconds, target, until) {
    for (let tick = 0; tick < seconds * 120; tick++) {
      const v = view();
      if (v.phase === 'crashed' || v.heli.fuelKg <= 0) throw Error('Dispatch flight failed at ' + v.courseId);
      if (until(v)) { quietFlight(); return true; }
      if (target) flyControls(v, target(v), window.__twoSets.assistedSlider);
      advance();
    }
    const v = view();
    const {x, y, z, groundY, vx, vy, vz, fuelKg, collective} = v.heli;
    throw Error('Flight target timed out: ' + JSON.stringify({course: v.courseId, x, y, z, groundY, vx, vy, vz, fuelKg,
      collective, target: target?.(v), autopilot: app.heliSession.autopilotOn, cruise: app.heliSession.cruiseOffered}));
  }
  window.__twoSets = {advance, app, axes, flightEdge, fly, key, pauseWithJoystickOnly, quietFlight, render, signedError};
  return true;
}

async function learnControllers(context) {
  const {evaluate, waitFor, screenshot} = context;
  const frame = (method, kind, ...args) => evaluate(`(async () => {
    __pretendPads[${JSON.stringify(method)}](${JSON.stringify(kind)}, ...${JSON.stringify(args)});
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  })()`);
  const press = async (kind, index) => {
    await frame('button', kind, index, true);
    await frame('button', kind, index, false);
  };
  const axis = (kind, index, position) => frame('axis', kind, index, position);
  const at = step => waitFor(`document.querySelector('#controller-setup-active').textContent === ${JSON.stringify('Setting up: ' + step)}`, step);
  const tells = message => waitFor(`document.querySelector('#controller-setup-instruction').textContent.includes(${JSON.stringify(message)})`, message);
  const close = () => waitFor('!' + dialog + '.open', 'the controller closes the finished guided setup');
  const shot = (kind, step) => screenshot(kind + '-setup-' + step.toLowerCase().replaceAll(' ', '-'));

  async function learnButton(kind, step, index) {
    await at(step);
    await shot(kind, step);
    await press(kind, index);
    await press(kind, index);
  }

  async function learnSigned(kind, step, index, first = -1) {
    await at(step);
    await shot(kind, step);
    await axis(kind, index, first);
    await tells('Now');
    await axis(kind, index, -first);
    await axis(kind, index, 0);
    await axis(kind, index, first);
    await axis(kind, index, 0);
  }

  async function learnTravel(kind, step, index, rest) {
    await at(step);
    await shot(kind, step);
    await axis(kind, index, -rest);
    await axis(kind, index, rest);
    await tells('Do the full movement again');
    await axis(kind, index, -rest);
    await axis(kind, index, rest);
  }

  await evaluate('__pretendPads.connect("wheel")');
  await waitFor('document.querySelector(".controller-setup-offer")?.textContent.includes("on the wheel")', 'wheel-alone setup offer');
  assert.deepEqual(await evaluate('navigator.getGamepads().filter(Boolean).map(pad => pad.id)'), [wheelId]);
  assert.equal(await evaluate(settings), null, 'wheel starts fresh with no controller settings');
  await screenshot('wheel-alone-first-press');
  await press('wheel', 12);
  await learnButton('wheel', 'Confirm', 7);
  await learnButton('wheel', 'Back', 6);
  await learnSigned('wheel', 'Steer', 0);
  await learnTravel('wheel', 'Accelerate', 1, 1);
  await learnTravel('wheel', 'Brake', 2, 1);
  for (const [step, index] of [
    ['Left paddle', 10], ['Right paddle', 11], ['Direction pad up', 13], ['Direction pad right', 14],
    ['Direction pad down', 15], ['Direction pad left', 16], ['Boost', 4], ['Use', 5], ['Jump', 3],
    ['Draw or put away', 2], ['Change camera', 8],
  ]) await learnButton('wheel', step, index);
  await learnButton('wheel', 'Show controls', 12);
  await tells('All set');
  await screenshot('wheel-alone-ready');
  await press('wheel', 6);
  await close();
  const wheel = (await evaluate(settings)).devices[wheelId];
  assert.ok(wheel['car.steering'], 'guided setup saved wheel turn');
  assert.ok(wheel['car.throttle'], 'guided setup saved the accelerator');
  assert.ok(wheel['car.brake'], 'guided setup saved the brake');

  await evaluate('__pretendPads.disconnect("wheel"); __pretendPads.connect("joystick")');
  await waitFor('document.querySelector(".controller-setup-offer")?.textContent.includes("on the joystick")', 'joystick-alone setup offer');
  assert.deepEqual(await evaluate('navigator.getGamepads().filter(Boolean).map(pad => pad.id)'), [joystickId]);
  assert.equal((await evaluate(settings)).devices[joystickId], undefined, 'joystick has no saved controls');
  await press('joystick', 12);
  await learnButton('joystick', 'Confirm', 0);
  await learnButton('joystick', 'Back', 1);
  await learnSigned('joystick', 'Stick left and right', 0);
  await learnSigned('joystick', 'Stick forward and back', 1, 1);
  await learnSigned('joystick', 'Twist', 2);
  await learnTravel('joystick', 'Slider', 3, -1);
  await tells('Is the trigger already set as Confirm?');
  await shot('joystick', 'Reuse trigger');
  await press('joystick', 0);
  await tells('Is the thumb button already set as Back?');
  await shot('joystick', 'Reuse thumb button');
  await press('joystick', 0);
  for (const [step, index] of [
    ['Thumb switch up', 16], ['Thumb switch right', 17], ['Thumb switch down', 18], ['Thumb switch left', 19],
    ['Pause', 7],
  ]) await learnButton('joystick', step, index);
  await learnButton('joystick', 'Show controls', 9);
  await tells('All set');
  await screenshot('joystick-alone-ready');
  await press('joystick', 1);
  await close();
  assert.deepEqual(Object.keys((await evaluate(settings)).devices).sort(), [joystickId, wheelId].sort());
  await evaluate('__pretendPads.connect("wheel")');
}

async function race(context, useWheel) {
  const tape = JSON.parse(await readFile(new URL('./fixtures/key-drive-pin.json', import.meta.url), 'utf8'))
    .drives.find(run => run.id === 'pacific-canyon-lap');
  const {evaluate, waitFor, screenshot} = context;
  await evaluate(`(() => {
    const {app} = __twoSets;
    if (!app.startCampaign({car: 'falcone_f42', startStage: 0, mode: 'timetrial', difficulty: 'casual',
      cpuDifficulty: 'easy', seed: 1989})) throw Error('Pacific Canyon did not start');
    app.stop();
    __twoSets.lapKeys = ${JSON.stringify(useWheel ? [] : tape.keys)};
    __twoSets.lapCommands = ${JSON.stringify(useWheel ? tape.commands : [])};
    __twoSets.lapEnd = ${tape.durationTicks};
    __twoSets.keyIndex = 0; __twoSets.commandIndex = 0;
  })()`);
  await waitFor(ready, 'Pacific Canyon ready to drive', 90_000);
  const result = await evaluate(`(() => {
    const {app, key, advance, render, lapKeys, lapCommands, lapEnd} = __twoSets;
    const wheel = __pretendPads;
    let pedalRest = 0, maxCommandError = 0;
    const pedal = value => value ? 1 - 2 * (pedalRest + (1 - pedalRest) * value) : 1;
    if (wheel) {
      wheel.axis('wheel', 1, 0);
      app._controllerFrame = navigator.getGamepads().filter(Boolean);
      app._readMenuNavigation(app._controllerFrame, performance.now());
      const half = app._readGamepad().throttle;
      if (!(half > .4 && half < .6)) throw Error('The half-travel pedal was read as ' + half);
      pedalRest = (.5 - half) / (1 - half);
    }
    for (let tick = 0; tick < lapEnd; tick++) {
      if (wheel) {
        if (lapCommands[__twoSets.commandIndex + 1]?.[0] === tick) __twoSets.commandIndex++;
        const [throttle, brake, steer, boost] = lapCommands[__twoSets.commandIndex][1].at(-1);
        wheel.axis('wheel', 0, steer * .4);
        wheel.axis('wheel', 1, pedal(throttle));
        wheel.axis('wheel', 2, pedal(brake));
        wheel.button('wheel', 4, Boolean(boost));
      } else {
        while (lapKeys[__twoSets.keyIndex]?.[0] === tick) {
          const [, code, down] = lapKeys[__twoSets.keyIndex++];
          key(code, down);
        }
      }
      advance();
      if (wheel) {
        const [throttle, brake, steer] = lapCommands[__twoSets.commandIndex][1].at(-1);
        const input = app.duel.state.input;
        maxCommandError = Math.max(maxCommandError, Math.abs(input.throttle - throttle),
          Math.abs(input.brake - brake), Math.abs(input.steer - steer));
      }
    }
    for (const code of Object.keys(app.keys)) key(code, false);
    if (wheel) {
      wheel.axis('wheel', 0, 0); wheel.axis('wheel', 1, 1); wheel.axis('wheel', 2, 1);
      wheel.button('wheel', 4, false);
    }
    render();
    const {completedLaps, lapTimes, s, status} = app.duel.state;
    return {completedLaps, lapTimes, s, status, maxCommandError, autopilot: app.autopilot};
  })()`);
  assert.equal(result.autopilot, false);
  assert.equal(result.completedLaps, 1, JSON.stringify(result));
  assert.ok(result.lapTimes[0] > 0 && result.maxCommandError < 1e-8, JSON.stringify(result));
  await screenshot('pacific-canyon-lap');
}

async function fight(context, useWheel) {
  const {evaluate, waitFor, screenshot, command} = context;
  await evaluate(`(() => {
    const {app} = __twoSets;
    app.returnToMenu();
    app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    app._saveProfile();
    if (!app.startCampaign({mode: 'wasteland', car: 'falcone_f42', startStage: 0,
      seed: 1989, discoveredGate: true, opponentCount: 1})) throw Error('Wasteland did not start');
    const d = app.duel, s = d.state;
    Object.assign(s, {status: 'racing', countdown: 0, paused: false, s: 500, prevS: 500,
      lateral: 0, prevLateral: 0, speedMph: 0, traffic: []});
    Object.assign(s.rival, {s: 555, lateral: 3, armor: 25});
    s.combat.aiTimer = s.combat.pickupTimer = Infinity;
    d._rival = () => {}; d._traffic = () => {};
  })()`);
  await waitFor(ready, 'Wasteland fighter renderer', 90_000);
  const outcome = await evaluate(`(() => {
    const {app, advance, key, render} = __twoSets, wheel = __pretendPads;
    const s = app.duel.state;
    const use = down => wheel ? wheel.button('wheel', 5, down) : key('KeyF', down);
    use(true); advance(.42); use(false); advance();
    if (!s.onFoot) throw Error('The fighter did not leave the car: ' + JSON.stringify({
      transition: s.footTransition, gate: s.wastelandGateDiscovered, mode: s.mode, status: s.status,
      input: s.input, paused: s.paused, context: app.activeInputContext(),
    }));
    __twoSets.pauseWithJoystickOnly();
    const f = s.fighter;
    const at = {x: f.x, z: f.z};
    if (wheel) wheel.axis('wheel', 1, -.2); else key('KeyW', true);
    advance(.4);
    if (wheel) wheel.axis('wheel', 1, 1); else key('KeyW', false);
    advance();
    if (wheel) wheel.button('wheel', 2, true); else key('KeyZ', true);
    advance();
    if (wheel) wheel.button('wheel', 2, false); else key('KeyZ', false);
    render();
    return {metres: Math.hypot(f.x - at.x, f.z - at.z), weapon: s.footWeapons.selected};
  })()`);
  assert.ok(outcome.metres > .6 && outcome.weapon === 'rpg', JSON.stringify(outcome));

  let point;
  if (!useWheel) {
    point = await evaluate(`(() => {
      const box = document.querySelector('#view3d canvas').getBoundingClientRect();
      return {x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2)};
    })()`);
    for (const type of ['mousePressed', 'mouseReleased'])
      await command('Input.dispatchMouseEvent', {type, button: 'left', clickCount: 1, ...point});
    await waitFor('document.pointerLockElement === document.querySelector("#view3d canvas")', 'mouse captures the fighter camera');
  }
  await evaluate(`(() => {
    const {app, advance, signedError} = __twoSets, wheel = __pretendPads;
    const s = app.duel.state, f = s.fighter, r = s.rival;
    const at = app.duel.course.groundAt(r.s, r.lateral);
    const yaw = Math.atan2(at.x - f.x, at.z - f.z);
    const pitch = Math.atan2(at.y + 1 - f.y - 1.62, Math.hypot(at.x - f.x, at.z - f.z));
    if (wheel) {
      for (const [read, target, index, sign] of [[() => f.yaw, yaw, 0, -1], [() => f.pitch, pitch, 1, -1]]) {
        for (let i = 0; i < 280; i++) {
          const error = signedError(target - read());
          if (Math.abs(error) < .003) break;
          const amount = Math.min(1, Math.abs(error) / (850 * .0022 / 120));
          wheel.axis('joystick', index, Math.sign(error) * sign * (.12 + .88 * amount));
          advance();
        }
        wheel.axis('joystick', index, 0);
      }
    } else {
      document.querySelector('#view3d canvas').dispatchEvent(new MouseEvent('mousemove', {bubbles: true,
        movementX: -signedError(yaw - f.yaw) / .0022, movementY: -(pitch - f.pitch) / .0022}));
      advance();
    }
    if (Math.abs(signedError(yaw - f.yaw)) > .006 || Math.abs(pitch - f.pitch) > .006)
      throw Error('The fighter aim did not reach the target');
  })()`);
  const setFire = async (buttonName, down) => {
    if (useWheel) await evaluate(`__pretendPads.button("joystick", ${buttonName === 'right' ? 1 : 0}, ${down})`);
    else await command('Input.dispatchMouseEvent', {type: down ? 'mousePressed' : 'mouseReleased',
      button: buttonName, clickCount: 1, ...point});
  };
  await setFire('right', true);
  await evaluate('__twoSets.advance(.85)');
  await setFire('left', true);
  await evaluate('__twoSets.advance(.03)');
  await setFire('left', false);
  await setFire('right', false);
  const result = await evaluate(`(() => {
    const {app, advance, render} = __twoSets;
    advance(2);
    render();
    const s = app.duel.state;
    return {direct: s.combat.notorietyEvents?.some(event => event.type === 'rpgDirectHit'),
      armor: s.rival.armor, ammo: s.footWeapons.ammo};
  })()`);
  // With the belt on the fighter carries two rockets outside the on-foot arenas (BELT-CORE), so one shot leaves one.
  assert.ok(result.direct && result.armor === 0 && result.ammo === 1, JSON.stringify(result));
  await screenshot('fighter-wins');
}

async function flight(context) {
  const {evaluate, waitFor, screenshot} = context;
  await evaluate(`(() => {
    const {app} = __twoSets;
    document.exitPointerLock?.();
    app.returnToMenu();
    const date = new Date();
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
    app.profile = {...app.profile, credits: 20000,
      courses: {version: 1, unlocked: [...new Set([...(app.profile.courses?.unlocked || []),
        'tremblant-woods', 'tremblant-snow', 'panorama-ridge'])]},
      lab: {version: 1, owned: {retardant: true}},
      heli: {version: 1, fuelKg: 400, refuels: 1, lessons: {liftoff: true, hover: true, landing: true, carry: true},
        skins: {owned: ['medevac'], worn: 'medevac'}, playDay: {last: day, count: 4}}};
    app._saveProfile();
    if (!app.visitHeli({mode: 'assisted'})) throw Error('The home helicopter did not start');
  })()`);
  await waitFor(`(${ready}) && __qaApp.duel.state.status === 'heli'`, 'Assisted helicopter on its home pad', 120_000);
  assert.equal(await evaluate('__qaApp.heliSession.mode'), 'assisted');
  await evaluate(`(() => {
    const {app, advance, key, pauseWithJoystickOnly} = __twoSets, session = app.heliSession;
    pauseWithJoystickOnly();
    if (!__pretendPads) {
      const line = () => app.heliView().skins.line;
      const originalLine = line();
      key('BracketLeft', true);
      advance(1);
      key('BracketLeft', false);
      if (!(originalLine - line() > 1)) throw Error('The keyboard did not reel in the winch');
      if (!session.fitBucket().ok || !session.loadBucket('retardant').ok) throw Error('The bucket fixture was not ready');
      const full = app.heliView().bucket.water;
      key('KeyH', true);
      advance(.3);
      key('KeyH', false);
      advance();
      if (!(full - app.heliView().bucket.water > 100)) throw Error('Holding the hook key did not pour the bucket');
      if (!session.takeOffBucket().ok) throw Error('The bucket could not be removed before the dispatch');
    }
    const job = session.boardJobs().find(job => job.from === 'tremblant-woods' && job.to === 'tremblant-snow');
    if (!job || !session.takeJob(job.id).ok) throw Error('The dispatch job is unavailable');
    __twoSets.credits = app.profile.credits;
    if (__pretendPads) {
      // Detect the Assisted slider's resting-band behavior. The older
      // calibration adapter exposes physical collective directly.
      __pretendPads.axis('joystick', 3, 0);
      advance(.18);
      __twoSets.assistedSlider = app.heliView().heli.collective < .2;
      if (!__twoSets.assistedSlider) throw Error('A centered slider must hold height in Assisted flight');
    }
    const {fly, flightEdge} = __twoSets;
    const hookHeight = (app.heliView().skins.line ?? 15) + .2;
    fly(80, v => {
      const load = v.loads.find(l => l.job);
      return {x: load.x, z: load.z, y: load.y + hookHeight};
    }, v => {
      const h = v.heli, load = v.loads.find(l => l.job);
      return Math.hypot(h.x - load.x, h.z - load.z) < 1 && Math.abs(h.y - load.y - hookHeight) < .6 &&
        Math.hypot(h.vx, h.vy, h.vz) < .55;
    });
    flightEdge(0, 'KeyH');
    if (!app.heliView().loads.some(load => load.job && load.hooked)) throw Error('The dispatch car did not hook');
    __twoSets.render();
  })()`);
  await screenshot('dispatch-hooked');
  await evaluate(`(() => {
    const {app, fly, flightEdge} = __twoSets;
    flightEdge(1, 'KeyP');
    fly(400, null, () => app.heliSession.cruiseOffered || app.heliSession.phase === 'cruise');
    if (app.heliSession.cruiseOffered) {
      if (__pretendPads) fly(10, null, () => app.heliSession.phase === 'cruise');
      else flightEdge(2, 'Enter');
    }
  })()`);
  // The normal loader changes the active course asynchronously.
  for (let n = 0; n < 32; n++) {
    if (await evaluate("__qaApp.heliView().courseId === 'tremblant-snow' && __qaApp.visualReady")) break;
    await evaluate('__twoSets.advance(1)');
  }
  await waitFor(`(${ready}) && __qaApp.heliView().courseId === 'tremblant-snow'`, 'dispatch arrives at Tremblant Snow', 90_000);
  const result = await evaluate(`(() => {
    const {app, fly, flightEdge, render} = __twoSets, session = app.heliSession;
    if (!session.autopilotOn) flightEdge(1, 'KeyP');
    fly(400, null, v => Math.hypot(v.heli.x - v.zone.x, v.heli.z - v.zone.z) < 2 &&
      Math.hypot(v.heli.vx, v.heli.vz) < .7);
    flightEdge(1, 'KeyP');
    fly(100, v => ({x: v.zone.x, z: v.zone.z, y: v.zone.y + 14.9, speed: 1}),
      v => v.loads.some(load => load.job && load.hooked && load.onGround));
    flightEdge(0, 'KeyH');
    render();
    return {paid: app.profile.credits > __twoSets.credits, loaded: app.heliView().loads.some(load => load.job && load.hooked)};
  })()`);
  assert.ok(result.paid && !result.loaded, JSON.stringify(result));
  await screenshot('dispatch-delivered');
}

export async function runTwoSets(context, useWheel) {
  assert.notEqual(new URL(context.baseURL).port, '5174');
  const gamepads = useWheel
    ? 'window.__pretendPads = (' + createPretendPads.toString() + ')();' +
      'Object.defineProperty(navigator, "getGamepads", {value: window.__pretendPads.getGamepads});'
    : 'window.__pretendPads = null; Object.defineProperty(navigator, "getGamepads", {value: () => []});';
  await context.command('Page.addScriptToEvaluateOnNewDocument', {source: gamepads + `
    window.__physicalEvents = {keydown: 0, mousedown: 0, pointerLock: 0};
    for (const event of ['keydown', 'mousedown']) {
      window.addEventListener(event, () => window.__physicalEvents[event]++, {capture: true});
    }
    const requestPointerLock = Element.prototype.requestPointerLock;
    Element.prototype.requestPointerLock = function (...args) {
      window.__physicalEvents.pointerLock++;
      return Reflect.apply(requestPointerLock, this, args);
    };`});
  await context.navigate(entry);
  await context.waitFor(ready + ' && document.querySelector(".qa-temporary-saves")', 'private game menu and memory-only backup store', 90_000);
  await context.evaluate(`(() => {
    if (!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value ||
        !window.name.startsWith('__duel_qa_tab_v2:')) throw Error('The controls proof needs a memory-only career');
    document.querySelector('.qa-temporary-saves').hidden = true;
  })()`);
  if (useWheel) {
    await learnControllers(context);
    const learned = await context.evaluate(settings);
    await context.navigate(entry);
    await context.waitFor(ready + ' && document.querySelector(".qa-temporary-saves")',
      'private wheel and joystick menu after reload', 90_000);
    assert.deepEqual(await context.evaluate(settings), learned, 'the full learned layout survives reload');
    await context.evaluate('document.querySelector(".qa-temporary-saves").hidden = true; __pretendPads.connect("wheel"); __pretendPads.connect("joystick")');
  }
  else assert.equal(await context.evaluate('navigator.getGamepads().filter(Boolean).length'), 0, 'keyboard starts with no controller');
  await context.evaluate('(' + inBrowser.toString() + ')(' + useWheel + ')');
  await race(context, useWheel);
  await fight(context, useWheel);
  await flight(context);
  if (useWheel) assert.deepEqual(await context.evaluate('__physicalEvents'), {keydown: 0, mousedown: 0, pointerLock: 0});
  assert.equal(await context.evaluate('navigator.getGamepads().filter(Boolean).length'), useWheel ? 2 : 0);
}
