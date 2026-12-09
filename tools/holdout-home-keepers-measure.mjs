// RADIO-HOME-KEEPERS: one 100-seed measurement at Easy and War party for tools/test-radio-home.mjs, run in its own process.
// Modes: `player` (the steady player of tools/holdout-home-player.mjs with every keeper at post), `alone-braced` (the keepers
// alone, the fence braced with timber) and `alone` (the keepers alone, the fence as the probe has it). Prints one JSON line.
import {keeperHome, probeHome, measureHome} from './holdout-home-player.mjs';
const mode = process.argv[2] ?? 'player';
// A third argument names who has moved in (a comma list), for tuning one keeper at a time; the default is every keeper. A fourth, `no-second`, leaves out the second tower (and so Rook and Wren).
const folk = process.argv[3] ? process.argv[3].split(',') : undefined;
const home = keeperHome(probeHome(), {braced: mode.includes('braced'), second: process.argv[4] !== 'no-second', ...(folk ? {folk} : {})});
const result = measureHome('War party', 'easy', 100, {home, keepers: mode !== 'plain', alone: mode.startsWith('alone')});
console.log(JSON.stringify({wins: result.wins, line: result.line}));
