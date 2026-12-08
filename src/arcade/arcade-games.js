// The cabinet's owner and its games (docs/board/cards/ARCADE-CABINET-1.md, "Design"). Pure: no DOM and no Three.js.
//
// The cabinet in the forge shed is Odessa's. She found it dead at the Dead Mall, carried it home and made it run.
// It plays one game now, HOLD THE WALL. Later, Odessa may treat a player Tin Town thinks well of to a second game,
// a new one and quite different. The cabinet is built for that: a game is an entry here (its rules, its price, its
// board) and an entry in src/arcade/arcade-screens.js (its pictures, sounds and help line). The cabinet's screen,
// the open land's part, the talk that carries a go and the cabinet in the shed take a game by its id and need no
// change for a second one.
//
// A game's rules are a module with newGo(seed), stepGo(go, input, dt) and endGo(go), STEP_SECONDS and FIELD, the
// screen's size in points (every game on this cabinet draws on the same 224 by 288 screen). A go has `score`, `wave`
// (how far the go got, which the board shows) and `over`. Input is {move, fire, up, down, back}
// (src/arcade/cabinet-controls.js).
import * as holdTheWall from './hold-the-wall.js';

export const ARCADE_OWNER = Object.freeze({id: 'odessa', name: 'Odessa', initials: 'ODE'});

const rows = list => Object.freeze(list.map(([initials, score, wave]) => Object.freeze({initials, score, wave})));

export const ARCADE_GAMES = Object.freeze([
  Object.freeze({
    id: 'hold-the-wall',
    title: 'Hold the Wall',
    marquee: 'HOLD THE WALL',
    // Ten scrap a go: a hundredth of an hour's arena pay, and more than a wash (the card's "The price").
    price: 10,
    rules: holdTheWall,
    // Each game keeps its own board under its own key in the browser's game storage.
    boardKey: 'duel_arcade_hold_the_wall_v1',
    reached: 'WAVE',
    // Tin Town's people are on the board from the start, so there is always a score to beat; a first go in which
    // the player never moves still beats the bottom row.
    startingRows: rows([
      ['ODE', 4000, 9], ['SOL', 3000, 7], ['MOS', 2400, 6], ['FIN', 1800, 5],
      ['DOT', 1400, 4], ['CIN', 1000, 4], ['WIM', 400, 3], ['TAL', 150, 2],
    ]),
  }),
]);

// The game the cabinet plays unless Odessa has offered another.
export const FIRST_GAME = ARCADE_GAMES[0];
export const arcadeGame = id => ARCADE_GAMES.find(game => game.id === id) ?? null;
