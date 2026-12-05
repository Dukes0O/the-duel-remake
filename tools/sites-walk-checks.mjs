import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {prepareShipsSolids} from '../src/world/ships-solids.js';
import {sitePosition} from '../src/world/open/site-rule.js';
import {townOutpostWorld} from '../src/town/town-outpost-world.js';
import {IRON_DAM} from '../src/world/iron-line-layout.js';
import {SHIPS} from '../src/world/ships-layout.js';

function outing(flags, definition) {
  const duel = new Duel({seed: 29, featureFlags: {'hidden-road': true, ...flags}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands', mode:'world-job', opponents:[], job:definition}));
  duel.state.countdown = 0;
  for (let i = 0; i < 3; i++) duel.step(1 / 60);
  return duel.state.arena.worldJob.solidGrid;
}
function measured(grid, at, id) {
  const query = [at.x - 12, at.z - 12, at.x + 12, at.z + 12, 0];
  const cells = grid.walking?.near(...query).filter(s => s.id.startsWith('site-walk/' + id + '/')) ?? [];
  assert.ok(cells.length, id + ' uses the fitted walking skin during the outing');
  assert.ok(!grid.near(...query).some(s => s.id.startsWith('site-walk/')), 'vehicle grid keeps its original geometry');
}
for (const id of ['glasshouse','radio-hill','bus-ring']) test('camp walker at ' + id, () => {
  const job = openRoamJob({}, 29);
  const grid = outing({'story-choices':true}, job);
  measured(grid, sitePosition(id, job.open.world.open.landSeed), id);
});
test('town outpost walkers', () => {
  const outposts = townOutpostWorld();
  const job = {id:'town-drive',kind:'town-drive',layout:{outposts, roads:[], walkers:[], solids:[]},steps:[{kind:'roam'}]};
  const grid = outing({'wasteland-town':true}, job);
  for (const post of outposts.outposts) measured(grid, post, 'outpost/' + post.id);
});
test('dam walker at the rail gate', () => {
  const grid = outing({'iron-line':true}, openRoamJob({},29));
  measured(grid, IRON_DAM, 'dam');
});
test('ship walkers at each hull', async () => {
  await prepareShipsSolids({enabled:id=>id==='deck-town'});
  const grid = outing({'deck-town':true}, openRoamJob({},29));
  for (const ship of SHIPS) measured(grid, ship, 'ship-' + ship.id);
});
