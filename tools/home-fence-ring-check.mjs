// Play the laptop's sequence through the real open-roam job using W and B.
// Start with the gate just hung and named; all later panels are built by input.
import assert from 'node:assert/strict';
import {Raycaster, Vector3} from 'three';
import {createHomeGroundView} from '../src/world/open/looks/home-ground-look.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {App} from '../src/app.js';
import {beginLedger} from '../src/story/ledger-save.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {settleOpenWorld} from '../src/world/open/open-save.js';
import {groundPoint, newHome} from '../src/world/open/home-rule.js';
import {createFighter, FIGHTER_RULES, FIGHTER_STEP_SECONDS, stepFighter} from '../src/onfoot.js';
import {sweepObstacle} from '../src/collision.js';
import {homeFenceRing, laneRefusalStand, walkToHomeTarget} from './scenarios/home-fence-ring.mjs';

// Repeat the rejected shortcut from the same built record, without moving the
// scenario's fighter away from panel 7. Identify the cell on the contact step.
function checkGateCrossing(duel, start, end) {
  const job = duel.state.arena.worldJob;
  const probe = {...duel.state.fighter};
  let firstLeaf;
  for (let frame = 0; frame < 40 / FIGHTER_STEP_SECONDS; frame++) {
    probe.yaw = Math.atan2(end.x - probe.x, end.z - probe.z);
    const before = {...probe};
    stepFighter(duel.course, duel.state, probe, {forward: true});
    if (firstLeaf || probe.contacts === before.contacts) continue;
    const step = FIGHTER_RULES.walkMetersPerSecond * FIGHTER_STEP_SECONDS;
    const aimed = {...before, x:before.x + step*Math.sin(before.yaw), z:before.z + step*Math.cos(before.yaw)};
    firstLeaf = job.solidGrid.walking.near(before.x,before.z,aimed.x,aimed.z,FIGHTER_RULES.radius).find(s =>
      s.walkState === 'gate-leaf/0' && sweepObstacle(before,aimed,s,0,
        {halfWidth:FIGHTER_RULES.radius,halfLength:FIGHTER_RULES.radius,height:2}));
  }
  assert(firstLeaf, 'the original walk from panel 7 hits the west gate leaf');
  assert(probe.x < (start.x+end.x)/2, 'the original walk stops on the west side of the lane');
  console.log('Direct walk to panel 8 hit '+firstLeaf.id+' and stopped at '+[probe.x,probe.z].map(n=>n.toFixed(3)).join(', '));

  const look = createHomeGroundView();
  try {
    look.update(job, null, 0);
    look.group.updateMatrixWorld(true);
    const leaves = look.group.getObjectByName('home-gate').children.filter(node => node.name === 'home-gate-leaf');
    assert.equal(leaves.length, 2);
    const y = scablandsSurfaceHeightAt(start.x,start.z)+1;
    const origin = new Vector3(start.x,y,start.z), direction = new Vector3(end.x-start.x,0,end.z-start.z);
    const ray = new Raycaster(origin,direction.clone().normalize(),0,direction.length());
    for (const [index,leaf] of leaves.entries()) {
      const hit = ray.intersectObject(leaf)[0];
      assert.ok(hit, 'the original walk runs through drawn gate leaf '+index);
      const p = hit.point, cells = job.solidGrid.walking.near(p.x,p.z,p.x,p.z,.01);
      assert.ok(cells.some(s => s.walkState === 'gate-leaf/'+index &&
        sweepObstacle(p,p,s,0,{halfWidth:.002,halfLength:.002,height:.002})),
      'the installed walking shape covers the drawn gate leaf on the original walk');
    }
  } finally { look.dispose(); }
}

