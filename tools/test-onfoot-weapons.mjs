import assert from 'node:assert/strict';
import {stunActor} from './taser-contact-fixture.mjs';
import test from 'node:test';
import {LegacyRoadsideDuel, PRE_RELEASE_FLAGS} from './legacy-roadside-duel.mjs';
import {Duel} from '../src/game.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {night1Job, enterNight1} from '../src/world/jobs/night-1.js';
import {applyBrandRequest, applyOpenFootMissionRequest, stepWorldJob} from '../src/arena/modes/world-job.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {createBrandAshView} from '../src/world/brand-ash-view.js';
import {createFighter, damageFighter} from '../src/onfoot.js';
import {footItemRaised, heldFootItem, resetFootWeaponUser, stepFootWeapons, usingHeldFootItem} from '../src/onfoot-weapons.js';
import {footActionPresentation, footAmmoPresentation} from '../src/combat-hud.js';
import {selectFirstPersonPresentation} from '../src/first-person-presentation.js';
import {combatResultSnapshot} from '../src/combat-scoring.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';
import {checkpointRoadView} from '../src/arena/modes/road-riders.js';

const STEP = 1 / 120;
const ticks = (duel, count) => {for (let index = 0; index < count; index++) duel.step(STEP);};

function race({mode = 'wasteland', enabled = true, opponents = 1, belt = false} = {}) {
  const duel = new LegacyRoadsideDuel({seed: 1989, featureFlags: {...PRE_RELEASE_FLAGS, belt}});
  duel.startCampaign({mode, car: 'falcone_f42', startStage: 0, seed: 1989, discoveredGate: enabled,
    opponentCount: opponents});
  const state = duel.state;
  Object.assign(state, {status: 'racing', countdown: 0,
    s: 500, prevS: 500, lateral: 0, prevLateral: 0, speedMph: 0,
    traffic: []});
  if (state.combat) {
    state.combat.aiTimer = Infinity;
    state.combat.pickupTimer = Infinity;
  }
  duel._rival = () => {};
  duel._traffic = () => {};
  return duel;
}

function leaveCar(duel) {
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(duel.state.onFoot, true);
  duel.setInput({interact: false});
  ticks(duel, 1);
}

function aimAt(duel, actor) {
  const fighter = duel.state.fighter;
  const at = duel.course.groundAt(actor.s, actor.lateral);
  fighter.yaw = Math.atan2(at.x - fighter.x, at.z - fighter.z);
  fighter.pitch = Math.atan2(at.y + 1 - fighter.y - 1.62,
    Math.hypot(at.x - fighter.x, at.z - fighter.z));
}

test('a belt bop has its own short flight, reel lockout and no ammunition cost', () => {
  const duel = race({belt: true, opponents: 0});
  leaveCar(duel);
  const {state} = duel, weapons = state.footWeapons, events = [];
  duel.onChange((_, event) => { if (event.arenaTell?.cue?.startsWith('bop.')) events.push(event.arenaTell.cue); });
  duel.footBeltAction('previous');
  assert.equal(heldFootItem(state)?.id, 'bop-gun');
  ticks(duel, 40);
  const ammo = weapons.ammo;
  duel.setFighterInput({fire:true}); ticks(duel, 1);
  assert.equal(weapons.bop.phase, 'out');
  const start = {...weapons.bop.point};
  ticks(duel, 9);
  assert(Math.hypot(weapons.bop.point.x-start.x,weapons.bop.point.z-start.z)>1);
  ticks(duel, 35);
  assert.equal(weapons.bop.phase, 'reel');
  const heldPoint={...weapons.bop.point}; state.paused=true; ticks(duel,60);
  assert.deepEqual(weapons.bop.point,heldPoint); state.paused=false;
  assert.equal(duel.footBeltAction('next'),false);
  assert(Math.hypot(weapons.bop.end.x-start.x,weapons.bop.end.z-start.z)<=7);
  duel.setFighterInput({fire:false});ticks(duel,1);
  duel.setFighterInput({fire:true});ticks(duel,110);
  assert.deepEqual(events,['bop.shot','bop.reel']);
  assert.equal(weapons.bop, null);
  assert.equal(weapons.ammo, ammo);
  duel.setFighterInput({fire:false});ticks(duel,1);duel.setFighterInput({fire:true});ticks(duel,2);
  assert.equal(events.filter(cue=>cue==='bop.shot').length,2);
  assert.equal(heldFootItem(state).ammo,null);
  assert.equal(race({belt:false}).state.footWeapons.bop,undefined);
});

