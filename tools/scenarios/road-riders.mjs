import assert from 'node:assert/strict';
import {build} from 'vite';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// The same memory-only menu offers all three difficulties and the optional five-car roadblock by hand.
export const reviewPath='/tools/menu-check.html?flags=hidden-road,story-everburn,road-riders,arsenal,arsenal-wave3,scablands-realism&road-riders-review=1';
export const readySource=`window.__qaApp?.duel.state.status === 'menu' && !!document.querySelector('[data-wash-fight]')`;
export const prepareSource = `document.querySelector('[data-wash-player]').click()`;
export const visitReadySource = `!!document.querySelector('#wasteland-visit') && !document.querySelector('#wasteland-visit').disabled`;
export const visitSource = `document.querySelector('#wasteland-visit').click()`;
export const yardSource = `window.__qaApp.isYardHomeActive()`;
export const fightSource = difficulty => `document.querySelector('[data-wash-fight="${difficulty}"]').click()`;
export const loadedSource = `window.__qaApp.duel.state.status === 'racing' && window.__qaApp.duel.state.arena?.worldJob?.definition.id === 'wash-road-riders' && window.__render?.scene?.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'`;
export const stateSource=`({difficulty:window.__qaApp.duel.state.cpuDifficulty,riders:window.__qaApp.duel.state.arena.worldJob.riderFight.riders.length})`;

export async function run(context) {
  const results = [];
  const study=process.env.ASH_SEAT_STUDY;
  for (const difficulty of (study==='pictures'?['easy']:['easy','medium','hard'])) {
    await context.navigate(reviewPath);
    await context.waitFor(readySource, 'the Wash review controls', 60000);
    await context.evaluate(prepareSource);
    await context.waitFor(visitReadySource, 'the temporary player can enter the Wasteland', 30000);
    await context.evaluate(visitSource);
    await context.waitFor(yardSource, 'the player reached the yard', 60000);
    await context.evaluate(fightSource(difficulty));
    await context.waitFor(loadedSource, 'the fight at the Wash', 120000);
    const state = await context.evaluate(stateSource);
    assert.deepEqual(state,{difficulty,riders:3});
    await context.screenshot('wash-'+difficulty);
    results.push(state);
    if(difficulty==='easy' && (study==='1'||study==='pictures')) await riderPictures(context);
  }
  await writeFile(join(context.outputDir,'road-riders.json'),JSON.stringify(results,null,2)+'\n');
}

// Photograph the installed body in the ordinary Wash fight. All changes below
// belong to the memory-only camera, including the chapter lighting comparison.
async function riderPictures(context) {
  const result = await build({configFile:false,logLevel:'silent',build:{write:false,minify:true,
    lib:{entry:fileURLToPath(new URL('../../src/combat-armor.js',import.meta.url)),formats:['iife'],name:'RiderDamage'}}});
  await context.evaluate((Array.isArray(result)?result[0]:result).output.find(item=>item.type==='chunk').code+';window.riderDamage=RiderDamage');
  await context.evaluate('window.__qaApp.stop(); window.__render.renderFrame()');
  const ready = `(()=>{const app=window.__qaApp, r=window.__render; r.renderFrame();
    const world=r.scene.getObjectByName('The Scablands');
    return !!world.getObjectByName('Ash riders in their cars').children.find(n=>n.userData.clip==='ride')})()`;
  await context.waitFor(ready,'a seated Ash Man from the ordinary road scene',60000);
  await context.evaluate('('+meet.toString()+')()');
  const rows = [];
  async function shot(light, distance, previous, leaving=false) {
    const row = await context.evaluate('('+take.toString()+')('+[light,distance,previous,leaving].map(JSON.stringify).join(',')+')');
    const path = join(context.outputDir,[light,distance,leaving?'on-foot':previous?'released':'occupied'].join('-')+'.jpg');
    await writeFile(path,Buffer.from(row.image,'base64'));delete row.image;
    context.screenshots.push(path);rows.push(row);
  }
  for (const light of ['day','night']) {
    await context.evaluate('('+settle.toString()+')('+JSON.stringify(light)+')');
    for (const distance of ['road','alongside']) {
      await shot(light,distance,true);await shot(light,distance,false);
    }
  }
  await context.evaluate('('+settle.toString()+')("day")');
  await shot('day','exit',false);
  await context.evaluate('('+leaveCar.toString()+')()');
  await context.waitFor(`(()=>{const a=window.__qaApp,w=a.duel.state.arena.worldJob;window.__render.renderFrame();
    const crew=w.actors.filter(n=>n.riderCrew&&n.id.startsWith(window.ashStudy.jobId+'/crew/'));
    const view=window.__render.scene.getObjectByName('Road riders and ash sacks');
    return crew.length>0&&view.getObjectByName('Ash body drawings').children.some(n=>n.userData.fightActor===crew[0].id)})()`,
    'the wrecked car releases its real crew onto the road',60000);
  await shot('day','exit',false,true);
  await context.evaluate('('+clearWreck.toString()+')()');
  await shot('day','clear',false,true);
  await writeFile(join(context.outputDir,'ash-seats.json'),JSON.stringify(rows,null,2)+'\n');
}

