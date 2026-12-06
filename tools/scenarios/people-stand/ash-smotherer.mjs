// Same location, light, lens and pose time on both sides of each comparison.
// The controls below belong to the memory-only camera stand.
import {readFile, writeFile} from 'node:fs/promises';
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

async function setStand(rows, role) {
  if (!window.name.startsWith('__duel_qa_tab_v2:') ||
      !Object.getOwnPropertyDescriptor(window,'localStorage')?.value) throw Error('Memory-only tab required');
  const {GLTFLoader,AnimationMixer} = window.P4KitsQa;
  const {scene} = window.__render;
  const asset = await new GLTFLoader().loadAsync('/assets/models/wasteland/people/ash-'+role+'.glb');
  const model = asset.scene, mixer = new AnimationMixer(model);
  const clips = new Map(asset.animations.map(c => [c.name,c]));
  for (const id of ['idle','turn','walk','sprint','raise-arm','strike','struck','fall','lying',...rows.map(row=>row[1])]) {
    if (!clips.has(id)) throw Error('Missing '+role+' movement '+id);
  }
  const levels = [];
  model.traverse(n => {
    if (!n.isSkinnedMesh) return;
    n.castShadow = n.receiveShadow = true;
    n.frustumCulled = false;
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
  ['Tin Town · released','Tin Town · '+role,'Gate lamp · released','Gate lamp · '+role]
    .forEach((s,i)=>g.fillText(s,i*360+8,24));
  rows.forEach(([label,clip],i)=>g.fillText(label,i>=9?728:8,54+i*237));
  window.smothererStand={model,mixer,clips,canvas,role};
}

async function place(night, point) {
  const app=window.__qaApp, state=app.duel.state, w=state.arena.worldJob;
  const role=window.smothererStand.role;
  const kind=role==='raider'?'ash-searcher':'ash-'+role;
  const guard=w.actors.find(a=>a.footFightKind===kind)||w.actors[0], terrain=window.__render.scene.getObjectByName('The Scablands');
  guard.footFightKind=kind; w.actors=[guard]; w.night1.night=night;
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
  if(clip==='throw') man.ash={from:{x:guard.x,y:guard.y,z:guard.z},position:{x:guard.x+2,y:guard.y,z:guard.z+2},remaining:.8-t,flightSeconds:.8};
  else man.ash=null;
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
  const lookY=at.y+(falling?.72:1.02)+lifted;
  // The head travels about 1.56 m away from the player. A side view lets
  // the four fall frames show that distance instead of hiding it in depth.
  if (falling) {
    camera.position.set(at.x+3.35,lookY+.68,at.z+.15);
    camera.lookAt(at.x-.15,lookY,at.z-.75);
  } else if (clip==='ride' && t>.4) {
    camera.position.set(at.x+3.15,lookY+.35,at.z+.15);
    camera.lookAt(at.x,lookY-.04,at.z);
  } else if (world.job.stepState.smothering) {
    camera.position.set(at.x+2.85,lookY+.40,at.z-1.70);
    camera.lookAt(at.x+.15,lookY+.08,at.z+.23);
  } else {
    camera.position.set(at.x+2.1,lookY+1.02,at.z+2.9);
    camera.lookAt(at.x,lookY,at.z-.30);
  }
  camera.fov=44;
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
    const measuredBones=['head','pelvis','shinL','footL','handL','handR','forearmR'];
    model.traverse(n=>{
      const name=n.name.replace(/[._]/g,'');
      if (n.isBone && measuredBones.includes(name)) {
        joints[name]=n.getWorldPosition(camera.position.clone()).toArray()
          .map((v,i)=>+(v-[at.x,at.y,at.z][i]).toFixed(3));
      }
    });
    if (Object.keys(joints).length!==measuredBones.length) throw Error('Missing smotherer pose joints in '+clip);
    const away = camera.position.clone().set(at.x-state.fighter.x, 0, at.z-state.fighter.z).normalize();
    const headAlongBlow = +(joints.head[0]*away.x+joints.head[2]*away.z).toFixed(3);
    const surfaces = {};
    const land = scene.getObjectByName('The Scablands').userData;
    model.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return;
      const point = camera.position.clone(), lowest = point.clone();
      let bottom = Infinity, top = -Infinity;
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
        if (point.y < bottom) { bottom = point.y; lowest.copy(point); }
        top = Math.max(top, point.y);
      }
      surfaces[mesh.userData.lod] = {
        lowestY: +(bottom-at.y).toFixed(3), height: +(top-bottom).toFixed(3),
        groundGap: +(bottom-land.drawnGroundHeightAt(lowest.x, lowest.z)).toFixed(3),
      };
    });
    let burnerDistance;
    if (world.job.stepState.smothering) {
      const lampId=world.job.steps[world.job.stepIndex].places[0].id;
      const burner=scene.getObjectByName('Glow of the town lamp: '+lampId).getWorldPosition(camera.position.clone());
      burnerDistance = Object.fromEntries(['handL','handR'].map(name=>{
        const [x,y,z]=joints[name];
        return [name,+Math.hypot(at.x+x-burner.x, at.y+y-burner.y, at.z+z-burner.z).toFixed(3)];
      }));
    }
    return {location:night?'gate-night':'town-day',clip,time:t,visiblePixels:counts,joints,headAlongBlow,surfaces,burnerDistance};
  } finally {boxes.visible=true;model.visible=false;renderer.setRenderTarget(target);}
}

