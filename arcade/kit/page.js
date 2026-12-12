// A game's page (docs/ARCADE.md): the keys, the link to the cabinet, beeps, and a fixed step that holds still while the
// cabinet pauses the game. A game fills the whole window at the window's own resolution (Kyle, 9 December 2026: no
// screen on a screen), in one of two ways:
//
// startGamePage({width, height, stepSeconds, sounds, begin, step, draw}): a game that keeps an old blocky look on
//   purpose. The kit gives it a 2D canvas of width by height points, drawn with hard pixel edges.
//   draw(ctx, state, clock, page) draws on it.
// startGamePage({fill: true, prepare, stepSeconds, sounds, begin, step, draw}): a game that draws for itself, such as
//   one in Three.js at the window's own resolution. The kit makes no canvas: `page.win` and `page.doc` are the
//   game's to fill. `prepare(page)`, if given, returns a promise the kit waits for before the first step and before it
//   tells the cabinet `ready` (the game's own files loading). draw(null, state, clock, page) draws it.
//
// For both: begin(page) returns the game's state for a new go; step(state, keys, seconds, page) moves it on by one
// fixed step and returns it (or a new state). `keys` is {held, pressed}: the codes held now, and the codes pressed since
// the last step, so a tap shorter than a frame still counts. `page` is {address, link, play, hold, music, win, doc}.
// Sound (arcade/kit/beeps.js): play(cue, how) plays a cue from the game's table, hold(cue, on, how) keeps a repeating
// cue going while something is true, and music(tune, now) sets the tune (null for none).
// `clock` is the seconds the go has been running, and stands still while the cabinet pauses the game, so a picture
// that is drawn from it holds still too.
import {createBeeps} from './beeps.js';
import {cleanScore, createCabinetLink, readAddress} from './cabinet-link.js';

export function startGamePage({win = globalThis.window, fill = false, prepare = null, width, height, stepSeconds = 1 / 60,
  sounds = {}, begin, step, draw}) {
  const doc = win.document;
  const address = readAddress(win.location.search);
  const link = createCabinetLink(win);
  // A go's final score raises the page's high score, so a page that plays another go (alone in a tab, where the
  // address gives a high of 0) shows the best go played there; in the cabinet the board's top already counts it.
  const tellOver = link.over;
  link.over = (score, second) => {
    if (!link.ended) address.high = Math.max(address.high, cleanScore(score), second == null ? 0 : cleanScore(second));
    tellOver(score, second);
  };
  doc.documentElement.style.cssText = 'height:100%;background:#000';
  doc.body.style.cssText = 'margin:0;height:100%;display:flex;align-items:center;justify-content:center;' +
    'background:#000;overflow:hidden';
  let ctx = null;
  if (!fill) {
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.style.cssText = `height:min(100vh,calc(100vw*${height}/${width}));aspect-ratio:${width}/${height};` +
      'image-rendering:pixelated;display:block';
    doc.body.append(canvas);
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
  }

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

  const page = {address, link, win, doc, play: (cue, how) => (cue ? beeps.play(cue, sounds, how) : false),
    hold: (cue, on, how) => beeps.hold(cue, sounds, on, how), music: (tune, now) => beeps.music(tune, now)};
  let state = null, last = null, left = 0, clock = 0, prepared = !prepare;
  if (prepare) {
    // Whether the game's files came or not, the go starts: a game decides for itself what it draws without them.
    Promise.resolve().then(() => prepare(page)).catch(() => null).then(() => { prepared = true; last = null; });
  }
  function frame(now) {
    win.requestAnimationFrame(frame);
    if (!prepared) { pressed.clear(); return; }
    state ??= begin(page);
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
    beeps.tick();
    draw(ctx, state, clock, page);
    link.ready();
  }
  win.requestAnimationFrame(frame);
  return page;
}
