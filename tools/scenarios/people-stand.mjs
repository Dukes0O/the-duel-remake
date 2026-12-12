// PEOPLE_STAND=clinker,cinder,hands (default), a single ID, or all.
// The full run reads the named cast when available. Unbuilt story roles are listed in the evidence.
// The harness writes evidence by default. PEOPLE_STAND_PUBLISH=1 updates the current sheets in docs/board/looks/people/.
// PEOPLE_STAND=hands with PEOPLE_STAND_HANDS=<crew> photographs the selected game arms.
// PEOPLE_STAND_TRIAL=<name> compares a trial story or crew body with the game body.
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile, rename} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {night1Job, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';
import {createStoryPeople, STORY_FIGURES} from '../../src/world/jobs/story-people.js';
import {createNight2} from '../../src/world/jobs/night-2.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {beginOpenLand} from '../../src/world/open/open-land.js';
import {SIGNATURE_GEAR} from '../../src/crew-gear/gear.js';
import {CREW, VESPER} from '../../src/crew.js';
import {OUTPOSTS_WORLD} from '../../src/world/neighbours/content/outposts-world.js';
import {PEOPLE, LIGHTS_CAST, DRY_PUMP_CAST, TOLL_CAST} from '../../src/world/open/content/people.js';
import {WALL_TOWN_PEOPLE} from '../../src/world/open/content/wall-town-people.js';
import {MARKET_FIGURES} from '../../src/world/open/content/market-day-places.js';
import {SAWPIT_PEOPLE} from '../../src/world/open/content/home-timber.js';
import {RAIDOUT_FRIENDS} from '../../src/world/open/content/home-raidout.js';
import {TOWN_BACKGROUND, WALKER_COMPANIONS} from '../../src/world/open/content/people-town.js';
import {pageFunctions as yard} from '../yard-page.mjs';

const phases = [0, .25, .5, .75, 1];
const crew = new Set([...Object.keys(CREW), VESPER.id]);
const first = NIGHT_1_SITES.home.position;
const at = {x:first.x, y:first.y, z:first.z - 6};
// Story people stand on the ground's own height there; the home's height is 6 cm above it. The crew keep `at`.
const storyAt = {...at, y: scablandsSurfaceHeightAt(at.x, at.z)};
const releasedTools = ['ember-pot', 'ember-tongs', 'burning-brand', 'rpg', 'wrench', 'shock-charge', 'hand-flamer', 'hammer'];
const handOwners = Object.fromEntries(Object.entries(SIGNATURE_GEAR).map(([id, gear]) => [gear.id, id]));
const weapons = ['ember-pot', 'ember-tongs', 'burning-brand', 'wrench', 'hammer', ...Object.keys(handOwners), 'taser', 'bop-gun', 'rpg-reload'];


function castList(catalogue) {
  const cast = new Map();
  function add(id, figure, routine) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !STORY_FIGURES[figure]) throw Error('Unknown cast assignment: '+id+' / '+figure);
    const row = cast.get(id) ?? {id, figure, tasks:new Set()};
    // Keep the first in-game appearance and include the tasks named in later routines.
    if (routine) {
      const read = obj => {
        if (typeof obj !== 'object' || !obj) return;
        for (const [key,value] of Object.entries(obj)) {
          if (['action','task','travelTask','move'].includes(key) && typeof value === 'string') row.tasks.add(value);
          else read(value);
        }
      };
      read(routine);
    }
    cast.set(id,row);
  }
  for (const id of Object.keys(STORY_FIGURES)) {
    if (!id.endsWith('-folk')) add(id,id);
  }
  for (const row of [...PEOPLE,...LIGHTS_CAST,...DRY_PUMP_CAST,...TOLL_CAST,...SAWPIT_PEOPLE,...RAIDOUT_FRIENDS,
    ...TOWN_BACKGROUND,...WALKER_COMPANIONS,...WALL_TOWN_PEOPLE]) add(row.id,row.figure,row.routine);
  for (const [id,figure] of Object.entries({...MARKET_FIGURES,parrot:'road-rat-lookout','miss-pell':'hetty',
    pim:'walker-7','mr-pell':'walker-2','mr-crisp':'walker-3','the-tollkeeper':'walker-2',tally:'marigold'})) add(id,figure);
  for (const site of OUTPOSTS_WORLD) for (const {who,figure} of site.people) {
    if (!/^(A |One of )/.test(who)) add(who.toLowerCase().replaceAll(' ','-'),figure);
  }
  if (catalogue) {
    const profiles=new Map(Object.keys(STORY_FIGURES).map(key=>[catalogue.storyBodyId(key),key]));
    for (const {id,body} of catalogue.CAST_STAND_INS) {
      if (!cast.has(id) && profiles.has(body)) add(id,profiles.get(body));
    }
  }
  return cast;
}

function rowsFor(id, person) {
  if (id === 'brian') return [{kind:'lab',action:'rest',label:'Workshop figure / rest'}];
  if (id === 'hands') return [
    ...releasedTools.map(tool => ({kind:'hands', action:tool, belt:false, label:'Belt off / '+tool.replaceAll('-',' ')})),
    ...weapons.map(tool => ({kind:'hands', action:tool, belt:true,
      owner:handOwners[tool] ?? 'rook', label:'Belt on / '+tool.replaceAll('-',' ')})),
  ];
  const rows = [];
  if (person) {
    const actions = new Set(['rest','turn','walk','talk',...(id==='dot'?['wave']:[]),'run','sit','sleep',...person.tasks]);
    actions.delete('stand');
    for (const action of actions) rows.push({kind:'story',action,label:action==='talk'?'Talk':action});
  }
  if (crew.has(id)) {
    for (const action of ['rest','turn',...(id==='cinder'?['raise-arm']:[]),'walk','sprint','aim','fire',...(id==='cinder'?[]:['reload']),'repair','jump','knockdown','get-up','enter','exit'])
      rows.push({kind:'crew',action,label:action==='raise-arm'?'Raise arm / reload':'Crew / '+action});
  }
  return rows;
}

// A trial sheet keeps the rows that show a body's arms and joints, so three bodies fit on one sheet.
const TRIAL_CREW_ROWS = ['rest','turn','raise-arm','reload','walk','aim','fire','repair','knockdown'];
const TRIAL_ENDS = new Set(['turn','knockdown','sit','sleep','talk']);
function trialRows(id, person, handOwner, rebuilt = false) {
  const rows = rowsFor(id, person);
  if (id === 'hands') {
    return rows.filter(row=>!row.belt || row.action===SIGNATURE_GEAR[handOwner].id || ['rpg-reload','taser','bop-gun'].includes(row.action))
      .map(row=>{
        if (['rpg-reload','taser','bop-gun'].includes(row.action)) return {...row,owner:handOwner};
        // These two released off-belt views select their original owner in the game.
        if (!row.belt && row.action==='shock-charge') return {...row,label:row.label+' (released Odessa hands)'};
        if (!row.belt && row.action==='hand-flamer') return {...row,label:row.label+' (released Cinder hands)'};
        return row;
      });
  }
  // The same pose again from nearer, head to hands, for the rows that judge a body seen close.
  const near = new Set(['rest','raise-arm','reload']);
  const selected = crew.has(id) && !rebuilt ? rows.filter(row => row.kind==='crew' && TRIAL_CREW_ROWS.includes(row.action)) : rows;
  return selected.flatMap(row => near.has(row.action) || (rebuilt && row.action==='talk')
    ? [row, {...row, close:true, label:row.label+', close'}] : [row]);
}
const trialTitle = name => name.endsWith('-b') ? 'Way B: on the jointed base body'
  : 'Rebuilt body / carved head';