// The two daylight cells opposite climbing and smothering are unused. Pair
// the registered portraits there with close views in the ordinary town light.
async function portraitPair(index, angle, label, photo) {
  const {model,canvas,at,role} = window.smothererStand;
  const {camera,renderer,scene} = window.__render;
  const sheet = canvas.getContext('2d'), top = 60+index*237;
  const reference = new Image();
  reference.src = 'data:image/jpeg;base64,'+photo;
  await reference.decode();
  sheet.fillStyle = '#fff'; sheet.font = 'bold 16px sans-serif';
  sheet.fillText(label+' · source', 8, top-6);
  sheet.fillText(label+' · Tin Town', 368, top-6);
  sheet.drawImage(reference, 0,0,reference.width,reference.width, 72,top,216,216);
  const boxes = scene.getObjectByName('Town Ash Men').getObjectByName('On-foot fighters');
  const target = renderer.getRenderTarget();
  try {
    boxes.visible = false; model.visible = true;
    const yaw = model.rotation.y+angle;
    const eye=role==='thrower'?1.50:role==='raider'?1.60:1.67;
    camera.position.set(at.x+1.19*Math.sin(yaw),at.y+eye+.03,at.z+1.19*Math.cos(yaw));
    camera.lookAt(at.x,at.y+eye,at.z); camera.fov = 27;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene,camera);
    const view = renderer.domElement, width = Math.min(view.width, view.height*360/216);
    sheet.drawImage(view,(view.width-width)/2,0,width,view.height,360,top,360,216);
  } finally { boxes.visible = true; model.visible = false; renderer.setRenderTarget(target); }
}

