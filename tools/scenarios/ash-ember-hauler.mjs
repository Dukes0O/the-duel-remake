// The ember hauler drawn in the running game at the furnace riders' own watch
// posts, by day and at night. ASH_HAULER_TIMING=1 keeps only the headed
// Performance reading with four haulers moving at night.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call,cut,raise,turn,nightLedger,startNight5} from '../nights-things-stand.mjs';
import {EVERBURN_JOBS} from '../../src/world/jobs/everburn.js';
import {FURNACE_SKYLINE} from '../../src/world/jobs/furnace-sightings.js';
import {sees} from '../../src/world/scablands-ways.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {summarizeNightFrames} from './frame-pacing.mjs';

const furnace=EVERBURN_JOBS.flatMap(j=>j.steps).find(s=>s.furnaceRiders).furnaceRiders;
// Posts carry only x and z; turn() adds the ground's height for cameras and targets.
const post=furnace[0].start.position, at=turn(post,0,0,0);
const middle=turn({x:(post.x+furnace[1].start.position.x)/2,z:(post.z+furnace[1].start.position.z)/2},0,0,0);
// The riders face the way the watch sends them: down toward the glass's
// sweep below the Steps, the line tools/test-everburn-job1.mjs drives.
const heading=Math.PI/12;
// The watch stands 32 m up, so its edge hides the posts from the low ground.
// A car first sees the pair as it comes over that edge after him: the first
// point down their line that a car's eye 250 m further on can see.
const seen=point=>sees(turn(point,heading,-6,250),point,{heightAt:scablandsSurfaceHeightAt,eye:1.72,target:1.2,step:5});
const edge=[...Array(40).keys()].map(k=>turn(middle,heading,0,k*10)).find(seen);
assert.ok(edge,'a car 250 m from the edge of the watch can see the riders');
const pose=(side,forward,from=at)=>turn(from,heading,side,forward);
const timing=process.env.ASH_HAULER_TIMING==='1';
const requestedViews=process.env.ASH_HAULER_VIEWS?.split(',');
const rider=(def,position)=>({...def,start:{position:{...position,y:0}},heading});
const pair=furnace.map(def=>rider(def,def.start.position));
const four=[...pair,...[[-3,-11],[9,-13]].map(([side,ahead],i)=>rider({...furnace[0],id:'hauler-escort-'+i},pose(side,ahead,middle)))];
const camera=(side,forward,lift,target=raise(at,1.2),from=at,fov=48)=>cut(raise(pose(side,forward,from),lift),target,fov);
// The driver sits on the hauler's left (+side), so the near views look from there.
const views={
  side:{riders:[pair[0]],camera:camera(7.6,.3,1.35)},
  front:{riders:[pair[0]],camera:camera(1.8,9.5,1.5)},
  three:{riders:[pair[0]],camera:camera(6.4,7,2.4,raise(at,1.05))},
  alongside:{riders:[pair[0]],camera:camera(4.4,2.2,1.45,raise(pose(-.4,.6),1.15)),night:true},
  watch:{riders:pair,camera:camera(-9,32,1.72,raise(middle,1.1),middle,40),night:true},
  encounter:{riders:furnace.map((def,i)=>rider(def,pose(i?6:-6,0,edge))),camera:camera(-6,250,1.72,raise(edge,1.2),edge,48),night:true,first:true},
  formation:{riders:four,camera:camera(-4,26,2.2,raise(pose(3,-6,middle),1),middle,48),timing:true},
};

function visibleVehicles(ids) {
  const api=window.__render;
  api.camera.updateMatrixWorld();
  return ids.map(id=>{
    const n=api.scene.getObjectByName('World job actor: '+id);
    if(!n||!n.visible)return {id,visible:false};
    const p=n.getWorldPosition(api.camera.position.clone());p.y+=1.2;p.project(api.camera);
    return {id,key:n.userData.vehicleKey,visible:Math.abs(p.x)<.98&&Math.abs(p.y)<.98&&Math.abs(p.z)<1};
  });
}

