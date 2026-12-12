// Tin Town's arcade: every game, one line each (docs/ARCADE.md). Adding a game means its folder,
// arcade/games/<id>/, and one line here; nothing else changes. Both builds, the cabinet's model and solid in its
// building, the open land's part and the high-score boards all read this list. Pure data: no DOM, no Three.js, and it
// imports nothing.
//
// A line:
//   id       the game's folder name: lower-case words joined by dashes.
//   title    as the prompt and the start screen say it.
//   price    scrap for one go, taken once when the go starts.
//   best     the top score of the starting board (Odessa's); the people of Tin Town below her in steps.
//   how      up to four short lines for the start screen: how to play, in the cabinet's block letters.
//   cabinet  the kind of cabinet it plays on. One kind so far: 'upright'.
//   owner    whose cabinet it is: the marquee says MADE GOOD BY that name.
//   house    the Tin Town building it stands in, one a player can enter.
//   at       the spot on that building's floor, in metres from its centre: across (east positive), then down the
//            room (south, the door's side, positive).
//   facing   the way its screen faces into the room: 'north', 'east', 'south' or 'west'.
//   reach    who finds its cabinet: 'preview' while it waits for Claude to play a go of it, when it stands only where
//            the development switch arcade-preview is on (Preview); 'players' after, wherever the arcade is on
//            (docs/ARCADE.md, "How a new game waits"). A new game is added with 'preview'.
const line = row => Object.freeze({...row, how: Object.freeze([...row.how]), at: Object.freeze([...row.at])});

export const ARCADE_GAMES = Object.freeze([
  // ARCADE-CABINET-1: Odessa found the cabinet dead at the Dead Mall, carried it home and made it run. It stands
  // against the east wall of her forge shed, in the south half of the room, out of the way of her work and the door.
  // Ten scrap a go: a hundredth of an hour's arena pay, and more than a wash. ARCADE-HOLD-THE-WALL-MECHANICS: it plays
  // the mechanics of the 1978 invaders machines, and Odessa's best is set to their scoring (about eight waves).
  line({id: 'hold-the-wall', title: 'Hold the Wall', price: 10, best: 8000,
    how: ['LEFT AND RIGHT MOVE', 'SPACE OR F FIRES', 'SHOOT THE MARCHING RAIDERS', 'HIDE BEHIND THE BUNKERS'],
    cabinet: 'upright', owner: 'Odessa', house: 'forge-shed', at: [2.05, 1.35], facing: 'west', reach: 'preview'}),
  // ARCADE-JUNK-GIANT: Odessa's scrap giant, and Big Henny, climb the towns and smash them. Fifteen scrap a go, and the
  // same to continue; it stands by the forge shed's north wall, clear of the door and the work.
  // ARCADE-RAIDER-RUN: the three cabinets share the shed's east strip, the only floor left (docs/board/questions/
  // ARCADE-RAIDER-RUN.md): Hold the Wall 15 cm further south along the east wall, Junk Giant at the strip's north end.
  line({id: 'junk-giant', title: 'Junk Giant', price: 15, best: 20000,
    how: ['ARROWS MOVE AND CLIMB', 'SPACE PUNCHES AND F JUMPS', 'EAT PEOPLE AND FOOD', 'PLAYER 2 USES IJKL, U AND O'],
    cabinet: 'upright', owner: 'Odessa', house: 'forge-shed', at: [2.05, -0.25], facing: 'north', reach: 'preview'}),
  // ARCADE-RAIDER-RUN: the arcade's third game, a car over the Scablands shooting raiders, with Sky Force Reloaded's
  // mechanics. Ten scrap a go; it stands between the other two with its screen to the east, and its player stands
  // between it and the east wall.
  line({id: 'raider-run', title: 'Raider Run', price: 10, best: 25000,
    how: ['ARROWS STEER AND GUNS FIRE', 'SPACE IS THE BIG ONE', 'STOP OVER PEOPLE TO SAVE THEM', 'PLAYER 2 USES THE JOYSTICK'],
    cabinet: 'upright', owner: 'Odessa', house: 'forge-shed', at: [1.45, 0.55], facing: 'east', reach: 'preview'}),
]);

export const CABINET_KINDS = Object.freeze(['upright']);
export const FACINGS = Object.freeze(['north', 'east', 'south', 'west']);
export const REACHES = Object.freeze(['preview', 'players']);

export const arcadeGame = id => ARCADE_GAMES.find(game => game.id === id) ?? null;
// The game's entry page, from the root the game is served at.
export const gamePage = id => `arcade/games/${id}/index.html`;