function placeSix() {
  const app=window.__qaApp, state=app.duel.state, w=state.arena.worldJob;
  const {at}=window.smothererStand;
  const drawing=window.__render.scene.getObjectByName('Town Ash Men').getObjectByName('Ash body drawings');
  drawing.userData.releasedStudy=false;
  const basis=w.actors[0], fight=w.job.stepState.brandAsh;
  const kinds=['ash-smotherer','ash-smotherer','ash-thrower','ash-thrower','ash-searcher','ash-searcher'];
  const land=window.__render.scene.getObjectByName('The Scablands');
  const {Raycaster,Vector3}=window.P4KitsQa;
  const surfaces=[];
  land.traverseVisible(node=>{
    if(node.isMesh && !node.isSkinnedMesh && !node.isSprite) surfaces.push(node);
  });
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1.1);
  w.actors=kinds.map((kind,i)=>{
    const x=at.x+(i-2.5)*1.12, z=at.z, id='ash-sheet-'+i;
    const terrain=land.userData.drawnGroundHeightAt(x,z);
    ray.ray.origin.set(x,terrain+.55,z);
    const hit=ray.intersectObjects(surfaces,false).find(hit=>hit.normal?.y>.7 && hit.point.y>=terrain-.15);
    const groundY=hit?.point.y ?? terrain;
    const y=groundY-land.userData.drawnFeet.shift(x,z,groundY);
    const health=kind==='ash-smotherer' ? 80 : 40;
    fight.men[id]={kind,health,strike:null,ash:null};
    return {...basis,id,x,y,z,groundY,yaw:0,footFightKind:kind,health,knockedDown:false,flameAsh:null,fellAt:undefined};
  });
  w.job.stepState.smothering=false;
  app.onFrame(state);
}

function sixInGame() {
  const app=window.__qaApp;
  app.onFrame(app.duel.state);
  const group=window.__render.scene.getObjectByName('Town Ash Men').getObjectByName('Ash body drawings');
  return group.children.filter(n=>String(n.userData.fightActor).startsWith('ash-sheet-')&&n.visible).length===6;
}

function photographSix() {
  const q=window.smothererStand, {camera,renderer,scene}=window.__render;
  const group=scene.getObjectByName('Town Ash Men').getObjectByName('Ash body drawings');
  const men=group.children.filter(n=>String(n.userData.fightActor).startsWith('ash-sheet-')&&n.visible);
  if(new Set(men.map(n=>n.name)).size!==6) throw Error('Two men in the raid row have the same body and shade');
  const aim=q.at;
  camera.position.set(aim.x,aim.y+1.65,aim.z+6.7); camera.lookAt(aim.x,aim.y+.98,aim.z);
  camera.fov=42;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const old=renderer.getRenderTarget();
  // Leave the chapter's terrain and lighting centred at the normal observation
  // point. Omit the local player's body, carried tool and HUD bars from this portrait.
  const omitted=[];
  scene.traverse(node=>{
    if (node.visible && ['Rigged on-foot fighters','First-person hands and gear','Ash Man health bars'].includes(node.name)) omitted.push(node);
  });
  for (const node of omitted) node.visible=false;
  try { renderer.setRenderTarget(null);renderer.clear();renderer.render(scene,camera); }
  finally { for (const node of omitted) node.visible=true; }
  const view=renderer.domElement, previous=q.canvas;
  const combined=document.createElement('canvas');
  const w=combined.width=previous.width,h=previous.height;
  combined.height=h+418;
  const g=combined.getContext('2d');g.drawImage(previous,0,0);
  g.fillStyle='#16191d';g.fillRect(0,h,w,418);g.fillStyle='white';g.font='bold 16px sans-serif';
  g.fillText('Tin Town · six Ash Men in their two coat shades',8,h+19);
  const crop=view.width*370/w;g.drawImage(view,0,(view.height-crop)/2,view.width,crop,0,h+24,w,370);
  g.textAlign='center';
  for (const man of men) {
    const point=man.position.clone().project(camera);
    g.fillText(man.name.replace(/^Ash /,''),(point.x+1)*w/2,h+411);
  }
  q.canvas=combined;renderer.setRenderTarget(old);
  return men.map(man=>({id:man.userData.fightActor,appearance:man.name,clip:man.userData.clip,rootY:man.position.y,groundY:window.__qaApp.duel.state.arena.worldJob.actors.find(a=>a.id===man.userData.fightActor).groundY}));
}


