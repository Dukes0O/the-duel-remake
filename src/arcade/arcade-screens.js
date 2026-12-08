// The pictures, sounds and help line of each game on the cabinet, by the game's id (src/arcade/arcade-games.js holds
// the rules side). A game's screen is a module with drawGo(ctx, go, look), drawTitle(ctx, seconds), SOUNDS (its cues),
// EVENT_CUES (its rules' events, and the cue each plays) and HELP (the line under the cabinet's screen).
// A second game adds its screen file and one entry here.
import * as holdTheWall from './hold-the-wall-screen.js';

export const GAME_SCREENS = Object.freeze({'hold-the-wall': holdTheWall});
export const gameScreen = id => GAME_SCREENS[id] ?? null;
