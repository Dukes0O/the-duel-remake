import assert from 'node:assert/strict';
import {createPretendPads} from '../pretend-pads.mjs';
import {CONTROLLER_INPUT_STORAGE_KEY} from '../../src/input-setup.js';

const url = '/tools/menu-check.html?flags=controls-setup&memory-backups=1';
const wheel = 'Pretend T128P Wheel';
const buttons = {confirm: 7, back: 6, previous: 10, next: 11, up: 13, right: 14, down: 15, left: 16};
const bind = (action, index) => ['menu.menu-' + action, {kind: 'button', index}];
const settings = {devices: {[wheel]: Object.fromEntries(Object.entries(buttons).map(([action, index]) => bind(action, index)))}};
const appReady = '!!window.__qaApp && !!document.querySelector(".qa-temporary-saves")';

export async function run({command, navigate, waitFor, evaluate, screenshot}) {
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.__pretendPads = (' + createPretendPads.toString() + ')();' +
      'Object.defineProperty(navigator, "getGamepads", {value: window.__pretendPads.getGamepads});',
  });
  await navigate(url);
  await waitFor(appReady, 'isolated menu');
  await evaluate('(() => {' +
    'if (!Object.getOwnPropertyDescriptor(window, "localStorage")?.value ||' +
    ' !window.name.startsWith("__duel_qa_tab_v2:") || !window.__duelQaBackupStore)' +
    ' throw Error("Expected memory-only storage before preparing wheel binds");' +
    'window.__qaPhysicalStorage.setItem(' + JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY) + ',' +
    JSON.stringify(JSON.stringify(settings)) + ');' +
    '})()');
  await navigate(url);
  await waitFor(appReady, 'menu with saved pretend-wheel bindings');
  await evaluate('document.querySelector(".qa-temporary-saves").hidden = true; window.__pretendPads.connect("wheel");');

  const focused = selector => 'document.activeElement?.matches(' + JSON.stringify(selector + '[data-menu-focus]') + ')';
  const waitFocus = (selector, label) => waitFor(focused(selector), label);
  const step = (name, down) => evaluate('(() => {' +
    '__pretendPads.button("wheel",' + buttons[name] + ',' + down + ');' +
    'return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));})()');
  const press = async name => {
    await step(name, true);
    await step(name, false);
  };
  const walkFocus = async (selector, direction) => {
    for (let i = 0; i < 50; i++) {
      if (await evaluate(focused(selector))) return;
      await press(direction);
    }
    throw Error('Cannot reach ' + selector + ' with ' + direction);
  };

  await waitFor('document.querySelector("#start-engine:not(:disabled)")', 'race ready to start', 90_000);
  await waitFocus('#start-engine', 'Start Engine is the opening choice');
  assert.equal(await evaluate('getComputedStyle(document.activeElement).outlineStyle'), 'solid', 'wheel focus is visible');
  await press('next');
  assert.equal(await evaluate(focused('#start-engine')), false, 'Next moves the focus');
  await press('previous');
  await waitFocus('#start-engine', 'Previous returns to the matching choice');

  await walkFocus('[data-mode="duel"]', 'previous');
  await press('right');
  await waitFocus('[data-mode="wasteland"]', 'Right moves to the next race mode');
  await press('left');
  await waitFocus('[data-mode="duel"]', 'Left moves back to Rival Duel');
  const focusY = () => evaluate('(() => { const box = document.activeElement.getBoundingClientRect(); return box.top + window.scrollY + box.height / 2; })()');
  const y = await focusY();
  await press('down');
  const below = await focusY();
  assert.ok(below > y, 'Down moves the highlight lower on the menu');
  await press('up');
  assert.ok(await focusY() < below, 'Up moves the highlight higher on the menu');

  await walkFocus('#garage-open', 'previous');
  await press('confirm');
  await waitFor('window.__qaApp.duel.state.status === "menu" && !document.querySelector("#modal-layer").hidden', 'Garage opens');
  await waitFocus('[data-garage-car][aria-pressed="true"]', 'Garage starts on the selected car');
  await screenshot('wheel-garage');
  await press('back');
  await waitFor('document.querySelector("#modal-layer").hidden', 'Back closes the Garage');

  await walkFocus('#start-engine', 'next');
  await press('confirm');
  await waitFor('["countdown", "racing"].includes(window.__qaApp.duel.state.status) && window.__qaApp.visualReady', 'started a real race', 90_000);
  await press('back');
  await waitFocus('[data-action="resume"]', 'pause card opens on Back to the road');
  await screenshot('wheel-pause');
  await press('back');
  await waitFor('!window.__qaApp.duel.state.paused', 'Back resumes driving');
  await press('back');
  await waitFocus('[data-action="resume"]', 'pause card opens a second time');
  await walkFocus('#modal-layer [data-action="menu"]', 'next');
  await press('confirm');
  await waitFor('window.__qaApp.duel.state.status === "menu"', 'back at the main menu');
  await waitFocus('#start-engine', 'Start Engine is highlighted again');
  await screenshot('wheel-return');

  await walkFocus('#driving-instructor', 'next');
  await press('confirm');
  await waitFor('document.querySelector(".drive-lesson-host:not([hidden])")', 'Instructor opens from the menu');
  await waitFocus('.drive-lesson-board [data-drive-action="start:corner"]', 'Instructor highlights the first available lesson');
  assert.equal(await evaluate('document.querySelector("#driving-instructor").hasAttribute("data-menu-focus")'), false,
    'The main menu gives up the highlight while the Instructor is open');
}