export async function smothererStand(context,role='smotherer') {
  const exposures=role==='smotherer'?rows:[...rows.slice(0,9),...(role==='thrower'?
    [['Warning · arm back','throw',.32],['Sack released','throw',.60]]:
    [['Mounted · front','ride',.1],['Mounted · seat','ride',.55]])];
  const call=(fn,...args)=>context.evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const {foes,lamp,entries,maxHealth}=await prepareLampLook(context, [], {loadTrial:true});
  await call(() => {
    window.__render.scene.getObjectByName('Town Ash Men').getObjectByName('Ash body drawings').userData.releasedStudy = true;
  });
  await call(pose,'approach',createFootFight(foes),lamp,entries,maxHealth,FOOT_FIGHT_RULE.lamp.deadline);
  await call(setStand,exposures,role);
  const home=NIGHT_1_SITES.home.position;
  const gate=await call(()=>{const w=window.__qaApp.duel.state.arena.worldJob;return w.job.steps[w.job.stepIndex].places[0].smotherFoot;});
  const measurements=[];
  for (const [night,spot] of [[false,{...home,z:home.z-6}],[true,gate]]) {
    await call(place,night,spot);
    for(const [i,[label,clip,t]] of exposures.entries()) {
      if(!night && i>=9) continue;
      const health = FOOT_FIGHT_RULE.kinds[role==='raider'?'ash-searcher':'ash-'+role].health;
      if (clip==='lying') measurements.push(await call(expose,i,'fall',1,health));
      measurements.push(await call(expose,i,clip,t,health));
      if (!night && clip==='idle') {
        for (const [face, angle, name, row] of [['front', 0, role==='smotherer'?'Hood front':'Face front', 9], ['left', Math.PI/2, role==='smotherer'?'Hood and sack in profile':'Face in profile', 10]]) {
          const photo = await readFile(new URL('../../blender/references/night-1/ash-'+role+'-head-'+face+'.jpg', import.meta.url));
          await call(portraitPair,row,angle,name,photo.toString('base64'));
        }
      }
    }
  }
  await call(place,false,{...home,z:home.z-6});
  await call(placeSix);
  await context.waitFor('('+sixInGame.toString()+')()', 'six loaded Ash Men', 60000);
  const six = await call(photographSix);
  await writeFile(join(context.outputDir,role+'-six.json'),JSON.stringify(six,null,2)+'\n');
  const jpg=await call(()=>{
    const c=window.smothererStand.canvas;
    for(const quality of [.86,.75,.65,.55,.45,.35]) {
      const data=c.toDataURL('image/jpeg',quality).split(',')[1];
      if(data.length*.75<500000) return data;
    }
    throw Error('Smotherer review sheet exceeds 500 KB');
  });
  const path=join(context.outputDir,role+'.jpg');
  await writeFile(path,Buffer.from(jpg,'base64')); context.screenshots.push(path);
  await writeFile(join(context.outputDir,role+'-poses.json'),JSON.stringify(measurements,null,2)+'\n');
}

