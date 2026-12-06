// Four Ash cars on the East Road. The Long Cold's own parked-rider path draws the vehicles.
// ASH_BUGGY_TIMING=1 selects the reserved, headed Performance reading.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, furnaceStop, nightLedger, raise, startNight5, turn} from '../nights-things-stand.mjs';
import {night5RoadBattle} from '../../src/world/jobs/night-5-last.js';
import {washRiderJob} from '../../src/world/jobs/wash-riders.js';
import {sliceLine} from '../../src/world/scablands-ways.js';
import {summarizeNightFrames} from './frame-pacing.mjs';

const buggy = 'ash-raider-buggy';
const timing = process.env.ASH_BUGGY_TIMING === '1';
const stop = furnaceStop(360);
const pose = (side, forward) => turn(stop.position, stop.heading, side, forward);
const angle = (position, target) => Math.atan2(target.x-position.x, target.z-position.z);
const positions = [[0,0],[-4,7],[4,12],[-1,18]].map(([side,forward]) => pose(side,forward));
const battle = night5RoadBattle({ledger: nightLedger([]), lastNight: {aid:{}, first:'road'}});
const native = battle.roadRiders;
const appearsAt = battle.furnaceActor.battle.comesOutAtMetres;
const meeting = sliceLine(battle.path.map(p=>p.position),appearsAt,appearsAt+1)[0];
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const wash = washRiderJob().steps[0];
const firstNightGap = gap(meeting,native[0].start.position);
const firstWashGap = gap(wash.carStart,wash.riders[0].start);
const riders = positions.map((position,index) => ({...native[index % native.length],
  id:'long-cold-furnace-rider-'+(index+1), start:{position:{...position,y:0}}, heading:angle(position,pose(-2,-9))}));
const cameraAt = (side, distance, lift, target = positions[0]) =>
  cut(raise(pose(side, distance),lift),raise(target,.77),54);
const cameras = {road:cameraAt(-2,-17,1.72), alongside:cameraAt(4,-3.5,1.46),
  encounter:cameraAt(-2,-firstNightGap,1.72), wash:cameraAt(-2,-firstWashGap,1.72)};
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


function firePixels(ids) {
  const api = window.__render, renderer = api.renderer, canvas = renderer.domElement;
  const scratch = document.createElement('canvas');
  scratch.width = canvas.width; scratch.height = canvas.height;
  const ctx = scratch.getContext('2d', {willReadFrequently:true});
  const fires = ids.map(id => api.scene.getObjectByName('World job actor: '+id).getObjectByName('Ash firepot'));
  function sample() {
    renderer.render(api.scene, api.camera);
    ctx.drawImage(canvas, 0, 0);
    return ctx.getImageData(0, 0, scratch.width, scratch.height).data;
  }
  const lit = sample();
  const points = fires.map(fire => {
    const at = fire.localToWorld(api.camera.position.clone().set(0,.082,0));
    const radius = Math.max(6,Math.ceil(.34*api.camera.projectionMatrix.elements[5]*canvas.height*.5/at.distanceTo(api.camera.position)));
    at.project(api.camera);
    return [Math.round((at.x+1)*.5*canvas.width), Math.round((1-at.y)*.5*canvas.height), radius];
  });
  return points.map(([x,y,radius], index) => {
    fires[index].visible = false;
    const dark = sample();
    fires[index].visible = true;
    let pixels = 0, maxRed = 0;
    for (let j=Math.max(0,y-radius); j<=Math.min(canvas.height-1,y+radius); j++) {
      for (let i=Math.max(0,x-radius); i<=Math.min(canvas.width-1,x+radius); i++) {
        const at = 4*(j*canvas.width+i), red = lit[at]-dark[at];
        if (red>24 && red>1.4*(lit[at+2]-dark[at+2])) pixels++;
        maxRed = Math.max(maxRed,red);
      }
    }
    return {x,y,pixels,maxRed};
  });
}

