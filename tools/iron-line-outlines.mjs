// Kept for existing model rebuild commands.
import {fileURLToPath} from 'node:url';
import {writeDam} from './world-outlines.mjs';
export {readModelParts, damOutline} from './world-outlines.mjs';
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--write')) writeDam();