function lampFight(peopleHarm=false) {
  const duel = new Duel({seed:29, featureFlags:{'hidden-road':true, 'story-choices':true, belt:true, 'people-harm':peopleHarm}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', opponents:[], job:night1Job(29)}));
  const state=duel.state, world=state.arena.worldJob, job=world.job;
  job.stepIndex=job.steps.findIndex(step=>step.id==='light-gate');
  job.stepState={};
  world.night1.ledger.feud='Raiding';
  enterNight1(world);
  const foot=job.steps[job.stepIndex].places[0].smotherFoot;
  const at={...foot,x:foot.x+4.5}, near=duel.course.nearest(at.x,at.z);
  const fighter=createFighter(duel.course,state,near);
  Object.assign(fighter,at,{s:near.s,lateral:near.lateral,groundY:at.y,yaw:-Math.PI/2});
  Object.assign(state,{status:'racing',paused:false,countdown:0,onFoot:true,fighter,fighterInput:{},cpuDifficulty:'easy'});
  stepWorldJob(duel,0);
  const [front,back]=world.actors.filter(a=>a.footFightKind);
  Object.assign(front,foot,{x:foot.x+1.8,approachTarget:null});
  Object.assign(back,foot,{x:foot.x-.7,approachTarget:null});
  world.actors.reverse();
  ticks(duel,1);
  for (let i=0; i<8 && heldFootItem(state)?.id!=='bop-gun';i++) duel.footBeltAction('next');
  assert.equal(heldFootItem(state)?.id,'bop-gun');
  ticks(duel,64);
  return {duel,state,world,front,back};
}

function bopStandingTarget(duel,target,distance=2.75) {
  const f=duel.state.fighter;
  Object.assign(target,{x:f.x-distance,y:f.y,z:f.z,approachTarget:null});
  Object.assign(f,{yaw:-Math.PI/2,pitch:0});
  duel.setFighterInput({fire:true});ticks(duel,38);
  duel.setFighterInput({fire:false});ticks(duel,115);
}

test('a typed searcher retreating outside the shared fight still takes one bop', () => {
  const duel=new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':true,belt:true}});
  const state=duel.state;
  state.wastelandGateDiscovered=true;
  assert(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],seed:29,
    job:{id:'free-roam-after-stand',steps:[{kind:'roam'}],open:{world:sampleWorld('first-night')}}}));
  Object.assign(state,{status:'racing',countdown:0});leaveCar(duel);
  for(let i=0;i<8 && state.footWeapons.selected!=='bop-gun';i++) duel.footBeltAction('next');
  ticks(duel,64);
  const world=state.arena.worldJob,f=state.fighter;
  const spot=night1Job(29).steps.find(step=>step.id==='light-gate').places[0].smotherFoot;
  const from={...spot,x:spot.x+4.5},near=duel.course.nearest(from.x,from.z);
  Object.assign(f,from,{s:near.s,lateral:near.lateral,groundY:from.y});
  const id='west-gap/2';
  applyBrandRequest(duel,world,{type:'spawnBrandAsh',id,kind:'ash-searcher',from:spot});
  const searcher=world.actors.find(actor=>actor.id===id);
  searcher.missionRetreat={x:f.x-20,y:f.y,z:f.z};
  assert.equal(world.job.steps[world.job.stepIndex].kind,'roam');
  assert(!world.threadDefence);
  bopStandingTarget(duel,searcher);
  assert.equal(searcher.health,26);
  const staleHits=[];
  duel.onChange((_,event)=>{if(event.fightImpact?.id===id) staleHits.push(event.fightImpact);});
  searcher.missionDeparted=true;
  const replacement={...searcher,health:40,missionDeparted:false,missionRetreat:null};
  world.actors.push(replacement);
  world.bopHit=id;
  stepWorldJob(duel,STEP);
  assert(!world.actors.includes(searcher));
  assert.equal(world.actors.find(actor=>actor.id===id),replacement);
  assert.equal(replacement.health,40,'a successor with the same ID did not receive the old contact');
  assert.equal(searcher.health,26,'the outgoing actor never receives fallback damage');
  assert.deepEqual(staleHits,[]);
  assert.equal(world.bopHit,null);
});

test('a defence that lends the hand flamer names it, its Ash Men carry lamps, and the launcher is named again after', () => {
  const duel=new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':true,'crew-gear':true}});
  const state=duel.state;
  state.wastelandGateDiscovered=true;
  assert(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],seed:29,
    job:{id:'free-roam-after-stand',steps:[{kind:'roam'}],open:{world:sampleWorld('first-night')}}}));
  Object.assign(state,{status:'racing',countdown:0});leaveCar(duel);
  ticks(duel,64);
  const world=state.arena.worldJob,f=state.fighter;
  assert.equal(state.footGear.name,'LONGHORN RPG');
  const id='ash-wagon/defend',from={x:f.x-30,y:f.y,z:f.z};
  applyOpenFootMissionRequest(duel,world,{type:'missionDefence',id,weapons:['brand','hand-flamer'],entries:[from]});
  assert.equal(state.footGear.name,'HAND FLAMER');
  assert.equal(footActionPresentation(state).text,'HOLD FIRE TO BURN');
  // ASH-WAGON-FIXES: each Ash Man walking in carries a lamp at his belt, and drops it beside him when he falls.
  const view=createBrandAshView();
  try {
    view.update(world,null,null,f);
    const lamp=view.group.getObjectByName('Belt lamp 1'),man=world.actors.find(actor=>actor.id===id+'/0');
    assert(lamp?.visible,'the first Ash Man carries a lamp');
    assert(Math.abs(lamp.position.y-(man.y+.92))<.01 && Math.hypot(lamp.position.x-man.x,lamp.position.z-man.z)<.5,'at his belt');
    const glow=view.group.getObjectByName('Ash Men belt lamps').children.find(child=>child.isSprite&&child.visible);
    assert(glow && glow.scale.x>=.18 && glow.scale.x<=2.4,'its glow is seen across the camp and never fills the view');
    man.knockedDown=true;
    view.update(world,null,null,f);
    assert(Math.abs(lamp.position.y-(man.y+.1))<.01,'dropped beside him when he falls');
  } finally {view.dispose();}
  applyOpenFootMissionRequest(duel,world,{type:'missionDefence',id,entries:[]});
  assert.equal(state.footWeapons.selected,'rpg');
  assert.equal(state.footGear.name,'LONGHORN RPG','the gear line names the launcher in his hands again');
});

