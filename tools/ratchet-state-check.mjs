import assert from 'node:assert/strict';
import {sweepObstacle} from '../src/collision.js';
import {Duel} from '../src/game.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {stepWorldJob, cleanupWorldJobLoan} from '../src/arena/modes/world-job.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {newTownRecord} from '../src/world/open/wall-town-notice-rule.js';
import {stepWallTownKept} from '../src/world/open/wall-town-kept-rule.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {scablandsActorHeightAt} from '../src/world/scablands-ground.js';
import {nearestFreeWalkPoint} from '../src/world/scablands-solids.js';

export function checkRatchetState(town, job) {
  const {wallTown:record} = job.open.world.open;
  const originalParts = job.open.parts;
  const grid = job.solidGrid;
  const at = (x,z) => ({x:town.origin.x+x, z:town.origin.z+z, y:town.floor});
  const has = (pos, state, near=1) => grid.walking.near(pos.x,pos.z,pos.x,pos.z,near).some(s=>s.walkState===state);
  const way = town.ways.find(w=>w.id==='ratchet/loot-store/padlocked-door');
  const panels = at(65,30.7);
  const panelsId = 'ratchet/loot-store/own-tin-panels';
  const gate = at(-45,32.3);
  try {
    job.open.parts = {people:{townVisit:{chainClosed:false}}};
    assert(!has(gate,'gate-latch'));
    job.open.parts.people.townVisit.chainClosed = true;
    assert(has(gate,'gate-latch'),'the closing latch joins the installed walking list');
    job.open.parts.people.townVisit.chainClosed = false;
    assert(!has(gate,'gate-latch'));

    const closed = {...record.kept.openings};
    delete closed[way.id];
    const update = patch => {
      job.open.world.open.wallTown = {...record,kept:{...record.kept,...patch}};
    };
    assert(!has(way.at,way.id+'/panel'));
    update({openings:closed});
    assert(has(way.at,way.id+'/panel'),'closing a kept opening reinstates its own panel');
    update({openings:{...closed,[way.id]:'open'}});
    assert(!has(way.at,way.id+'/panel'));

    assert(has(panels,panelsId));
    update({taken:[...record.kept.taken,'panels'],cargo:['panels']});
    assert(!has(panels,panelsId),'tin panels carried away no longer obstruct their old stand');
    update({taken:record.kept.taken});
    assert(has(panels,panelsId));
  } finally {
    job.open.world.open.wallTown = record;
    job.open.parts = originalParts;
  }

  // The west wire gate folds against its post. A 0.68 m walker clears
  // the centre and both offset lines, while the wire either side still holds.
  function crossesHenGate(z) {
    const start = at(59,z), end = at(61,z);
    return !grid.walking.near(start.x,start.z,end.x,end.z,.34).some(solid =>
      sweepObstacle(start,end,solid,0,{halfWidth:.34,halfLength:.34,height:2}));
  }
  for (const z of [-63,-62.5,-62]) assert(crossesHenGate(z),'open hen gate at '+z);
  for (const z of [-63.4,-61.2]) assert(!crossesHenGate(z),'fixed hen wire at '+z);

  const world = sampleWorld('first-night');
  world.open.wallTown = newTownRecord();
  function menuOffers(id, position, walkingGrid) {
    const view = {wallTown:town, fighter:{position}, onFoot:true, interact:true, partOfDay:'day', daySeconds:300, walkingGrid};
    const result = stepWallTownKept({},world.open.wallTown,{dress:'own'},{},{world,view},[],0);
    return result.requests.some(request=>request.id==='ratchet/kept' && request.scene.choices.some(choice=>choice.id===id));
  }
  // A measured upright beside the crane interrupts the line at x=166.52.
  // Both approach positions fit the fighter at less than two metres from the pin.
  const clear = at(165.15,-59.65), blocked = at(165.15,-59.35);
  for (const p of [clear,blocked]) assert(!nearestFreeWalkPoint(grid.walking,p,.34));
  assert(menuOffers('hook',blocked,undefined),'range alone would offer the Hook pin');
  assert(!menuOffers('hook',blocked,grid.walking),'F through the neighbouring upright must have no Hook option');
  assert(menuOffers('hook',clear,grid.walking),'stepping 30 cm around the upright restores F');
  const book = {position:at(91.5,25.5),useSolidId:'ratchet/counting-house/account-book'};
  const outside = at(89.75,23.45);
  assert(canUseFrom(outside,book,2.8) && !canUseFrom(outside,book,2.8,grid.walking),
    'the north wall of the counting house blocks the hand inside ordinary reading range');
  assert(!menuOffers('read-book',outside,grid.walking));
}

export function checkRatchetYield() {
  const game = new Duel({seed:42});
  game.featureFlags = {enabled:id=>['hidden-road','story-choices','home-ground','under-the-wall','on-foot'].includes(id)};
  game.state.wastelandGateDiscovered = true;
  const world = sampleWorld('first-night');
  world.open.day = {night:world.ledger.night, seconds:300};
  assert(game.startArenaEvent({venueId:'scablands',mode:'world-job',job:{
    id:'ratchet-yield',steps:[{kind:'roam'}],open:{world,dayClock:true}}}));
  try {
    const state = game.state, job = state.arena.worldJob, town = job.wallTown;
    const placeFighter = (x,z,y) => createFighter(game.course,state,{...game.course.nearest(x,z),height:y,yaw:0});
    Object.assign(state,{status:'racing',paused:false,onFoot:true,stageTimeSec:1});
    state.fighter = placeFighter(town.origin.x+31,town.origin.z-14,town.floor);
    stepWorldJob(game,1/120);
    for (const [id,guard] of [['ratchet-trader-1',false],['ratchet-back-guard',true]]) {
      const person = job.storyPeople.find(p=>p.id===id);
      assert(person, id+' must be in the actual scheduled cast');
      assert.equal(person.holdsRatchetPost,guard);
      const at = person.position, startZ = at.z-1.1;
      const fighter = state.fighter = placeFighter(at.x,startZ,scablandsActorHeightAt(at.x,startZ,at.y));
      let yielded = false;
      for(let frame=0;frame<75;frame++) {
        stepFighter(game.course,state,fighter,{forward:true});
        yielded ||= !!job.solidGrid.walkPose(id);
      }
      assert.equal(yielded,!guard,id+' yields according to the live post assignment');
      if (guard) assert(fighter.z < at.z-.65 && fighter.contacts > 0, 'the guard physically holds the back-door post');
      else assert(fighter.z > at.z+.75, 'the walker gets past the yielding trader');
    }
  } finally { cleanupWorldJobLoan(game); }
}