const script = (fn,...args) => '('+fn.toString()+')(...'+JSON.stringify(args)+')';

function prepareCamera(at, night2, open, diner) {
  const app = window.__qaApp, s = app.duel.state;
  if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window,'localStorage')?.value)
    throw Error('Memory-only tab required');
  app.stop();
  const w = s.arena.worldJob;
  window.peopleStand = {at, night1:w.night1, night2, open, diner, w, app, s, api:window.__render};
  app.setFootCamera('first-person');
  Object.assign(s, {onFoot:true, paused:false});
  Object.assign(s.fighter, at, {groundY:at.y,yaw:0,pitch:-.13});
  w.job.stepState = {};
  w.night1.route='boneyard';
  w.night1.camera=null;
}

async function setSubject(id, person, height, rows, titles = null, handOwner = null, photo = null) {
  const q=window.peopleStand;
  q.id=id; q.height=height; q.handOwner=handOwner; q.productionHands=!!handOwner;
  q.night1.route='boneyard';
  if (q.labModel) q.labModel.visible=id==='brian';
  if (id==='brian' && !q.labModel) {
    const {GLTFLoader,Box3}=window.P4KitsQa;
    const {scene:model}=await new GLTFLoader().loadAsync('/assets/models/lab/brian.glb');
    const bounds=new Box3().setFromObject(model);
    q.height=1.8;
    model.scale.setScalar(q.height/(bounds.max.y-bounds.min.y));
    const ground=q.api.scene.getObjectByName('The Scablands').userData.drawnGroundHeightAt(q.at.x,q.at.z);
    model.position.set(q.at.x,ground+.03,q.at.z);
    q.api.scene.add(model);
    q.labModel=model;
  }
  q.people=person?[person]:[];
  q.shift=0; q.trial=null;
  q.w.night1=id==='clinker'?q.night1:null;
  q.w.open=id==='clinker'?null:q.open;
  q.w.storyPeople=q.people;
  q.canvas=document.createElement('canvas');
  q.width=handOwner?390:id==='hands'?260:202;
  q.heightPx=handOwner?239:id==='hands'?159:212;
  q.canvas.width=(titles?titles.length*3:q.productionHands?4:id==='hands'?6:5)*q.width;
  q.canvas.height=38+rows.length*(q.heightPx+23)+(photo?180:0);
  const g=q.canvas.getContext('2d');
  g.fillStyle='#171b20'; g.fillRect(0,0,q.canvas.width,q.canvas.height);
  g.fillStyle='#fff'; g.font='bold 20px sans-serif';
  const title=id==='hands'?'Player’s hands':id.split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
  if (titles) {
    g.font='bold 17px sans-serif';
    titles.forEach((text,i)=>g.fillText(i?text:title+': what the game draws today',i*3*q.width+10,26));
  } else {
    const heading=q.productionHands ? handOwner[0].toUpperCase()+handOwner.slice(1)+' · first-person hands' : title;
    g.fillText(heading,10,26);
  }
  g.font='14px sans-serif';
  rows.forEach((row,i)=>g.fillText(row.label,8,55+i*(q.heightPx+23)));
  if (photo) {
    const image = new Image(); image.src=photo.url; await image.decode();
    const y=q.canvas.height-170;
    g.fillStyle='#fff'; g.font='bold 17px sans-serif';
    g.fillText('Crew photograph',10,y+12);
    g.drawImage(image,photo.left,52,photo.width,360,10,y+18,photo.width*.4,144);
    g.drawImage(image,photo.arm[0],photo.arm[1],photo.arm[2],photo.arm[3],240,y+18,
      144*photo.arm[2]/photo.arm[3],144);
  }
  q.w.storySpeaker=null;
}

// One pass of a trial sheet: the same subject wearing today's body (`trial` null) or a trial body, drawn in its own
// columns. A story person carries the name itself; setPose puts it on the fighter for a crew body.
function setBody(people, shift, trial) {
  const q=window.peopleStand;
  q.people=people;
  q.w.storyPeople=q.people;
  q.shift=shift; q.trial=trial;
}

