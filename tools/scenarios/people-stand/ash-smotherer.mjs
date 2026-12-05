// Same location, light, lens and pose time on both sides of each comparison.
// The controls below belong to the memory-only camera stand.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createFootFight, FOOT_FIGHT_RULE} from '../../../src/world/jobs/foot-fight-rule.js';
import {pose, prepareLampLook} from '../look-night-1-lamp.mjs';

const rows = [
  ['Standing','idle',.25], ['Arm raised','raise-arm',.45], ['Strike','strike',.15],
  ['Struck','struck',.12], ['Knees give','fall',.125], ['Hips drop','fall',.375],
  ['Shoulders descend','fall',.625], ['Head settles','fall',.875], ['Lying','lying',.25],
  ['Climbing','climb',.65], ['Working at the lamp','smother',.33],
];

async function setStand(rows) {
  if (!window.name.startsWith('__duel_qa_tab_v2:') ||
      !Object.getOwnPropertyDescriptor(window,'localStorage')?.value) throw Error('Memory-only tab required');
  const {GLTFLoader,AnimationMixer} = window.P4KitsQa;
  const {scene} = window.__render;
  const asset = await new GLTFLoader().loadAsync('/assets/models/wasteland/trial/ash-smotherer.glb');
  const model = asset.scene, mixer = new AnimationMixer(model);
  const clips = new Map(asset.animations.map(c => [c.name,c]));
  for (const id of ['idle','turn','walk','sprint','raise-arm','strike','struck','fall','lying','climb','smother']) {
    if (!clips.has(id)) throw Error('Missing smotherer movement '+id);
  }
  const levels = [];
  model.traverse(n => {
    if (!n.isSkinnedMesh) return;
    levels.push(n.userData.lod); n.visible = n.userData.lod === 'near';
  });
  if (levels.sort().join(',') !== 'far,near') throw Error('Expected one near and one far mesh');
  model.visible = false;
  scene.add(model);
  const canvas = document.createElement('canvas');
  canvas.width = 1440; canvas.height = 40+rows.length*237;
  const g = canvas.getContext('2d');
  g.fillStyle='#16191d'; g.fillRect(0,0,canvas.width,canvas.height);
  g.fillStyle='#fff'; g.font='bold 16px sans-serif';
  ['Tin Town · released','Tin Town · smotherer','Gate lamp · released','Gate lamp · smotherer']
    .forEach((s,i)=>g.fillText(s,i*360+8,24));
  rows.forEach(([label],i)=>g.fillText(label,8,54+i*237));
  window.smothererStand={model,mixer,clips,canvas};
}

async function place(night, point) {
  const app=window.__qaApp, state=app.duel.state, w=state.arena.worldJob;
  const guard=w.actors.find(a=>a.footFightKind==='ash-smotherer'), terrain=window.__render.scene.getObjectByName('The Scablands');
  w.actors=[guard]; w.night1.night=night;
  Object.assign(guard,point,{yaw:.35, knockedDown:false});
  delete guard.walkedAt; delete guard.fellAt;
  w.job.stepState.smothering=false; w.job.stepState.smotherSeconds=0;
  const y=terrain.userData.drawnGroundHeightAt(point.x,point.z);
  Object.assign(state.fighter,{x:point.x+2.,y:point.y,z:point.z+3.,groundY:point.y,yaw:Math.PI,pitch:-.1});
  const q=window.smothererStand;
  Object.assign(q,{at:{x:point.x,y,z:point.z}, night});
  app.onFrame(state);
  // Let the chapter's actual day/night blend settle without advancing combat.
  const begin=performance.now();
  do { window.__render.renderFrame(); await new Promise(requestAnimationFrame); } while(performance.now()-begin<4000);
}

