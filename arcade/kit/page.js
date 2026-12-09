// A game's page (docs/ARCADE.md): a small screen scaled up to fill the window with hard pixel edges, the keys, the
// link to the cabinet, beeps, and a fixed step that holds still while the cabinet pauses the game.
//
// startGamePage({width, height, stepSeconds, sounds, begin, step, draw}):
//   begin(page) returns the game's state for a new go;
//   step(state, keys, seconds, page) moves it on by one fixed step and returns it (or a new state);
//   draw(ctx, state, clock, page) draws it.
// `keys` is {held, pressed}: the codes held now, and the codes pressed since the last step, so a tap shorter than a
// frame still counts. `page` is {address, link, play(cue)}.
import {createBeeps} from './beeps.js';
import {createCabinetLink, readAddress} from './cabinet-link.js';

export function startGamePage({win = globalThis.window, width, height, stepSeconds = 1 / 60, sounds = {}, begin, step, draw}) {
  const doc = win.document;
  const address = readAddress(win.location.search);
  const link = createCabinetLink(win);
  doc.documentElement.style.cssText = 'height:100%;background:#000';
  doc.body.style.cssText = 'margin:0;height:100%;display:flex;align-items:center;justify-content:center;' +
    'background:#000;overflow:hidden';
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.cssText = `height:min(100vh,calc(100vw*${height}/${width}));aspect-ratio:${width}/${height};` +
    'image-rendering:pixelated;display:block';
  doc.body.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  let paused = false, muted = address.muted;
  const beeps = createBeeps(win, () => !muted && !paused);
  const held = new Set(), pressed = new Set();
  win.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    // A key already down when the go opened, or after a pause, reaches the game only as repeats: it counts as held,
    // but not as a fresh press.
    held.add(event.code);
    if (!event.repeat) pressed.add(event.code);
  });
  win.addEventListener('keyup', event => held.delete(event.code));
  // Alone in a tab, a key let go in another window never comes back up here.
  win.addEventListener('blur', () => held.clear());
  link.on('pause', () => { paused = true; held.clear(); pressed.clear(); });
  link.on('resume', () => { paused = false; last = null; });
  link.on('muted', value => { muted = value; });

  const page = {address, link, play: cue => (cue ? beeps.play(cue, sounds) : false)};
  let state = begin(page), last = null, left = 0, clock = 0;
  function frame(now) {
    win.requestAnimationFrame(frame);
    const dt = last == null ? 0 : Math.min(.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!paused) {
      clock += dt;
      left += dt;
      while (left >= stepSeconds) {
        left -= stepSeconds;
        state = step(state, {held, pressed}, stepSeconds, page) ?? state;
        pressed.clear();
      }
    }
    draw(ctx, state, clock, page);
    link.ready();
  }
  win.requestAnimationFrame(frame);
  return page;
}