function setPose(kind, action, t, owner, row, belt) {
  const q=window.peopleStand, {w,s,app,at,id} = q, f=s.fighter;
  w.night1=q.night1; w.night2=null; w.open=null;
  if (kind!=='story' && w.storyPeople.length) w.storyPeople=[];
  w.night1.camera=null; w.storySpeaker=null;
  s.onFoot=true; s.stageTimeSec=12+t;
  Object.assign(f,at,{groundY:at.y,yaw:0,pitch:-.17,speed:0,crewId:kind==='crew'?id:q.handOwner??'rook',
    knockedDown:false,knockdownDuration:1,knockdownRemaining:1,verticalSpeed:0,airHeight:0,locomotion:'idle',presentation:null});
  Object.assign(s.footWeapons,{selected:'rpg',ammo:s.footWeapons.belt ? 2 : 3,serial:0,repairing:false,nextFireAt:0,lastFireAt:undefined});
  delete f.trialBody;
  if (q.trial && kind==='crew') f.trialBody=q.trial;
  s.fighterInput={};
  app.inspectionCamera = kind==='hands'?null:{position:[at.x,at.y+1.5,at.z+3],target:[at.x,at.y+.92,at.z]};
  if (kind==='story') {
    const p=w.storyPeople[0];
    // A talking person looks at the player. Keep this listener on the camera side.
    Object.assign(f,{x:at.x,z:at.z+3.3});
    if (p.id!=='clinker') {w.night1=null; w.open=q.open;}
    p.action=['rest','turn','talk'].includes(action)?'stand':action;
    p.yaw=action==='turn'?Math.PI*(t-.5):0;
    p.distance=t*p.height*(action==='run'?1.42:.86)*.96;
    p.workPhase=t;
    Object.assign(p.position,at);
    if (action==='wave') {
      w.night1=q.night1; w.night1.route='wash';
      p.action='stand'; Object.assign(p.position,q.diner.window);
      Object.assign(f,q.diner.eye,{groundY:q.diner.eye.y});
    }
    if (action==='talk') w.storySpeaker=id;
  } else if (kind==='lab') {
    w.night1=null; f.z+=3.3;
  } else if (kind==='crew') {
    w.night1=null;
    if (action==='turn') f.yaw=Math.PI*(t-.5);
    if (action==='raise-arm') {
      // Start at rest, then follow the arm the production reload raises while both feet stay planted.
      if (t>0) Object.assign(s.footWeapons,{serial:1,nextFireAt:s.stageTimeSec+1,lastFireAt:s.stageTimeSec-.23-2.2*t});
    }
    // A walk is up to 2 m/s and a run above it, and the feet step by the distance covered (src/gait.js,
    // PEOPLE-MOTION-CREW): the figure goes forward at its speed for the scene's clock, and the photograph follows it.
    if (action==='walk'||action==='sprint') {f.speed=action==='walk'?1.5:7; f.locomotion=action; f.z+=f.speed*t;}
    if (action==='aim') s.fighterInput.aim=true;
    if (action==='jump') {f.airHeight=.03+Math.sin(Math.PI*t)*1.1; f.y+=f.airHeight; f.verticalSpeed=5.5*(1-2*t);}
    if (action==='knockdown') {f.knockedDown=true; f.knockdownRemaining=1-t;}
    if (['get-up','enter','exit'].includes(action)) f.presentation={clip:action,startedAt:s.stageTimeSec-t*.99,duration:1};
    if (action==='repair') Object.assign(s.footWeapons,{selected:'wrench',repairing:true,repairSeconds:t*1.2});
    if (action==='fire'||action==='reload') Object.assign(s.footWeapons,{serial:1,nextFireAt:s.stageTimeSec+1,
      lastFireAt:s.stageTimeSec-(action==='fire'?.21*t:.23+2.2*t)});
  } else if (!belt) {
    if (s.footWeapons.belt) throw Error('The released poses need the belt switched off');
    // The Night 1 pickup changes the native view in one step. Photograph both sides of it.
    const before=t===0 && ['ember-pot','ember-tongs','burning-brand'].includes(action);
    const step=before?'wash-home':({'ember-pot':'walk-hearth','ember-tongs':'dot-oven','burning-brand':'light-gate'})[action];
    if (step) {
      w.job.stepIndex=w.job.steps.findIndex(row=>row.id===step);
      w.job.stepState={brandsUsed:1,brandSeconds:30};
    } else {
      w.night1=null;
      // Move off the preceding lamp's spot so it cannot cover the weapon.
      w.job.stepIndex=w.job.steps.findIndex(row=>row.id==='wash-home');
      w.job.stepState={};
      f.x+=10;
      if (action==='shock-charge') f.crewId='vesper';
      if (action==='hand-flamer') f.crewId='cinder';
      if (action==='hand-flamer') w.night2=q.night2;
      if (action==='hammer') {w.open=q.open; w.open.parts.home={on:true,tool:'hammer',strike:t};}
      s.footWeapons.selected=action;
    }
    if (t>.25) {f.speed=2; f.locomotion='walk'; f.z+=t*1.4;}
  } else {
    if (!s.footWeapons.belt) throw Error('The belt is disabled in the hand stand');
    const reload = action === 'rpg-reload', tool = reload ? 'rpg' : action;
    const base = 20 + row * 5;
    f.crewId = owner;
    f.x += 10;
    const step = {'ember-pot':'walk-hearth','ember-tongs':'dot-oven','burning-brand':'light-gate'}[tool];
    w.night1 = step ? q.night1 : null;
    w.job.stepIndex = w.job.steps.findIndex(s => s.id === (step ?? 'wash-home'));
    w.job.stepState = {brandsUsed:1, brandSeconds:30};
    if (tool === 'burning-brand') w.brandSwungAt = undefined;
    s.crewGear = {id:tool, crewId:owner, ammo:2};
    const weapon = s.footWeapons;
    weapon.selected = null;
    weapon.belt.motion = null;
    if (t < 0) w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'wash-home');
    else {
      weapon.belt.choice = tool;
      s.stageTimeSec = base + .4;
      if (!app.duel.footBeltAction('draw') || weapon.selected !== tool)
        throw Error('Could not draw ' + tool);
      if (reload && t > 0)
        Object.assign(weapon, {serial:1, ammo:1, lastFireAt:base+.66, nextFireAt:base+1.6});
      else if (!reload && t >= .75) {
        s.stageTimeSec = base + 1.3;
        if (!app.duel.footBeltAction('draw')) throw Error('Could not stow ' + tool);
      } else if (t === .5) {
        f.speed=2; f.locomotion='walk';
      }
    }
    s.stageTimeSec = t < 0 ? base-.1 : base + .4 + t * 1.2 +
      (t === 0 ? (reload ? .27 : .17) : !reload && t === .75 ? .08 : 0);
    q.app.onFrame?.(s,0);
  }
  q.kind=kind; q.action=action; q.t=t; q.belt=belt;
}

function ready() {
  const q=window.peopleStand, {kind,api,action,t}=q;
  api.renderFrame();
  if (kind==='lab') {q.actor=q.labModel; return !!q.actor?.visible;}
  const name=kind==='story'?'Wasteland story people':kind==='crew'?'Rigged on-foot fighters':'First-person hands and gear';
  const group=api.scene.getObjectByName(name);
  if (group?.userData.loadError || group?.userData.loadErrors?.length) throw Error(JSON.stringify(group.userData.loadError || group.userData.loadErrors));
  if (kind==='story') q.actor=group?.getObjectByName('story-person-'+q.w.storyPeople[0].figure) ??
    group?.getObjectByName('story-person-'+q.id);
  else if (kind==='crew') q.actor=group?.children.find(n=>n.visible && n.userData.crewId===q.id);
  else q.actor=group;
  if (kind==='hands') {
    const beforePickup = !q.belt && t===0 && ['ember-pot','ember-tongs','burning-brand'].includes(action);
    if (t < 0 || beforePickup) {
      if (group.visible || (q.belt && group.userData.presentation.weapon !== null)) return false;
      if (action==='ember-pot') {
        const pot=api.scene.getObjectByName("Cinder's ember pot");
        if (!pot?.visible) return false;
        const pos=pot.getWorldPosition(api.camera.position.clone()), f=q.s.fighter;
        f.x=pos.x+2.2; f.z=pos.z;
        const near=q.app.duel.course.nearest(f.x,f.z);
        f.y=q.app.duel.course.groundAt(near.s,near.lateral).y;
        f.groundY=f.y; f.yaw=-Math.PI/2; f.pitch=Math.atan2(pos.y+.23-f.y-1.62,2.2);
        q.actor=pot;
      }
      return true;
    }
    if (!q.belt) return group.visible && group.userData.assetStatus==='ready' &&
      group.userData.presentation.weapon===action && group.userData.presentation.crewId===q.s.fighter.crewId;
    const expected = action==='rpg-reload' ? 'rpg' : t===1 ? null : action;
    if (group?.userData.presentation.weapon!==expected || (expected && group.userData.assetStatus!=='ready')) return false;
    return group.visible === (expected !== null);
  }
  if (!q.actor?.visible) return false;
  // The turn row shows the figure standing at each heading. Turning on the spot takes steps (src/gait.js), so once
  // the figure has stepped round, the clock moves on until it stands.
  if (kind==='crew' && action==='turn' && q.actor.userData.clip==='turn') { q.s.stageTimeSec+=.3; return false; }
  if (kind==='crew') return q.actor.userData.clip===(action==='raise-arm'?(t===0?'idle':'reload'):['rest','turn'].includes(action)?'idle':action);
  return true;
}

