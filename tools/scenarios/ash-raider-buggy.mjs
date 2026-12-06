// Four Ash cars on the East Road. The Long Cold's own parked-rider path draws the vehicles.
// ASH_BUGGY_TIMING=1 selects the reserved, headed Performance reading.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, furnaceStop, nightLedger, raise, startNight5, turn} from '../nights-things-stand.mjs';
import {night5RoadBattle} from '../../src/world/jobs/night-5-last.js';
import {summarizeNightFrames} from './frame-pacing.mjs';

const buggy = 'ash-raider-buggy';
const timing = process.env.ASH_BUGGY_TIMING === '1';
const stop = furnaceStop(360);
const pose = (side, forward) => turn(stop.position, stop.heading, side, forward);
const angle = (position, target) => Math.atan2(target.x-position.x, target.z-position.z);
const positions = [[0,0],[-4,7],[4,12],[-1,18]].map(([side,forward]) => pose(side,forward));
const native = night5RoadBattle({ledger: nightLedger([]), lastNight: {aid:{}, first:'road'}}).roadRiders;
const riders = positions.map((position,index) => ({...native[index % native.length],
  id:'long-cold-furnace-rider-'+(index+1), start:{position:{...position,y:0}}, heading:angle(position,pose(-2,-9))}));
const cameraAt = (side, distance, lift, target = positions[0]) =>
  cut(raise(pose(side, distance),lift),raise(target,.77),54);
const cameras = {road:cameraAt(-2,-17,1.72), alongside:cameraAt(4,-3.5,1.46)};
function inspect(ids, key, cached) {
  const api=window.__render, result=[];
  api.camera.updateMatrixWorld();
  for (const [index,id] of ids.entries()) {
    const node=cached ? cached[index] : api.scene.getObjectByName('World job actor: '+id);
    if (!node || !node.visible || node.userData.vehicleKey !== key) continue;
    const centre=node.getWorldPosition(api.camera.position.clone());
    centre.y += .75;
    centre.project(api.camera);
    result.push({id, onScreen:Math.abs(centre.x)<.98 && Math.abs(centre.y)<.98 && Math.abs(centre.z)<1});
  }
  return result;
}
const read = key => '('+inspect.toString()+')('+JSON.stringify(riders.map(r=>r.id))+','+JSON.stringify(key)+')';

async function begin(context, after) {
  const routed = {...context, navigate: path => context.navigate(after ? path.replace('?flags=','?flags=ash-vehicles,') : path)};
  await startNight5(routed, nightLedger([]), 'Ash road look');
  await context.evaluate("window.__qaApp.setGraphicsQuality('performance')");
  const row = {id:'ash-road-review', kind:'night-5-action', action:'still', stationary:true, seconds:9999, then:'done',
    chapterStage:{positions:[], footStart:null, carStart:{...pose(-4,-12),heading:stop.heading},resetActors:true},
    waitingActors:riders, camera:cameras.road, sceneCamera:cameras.road};
  await context.evaluate(call('stage',row));
  const key=after?buggy:'dusthawk_rally';
  await context.waitFor(read(key)+'.length===4','four native enemy vehicles ('+key+')',120000);
  await context.evaluate(call('frame'));
  return key;
}

export async function run(context) {
  const settle = () => new Promise(resolve=>setTimeout(resolve,3800));
  for (const after of timing ? [true] : [false,true]) {
    const key=await begin(context,after);
    for (const night of timing ? [false] : [false,true]) {
      await context.evaluate('Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter,'+JSON.stringify({night, dawn:!night})+');true');
      for (const [name,camera] of Object.entries(cameras)) {
        if (timing && name !== 'road') continue;
        await context.evaluate(call('patch',{camera, sceneCamera:camera}));
        // The story takes its cut on entering the step. A later camera in the
        // same held step must also reach the live chapter.
        await context.evaluate('window.__qaApp.duel.state.arena.worldJob.chapter.camera='+JSON.stringify(camera)+';true');
        await settle();
        await context.evaluate(call('frame'));
        const visible = await context.evaluate(read(key));
        assert.equal(visible.length,4);
        assert.ok(visible[0].onScreen, JSON.stringify(visible));
        if (name==='road') assert.ok(visible.every(row=>row.onScreen),JSON.stringify(visible));
        const filename=[after?'buggy':'dusthawk',night?'night':'day',name].join('-');
        const picture=await context.evaluate(`(() => {
          const api=window.__render;
          api.renderFrame();
          const eye=api.camera.position, expected=${JSON.stringify(camera.position)};
          if(Math.hypot(eye.x-expected.x,eye.y-expected.y,eye.z-expected.z)>.10)
            throw Error('The chapter camera missed its mark: '+JSON.stringify([eye,expected]));
          // Read the production draw in the same turn. The compositor can
          // otherwise present the preceding story cut when the picture is taken.
          api.renderer.render(api.scene,api.camera);
          return api.renderer.domElement.toDataURL('image/png').split(',')[1];
        })()`);
        await writeFile(join(context.outputDir,filename+'.png'),Buffer.from(picture,'base64'));
        if (!timing) continue;
        assert.ok(context.headed,'Timing requires headed Chrome');
        const result=await context.evaluate(`(async()=>{
          const app=window.__qaApp, start=app.duel.state.stageTimeSec, intervals=[];
          const ids=${JSON.stringify(riders.map(r=>r.id))}, api=window.__render;
          const nodes=ids.map(id=>api.scene.getObjectByName('World job actor: '+id));
          const view=()=> (${inspect.toString()})(ids,${JSON.stringify(key)},nodes);
          let before=await new Promise(requestAnimationFrame);
          for(let i=0;i<120;i++){
            const now=await new Promise(requestAnimationFrame);
            const cars=view();
            if(document.hidden || !app.visualReady || app.ambientOcclusionEnabled!==false ||
              app.duel.state.paused || cars.length!==4 || !cars.every(row=>row.onScreen))
              throw Error('Timing lost a vehicle or Performance stopped drawing');
            intervals.push(now-before);before=now;
          }
          const gl=window.__render.renderer.getContext(), chip=gl.getExtension('WEBGL_debug_renderer_info');
          return {intervals,elapsed:app.duel.state.stageTimeSec-start,device:chip&&gl.getParameter(chip.UNMASKED_RENDERER_WEBGL),
            worldBuildMs:Number(document.querySelector('#view3d').dataset.worldBuildMs)};
        })()`);
        const {intervals,...report}=result;
        Object.assign(report,summarizeNightFrames(intervals),{visible:4,quality:'performance'});
        await writeFile(join(context.outputDir,'four-vehicles.json'),JSON.stringify(report,null,2)+'\n');
        assert.ok(report.elapsed>0 && report.p95<=18.5 && report.worldBuildMs<1000, JSON.stringify(report));
      }
    }
  }
}