// Lamp portraits use the installed actors and the chapter's normal exposure.
async function clothPortraits(references) {
  const {camera,renderer,scene}=window.__render;
  const q=window.smothererStand, group=scene.getObjectByName('Town Ash Men').getObjectByName('Ash body drawings');
  const men=group.children.filter(node=>node.userData.fightActor?.startsWith('ash-sheet-'));
  const canvas=document.createElement('canvas'), width=360, height=355;
  canvas.width=4*width; canvas.height=3*(height+34);
  const g=canvas.getContext('2d');
  g.fillStyle='#17191e';g.fillRect(0,0,canvas.width,canvas.height);
  const hidden=[];
  scene.traverse(node=>{
    if(node.visible && ['Rigged on-foot fighters','First-person hands and gear','Ash Man health bars'].includes(node.name)) hidden.push(node);
  });
  const previous=renderer.getRenderTarget(), measurements=[];
  const lampPosition=men.find(node=>node.name==='Ash smotherer · grey').position.clone();
  try {
    for(const node of hidden) node.visible=false;
    renderer.setRenderTarget(null);
    for(const [i,ref] of references.entries()){
      const man=men.find(node=>node.name==='Ash '+ref.role+' · grey');
      if(!man) throw Error('Missing ordinary '+ref.role);
      const original=man.position.clone();
      const top=i*(height+34), at=man.position, eye={smotherer:1.52,thrower:1.34,raider:1.43}[ref.role];
      g.fillStyle='white';g.font='bold 18px sans-serif';
      ['Front photo','Lamp · front','Lamp · three-quarters','Left photo'].forEach((label,j)=>
        g.fillText(ref.role+' · '+label,j*width+6,top+24));
      for(const [j,key] of [[0,'front'],[3,'left']]){
        const photo=new Image();photo.src='data:image/jpeg;base64,'+ref[key];await photo.decode();
        g.drawImage(photo,125,35,775,765,j*width,top+34,width,height);
      }
      // Photo decoding yields to the normal game loop; place the subject only
      // once all reference images are decoded and both exposures can run together.
      man.position.copy(lampPosition);
      for(const node of hidden) node.visible=false;
      for(const node of men) node.visible=node===man;
      for(const [column,angle] of [[1,0],[2,.84]]){
        const yaw=man.rotation.y+angle;
        camera.position.set(at.x+1.63*Math.sin(yaw),at.y+eye+.05,at.z+1.63*Math.cos(yaw));
        camera.lookAt(at.x,at.y+eye,at.z);camera.fov=31;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
        renderer.clear();renderer.render(scene,camera);
        const view=renderer.domElement, crop=Math.min(view.width,view.height*width/height);
        g.drawImage(view,(view.width-crop)/2,0,crop,view.height,column*width,top+34,width,height);
      }
      measurements.push({role:ref.role,body:man.name,actor:man.userData.fightActor,clip:man.userData.clip,eye,lampPosition:at.toArray()});
      man.position.copy(original);
    }
  } finally {
    for(const node of [...men,...hidden]) node.visible=true;
    renderer.setRenderTarget(previous);
  }
  q.canvas=canvas;
  return measurements;
}

export async function ashClothStand(context) {
  const call=(fn,...args)=>context.evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const {foes,lamp,entries,maxHealth}=await prepareLampLook(context,[],{loadTrial:true});
  await call(pose,'approach',createFootFight(foes),lamp,entries,maxHealth,FOOT_FIGHT_RULE.lamp.deadline);
  await call(setStand,rows,'smotherer');
  const gate=await call(()=>{const w=window.__qaApp.duel.state.arena.worldJob;return w.job.steps[w.job.stepIndex].places[0].smotherFoot;});
  await call(place,true,gate);
  await call(placeSix);
  await context.waitFor('('+sixInGame.toString()+')()', 'all six ordinary Ash bodies under the lamp',60000);
  const references=[];
  for(const role of ['smotherer','thrower','raider']){
    const ref={role};
    for(const side of ['front','left']){
      const source=new URL('../../blender/references/night-1/ash-'+role+'-'+side+'.jpg',import.meta.url);
      ref[side]=(await readFile(source)).toString('base64');
    }
    references.push(ref);
  }
  const close=await call(clothPortraits,references);
  const home=NIGHT_1_SITES.home.position;
  await call(place,false,{...home,z:home.z-6});
  await call(placeSix);
  await context.waitFor('('+sixInGame.toString()+')()', 'six loaded bodies in the Tin Town yard',60000);
  const six=await call(photographSix);
  const jpg=await call(()=>{
    const canvas=window.smothererStand.canvas;
    for(const quality of [.92,.87,.82,.77,.72,.65]){
      const jpg=canvas.toDataURL('image/jpeg',quality).split(',')[1];
      if(jpg.length*.75<500000) return jpg;
    }
    throw Error('Ash lamp sheet exceeds 500 KB');
  });
  const path=join(context.outputDir,'ash-cloth.jpg');
  await writeFile(path,Buffer.from(jpg,'base64'));context.screenshots.push(path);
  await writeFile(join(context.outputDir,'ash-cloth.json'),JSON.stringify({close,six},null,2)+'\n');
}