function expose(index, clip, t, health) {
  const app=window.__qaApp, state=app.duel.state, world=state.arena.worldJob;
  const {model,mixer,clips,canvas,at,night}=window.smothererStand;
  const {renderer,scene,camera}=window.__render, guard=world.actors[0];
  const fight=world.job.stepState.brandAsh, man=fight.men[guard.id];
  const falling=clip==='fall'||clip==='lying';
  guard.knockedDown=falling;
  guard.fellAt=falling?world.clockSec-(clip==='lying'?1.2:t):undefined;
  guard.health=man.health=falling?0:health;
  man.strike=clip==='raise-arm'?.5-t:null;
  world.job.stepState.smothering=night&&(clip==='climb'||clip==='smother');
  world.job.stepState.smotherSeconds=clip==='climb'?t*.35:clip==='smother'?1.08:0;
  app.onFrame(state); window.__render.renderFrame();
  const boxes=scene.getObjectByName('Town Ash Men')?.getObjectByName('On-foot fighters');
  if (!boxes?.getObjectByName('fighter-plates')?.count) throw Error('Missing released smotherer');
  model.position.set(at.x,at.y,at.z); model.rotation.y=guard.yaw;
  if (world.job.stepState.smothering) {
    const lampId=world.job.steps[world.job.stepIndex].places[0].id;
    const glow=scene.getObjectByName('Glow of the town lamp: '+lampId);
    if (!glow) throw Error('The burner is missing from '+lampId);
    const burner=glow.getWorldPosition(camera.position.clone());
    model.rotation.y=Math.atan2(burner.x-guard.x,burner.z-guard.z);
    const f=clip==='climb'?t*t*(3-2*t):1;
    model.position.y+=(burner.y-1.57-at.y)*f;
  }
  mixer.stopAllAction();
  const action=mixer.clipAction(clips.get(clip));
  action.reset().play(); action.paused=true; action.time=Math.min(t,action.getClip().duration); mixer.update(0);
  model.updateMatrixWorld(true);
  const lifted=world.job.stepState.smothering?model.position.y-at.y:0;
  const lookY=at.y+(falling?.72:1.02)+lifted*.45;
  camera.position.set(at.x+2.1,lookY+1.02,at.z+2.9);
  camera.lookAt(at.x,lookY,at.z-.30); camera.fov=44;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  const target=renderer.getRenderTarget(), view=renderer.domElement;
  const tile=document.createElement('canvas'); tile.width=360; tile.height=216;
  const g=tile.getContext('2d',{willReadFrequently:true}), sheet=canvas.getContext('2d');
  const draw=()=>{
    renderer.clear(); renderer.render(scene,camera);
    const w=Math.min(view.width,view.height*tile.width/tile.height);
    g.drawImage(view,(view.width-w)/2,0,w,view.height,0,0,tile.width,tile.height);
    return g.getImageData(0,0,tile.width,tile.height).data;
  };
  try {
    renderer.setRenderTarget(null); boxes.visible=false; model.visible=false;
    const empty=draw();
    const counts=[];
    for (const [col,trial] of [false,true].entries()) {
      boxes.visible=!trial; model.visible=trial;
      const pic=draw(); let pixels=0;
      for(let i=0;i<pic.length;i+=4) if(Math.abs(pic[i]-empty[i])+Math.abs(pic[i+1]-empty[i+1])+Math.abs(pic[i+2]-empty[i+2])>16) pixels++;
      if(pixels<200) throw Error('Smotherer outside the '+clip+' frame: '+pixels+' pixels');
      counts.push(pixels);
      sheet.drawImage(tile,((night?2:0)+col)*360,60+index*237);
    }
    const joints={};
    model.traverse(n=>{
      const name=n.name.replace(/[._]/g,'');
      if (n.isBone && ['head','pelvis','shinL','handL'].includes(name)) {
        joints[name]=n.getWorldPosition(camera.position.clone()).toArray()
          .map((v,i)=>+(v-[at.x,at.y,at.z][i]).toFixed(3));
      }
    });
    if (Object.keys(joints).length!==4) throw Error('Missing head, pelvis, knee or hand in '+clip);
    return {location:night?'gate-night':'town-day',clip,time:t,visiblePixels:counts,joints};
  } finally {boxes.visible=true;model.visible=false;renderer.setRenderTarget(target);}
}

export async function smothererStand(context) {
  const call=(fn,...args)=>context.evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const {foes,lamp,entries,maxHealth}=await prepareLampLook(context, [], {loadTrial:true});
  await call(pose,'approach',createFootFight(foes),lamp,entries,maxHealth,FOOT_FIGHT_RULE.lamp.deadline);
  await call(setStand,rows);
  const home=NIGHT_1_SITES.home.position;
  const gate=await call(()=>{const w=window.__qaApp.duel.state.arena.worldJob;return w.job.steps[w.job.stepIndex].places[0].smotherFoot;});
  const measurements=[];
  for (const [night,spot] of [[false,{...home,z:home.z-6}],[true,gate]]) {
    await call(place,night,spot);
    for(const [i,[label,clip,t]] of rows.entries()) {
      if(!night && (clip==='climb'||clip==='smother')) continue;
      measurements.push(await call(expose,i,clip,t,FOOT_FIGHT_RULE.kinds['ash-smotherer'].health));
    }
  }
  const jpg=await call(()=>{
    const c=window.smothererStand.canvas;
    for(const quality of [.86,.75,.65,.55,.45,.35]) {
      const data=c.toDataURL('image/jpeg',quality).split(',')[1];
      if(data.length*.75<500000) return data;
    }
    throw Error('Smotherer review sheet exceeds 500 KB');
  });
  const path=join(context.outputDir,'smotherer.jpg');
  await writeFile(path,Buffer.from(jpg,'base64')); context.screenshots.push(path);
  await writeFile(join(context.outputDir,'smotherer-poses.json'),JSON.stringify(measurements,null,2)+'\n');
}
