// The arcade's contract check (docs/ARCADE.md, "The checks every game passes"; tools/scenarios/arcade-games.mjs).
// This QA page mounts the cabinet's real launcher (src/arcade/cabinet-screen.js) with memory-only storage and the
// sound muted, and opens one game from the registry, ?game=<id>, the way the cabinet in Tin Town does: the start
// screen, Space to start, the game's page in a frame over the window, the keys passed to it, the board after. It
// records what the game says to its cabinet, for the scene to read. Nothing here is in the game.
import {mountCabinetScreen} from '../src/arcade/cabinet-screen.js';
import {arcadeGame} from '../arcade/registry.js';

const stage = document.querySelector('#stage');
const rows = new Map();
const storage = {getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value))};
const record = window.__arcadeCabinet = {said: [], done: [], storage: rows, keys: []};
// Heard before the launcher hears it: the launcher puts the game away as soon as it hears `over`.
window.addEventListener('message', event => {
  const data = event.data;
  if (event.source === launcher?.frame?.contentWindow && data && ['ready', 'score', 'over'].includes(data.arcade))
    record.said.push({...data, at: performance.now()});
});
const launcher = mountCabinetScreen(stage, {storage, done: index => { record.done.push(index); return true; }});
const game = arcadeGame(new URLSearchParams(location.search).get('game'));
// As the talk view does in the game: the launcher takes every key first.
// Every key this page heard, for the scene: a start that times out can then tell a key that never arrived from one the launcher ignored.
for (const type of ['keydown', 'keyup']) window.addEventListener(type, event => {
  record.keys.push([type, event.code, Math.round(performance.now())]);
  launcher.key(event);
}, true);
let go = 0;
// A go of the game: the start screen, with the initials TST and a fixed seed.
record.start = () => {
  record.said.length = 0;
  launcher.start({game: game?.id ?? '', go: ++go, seed: 7, price: game?.price ?? 0, initials: 'TST'});
};
// As the whole game does: the overlay says it is paused, and the talk goes away until it comes back.
const overlay = document.querySelector('#overlay');
record.pause = () => { overlay.dataset.paused = 'true'; launcher.hide(); };
record.resume = () => { overlay.dataset.paused = 'false'; launcher.show(); };
record.phase = () => launcher.phase;
record.frame = () => launcher.frame;
record.start();
