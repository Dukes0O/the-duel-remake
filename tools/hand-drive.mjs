// A hand drive in bursts of real time, for the rule that Claude drives a thing by hand before it is shown (EVERBURN-REMAKE).
// The desktop app's own browser pane draws about one frame a second when nobody is at the laptop, so this starts a visible
// Chrome that keeps running at full frame rate, and sends it real key presses. The game is paused between bursts, as a
// player pauses to think. Saves are memory-only: use the QA page, never port 5174.
//   1. Serve the game on a private port from a lane or Claude's worktree, for example
//        node node_modules/vite/bin/vite.js --host localhost --port 5191 --strictPort
//   2. node tools/hand-drive.mjs start "http://localhost:5191/tools/menu-check.html?flags=hidden-road,story-choices"
//   3. node tools/hand-drive.mjs do <step> <step> ...   steps run in order:
//        hold:ArrowUp+ArrowLeft:3000        keys held for that many milliseconds of real time
//        hold:ArrowUp:3000:name             the same, with a picture taken just before the keys are let go
//        free:3000  or  free:3000:name      no keys, the game running
//        eval:<javascript>                  evaluated in the page, the result printed
//        shot:<name>                        a picture now (the pause screen, if the game is paused)
//        hold:Mouse:300  or  hold:ArrowUp+Mouse:800   the left mouse button held, alone or with keys
//        hold:Mouse2:300                              on foot: one click first to capture the mouse, then the button held
//                                                     (since LAMP-HANDS the capturing click does nothing else, and each pause lets the mouse go)
//      Keys: the arrows, Space, Escape, Enter, Tab, ShiftLeft and the letters W A S D Q P C F E H M V G R X Z B N, the two brackets (BracketLeft, BracketRight) and the digits 1 to 4 (as ArrowUp, KeyW, Digit4 and so on).
//   Raid QA uses a private memory-only menu with these flags:
//        node tools/hand-drive.mjs start "http://localhost:5191/tools/menu-check.html?flags=hidden-road,story-choices,crew-gear,scablands-runs"
//        node tools/hand-drive.mjs raid watching
//   Other named ledgers: hunting, dark, hunting-dark and witnesses. Use a dedicated Chrome port.
//   Set HAND_DRIVE_AUDIO=1 before start to hear the game during a sound review.
//   4. node tools/hand-drive.mjs stop       closes that Chrome and deletes its throwaway profile
// Pictures are saved as .evidence/hand-drive/<name>.jpg under the folder the tool is run from, and are deleted after the review.
// Two sessions driving at once: each gives its own Chrome a port of its own, HAND_DRIVE_PORT=9341 before every command (the
// default, 9333, belongs to whoever started first). Never save a source file the page loads while a drive is running: the
// page reloads and the drive is lost (MACHINE-ROADS, 19 November 2026). For the same reason never serve a drive from the
// integration folder: another session's merge there saves source files (Night 1, 2 December 2026). Use your own worktree.
// A story talk (9 December 2026): a key through the tool can land on the pause screen and start the job again. Move a talk on
// from an eval instead: unpause (`state.paused` then `app.togglePause()`), wait 700 ms, send `window.dispatchEvent(new
// KeyboardEvent('keydown', {code: 'Enter', key: 'Enter', bubbles: true}))` and the matching keyup, once a second; a choice is the
// button in `.story-options` (click it). The game keeps running while the eval waits.
// Learnt on Night 1: a talk's buttons do not take a key or a click while the tool's pause is on, so answer with an eval
// that unpauses (app.togglePause()) and clicks the button from a setTimeout of half a second; a road car reaches 190 km/h
// in two seconds and turns about 110 degrees a second at walking pace, so steer with taps of 50 to 300 ms and print the
// car's place and heading after each one; steering is reversed while the car still rolls backwards.
import {spawn} from 'node:child_process';
import {writeFile, readFile, rm, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {townRaidTrial} from '../src/world/jobs/town-raid.js';

const here = join(process.cwd(), '.evidence', 'hand-drive'), PORT = Number(process.env.HAND_DRIVE_PORT) || 9333, profile = join(here, 'chrome-profile'), pidFile = join(here, 'chrome.pid');
const sleep = ms => new Promise(done => setTimeout(done, ms));
const VK = {ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Space: 32, Escape: 27, KeyP: 80, KeyC: 67, KeyF: 70, KeyE: 69, KeyH: 72, KeyM: 77, Enter: 13, KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyQ: 81, Tab: 9, ShiftLeft: 16, KeyV: 86, KeyG: 71, KeyR: 82, KeyX: 88, KeyZ: 90, KeyB: 66, KeyN: 78, BracketLeft: 219, BracketRight: 221, Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52};

async function page() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const tab = list.find(entry => entry.type === 'page');
      if (tab) return tab.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw Error('Chrome is not answering on port ' + PORT);
}

async function connect() {
  const socket = new WebSocket(await page());
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let id = 0; const waiting = new Map();
  socket.onmessage = event => { const message = JSON.parse(event.data); const wait = waiting.get(message.id); if (wait) { waiting.delete(message.id); message.error ? wait.fail(Error(message.error.message)) : wait.done(message.result); } };
  const send = (method, params = {}) => new Promise((done, fail) => { waiting.set(++id, {done, fail}); socket.send(JSON.stringify({id, method, params})); });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  // A page that is hidden draws no frames, and the game stands still. Something on the laptop can minimise this window during a
  // long drive (it happened on 16 November 2026, four minutes into a bore), so it is put back before every step.
  const restore = async () => {
    try {
      const {windowId, bounds} = await send('Browser.getWindowForTarget');
      if (bounds?.windowState && bounds.windowState !== 'normal') await send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'normal'}});
    } catch { /* an older Chrome without the call: carry on */ }
  };
  return {send, evaluate, restore, close: () => socket.close()};
}

