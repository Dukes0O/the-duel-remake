// Raider Run's balance with crates on, in bands (docs/board/cards/RAIDER-RUN-POWER-UPS.md, "The crate rate, ruled").
// It exists to catch a change that deletes losing. As first merged, a crate every 4 kills let every kind of player clear
// stage 1 on Normal 40 times in 40. This suite plays stage 1, 40 seeds a case, on Normal and Hard, as four kinds of
// player, all with a human's reactions (tools/raider-run-bot.mjs `humanly`, which the rules suite tunes to clear stage 1
// about half the time with crates off):
//   ignores crates: steers for raiders and people only;
//   takes about half: steers for about half the crates it sees, chosen once per crate;
//   takes every crate: steers for every crate it sees;
//   careless: plays like the first for 20 seconds, then lets go of the controls. Since RAIDER-RUN-PICKUPS-MISSED a car
//     takes a crate on first contact, even standing still (37946041b), and a go ends 120 seconds after the last press
//     (5390431f9); before that, the still car went on firing by itself and cleared stage 1. On 12 December it took 16
//     crates in 40 goes on Normal and 25 on Hard (never more than 2 in one go), and every one was wrecked, at about
//     88 and 78 seconds, before the two-minute end came. Its numbers are printed and must stay below the first player's.
// The bands, from the ruling: on Normal the player who ignores crates clears between 16 and 28 of 40 (measured 23 on
// 12 December 2026), and Hard is below Normal for every kind of player. RAIDER-RUN-PICKUPS-MISSED moves these numbers:
// a still car collecting crates changes what a careless player gets. It takes several minutes alone, so it is a night
// suite (NIGHT_ONLY_SUITES in tools/run-tests.mjs); a card that changes Raider Run's balance names it as its check.
import * as R from '../arcade/games/raider-run/rules.js';
import {bot, crateHunter} from './raider-run-bot.mjs';

const SEEDS = Array.from({length: 40}, (_, i) => i + 1);
let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.error('FAIL ' + what); } else console.log('ok ' + what); };

// A human's reactions around any choice of steering: it looks again every 0.15 s or so and now and then lets go of the stick.
const reacting = (choose, seed) => {
  let held = {}, until = 0, n = seed * 7919;
  const rnd = () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return n / 0x7fffffff; };
  return go => {
    if (go.seconds >= until) { held = choose(go); until = go.seconds + .15 * (.5 + rnd()); if (rnd() < .4) held = {...held, dx: 0}; }
    const out = {...held}; held = {...held, special: false}; return out;
  };
};
// Steers for a crate only when it chose to, once per crate, about half the time.
const someCrates = seed => {
  const want = new Map(); let n = seed * 104729;
  const rnd = () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return n / 0x7fffffff; };
  return reacting(go => {
    for (const p of go.pickups) if (!want.has(p.id)) want.set(p.id, rnd() < .5);
    const seen = go.pickups; go.pickups = seen.filter(p => want.get(p.id));
    const out = crateHunter(go); go.pickups = seen; return out;
  }, seed);
};
const careless = seed => { const play = reacting(bot, seed); return go => go.stageTime < 20 ? play(go) : {}; };
const PLAYERS = {'ignores crates': s => reacting(bot, s), 'takes about half': someCrates, 'takes every crate': s => reacting(crateHunter, s), careless};

const results = {};
for (const difficulty of [0, 1]) for (const [name, make] of Object.entries(PLAYERS)) {
  let clears = 0, seconds = 0, held = 0, wrecked = 0, idle = 0, taken = 0;
  for (const seed of SEEDS) {
    const go = R.newGo(seed, null, {powerUps: true, loadouts: false}), play = make(seed);
    R.startStage(go, 1, difficulty);
    for (let i = 0; i < 60 * 400 && !go.over && go.phase !== 'clear'; i++) taken += R.stepGo(go, [play(go), {}]).filter(e => e.type === 'powerUp').length;
    if (go.phase === 'clear') clears++;
    if (go.over && !go.cars[0].alive) wrecked++; else if (go.over) idle++;
    seconds += go.stageTime;
    held += Object.values(go.cars[0].power).reduce((a, b) => a + b, 0);
  }
  results[`${difficulty}:${name}`] = clears;
  console.log(`${difficulty ? 'Hard  ' : 'Normal'} ${name.padEnd(18)} clears ${String(clears).padStart(2)} of 40, stage 1 ${(seconds / 40).toFixed(0)} s, ` +
    `${taken} crates taken, ${(held / 40).toFixed(1)} levels held at the end, ${wrecked} wrecked, ${idle} ended by the two-minute rule`);
}
const normal = name => results['0:' + name], hard = name => results['1:' + name];
check(normal('ignores crates') >= 16 && normal('ignores crates') <= 28, `Normal: a player who ignores crates clears stage 1 between 16 and 28 of 40 (${normal('ignores crates')})`);
check(normal('takes every crate') > normal('ignores crates'), `Normal: taking crates pays (${normal('takes every crate')} against ${normal('ignores crates')})`);
for (const name of Object.keys(PLAYERS)) {
  if (name === 'careless' && normal(name) === 0) continue;
  check(hard(name) < normal(name), `Hard is below Normal for a player who ${name === 'careless' ? 'stops driving' : name} (${hard(name)} against ${normal(name)})`);
}
check(normal('careless') < normal('ignores crates'), `Normal: a careless player who stops driving clears less than one who keeps driving (${normal('careless')} against ${normal('ignores crates')})`);
if (failures) { console.error(`Raider Run balance: ${failures} failed.`); process.exit(1); }
console.log('Raider Run balance: all bands hold.');
