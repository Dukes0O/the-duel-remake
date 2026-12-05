import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {createProfile} from '../src/progression.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {groundPoint, newHome} from '../src/world/open/home-rule.js';

export function checkParkedHomeMachines() {
  const flags = {'hidden-road':true,'story-choices':true,'home-ground':true};
  for (const vehicle of ['excavator','flatbed']) {
    const centre = groundPoint(10,8);
    const duel = new Duel({featureFlags:flags});
    const job = openRoamJob(createProfile(),29,{vehicle,arrival:{
      carStart:{...centre,heading:0}, footStart:{x:centre.x+3,z:centre.z,heading:-Math.PI/2}}});
    const home = job.open.world.open.home = newHome('Parked rig');
    home.builds = [{kind:'tank',i:15,j:3,turn:0,stage:4,litres:0,filled:null}];
    duel.state.wastelandGateDiscovered = true;
    assert(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
    while (duel.state.status === 'countdown') duel.step(1/120);
    for(let i=0;i<12;i++) duel.step(1/120);
    const state=duel.state, world=state.arena.worldJob;
    assert.equal(world.vehicle.id,vehicle);
    assert(state.onFoot);
    assert(world.open.parts.home.on);
    const fighter=state.fighter;
    const start=fighter.x;
    fighter.yaw=-Math.PI/2;
    duel.setFighterInput({forward:true});
    for (let i=0;i<180;i++) duel.step(1/120);
    assert(fighter.x < start-.2,vehicle+' approach must move');
    assert(fighter.x >= centre.x+world.vehicle.body.halfWidth+.30,
      vehicle+' stops the walker at its parked side; offset '+(fighter.x-centre.x));
    const parked=()=>world.solidGrid.walking.near(centre.x,centre.z,centre.x,centre.z,2)
      .some(solid=>solid.id==='home-parked-machine');
    assert(parked(),vehicle+' has a parked foot hull');
    duel.setFighterInput({forward:false});
    duel.setInput({interact:true});
    for(let i=0;i<140;i++) duel.step(1/120);
    assert(!state.onFoot,vehicle+' can be entered from its side');
    assert(!parked(),vehicle+' removes its parked hull when boarded');
  }
}