test('the charged belt taser interrupts one strike at arm’s length and must refill before another press', () => {
  const {duel,state,world,front,back}=lampFight(), f=state.fighter;
  duel.footBeltAction('previous');
  assert.equal(heldFootItem(state).id,'taser');
  ticks(duel,66);
  front.x=f.x-1.1;front.y=f.y;front.z=f.z;
  back.x=f.x-10;
  const man=world.job.stepState.brandAsh.men[front.id];
  man.strike=.02;
  const cues=[];duel.onChange((_,e)=>{if(e.arenaTell?.cue==='taser.spark')cues.push(e.arenaTell.cue);});
  duel.setFighterInput({fire:true});ticks(duel,1);
  assert.equal(world.taserStun?.id,front.id);
  assert.equal(state.footWeapons.belt.shot.weapon,'taser');
  assert.equal(heldFootItem(state).charge,0);
  const hp=f.health;
  duel.setFighterInput({fire:false});ticks(duel,90);
  assert.equal(world.job.stepState.brandAsh.men[front.id].strike,null);
  assert.equal(f.health,hp);assert.equal(front.health,80);
  const charge=heldFootItem(state).charge;
  assert(charge>0 && charge<1);
  state.paused=true;ticks(duel,60);assert.equal(heldFootItem(state).charge,charge);state.paused=false;
  duel.setFighterInput({fire:true});ticks(duel,1);
  assert.equal(cues.length,1);
});

test('arm’s-length contact stops at a wall and never reaches a distant man', () => {
  for(const covered of [false,true]) {
    const {duel,state,world,front,back}=lampFight(), f=state.fighter;
    duel.footBeltAction('previous');ticks(duel,66);
    Object.assign(front,{x:f.x-(covered?1.5:3),y:f.y,z:f.z,approachTarget:null});
    back.x-=50;
    if(covered) {
      const obstacles=duel.course.obstaclesNear.bind(duel.course);
      const wall={id:'cover',kind:'wall',shape:'box',x:f.x-.7,z:f.z,halfX:.08,halfZ:1,
        minY:f.y,maxY:f.y+3,verticalClearance:true};
      duel.course.obstaclesNear=(...args)=>[wall,...obstacles(...args)];
    }
    duel.setFighterInput({fire:true});ticks(duel,1);
    assert.equal(heldFootItem(state).charge,0);
    assert.equal(world.taserStun,undefined);assert.equal(front.health,80);
  }
});

test('the first lamp man falls on the spot and leaves his pool even if a car crosses him later', () => {
  const {duel,state,world,front,back}=lampFight();
  const events=[];
  duel.onChange((_,event)=>{if (event.fightImpact) events.push(event.fightImpact);});
  for(let shot=1;shot<=6;shot++) {
    bopStandingTarget(duel,front);
    assert.equal(front.health,Math.max(0,80-14*shot),'one press costs 14, including all the idle ticks after it');
    assert.equal(world.job.stepState.brandAsh.men[front.id].health,front.health);
    assert.equal(events.filter(e=>e.id===front.id && e.cause==='bop-gun').length,shot);
    assert.equal(world.bopHit,null);
  }
  assert(front.knockedDown, JSON.stringify({bop:state.footWeapons.bop, front, back, events}));
  assert.equal(world.job.stepState.brandAsh.men[front.id].health,0);
  assert(back.health>0 && !back.knockedDown);
  assert.equal(events.filter(e=>e.kind==='down').length,1);
  duel.setFighterInput({fire:false});ticks(duel,100);
  const near=duel.course.nearest(front.x,front.z);
  Object.assign(state,{onFoot:false,s:near.s,prevS:near.s-.5,lateral:near.lateral,prevLateral:near.lateral,speedMph:42});
  stepWorldJob(duel,1/120);
  assert.equal(front.launch,undefined);
  const view=createBrandAshView();
  try {
    view.update(world);
    assert(view.group.children.some(child=>child.children.some(node=>node.name.startsWith('Small ground stain') && node.visible)));
  } finally {view.dispose();}
});

