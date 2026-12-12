// The cabinet's launcher (docs/ARCADE.md, "The contract between cabinet and game"). The talk view
// (src/story/talk-view.js) hands it a talk whose page carries `cabinet`: {game, go, seed, price, initials}. The go was
// already paid for by the open land's part (src/world/open/parts/arcade.js).
//
// The launcher fills the window. Its start screen shows the game and the player's initials, which the player may
// change; Space or Enter starts. It then opens the game's own page (arcade/games/<id>/index.html, named by the
// registry) in a frame over the whole window, and keeps the keyboard itself: it passes each key to the frame, so the
// window never loses its focus (losing it pauses the whole game). Escape always returns the player to Tin Town.
// When the game says the go is over, the launcher puts the score on the game's board and shows the board.
//
// PAD-ARCADE-AND-PAUSE: a pad plays too. Each frame the launcher asks `padControls()` what the controllers hold, read by the app
// through the arcade's controls (src/input-contexts.js), and turns each control pressed or let go into the key it
// stands for, which it then treats as that key.
//
// A game for two says so in its `score` and `over` messages, which then carry the second player's score as `second`: the
// board takes both rows, and the second player is asked for their initials when their score earns a place. A game whose
// monster or cart is out may ask `{arcade: 'continue', player}`; the cabinet answers `{arcade: 'continued', player, ok}`
// once the land has taken the price again (`continued(player)` below says whether it did).
//
// ARCADE-RAIDER-RUN: a game that keeps progress between goes is handed `{arcade: 'progress', progress}` once it says
// `ready` (the record kept under the player's initials, or null), and may send `{arcade: 'keep', progress}` during the
// go; the cabinet keeps a plain record and ignores anything else (src/arcade/cabinet-rule.js, "KEPT PROGRESS").
//
// `done(index)` closes the talk: 0 when the go was played, 1 when the player left before it started, so the open land
// gives the go's scrap back. The boards are kept in the browser's game storage under each game's own key
// (src/arcade/cabinet-rule.js), in no player's profile.
import {arcadeGame, gamePage} from '../../arcade/registry.js';
import {INITIALS, LETTERS, MOST_CONTINUES, cleanInitials, cleanScore, keepProgress, placeFor, readBoard, readProgress,
  stepLetter, withScore, withSecond, writeBoard} from './cabinet-rule.js';
import {createCabinetSound} from './cabinet-sound.js';
import {COLOURS, SCREEN, drawBoard, drawNotice, drawStart} from './cabinet-draw.js';
import {pad} from '../../arcade/kit/letters.js';

// A game that has not said `ready` in this long is closed, and the go's scrap comes back.
export const READY_SECONDS = 10;
const BOARD_SECONDS = 8, BROKEN_SECONDS = 3, BOARD_GRACE = 1;
// Frames the talk may be away while the whole game is not paused before the go counts as gone with its outing.
const AWAY_FRAMES = 30;
export const PLAYED = 0, LEFT = 1;
// On the start screen F is a letter, so Space and Enter start. On the board, F steps back too.
const START_KEYS = ['Space', 'Enter', 'NumpadEnter'];
const BOARD_KEYS = ['Space', 'Enter', 'NumpadEnter', 'KeyF'];
// During a go P stays with the whole game, which pauses, and never reaches the frame. M mutes the cabinet: out in the
// land M opens the map, so the cabinet keeps it.
export const GAME_KEYS = Object.freeze(['KeyP']);
export const MUTE_KEY = 'KeyM';
// PAD-ARCADE-AND-PAUSE: the key each arcade control stands for, and the controls each phase takes from a pad. On the
// start screen use is not taken, since F is a letter of the initials. During a go back is not, so a stray press never
// ends a paid go (Escape on the keyboard still does). On the board use is not, so a use button still held as the talk
// closes cannot pay for the next go.
export const PAD_KEYS = Object.freeze({up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
  fire: 'Space', use: 'KeyF', back: 'Escape'});
const PLAYING = Object.freeze(['up', 'down', 'left', 'right', 'fire', 'use']);
export const PAD_PHASES = Object.freeze({start: Object.freeze(['up', 'down', 'left', 'right', 'fire', 'back']),
  loading: PLAYING, play: PLAYING, board: Object.freeze(['fire', 'back']), broken: Object.freeze(['back'])});

