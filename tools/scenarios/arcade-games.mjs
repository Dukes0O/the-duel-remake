// The arcade's contract in a browser (docs/ARCADE.md, "The checks every game passes"), for every game in the registry.
// Each game is opened by the cabinet's real launcher on a QA page (tools/arcade-check.html) in a memory-only tab, with
// keys sent as a player sends them, and must:
//   start: say `ready` within five seconds of Space on the start screen, with no click;
//   play: score within a minute for a player who sweeps the arrows and holds fire, pressing it again at each sweep, and
//     say that score;
//   keep a smooth frame rate: at least 55 frames a second over ten seconds of play, with the game's own work under
//     8 milliseconds in 95 frames of every 100;
//   pause: hold its picture still after `pause` (no more than 16 of 320x180 pixels changed by more than 8 levels, and the
//     canvas keeps its size: tools/arcade-picture.mjs), and move again after `resume`;
//   end and report: a go left alone ends within three minutes and says `over` with a whole score, and nothing after,
//     and the launcher closes it and shows the board;
//   exit: Escape closes it at once, during a go or before one, and the launcher says how;
//   make no network request: every file it fetched came from this server, and no network call ran;
//   be complete on the keyboard: all of the above is played with keys only.
// One picture of each game in play goes beside the report.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ARCADE_GAMES, gamePage} from '../../arcade/registry.js';
import {PAUSED_LEVELS, changedPixels, holdsStill, movesAgain} from '../arcade-picture.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Before any page script, in the game's frame: time each frame's work, and note any network call.
const WATCH = `(() => {
  if (window.parent === window) return;
  const record = window.__arcadeCheck = {frames: [], network: []};
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => raf(now => {
    const start = performance.now();
    try { fn(now); } finally { record.frames.push([now, performance.now() - start]); }
  });
  const note = name => record.network.push(name);
  // A game may fetch The Duel's own files from this server's /assets/ (docs/ARCADE.md), and may read a blob: or data: address
  // (a model loader decodes each embedded texture that way; those never leave the laptop). Any other fetch is noted.
  const realFetch = window.fetch;
  window.fetch = (...args) => {
    let address = null;
    try { address = new URL(args[0] instanceof Request ? args[0].url : String(args[0]), location.href); } catch {}
    const local = !!address && (address.protocol === 'blob:' || address.protocol === 'data:');
    if (!local && (!address || address.origin !== location.origin || !address.pathname.startsWith('/assets/'))) note('fetch');
    return realFetch.apply(window, args);
  };
  for (const name of ['XMLHttpRequest', 'WebSocket', 'EventSource']) {
    const Real = window[name];
    if (Real) window[name] = function (...args) { note(name); return new Real(...args); };
  }
  if (navigator.sendBeacon) {
    const real = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (...args) => { note('sendBeacon'); return real(...args); };
  }
})();`;

