import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {prepareLampLook, pose} from './look-night-1-lamp.mjs';
import {createFootFight, FOOT_FIGHT_RULE} from '../../src/world/jobs/foot-fight-rule.js';
import {night2Job} from '../../src/world/jobs/night-2.js';
import {NIGHT_2_SITES} from '../../src/world/jobs/night-2-sites.js';

function setUpBelt() {
  const app=window.__qaApp, {state,course}=app.duel, world=state.arena.worldJob;
  app.stop(); state.status='racing'; state.paused=false; state.onFoot=true;
  document.querySelector('[data-world-map-close]')?.click();
  const events=[],hurt=[];
  app.duel.onChange((_,e)=>{
    if (e.arenaTell?.cue?.startsWith('bop.')) events.push(e.arenaTell.cue);
    if (e.personInjured) events.push(e.personInjured);
    if (e.personHurt) hurt.push(e.personHurt);
  });
  const advance=n=>{for(let i=0;i<n;i++) app.advance(1/120);};
  const paint=()=>{app.onFrame(state); window.__render.renderFrame();};
  const aim=(at,distance,dx,dz)=>{
    const x=at.x+dx*distance, z=at.z+dz*distance, near=course.nearest(x,z);
    Object.assign(state.fighter,{x,y:at.y,z,groundY:at.y,s:near.s,lateral:near.lateral,
      yaw:Math.atan2(-dx,-dz),pitch:-.045,airHeight:0});
    paint();
  };
  advance(2);
  for (let i=0; i<8 && state.footWeapons.selected!=='bop-gun';i++) app.duel.footBeltAction('next');
  if (state.footWeapons.selected!=='bop-gun') throw Error('Missing belt slot');
  advance(64); paint();
  const fire=(down,n)=>{app._footPointer.fire=down; advance(n); paint();};
  window.bopLook={app,state,world,aim,advance,paint,fire,events,hurt};
}