function photograph(row, column, angle, labelColumn = column, close = false) {
  const q=window.peopleStand,{api,actor,kind,action,t}=q, {camera,scene,renderer}=api;
  api.renderFrame();
  const left=(column+q.shift)*q.width;
  if (kind!=='hands') {
    const pos=actor.getWorldPosition(camera.position.clone()), h=q.height;
    const distance=close?h*.76:Math.max(2.45,h*1.56);
    if (action==='wave') angle=actor.rotation.y;
    camera.position.set(pos.x+Math.sin(angle)*distance,pos.y+h*(close?.75:.58),pos.z+Math.cos(angle)*distance);
    camera.lookAt(pos.x,pos.y+h*(close?.72:.5),pos.z);
    camera.fov=48; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  // Draw the original scene with its active lights, shadows, fog and sky. Retain the exact main camera for hand meshes.
  const g=q.canvas.getContext('2d'), view=renderer.domElement;
  const target=renderer.getRenderTarget();
  renderer.setRenderTarget(null);
  const draw=()=>{renderer.clear();renderer.render(scene,camera);};
  try {
    draw();
    const x=left, y=61+row*(q.heightPx+23);
    const crop=Math.min(view.width,view.height*q.width/q.heightPx);
    g.drawImage(view,(view.width-crop)/2,0,crop,view.height,x,y,q.width,q.heightPx);
    if (kind!=='hands' || actor?.visible) {
      // A loaded mesh can still be hidden behind a wall. Compare this exact camera with the subject hidden.
      const sample=document.createElement('canvas'); sample.width=80;sample.height=80;
      const ctx=sample.getContext('2d',{willReadFrequently:true});
      const pixels=()=>{ctx.drawImage(view,(view.width-crop)/2,0,crop,view.height,0,0,80,80);return ctx.getImageData(0,0,80,80).data;};
      const seen=pixels(); actor.visible=false;
      try {draw();} finally {actor.visible=true;}
      const missing=pixels(); let changed=0;
      for(let i=0;i<seen.length;i+=4) if(Math.abs(seen[i]-missing[i])+Math.abs(seen[i+1]-missing[i+1])+Math.abs(seen[i+2]-missing[i+2])>12) changed++;
      if (changed<18) throw Error(q.id+' '+action+' phase '+t+': subject covers only '+changed+' sample pixels');
    }
  } finally {renderer.setRenderTarget(target);}
  if(kind==='hands' && q.handOwner && actor?.visible) {
    // Cached, but only for the visible subject. Hidden cached crew and tool rigs have their own skeletons.
    let current=null;
    actor.traverseVisible(n=>{if(n.isSkinnedMesh && n.skeleton.bones.some(b=>b.name==='wrist_R')) current=n;});
    if(q.productionHands && !current) throw Error('The selected crew member has no visible bound hand mesh');
    if(current) {
      if (q.productionHands) {
        const chosen=q.s.fighter.crewId==='vesper'?'odessa':q.s.fighter.crewId;
        if (current.userData.crewPhoto!==chosen) throw Error('The game selected '+chosen+' but loaded '+(current.userData.crewPhoto ?? 'the old hands'));
      }
      q.forearmSections ??= new WeakMap();
      if(!q.forearmSections.has(current)) {
        const i=current.skeleton.bones.findIndex(b=>b.name==='wrist_R');
        const wr=camera.position.clone().setFromMatrixPosition(current.skeleton.boneInverses[i].clone().invert())
          .applyMatrix4(current.bindMatrix.clone().invert());
        const rings=[[],[]], vertices=current.geometry.attributes.position;
        for(let k=0;k<vertices.count;k++) {
          const depth=vertices.getZ(k)-wr.z;
          if(vertices.getX(k)<=wr.x) continue;
          if(depth>=.075 && depth<=.105) rings[0].push(k);
          if(depth>=.16 && depth<=.20) rings[1].push(k);
        }
        if(rings.some(r=>!r.length)) throw Error('No visible right forearm section on '+current.name);
        q.forearmSections.set(current,rings);
      }
      const crop=Math.min(view.width,view.height*q.width/q.heightPx);
      const centers=q.forearmSections.get(current).map(ring=>{
        const bounds=[Infinity,Infinity,-Infinity,-Infinity];
        for(const k of ring) {
          const v=current.localToWorld(current.getVertexPosition(k,camera.position.clone())).project(camera);
          const x=v.x*view.width*q.width/crop, y=-v.y*q.heightPx;
          bounds[0]=Math.min(bounds[0],x); bounds[1]=Math.min(bounds[1],y);
          bounds[2]=Math.max(bounds[2],x); bounds[3]=Math.max(bounds[3],y);
        }
        return [(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];
      });
      q.measuredAngle=Math.atan2(centers[1][1]-centers[0][1],centers[1][0]-centers[0][0])*180/Math.PI;
      // Read the normal game colours already painted into the sheet. A temporary
      // ID pass locates the visible glove, skin and four cap patches under the same depth test.
      const actual=g.getImageData(left,61+row*(q.heightPx+23),q.width,q.heightPx).data;
      const geometry=current.geometry, attrs=geometry.attributes, original=current.material;
      const oldMask=geometry.getAttribute('capMask');
      q.handCapGeometry ??= new WeakMap();
      if (!q.handCapGeometry.has(current)) {
        const mask=new Float32Array(attrs.position.count*4), leftEnds=[];
        for (const side of ['R','L']) for (const [channel,digit] of ['index','middle','ring','pinky'].entries()) {
          const bone=current.skeleton.bones.findIndex(j=>j.name==='finger_'+digit+'_2_'+side);
          if (bone<0) continue;
          const origin=camera.position.clone().setFromMatrixPosition(current.skeleton.boneInverses[bone].clone().invert())
            .applyMatrix4(current.bindMatrix.clone().invert());
          const point=origin.clone(), candidates=[];
          for(let n=0;n<attrs.position.count;n++) for(let slot=0;slot<4;slot++) {
            if(attrs.skinIndex.getComponent(n,slot)===bone && attrs.skinWeight.getComponent(n,slot)>.55)
              candidates.push([n,point.fromBufferAttribute(attrs.position,n).distanceTo(origin)]);
          }
          const reach=Math.max(...candidates.map(pair=>pair[1]));
          if (side==='R') {
            for(const [n,distance] of candidates) if(distance>=reach-.012) mask[4*n+channel]=1;
          } else {
            const unique=new Map();
            for (const [n,distance] of candidates) if (distance>=reach-.00025) {
              const key=point.fromBufferAttribute(attrs.position,n).toArray().map(v=>Math.round(v*1e6)).join(',');
              unique.set(key,n);
            }
            leftEnds.push([...unique.values()]);
          }
        }
        if (current.userData.crewPhoto && (leftEnds.length!==4 || leftEnds.some(points=>points.length===0)))
          throw Error('The selected hand needs four measurable left fingertips');
        q.handCapGeometry.set(current,{mask,leftEnds});
      }
      const {mask,leftEnds}=q.handCapGeometry.get(current);
      const projectedLeftTips=leftEnds.map(indices=>{
        const centre=camera.position.clone().set(0,0,0), point=centre.clone();
        for (const i of indices) centre.add(current.getVertexPosition(i,point));
        current.localToWorld(centre.multiplyScalar(1/indices.length)).project(camera);
        return [+(q.width*(1+centre.x*view.width/crop)/2).toFixed(2),+(q.heightPx*(1-centre.y)/2).toFixed(2)];
      });
      const marker=original.clone(), hasCrewAtlas=!!current.userData.crewPhoto;
      marker.onBeforeCompile=shader=>{
        shader.vertexShader='attribute vec4 capMask; varying vec4 capView; varying float nearArm;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncapView=capMask; nearArm=position.x;');
        shader.fragmentShader='varying vec4 capView; varying float nearArm;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
          float surface=224.;${hasCrewAtlas?'if(vMapUv.x>=.75 && vMapUv.y<.375) surface=96.; else if(vMapUv.x>=.75 && vMapUv.y>=.375 && vMapUv.y<.625) surface=32.; else if(vMapUv.y>=.625) surface=160.;':''}
          float digit=capView.r>.45?48.:(capView.g>.45?96.:(capView.b>.45?144.:(capView.a>.45?192.:0.)));
          gl_FragColor=vec4(surface/255.,digit/255.,(nearArm>0.?234.:214.)/255.,1.);`);
      };
      marker.customProgramCacheKey=()=>hasCrewAtlas?'crew-hand-coverage':'hand-coverage';
      const sums={glove:[0,0,0,0],forearm:[0,0,0,0],sleeve:[0,0,0,0]},caps=[0,0,0,0];
      const bounds = [q.width, q.heightPx, 0, 0];
      try {
        geometry.setAttribute('capMask',new attrs.position.constructor(mask,4));
        current.material=marker;
        renderer.setRenderTarget(null);draw();
        const pixels=document.createElement('canvas');pixels.width=q.width;pixels.height=q.heightPx;
        const ctx=pixels.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(view,(view.width-crop)/2,0,crop,view.height,0,0,q.width,q.heightPx);
        const marked=ctx.getImageData(0,0,q.width,q.heightPx).data;
        for(let k=0;k<marked.length;k+=4) {
          const rightArm=Math.abs(marked[k+2]-234)<=1;
          if(!rightArm && Math.abs(marked[k+2]-214)>1) continue;
          const owner=[32,96,160,224].find(n=>Math.abs(marked[k]-n)<=1);
          if(!owner) continue;
          const finger=[48,96,144,192].findIndex(n=>Math.abs(marked[k+1]-n)<=2);
          if(finger>=0) caps[finger]++;
          if(owner===224) continue;
          const px = (k/4) % q.width, py = Math.floor(k/(4*q.width));
          if (rightArm) {
            bounds[0] = Math.min(bounds[0],px); bounds[1] = Math.min(bounds[1],py);
            bounds[2] = Math.max(bounds[2],px+1); bounds[3] = Math.max(bounds[3],py+1);
          }
          const sum=owner===32?sums.glove:owner===96?sums.forearm:sums.sleeve;
          for(let c=0;c<3;c++) sum[c]+=actual[k+c];
          sum[3]++;
        }
      } finally {
        current.material=original;
        if(oldMask) geometry.setAttribute('capMask',oldMask); else geometry.deleteAttribute('capMask');
        marker.dispose();renderer.setRenderTarget(target);
      }
      q.armBounds = bounds;
      q.surfaceReadings={visibleTipPixels:caps,projectedLeftTips};
      if(action==='shock-charge' && !q.belt) {
        let coil=null,light=null;
        actor.traverseVisible(node=>{
          if(node.geometry?.type==='TorusGeometry') coil=node;
          if(node.geometry?.type==='IcosahedronGeometry' && node.material?.isMeshBasicMaterial) light=node;
        });
        if(!coil || !light) throw Error('A visible handheld charge needs its coil and lamp');
        const saved=light.material, beacon=saved.clone();
        beacon.color.setRGB(1,0,1);beacon.toneMapped=false;beacon.fog=false;
        const sample=document.createElement('canvas');sample.width=q.width;sample.height=q.heightPx;
        const ctx=sample.getContext('2d',{willReadFrequently:true});
        const lampPixels=()=>{
          draw();ctx.drawImage(view,(view.width-crop)/2,0,crop,view.height,0,0,q.width,q.heightPx);
          const data=ctx.getImageData(0,0,q.width,q.heightPx).data,out=new Set();
          for(let k=0;k<data.length;k+=4) if(data[k]>248&&data[k+1]<6&&data[k+2]>248) out.add(k/4);
          return out;
        };
        try {
          light.material=beacon;renderer.setRenderTarget(null);
          const seen=lampPixels();current.visible=false;
          const clear=lampPixels();
          const points=[coil,light].flatMap(m=>{
            const v=camera.position.clone(),pos=m.geometry.attributes.position;
            return Array.from({length:pos.count},(_,i)=>{
              m.localToWorld(v.fromBufferAttribute(pos,i)).project(camera);
              return [(.5+.5*v.x*view.width/crop)*q.width,(.5-.5*v.y)*q.heightPx];
            });
          });
          q.surfaceReadings.charge={lightPixels:seen.size,clearLightPixels:clear.size,
            hiddenLightPixels:[...clear].filter(k=>!seen.has(k)).length,
            allInsideFrame:points.every(([x,y])=>x>=0&&x<q.width&&y>=0&&y<q.heightPx)};
        } finally {
          current.visible=true;light.material=saved;beacon.dispose();renderer.setRenderTarget(target);
        }
      }
      for(const [name,sum] of Object.entries(sums)) if(sum[3])
        q.surfaceReadings[name]={pixels:sum[3],rgb:sum.slice(0,3).map(n=>Math.round(n/sum[3]))};

    }
  }
  if(action==='rest' || kind==='hands') {
    const labels=action==='rest'?['Left side','Front','Right side']:
      !q.belt?['Before / ready','In hand','Walking','Walking','Walking']:action==='rpg-reload'?
      ['Before','Ready','Recoil','Reload','Reload','Ready']:[action==='ember-pot'?'On car':'Before','Draw','In hand','Walk','Stow','Empty'];
    g.font='13px sans-serif';g.fillStyle='#15191d';g.fillRect(left,61+row*(q.heightPx+23),93,18);
    let label=labels[labelColumn];
    if(q.handOwner && kind==='hands') {
      const drawn=actor.userData.presentation.action;
      label=({fire:'Recoil',reload:'Reload',repair:'Repair'})[drawn] ??
        (q.s.fighter.locomotion==='walk'?'Walking':'In hand');
    }
    g.fillStyle='white';g.fillText(label,left+4,75+row*(q.heightPx+23));
    if (q.belt && (action==='rpg' || action==='rpg-reload')) {
      const ammo=document.querySelector('.combat-foot-gear strong');
      const held=q.s.footWeapons.selected==='rpg';
      if (held && (!ammo?.getClientRects().length || ammo.textContent!=='ROCKETS '+q.s.footWeapons.ammo))
        throw Error('Launcher count is missing from the on-foot HUD');
      const restock = document.querySelector('.combat-foot-restock');
      if (held && q.s.footWeapons.ammo === 1 &&
          (restock?.hidden !== false || restock.textContent !== 'Get back in your car for more rockets.'))
        throw Error('The last rocket does not show where to restock');
      if (!held && ammo?.textContent?.includes('ROCKETS')) throw Error('The stowed launcher still shows a rocket count');
      if (held) {
        g.fillStyle='#15191d';g.fillRect(left+q.width-83,61+row*(q.heightPx+23),83,18);
        g.fillStyle='#ffd098';g.fillText(ammo.textContent,left+q.width-79,75+row*(q.heightPx+23));
      }
    }
  }
  return q.handOwner && kind==='hands' ? {angle:q.measuredAngle,...q.surfaceReadings} : null;
}

// Use the already-lit game scene for both pictures. The colour mask is a
// second draw of the body, used only to locate its registered fabric pixels.
async function photographArmReference(bytes, reg, rookSheet) {
  const q = window.peopleStand;
  const {scene, camera, renderer} = q.api;
  const {GLTFLoader} = window.P4KitsQa;
  const array = Uint8Array.from(atob(bytes), value => value.charCodeAt(0));
  const {scene: body} = await new GLTFLoader().parseAsync(array.buffer, '');
  const meshes = [];
  body.traverse(node => {
    if (!node.isSkinnedMesh) return;
    node.visible = node.userData.lod === 'near' || /near/.test(node.name);
    if (node.visible) meshes.push(node);
  });
  if (meshes.length !== 1) throw Error('Expected one near crew body for the arm reference');
  const mesh = meshes[0], original = mesh.material, marker = original.clone();
  const scale = reg.height / (reg.sole - reg.crown);
  const palette = ['sleeve', 'wrap', 'glove'];
  const roles = palette.map((id, index) => {
    const [left, top, right, bottom] = reg.regions[id];
    return 'if (photo.x >= '+left+'. && photo.x < '+right+'. && photo.y >= '+top+
      '. && photo.y < '+bottom+'.) id = '+(index+1)+'.;';
  }).join(' ');
  marker.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 sourcePoint; varying float frontFacingPhoto;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nsourcePoint = position; frontFacingPhoto = normal.z;');
    shader.fragmentShader = 'varying vec3 sourcePoint; varying float frontFacingPhoto;\n'+shader.fragmentShader.replace(
      '#include <dithering_fragment>', 'vec2 photo = vec2('+reg.center+'. + sourcePoint.x/'+scale+
      ', '+reg.sole+'. - sourcePoint.y/'+scale+'); float id=0.; if(frontFacingPhoto > .10){'+roles+
      '} gl_FragColor = vec4(id*48./255., 77./255., 231./255., 1.);');
  };
  marker.customProgramCacheKey = () => 'body-arm-surfaces-'+q.handOwner;
  const cameraPosition = camera.position.clone(), rotation = camera.quaternion.clone(), fov = camera.fov;
  const oldTarget = renderer.getRenderTarget(), visible = q.actor.visible;
  const fieldFighters=scene.getObjectByName('Rigged on-foot fighters');
  const fieldVisible=fieldFighters?.visible;
  const cell = document.createElement('canvas');
  cell.width = 390; cell.height = 239;
  const ctx = cell.getContext('2d', {willReadFrequently:true});
  const g = q.canvas.getContext('2d'), y = q.canvas.height - 152;
  g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif';
  g.fillText('Rebuilt crew body', 447, y-7); g.fillText(q.handOwner[0].toUpperCase()+q.handOwner.slice(1)+' · first-person arm', 886, y-7);
  // Crop the original camera pixels to the arm itself. The uncropped tool and
  // the normal camera angle are already shown in the matching full-frame row of the sheet.
  const [left, top, right, bottom] = q.armBounds;
  const aspect = 235/144, h = Math.min(q.heightPx, Math.max(bottom-top+12, (right-left+12)/aspect));
  const w = h*aspect, x = Math.max(0,Math.min(q.width-w,(left+right-w)/2));
  const armY = Math.max(0,Math.min(q.heightPx-h,(top+bottom-h)/2));
  const view = renderer.domElement, crop = Math.min(view.width,view.height*q.width/q.heightPx);
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene,camera);
  g.drawImage(view,(view.width-crop)/2+x*crop/q.width,armY*view.height/q.heightPx,
    w*crop/q.width,h*view.height/q.heightPx,885,y,235,144);
  if (rookSheet) {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,'+rookSheet;
    await image.decode();
    g.fillText('Rook · 102.4 mm forearm',1143,y-7);
    g.drawImage(image,885,image.height-152,235,144,1143,y,235,144);
  }
  function draw() {
    renderer.clear(); renderer.render(scene,camera);
    const view=renderer.domElement, crop=Math.min(view.width,view.height*cell.width/cell.height);
    ctx.drawImage(view,(view.width-crop)/2,0,crop,view.height,0,0,cell.width,cell.height);
    return ctx.getImageData(0,0,cell.width,cell.height).data;
  }
  try {
    q.actor.visible = false;
    // A Night 1 carry pose also draws its field fighter on this spot.
    // Hide that duplicate while photographing the registered body in the same light.
    if (fieldFighters) fieldFighters.visible=false;
    body.position.set(q.at.x,q.at.y,q.at.z);
    scene.add(body); body.updateMatrixWorld(true);
    const center=mesh.localToWorld(camera.position.clone().set((37-reg.center)*scale,(reg.sole-280)*scale,0));
    camera.position.copy(center); camera.position.z += .79;
    camera.lookAt(center); camera.fov=41; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    renderer.setRenderTarget(null);
    const rgb = draw();
    g.drawImage(cell,447,y,235,144);
    mesh.material = marker;
    const labels = draw(), result = {};
    for (const [i, role] of palette.entries()) {
      const sum = [0,0,0]; let count = 0;
      for (let p=0; p<labels.length; p+=4) {
        if (Math.abs(labels[p]-48*(i+1))>1 || Math.abs(labels[p+1]-77)>1 || Math.abs(labels[p+2]-231)>1) continue;
        for (let k=0;k<3;k++) sum[k]+=rgb[p+k];
        count++;
      }
      if (count < 12) {
        q.failedBodyMask=cell.toDataURL('image/png').split(',')[1];
        throw Error('Too few body pixels for '+q.handOwner+' '+role+' ('+count+')');
      }
      const hands = q.surfaceReadings[role === 'wrap' ? 'forearm' : role];
      const bodyRgb=sum.map(n=>Math.round(n/count));
      const difference=hands?.rgb.map((value,c)=>value-bodyRgb[c]) ?? null;
      result[role]={body:{rgb:bodyRgb,pixels:count},hands,difference};
    }
    return result;
  } finally {
    q.actor.visible=visible;
    if (fieldFighters) fieldFighters.visible=fieldVisible;
    mesh.material=original; body.removeFromParent(); marker.dispose();
    const resources=new Set();
    body.traverse(n=>{if(n.geometry) resources.add(n.geometry); for(const m of [].concat(n.material||[])) {
      resources.add(m); for(const tex of Object.values(m)) if(tex?.isTexture) resources.add(tex);
    }});
    for(const resource of resources) resource.dispose();
    camera.position.copy(cameraPosition); camera.quaternion.copy(rotation); camera.fov=fov;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); renderer.setRenderTarget(oldTarget);
  }
}

function sheet(inspection = false) {
  const source = window.peopleStand.canvas;
  if (inspection) return source.toDataURL('image/jpeg', .92).split(',')[1];
  // A full crew comparison includes both story and fighter rows. Preserve the
  // original camera frames in evidence, then fit the review copy to its byte limit.
  for (const scale of [1, .86, .72, .60, .5]) {
    let canvas = source;
    if (scale < 1) {
      canvas = document.createElement('canvas');
      canvas.width = Math.round(source.width * scale);
      canvas.height = Math.round(source.height * scale);
      const g = canvas.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(source, 0, 0, canvas.width, canvas.height);
    }
    for (const quality of [.86, .78, .68, .55, .43, .32, .25]) {
      const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (data.length * 3 / 4 < 500000) return data;
    }
  }
  throw Error('The sheet is too large for the review folder');
}

export async function run(context) {
  if (process.env.PEOPLE_STAND === 'ash-cloth') {
    const {ashClothStand} = await import('./people-stand/ash-smotherer.mjs');
    return ashClothStand(context);
  }
  if (['ash-smotherer','ash-thrower','ash-raider'].includes(process.env.PEOPLE_STAND)) {
    const {smothererStand} = await import('./people-stand/ash-smotherer.mjs');
    return smothererStand(context,process.env.PEOPLE_STAND.slice(4));
  }
  const catalogueUrl=new URL('../../src/world/cast.js',import.meta.url);
  const catalogue=existsSync(catalogueUrl)?await import(catalogueUrl.href):null;
  if (process.env.PEOPLE_STAND==='wim' && process.env.PEOPLE_STAND_TRIAL==='wim')
    return (await import('./people-stand/wim.mjs')).wimStand(context);
  if (process.env.PEOPLE_STAND==='rell' && process.env.PEOPLE_STAND_TRIAL==='rell') return (await import('./people-stand/rell.mjs')).rellStand(context);
  if (process.env.PEOPLE_STAND==='dace' && process.env.PEOPLE_STAND_TRIAL==='dace') return (await import('./people-stand/dace.mjs')).daceStand(context);
  if (process.env.PEOPLE_STAND==='moss' && process.env.PEOPLE_STAND_TRIAL==='moss') return (await import('./people-stand/moss.mjs')).mossStand(context);
  if (process.env.PEOPLE_STAND==='clinkers-boy' && process.env.PEOPLE_STAND_TRIAL==='clinkers-boy') return (await import('./people-stand/clinkers-boy.mjs')).boyStand(context);
  if (process.env.PEOPLE_STAND==='bo' && process.env.PEOPLE_STAND_TRIAL==='bo') return (await import('./people-stand/bo.mjs')).boStand(context);
  if (process.env.PEOPLE_STAND==='miss-quill' && process.env.PEOPLE_STAND_TRIAL==='miss-quill') return (await import('./people-stand/miss-quill.mjs')).quillStand(context);
  if (process.env.PEOPLE_STAND==='families' && process.env.PEOPLE_STAND_TRIAL==='families') return (await import('./people-stand/families.mjs')).familiesStand(context);
  if (process.env.PEOPLE_STAND==='asleep' && process.env.PEOPLE_STAND_TRIAL==='asleep') return (await import('./people-stand/asleep.mjs')).asleepStand(context);
  if (process.env.PEOPLE_STAND==='clinker' && process.env.PEOPLE_STAND_TRIAL==='clinker') return (await import('./people-stand/clinker.mjs')).clinkerStand(context);
  if (process.env.PEOPLE_STAND==='walk-group' && process.env.PEOPLE_STAND_TRIAL==='walk-group') return (await import('./people-stand/walk-group.mjs')).walkGroupStand(context);
  if (process.env.PEOPLE_STAND==='old-smoke' && process.env.PEOPLE_STAND_TRIAL==='old-smoke') return (await import('./people-stand/old-smoke.mjs')).smokeStand(context);
  if (process.env.PEOPLE_STAND==='walkers' && process.env.PEOPLE_STAND_TRIAL==='walkers') return (await import('./people-stand/walkers.mjs')).walkersStand(context);
  if (process.env.PEOPLE_STAND==='walkers' && process.env.PEOPLE_STAND_TRIAL==='walkers-2') return (await import('./people-stand/walkers.mjs')).walkersStand(context, 'walkers-2');
  if (process.env.PEOPLE_STAND==='walkers' && process.env.PEOPLE_STAND_TRIAL==='walkers-2-body-4') return (await import('./people-stand/walkers.mjs')).walkersStand(context, 'walkers-2-body-4');
  const cast=castList(catalogue);
  const ids=new Set([...cast.keys(),...crew,'brian','hands']);
  const selection=process.env.PEOPLE_STAND??'clinker,cinder,hands';
  const roster=catalogue?Object.keys(catalogue.CAST):[...ids];
  const absent=roster.filter(id=>!ids.has(id));
  if (selection==='all' && absent.length) console.log('No current body to photograph: '+absent.join(', '));
  const subjects=selection==='all'?[...new Set([...roster.filter(id=>ids.has(id)),'hands'])]:selection.split(',').map(id=>id.trim());
  for (const id of subjects) if (!ids.has(id)) throw Error('Unknown person: '+id);
  const trials=(process.env.PEOPLE_STAND_TRIAL??'').split(',').map(name=>name.trim()).filter(Boolean);
  const trial=trials.length>0;
  const handOwner=process.env.PEOPLE_STAND_HANDS;
  let photo=null, bodyReference=null;
  if (trial && subjects.includes('hands')) throw Error('Choose a crew member with PEOPLE_STAND_HANDS.');
  if (handOwner) {
    const palette = JSON.parse(await readFile(new URL('../blender/people-arm-colours.json',import.meta.url),'utf8'));
    const reg = palette.people[handOwner];
    if (reg) {
      const path = 'public/assets/models/wasteland/crew/'+handOwner+'.glb';
      let bytes = await readFile(new URL('../../'+path,import.meta.url));
      const hash = value => createHash('sha256').update(value).digest('hex');
      if (hash(bytes) !== reg.bodySha256) bytes = execFileSync('git',['show',palette.bodySource+':'+path],{maxBuffer:4e6});
      if (hash(bytes) !== reg.bodySha256) throw Error('Crew reference differs from the reviewed '+handOwner+' body');
      const compareRook = ['tusk','wren','jax','nell','odessa'].includes(handOwner);
      const rookSheet = compareRook ? await readFile(new URL('../../docs/board/looks/people-trial/armsrook.jpg',import.meta.url)) : null;
      bodyReference = {reg,bytes:bytes.toString('base64'),rookSheet:rookSheet?.toString('base64')};
    }
  }
  if (handOwner) {
    if (selection!=='hands' || !Object.hasOwn(CREW,handOwner)) throw Error('Choose one crew member with the hands camera');
    const reference={
      rook:[1,0,510,[239,170,83,215]], nell:[1,510,502,[734,176,78,227]],
      jax:[1,1012,506,[1248,170,77,235]], odessa:[1,1518,549,[1777,171,80,225]],
      cinder:[2,0,510,[229,147,76,254]], dune:[2,510,500,[738,160,86,243]],
      wren:[2,1010,480,[1216,155,78,244]], tusk:[2,1490,566,[1736,147,101,249]]};
    const [sheet,left,width,arm]=reference[handOwner];
    const data=await readFile(new URL('../../tools/blender/references/shared/wasteland-crew-'+sheet+'.png',import.meta.url));
    photo={url:'data:image/png;base64,'+data.toString('base64'),left,width,arm};
  }
  for (const name of trials) {
    if (!/^[a-z0-9-]+$/.test(name)) throw Error('PEOPLE_STAND_TRIAL names files in the trial folder, by model name');
    if (!existsSync(new URL('../../public/assets/models/wasteland/trial/'+name+'.glb',import.meta.url)))
      throw Error('No trial body named '+name);
  }
  if (trial && (subjects.length!==1 || subjects[0]==='brian'))
    throw Error('A trial sheet photographs one subject: set PEOPLE_STAND to a story person or a crew fighter');
  const call=(fn,...args)=>context.evaluate(script(fn,...args));
  const root=fileURLToPath(new URL(trial?'../../docs/board/looks/people-trial/':'../../docs/board/looks/people/',import.meta.url));
  const publish=process.env.PEOPLE_STAND_PUBLISH==='1';
  if (publish) await mkdir(root,{recursive:true});
  await context.command('Emulation.setDeviceMetricsOverride',{width:800,height:540,deviceScaleFactor:1,mobile:false});
  async function startScene(belt) {
    const beltFlag = belt ? ',belt' : '';
    await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices,warlord-cards'+beltFlag+'&harness=story-people&p4-kits-native=1');
    await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only game menu',90000);
    await call(yard.prepare);
    await context.waitFor(script(yard.yard),'yard',60000);
    const job=night1Job(29);
    const start=job.steps.find(s=>s.id==='walk-hearth');
    Object.assign(start,{carStart:{x:at.x+12,z:at.z-10,heading:0},footStart:{...at,heading:0}});
    job.steps=[start,...job.steps.filter(s=>s!==start)];
    await call(job=>{if (!window.__qaApp._startArenaFight({venueId:'scablands',mode:'world-job',opponents:0,job})) throw Error('World job did not start');},job);
    await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status==='racing' && window.__qaApp.duel.state.fighter && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'",'on foot in the Scablands',120000);
    await call(prepareCamera,at,createNight2({seed:29}),beginOpenLand({open:{world:newWorld({seed:29})}}),
      {window:NIGHT_1_SITES.dotWindow,eye:NIGHT_1_SITES.oven.position});
  }
  await startScene(false);
  const report={withoutCurrentBody:selection==='all'?absent:[],sheets:[]};
  // Finish the released cast before reopening the same memory-only tab with the belt enabled.
  const ordered = [...subjects.filter(id=>id!=='hands'), ...(subjects.includes('hands')?['hands']:[])];
  for (const id of ordered) {
    const person=cast.get(id), rows=trial||handOwner?trialRows(id,person,handOwner,trials.length===1 && trials[0]===id && crew.has(id)):rowsFor(id,person);
    const story=person;
    const actor=story?createStoryPeople([{id,figure:person.figure,position:storyAt}])[0]:null;
    const titles=trial?[null,...trials.map(trialTitle)]:null;
    const showSheet=()=>call(setSubject,id,actor,actor?.height??1.78,rows,titles,handOwner,photo);
    await showSheet();
    let activeBelt=false;
    const angles=[]; let sameLight=null;
    // A trial sheet runs the rows once for each body: today's, then the same subject wearing each trial body.
    const bodies=trial?[null,...trials]:[null];
    const shots=bodies.flatMap(body=>rows.map((row,i)=>({body,row,i})));
    // All arm poses use the same normal scene. Finish their belt-off views
    // before reopening the native menu with the belt switched on.
    if (handOwner) shots.sort((a,b)=>Number(!!a.row.belt)-Number(!!b.row.belt));
    for (const {body,row,i} of shots) {
      if (!!row.belt!==activeBelt) {
        const saved=await call(()=>window.peopleStand.canvas.toDataURL('image/png'));
        activeBelt=!!row.belt;
        await startScene(activeBelt);
        await showSheet();
        await call(async png=>{
          const img=new Image(); img.src=png; await img.decode();
          window.peopleStand.canvas.getContext('2d').drawImage(img,0,0);
        },saved);
      }
      if (trial) {
        const figure = !body && process.env.PEOPLE_STAND_BASELINE_FIGURE || person?.figure;
        if (story && !STORY_FIGURES[figure]) throw Error('Unknown baseline story figure: '+figure);
        const actors = story ? createStoryPeople([{id,figure,position:storyAt}]) : [];
        if (story && body) actors[0].trialBody = body;
        await call(setBody,actors,3*bodies.indexOf(body),body);
      }
      const rest=row.action==='rest';
      const samples=handOwner?[.125,.25,.5,.65]:rest?[0,0,0]:!trial?(row.belt?[-1,...phases]:phases):TRIAL_ENDS.has(row.action)?[0,.5,1]:[.25,.5,.75];
      for (const [j,t] of samples.entries()) {
        await call(setPose,row.kind,row.action,t,row.owner ?? null,i,!!row.belt);
        await context.waitFor(script(ready),id+' / '+row.label+' / '+j,15000);
        // Let the game's gaze and gesture clock advance between pictures with the simulation stopped.
        if(row.kind==='story') await new Promise(resolve=>setTimeout(resolve,row.action==='talk'?380:160));
        const angle=await call(photograph,i,j,rest?[-Math.PI/2,0,Math.PI/2][j]:row.action==='raise-arm'?.7:0,trial&&!rest?phases.indexOf(t):j,!!row.close);
        if(bodyReference && row.action===(bodyReference.reg.comparisonItem ?? 'wrench') && !row.belt && t===.25) {
          try {
            sameLight=await call(photographArmReference,bodyReference.bytes,bodyReference.reg,bodyReference.rookSheet ?? null);
          } catch (error) {
            const mask=await call(()=>window.peopleStand.failedBodyMask);
            if (mask) await writeFile(join(context.outputDir,'body-arm-mask.png'),Buffer.from(mask,'base64'));
            throw error;
          }
        }
        if(Number.isFinite(angle?.angle)) angles.push({body:body??'current',item:row.action,belt:row.belt,time:t,degrees:+angle.angle.toFixed(2),visibleTipPixels:angle.visibleTipPixels,projectedLeftTips:angle.projectedLeftTips,glove:angle.glove,forearm:angle.forearm,sleeve:angle.sleeve,charge:angle.charge});
      }
    }
    if (trial && trials.length === 1 && trials[0] === id && crew.has(id)) {
      const fullSize = Buffer.from(await call(sheet, true), 'base64');
      await writeFile(join(context.outputDir, id + '-inspection.jpg'), fullSize);
    }
    const jpg=Buffer.from(await call(sheet),'base64');
    const name=trial && id==='auntie-solder'?'auntie':id==='hands'&&handOwner?'arms'+handOwner:id;
    const output=join(context.outputDir,name+'.jpg');
    await writeFile(output,jpg);
    context.screenshots.push(output);
    const colourMisses = bodyReference ? ['sleeve','wrap','glove'].filter(role=>
      !sameLight?.[role]?.difference?.every(delta=>Math.abs(delta)<=15)) : [];
    if (publish && !colourMisses.length) {
      const current=join(root,trial?name+'.jpg':name+'.sheet.jpg'), temporary=current+'.'+process.pid+'.tmp';
      await writeFile(temporary,jpg);
      await rename(temporary,current);
    }
    report.sheets.push({id,...(handOwner&&!trial?{selectedCrew:handOwner}:{}),storyFigure:person?.figure??null,...(trial&&process.env.PEOPLE_STAND_BASELINE_FIGURE?{baselineStoryFigure:process.env.PEOPLE_STAND_BASELINE_FIGURE}:{}),...(trial?{trialBodies:trials}:{}),rows:rows.map(row=>row.label),bytes:jpg.length,...(angles.length?{angles}:{}),...(bodyReference?{sameLight,colourMisses,sameLightPose:bodyReference.reg.comparisonItem ?? 'wrench'}:{})});
    console.log(id+': '+rows.length+' strips, '+jpg.length+' bytes at '+output);
  }
  await writeFile(join(context.outputDir,'cast-photos.json'),JSON.stringify(report,null,2)+'\n');
  if (bodyReference) {
    const misses=report.sheets[0].colourMisses;
    if (misses.length) throw Error(handOwner+' exceeds the matched body colour by more than 15, or has no visible sample: '+misses.join(', '));
  }
}
