// The arcade's game pages for both builds (docs/ARCADE.md): one entry page for each game in the registry, so adding
// a game to arcade/registry.js adds its page to the game's build and to the checks' build with nothing else changed.
import {fileURLToPath} from 'node:url';
import {ARCADE_GAMES, gamePage} from '../arcade/registry.js';

export const arcadePages = Object.freeze(Object.fromEntries(ARCADE_GAMES.map(game =>
  ['arcade-' + game.id, fileURLToPath(new URL('../' + gamePage(game.id), import.meta.url))])));
