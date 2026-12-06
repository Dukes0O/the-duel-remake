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
        measured ||= feet.some(cell=>cell.kind==='walk-cell' && cell.id.startsWith('site-walk/'+family+'/'));
      }
      assert.ok(measured,family+' supplies visible geometry at this placement');
      if (family==='somebody-elses-flag') {
        const drill = [...grid.walking.near(0,0,0,0,3)].filter(cell=>cell.id.startsWith('site-walk/'+family+'/'));
        assert.ok(drill.some(c=>Math.abs(c.x-1.8)<.2 && Math.abs(c.z-1.8)<.2),'the drawn drill leg is solid');
        assert.ok(drill.every(c=>Math.abs(c.x)>c.halfX+.4 || Math.abs(c.z)>c.halfZ+.4),'a person fits between the drill legs');
      }
      grid.setOpenSolids(family,[]);
      const at=family==='home-sawpit'?TIMBER.sawpit:solids[0];
      assert.ok(grid.walking.near(at.x,at.z,at.x,at.z,10).every(c=>!c.id.startsWith('site-walk/'+family+'/')),'removing '+family+' removes its walking shape');
    } catch (error) { failures.push(family+' — '+error.message); }
  }
  function projection(name, check) {
    try { check(); } catch (error) { failures.push(name+' — '+error.message); }
  }
  function cells(family,id,x,z,rows=[sample(id)],pose) {
    const grid=createJobSolidGrid(createSolidGrid([]));
    grid.enableWalking();
    grid.setOpenSolids(family,rows,null,pose);
    return [...grid.movers.walking.near(x,z,x,z,0)].filter(c=>c.kind==='walk-cell' &&
      Math.abs(c.x-x)<=c.halfX && Math.abs(c.z-z)<=c.halfZ);
  }
  projection('lookout wrecks',()=>{
    assert.ok(cells('the-pocket','the-pocket/wreck-0',2.6,1.7).length,'the outer crushed body extends beyond the old wreck rectangle');
  });
  projection('convoy bumper',()=>{
    assert.ok(cells('burned-camp/rescue/convoy','burned-camp/rescue/convoy',.35,4.01).length,'the truck bumper projects ahead of its old car box');
  });
  projection('moving hauler load',()=>{
    const family='stranded-hauler/escort/truck';
    const row=sample(family,17,33);
    row.heading=Math.PI/2;
    const grid=createJobSolidGrid(createSolidGrid([]));
    grid.enableWalking();
    const pose={trap:false,raised:false,tyres:0,shaftHeight:.65};
    grid.setOpenSolids(family,[row],null,()=>pose);
    const cart=()=>grid.walking.near(9,33,9,33,0).some(c=>c.id.includes('hauler/cart/'));
    assert.ok(cart(),'the drawn cart follows the truck through a quarter turn');
    pose.trap=true;
    assert.equal(cart(),false,'a truck without its cart releases the ground behind the cab');
  });
  projection('raid wire',()=>{
    assert.ok(cells('home-raidout-wire','home-raidout-wire',0,.5).some(c=>c.height<.05),'a strand keeps its drawn vertical thickness');
    assert.equal(cells('home-raidout-wire','home-raidout-wire',.1,.5).length,0,'the space beside the strand is clear');
  });
  projection('mule defences',()=>{
    const pieces=cells('mule-halt-cover','mule-cover/0',1.9,0);
    assert.ok(pieces.some(c=>c.halfZ<.05) && pieces.some(c=>c.halfZ>.07),'both the sheet and deeper supporting post are present');
  });
  assert.deepEqual(failures,[]);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) checkOpenLandWalking();
