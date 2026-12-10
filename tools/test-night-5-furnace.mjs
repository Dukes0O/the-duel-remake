// NIGHT-5-DOT-AND-BRIDGE-END item 3: can Night 5's furnace fight be won? A careful player's sim driver (tools/night-5-furnace-driver.mjs)
// plays the `last-road` step from its real start (the riders on the road and the ambushes at Bess, in a real Duel) on all three
// difficulties. The laptop's scripted car never got alongside a glowing door in three tries; this holds that the fight can be won on Medium by a
// careful player: the first door within Bess's first life, and all three within two of her restarts at most. Easy needs its one door and is
// easier than Medium, and Hard is no easier than Medium.
import assert from 'node:assert/strict';
import {play} from './night-5-furnace-driver.mjs';

const easy = play('easy', {ambushes: true}), medium = play('medium', {ambushes: true}), hard = play('hard', {ambushes: true});
const row = (name, r) => `${name}: ${r.won ? 'won' : 'lost'}, doors ${r.hits.length}, restarts ${r.restarts}, doors at ${r.hits.map(h => h.at).join('/')} s, Bess ${r.hits.map(h => h.bess).join('/')}`;
console.log(row('easy', easy)); console.log(row('medium', medium)); console.log(row('hard', hard));
assert.equal(easy.won, true, 'Easy: its one door breaks and the furnace stops');
assert.equal(easy.restarts, 0, 'Easy: with Bess alive throughout');
assert.equal(medium.won, true, 'Medium: all three doors break (' + row('medium', medium) + ')');
assert.equal(medium.hits[0].restarts, 0, 'Medium: the first door breaks within Bess\'s first life');
assert.ok(medium.restarts <= 2, 'Medium: within two of her restarts at most (' + medium.restarts + ')');
assert.ok(easy.restarts <= medium.restarts, 'Easy is no harder than Medium');
assert.ok(!hard.won || hard.restarts >= medium.restarts, 'Hard is no easier than Medium');
console.log('PASS Night 5 furnace: a careful driver wins Easy, Medium (within two restarts) and not more easily on Hard.');