test('the playable Light the Town belt drops two Ash Men through the town fight', () => {
  const duel=new Duel({seed:1989,featureFlags:{'hidden-road':true,'scablands-runs':true,'story-choices':true,belt:true}});
  const s=duel.state;s.wastelandGateDiscovered=true;
  const job=EVERBURN_JOBS.find(item=>item.id==='everburn-get-out-and-walk');
  assert(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',seed:1989,opponents:[],cpuDifficulty:'easy',job}));
  Object.assign(s,{countdown:0,status:'racing'});leaveCar(duel);
  const w=s.arena.worldJob,places=w.job.steps[0].places;
  Object.assign(w.job.stepState,{brandMeeting:true,brandBriefed:true,brandsUsed:1,brandSeconds:90,
    lamps:{[places[0].id]:true,[places[1].id]:true}});
  ticks(duel,3);
  const foes=w.actors.filter(foe=>foe.footFightKind);
  assert.equal(foes.length,3);
  for(let i=0;i<8 && s.footWeapons.selected!=='bop-gun';i++) duel.footBeltAction('next');
  ticks(duel,66);
  assert.equal(s.footWeapons.selected,'bop-gun');
  const foot=night1Job(29).steps.find(step=>step.id==='light-gate').places[0].smotherFoot;
  const f=s.fighter,from={...foot,x:foot.x+4.5},near=duel.course.nearest(from.x,from.z);
  Object.assign(f,from,{s:near.s,lateral:near.lateral,groundY:from.y,yaw:-Math.PI/2,pitch:0});
  const hits=[];duel.onChange((_,e)=>{if(e.fightImpact?.cause==='bop-gun')hits.push(e.fightImpact.id);});
  for (const kind of ['ash-thrower','ash-smotherer']) {
    const foe=foes.find(actor=>actor.footFightKind===kind);
    const initial=foe.health;
    for(let shot=1;shot<=Math.ceil(initial/14);shot++) {
      bopStandingTarget(duel,foe,4.5);
      assert.equal(foe.health,Math.max(0,initial-shot*14),kind+' hit '+shot);
    }
    assert(foe.knockedDown && !foe.launch && !foe.flameAsh,kind);
    assert.equal(w.job.stepState.brandAsh.men[foe.id].health,0);
    assert.equal(w.bopHit,null);
    assert.equal(hits.at(-1),foe.id);
    duel.setFighterInput({fire:false});ticks(duel,130);
  }
  assert.equal(hits.length,9);
  assert.equal(Object.values(w.job.stepState.brandAsh.men).filter(man=>man.health>0).length,1);
});

test('a hostile CPU crew takes the bop through its own hit, knockdown and recovery rules', () => {
  const duel=race({belt:true}), {state}=duel;
  leaveCar(duel);
  const player=state.fighter, owner=state.opponents[0];
  const fighter={...player};
  Object.assign(fighter,{id:'test-crew-bop',x:player.x,y:player.y,z:player.z+3,groundY:player.y,
    health:75,maxHealth:75,repairing:true});
  owner.cpuCrew={fighter,phase:'repair'};
  Object.assign(player,{yaw:0,pitch:0});
  duel.footBeltAction('previous');
  const events=[];
  duel.onChange((_,e)=>{if(e.cpuCrew && e.source==='bop-gun') events.push(e);});
  const drive=(n)=>{for(let i=0;i<n;i++){state.stageTimeSec+=STEP;stepFootWeapons(duel,STEP);}};
  drive(66);
  for(let shot=1;shot<=6;shot++) {
    duel.setFighterInput({fire:true});drive(41);
    assert.equal(fighter.health,Math.max(0,75-shot*14));
    if(shot<6){assert.equal(owner.cpuCrew.phase,'repair');duel.setFighterInput({fire:false});drive(115);}
  }
  assert.equal(fighter.health,0);
  assert.equal(owner.cpuCrew.phase,'recovering');
  assert.equal(owner.cpuCrew.resumePhase,'repair');
  assert.equal(fighter.repairing,false);
  assert(owner.cpuCrew.respawnAt>state.stageTimeSec);
  assert.equal(events.filter(e=>e.fighterHit).length,6);
  assert.equal(events.filter(e=>e.fighterKnockdown).length,1);
});

test('a bop interrupts a hostile CPU ambush lock and an active flame', () => {
  const duel=race({belt:true}), {state}=duel;
  leaveCar(duel);
  const player=state.fighter, owner=state.opponents[0];
  const fighter={...player,id:'test-ambush-bop',z:player.z+3,health:100,flaming:true};
  owner.cpuCrew={fighter,phase:'ambush',lockSeconds:1,lockTargetId:'player',flamerSeconds:.8};
  Object.assign(player,{yaw:0,pitch:0});
  const cues=[];
  duel.onChange((_,e)=>{if(e.crewGearCue)cues.push(e.crewGearCue);});
  duel.footBeltAction('previous');
  const advance=n=>{for(let i=0;i<n;i++){state.stageTimeSec+=STEP;stepFootWeapons(duel,STEP);}};
  advance(66);
  duel.setFighterInput({fire:true});advance(40);
  assert.equal(fighter.health,86);
  assert(fighter.bopStaggerUntil>state.stageTimeSec);
  assert.equal(owner.cpuCrew.lockSeconds,0);
  assert.equal(owner.cpuCrew.lockTargetId,null);
  assert.equal(fighter.flaming,false);
  assert.deepEqual(cues,['crew.flamer.stop']);
});

test('camp raiders use native hits, and a one-point road crewman survives two bops', () => {
  const {duel,state,world,front,back}=lampFight(), f=state.fighter;
  for (const actor of [front,back]) Object.assign(actor,{x:f.x-60,z:f.z-30});
  const camp={id:'camp-member',ambushKey:'camp',health:70,x:f.x-2,y:f.y,z:f.z};
  state.raids={zones:[{raiders:[camp]}]};
  world.actors.push(camp); // The same ambush raider is also drawn as a job actor.
  const nativeHits=[], callouts=[], downs=[];
  duel._callout = message => callouts.push(message);
  duel.onChange((_,e)=>{if(e.fightImpact?.kind==='down') downs.push(e.fightImpact.id);});
  duel.onChange((_,e)=>{if(e.raiderHit) nativeHits.push(e.raider);});
  const fire=()=>{
    duel.setFighterInput({fire:true});for(let i=0;i<38;i++)stepFootWeapons(duel,STEP);
    duel.setFighterInput({fire:false});for(let i=0;i<115;i++)stepFootWeapons(duel,STEP);
  };
  for(let shot=1;shot<=5;shot++) {
    fire(); assert.equal(camp.health,70-14*shot);
  }
  assert(camp.knockedDown);
  assert.deepEqual(downs,[camp.id]);
  assert(!callouts.some(text=>text.startsWith('RAIDER DOWN')));
  assert.deepEqual(nativeHits,Array(5).fill(camp.id));
  const road={id:'road-bailer',riderCrew:true,x:camp.x,y:camp.y,z:camp.z,health:1};
  world.actors.push(road);
  for(let shot=1;shot<=3;shot++) {
    fire();
    assert.equal(!!road.knockedDown,shot===3);
    assert(Math.abs(road.health-(1-shot/3))<1e-8);
  }
});

test('a wall catches the weight before an opponent', () => {
  const {duel,state,front}=lampFight();
  const nativeObstacles=duel.course.obstaclesNear.bind(duel.course);
  const f=state.fighter;
  const wall={id:'wall',kind:'wall',shape:'box',x:f.x-1,z:f.z,halfX:.1,halfZ:1,
    minY:f.y,maxY:f.y+3,verticalClearance:true};
  duel.course.obstaclesNear=(...args)=>[wall,...nativeObstacles(...args)];
  duel.setFighterInput({fire:true});ticks(duel,22);
  assert.equal(state.footWeapons.bop.phase,'reel');
  assert(state.footWeapons.bop.distance<1);
  assert(front.health>0 && !front.knockedDown);
});

test('stunning a town enemy among the walkers keeps its health and standing pose', () => {
  const {duel,state,world}=lampFight(), f=state.fighter;
  const grid=world.solidGrid, enemy=grid.walkPeople.find(p=>p.id==='tin-town-folk-5');
  const at={x:f.x-1.1,y:f.y,z:f.z};
  for (const actor of world.actors.filter(a=>a.footFightKind)) Object.assign(actor,{x:f.x-50,z:f.z+20,approachTarget:null});
  grid.setWalkPose(enemy,at,at,0);
  duel.setFighterInput({fire:true}); ticks(duel,30);
  duel.setFighterInput({fire:false}); ticks(duel,115);
  assert.equal(world.fallenPeople[enemy.id].health,26);
  grid.setWalkPose(enemy,at,at,0);
  const until=stunActor(duel,enemy,at);
  const attacks=[];
  duel.onChange((_,e)=>{if(e.footPlayerHit?.id===enemy.id || e.ashThrow?.id===enemy.id) attacks.push(e);});
  for(const elapsed of [0,1,2,2.999,3]) {
    state.stageTimeSec=until-3+elapsed;
    stepWorldJob(duel,.25);
    assert.deepEqual(grid.walkPose(enemy.id).position,at);
    assert.equal(world.fallenPeople[enemy.id].health,26);
    assert(!world.fallenPeople[enemy.id].knockedDown);
    assert.equal(world.taserStun.until>state.stageTimeSec,elapsed<3);
  }
  assert.deepEqual(attacks,[]);
});

test('a town raider falls and the next shot passes over him', () => {
  const {duel,state,world,front}=lampFight();
  const raider=world.solidGrid.walkPeople.find(person=>person.id==='tin-town-folk-5');
  const at={x:state.fighter.x-1.6,y:state.fighter.y,z:state.fighter.z};
  Object.assign(front,{x:front.x-60,z:front.z-20});
  for(let shot=1;shot<=3;shot++) {
    world.solidGrid.setWalkPose(raider,at,at,0);
    duel.setFighterInput({fire:true});ticks(duel,35);
    assert.equal(world.fallenPeople[raider.id].health,Math.max(0,40-14*shot));
    duel.setFighterInput({fire:false});ticks(duel,115);
  }
  assert(world.fallenPeople?.[raider.id]?.knockedDown);
  assert.equal(world.friendlyBlows?.[raider.id],undefined);
  assert(!front.knockedDown);
  duel.setFighterInput({fire:false});ticks(duel,115);
  const f=state.fighter;
  Object.assign(front,{x:f.x-3,y:f.y,z:f.z});
  const gap=Math.hypot(front.x-f.x,front.z-f.z);
  f.yaw=Math.atan2(front.x-f.x,front.z-f.z);
  f.pitch=Math.atan2(front.y-f.y-.3,gap);
  duel.setFighterInput({fire:true});ticks(duel,30);
  assert.equal(front.health,66);
});

test('a friendly person in front takes one blow, flinches in memory and shields the man behind', () => {
  const {duel,state,world,front}=lampFight();
  const friend=world.storyPeople.find(person=>person.id==='rell') ?? world.storyPeople[0];
  assert(friend);
  const at={x:state.fighter.x-1.65,y:state.fighter.y,z:state.fighter.z};
  world.solidGrid.setWalkPose(world.solidGrid.walkPeople.find(s=>s.id===friend.id),at,at,1);
  const events=[];
  duel.onChange((_,event)=>{if(event.personInjured) events.push(event.personInjured);});
  const ledger=JSON.stringify(world.night1.ledger);
  duel.setFighterInput({fire:true});ticks(duel,32);
  assert.equal(events.length,1, JSON.stringify({id:friend.id,bop:state.footWeapons.bop,blows:world.friendlyBlows}));
  assert.equal(events[0].personId,friend.id);
  assert.equal(events[0].cause,'blow');
  assert.equal(events[0].item,'bop-gun');
  assert.equal(events[0].damage,14);
  assert(Number.isFinite(events[0].at));
  assert.equal(world.friendlyBlows[friend.id].blows,1);
  assert.equal(world.friendlyBlows[friend.id].totalDamage,events[0].damage);
  assert(!front.knockedDown);
  assert.equal(JSON.stringify(world.night1.ledger),ledger);
});

test('with people harm enabled one belt hit takes fourteen health exactly once', () => {
  const {duel,state,world}=lampFight(true);
  const friend=world.storyPeople.find(p=>p.id==='auntie-solder');
  const at={x:state.fighter.x-1.65,y:state.fighter.y,z:state.fighter.z};
  world.solidGrid.setWalkPose(world.solidGrid.walkPeople.find(p=>p.id===friend.id),at,at,1);
  const outcomes=[];
  duel.onChange((_,e)=>{if(e.personHurt) outcomes.push(e.personHurt);});
  duel.setFighterInput({fire:true});ticks(duel,35);
  duel.setFighterInput({fire:false});ticks(duel,115);
  assert.equal(world.peopleHarm.people[friend.id].health,106);
  assert.equal(outcomes.length,1);
  assert.equal(outcomes[0].item,'bop-gun');
  assert.equal(outcomes[0].health,106);
  assert.equal(world.personInjuries.length,0);
});

test('gear is flagged and stage scoped; car weapons cannot fire while walking', () => {
  const duel = race(), state = duel.state;
  assert.deepEqual(state.footGear, {name: 'LONGHORN RPG', ammo: 3});
  assert.equal(state.footWeapons.ammo, 3);
  assert.equal(duel.selectFootGear(2), false, 'car controls cannot change foot gear');
  leaveCar(duel);
  assert.equal(duel.fireWeapon('crossbow'), false);
  assert.equal(duel.selectFootGear(3), false, 'signature slot is reserved');
  assert.equal(duel.selectFootGear(2), true);
  assert.deepEqual(state.footGear, {name: 'WRENCH', ammo: null});
  assert.equal(duel.selectFootGear(1), true);
  const ordinary = race({mode: 'duel'});
  assert.equal(ordinary.state.footWeapons, undefined);
  const flagOff = race({enabled: false});
  assert.equal(flagOff.state.footGear, undefined);
});

test('RPG locks after 0.8 s, fires three 55 m/s rockets with a 2.2 s reload', () => {
  const duel = race(), state = duel.state;
  const target = state.rival;
  target.s = state.s + 65;
  target.lateral = 3;
  leaveCar(duel);
  aimAt(duel, target);
  duel.setFighterInput({aim: true});
  ticks(duel, 95);
  assert.ok(state.footWeapons.lockSeconds < .8);
  ticks(duel, 1);
  assert.equal(state.footWeapons.lockTargetIndex, 0);
  assert.ok(state.footWeapons.lockSeconds >= .8 - 1e-8);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2);
  assert.equal(state.footGear.ammo, 2);
  const rocket = state.combat.projectiles.find(item => item.kind === 'rpg');
  assert.ok(rocket);
  assert.equal(rocket.targetIndex, 0);
  assert.ok(Math.abs(Math.hypot(rocket.vx, rocket.vy, rocket.vz) - 55) < .01);
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2, 'holding fire does not spend another rocket');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2, 'reload gates a second trigger pull');
  duel.setFighterInput({fire: false, aim: false});
  ticks(duel, 264);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 1);
  duel.setFighterInput({fire: false});
  ticks(duel, 264);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 0);
  assert.equal(COMBAT_TUNING.foot.rpgReloadSeconds, 2.2);
  duel.startCampaign({mode: 'wasteland', car: 'falcone_f42', seed: 1989, discoveredGate: true});
  assert.equal(duel.state.footWeapons.ammo, 3, 'a fresh stage stocks three rockets');
});

