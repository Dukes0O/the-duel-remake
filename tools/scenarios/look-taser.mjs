import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {prepareLampLook, pose} from './look-night-1-lamp.mjs';
import {createFootFight, FOOT_FIGHT_RULE} from '../../src/world/jobs/foot-fight-rule.js';

export async function run(context) {
  const call=(fn,...args)=>context.evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const {foes,lamp,entries,maxHealth}=await prepareLampLook(context,['belt']);
  await call(pose,'approach',createFootFight(foes),lamp,entries,maxHealth,FOOT_FIGHT_RULE.lamp.deadline,true);
  await call(async()=>{
    const app=window.__qaApp,{state,course}=app.duel,world=state.arena.worldJob;
    const [guard,thrower]=world.actors.filter(a=>a.footFightKind), f=state.fighter;
    const paint=()=>{app.onFrame(state);window.__render.renderFrame();};
    const advance=(ticks,fire=false)=>{app._footPointer.fire=fire;for(let i=0;i<ticks;i++)app.advance(1/120);paint();};
    const foot=world.job.steps[world.job.stepIndex].places[0].smotherFoot;
    const aim=(actor,dist)=>{
      const x=foot.x+4.5,z=foot.z,near=course.nearest(x,z);
      Object.assign(f,{x,z,y:foot.y,groundY:foot.y,s:near.s,lateral:near.lateral,yaw:-Math.PI/2,pitch:-.04,airHeight:0});
      Object.assign(actor,{x:x-dist,y:foot.y,z,approachTarget:null,yaw:Math.PI/2});
      paint();
    };
    const read=()=>{
      const model=window.__render.scene.getObjectByName('Belt taser');
      const cells=[0,1,2,3].filter(i=>model?.getObjectByName('Taser cell '+i).visible).length;
      return {cells,spark:model?.getObjectByName('Taser spark').visible,id:world.taserStun?.id,
        guard:guard.health,thrower:thrower.health,shot:state.footWeapons.belt.shot?.serial??0};
    };
    const events=[];app.duel.onChange((_,e)=>{if(e.arenaTell?.cue==='taser.spark')events.push(e.arenaTell.cue);});
    advance(2);
    for(let i=0;i<9&&state.footWeapons.selected!=='taser';i++)app.duel.footBeltAction('next');
    advance(66);
    if(state.footWeapons.selected!=='taser') throw Error('Belt selected '+state.footWeapons.selected);
    aim(guard,1.35);Object.assign(thrower,{x:f.x-11,z:f.z+2});
    const audio=app.audio; audio.setMuted(false);audio.setPaused(false);audio.unlock();await audio.context.resume();
    const output=audio.context.createMediaStreamDestination();audio.output.connect(output);
    const rec=new MediaRecorder(output.stream),chunks=[];
    rec.ondataavailable=e=>chunks.push(e.data);
    const clip=new Promise(resolve=>rec.onstop=()=>{const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:rec.mimeType}));});
    window.taserLook={advance,aim,guard,thrower,f,read,paint,events,rec,clip,world};
  });
  await context.waitFor("(()=>{taserLook.paint();return taserLook.read().cells===4})()", 'four lit cells in the raised hand',30000);
  await context.screenshot('01-charged');
  const first=await call(()=>{const l=window.taserLook;l.rec.start();l.advance(1,true);return l.read();});
  assert.equal(first.id,foes[0].id);assert(first.spark);assert.equal(first.cells,0);assert.equal(first.guard,80);
  await context.screenshot('02-spark');
  await call(()=>{taserLook.advance(95);});
  await context.screenshot('03-stunned');
  const middle=await call(()=>{const l=taserLook;l.aim(l.guard,14);l.advance(390);return l.read();});
  assert.equal(middle.cells,2);assert(!middle.spark);
  await context.screenshot('04-refilling');
  const full=await call(()=>{const l=taserLook;l.advance(490);l.aim(l.thrower,1.35);return l.read();});
  assert.equal(full.cells,4);
  await context.screenshot('05-recharged');
  const last=await call(async()=>{
    const l=taserLook;l.advance(1,true);
    await new Promise(resolve=>setTimeout(resolve,250));
    l.rec.stop();return {reading:l.read(),events:l.events,audio:await l.clip};
  });
  assert.equal(last.reading.id,foes[1].id);assert.equal(last.reading.thrower,40);assert(last.reading.spark);
  assert.deepEqual(last.events,['taser.spark','taser.spark']);
  await context.screenshot('06-second-spark');
  await writeFile(join(context.outputDir,'taser-sparks.webm'),Buffer.from(last.audio,'base64'));
  await writeFile(join(context.outputDir,'readings.json'),JSON.stringify({first,middle,full,last:last.reading,cues:last.events},null,2));
}