function moveRiders(ids, moving) {
  const world = window.__qaApp.duel.state.arena.worldJob;
  const defs = world.job.steps[world.job.stepIndex].waitingActors;
  for (const [i,id] of ids.entries()) {
    const actor = world.actors.find(row=>row.id===id), start = defs[i].start.position;
    if (moving) {
      actor.lookStartingPose = {position:{...actor.position},hasFloorHeight:actor.hasFloorHeight};
      defs[i].path = [{x:start.x+30*Math.sin(actor.heading), z:start.z+30*Math.cos(actor.heading)}];
    } else {
      Object.assign(actor, actor.lookStartingPose);
      delete actor.lookStartingPose;
      delete defs[i].path;
    }
  }
  world.follow = moving ? {speed:1.5} : null;
  return true;
}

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
  const ids = JSON.stringify(riders.map(r=>r.id)), records = [];
  for (const after of timing ? [true] : [false,true]) {
    const key=await begin(context,after);
    for (const night of timing ? [true] : [false,true]) {
      await context.evaluate('Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter,'+JSON.stringify({night, dawn:!night})+');true');
      // A fresh headless WebGL program can take longer to compile than the
      // whole four-second dusk transition. Wait for the rendered night.
      if (night && after) await context.waitFor("window.__render.scene.getObjectByName('Ash firepot')?.visible && window.__render.scene.getObjectByName('Glowing coal bed')?.material.opacity >= .995", 'full night on the ember bed',120000);
      for (const [name,camera] of Object.entries(cameras)) {
        if (timing && name !== 'road' || (!night || !after) && ['encounter','wash'].includes(name)) continue;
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
        const pictures=await context.evaluate(`(() => {
          const api=window.__render;
          api.renderFrame();
          const eye=api.camera.position, expected=${JSON.stringify(camera.position)};
          if(Math.hypot(eye.x-expected.x,eye.y-expected.y,eye.z-expected.z)>.10)
            throw Error('The chapter camera missed its mark: '+JSON.stringify([eye,expected]));
          // Read the production draw in the same turn. The compositor can
          // otherwise present the preceding story cut when the picture is taken.
          api.renderer.render(api.scene,api.camera);
          const capture=()=>api.renderer.domElement.toDataURL('image/png').split(',')[1];
          const result={live:capture()};
          if (${after && !night} && ${ids}.some(id=>api.scene.getObjectByName('World job actor: '+id).getObjectByName('Ash firepot').visible))
            throw Error('The firepot changed the photographed daytime buggy');
          if (${!timing && after && night && (name==='road'||name==='alongside')}) {
            const pots=${ids}.map(id=>api.scene.getObjectByName('World job actor: '+id).getObjectByName('Ash firepot'));
            for(const pot of pots) pot.visible=false;
            api.renderer.render(api.scene,api.camera); result.round1=capture();
            for(const pot of pots) pot.visible=true;
            if (${name==='alongside'}) {
              const spill=pots.map(pot=>pot.children.find(node=>node.isPointLight));
              for(const light of spill) light.visible=false;
              api.renderer.render(api.scene,api.camera); result.noSpill=capture();
              for(const light of spill) light.visible=true;
            }
            api.renderer.render(api.scene,api.camera);
          }
          return result;
        })()`);
        for (const [kind,data] of Object.entries(pictures)) {
          const prefix=kind==='live'?'':kind+'-';
          await writeFile(join(context.outputDir,prefix+filename+'.png'),Buffer.from(data,'base64'));
        }
        if (!after || !night || name === 'alongside') continue;
        const before = await context.evaluate('('+firePixels.toString()+')('+ids+')');
        await context.evaluate('('+moveRiders.toString()+')('+ids+',true)');
        if (!timing) {
          await new Promise(resolve=>setTimeout(resolve,1300));
          const moving = await context.evaluate('('+firePixels.toString()+')('+ids+')');
          const travelled=await context.evaluate(`(() => {
            const w=window.__qaApp.duel.state.arena.worldJob;
            return w.job.steps[w.job.stepIndex].waitingActors.map(def=>{
              const a=w.actors.find(row=>row.id===def.id).position, b=def.start.position;
              return Math.hypot(a.x-b.x,a.z-b.z);
            });
          })()`);
          records.push({name, distance:name==='road'?17:name==='encounter'?firstNightGap:firstWashGap,before,moving,travelled});
          await writeFile(join(context.outputDir,'ember-points.json'),JSON.stringify(records,null,2));
          await context.evaluate('('+moveRiders.toString()+')('+ids+',false)');
          assert.ok(travelled.every(m=>m>0.3),'each native actor moved');
          assert.ok([...before,...moving].every(p=>p.pixels>=3 && p.maxRed>=45),
            'every individual fire must produce a visible warm point, at rest and moving: '+JSON.stringify(records.at(-1)));
          continue;
        }
        assert.ok(context.headed,'Timing requires headed Chrome');
        const result=await context.evaluate(`(async()=>{
          const app=window.__qaApp, start=app.duel.state.stageTimeSec, intervals=[];
          const ids=${JSON.stringify(riders.map(r=>r.id))}, api=window.__render;
          const nodes=ids.map(id=>api.scene.getObjectByName('World job actor: '+id));
          const fires=nodes.map(n=>n.getObjectByName('Ash firepot'));
          const starts=nodes.map(n=>n.position.clone());
          const view=()=> (${inspect.toString()})(ids,${JSON.stringify(key)},nodes);
          let before=await new Promise(requestAnimationFrame);
          for(let i=0;i<120;i++){
            const now=await new Promise(requestAnimationFrame);
            const cars=view();
            if(document.hidden || !app.visualReady || app.ambientOcclusionEnabled!==false ||
              app.duel.state.paused || !fires.every(f=>f.visible) || cars.length!==4 || !cars.every(row=>row.onScreen))
              throw Error('Timing lost a vehicle or Performance stopped drawing');
            intervals.push(now-before);before=now;
          }
          const gl=window.__render.renderer.getContext(), chip=gl.getExtension('WEBGL_debug_renderer_info');
          return {intervals,travelled:nodes.map((n,i)=>n.position.distanceTo(starts[i])),elapsed:app.duel.state.stageTimeSec-start,device:chip&&gl.getParameter(chip.UNMASKED_RENDERER_WEBGL),
            worldBuildMs:Number(document.querySelector('#view3d').dataset.worldBuildMs)};
        })()`);
        const {intervals,...report}=result;
        Object.assign(report,summarizeNightFrames(intervals),{visible:4,quality:'performance',night:true});
        await writeFile(join(context.outputDir,'four-vehicles.json'),JSON.stringify(report,null,2)+'\n');
        assert.ok(report.travelled.every(m=>m>.3) && report.elapsed>0 && report.p95<=18.5 && report.worldBuildMs<1000, JSON.stringify(report));
      }
    }
  }
}