test('swept RPG direct and splash damage armor once and records owned direct XP', () => {
  const duel = race({opponents: 2}), state = duel.state;
  const impactKinds = [];
  duel.onChange((_, event) => {
    if (event.audioWeapon === 'rpg') impactKinds.push(event.audioImpact);
  });
  const [target, neighbor] = state.opponents;
  target.s = state.s + 55;
  target.lateral = 3;
  neighbor.s = target.s + 2;
  neighbor.lateral = target.lateral + 4;
  leaveCar(duel);
  aimAt(duel, target);
  const first = target.armor, nearby = neighbor.armor;
  duel.setFighterInput({aim: true});
  ticks(duel, 96);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  duel.setFighterInput({fire: false});
  for (let index = 0; index < 240 && target.armor === first; index++) ticks(duel, 1);
  assert.equal(first - target.armor, 35);
  assert.equal(nearby - neighbor.armor, 20);
  const events = combatResultSnapshot(duel).notorietyEvents;
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'rpgDirectHit');
  assert.deepEqual(impactKinds, ['direct'], 'the impact event selects the direct-hit sound');
  assert.equal(state.combat.scoring.hitsLanded, 2);
});

test('wrench repairs 40 over four race seconds and a hit interrupts until release', () => {
  const duel = race({opponents: 0}), state = duel.state;
  let interruptions = 0;
  duel.onChange((_, event) => {if (event.footRepairInterrupted) interruptions++;});
  state.armor = 30;
  leaveCar(duel);
  assert.equal(duel.selectFootGear(2), true);
  const raceTime = state.stageTimeSec;
  duel.setFighterInput({fire: true});
  ticks(duel, 240);
  assert.ok(Math.abs(state.armor - 50) < 1e-6);
  assert.ok(state.stageTimeSec >= raceTime + 2 - 1e-8);
  damageFighter(state.fighter, 5);
  ticks(duel, 120);
  assert.equal(interruptions, 1, 'a disrupted repair sounds once');
  assert.ok(Math.abs(state.armor - 50) < 1e-6,
    'damage interrupts repair rather than finishing it');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 480);
  assert.ok(Math.abs(state.armor - 90) < 1e-6);
  assert.equal(state.footWeapons.repairBlockedUntilRelease, true);
  ticks(duel, 120);
  assert.ok(Math.abs(state.armor - 90) < 1e-6,
    'holding the wrench does not start a second repair');
});

