import assert from 'node:assert/strict';
import {createPretendPads} from '../pretend-pads.mjs';
import {CONTROLLER_INPUT_STORAGE_KEY, MENU_BACK, MENU_CONFIRM} from '../../src/input-setup.js';

const entry = '/tools/menu-check.html?flags=controls-setup&memory-backups=1';
const ready = 'Boolean(window.__qaApp && document.querySelector("#controller-setup-menu"))';
const dialog = 'document.querySelector(".controller-setup")';
const instruction = 'document.querySelector("#controller-setup-instruction").textContent';
const recorded = 'document.querySelector("#controller-setup-recorded").textContent';
const settings = 'JSON.parse(__qaPhysicalStorage.getItem(' + JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY) + '))';

export async function run({command, navigate, waitFor, evaluate, screenshot}) {
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__pretendPads = (${createPretendPads.toString()})();
      Object.defineProperty(navigator, 'getGamepads', {value: window.__pretendPads.getGamepads});
      window.__setPadButton = async (kind, button, pressed) => {
        window.__pretendPads.button(kind, button, pressed);
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      };`,
  });
  await navigate(entry);
  await waitFor(ready, 'controller setup in the private game menu', 90_000);
  assert.equal(await evaluate(settings), null, 'the first run starts with no controller settings');
  const career = () => evaluate('__duelQaBackupStore.load("origin-primary-v1")');
  const before = await career();
  await evaluate('window.__pretendPads.connect("wheel"); window.__pretendPads.connect("joystick")');
  await waitFor(`document.querySelector(".controller-setup-offer").textContent.includes("on the wheel") &&
    document.querySelector(".controller-setup-offer").textContent.includes("on the joystick")`, 'an offer for each controller');

  const setButton = (kind, button, pressed) => evaluate(`__setPadButton(${JSON.stringify(kind)}, ${button}, ${pressed})`);
  async function press(kind, button) {
    await setButton(kind, button, true);
    await setButton(kind, button, false);
  }

  // The joystick comes second in the browser's list. Neither device uses
  // a keyboard, mouse, standard mapping, career fixture or preassigned button.
  for (const [kind, id, buttons] of [
    ['joystick', 'Pretend T.16000M Joystick', [12, 3, 10, 6]],
    ['wheel', 'Pretend T128P Wheel', [11, 3, 5, 9]],
  ]) {
    const [open, wrong, confirm, back] = buttons;
    await press(kind, open);
    await waitFor(`${dialog}.open && ${instruction}.includes("for confirm")`, 'the first Confirm prompt for ' + kind);
    assert.equal(await evaluate('document.querySelector("#controller-setup-device").selectedOptions[0].textContent'), id);
    await press(kind, wrong);
    await waitFor(`${recorded}.includes("button ${wrong + 1}")`, 'wrong button shown for review on ' + kind);
    await press(kind, confirm);
    await waitFor(`${recorded}.includes("button ${confirm + 1}") && ${instruction}.includes("replace it")`, 'replacement shown on ' + kind);
    assert.equal((await evaluate(settings))?.devices[id], undefined, 'nothing saved before repeating the control');
    await screenshot(kind + '-replacement');
    await press(kind, confirm);
    await waitFor(`${instruction}.includes("for back")`, 'Back follows Confirm for ' + kind);
    await press(kind, back);
    await waitFor(`${recorded}.includes("button ${back + 1}")`, 'Back recorded for ' + kind);
    await press(kind, back);
    await waitFor('!document.querySelector("#controller-setup-actions").hidden', 'the action list for ' + kind);
    assert.deepEqual((await evaluate(settings)).devices[id], {
      [MENU_CONFIRM]: {kind: 'button', index: confirm},
      [MENU_BACK]: {kind: 'button', index: back},
    });
    await press(kind, back);
    await waitFor(`!${dialog}.open`, 'the newly assigned Back closes setup for ' + kind);
  }

  // A configured wheel has no first-use offer. Any held button can reopen it.
  await setButton('wheel', 7, true);
  assert.equal(await evaluate(dialog + '.open'), false);
  await waitFor(`${dialog}.open`, 'a five-second hold opens the wheel setup again', 9_000);
  await setButton('wheel', 7, false);
  await press('wheel', 9);
  await waitFor(`!${dialog}.open`, 'Back closes the reopened setup');
  assert.deepEqual(await career(), before, 'setup leaves the memory-only career snapshot alone');

  await navigate(entry);
  await waitFor(ready, 'controller setup after reload', 90_000);
  await evaluate('window.__pretendPads.connect("wheel"); window.__pretendPads.connect("joystick")');
  await press('wheel', 4);
  assert.equal(await evaluate(dialog + '.open'), false, 'a saved device skips the first-use offer after reload');
  assert.equal(Object.keys((await evaluate(settings)).devices).length, 2);

  await evaluate('document.querySelector("#controller-setup-menu").click()');
  await waitFor(dialog + '.open', 'setup from the menu button');
  await press('wheel', 9);
  await evaluate('document.querySelector("#start-engine").click()');
  await waitFor('["countdown", "racing"].includes(__qaApp.duel.state.status)', 'a race the pause card can open from');
  await evaluate('document.querySelector("#pause-button").click()');
  await waitFor('!!document.querySelector("#controller-setup-pause") && __qaApp.duel.state.paused', 'setup entry on the pause card');
  await evaluate('document.querySelector("#controller-setup-pause").click()');
  await waitFor(dialog + '.open', 'setup opens from the pause card');
  await press('wheel', 9);
  await waitFor(`!${dialog}.open && __qaApp.duel.state.paused`, 'return to the paused race');
}