const [command, ...steps] = process.argv.slice(2);
if (command === 'start' && /:5174\b/.test(steps[0] ?? '')) throw Error('Port 5174 is the live game. Use a private port.');
if (command === 'start' || command === 'do') await mkdir(here, {recursive: true});
if (command === 'start') {
  await mkdir(profile, {recursive: true});
  const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions',
    ...(process.env.HAND_DRIVE_AUDIO === '1' ? [] : ['--mute-audio']),
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1296,810', steps[0]], {detached: true, stdio: 'ignore'});
  chrome.unref(); await writeFile(pidFile, String(chrome.pid)); await page(); console.log('chrome', chrome.pid);
} else if (command === 'stop') {
  const pid = Number(await readFile(pidFile, 'utf8'));
  try { const browser = await connect(); await browser.send('Browser.close'); browser.close(); } catch { try { process.kill(pid); } catch { /* gone */ } }
  await sleep(1500); await rm(profile, {recursive: true, force: true}); await rm(pidFile, {force: true}); console.log('stopped', pid);
} else if (command === 'raid') {
  const job = townRaidTrial(steps[0] ?? 'watching');
  const browser = await connect();
  try {
    await browser.evaluate(`(${(async job => {
      if (location.port === '5174' || location.pathname !== '/tools/menu-check.html')
        throw Error('Open the memory-only menu on a private port first.');
      for (let i = 0; i < 100 && !window.__qaApp?.visualReady; i++) await new Promise(done => setTimeout(done, 200));
      const app = window.__qaApp;
      if (!app?.visualReady || !window.name.startsWith('__duel_qa_tab_v2:'))
        throw Error('The memory-only QA menu did not load.');
      if (app.duel.featureFlags.enabled('story-choices') !== true)
        throw Error('Enable story-choices on the QA page.');
      if (!app.isYardHomeActive()) {
        if (app.duel.state.status !== 'menu') app.returnToYard();
        if (!app.isYardHomeActive()) {
          app.profile = {...app.profile, wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}};
          if (!app._saveProfile()) throw Error('The temporary QA profile could not be saved.');
          document.querySelector('#wasteland-visit').click();
        }
      }
      for (let i = 0; i < 100 && !app.isYardHomeActive(); i++) await new Promise(done => setTimeout(done, 200));
      document.querySelector('.qa-temporary-saves')?.removeAttribute('open');
      app.cpuDifficulty = 'medium';
      if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}))
        throw Error('The named raid did not start from the wasteland yard.');
      app.setFootCamera('first-person');
    }).toString()})(${JSON.stringify(job)})`);
    console.log('raid', steps[0] ?? 'watching');
  } finally {
    browser.close();
  }
} else if (command === 'do') {
  const browser = await connect();
  const key = (type, code) => browser.send('Input.dispatchKeyEvent', {type, code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code.startsWith('Digit') ? code.slice(5) : code === 'Space' ? ' ' : code, windowsVirtualKeyCode: VK[code], nativeVirtualKeyCode: VK[code]});
  // The left mouse button, pressed on the view below and right of its middle, where no caption or gauge lies over the
  // canvas (a press on a caption does not reach the game; on foot the button fires the hand weapon or swings).
  const mouse = type => browser.send('Input.dispatchMouseEvent', {type, x: 900, y: 520, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1});
  // In the Dig (a machine yard, not a race) there is no race to pause: `window.__theDig` runs on its own.
  const running = on => browser.evaluate(`(() => { const a = window.__qaApp; if (!a || window.__theDig?.host?.isConnected) return; if (a.duel.state.paused === ${on}) a.togglePause(); })()`);
  // The whole view, without a clip: on 8 December 2026 a clipped, scaled capture kept returning an old frame on a laptop
  // screen scaled to 150 per cent, and hid a pause screen and the map for minutes (FIRST-CUT-PLAY).
  const shot = async name => {
    const {data} = await browser.send('Page.captureScreenshot', {format: 'jpeg', quality: 55});
    await writeFile(join(here, `${name}.jpg`), Buffer.from(data, 'base64'));
  };
  for (const step of steps) {
    await browser.restore();
    const [kind, ...rest] = step.split(':');
    if (kind === 'hold' || kind === 'free') {
      const codes = kind === 'hold' ? rest[0].split('+') : [], ms = Number(rest[kind === 'hold' ? 1 : 0]);
      await running(true);
      // The pause screen lies over the view for a moment after the game goes on, and a press on it does not reach the game.
      const twice = codes.indexOf('Mouse2');
      if (twice >= 0) codes[twice] = 'Mouse';
      // A key needs the same wait: a talk's number key pressed at once reached the pause screen and chose nothing (8 December 2026).
      if (codes.length) await sleep(350);
      if (twice >= 0) { await mouse('mousePressed'); await sleep(80); await mouse('mouseReleased'); await sleep(400); }
      for (const code of codes) await (code === 'Mouse' ? mouse('mousePressed') : key('rawKeyDown', code));
      await sleep(ms);
      const name = rest[kind === 'hold' ? 2 : 1];
      if (name) await shot(name);
      for (const code of codes) await (code === 'Mouse' ? mouse('mouseReleased') : key('keyUp', code));
      await running(false);
    } else if (kind === 'eval') console.log(JSON.stringify(await browser.evaluate(rest.join(':'))));
    else if (kind === 'shot') await shot(rest[0]); else throw Error('Unknown step ' + step);
  }
  browser.close();
}