test('RPG ammo remains spent after re-entry in the same stage', () => {
  const duel = race({opponents: 0}), state = duel.state;
  leaveCar(duel);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2);
  duel.setFighterInput({fire: false});
  duel.setInput({interact: true});
  ticks(duel, 72);
  assert.equal(state.onFoot, false);
  assert.equal(state.footWeapons.ammo, 2);
  duel.setInput({interact: false});
  ticks(duel, 1);
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(state.onFoot, true);
  assert.equal(state.footGear.ammo, 2);
  resetFootWeaponUser(duel);
  assert.equal(state.footWeapons.ammo, 2);
});

test('belt draws, stows and cycles one held item; a held trigger cannot fire on draw', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  assert.equal(duel.footBeltAction('draw'), false, 'the belt cannot be used in the car');
  leaveCar(duel);
  const {footWeapons: weapons} = state;
  const presentation = () => selectFirstPersonPresentation({fighter: state.fighter, weapons,
    input: state.fighterInput, heldItem: heldFootItem(state)});
  assert.equal(heldFootItem(state), null);
  assert.equal(presentation().weapon, null);
  assert.deepEqual(footAmmoPresentation(state), {name: 'EMPTY HANDS', ammo: ''});
  duel.setFighterInput({fire: true, aim: true});
  ticks(duel, 1);
  assert.equal(weapons.ammo, 2);
  assert.equal(duel.footBeltAction('draw'), true);
  ticks(duel, 32);
  assert.equal(weapons.ammo, 2, 'the trigger was already down when the item was drawn');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(weapons.ammo, 1);
  assert.deepEqual(footAmmoPresentation(state), {name: 'LONGHORN RPG', ammo: 'ROCKETS 1',
    restock: 'Get back in your car for more rockets.'});
  assert.match(footActionPresentation(state).text, /^RELOADING /, 'the low-ammo sentence leaves the reload cue visible');
  assert.equal(presentation().weapon, 'rpg');
  duel.setFighterInput({fire: false});
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'wrench');
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(presentation().weapon, 'hammer');
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'taser');
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'bop-gun');
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'rpg', 'next wraps to the first item');
  assert.equal(duel.footBeltAction('previous'), true);
  assert.equal(heldFootItem(state).id, 'bop-gun', 'previous wraps to the last item');
  assert.equal(duel.selectFootGear(2), true);
  assert.equal(duel.footBeltAction('draw'), true);
  assert.equal(heldFootItem(state), null);
  assert.equal(duel.footBeltAction('draw'), true);
  assert.equal(heldFootItem(state).id, 'wrench', 'redraw remembers the chosen item');
});