function meet() {
  // Drive the real encounter to its first approach. The road photograph is taken
  // from the player's position at that instant, with the day and night pair held there.
  const app=window.__qaApp, d=app.duel, state=d.state;
  for(let i=0;i<2400;i++) {
    const eye=d.course.worldAt(state.s,state.lateral);
    for(const car of state.opponents) {
      if(!car.roadRider || car.combatWrecking || car.roadRider.phase==='home') continue;
      const at=d.course.worldAt(car.s,car.lateral), metres=Math.hypot(eye.x-at.x,eye.z-at.z);
      if(metres<=18) {
        const terrain=window.__render.scene.getObjectByName('The Scablands');
        window.ashStudy={id:car.arenaId,jobId:car.jobId,metres,eye:[eye.x,terrain.userData.drawnGroundHeightAt(eye.x,eye.z)+1.36,eye.z]};
        app.onFrame(state);window.__render.renderFrame();return;
      }
    }
    d.step(1/60);
  }
  throw Error('No Ash car reached the player in the Wash encounter');
}

async function settle(light) {
  const app=window.__qaApp, state=app.duel.state, w=state.arena.worldJob;
  w.chapter={...w.chapter,night:light==='night'};
  // Use the game's four-second dusk transition while holding the encounter still.
  const start=performance.now();
  do {window.__render.renderFrame();await new Promise(requestAnimationFrame);} while(performance.now()-start<6500);
}

function leaveCar() {
  const app=window.__qaApp, state=app.duel.state;
  const car=state.opponents.find(c=>c.arenaId===window.ashStudy.id);
  car.armor=.5;window.riderDamage.applyArmorDamage(app.duel,car,'crossbow',{owner:'player'});
  for(let i=0;i<12;i++) app.duel.step(1/60);
  app.onFrame(state);window.__render.renderFrame();
}

async function clearWreck() {
  const app=window.__qaApp;
  for(let frame=0;frame<90;frame++) {
    app.duel.step(1/60);
    if(frame%3===0){app.onFrame(app.duel.state);window.__render.renderFrame();await new Promise(requestAnimationFrame);}
  }
}

function take(light,distance,previous,leaving) {
  const {scene,renderer,camera}=window.__render, app=window.__qaApp, state=app.duel.state;
  const world=scene.getObjectByName('The Scablands'), seated=world.getObjectByName('Ash riders in their cars');
  const car=state.opponents.find(c=>c.arenaId===window.ashStudy.id), vehicle=world.userData.vehicleForActor(car);
  const id=car.arenaId+'/seat', man=seated.children.find(n=>n.userData.fightActor===id);
  if (!vehicle?.visible || Boolean(man)===leaving) throw Error('Wrong occupied state for '+id);
  const stock=vehicle.userData.driver;
  if (stock.visible) throw Error('The stock driver still occupies the Ash driver seat');
  const hidden=[],shown=[];
  if(previous) {
    for(const native of seated.children.filter(n=>n.userData.fightActor&&n.visible)){hidden.push(native);native.visible=false;}
    for(const other of state.opponents) {
      const old=world.userData.vehicleForActor(other)?.userData.driver;
      if(old&&!old.visible){shown.push(old);old.visible=true;}
    }
  }
  const point=(x,y,z)=>vehicle.localToWorld(vehicle.position.clone().set(x,y,z));
  const away=distance==='exit'?[5,2.1,4.7]:[1.91,1.72,.96];
  const target=distance==='alongside'?point(.32,1.17,-.18):point(0,.92,0);
  let cameraPoint=distance==='road'?vehicle.position.clone().fromArray(window.ashStudy.eye):point(...away);
  if(distance==='clear') {
    const crew=state.arena.worldJob.actors.filter(a=>a.riderCrew && a.id.startsWith(car.jobId+'/crew/'));
    const runner=crew.at(-1);
    const feet=point(0,0,0).set(runner.x,runner.y,runner.z);
    const out=feet.clone().sub(vehicle.position);out.y=0;out.normalize();
    target.lerp(feet,.52);target.y=feet.y+.85;
    const lateral=out.clone().set(-out.z,0,out.x);
    const span=Math.max(9.6, feet.distanceTo(vehicle.position)*1.2);
    cameraPoint=target.clone().addScaledVector(out,span*.36).addScaledVector(lateral,span);cameraPoint.y+=2.2;
  }
  const original=renderer.getRenderTarget(), backup=camera.clone();
  try {
    camera.position.copy(cameraPoint);camera.up.set(0,1,0);camera.lookAt(target);camera.fov=distance==='alongside'?45:49;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    renderer.setRenderTarget(null);renderer.clear();renderer.render(scene,camera);
    const canvas=document.createElement('canvas');canvas.width=720;canvas.height=Math.round(720/camera.aspect);
    canvas.getContext('2d').drawImage(renderer.domElement,0,0,canvas.width,canvas.height);
    return {light,distance,previous,leaving,vehicle:vehicle.userData.vehicleKey,id,world:vehicle.position.toArray(),
      camera:camera.position.toArray(),target:target.toArray(),encounterMetres:window.ashStudy.metres,crew:state.arena.worldJob.actors.filter(a=>a.riderCrew).map(a=>a.id),
      image:canvas.toDataURL('image/jpeg',.91).split(',')[1]};
  } finally {
    camera.copy(backup);camera.updateMatrixWorld(true);renderer.setRenderTarget(original);
    for(const old of shown)old.visible=false;
    for(const native of hidden)native.visible=true;
  }
}
