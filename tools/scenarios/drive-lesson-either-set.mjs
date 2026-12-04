import assert from 'node:assert/strict';
import {createPretendPads} from '../pretend-pads.mjs';
import {CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY} from '../../src/input-setup.js';

const url = '/tools/menu-check.html?flags=controls-setup,driving-lessons,kogane-pass,tyre-slip&memory-backups=1';
const buttons = {confirm: 7, back: 6, previous: 10, next: 11, up: 13, right: 14, down: 15, left: 16};
const settings = {devices: {'Pretend T128P Wheel': {
  ...Object.fromEntries(Object.entries(buttons)
    .map(([action, index]) => ['menu.menu-' + action, {kind: 'button', index}])),
  [CONTROLLER_HELP]: {kind: 'button', index: 12},
  'car.steering': {kind: 'axis', index: 0, center: 0, negative: -1, positive: 1},
  'car.throttle': {kind: 'axis', index: 1, center: 1, positive: -1},
  'car.brake': {kind: 'axis', index: 2, center: 1, positive: -1},
}}};
const ready = '!!window.__qaApp && !!document.querySelector(".qa-temporary-saves")';

export async function run({command, navigate, waitFor, evaluate, screenshot}) {
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.__pretendPads = (' + createPretendPads.toString() + ')();' +
      'Object.defineProperty(navigator, "getGamepads", {value: window.__pretendPads.getGamepads});',
  });
  await navigate(url);
  await waitFor(ready, 'private lesson menu');
  await evaluate(`(() => {
    if (!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value ||
        !window.name.startsWith('__duel_qa_tab_v2:') || !window.__duelQaBackupStore) {
      throw Error('Expected a memory-only lesson page');
    }
    window.__qaPhysicalStorage.setItem(${JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY)},
      ${JSON.stringify(JSON.stringify(settings))});
  })()`);
  await navigate(url);
  await waitFor(ready, 'private lesson menu with wheel setup');
  await evaluate(`
    document.querySelector('.qa-temporary-saves').hidden = true;
    window.__qaApp.setRaceSettings({car: 'falcone_f42', difficulty: 'casual'});
    window.__pretendPads.connect('wheel');
  `);

  const focused = selector => 'document.activeElement?.matches(' + JSON.stringify(selector + '[data-menu-focus]') + ')';
  const waitFocus = (selector, label) => waitFor(focused(selector), label);
  const wheelFrames = (name, down) => evaluate(`(() => {
    window.__pretendPads.button('wheel', ${buttons[name]}, ${down});
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  })()`);
  const press = async name => {
    await wheelFrames(name, true);
    await wheelFrames(name, false);
  };
  async function reach(selector, direction) {
    for (let count = 0; count < 50; count++) {
      if (await evaluate(focused(selector))) return;
      await press(direction);
    }
    throw Error('Cannot reach ' + selector + ' using ' + direction);
  }

  await waitFocus('#start-engine:not(:disabled)', 'menu ready for wheel navigation');
  await reach('#driving-instructor', 'next');
  await press('confirm');
  const start = '.drive-lesson-board [data-drive-action="start:corner"]';
  const course = '.drive-lesson-board input[data-drive-course="kogane-pass"]';
  await waitFocus(start, 'driving instructor board opens');
  await reach(course, 'previous');
  await press('confirm');
  await waitFor(`document.querySelector(${JSON.stringify(course)})?.checked`, 'wheel selects Kogane Pass');
  await waitFocus(course, 'course selection keeps its highlight');
  await reach(start, 'next');
  await press('confirm');
  await waitFor(`window.__qaApp.visualReady && window.__qaApp.duel.drivingLesson?.plan.courseId === 'kogane-pass'
    && !!document.querySelector('.drive-lesson-briefing')`, "Brian's Hairpin Lesson starts", 120_000);
  const ride = '.drive-lesson-briefing [data-drive-action="step:follow"]';
  await waitFocus('.drive-lesson-briefing [data-drive-action="step:watch"]', 'briefing highlights Watch me');
  await press('right');
  await waitFocus(ride, 'a wheel direction selects Follow me');
  await screenshot('wheel-hairpin-briefing');
  // Take over the fixed clock before confirming, so every tick of the run
  // reads the wheel and pedals, including the first tick at the start line.
  const drive = await evaluate(`(() => {
    const a = window.__qaApp, d = a.duel, r = d.drivingLesson, wheel = window.__pretendPads;
    a.stop();
    function readWheel() {
      a._controllerFrame = navigator.getGamepads().filter(Boolean);
      a._readMenuNavigation(a._controllerFrame);
    }
    wheel.button('wheel', ${buttons.confirm}, true);
    readWheel();
    wheel.button('wheel', ${buttons.confirm}, false);
    readWheel();
    if (r.lesson.stage !== 'follow' || a.driveLessonBriefing) throw Error('Wheel did not start Follow me');
    let steered = false, throttled = false, braked = false, maxControlError = 0;
    const startS = d.state.s, tape = r.plan.instructor.inputs;
    // Convert the instructor's command to physical pedal travel past the 3% resting band.
    const pedalAxis = amount => amount === 0 ? 1 : 1 - 2 * (.03 + .97 * amount);
    for (let tick = 0; tick < tape.length + 600 && r.lesson.phase === 'driving'; tick++) {
      const input = tape[tick] ?? {steer: 0, throttle: 1, brake: 0};
      wheel.axis('wheel', 0, input.steer * .4);
      wheel.axis('wheel', 1, pedalAxis(input.throttle));
      wheel.axis('wheel', 2, pedalAxis(input.brake));
      readWheel();
      a._applyInput(1 / 120);
      const applied = d.state.input;
      steered ||= Math.abs(applied.steer) > .05;
      throttled ||= applied.throttle > .05;
      braked ||= applied.brake > .05;
      for (const control of ['steer', 'throttle', 'brake']) {
        maxControlError = Math.max(maxControlError, Math.abs(applied[control] - input[control]));
      }
      d.step(1 / 120);
    }
    wheel.axis('wheel', 0, 0);
    wheel.axis('wheel', 1, 1);
    wheel.axis('wheel', 2, 1);
    a._driveLessonUi.update();
    a.start();
    return {steered, throttled, braked, maxControlError, distance: d.state.s - startS,
      remaining: r.plan.corner.finishS - d.state.s, speed: d.state.speedMph, finished: r.lesson.lastAttempt?.finished,
      stage: r.lesson.stage};
  })()`);
  assert.ok(drive.steered && drive.throttled && drive.braked && drive.maxControlError < 1e-9 && drive.distance > 100 &&
    drive.finished && drive.stage === 'follow', 'Kogane practice finishes on wheel inputs: ' + JSON.stringify(drive));

  const result = '.drive-lesson-result';
  const nextRun = result + ' [data-drive-action="step:your-turn"]';
  await waitFocus(nextRun, 'results highlight Your turn');
  await screenshot('wheel-hairpin-result');
  await press('previous');
  await waitFocus(result + ' [data-drive-action="step:follow"]', 'Previous highlights Follow me again');
  await press('confirm');
  await waitFor(`window.__qaApp.duel.drivingLesson?.lesson.stage === 'follow' &&
    !window.__qaApp.driveLessonBriefing`, 'wheel retries Follow me');
  await press('back');
  const nextBriefing = '.drive-lesson-briefing [data-drive-action="step:your-turn"]';
  await waitFocus(nextBriefing, 'Back drops the retry and returns to the briefing');
  await press('confirm');
  await waitFor(`window.__qaApp.duel.drivingLesson?.lesson.stage === 'your-turn' &&
    !window.__qaApp.driveLessonBriefing`, 'wheel starts the next run');
  await press('back');
  await waitFocus(nextBriefing, 'Back returns to the briefing from Your turn');
  await press('back');
  await waitFocus('#start-engine', 'wheel leaves the lesson and returns to the main menu');
}
