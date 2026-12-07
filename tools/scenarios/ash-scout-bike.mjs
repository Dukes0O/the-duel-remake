// Native world-actor drawings at the scout's authored East Road post.
// ASH_SCOUT_TIMING=1 reserves the headed Performance reading with four buggies.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call,cut,raise,turn,nightLedger,startNight5} from '../nights-things-stand.mjs';
import {EVERBURN_JOBS} from '../../src/world/jobs/everburn.js';
import {summarizeNightFrames} from './frame-pacing.mjs';

const scout=EVERBURN_JOBS.flatMap(j=>j.steps).find(s=>s.scout).scout;
const at=scout.start.position, heading=scout.heading;
const pose=(side,forward)=>turn(at,heading,side,forward);
const timing=process.env.ASH_SCOUT_TIMING==='1';
const requestedViews=process.env.ASH_SCOUT_VIEWS?.split(',');
const riders=[{...scout,start:{position:{...at,y:0}}},
  ...[[-4,-8],[4,-10],[-10,-16],[10,-19]].map(([side,ahead],i)=>({
    id:'scout-escort-'+i,renderCar:'dusthawk_rally',vehicleLook:'ash-raider-buggy',health:100,
    start:{position:{...pose(side,ahead),y:0}},heading}))];
const ids=riders.map(r=>r.id);
const firstForward=-Math.sqrt(scout.sightRadius**2-8**2);
const camera=(side,forward,lift,target=raise(at,.86))=>cut(raise(pose(side,forward),lift),target,48);
const cameras={side:camera(-3.7,0,1.2),front:camera(-.8,3.6,1.1),
  alongside:camera(-3.4,2.1,1.25),reverse:camera(3.5,1.9,1.2),
  encounter:camera(-8,firstForward,1.72),
  formation:camera(-1,17,1.72,raise(pose(0,-6),.85))};

function visibleVehicles(ids) {
  const api=window.__render;
  api.camera.updateMatrixWorld();
  return ids.map(id=>{
    const n=api.scene.getObjectByName('World job actor: '+id);
    if(!n||!n.visible)return {id,visible:false};
    const p=n.getWorldPosition(api.camera.position.clone());p.y+=.8;p.project(api.camera);
    return {id,key:n.userData.vehicleKey,visible:Math.abs(p.x)<.98&&Math.abs(p.y)<.98&&Math.abs(p.z)<1};
  });
}

export async function run(context) {
  await startNight5({...context,navigate:path=>context.navigate(path.replace('?flags=','?flags=ash-vehicles,'))},nightLedger([]),'Scout bike review');
  await context.evaluate("window.__qaApp.setGraphicsQuality('performance')");
  const row={id:'scout-bike-review',kind:'night-5-action',action:'still',stationary:true,seconds:9999,then:'done',
    chapterStage:{positions:[],footStart:null,carStart:{...pose(-8,-14),heading},resetActors:true},
    waitingActors:riders,camera:cameras.alongside,sceneCamera:cameras.alongside};
  await context.evaluate(call('stage',row));
  await context.waitFor("window.__render.scene.getObjectByName('World job actor: ash-scout')?.userData.vehicleKey==='ash-scout-bike'",'native scout bike',120000);
  await context.waitFor("window.__render.scene.getObjectsByProperty('name','Ash raider · grey').some(n=>n.userData.fightActor==='ash-scout/seat')",'mounted Ash scout',120000);
  const records=[];
  for(const night of timing?[true]:[false,true]) {
    await context.evaluate('Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter,'+JSON.stringify({night,dawn:!night})+');true');
    for(const [name,view] of Object.entries(cameras)) {
      if(requestedViews&&!requestedViews.includes(name))continue;
      if(timing&&name!=='formation'||!timing&&night&&['side','front','reverse'].includes(name))continue;
      if(name==='encounter'||name==='formation') {
        // First contact has the scout alone and the player's car at the eye,
        // so neither stress buggies nor a nearby player's headlights help him read.
        const first=name==='encounter';
        await context.evaluate(call('stage',{...row,waitingActors:first?[riders[0]]:riders,
          chapterStage:{...row.chapterStage,carStart:first?{...pose(-8,firstForward),heading}:row.chapterStage.carStart},
          camera:view,sceneCamera:view}));
        await context.evaluate('Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter,'+JSON.stringify({night,dawn:!night})+');true');
      } else await context.evaluate(call('patch',{camera:view,sceneCamera:view}));
      await context.evaluate('window.__qaApp.duel.state.arena.worldJob.chapter.camera='+JSON.stringify(view)+';true');
      if(night) await context.waitFor("window.__render.scene.getObjectByName('World job actor: ash-scout')?.getObjectByName('Ash firepot').visible && window.__render.scene.getObjectByName('World job actor: ash-scout').getObjectByName('Glowing coal bed').material.opacity>=.995",'full night on scout pot',120000);
      await new Promise(r=>setTimeout(r,4000));
      await context.evaluate(call('frame'));
      const visible=await context.evaluate('('+visibleVehicles.toString()+')('+JSON.stringify(ids)+')');
      assert.equal(visible[0].key,'ash-scout-bike'); assert.ok(visible[0].visible);
      if(name==='formation')assert.ok(visible.every(n=>n.visible),JSON.stringify(visible));
      const pictures=await context.evaluate(`(()=>{
        const api=window.__render, bike=api.scene.getObjectByName('World job actor: ash-scout');
        api.renderFrame();
        api.renderer.render(api.scene,api.camera);
        const grab=()=>api.renderer.domElement.toDataURL('image/png').split(',')[1];
        const live=grab(),fire=bike.getObjectByName('Ash firepot');
        if(${night}&&(!fire.visible||bike.getObjectByName('Glowing coal bed').material.opacity<.995))throw Error('Night capture preceded the lit firepot');
        const triangles=(()=>{let t=0,d=0;bike.traverse(n=>{if(n.isMesh){t+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;d++;}});return {triangles:t,draws:d};})();
        const result={live,triangles};
        if(${night}){fire.visible=false;api.renderer.render(api.scene,api.camera);result.unlit=grab();fire.visible=true;}
        return result;
      })()`);
      for(const field of ['live','unlit'])if(pictures[field])await writeFile(join(context.outputDir,[night?'night':'day',name,field].join('-')+'.png'),Buffer.from(pictures[field],'base64'));
      records.push({night,view:name,visible,...pictures.triangles,distance:name==='encounter'?scout.sightRadius:undefined});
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
            !visible.every(v=>v.visible)||!nodes.every(n=>n.getObjectByName('Ash firepot').visible))throw Error('Timing lost a lit vehicle or Performance stopped drawing');
          intervals.push(now-before);before=now;
        }
        const gl=api.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
        return {intervals,travelled:nodes.map((n,i)=>n.position.distanceTo(starts[i])),device:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),worldBuildMs:Number(document.querySelector('#view3d').dataset.worldBuildMs)};
      })()`);
      const {intervals,...report}=sample;
      Object.assign(report,summarizeNightFrames(intervals),{visible:5,quality:'performance',night:true});
      await writeFile(join(context.outputDir,'five-vehicles.json'),JSON.stringify(report,null,2)+'\n');
      assert.ok(report.travelled.every(m=>m>.3),'all five vehicles move during the sample');
    }
  }
  await writeFile(join(context.outputDir,'scout-views.json'),JSON.stringify(records,null,2)+'\n');
}