export async function run(context) {
  const KEY = {Space: [' ', 32], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], Escape: ['Escape', 27]};
  const key = (code, down) => context.command('Input.dispatchKeyEvent', {type: down ? 'rawKeyDown' : 'keyUp', code,
    key: KEY[code][0], windowsVirtualKeyCode: KEY[code][1], nativeVirtualKeyCode: KEY[code][1]});
  const tap = async code => { await key(code, true); await sleep(120); await key(code, false); };
  const wait = (fn, name, ms = 60000, ...args) => context.waitFor(source(fn, ...args), name, ms);
  const read = (fn, ...args) => context.evaluate(source(fn, ...args));
  const cabinet = () => read(() => {
    const record = window.__arcadeCabinet, frame = record.frame();
    return {phase: record.phase(), said: record.said, done: record.done, open: !!frame};
  });
  // The picture on the game's canvas, for the pause checks: its size and a 320x180 copy (tools/arcade-picture.mjs says when
  // two of them differ). A 2D canvas is copied directly; a WebGL canvas is copied in a frame callback that runs after
  // the game's own, while its newest picture is still there to copy.
  const picture = async () => {
    const read = await context.evaluate(`new Promise(done => {
      const win = window.__arcadeCabinet.frame().contentWindow, canvas = win.document.querySelector('canvas');
      const copy = win.document.createElement('canvas');
      copy.width = 320;
      copy.height = 180;
      const c = copy.getContext('2d', {willReadFrequently: true});
      const finish = () => done({width: canvas.width, height: canvas.height, data: Array.from(c.getImageData(0, 0, 320, 180).data)});
      if (canvas.getContext('2d')) { c.drawImage(canvas, 0, 0, 320, 180); finish(); return; }
      win.requestAnimationFrame(() => { c.drawImage(canvas, 0, 0, 320, 180); finish(); });
    })`);
    return read;
  };
  const tell = arcade => read(message => window.__arcadeCabinet.frame().contentWindow.postMessage(message, location.origin), {arcade});
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
  await context.command('Page.addScriptToEvaluateOnNewDocument', {source: WATCH});
  const report = [];
  for (const game of ARCADE_GAMES) {
    const row = {game: game.id};
    report.push(row);
    await context.navigate('/tools/arcade-check.html?game=' + game.id);
    await wait(() => window.__arcadeCabinet?.phase() === 'start', game.id + ': the start screen', 20000);
    // Starts: `ready` within five seconds of Space, with no click.
    // The press goes to a window that has the keyboard. Chrome can drop a key sent to a window that has only just opened:
    // when the page never heard the key go down (and only then), a player would press again, so the scene does too, within
    // the same five seconds. A key the page heard and the launcher ignored is never pressed again: that is a real fault.
    await wait(() => document.hasFocus(), game.id + ': the window has the keyboard', 10000);
    const opened = Date.now();
    await tap('Space');
    row.startPresses = 1;
    for (let again = 0; again < 3; again++) {
      await sleep(500);
      const stood = await read(() => ({phase: window.__arcadeCabinet.phase(),
        heard: window.__arcadeCabinet.keys.some(([type, code]) => type === 'keydown' && code === 'Space')}));
      if (stood.phase !== 'start' || stood.heard) break;
      await tap('Space');
      row.startPresses++;
    }
    try {
      await wait(() => window.__arcadeCabinet.said.some(item => item.arcade === 'ready') &&
        window.__arcadeCabinet.phase() === 'play', game.id + ' says ready', 5000);
    } catch (error) {
      // Say where the go stood, so a slow start can be told from a Space that never arrived.
      const stood = await read(() => {
        const record = window.__arcadeCabinet, frame = record.frame();
        return {phase: record.phase(), frame: frame ? {src: frame.getAttribute('src'), state: frame.contentDocument?.readyState,
          frames: frame.contentWindow.__arcadeCheck?.frames.length} : null, said: record.said.map(item => item.arcade),
          focused: document.hasFocus(), visible: document.visibilityState, keys: record.keys, now: Math.round(performance.now())};
      });
      throw Error(error.message + ' ' + JSON.stringify(stood));
    }
    row.readySeconds = (Date.now() - opened) / 1000;
    const address = await read(() => window.__arcadeCabinet.frame().getAttribute('src'));
    if (address !== '/' + gamePage(game.id) + '?initials=TST&high=' + game.best + '&seed=7&muted=1')
      throw Error(`${game.id}: the launcher opened ${address}`);

    // Plays: sweep the arrows with fire held until it scores; the first ten seconds of play are timed, counted from the first
    // frame of play (a game that loads models before it says `ready` would otherwise lose that load from its ten seconds).
    await key('Space', true);
    const firstFrame = await read(() => window.__arcadeCabinet.frame().contentWindow.__arcadeCheck.frames.length);
    // What the sample covers, in seconds after Space, so a short span shows which end is late.
    const since = at => Math.round((at - opened) / 10) / 100;
    const playing = Date.now();
    row.recorderStarts = since(playing);
    let scored = null, timed = null;
    for (let sweep = 0; Date.now() - opened < 60000; sweep++) {
      const arrow = sweep % 2 ? 'ArrowLeft' : 'ArrowRight';
      // A player presses fire again and again. A game may wait for a new press to leave a menu (Raider Run's choice of
      // one or two players, and its garage), so fire is let go and pressed again at the start of each sweep.
      await key('Space', false);
      await sleep(60);
      await key('Space', true);
      await key(arrow, true);
      await sleep(700);
      await key(arrow, false);
      if (!timed && Date.now() - playing >= 10500)
        timed = await read(start => window.__arcadeCabinet.frame().contentWindow.__arcadeCheck.frames.slice(start), firstFrame);
      if (timed && row.recorderStops === undefined) row.recorderStops = since(Date.now());
      scored ??= (await cabinet()).said.find(item => item.arcade === 'score' && item.score > 0) ?? null;
      if (scored && timed) break;
    }
    if (!scored) throw Error(`${game.id}: sweeping the arrows with fire held scored nothing in a minute`);
    const span = (timed.at(-1)[0] - timed[0][0]) / 1000;
    row.sampledSpan = Math.round(span * 100) / 100;
    row.framesSampled = timed.length;
    const work = timed.map(([, ms]) => ms).sort((a, b) => a - b);
    row.framesPerSecond = Math.round((timed.length - 1) / span * 10) / 10;
    row.work95 = Math.round(work[Math.floor(work.length * .95)] * 100) / 100;
    if (span < 9 || row.framesPerSecond < 55) throw Error(`${game.id}: ${row.framesPerSecond} frames a second while playing (sampled span ${span.toFixed(2)} s over ${timed.length} frames, ready after ${row.readySeconds}s, recorder ${row.recorderStarts} to ${row.recorderStops}s after Space)`);
    if (row.work95 >= 8) throw Error(`${game.id}: its own work takes ${row.work95} ms in one frame of twenty`);
    await context.screenshot('arcade-' + game.id + '-play');
    await key('Space', false);

    // Makes no network request: every file the game fetched came from this server, and no network call ran.
    const network = await read(() => {
      const frame = window.__arcadeCabinet.frame().contentWindow;
      return {calls: frame.__arcadeCheck.network, elsewhere: frame.performance.getEntriesByType('resource')
        .map(entry => entry.name).filter(name => new URL(name).origin !== location.origin)};
    });
    if (network.calls.length || network.elsewhere.length) throw Error(`${game.id}: network ${JSON.stringify(network)}`);
    row.network = 'none';

    // Pauses: the picture holds still after `pause`, and moves again after `resume`.
    await tell('pause');
    await sleep(400);
    const still = await picture();
    await sleep(1200);
    { const now = await picture(); if (!holdsStill(still, now)) throw Error(`${game.id}: the picture moved while paused (${changedPixels(still, now)} pixels changed by more than ${PAUSED_LEVELS} levels; ${still.width}x${still.height} then ${now.width}x${now.height})`); }
    await tell('resume');
    await sleep(1200);
    if (!movesAgain(still, await picture())) throw Error(`${game.id}: the picture stood still after resume`);
    row.pauses = true;

    // Ends and reports: left alone, the go ends within three minutes and says `over` with a whole score; the launcher
    // closes the game and shows the board.
    const alone = Date.now();
    await wait(() => window.__arcadeCabinet.said.some(item => item.arcade === 'over'), game.id + ' ends left alone', 180000);
    row.aloneSeconds = Math.round((Date.now() - alone) / 100) / 10;
    await sleep(1500);
    const ended = await cabinet();
    const overAt = ended.said.findIndex(item => item.arcade === 'over');
    const over = ended.said[overAt];
    if (!Number.isSafeInteger(over.score) || over.score < 0 || over.score > 999999) throw Error(`${game.id}: over with ${over.score}`);
    if (ended.said.length !== overAt + 1) throw Error(`${game.id}: said ${ended.said[overAt + 1].arcade} after over`);
    if (ended.said.filter(item => item.arcade === 'ready').length !== 1) throw Error(`${game.id}: said ready more than once`);
    const scores = ended.said.filter(item => item.arcade === 'score').map(item => item.score);
    if (scores.some((score, i) => i && score === scores[i - 1])) throw Error(`${game.id}: said the same score twice running`);
    if (ended.open || ended.phase !== 'board') throw Error(`${game.id}: after over the launcher shows ${ended.phase}`);
    row.score = over.score;
    await context.screenshot('arcade-' + game.id + '-board');
    await sleep(800);
    await tap('Space');
    await wait(() => window.__arcadeCabinet.done.join() === '0', game.id + ': fire on the board steps back', 10000);

    // Exits: Escape before a go leaves it waiting; Escape during a go closes the game at once and counts it played.
    await read(() => window.__arcadeCabinet.start());
    await tap('Escape');
    await wait(() => window.__arcadeCabinet.done.join() === '0,1' && !window.__arcadeCabinet.frame(),
      game.id + ': Escape on the start screen', 10000);
    await read(() => window.__arcadeCabinet.start());
    await tap('Space');
    await wait(() => window.__arcadeCabinet.phase() === 'play', game.id + ': a second go', 5000);
    await key('Space', true);
    await sleep(1500);
    await key('Space', false);
    await tap('Escape');
    await wait(() => window.__arcadeCabinet.done.join() === '0,1,0' && !window.__arcadeCabinet.frame() &&
      window.__arcadeCabinet.phase() === 'done', game.id + ': Escape during a go', 5000);
    row.exits = true;
    row.keyboardOnly = true;
  }
  await writeFile(join(context.outputDir, 'arcade-games.json'), JSON.stringify({card: 'ARCADE-CABINET-1', games: report}, null, 2) + '\n');
}
