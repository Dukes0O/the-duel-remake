// Kept for existing model rebuild commands.
import {fileURLToPath} from 'node:url';
import {writeShips} from './world-outlines.mjs';
export {loadShipsArt, shipsOutline} from './world-outlines.mjs';
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--write')) await writeShips();