export function checkHomeFenceRing() {
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const originalCancel = Object.getOwnPropertyDescriptor(globalThis,'cancelAnimationFrame');
  const memory = new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>memory.get(key) ?? null, setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key)}});
  globalThis.cancelAnimationFrame=()=>{};
  try {
    const app=new App();
    app.audio.unlock=()=>{};
    app.duel.featureFlags={enabled:id=>['hidden-road','story-choices','crew-gear','warlord-cards','home-ground'].includes(id)};
    const begun=beginLedger({...app.profile,wasteland:{...app.profile.wasteland,discoveredGate:true,scrap:120}},
      {seed:app.seed,night:2,embers:4});
    assert(begun.ok);
    const before=worldForProfile(begun.profile,app.seed), home=newHome('G-Town');
    home.pieces.push({kind:'gate',i:8,j:0,axis:'x'});
    const saved=settleOpenWorld(begun.profile,{...before,open:{...before.open,home}},{atStart:before});
    assert(saved.ok); app.profile=saved.profile; assert(app._saveProfile());
    assert(app.visitWasteland()); app.advance(8);
    const flags=app.duel.featureFlags;
    app.duel.featureFlags={enabled:id=>id==='home-ground'};
    assert.equal(app.startOpenRoam(),false,'Home Ground alone cannot start a Scablands walking outing');
    app.duel.featureFlags=flags;
    assert(app.startOpenRoam());
    const state=app.duel.state, job=state.arena.worldJob;
    const start=groundPoint(10,.8);
    const feet=state.fighter=createFighter(app.duel.course,state,app.duel.course.nearest(start.x,start.z));
    function advance(seconds) {
      for(let t=0;t<seconds-1e-9;t+=.05) app.advance(Math.min(.05,seconds-t));
    }
    function hold(code,seconds) {
      app.keys[code]=true; advance(seconds); app.keys[code]=false; advance(.05);
    }
    function walk(to,within,label) {
      app.keys.KeyW=true;
      const distance = walkToHomeTarget(to, within, 40, app);
      app.keys.KeyW = false;
      advance(.1);
      if (distance <= .3) return;
      const next={...feet,x:feet.x+Math.sin(feet.yaw)*.1,z:feet.z+Math.cos(feet.yaw)*.1};
      const hit=job.solidGrid.walking.near(feet.x,feet.z,next.x,next.z,.34).find(solid=>
        sweepObstacle(feet,next,solid,0,{halfWidth:.34,halfLength:.34,height:2}));
      assert.fail(label+' stopped at '+[feet.x,feet.z]+' on '+hit?.id);
    }
    const record=()=>job.open.world.open.home, part=()=>job.open.parts.home;
    walk(laneRefusalStand,.2,'the lane'); feet.yaw=Math.PI; advance(.05);
    app.keys.KeyB=true; advance(.1);
    assert.equal(part().outline?.mode,'refused','the panel across the lane is refused');
    advance(3.3); app.keys.KeyB=false; advance(.05);
    assert.equal(record().pieces.length,1,'holding B cannot raise the refused panel');
    for(const [index,{stand,yaw,piece,via=[]}] of homeFenceRing.entries()) {
      if (index === 8) checkGateCrossing(app.duel,homeFenceRing[index-1].stand,stand);
      for(const waypoint of via) walk(waypoint,.12,'the route to panel '+index);
      walk(stand,.12,'panel '+index); feet.yaw=yaw; advance(.05);
      if(!part().outline) {hold('KeyR',.1); hold('KeyR',.1);}
      assert.equal(JSON.stringify(part().outline?.piece),JSON.stringify(piece),'the targeted panel '+index);
      assert.equal(part().outline.mode,'build');
      hold('KeyB',3.1);
      assert.equal(JSON.stringify(record().pieces.at(-1)),JSON.stringify(piece),'held B built panel '+index);
      assert.equal(record().pieces.length,index+2);
    }
    console.log('Home Ground fence: all 76 stands walked and panels hammered; the lane refusal held.');
  } finally {
    if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage); else delete globalThis.localStorage;
    if(originalCancel)Object.defineProperty(globalThis,'cancelAnimationFrame',originalCancel); else delete globalThis.cancelAnimationFrame;
  }
}
