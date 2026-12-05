import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageFunctions as yard} from './everburn-job2.mjs';
import {EVERBURN_JOBS} from '../../src/world/jobs/everburn.js';

export async function run(context) {
  const call = (fn,...args) => context.evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const ready = fn => '('+fn.toString()+')()';
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-everburn,people-harm');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#wasteland-visit')",'memory-only menu',90000);
  await call(yard.prepare);
  await context.waitFor(ready(yard.yard),'yard',60000);
  await call(()=>{
    const style=document.createElement('style');
    style.textContent='.qa-temporary-saves, body > details { display:none!important }';
    document.head.append(style);
  });
  const job=EVERBURN_JOBS.find(row=>row.id==='everburn-get-out-and-walk'), readings=[];
  for(const speed of [9,32,70]) {
    await call(definition=>{
      const app=window.__qaApp;
      if (!app._startArenaFight({venueId:'scablands', mode:'world-job', opponents:0,job:definition})) throw Error('Light the Town did not open');
      app.stop();
      app.advance(4);
    }, job);
    await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.arena?.worldJob?.peopleHarmOn && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'",'Tin Town',120000);
    await call(kmh=>{
      const app=window.__qaApp, {duel}=app, s=duel.state, world=s.arena.worldJob;
      const citizen=world.storyPeople.find(p=>p.id==='moss');
      const from={...citizen.position}, near=duel.course.nearest(from.x,from.z-7);
      Object.assign(s,{s:near.s,prevS:near.s,lateral:near.lateral,prevLateral:near.lateral,
        headingError:-duel.course.at(near.s).heading,speedMph:kmh/1.609344,groundHeight:from.y,prevGroundHeight:from.y,
        airHeight:0,prevAirHeight:0,impactTimer:0,slipAngle:0,yawVelocity:0,countdown:0,status:'racing'});
      const rows=[];
      const off=duel.onChange((_,event)=>{
        if(event.personBumped) rows.push({id:event.personBumped.personId, from:event.personBumped.from,
          to:event.personBumped.position, mph:event.personBumped.impactMph, afterMph:s.speedMph,
          damage:event.personInjured?.damage??0,cue:event.arenaTell?.cue});
      });
      window.__carBumpProof={kmh,from,rows,off,move(){
        duel.setInput({throttle:s.speedMph*1.609344<kmh?1:0,steer:0,brake:0});
        duel.step(1/120);
      },paint(){
        app.onFrame(s);
        const render=window.__render;
        render.renderFrame();
        const camera=render.camera;
        camera.position.set(from.x+8,from.y+4.2,from.z-8);
        camera.lookAt(from.x,from.y+1,from.z-1.5);
        camera.updateMatrixWorld(true);
        render.renderer.render(render.scene,camera);
      }};
      window.__carBumpProof.paint();
    },speed);
    await context.waitFor("!!window.__render.scene.getObjectByName('story-person-moss')",'Moss drawn in the town',90000);
    await call(()=>window.__carBumpProof.paint());
    await context.screenshot(speed+'-approach');
    const contact=await call(()=>{
      const p=window.__carBumpProof;
      for(let i=0;i<1000 && !p.rows.length;i++) p.move();
      p.paint();
      return p.rows;
    });
    assert.equal(contact[0]?.id,'moss',JSON.stringify(contact));
    await context.screenshot(speed+'-bump');
    const row=await call(()=>{
      const p=window.__carBumpProof, {duel}=window.__qaApp, s=duel.state, w=s.arena.worldJob;
      for(let i=0;i<1100 && duel.course.worldAt(s.s,s.lateral).z<p.from.z+4;i++) p.move();
      p.paint(); p.off?.();
      return {kmh:p.kmh,events:p.rows,health:w.storyPeople.find(a=>a.id==='moss').health,
        z:duel.course.worldAt(s.s,s.lateral).z, fromZ:p.from.z};
    });
    assert.equal(row.events.length,1,JSON.stringify(row));
    assert.equal(row.events[0].cue,'fight.boof');
    assert(row.z>row.fromZ+3);
    readings.push(row);
    await context.screenshot(speed+'-clear');
  }
  assert.equal(readings[0].events[0].damage,0);
  assert(readings[1].health<readings[0].health && readings[2].health<readings[1].health);
  await writeFile(join(context.outputDir,'bumps.json'),JSON.stringify(readings,null,2));
}