export async function run(context) {
  const call=(fn,...args)=>context.evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const {foes,lamp,entries,maxHealth}=await prepareLampLook(context,['belt','fight-hit-feel','people-harm']);
  await call(pose,'approach',createFootFight(foes),lamp,entries,maxHealth,FOOT_FIGHT_RULE.lamp.deadline,true);
  await call(setUpBelt);
  const ready=await call(async()=>{
    const {app,state,world,aim}=window.bopLook, [guard,thrower]=world.actors.filter(a=>a.footFightKind);
    const foot=world.job.steps[world.job.stepIndex].places[0].smotherFoot;
    Object.assign(guard,foot,{x:foot.x+1.8}); Object.assign(thrower,foot,{x:foot.x-.7});
    aim(guard,3.6,1,0);
    const audio=app.audio;audio.setMuted(false);audio.setPaused(false);audio.unlock();await audio.context.resume();
    const output=audio.context.createMediaStreamDestination();
    audio.output.connect(output);
    const rec=new MediaRecorder(output.stream),chunks=[];
    rec.ondataavailable=e=>chunks.push(e.data);
    const recorded=new Promise(resolve=>rec.onstop=()=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(new Blob(chunks,{type:rec.mimeType}));
    });
    Object.assign(window.bopLook,{guard,thrower,rec,recorded});
    return state.footWeapons.selected;
  });
  assert.equal(ready,'bop-gun');
  await context.waitFor("(()=>{window.bopLook.paint();return !!window.__render.scene.getObjectByName('Bop cord mouth')})()", 'drawn bop tool',60000);
  await context.screenshot('01-docked');
  const flight=await call(()=>{
    const {rec,fire,state}=window.bopLook;rec.start();
    fire(true,9);
    return {phase:state.footWeapons.bop?.phase,cord:window.__render.scene.getObjectByName('Bop cord and weight')?.visible};
  });
  assert.deepEqual(flight,{phase:'out',cord:true});
  await context.screenshot('02-cord-out');
  await call(()=>{const {app,paint}=window.bopLook;app.setFootCamera('overhead');paint();});
  await context.waitFor("(()=>{window.bopLook.paint();const hand=window.__render.scene.getObjectByName('Night 1 overhead carried tool');return hand?.visible && hand.getObjectByName('Bop docked weight')?.visible===false && window.__render.scene.getObjectByName('Bop cord and weight')?.visible})()", 'one weight out from the overhead hand',15000);
  await context.screenshot('02-overhead-cord');
  await call(()=>{const {app,paint}=window.bopLook;app.setFootCamera('first-person');paint();});
  const hit=await call(()=>{
    const {fire,guard,thrower,state,events}=window.bopLook; fire(false,30);
    return {health:guard.health,second:thrower.health,phase:state.footWeapons.bop?.phase};
  });
  assert.deepEqual(hit,{health:66,second:40,phase:'reel'});
  await context.screenshot('03-first-hit');
  await call(()=>{window.bopLook.fire(false,42);});
  await context.screenshot('04-reeling');
  const two=await call(async()=>{
    const {aim,fire,guard,thrower,events,state,rec,recorded}=window.bopLook;
    fire(false,100);
    const health=[[guard.health],[]];
    for (const [i,target] of [guard,thrower].entries()) {
      const count=i===0?5:3;
      for (let shot=0;shot<count;shot++) {
        aim(target,3.1,1,0);
        fire(true,38);fire(false,115);
        health[i].push(target.health);
      }
    }
    await new Promise(resolve=>setTimeout(resolve,500));rec.stop();
    return {ids:[guard,thrower].filter(a=>a.knockedDown&&!a.launch).map(a=>a.id),
      events:[...events],health,docked:!state.footWeapons.bop,audio:await recorded};
  });
  await writeFile(join(context.outputDir,'shot-hit-reel.webm'),Buffer.from(two.audio,'base64'));
  assert.equal(two.ids.length,2,JSON.stringify(two.events));assert(two.docked);
  assert.deepEqual(two.health,[[66,52,38,24,10,0],[26,12,0]]);
  assert.deepEqual(two.events,Array.from({length:9},()=>['bop.shot','bop.hit','bop.reel']).flat());
  await context.screenshot('05-two-down');
  const friend=await call(()=>{
    const {world,state,aim,fire,events,hurt}=window.bopLook;
    const person=world.storyPeople.find(p=>p.id==='rell') ?? world.storyPeople[0];
    const at=world.solidGrid.walkPose(person.id)?.position ?? person.position;
    const before=person.health;
    aim(at,2.1,1,0);fire(true,14);
    const event=events.find(e=>e.personId===person.id);
    const root=window.__render.scene.getObjectByName('story-person-'+person.id);
    return {event,before,after:world.peopleHarm?.people?.[person.harmId ?? person.id]?.health,
      outcomes:hurt.filter(e=>e.personId===(person.harmId ?? person.id)).length,
      lean:root?.rotation.z,blows:world.friendlyBlows?.[person.id]?.blows,at:state.stageTimeSec};
  });
  assert(friend.event?.damage===14 && friend.blows===1 && friend.lean>.05,JSON.stringify(friend));
  assert.equal(friend.before-friend.after,14,JSON.stringify(friend));
  assert.equal(friend.outcomes,1);
  await context.screenshot('06-friend-flinches');

  const job=night2Job(29),step=job.steps.find(s=>s.id==='scout'),pump=NIGHT_2_SITES.pump.position;
  step.footStart={x:pump.x+1.5,z:pump.z+3.2,heading:Math.PI};
  job.steps=[step,...job.steps.filter(s=>s!==step)];
  await call(job=>{
    const app=window.__qaApp;app.returnToYard();
    if(!app._startArenaFight({venueId:'scablands',mode:'world-job',opponents:0,job}))throw Error('Scout outing unavailable');
    app.setFootCamera('first-person');
  },job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena.worldJob.actors.some(a=>a.id==='night-2-scout')",'scout outing',90000);
  await call(setUpBelt);
  const scout=await call(()=>{
    const {world,state,aim,fire,events}=window.bopLook;
    world.night2.night=true;world.night2.camera=null;
    const actor=world.actors.find(a=>a.id==='night-2-scout');
    const health=[];
    for (let shot=0;shot<3;shot++) {
      // 1.85 m keeps every stance on open ground as the scout walks east past the pump house. From 2.95 m the
      // second and third stances were inside its wall, and since WALK-SOLIDS-SITES round 2 a body placed in a wall
      // is sent back to where it last stood, three metres from the scout (measured by Claude, 5 December 2026).
      aim(actor,1.85,0,-1);
      for (let i=0; i<42 && !actor.knockedDown; i++) fire(true,1);
      health.push(actor.health);
      if (shot<2) fire(false,120);
    }
    window.bopLook.app._footPointer.fire=false;
    return {id:actor.id,down:actor.knockedDown,bopped:world.night2.scoutBopped,burned:world.night2.scoutBurned,
      ammo:state.footWeapons.ammo,health,events};
  });
  assert(scout.down && scout.bopped && !scout.burned,JSON.stringify(scout));
  assert.deepEqual(scout.health,[26,12,0]);
  await context.screenshot('07-scout-contact');
  await call(()=>window.bopLook.fire(false,100));
  await context.screenshot('08-dace');
  const proof={men:[...two.ids,scout.id],health:two.health,cues:two.events.slice(0,3),friend,scout};
  await writeFile(join(context.outputDir,'interactions.json'),JSON.stringify(proof,null,2)+'\n');
  return proof;
}
