// RADIO-HOME-KEEPERS and RADIO-RAID-MATCHES-DEFENCE: one 100-seed measurement for tools/test-radio-home.mjs, run in its own
// process. First argument, the mode: `player` (the steady player of tools/holdout-home-player.mjs with every keeper at post),
// `alone-braced` (the keepers alone, the fence braced with timber), `alone` (the keepers alone, the fence as the probe has it)
// or `plain` (the player with the keepers' rule off). Then any of `folk=a,b,c` (who has moved in; the default is every keeper),
// `no-second` (no second tower, so no Rook and Wren), `word=Hunting`, `difficulty=hard`, `seeds=50`, and `bare` (the probe
// ground with Hetty only, as the card's bare ground). Prints one JSON line.
import {keeperHome, probeHome, measureHome} from './holdout-home-player.mjs';
const [mode = 'player', ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map(arg => arg.includes('=') ? arg.split('=') : [arg, true]));
const folk = opt.bare ? ['hetty'] : opt.folk ? opt.folk.split(',') : undefined;
const home = keeperHome(probeHome(), {braced: mode.includes('braced'), second: !opt['no-second'] && !opt.bare, ...(folk ? {folk} : {})});
const word = (opt.word ?? 'War party').replace('_', ' '), difficulty = opt.difficulty ?? 'easy', seeds = Number(opt.seeds ?? 100);
const result = measureHome(word, difficulty, seeds, {home, keepers: mode !== 'plain', alone: mode.startsWith('alone')});
console.log(JSON.stringify({wins: result.wins, line: result.line}));
