// A hand drive in bursts of real time, for the rule that Claude drives a thing by hand before it is shown (EVERBURN-REMAKE).
// The desktop app's own browser pane draws about one frame a second when nobody is at the laptop, so this starts a visible
// Chrome that keeps running at full frame rate, and sends it real key presses. The game is paused between bursts, as a
// player pauses to think. Saves are memory-only: use the QA page, never port 5174.
//   1. Serve the game on a private port from a lane or Claude's worktree, for example
//        node node_modules/vite/bin/vite.js --host localhost --port 5191 --strictPort
//      A drive that meets Falcone Heritage (the Salt Mile's cars, the Home raid riders' fallback) needs public/assets/models/car-concept.glb served.
//      The QA config's dev server (vite --config tools/vite-qa.config.js) does not serve the public folder: the model is a 404, the page sits on
//      PREPARING THE ROAD with the clock stopped (10 December 2026). Use the plain dev server above, or npm run qa:build then vite preview
//      --config tools/vite-qa.config.js --port <yours>.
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
//        see                                a burst of 0.4 s of game, then what the page shows: a talk (speaker, the line, the numbered
//                                                     choices), the pause screen, or the game with no talk. Words from the page, not a picture
//        talk:next  or  talk:next:5         Enter, as a player presses it, to move the talk on: once, or up to 5 times, stopping at a choice;
//                                                     each line shown after the press is printed
//        talk:pick:2                        the number key of choice 2 (Digit0 for 10), as the choice's own button names it
//        walk:marker  or  walk:5974,69  or  walk:person:cinder   on foot: walk to the job's marker, to a point (x,z in metres), or to a
//                                                     story person, round the buildings and props the game draws as solid, pressing W and the turn
//                                                     arrows as a player does. Add :1.5 to stop within 1.5 m (default 1.2) and :name for a picture
//                                                     on arrival, as walk:marker:1.5:d4-arrive. It stops when the job's step moves on, and says why
//                                                     when no way is found or the player stops getting anywhere (a talk is up, or a shape the
//                                                     outlines do not show). The game keeps running during a walk and is paused again at its end
//        route:marker  or  route:5974,69                      the same search, no walking: prints the points the walk would go through
//      A talk key (talk:next, talk:pick, or hold with Enter, Space or a digit) is refused, and says so, when the pause screen is
//      still up once the game has gone on, because there the key would press the pause screen's buttons (START AGAIN restarted a job
//      on 9 December 2026). A talk is hidden while the tool's pause is on (the game hands no page while paused): use see, not eval.
//      Keys: the arrows, Space, Escape, Enter, Tab, ShiftLeft and the letters W A S D Q P C F E H M V G R X Z B N, the two brackets (BracketLeft, BracketRight) and the digits 1 to 4 (as ArrowUp, KeyW, Digit4 and so on).
//   Raid QA uses a private memory-only menu with these flags:
//        node tools/hand-drive.mjs start "http://localhost:5191/tools/menu-check.html?flags=hidden-road,story-choices,crew-gear"
//        node tools/hand-drive.mjs raid watching
//   Other named ledgers: hunting, dark, hunting-dark and witnesses. Use a dedicated Chrome port.
//   Set HAND_DRIVE_AUDIO=1 before start to hear the game during a sound review.
//   4. node tools/hand-drive.mjs stop       closes that Chrome, deletes its throwaway profile and gives the laptop turn back
//   LAPTOP-TURNS: start needs an approved booking (node tools/laptop-turn.mjs request ...; then start ... --booking <n> --as <who>), which the
//   drive holds until stop. `--difficulty easy|medium|hard` on raid or do sets the difficulty on the page; every step prints the one it
//   reads back, and the drive is refused when that is not the one asked for (the QA page starts on Easy).
// Pictures are saved as .evidence/hand-drive/<name>.jpg under the folder the tool is run from, and are deleted after the review.
// Two sessions driving at once: each gives its own Chrome a port of its own, HAND_DRIVE_PORT=9341 before every command (the
// default, 9333, belongs to whoever started first). Never save a source file the page loads while a drive is running: the
// page reloads and the drive is lost (MACHINE-ROADS, 19 November 2026). For the same reason never serve a drive from the
// integration folder: another session's merge there saves source files (Night 1, 2 December 2026). Use your own worktree.
// Learnt on Night 1: a talk's buttons do not take a key or a click while the tool's pause is on (see and talk: go on first); a road car reaches 190 km/h
// in two seconds and turns about 110 degrees a second at walking pace, so steer with taps of 50 to 300 ms and print the
// car's place and heading after each one; steering is reversed while the car still rolls backwards.
import {spawn} from 'node:child_process';
import {writeFile, readFile, rm, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {townRaidTrial} from '../src/world/jobs/town-raid.js';
import {choiceCode, readScreenSource, talkKey} from './hand-drive-talk.mjs';
import {bounds, nextBurst, planWalk, readWalkSource, trimRoute} from './hand-drive-walk.mjs';
import {checkDifficulty, readDifficultySource, setDifficultySource, takeDifficulty} from './hand-drive-difficulty.mjs';
import {adoptTurn, gate, release} from './laptop-turn.mjs';

const here = join(process.cwd(), '.evidence', 'hand-drive'), PORT = Number(process.env.HAND_DRIVE_PORT) || 9333, profile = join(here, 'chrome-profile'), pidFile = join(here, 'chrome.pid');
const sleep = ms => new Promise(done => setTimeout(done, ms));
const VK = {ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Space: 32, Escape: 27, KeyP: 80, KeyC: 67, KeyF: 70, KeyE: 69, KeyH: 72, KeyM: 77, Enter: 13, KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyQ: 81, Tab: 9, ShiftLeft: 16, KeyV: 86, KeyG: 71, KeyR: 82, KeyX: 88, KeyZ: 90, KeyB: 66, KeyN: 78, BracketLeft: 219, BracketRight: 221, Digit0: 48, Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52, Digit5: 53, Digit6: 54, Digit7: 55, Digit8: 56, Digit9: 57};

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
  // The game pauses itself ("JOB ON HOLD") when the page loses focus, and the page loses it whenever the laptop's focus moves to
  // another program, which every call from the terminal does. So each call tells the page it keeps focus while the call is
  // connected, and takes the game off the pause the last call left behind (10 December 2026; the pause cost minutes in every drive).
  // Not tried against a live page when written: the first drive that uses it checks that shots no longer show the pause screen.
  await send('Emulation.setFocusEmulationEnabled', {enabled: true}).catch(() => {});
  await evaluate(`(() => { const app = window.__qaApp; const back = [...document.querySelectorAll('button')].find(b => /back to the job/i.test(b.innerText)); if (app?.duel?.state?.paused && back) back.click(); })()`).catch(() => {});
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

// --difficulty easy|medium|hard (LAPTOP-TURNS): set on the page, read back from it and printed at every step; the drive is refused when
// the read-back differs. It is kept beside the profile, so the later commands of the same drive need not repeat it. A drive is a sitting, so
// start needs an approved booking from the Director (--booking <n>; --no-turn inside a job that holds a turn).
const {args: cliArgs, difficulty: askedDifficulty} = takeDifficulty(process.argv.slice(2));
// --booking <n> and --no-turn belong to the turn (start only): the booking number is kept out of the steps.
const turnArgs = [];
const plainArgs = [];
for (let index = 0; index < cliArgs.length; index++) {
  if (cliArgs[index] === '--no-turn') turnArgs.push('--no-turn');
  else if (cliArgs[index] === '--booking' || cliArgs[index] === '--as') turnArgs.push(cliArgs[index], cliArgs[++index]);
  else plainArgs.push(cliArgs[index]);
}
const [command, ...steps] = plainArgs;
const difficultyFile = join(here, 'difficulty');
const wantedDifficulty = async () => (askedDifficulty ?? (await readFile(difficultyFile, 'utf8').catch(() => '')).trim()) || null;
const turnName = 'hand-drive-' + PORT, turnNameFile = join(here, 'turn-name');
if (command === 'start' && /:5174\b/.test(steps[0] ?? '')) throw Error('Port 5174 is the live game. Use a private port.');
if (command === 'start' || command === 'do') await mkdir(here, {recursive: true});
if (command === 'start') {
  await mkdir(profile, {recursive: true});
  if (askedDifficulty) await writeFile(difficultyFile, askedDifficulty);
  // The Chrome is the heavy job here, so the turn belongs to its process and goes when it does; stop gives it back.
  // A sitting is a request: its approved booking number comes with --booking <n> (node tools/laptop-turn.mjs request ...).
  const held = await gate(turnName, turnArgs, {pid: null, browser: true, minutes: 90}).catch(cause => { console.error('hand-drive: ' + cause.message); process.exit(2); });
  const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions',
    ...(process.env.HAND_DRIVE_AUDIO === '1' ? [] : ['--mute-audio']),
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1296,810', steps[0]], {detached: true, stdio: 'ignore'});
  chrome.unref(); await writeFile(pidFile, String(chrome.pid));
  // Now the turn follows the Chrome: if it dies, the turn is freed.
  if (held.turn.turn) { await adoptTurn(held.who, chrome.pid); await writeFile(turnNameFile, held.who); }
  await page(); console.log('chrome', chrome.pid);
} else if (command === 'stop') {
  const pid = Number(await readFile(pidFile, 'utf8'));
  try { const browser = await connect(); await Promise.race([browser.send('Browser.close'), sleep(3000)]); browser.close(); } catch { try { process.kill(pid); } catch { /* gone */ } }
  await sleep(1500); await rm(profile, {recursive: true, force: true}); await rm(pidFile, {force: true}); await rm(difficultyFile, {force: true});
  await release((await readFile(turnNameFile, 'utf8').catch(() => '')).trim() || turnName); await rm(turnNameFile, {force: true}); console.log('stopped', pid);
} else if (command === 'raid') {
  const job = townRaidTrial(steps[0] ?? 'watching');
  const browser = await connect();
  try {
    const level = (await wantedDifficulty()) ?? 'medium';
    await browser.evaluate(`(${(async (job, level) => {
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
      app.cpuDifficulty = level;
      if (!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}))
        throw Error('The named raid did not start from the wasteland yard.');
      app.setFootCamera('first-person');
    }).toString()})(${JSON.stringify(job)}, ${JSON.stringify(level)})`);
    const checked = checkDifficulty(await browser.evaluate(readDifficultySource), level);
    console.log('raid', steps[0] ?? 'watching', checked.line);
    if (checked.error) throw Error(checked.error);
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
  // What the page shows, read from its own text. A talk is hidden while the game is paused, so this runs with the game going on.
  const reading = readScreenSource;
  // A line is typed out; wait until the page stops changing before reading it.
  const settle = async () => {
    let last = null, same = 0;
    for (let i = 0; i < 20 && same < 3; i++) {
      const text = JSON.stringify(await browser.evaluate(reading));
      same = text === last ? same + 1 : 0; last = text; if (same < 3) await sleep(250);
    }
    return JSON.parse(last);
  };
  const press = async code => { await key('rawKeyDown', code); await sleep(70); await key('keyUp', code); };
  const printed = seen => console.log(JSON.stringify(seen));
  // The difficulty is read back from the page before every step, printed, and the drive refused when it is not the one asked for.
  const wanted = await wantedDifficulty();
  const difficultyNow = async () => {
    let read = await browser.evaluate(readDifficultySource);
    if (wanted && read && !read.error && read.level !== wanted) { await browser.evaluate(setDifficultySource(wanted)); read = await browser.evaluate(readDifficultySource); }
    const checked = checkDifficulty(read, wanted);
    console.log(checked.line);
    if (checked.error) { browser.close(); throw Error(checked.error); }
  };
  for (const step of steps) {
    await browser.restore();
    await difficultyNow();
    const [kind, ...rest] = step.split(':');
    if (kind === 'hold' || kind === 'free') {
      const codes = kind === 'hold' ? rest[0].split('+') : [], ms = Number(rest[kind === 'hold' ? 1 : 0]);
      await running(true);
      // The pause screen lies over the view for a moment after the game goes on, and a press on it does not reach the game.
      const twice = codes.indexOf('Mouse2');
      if (twice >= 0) codes[twice] = 'Mouse';
      // A key needs the same wait: a talk's number key pressed at once reached the pause screen and chose nothing (8 December 2026).
      if (codes.length) await sleep(350);
      if (codes.some(code => talkKey(code)) && (await browser.evaluate(reading)).screen === 'pause') {
        await running(false);
        throw Error('Not sent: the pause screen is up with the game going on, and ' + codes.join('+') + ' would press its buttons. Use see to find out why.');
      }
      if (twice >= 0) { await mouse('mousePressed'); await sleep(80); await mouse('mouseReleased'); await sleep(400); }
      for (const code of codes) await (code === 'Mouse' ? mouse('mousePressed') : key('rawKeyDown', code));
      await sleep(ms);
      const name = rest[kind === 'hold' ? 2 : 1];
      if (name) await shot(name);
      for (const code of codes) await (code === 'Mouse' ? mouse('mouseReleased') : key('keyUp', code));
      await running(false);
    } else if (kind === 'see' || kind === 'talk') {
      await running(true);
      try {
        await sleep(400);
        let seen = await settle();
        if (kind === 'see') printed(seen);
        else if (seen.screen === 'pause') throw Error('Not sent: ' + seen.note + ' A talk key would press its buttons.');
        else if (seen.screen !== 'talk') throw Error('Not sent: ' + seen.note + ' Wait with free:<ms> and use see.');
        else if (rest[0] === 'next') {
          for (let i = 0, times = Number(rest[1] ?? 1); i < times; i++) {
            if (seen.choices.length) { console.log('stopped at a choice: use talk:pick:<n>'); printed(seen); break; }
            await press('Enter'); await sleep(450);
            seen = await settle(); printed(seen);
            if (seen.screen !== 'talk') break;
          }
        } else if (rest[0] === 'pick') {
          const n = Number(rest[1]);
          if (!seen.choices.some(choice => choice.key === n)) throw Error('Not sent: no choice ' + n + ' on screen. ' + JSON.stringify(seen.choices));
          await press(choiceCode(n)); await sleep(450); printed(await settle());
        } else throw Error('Unknown talk step ' + step);
      } finally {
        await running(false);
      }
    } else if (kind === 'walk' || kind === 'route') {
      // A story person's id has a colon in the step (walk:person:cinder), so the target is put back together first.
      const target = rest[0] === 'person' ? 'person:' + rest.splice(0, 2)[1] : rest.shift();
      const arrive = Number(rest[0]) > 0 ? Number(rest[0]) : 1.2, name = rest[1];
      const ask = box => browser.evaluate(`(${readWalkSource})(window.__qaApp, ${JSON.stringify(target)}, ${JSON.stringify(box)})`);
      const here = (at, to) => Math.hypot(at.x - to.x, at.z - to.z);
      let pose = await ask(null);
      if (pose.error) throw Error(pose.error);
      const plan = async from => {
        const seen = await ask(bounds(from, pose.target));
        if (seen.error) throw Error(seen.error);
        const found = planWalk({from, to: pose.target, solids: seen.solids, y: seen.y, arrive});
        if (!found.points) throw Error(`No way found to ${target} (${pose.target.x.toFixed(1)}, ${pose.target.z.toFixed(1)}): ${found.why}. The nearest it got was (${found.closest.x.toFixed(1)}, ${found.closest.z.toFixed(1)}), ${here(found.closest, pose.target).toFixed(1)} m short.`);
        return found;
      };
      let found = await plan(pose);
      const line = points => points.map(point => `${point.x.toFixed(1)},${point.z.toFixed(1)}`).join(' > ');
      console.log(`route to ${target} (${pose.target.x.toFixed(1)}, ${pose.target.z.toFixed(1)}), ${here(pose, pose.target).toFixed(0)} m straight, body margin ${found.margin} m: ${line(found.points)}`);
      if (kind === 'walk') {
        await running(true); await sleep(350);
        try {
          const startStep = pose.step;
          let stuck = 0, replans = 0, outcome = 'It did not arrive in 400 bursts.';
          for (let burst = 0; burst < 400; burst++) {
            const before = pose = await ask(null);
            if (pose.error) throw Error(pose.error);
            if (pose.step !== startStep) { outcome = `The step moved on to ${pose.step}.`; break; }
            if (here(pose, pose.target) <= arrive) { outcome = 'Arrived.'; break; }
            const next = nextBurst(pose, trimRoute(found.points, pose)[0]);
            for (const code of next.keys) await key('rawKeyDown', code);
            await sleep(next.ms);
            for (const code of next.keys) await key('keyUp', code);
            await sleep(60);
            pose = await ask(null);
            if (next.keys[0] === 'KeyW' && next.ms >= 250 && here(before, pose) < .1) stuck++; else stuck = 0;
            if (stuck >= 3) {
              if (replans++ >= 3) throw Error(`The player is getting nowhere at (${pose.x.toFixed(1)}, ${pose.z.toFixed(1)}) after ${replans} new routes. Use see: a talk may be up, or a shape the outlines do not show may be in the way.`);
              found = await plan(pose); stuck = 0;
              console.log(`a new route from (${pose.x.toFixed(1)}, ${pose.z.toFixed(1)}): ${line(found.points)}`);
            }
            if (burst % 12 === 11) console.log(`burst ${burst + 1}: (${pose.x.toFixed(1)}, ${pose.z.toFixed(1)}), ${here(pose, pose.target).toFixed(1)} m to go`);
          }
          if (outcome === 'Arrived.') { await sleep(400); pose = await ask(null); if (pose.step !== startStep) outcome = `Arrived, and the step moved on to ${pose.step}.`; }
          if (name) await shot(name);
          console.log(`${outcome} At (${pose.x.toFixed(1)}, ${pose.z.toFixed(1)}), ${here(pose, pose.target).toFixed(1)} m from ${target}.`);
        } finally {
          await running(false);
        }
      }
    } else if (kind === 'eval') console.log(JSON.stringify(await browser.evaluate(rest.join(':'))));
    else if (kind === 'shot') await shot(rest[0]); else throw Error('Unknown step ' + step);
  }
  browser.close();
}
