import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createJobSolidGrid,createSolidGrid} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {sawpitSolids,TIMBER} from '../src/world/open/content/home-timber.js';
import {homeRaidNestSolids,raidNestPlaces} from '../src/world/open/home-raidout-rule.js';

export function checkOpenLandWalking() {
  const failures = [];
  const sample = (id,x=0,z=0) => ({id,x,z,kind:'wreck',shape:'box',heading:0,halfX:2,halfZ:3,height:3,base:floor(x,z)});
  const nest = raidNestPlaces(29), sawpit = sawpitSolids(floor);
  const cases = [
    ['burned-camp/scout/lookouts',[sample('burned-camp/scout/heap/0')]],
    ['burned-camp/rescue/convoy',[sample('burned-camp/rescue/convoy')]],
    ['mall-road-toll/stand',[sample('mall-road-toll/stand/0')]],
    ['stranded-hauler/stopped',[sample('stranded-hauler/stopped')]],
    ['stranded-hauler/escort/truck',[sample('stranded-hauler/escort/truck')]],
    ['the-pocket',[sample('the-pocket/wreck-0')]],
    ['somebody-elses-flag',[sample('flag-drill'),sample('flag-table',0,22)]],
    ['mule-halt-cover',[sample('mule-cover/0')]],
    ['home-raidout-wire',[sample('home-raidout-wire')]],
    ['home-raidout-yard',homeRaidNestSolids({nest})],
    ['home-sawpit',sawpit]
  ];
  for (const [family,solids] of cases) {
    try {
      const grid = createJobSolidGrid(createSolidGrid([]));
      grid.enableWalking();
      grid.setOpenSolids(family,solids);
      const carIds = new Set(solids.map(s => s.id));
      let measured = false;
      for (const s of solids) {
        assert.ok(grid.near(s.x,s.z,s.x,s.z,0).some(cell=>cell.id===s.id),s.id+' keeps its car collision');
        const feet = grid.walking.near(s.x,s.z,s.x,s.z,3);
        assert.ok(feet.every(cell=>!carIds.has(cell.id)),s.id+' must release the car box for a walker');
        measured ||= feet.some(cell=>cell.kind==='walk-cell' && cell.ownerId?.startsWith(family));
      }
      assert.ok(measured,family+' supplies visible geometry at this placement');
      if (family==='somebody-elses-flag') {
        const drill = [...grid.walking.near(0,0,0,0,3)].filter(cell=>cell.ownerId?.startsWith(family));
        assert.ok(drill.some(c=>Math.abs(c.x-1.8)<.2 && Math.abs(c.z-1.8)<.2),'the drawn drill leg is solid');
        assert.ok(drill.every(c=>Math.abs(c.x)>c.halfX+.4 || Math.abs(c.z)>c.halfZ+.4),'a person fits between the drill legs');
      }
      grid.setOpenSolids(family,[]);
      const at=family==='home-sawpit'?TIMBER.sawpit:solids[0];
      assert.ok(grid.walking.near(at.x,at.z,at.x,at.z,10).every(c=>!c.ownerId?.startsWith(family)),'removing '+family+' removes its walking shape');
    } catch (error) { failures.push(family+' — '+error.message); }
  }
  assert.deepEqual(failures,[]);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) checkOpenLandWalking();
