// The cabinet's screen during a go (docs/board/cards/ARCADE-CABINET-1.md, "Design"). The talk view
// (src/story/talk-view.js) hands it a talk whose page carries `cabinet`: {game, go, seed, price}. The go was already
// paid for by the open land's part (src/world/open/parts/arcade.js); this screen only plays it, keeps the game's
// high-score board, and says `done` when the player steps back.
//
// It plays the game the page names (src/arcade/arcade-games.js for its rules, src/arcade/arcade-screens.js for its
// pictures and sounds; HOLD THE WALL now) at the game's fixed step, sixty a second, so a fast or slow laptop plays
// the same game, and it holds still while the game is paused. It draws the initials and the board with
// src/arcade/cabinet-draw.js, plays src/arcade/cabinet-sound.js and reads src/arcade/cabinet-controls.js.
// Each game's board is kept in the browser's game storage under its own key (src/arcade/cabinet-rule.js), in no
// player's profile.
import {FIRST_GAME, arcadeGame} from './arcade-games.js';
import {gameScreen} from './arcade-screens.js';
import {INITIALS, LETTERS, placeFor, readBoard, stepLetter, withScore, writeBoard} from './cabinet-rule.js';
import {PASSED_KEYS, cabinetInput, cabinetKey} from './cabinet-controls.js';
import {CABINET_CUES, createCabinetSound} from './cabinet-sound.js';
import {COLOURS, SCREEN, drawBoard, drawInitials} from './cabinet-draw.js';

const OVER_SECONDS = 2.5, BOARD_SECONDS = 6, QUIT_SECONDS = 2, LETTER_REPEAT = .2;
const browserStorage = win => { try { return win?.localStorage ?? null; } catch { return null; } };