test('the belt uses the game clock and discards presses before the item is raised', () => {
  for (const held of [false, true]) {
    const duel = race({belt: true, opponents: 0}), {state} = duel;
    const {footWeapons: weapons} = state;
    leaveCar(duel);
    duel.selectFootGear(2);
    const drawnAt = state.stageTimeSec;
    ticks(duel, 31);
    assert.equal(footItemRaised(weapons, state.stageTimeSec), false);
    assert.equal(footItemRaised(weapons, drawnAt + .26), true);
    state.paused = true;
    ticks(duel, 120);
    assert.equal(footItemRaised(weapons, state.stageTimeSec), false, 'paused time does not finish drawing');
    state.paused = false;
    ticks(duel, 1);
    assert.equal(footItemRaised(weapons, state.stageTimeSec), true);
    duel.selectFootGear(1);
    const switchedAt = state.stageTimeSec;
    assert.equal(footItemRaised(weapons, switchedAt + .48 - .0001), false);
    assert.equal(footItemRaised(weapons, switchedAt + .48), true);
    ticks(duel, held ? 57 : 20);
    duel.setFighterInput({fire: true});
    ticks(duel, 1);
    assert.equal(weapons.ammo, 2, 'a press before the deadline is inert even if its frame crosses the deadline');
    if (!held) duel.setFighterInput({fire: false});
    ticks(duel, 60);
    assert.equal(weapons.ammo, 2, 'an early press is not queued');
    duel.setFighterInput({fire: false});
    ticks(duel, 1);
    duel.setFighterInput({fire: true});
    ticks(duel, 1);
    assert.equal(weapons.ammo, 1, 'the first new press fires');
  }
});

