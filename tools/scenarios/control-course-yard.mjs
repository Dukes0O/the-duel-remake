import assert from 'node:assert/strict';
import {createPretendPads} from '../pretend-pads.mjs';
import {CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY, MENU_BACK, MENU_CONFIRM} from '../../src/input-setup.js';

const url = '/tools/menu-check.html?flags=controls-setup,control-courses&memory-backups=1';
const button = index => ({kind: 'button', index});
const bindings = {
  [MENU_CONFIRM]: button(0), [MENU_BACK]: button(1), [CONTROLLER_HELP]: button(9), 'car.pause': button(8),
};
const wheelId = 'Pretend T128P Wheel';

export async function run({command, navigate, waitFor, evaluate}) {
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.__pretendPads = (' + createPretendPads.toString() + ')();' +
      'Object.defineProperty(navigator, "getGamepads", {value: window.__pretendPads.getGamepads});',
  });
  await navigate(url);
  await waitFor('!!window.__qaApp?.controllerSetup && !!document.querySelector(".qa-temporary-saves")',
    'private screen router and controller setup');
  await evaluate(`(() => {
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !window.__duelQaBackupStore)
      throw Error('Expected a private page with memory-only saves');
    localStorage.setItem(${JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY)},
      ${JSON.stringify(JSON.stringify({devices: {[wheelId]: bindings}}))});
    const app = window.__qaApp;
    app.controllerSetup.show();
    document.querySelector('dialog.controller-setup').close();
    window.__pretendPads.connect('wheel');
    const pad = window.__pretendPads.getGamepads()[1];
    if (!app.startControlCourse('scrapdome', pad)) throw Error('Could not start Scrapdome practice');
    // The headless course test already drives the ramp and car entry. Put
    // this scene at the yard instruction to exercise the real pause router.
    while (app.controlCourse.stepId !== 'open-yard') app.controlCourse.advanceStep(app.controlCourse.stepId);
  })()`);
  await waitFor('window.__qaApp.visualReady && window.__qaApp.controlCourse.stepId === "open-yard"',
    'Scrapdome is ready at the yard instruction');
  async function press(index) {
    for (const down of [true, false]) {
      await evaluate(`(() => {
        window.__pretendPads.button('wheel', ${index}, ${down});
        return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      })()`);
    }
  }
  await press(bindings['car.pause'].index);
  await waitFor('document.activeElement?.matches("#modal-layer [data-action=control-course-yard-open]")',
    'the real pause panel focuses Open the yard');
  await press(bindings[MENU_CONFIRM].index);
  await waitFor('window.__qaApp.controlCourse.yardOpen && document.querySelector("#modal-layer [data-action=control-course-yard-close]")?.checkVisibility()',
    'Confirm opens the visible practice yard');
  await press(bindings[MENU_BACK].index);
  await waitFor('window.__qaApp.controlCourse.complete && !window.__qaApp.controlCourse.yardOpen && ' +
    'document.querySelector("#modal-layer [data-action=control-course-setup]")?.checkVisibility()',
  'Back leaves the yard and shows course completion');
  assert.equal(await evaluate('window.__qaApp.duel.state.paused'), false);
}