export function mountCabinetScreen(stage, {done, storage} = {}) {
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
  const help = make('p', {margin: '0', color: '#cfc4ad', fontSize: '1.7vh', letterSpacing: '.1vh', fontFamily: 'inherit'});
  root.append(marquee, bezel, help);
  const ctx = canvas.getContext('2d');
  const sound = createCabinetSound(win, () => overlay().muted !== 'true' && overlay().paused !== 'true');
  // Keys held now, and keys pressed since the last step: a tap shorter than a frame still counts for one step.
  const keys = new Set(), tapped = new Set();
  let run = null, frame = 0, last = 0, shown = false;

  function cue(name) { if (name) sound.play(name, run?.cues ?? CABINET_CUES); }
  function pads() {
    try { return [...(win.navigator?.getGamepads?.() ?? [])].filter(Boolean); } catch { return []; }
  }

  function start(cabinet) {
    // A game this cabinet does not know (an older or newer page) plays the first game.
    const game = arcadeGame(cabinet.game) ?? FIRST_GAME, screen = gameScreen(game.id);
    const board = readBoard(store(), game);
    marquee.textContent = game.marquee;
    help.textContent = screen.HELP;
    root.setAttribute('aria-label', game.title + ', the cabinet in the forge shed');
    run = {cabinet, game, screen, rules: game.rules, cues: {...CABINET_CUES, ...screen.SOUNDS},
      go: game.rules.newGo(cabinet.seed || 1), phase: 'play', seconds: 0, left: 0, board,
      high: board.rows[0]?.score ?? 0, quitSeconds: 0, letters: [...'AAA'], at: 0, letterSeconds: 0,
      highlight: -1, input: {}, lastInput: {}, handed: false};
    keys.clear();
    tapped.clear();
    if (!root.isConnected) stage.append(root);
    cue('arcade.scrap-in');
    show();
  }

  // Out of sight while the game is paused (the pause menu is drawn under the talk's layer): the go waits, holding
  // still, and carries on where it stopped when its talk comes back.
  function hide() {
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
    shown = false;
    keys.clear();
    tapped.clear();
    root.hidden = true;
    root.style.display = 'none';
  }

  function show() {
    if (!run || shown) return;
    shown = true;
    root.hidden = false;
    root.style.display = 'flex';
    last = win.performance?.now?.() ?? 0;
    frame = win.requestAnimationFrame(tick);
  }

  function stop() {
    hide();
    run = null;
  }

  // Edges of the joystick and the held keys, for the screens after a go.
  const rose = name => !!run.input[name] && !run.lastInput[name];

  function takeLetter() {
    run.at++;
    if (run.at < INITIALS) return;
    const entry = {initials: run.letters.join(''), score: run.go.score, wave: run.go.wave};
    // Read the board again first: it is the laptop's, and only the newest copy is written over.
    const latest = readBoard(store(), run.game);
    run.highlight = placeFor(latest, entry.score);
    run.board = withScore(latest, entry);
    writeBoard(store(), run.board, run.game);
    showBoard();
  }

  function showBoard() {
    run.phase = 'board';
    run.left = BOARD_SECONDS;
  }

  function finishGo() {
    run.phase = 'over';
    run.left = OVER_SECONDS;
  }

  function step(dt) {
    run.seconds += dt;
    run.lastInput = run.input;
    run.input = cabinetInput(tapped.size ? new Set([...keys, ...tapped]) : keys, pads());
    tapped.clear();
    if (run.phase === 'play') {
      if (rose('back')) {
        if (run.quitSeconds > 0) {
          for (const event of run.rules.endGo(run.go)) cue(run.screen.EVENT_CUES[event.type]);
          return finishGo();
        }
        run.quitSeconds = QUIT_SECONDS;
      }
      run.quitSeconds = Math.max(0, run.quitSeconds - dt);
      run.left += dt;
      const {STEP_SECONDS: each, stepGo} = run.rules;
      while (run.left >= each && !run.go.over) {
        run.left -= each;
        for (const event of stepGo(run.go, run.input, each)) cue(run.screen.EVENT_CUES[event.type]);
      }
      if (run.go.over) finishGo();
      return;
    }
    run.left -= dt;
    if (run.phase === 'over') {
      if (run.left > 0) return;
      if (placeFor(run.board, run.go.score) >= 0) {
        run.phase = 'initials';
        cue('arcade.high-score');
      } else showBoard();
      return;
    }
    if (run.phase === 'initials') {
      run.letterSeconds = Math.max(0, run.letterSeconds - dt);
      const way = run.input.up ? 1 : run.input.down ? -1 : 0;
      if (way && (rose('up') || rose('down') || run.letterSeconds <= 0)) {
        run.letters[run.at] = stepLetter(run.letters[run.at], way);
        run.letterSeconds = LETTER_REPEAT;
      }
      if (rose('fire')) takeLetter();
      return;
    }
    if (run.phase === 'board' && (run.left <= 0 || (run.left < BOARD_SECONDS - 1 && rose('fire')))) run.phase = 'done';
  }

  function draw() {
    if (!run) return;
    if (run.phase === 'initials') return drawInitials(ctx, {score: run.go.score, letters: run.letters, at: run.at, seconds: run.seconds});
    if (run.phase === 'board' || run.phase === 'done') return drawBoard(ctx, run.board, {highlight: run.highlight, reached: run.game.reached,
      seconds: run.seconds, foot: run.phase === 'done' ? '' : 'FIRE TO STEP BACK'});
    run.screen.drawGo(ctx, run.go, {high: run.high, seconds: run.seconds, over: run.phase === 'over',
      notice: run.quitSeconds > 0 ? 'PRESS B AGAIN TO STEP AWAY' : ''});
  }

  function tick(now) {
    frame = win.requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(.1, ((now ?? last) - last) / 1000));
    last = now ?? last;
    if (!run) return;
    // Paused, or the window hidden: the go holds still, as the rest of the game does.
    if (overlay().paused !== 'true' && !doc.hidden) step(dt);
    draw();
    // What the screen shows, for the browser scene's waits: read only.
    for (const [name, value] of [['phase', run.phase], ['wave', run.go.wave], ['score', run.go.score]])
      if (root.dataset[name] !== String(value)) root.dataset[name] = String(value);
    // The player has stepped back: the talk closes, and the open land hears it. Asked again until the game takes it.
    if (run?.phase === 'done' && !run.handed) run.handed = done?.() !== false;
  }

  // Keys while the cabinet is up. Returns true when the conversation underneath must not see the key.
  function key(event) {
    if (!run || event.ctrlKey || event.metaKey || event.altKey) return false;
    if (event.code === 'Escape') return false;
    if (event.type === 'keyup') {
      keys.delete(event.code);
      return true;
    }
    if (PASSED_KEYS.includes(event.code)) return true;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return true;
    if (run.phase === 'initials') {
      const letter = /^Key([A-Z])$/.exec(event.code)?.[1];
      if (letter && LETTERS.includes(letter)) {
        run.letters[run.at] = letter;
        takeLetter();
        return true;
      }
      if (event.code === 'Backspace' && run.at > 0) { run.at--; return true; }
    }
    if (cabinetKey(event.code)) { keys.add(event.code); tapped.add(event.code); }
    return true;
  }

  return {
    get isOpen() { return !!run && shown; },
    get phase() { return run?.phase ?? null; },
    start, show, hide, stop, key,
    // For the browser scene's pictures: the go on the screen, read only.
    get go() { return run?.go ?? null; },
    dispose() { stop(); sound.dispose(); root.remove(); },
  };
}