test('the mending wrench on the road waits for the raise and for a new press, and works at once without the belt', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  leaveCar(duel);
  const mending = () => checkpointRoadView(duel, {actors: []}).wrench;
  duel.setFighterInput({fire: true});
  duel.selectFootGear(2);
  ticks(duel, 4);
  assert.equal(heldFootItem(state).id, 'wrench');
  assert.equal(mending(), false, 'a wrench still on its way up mends nothing');
  ticks(duel, 40);
  assert.equal(footItemRaised(state.footWeapons, state.stageTimeSec), true);
  assert.equal(mending(), false, 'a press held through the draw is not a press on the raised wrench');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(mending(), true, 'the first new press mends');
  const plain = race({opponents: 0});
  leaveCar(plain);
  plain.selectFootGear(2);
  plain.setFighterInput({fire: true});
  ticks(plain, 1);
  assert.equal(checkpointRoadView(plain, {actors: []}).wrench, true, 'without the belt the first press mends');
});

test('with the belt, only a successful shot spends a rocket and the car restocks both', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  const {footWeapons: weapons} = state;
  leaveCar(duel);
  duel.selectFootGear(1);
  assert.deepEqual(footAmmoPresentation(state), {name: 'LONGHORN RPG', ammo: 'ROCKETS 2'});
  assert.equal(weapons.belt.shot, undefined, 'drawing the launcher makes no shot');
  ticks(duel, 32);
  for (const remaining of [1, 0]) {
    duel.setFighterInput({fire: true});
    ticks(duel, 1);
    assert.equal(weapons.ammo, remaining);
    assert.deepEqual(weapons.belt.shot, {serial: 2 - remaining, weapon: 'rpg'});
    assert.equal(footAmmoPresentation(state).restock, 'Get back in your car for more rockets.');
    duel.setFighterInput({fire: false});
    ticks(duel, 270);
  }
  const shot = weapons.belt.shot;
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(weapons.belt.shot, shot, 'pulling an empty trigger cannot raise another alarm');
  duel.setFighterInput({fire: false});
  duel.setInput({interact: true});
  ticks(duel, 72);
  assert.equal(state.onFoot, false);
  assert.equal(weapons.ammo, 2);
  duel.setInput({interact: false});
  ticks(duel, 1);
  leaveCar(duel);
  assert.equal(heldFootItem(state), null, 'ordinary exits start empty-handed again');
  duel.selectFootGear(1);
  assert.equal(footAmmoPresentation(state).restock, undefined);
});

test('Home Ground B draws the hammer without firing; the watchtower admits only the launcher', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  leaveCar(duel);
  const home = {on: true};
  state.arena = {worldJob: {job: {steps: [], stepIndex: 0}, open: {parts: {home}}}};
  duel.setFighterInput({homeBuild: true});
  stepFootWeapons(duel, STEP);
  assert.equal(heldFootItem(state).id, 'hammer');
  assert.equal(state.footWeapons.ammo, 2);
  assert.equal(state.fighterInput.fire, undefined, 'B never injects a fire press');
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(usingHeldFootItem(state, 'build'), false, 'the hammer cannot build during the draw');
  state.stageTimeSec += .3;
  stepFootWeapons(duel, STEP);
  assert.equal(usingHeldFootItem(state, 'build'), false, 'a held early press cannot start building later');
  duel.setFighterInput({fire: false});
  stepFootWeapons(duel, STEP);
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(usingHeldFootItem(state, 'build'), true);
  home.tower = {progress: .5};
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(heldFootItem(state).id, 'rpg');
  assert.equal(duel.selectFootGear(2), false);
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'rpg');
  assert.equal(state.footWeapons.ammo, 2, 'the climb cannot launch a rocket');
  home.tower.progress = 1;
  state.stageTimeSec += .5;
  duel.setFighterInput({fire: false, homeBuild: false});
  stepFootWeapons(duel, STEP);
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(state.footWeapons.ammo, 1);
  assert.equal(footAmmoPresentation(state).restock, 'Climb down and get more rockets from your car.');
});

test('the watchtower remembers trigger releases and damage taken during the climb', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  leaveCar(duel);
  duel.selectFootGear(1);
  ticks(duel, 32);
  const {footWeapons: weapons} = state;
  const home = {on: true};
  state.arena = {worldJob: {job: {steps: [], stepIndex: 0}, open: {parts: {home}}}};

  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.ammo, 1, 'start the climb after using the launcher');
  home.tower = {progress: .5};
  duel.setFighterInput({fire: false});
  stepFootWeapons(duel, STEP);

  home.tower.progress = 1;
  state.stageTimeSec += 10;
  // A second rocket is put in the launcher by hand, so the held press below has one to fire if the guard fails.
  weapons.ammo = 2;
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.ammo, 1, 'the first press after reaching the top fires');
  state.stageTimeSec += 10;
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.ammo, 1, 'holding that press does not fire again, with a rocket left and the reload over');
  assert.equal(weapons.serial, 2, 'holding that press does not fire again');

  home.tower.progress = .5;
  duel.setFighterInput({fire: false});
  damageFighter(state.fighter, 10);
  state.armor = 50;
  stepFootWeapons(duel, STEP);
  home.tower = null;
  duel.selectFootGear(2);
  state.stageTimeSec += .5;
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.ok(weapons.repairing && state.armor > 50, 'damage on the ladder does not interrupt a later repair');
  damageFighter(state.fighter, 10);
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.repairing, false, 'a new hit still interrupts the repair');
});