export async function run(context) {
  await startNight5({...context,navigate:path=>context.navigate(path.replace('?flags=','?flags=ash-vehicles,'))},nightLedger([]),'Ember hauler review');
  await context.evaluate("window.__qaApp.setGraphicsQuality('performance')");
  const row={id:'ember-hauler-review',kind:'night-5-action',action:'still',stationary:true,seconds:9999,then:'done',
    chapterStage:{positions:[],footStart:null,carStart:{...pose(-14,40,middle),heading:heading+Math.PI},resetActors:true},
    waitingActors:pair,camera:views.watch.camera,sceneCamera:views.watch.camera};
  await context.evaluate(call('stage',row));
  await context.waitFor("window.__render.scene.getObjectByName('World job actor: furnace-rider-1')?.userData.vehicleKey==='ash-ember-hauler'",'native ember hauler',120000);
  await context.waitFor("(()=>{let seated=false;window.__render.scene.traverse(n=>{seated||=n.userData.fightActor==='furnace-rider-1/seat';});return seated;})()",'seated furnace rider',120000);
  const records=[];
  for(const night of timing?[true]:[false,true]) for(const [name,view] of Object.entries(views)) {
    if(requestedViews&&!requestedViews.includes(name))continue;
    if(timing!==!!view.timing||night&&!view.night&&!view.timing)continue;
    const ids=view.riders.map(r=>r.id);
    // First sight has the pair alone and the player's car at the eye, so no
    // headlights help the haulers read at 250 m.
    const car=view.first?{...pose(-6,250,edge),heading:heading+Math.PI}:row.chapterStage.carStart;
    await context.evaluate(call('stage',{...row,waitingActors:view.riders,chapterStage:{...row.chapterStage,carStart:car},
      camera:view.camera,sceneCamera:view.camera}));
    await context.evaluate('Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter,'+JSON.stringify({night,dawn:!night})+');true');
    await context.evaluate('window.__qaApp.duel.state.arena.worldJob.chapter.camera='+JSON.stringify(view.camera)+';true');
    await context.waitFor(`${JSON.stringify(ids)}.every(id=>window.__render.scene.getObjectByName('World job actor: '+id)?.userData.vehicleKey==='ash-ember-hauler')`,'haulers drawn for '+name,120000);
    if(night) await context.waitFor(`${JSON.stringify(ids)}.every(id=>{const n=window.__render.scene.getObjectByName('World job actor: '+id);return n.getObjectByName('Ash firepot').visible&&n.getObjectByName('Glowing coal bed').material.opacity>=.995;})`,'full night on the coals',120000);
    await new Promise(r=>setTimeout(r,4000));
    await context.evaluate(call('frame'));
    const visible=await context.evaluate('('+visibleVehicles.toString()+')('+JSON.stringify(ids)+')');
    const pictures=await context.evaluate(`(()=>{
      const api=window.__render, haulers=${JSON.stringify(ids)}.map(id=>api.scene.getObjectByName('World job actor: '+id));
      api.renderFrame();
      api.renderer.render(api.scene,api.camera);
      const grab=()=>api.renderer.domElement.toDataURL('image/png').split(',')[1];
      const live=grab(),fires=haulers.map(n=>n.getObjectByName('Ash firepot')),holes=haulers.map(n=>n.getObjectByName('Ash hauler draught holes'));
      if(${night}&&fires.some(f=>!f.visible))throw Error('Night capture preceded the lit coals');
      let triangles=0,draws=0;haulers[0].traverse(n=>{if(n.isMesh){triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;draws++;}});
      const centre=haulers[0].getWorldPosition(api.camera.position.clone()),distance=+centre.distanceTo(api.camera.position).toFixed(1);
      const result={live,triangles:Math.round(triangles),draws,distance,camera:{eye:api.camera.position.toArray().map(v=>+v.toFixed(2)),hauler:haulers[0].position.toArray().map(v=>+v.toFixed(2))}};
      if(${night}){fires.forEach(f=>f.visible=false);holes.forEach(h=>h.visible=false);api.renderer.render(api.scene,api.camera);result.unlit=grab();fires.forEach(f=>f.visible=true);holes.forEach(h=>h.visible=true);}
      return result;
    })()`);
    for(const field of ['live','unlit'])if(pictures[field])await writeFile(join(context.outputDir,[night?'night':'day',name,field].join('-')+'.png'),Buffer.from(pictures[field],'base64'));
    records.push({night,view:name,visible,triangles:pictures.triangles,draws:pictures.draws,distance:pictures.distance});
    assert.ok(visible.every(v=>v.key==='ash-ember-hauler'&&v.visible),name+': '+JSON.stringify(visible)+' camera '+JSON.stringify(pictures.camera));
    if(!timing)continue;
    assert.ok(context.headed,'frame timing needs headed Chrome');
    await context.evaluate(`(()=>{
      const w=window.__qaApp.duel.state.arena.worldJob;
      for(const def of w.job.steps[w.job.stepIndex].waitingActors){
        const a=w.actors.find(a=>a.id===def.id);
        def.path=[{x:a.position.x+30*Math.sin(a.heading),z:a.position.z+30*Math.cos(a.heading)}];
      }
      w.follow={speed:1.5};return true;
    })()`);
    const sample=await context.evaluate(`(async()=>{
      const api=window.__render,app=window.__qaApp,ids=${JSON.stringify(ids)};
      const nodes=ids.map(id=>api.scene.getObjectByName('World job actor: '+id)),starts=nodes.map(n=>n.position.clone());
      const intervals=[];let before=await new Promise(requestAnimationFrame);
      for(let i=0;i<120;i++){
        const now=await new Promise(requestAnimationFrame),visible=(${visibleVehicles.toString()})(ids);
        if(document.hidden||!app.visualReady||app.ambientOcclusionEnabled!==false||app.duel.state.paused||
          !visible.every(v=>v.visible)||!nodes.every(n=>n.getObjectByName('Ash firepot').visible))throw Error('Timing lost a lit hauler or Performance stopped drawing');
        intervals.push(now-before);before=now;
      }
      const gl=api.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
      return {intervals,travelled:nodes.map((n,i)=>n.position.distanceTo(starts[i])),device:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),worldBuildMs:Number(document.querySelector('#view3d').dataset.worldBuildMs)};
    })()`);
    const {intervals,...report}=sample;
    Object.assign(report,summarizeNightFrames(intervals),{visible:4,quality:'performance',night:true});
    await writeFile(join(context.outputDir,'four-haulers.json'),JSON.stringify(report,null,2)+'\n');
    assert.ok(report.travelled.every(m=>m>.3),'all four haulers move during the sample');
  }
  assert.ok(Math.hypot(at.x-FURNACE_SKYLINE.x,at.z-FURNACE_SKYLINE.z)<10,'the pictures stand at the furnace watch');
  await writeFile(join(context.outputDir,'hauler-views.json'),JSON.stringify(records,null,2)+'\n');
}