// The keys a pad holds in a phase.
export function padKeys(controls, phase, gameId = null) {
  return new Set((PAD_PHASES[phase] ?? []).filter(name => controls?.[name] === true)
    .map(name => gameId === 'raider-run' && (phase === 'play' || phase === 'loading') ? 'Gamepad' + name[0].toUpperCase() + name.slice(1) : PAD_KEYS[name]));
}
const browserStorage = win => { try { return win?.localStorage ?? null; } catch { return null; } };
const base = () => import.meta.env?.BASE_URL ?? '/';

// The address the game's page opens at.
export function gameAddress(game, {initials, high, seed, muted}) {
  const query = new URLSearchParams({initials: cleanInitials(initials), high: String(cleanScore(high)),
    seed: String(seed >>> 0), muted: muted ? '1' : '0'});
  return base() + gamePage(game.id) + '?' + query;
}

export function mountCabinetScreen(stage, {done, begun, continued, storage, padControls} = {}) {
  const doc = stage.ownerDocument, win = doc.defaultView;
  const store = () => storage ?? browserStorage(win);
  const overlay = () => stage.querySelector('#overlay')?.dataset ?? {};
  const make = (tag, style, text) => {
    const node = doc.createElement(tag);
    Object.assign(node.style, style);
    if (text != null) node.textContent = text;
    return node;
  };
  // Shown and hidden by its display style: an inline display would beat the `hidden` attribute alone.
  const root = make('section', {position: 'absolute', inset: '0', zIndex: '15', display: 'none', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: '1.2vh', background: 'radial-gradient(#1a1412ee, #050405fa 70%)',
    fontFamily: "'Arial Black', 'Segoe UI', Arial, sans-serif"});
  root.className = 'arcade-cabinet';
  root.hidden = true;
  const marquee = make('div', {color: COLOURS.flame, background: '#2a1c16', border: '3px solid #5d3a28', borderRadius: '6px 6px 0 0',
    padding: '.6vh 4vh', fontSize: '3.2vh', letterSpacing: '.5vh', textShadow: `0 0 1.2vh ${COLOURS.ember}`});
  const bezel = make('div', {background: '#14100e', border: '1.6vh solid #2b211c', borderRadius: '2vh',
    boxShadow: 'inset 0 0 3vh #000, 0 0 6vh #000', padding: '1.4vh', lineHeight: '0'});
  const canvas = make('canvas', {height: '74vh', aspectRatio: SCREEN.width + ' / ' + SCREEN.height, imageRendering: 'pixelated',
    display: 'block', borderRadius: '1vh'});
  canvas.width = SCREEN.width;
  canvas.height = SCREEN.height;
  bezel.append(canvas);
  const owner = make('p', {margin: '0', color: '#cfc4ad', fontSize: '1.7vh', letterSpacing: '.1vh', fontFamily: 'inherit'});
  root.append(marquee, bezel, owner);
  const ctx = canvas.getContext('2d');
  // M at the cabinet mutes the cabinet and its games until it is pressed again, for as long as the game runs.
  let cabinetMuted = false;
  const audible = () => !cabinetMuted && overlay().muted !== 'true' && overlay().paused !== 'true';
  const sound = createCabinetSound(win, audible);
  // Keys passed down to the game and still held there, so they can be let go when the game is put away.
  const passed = new Set();
  let run = null, frame = null, tick = 0, last = 0, shown = false, away = 0, awayFrames = 0;
  // The keys down while the launcher is up, and those still down when it closed on a go that ended. A kept key's
  // repeats stay with the cabinet until it is let go, so the land never takes F, Space or Escape held at the cabinet
  // for a fresh press (a held F would pay for another go). A fresh press is the player's again, even if its key-up was
  // missed while the window was away.
  const heldKeys = new Set(), kept = new Set();
  // The keys the pad holds, as the launcher last heard them; the keys it held when the phase changed, a go opened or the
  // launcher came back from the pause, which wait to be let go before they count; everything the pad held at the last
  // read; and the phase of that read.
  const padHeld = new Set(), padWaits = new Set();
  let padLast = new Set(), padPhase = null, padBack = false;

  function start(cabinet) {
    stop();
    // What the pad holds as a go opens (the button that paid for it, say) waits to be let go.
    padWaits.clear();
    padBack = true;
    const game = arcadeGame(cabinet.game);
    const board = game ? readBoard(store(), game) : null;
    marquee.textContent = game ? game.title.toUpperCase() : 'OUT OF ORDER';
    owner.textContent = game ? 'Made good by ' + game.owner : '';
    root.setAttribute('aria-label', game ? game.title + ', the arcade cabinet' : 'The arcade cabinet');
    run = {cabinet, game, board, phase: game ? 'start' : 'broken', seconds: 0, left: game ? 0 : BROKEN_SECONDS,
      letters: [...cleanInitials(cabinet.initials)], at: 0, score: 0, second: null, two: null, highlight: -1, highlightTwo: -1,
      muted: !audible(), handed: false, begun: false, continues: 0};
    if (!root.isConnected) stage.append(root);
    sound.play('arcade.scrap-in');
    show();
  }

  function post(message) {
    try { frame?.contentWindow?.postMessage(message, win.location.origin); } catch {}
  }

  function pass(event) {
    const target = frame?.contentWindow;
    if (!target) return;
    try {
      const Maker = target.KeyboardEvent ?? win.KeyboardEvent;
      target.dispatchEvent(new Maker(event.type, {code: event.code, key: event.key, repeat: !!event.repeat,
        bubbles: true, cancelable: true}));
    } catch {}
  }

  // Keys the game was holding are let go, so nothing stays held while the game is away.
  function letGo() {
    for (const code of passed) pass({type: 'keyup', code, key: '', repeat: false});
    passed.clear();
  }

  function openGame() {
    const {game, cabinet} = run;
    frame = doc.createElement('iframe');
    frame.className = 'arcade-game';
    frame.title = game.title;
    // The frame never takes the keyboard or the mouse: the launcher keeps both and passes the keys on.
    frame.tabIndex = -1;
    frame.setAttribute('allow', 'autoplay');
    Object.assign(frame.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', border: '0',
      background: '#000', pointerEvents: 'none', zIndex: '1'});
    frame.src = gameAddress(game, {initials: run.letters.join(''), high: run.board.rows[0]?.score ?? 0,
      seed: cabinet.seed, muted: !audible()});
    root.append(frame);
    run.phase = 'loading';
    run.left = READY_SECONDS;
  }

  function closeGame() {
    letGo();
    frame?.remove();
    frame = null;
  }

  // The go's score goes on the board if it earns a place. The board is read again first: it is the laptop's, and only
  // the newest copy is written over.
  function keepScore(score) {
    run.score = cleanScore(score);
    const latest = readBoard(store(), run.game);
    run.highlight = placeFor(latest, run.score);
    run.board = withScore(latest, {initials: run.letters.join(''), score: run.score});
    if (run.highlight >= 0) writeBoard(store(), run.board, run.game);
  }

  function finish(index) {
    closeGame();
    run.phase = 'done';
    run.result = index;
  }

  // The second player's initials: asked for when their score earns a row once the first player's is on the board.
  function keepSecond() {
    const two = run.two, latest = readBoard(store(), run.game);
    const {board, places} = withSecond(latest, {initials: two.letters.join(''), score: two.score}, run.highlight);
    run.board = board;
    run.highlight = places[0];
    run.highlightTwo = places[1];
    if (places.some(place => place >= 0)) writeBoard(store(), board, run.game);
    run.two = null;
    run.phase = 'board';
    run.left = BOARD_SECONDS;
  }

  function over(score, second) {
    closeGame();
    keepScore(score);
    if (second != null) run.second = cleanScore(second);
    if (run.highlight >= 0) sound.play('arcade.high-score');
    // The first player's row is on the board already; the second is put on once they have said their initials.
    if (run.second != null && placeFor(run.board, run.second) >= 0) {
      run.two = {score: run.second, letters: [...'AAA'], at: 0, since: run.seconds};
      run.at = 0;
      run.phase = 'second';
      return;
    }
    run.phase = 'board';
    run.left = BOARD_SECONDS;
  }

  // A game asks for another go for a monster or a cart that is out. The land takes the price, or says it cannot.
  function askContinue(player) {
    const ok = run.phase === 'play' && run.continues < MOST_CONTINUES && continued?.(player) === true;
    if (ok) run.continues++;
    post({arcade: 'continued', player, ok});
  }

  function hear(event) {
    if (!run || !frame || event.source !== frame.contentWindow || event.origin !== win.location.origin) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.arcade === 'ready' && run.phase === 'loading') {
      run.phase = 'play';
      // A pause or mute sent while the page was still opening may have reached its blank first page: say both again.
      run.muted = !audible();
      post({arcade: 'muted', muted: run.muted});
      if (!shown) post({arcade: 'pause'});
      post({arcade: 'progress', progress: readProgress(store(), run.game, run.letters.join(''))});
    }
    else if (data.arcade === 'keep' && run.phase === 'play') keepProgress(store(), run.game, run.letters.join(''), data.progress);
    else if (data.arcade === 'score' && run.phase === 'play') {
      run.score = cleanScore(data.score);
      if (data.second != null) run.second = cleanScore(data.second);
    }
    else if (data.arcade === 'continue') askContinue(data.player === 1 ? 1 : 0);
    else if (data.arcade === 'over' && (run.phase === 'play' || run.phase === 'loading')) over(data.score, data.second);
  }
  win.addEventListener('message', hear);

  // Out of sight while the whole game is paused (the pause menu is drawn under the talk's layer): the game is told to
  // pause and holds still, and carries on where it stopped when its talk comes back.
  function hide() {
    if (tick) win.cancelAnimationFrame(tick);
    tick = 0;
    if (!shown) return;
    shown = false;
    if (run?.phase === 'done') for (const code of heldKeys) kept.add(code);
    heldKeys.clear();
    // What the pad holds when the launcher comes back is read again then (see readPad).
    padHeld.clear();
    padBack = true;
    letGo();
    post({arcade: 'pause'});
    root.hidden = true;
    root.style.display = 'none';
    awayFrames = 0;
    if (run && !away) away = win.requestAnimationFrame(watchAway);
  }

  // While its talk is away, the launcher watches the whole game. A pause keeps the go waiting. A go that has ended, or
  // a talk gone for AWAY_FRAMES frames while the game is not paused (its outing ended), puts the game away for good.
  function watchAway() {
    away = 0;
    if (shown || !run) return;
    awayFrames = overlay().paused === 'true' ? 0 : awayFrames + 1;
    if (run.phase === 'done' || awayFrames >= AWAY_FRAMES) return stop();
    away = win.requestAnimationFrame(watchAway);
  }

  function unwatch() {
    if (away) win.cancelAnimationFrame(away);
    away = 0;
  }

  function show() {
    if (!run || shown) return;
    unwatch();
    shown = true;
    root.hidden = false;
    root.style.display = 'flex';
    post({arcade: 'resume'});
    last = win.performance?.now?.() ?? 0;
    tick = win.requestAnimationFrame(step);
  }

  function stop() {
    hide();
    unwatch();
    closeGame();
    run = null;
  }

  function draw() {
    if (run.phase === 'done') return;
    if (run.phase === 'start') return drawStart(ctx, {game: run.game, letters: run.letters, at: run.at, seconds: run.seconds});
    if (run.phase === 'loading') return drawNotice(ctx, ['STARTING ' + run.game.title.toUpperCase()], run.seconds);
    if (run.phase === 'second') return drawStart(ctx, {game: run.game, letters: run.two.letters, at: run.at, seconds: run.seconds,
      label: 'PLAYER 2 INITIALS', go: 'SPACE OR ENTER KEEPS THEM'});
    if (run.phase === 'broken') return drawNotice(ctx, ["THE CABINET WON'T START", 'YOUR SCRAP COMES BACK'], run.seconds);
    if (run.phase === 'board') drawBoard(ctx, run.board, {highlight: [run.highlight, run.highlightTwo], seconds: run.seconds, game: run.game,
      foot: [run.highlight === 0 ? 'A NEW HIGH SCORE!' : run.highlight > 0 ? 'YOU MADE THE BOARD!' :
        'YOUR SCORE ' + pad(run.score), run.second != null ? 'PLAYER 2 ' + pad(run.second) : '', 'PRESS FIRE TO GO BACK TO TIN TOWN']});
  }

  function step(now) {
    tick = win.requestAnimationFrame(step);
    const dt = Math.max(0, Math.min(.1, ((now ?? last) - last) / 1000));
    last = now ?? last;
    if (!run) return;
    readPad();
    if (!run) return;
    if (overlay().paused !== 'true' && !doc.hidden) {
      run.seconds += dt;
      if (['loading', 'board', 'broken'].includes(run.phase)) run.left -= dt;
      if (run.phase === 'loading' && run.left <= 0) {
        closeGame();
        run.phase = 'broken';
        run.left = BROKEN_SECONDS;
      } else if (run.phase === 'broken' && run.left <= 0) finish(LEFT);
      else if (run.phase === 'board' && run.left <= 0) finish(PLAYED);
    }
    const muted = !audible();
    if (frame && muted !== run.muted) post({arcade: 'muted', muted});
    run.muted = muted;
    if (run.phase !== 'play') draw();
    // What the launcher shows, for the browser scene's waits: read only.
    for (const [name, value] of [['phase', run.phase], ['score', run.score], ['game', run.game?.id ?? '']])
      if (root.dataset[name] !== String(value)) root.dataset[name] = String(value);
    // ARCADE-CABINET-MENDS: the go has started once its game is playing on the screen; the outing is told, so that a
    // quit or a save from here on keeps the go spent (docs/ARCADE.md). A go on its board, or ended as played, has
    // started too, even if its game skipped straight to `over`. Asked again until the game takes it.
    const started = run.phase === 'play' || run.phase === 'second' || run.phase === 'board' || (run.phase === 'done' && run.result === PLAYED);
    if (started && !run.begun) run.begun = begun?.() === true;
    // The talk closes and the open land hears how. Asked again until the game takes it.
    if (run.phase === 'done' && !run.handed) run.handed = done?.(run.result) !== false;
  }

  const swallow = event => { event.preventDefault(); event.stopImmediatePropagation(); };

  // The pad's controls, as keys: each one let go, then each one newly pressed, through the same path as the keyboard's.
  const padEvent = (type, code) => ({type, code, key: '', repeat: false, pad: true, ctrlKey: false, metaKey: false,
    altKey: false, preventDefault() {}, stopImmediatePropagation() {}});
  function readPad() {
    const controls = padControls?.() ?? null;
    const down = new Set(Object.keys(PAD_KEYS).filter(name => controls?.[name] === true).map(name => PAD_KEYS[name]));
    // A control already down when the phase changes, or when the launcher comes back from the pause, waits to be let go
    // before it counts: A or B pressed on the pause card never starts or leaves a go, a button held as a go ends never
    // skips its board, and X held from the start screen never reaches the game. During a go, what the player held
    // through the pause is pressed again, as a player still holding the stick expects.
    if (padBack) {
      if (PAD_PHASES[run.phase] !== PLAYING) for (const code of down) padWaits.add(code);
    } else if (run.phase !== padPhase) for (const code of down) if (padLast.has(code) && !padHeld.has(code)) padWaits.add(code);
    padPhase = run.phase;
    padBack = false;
    padLast = down;
    for (const code of [...padWaits]) if (!down.has(code)) padWaits.delete(code);
    const holding = new Set([...padKeys(controls, run.phase)].filter(code => !padWaits.has(code)));
    // A key the keyboard still holds stays held in the game when the pad lets go of it.
    for (const code of [...padHeld]) if (!holding.has(code)) {
      padHeld.delete(code);
      if (run.game.id === 'raider-run' || !heldKeys.has(code)) key(padEvent('keyup', code));
    }
    for (const code of holding) if (!padHeld.has(code) && run && shown) { padHeld.add(code); key(padEvent('keydown', code)); }
  }

  function escape() {
    // The second player's row is put on as it stands: they had played their go.
    if (run.phase === 'second') {
      keepSecond();
      return finish(PLAYED);
    }
    if (run.phase === 'play') {
      keepScore(run.score);
      // The second player's row, if it earns a place, goes on as AAA: they had no chance to type.
      if (run.second != null && placeFor(run.board, run.second) >= 0) {
        run.two = {score: run.second, letters: [...'AAA'], at: 0, since: run.seconds};
        keepSecond();
      }
      return finish(PLAYED);
    }
    finish(run.phase === 'board' ? PLAYED : LEFT);
  }

  function startKey(event) {
    // On the second player's screen the letters are theirs; the start screen's are the first player's.
    const letters = run.phase === 'second' ? run.two.letters : run.letters;
    const letter = /^Key([A-Z])$/.exec(event.code)?.[1];
    if (letter && LETTERS.includes(letter)) {
      if (event.repeat) return;
      letters[run.at] = letter;
      run.at = Math.min(INITIALS - 1, run.at + 1);
    } else if (event.code === 'Backspace' || event.code === 'ArrowLeft') run.at = Math.max(0, run.at - 1);
    else if (event.code === 'ArrowRight') run.at = Math.min(INITIALS - 1, run.at + 1);
    else if (event.code === 'ArrowUp') letters[run.at] = stepLetter(letters[run.at], 1);
    else if (event.code === 'ArrowDown') letters[run.at] = stepLetter(letters[run.at], -1);
    else if (START_KEYS.includes(event.code) && !event.repeat) {
      // Players still mashing fire when the go ended must not skip the second player's initials.
      if (run.phase !== 'second') openGame();
      else if (run.seconds - run.two.since >= BOARD_GRACE) keepSecond();
    }
  }

  // Every key while the launcher is up. Returns true when the talk underneath must not see the key.
  function key(event) {
    const down = event.type === 'keydown';
    if (!event.pad && kept.has(event.code)) {
      if (!down) {
        kept.delete(event.code);
        return true;
      }
      if (event.repeat) {
        swallow(event);
        return true;
      }
      kept.delete(event.code);
    }
    if (!run || !shown) return false;
    // The pad's keys are not the keyboard's: they never stay kept for the land after the launcher closes.
    if (!event.pad && down) heldKeys.add(event.code);
    else if (!event.pad) heldKeys.delete(event.code);
    // A key let go with Ctrl, Alt or the system key down still reaches a game that was holding it.
    if (down && (event.ctrlKey || event.metaKey || event.altKey)) return false;
    if (run.phase === 'play' || run.phase === 'loading') {
      if (GAME_KEYS.includes(event.code)) return true;
      swallow(event);
      if (event.code === 'Escape') {
        if (down && !event.repeat) escape();
        return true;
      }
      if (event.code === MUTE_KEY) {
        if (down && !event.repeat) cabinetMuted = !cabinetMuted;
        return true;
      }
      // A key the pad still holds stays held in the game when the keyboard lets go of it.
      if (run.game.id !== 'raider-run' && !down && !event.pad && padHeld.has(event.code)) return true;
      const name = event.pad && run.game.id === 'raider-run' ? Object.keys(PAD_KEYS).find(name => PAD_KEYS[name] === event.code) : null;
      const code = name ? 'Gamepad' + name[0].toUpperCase() + name.slice(1) : event.code;
      if (down) passed.add(code);
      else passed.delete(code);
      pass({...event, type: event.type, code, key: event.key, repeat: event.repeat});
      return true;
    }
    swallow(event);
    if (!down) return true;
    if (event.code === 'Escape') {
      if (!event.repeat && run.phase !== 'done') escape();
      return true;
    }
    if (run.phase === 'start' || run.phase === 'second') startKey(event);
    else if (run.phase === 'board' && BOARD_KEYS.includes(event.code) && !event.repeat &&
      run.left < BOARD_SECONDS - BOARD_GRACE) finish(PLAYED);
    return true;
  }

  return {
    get isOpen() { return !!run && shown; },
    get phase() { return run?.phase ?? null; },
    get frame() { return frame; },
    get muted() { return cabinetMuted; },
    start, show, hide, stop, key,
    dispose() {
      stop();
      win.removeEventListener('message', hear);
      sound.dispose();
      root.remove();
    },
  };
}
