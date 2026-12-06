import {finishControlInstructions, unassignedControlText} from '../control-text.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {machineDefinition} from './content/machines.js';
import {createMachineView, MACHINE_SOUND_CUES} from './view.js';
import {updateMachineCamera} from './camera.js';
import {DIG_MACHINE_HELP, digMachineControls, digMachineIds, machineControlName, machineInstructionName} from './controls-view.js';
import {inputActions, keyboardAction} from '../input-contexts.js';
import {connectedControllers, controllerSlot, migrateMachineInput, CONTROLLER_INPUT_STORAGE_KEY} from '../input-setup.js';
import {cacheControlWords, controlsHelpOptions} from '../controls-help.js';
import {LOADER_PUSH_HINT} from './plant.js';
import {digStepControls, machineControllerEdges, readMachineInput} from './input.js';
import {borerHasFace, createBorerSurveyCache} from './borer.js';
import {boreBoard,boreBoardWords,borerWatchingWords,canSendBorer,sendBorer,closeDigSandbox,createDigBorer,createDigSandboxForApp, createPendingDigActions, cycleDigCamera, digBoreSurveyPosition, digSandboxMachineState, PARKED_DOZER, stepDigSandbox, switchDigMachine, teachBorerForCheck, toggleBoreLever, visitBore} from './dig-sandbox.js';
import {createGroundView,groundColour,GROUND_UV} from '../world/ground-view.js';
import {createDigFx} from '../world/dig-fx.js';
import {scablandsNaturalHeightAt,scablandsSurfaceHeightAt} from '../world/scablands-ground.js';
import {createNearGround} from '../world/near-ground.js';
import {SCABLANDS_LAYOUT} from '../world/scablands.js';
import {GROUND_AREAS} from '../world/scablands-regions.js';
import {createRiverField} from '../world/scablands-draw.js';
import {LAND} from '../world/scablands-names.js';
import {SUN_OFFSET} from '../atmosphere.js';
import {createGroundLook, createHillField, loadGroundPhotos, createTunnelMesh} from '../world/scablands-ground-look.js';
import {HILLS,scablandsTerrainHeightAt} from '../world/scablands-height.js';
import {tunnelPortalShape, tunnelPortalSurface} from '../world/tunnel-look.js';
import {machineToolPosition} from './machine.js';
import {createDrillSounds, createDrillView, createYardWellheadView, createDrillCuttingsView, drillDepthWords} from './drill-view.js';
import {createRoadSounds, createRoadWorkView, createRoadMachinePose, roadMachineModel, ROAD_MACHINE_SEATS} from './roads-view.js';
import {roadYardWords} from './roads.js';
import {createBorerSounds} from './borer-sounds.js';
import {createSparks} from '../world/scrap-look.js';
import {createPlantYardView} from './plant-view.js';
import {isPlantMachine, plantCameraOrbit, plantYardWords} from './plant-yard.js';

const MODEL='/assets/models/wasteland/town/machines-1.glb';
// The roller, the paver and the drill rig are in the second family of machines.
const MODEL_2='/assets/models/wasteland/town/machines-2.glb';
const DOME='/assets/models/wasteland/scrapdome/yard.glb';
const BORER_MODEL='/assets/models/wasteland/town/borer.glb';
const MODES=['chase','cab','work'];
const LABELS={excavator:'Excavator',dumpTruck:'Dump truck',trencher:'Trencher',drill:'Drill rig',dozer:'Dozer',roller:'Road roller',paver:'Paver',loader:'Loader',mixer:'Mixer truck'};

/** Reuse a parked machine's ground height until it or the ground changes. */
export function createMachineHeightCache() {
  const entries = new Map();
  return (ground, id, state) => {
    const old = entries.get(id);
    if (old && old.ground === ground && old.revision === ground.revision && old.x === state.x && old.z === state.z) return old.y;
    const y = ground.heightAt(state.x, state.z);
    entries.set(id, {ground, revision:ground.revision, x:state.x, z:state.z, y});
    return y;
  };
}

/** Give the Dig the same hill field and ground photographs as the land. */
export function createDigGroundLook(riverField, loader) {
  const noHills=[];
  const hills=createHillField({halfWidth:SCABLANDS_LAYOUT.halfWidth,halfDepth:SCABLANDS_LAYOUT.halfDepth,
    raised:(x,z)=>scablandsTerrainHeightAt(x,z)-scablandsTerrainHeightAt(x,z,noHills),
    spots:HILLS.map(hill=>({x:hill.x,z:hill.z,reach:(hill.radius+(hill.ramp??0))*1.3+40}))});
  const photos=loadGroundPhotos(loader);
  const look=createGroundLook({regions:{areas:GROUND_AREAS,field:riverField.texture,box:riverField.box,
    burn:LAND.place('everburn'),hills},photos});
  // Reserve the mouth shader before any ground material is drawn. Otherwise
  // the first cut changes the shader and can pause the first thrust to compile it.
  look.setTunnelMouths([{start:{x:0,y:0,z:0},end:{x:0,y:0,z:1},radius:3}]);
  look.setTunnelMouths([]);
  return {look,hills,photos};
}

/** Update the survey only when one of its displayed values changes. */
export function updateBorerSurvey(panel, cache, line, b) {
  const remaining = Math.max(0, line.distanceM - b.distanceM);
  const gain = line.y + line.riseM - b.y;
  const floor = (b.y - line.y).toFixed(1);
  const distance = remaining.toFixed(0);
  const gainText = Math.abs(gain).toFixed(1);
  const grade = Math.abs(b.slope) < 0.0001 ? 'level' : `1 in ${Math.round(1 / Math.abs(Math.tan(b.slope)))} ${b.slope > 0 ? 'up' : 'down'}`;
  const key = [b.started, floor, grade, distance, gainText, gain >= 0, b.daylightMessage].join(':');
  if (cache.line === line && cache.key === key) return false;
  cache.line = line;
  cache.key = key;
  const text = b.daylightMessage || (!b.started
    ? `Far side on this line: ${line.distanceM} m on, ${Math.abs(line.riseM).toFixed(1)} m ${line.riseM >= 0 ? 'higher' : 'lower'}. ${line.gradeOneIn ? `Hold a ${line.riseM >= 0 ? 'rise' : 'fall'} of 1 in ${Math.round(line.gradeOneIn)}.` : 'Keep her level.'}`
    : `Floor: ${floor} m from the mouth. Grade: ${grade}. ${distance} m to go, ${gainText} m to ${gain >= 0 ? 'gain' : 'lose'}.`);
  if (cache.text !== text) panel.querySelector('p').textContent = text;
  cache.text = text;
  const canvas = panel.querySelector('canvas');
  canvas.hidden = !!b.daylightMessage;
  const ctx = canvas.getContext('2d');
  const low = Math.min(line.y, ...line.heights) - 2, high = Math.max(line.y, ...line.heights) + 2;
  const py = y => 65 - (y - low) / (high - low) * 60;
  ctx.clearRect(0, 0, 260, 70); ctx.fillStyle = '#a38a63'; ctx.beginPath(); ctx.moveTo(0, 70);
  line.heights.forEach((height, i) => ctx.lineTo(i * 260 / 80, py(height))); ctx.lineTo(260, 70); ctx.fill();
  ctx.strokeStyle = '#fff0cb'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, py(line.y));
  ctx.lineTo(Math.min(260, 260 * b.distanceM / line.distanceM), py(b.y)); ctx.stroke();
  ctx.fillStyle = '#fff0cb'; ctx.fillRect(257, py(line.y + line.riseM) - 3, 3, 6);
  return true;
}

export function displayedBorerSurvey(sim, faceSurvey) {
  return sim.activeMachine === 'borer' && sim.borer.started ? sim.borerCutSurvey : faceSurvey;
}

/** Pitch the model around its cutting head as it follows the bore. */
export function poseBorerSlope(view, state) {
  view.body.rotation.x = state.slope ? -state.slope : 0;
}

/** Keep the chase view at the same height above the sloping tunnel floor. */
export function followBorerSlope(camera, target, state, distance = 8, ahead = -3) {
  const rise = Math.tan(state.slope || 0);
  camera.position.y -= distance * rise;
  target.y += ahead * rise;
  camera.lookAt(target.x, target.y, target.z);
  camera.updateMatrixWorld();
}
// The head is the simulation origin; the model's tail is about 18 m behind it.
export function updateBorerCamera(camera, state, cameraIndex, ground, dt, reset = false, body = null) {
  // QA-NIGHT-22-NOV: once Mabel has cut a tunnel her cab is inside the rock, so the second view stands outside the mouth.
  const cutting = state.started === true && !!state.segments?.[0]?.start;
  if (cameraIndex === 1 && body && !cutting) {
    updateMachineCamera(camera, machineDefinition('borer'), state, 'cab', {body});
    // Rebuild the tunnel route when returning to the chase view.
    delete camera.userData.borerTarget;
    delete camera.userData.borerRoute;
    return;
  }
  const segments=state.segments || [], sin=Math.sin(state.heading), cos=Math.cos(state.heading);
  const hasFace = () => {
    const key = [state.x, state.y, state.z, state.heading, ground.revision].join(':');
    let cached = camera.userData.borerFace;
    if (!cached || cached.ground !== ground || cached.key !== key) {
      cached = {ground, key, value:borerHasFace(ground,state,state.heading)};
      camera.userData.borerFace = cached;
    }
    return cached.value;
  };
  const pointAt = distance => {
    let left=Math.max(0,distance);
    for(const segment of segments) {
      const dx=segment.end.x-segment.start.x, dy=segment.end.y-segment.start.y, dz=segment.end.z-segment.start.z;
      const length=Math.hypot(dx,dy,dz);
      if(left<=length) {const t=left/length; return {x:segment.start.x+dx*t,y:segment.start.y+dy*t-1.65,z:segment.start.z+dz*t};}
      left-=length;
    }
    return {x:state.x,y:state.y,z:state.z};
  };
  const mouth=segments[0]?.start, first=segments[0];
  let position, target, inside=false;
  if(cameraIndex===1 && mouth) {
    const dx=first.end.x-mouth.x,dz=first.end.z-mouth.z,length=Math.hypot(dx,dz);
    position=new THREE.Vector3(mouth.x-22*dx/length,mouth.y-1.65+4,mouth.z-22*dz/length);
    target=new THREE.Vector3(mouth.x+dx/length*8,mouth.y,mouth.z+dz/length*8);
  } else if(state.started && state.travelM>=20) {
    inside=true;
    const behind=pointAt(state.travelM-34), tail=pointAt(state.travelM-18);
    position=new THREE.Vector3(behind.x,behind.y+2.2,behind.z);
    target=new THREE.Vector3(tail.x,tail.y+2.2,tail.z);
  } else if(state.started || hasFace()) {
    position=new THREE.Vector3(state.x-24*sin+14*cos,state.y+8,state.z-24*cos-14*sin);
    target=new THREE.Vector3(state.x,state.y+2,state.z);
  } else {
    position=new THREE.Vector3(state.x-44*sin,state.y+11,state.z-44*cos);
    target=new THREE.Vector3(state.x+10*sin,state.y+2,state.z+10*cos);
  }
  const blend=1-Math.exp(-dt*4);
  const route=camera.userData.borerRoute;
  // As the tail reaches the mouth, there is no room for the camera to wait
  // inside it. Move to the outside quarter before the machine reaches it.
  const clearingMouth=route?.inside && state.travelM<20 && cameraIndex===0;
  if(reset || !camera.userData.borerTarget || !mouth || clearingMouth) {
    camera.position.copy(position);camera.userData.borerTarget=target.clone();
    camera.userData.borerRoute={inside, distance:Math.max(0,state.travelM-34)};
  } else {
    // Enter and leave along the centre line, via the mouth. Interpolating the
    // world positions directly would cut through the rock on a bend.
    const current=route || {inside:false,distance:0};
    const mouthPosition=new THREE.Vector3(mouth.x,mouth.y+0.55,mouth.z);
    const mouthDx=first.end.x-mouth.x, mouthDz=first.end.z-mouth.z;
    const mouthLength=Math.hypot(mouthDx,mouthDz);
    const outside=new THREE.Vector3(mouth.x-5*mouthDx/mouthLength,mouthPosition.y,mouth.z-5*mouthDz/mouthLength);
    outside.y=Math.max(outside.y,ground.heightAt(outside.x,outside.z)+0.5);
    if(current.inside && !inside) {
      current.distance = Math.min(Math.max(0,state.travelM-20), current.distance + (0-current.distance)*blend);
      const p=pointAt(current.distance);
      camera.position.set(p.x,p.y+2.2,p.z);
      if(current.distance<0.05) {camera.position.copy(mouthPosition);current.inside=false;current.portal='leaving';}
    } else if(inside && !current.inside) {
      if(current.portal!=='entering') {
        camera.position.lerp(outside,blend);
        camera.position.y=Math.max(camera.position.y,ground.heightAt(camera.position.x,camera.position.z)+0.5);
        // Uneven ground can hold the camera above the waypoint. Waiting for
        // its height to match leaves it stuck outside the mouth forever.
        if(Math.hypot(camera.position.x-outside.x,camera.position.z-outside.z)<0.1) current.portal='entering';
      } else {
        camera.position.lerp(mouthPosition,blend);
        if(camera.position.distanceTo(mouthPosition)<0.1) {current.inside=true;current.distance=0;current.portal=null;}
      }
    } else if(inside) {
      current.distance = Math.min(Math.max(0,state.travelM-20), current.distance + (Math.max(0,state.travelM-34)-current.distance)*blend);
      const p=pointAt(current.distance);
      camera.position.set(p.x,p.y+2.2,p.z);
    } else {
      if(current.portal==='leaving') {
        camera.position.lerp(outside,blend);
        if(camera.position.distanceTo(outside)<0.1) current.portal=null;
      } else {
        camera.position.lerp(position,blend);
        camera.position.y=Math.max(camera.position.y,ground.heightAt(camera.position.x,camera.position.z)+0.5);
      }
    }
    camera.userData.borerRoute=current;
    camera.userData.borerTarget.lerp(target,blend);
  }
  const dx=camera.position.x-state.x, dz=camera.position.z-state.z;
  const along=dx*sin+dz*cos, side=dx*cos-dz*sin;
  if (along > -19 && along < 1 && Math.abs(side)<3.5 && camera.position.y<state.y+6) {
    if (state.travelM>=21 && mouth) {
      const safe=pointAt(state.travelM-21);
      camera.position.set(safe.x,safe.y+2.2,safe.z);
      camera.userData.borerRoute={inside:true,distance:state.travelM-21};
    } else {
      camera.position.set(state.x-24*sin+14*cos,state.y+8,state.z-24*cos-14*sin);
      camera.position.y=Math.max(camera.position.y,ground.heightAt(camera.position.x,camera.position.z)+0.5);
      camera.userData.borerRoute={inside:false,distance:0};
    }
  }
  camera.lookAt(camera.userData.borerTarget);camera.updateMatrixWorld();
}
const BORER_DIAL_CSS=`.the-dig-head{display:flex;gap:8px;align-items:center;font-size:13px}.the-dig-head[hidden]{display:none}.the-dig-head svg{width:76px;height:44px}.the-dig-head path{fill:none;stroke:#d0aa69;stroke-width:5}.the-dig-head line{stroke:#fff1d8;stroke-width:3}.the-dig-head .good{stroke:#69c988;stroke-width:7}.the-dig-head meter{width:65px}`;
const css=`.the-dig{position:fixed;inset:0;z-index:10000;background:#6e604d;color:#f7edd9;font:16px/1.35 system-ui,sans-serif}.the-dig canvas{display:block;width:100%;height:100%}.the-dig-hud{position:absolute;left:12px;top:12px;display:grid;gap:5px;max-width:min(310px,calc(100vw - 24px));padding:10px 12px;background:#15211de8;border:1px solid #9d875c}.the-dig-hud h1{font-size:18px;margin:0}.the-dig-hud p{margin:0;font-size:13px}.the-dig-line{color:#f0bf74}.the-dig button{background:#344137;color:#fff1d8;border:1px solid #aa986f;padding:6px 9px;font:inherit;cursor:pointer}.the-dig-controls{position:absolute;right:12px;top:12px;width:220px;padding:8px 11px;background:#15211de8;border:1px solid #9d875c}.the-dig-controls h2{font-size:14px;margin:0}.the-dig-controls svg{width:100%;height:auto}.the-dig-controls svg rect{fill:#334137;stroke:#d0aa69}.the-dig-controls svg text{fill:#fff1d8;font:12px system-ui}.the-dig-controls p{margin:3px 0;font-size:12px}.the-dig-error{position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);padding:16px 20px;background:#221c17;color:white}.the-dig-buttons{position:absolute;right:12px;bottom:12px;margin:0}.the-dig-controls{max-height:calc(100% - 80px);overflow:auto}.the-dig-controls dl{margin:6px 0;display:grid;gap:7px}.the-dig-controls dt{font-weight:bold}.the-dig-controls dd{margin:0;font-size:13px}.the-dig-message{min-height:1.4em}@media(max-width:700px){.the-dig-controls{top:auto;bottom:54px;right:8px;width:200px}.the-dig-hud{left:8px;top:8px;padding:8px;font-size:13px}.the-dig-close{right:8px;bottom:8px}}`;

function material(color,roughness=1){return new THREE.MeshStandardMaterial({color,roughness});}
// A finer window keeps steep faces faithful to the surface used by the Dig.
// A coarse corner must clear every edited one-metre corner in its neighbouring cells.
export function digUnderlayHeight(x, z, ground, cell, base, lift = 0) {
  const inside = [0, -0.0001].some(dx => [0, -0.0001].some(dz => ground.hasChunkAt(x + dx, z + dz)));
  if (!inside) return base(x, z);
  let lowest = Infinity;
  for (let dz = -cell; dz <= cell; dz++) for (let dx = -cell; dx <= cell; dx++)
    lowest = Math.min(lowest, ground.heightAt(x + dx, z + dz));
  return Math.min(base(x, z), lowest - 0.3 - lift);
}
export function createDigNearGround(material, ground) {
  // A tunnel camera sees the underside of the land.
  material.side = THREE.DoubleSide;
  // Neighbouring corners share most of their one-metre samples. Keep those
  // samples until an edit reaches them, including when the window moves.
  const samples = new Map();
  const sampledGround = {...ground, heightAt(x, z) {
    const key = `${x},${z}`, previous = samples.get(key);
    if (previous && (previous.revision === ground.revision ||
        !ground.changedAlongSince(previous.revision, {x, z, heading:0}, 0))) {
      previous.revision = ground.revision;
      return previous.height;
    }
    const height = ground.heightAt(x, z);
    if (samples.size >= 200000) samples.clear();
    samples.set(key, {height, revision:ground.revision});
    return height;
  }};
  return createNearGround({material, heightAt:(x,z)=>digUnderlayHeight(x,z,sampledGround,2,(a,b)=>scablandsSurfaceHeightAt(a,b,ground),.025),
    name:'Dig near ground', grid:{cellX:2,cellZ:2,cellsX:192,cellsZ:192,lift:.025}});
}
export function staticYard(scene,groundMaterial,ground){
  const floorGeometry=new THREE.PlaneGeometry(800,800,800,800);floorGeometry.rotateX(-Math.PI/2);
  const position=floorGeometry.attributes.position,uv=floorGeometry.attributes.uv;
  floorGeometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(position.count*3),3));
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    position.setY(i,digUnderlayHeight(x,z,ground,1,scablandsNaturalHeightAt));uv.setXY(i,x*GROUND_UV,z*GROUND_UV);
    const color=groundColour(x,z,0);floorGeometry.attributes.color.setXYZ(i,color.r,color.g,color.b);
  }
  floorGeometry.computeVertexNormals();const floor=new THREE.Mesh(floorGeometry,groundMaterial);floor.name='Scablands natural ground';floor.receiveShadow=true;scene.add(floor);
  const yard=new THREE.Group();yard.name='Machine yard props';
  const pipeMaterial=material(0x4c4a44,.7);
  for(let i=0;i<7;i++){
    const row=i<4?0:i<6?1:2,along=row===0?i:row===1?i-4+.5:1.5;
    const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,6,12,1,true),pipeMaterial);
    pipe.rotation.x=Math.PI/2;pipe.position.set(-20+along*.46,scablandsNaturalHeightAt(-20,4)+.24+row*.4,4);pipe.castShadow=true;yard.add(pipe);
  }
  scene.add(yard);
  floor.userData.refreshGround = ({minX,maxX,minZ,maxZ}) => {
    for (let row=Math.max(0,Math.floor(minZ+399)); row<=Math.min(800,Math.ceil(maxZ+401)); row++)
      for (let col=Math.max(0,Math.floor(minX+399)); col<=Math.min(800,Math.ceil(maxX+401)); col++) {
        const i=row*801+col, x=position.getX(i), z=position.getZ(i);
        position.setY(i,digUnderlayHeight(x,z,ground,1,scablandsNaturalHeightAt));
      }
    position.needsUpdate=true;
    // Only faces touching changed corners can change their neighbours' normals.
    const normals=floorGeometry.attributes.normal, index=floorGeometry.index;
    const minRow=Math.max(0,Math.floor(minZ+398)), maxRow=Math.min(800,Math.ceil(maxZ+402));
    const minCol=Math.max(0,Math.floor(minX+398)), maxCol=Math.min(800,Math.ceil(maxX+402));
    const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), sum=new THREE.Vector3(), cross=new THREE.Vector3();
    let count=0;
    for(let row=minRow;row<=maxRow;row++) for(let col=minCol;col<=maxCol;col++) {
      const vertex=row*801+col; sum.set(0,0,0);
      for(let r=Math.max(0,row-1);r<=Math.min(799,row);r++) for(let q=Math.max(0,col-1);q<=Math.min(799,col);q++) {
        const face=(r*800+q)*6;
        for(let t=0;t<6;t+=3) {
          const ia=index.getX(face+t), ib=index.getX(face+t+1), ic=index.getX(face+t+2);
          if(ia!==vertex && ib!==vertex && ic!==vertex) continue;
          a.fromBufferAttribute(position,ia); b.fromBufferAttribute(position,ib); c.fromBufferAttribute(position,ic);
          cross.subVectors(c,b).cross(a.sub(b)); sum.add(cross);
        }
      }
      sum.normalize(); normals.setXYZ(vertex,sum.x,sum.y,sum.z); count++;
    }
    normals.needsUpdate=true;
    return count;
  };
  return floor;
}

// With no surroundings to reflect, full metal draws black. Keep the paint and rust visible.
function dullMetal(node){
  for(const mat of [].concat(node.material||[]))if(mat.metalness>.3){mat.metalness=.3;mat.roughness=Math.max(mat.roughness,.6);}
}

function machineRoot(asset,id){
  const modelId=id==='dumpTruck'?'dump-truck':id;
  const source=asset.scene.getObjectByName(modelId);
  if(!source)return null;
  // The family file lays machines out in a row; the machine itself starts at its own origin.
  const root=source.clone(true);root.name=`${modelId} display`;root.position.set(0,0,0);
  root.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;dullMetal(node);}});
  return root;
}

function disposeScene(group){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  group.traverse(node=>{
    if(node.geometry)geometries.add(node.geometry);
    for(const mat of [].concat(node.material||[]))if(mat){materials.add(mat);for(const value of Object.values(mat))if(value?.isTexture)textures.add(value);}
  });
  for(const geometry of geometries)geometry.dispose();
  for(const texture of textures)texture.dispose();
  for(const mat of materials)mat.dispose();
}

/** Block Dig key presses from the game underneath, except the sound toggle. */
export function gateDigKey(event) {
  if (event.type === 'keydown' && keyboardAction('machine', event.code) !== 'mute') event.stopImmediatePropagation();
}

/** Starts the page-only sandbox. All digging and driving are fixed-step simulation work. */
export async function startTheDig({app, onExit = () => {}, createRenderer = options => new THREE.WebGLRenderer(options)} = {}) {
  const cleanups = [];
  let stopped = false;
  const dispose = () => {
    if (stopped) return false;
    stopped = true;
    for (const cleanup of cleanups.reverse()) {
      try { cleanup(); }
      catch (error) { console.warn('THE DIG could not release a resource:', error); }
    }
    return true;
  };
  const stop = () => { if (dispose()) onExit(); };
  try {
    return await mountDig(app, createRenderer, {stop, isStopped: () => stopped, defer: cleanup => cleanups.push(cleanup)});
  } catch (error) {
    if (dispose()) throw error;
    // A load can reject after the player already returned to the yard.
    return null;
  }
}

async function mountDig(app, createRenderer, {stop, isStopped, defer}) {
  const host=document.createElement('div');host.className='the-dig';host.innerHTML=`<style>${css}</style><canvas aria-label="The Dig machine yard"></canvas><section class="the-dig-hud"><h1>THE DIG</h1><p class="the-dig-machine"></p><p class="the-dig-load"></p><p class="the-dig-hint">${DIG_MACHINE_HELP}</p><p class="the-dig-message" role="status"></p></section><section class="the-dig-controls"><div class="the-dig-control-content">${digMachineControls('excavator')}</div><button type="button" data-dismiss>Hide controls</button></section><p class="the-dig-buttons"><button type="button" data-controls>Controls</button> ${app?.controllerSetup ? '<button type="button" data-setup>Controller setup</button> ' : ''}<button type="button" class="the-dig-close">Return to yard</button></p>`;
  const dialStyle=document.createElement('style');dialStyle.textContent=BORER_DIAL_CSS;host.append(dialStyle);
  const dial=document.createElement('div');dial.className='the-dig-head';dial.hidden=true;
  dial.innerHTML='<span>Head speed</span><svg viewBox="0 0 80 46" role="img"><path d="M 6 40 A 34 34 0 0 1 74 40"/><path class="good" d="M 57 11 A 34 34 0 0 1 74 40"/><line x1="40" y1="40" x2="10" y2="40"/></svg><label>Thrust <meter min="0" max="1" value="0"></meter></label>';
  host.querySelector('.the-dig-load').after(dial);
  const surveyPanel=document.createElement('section');surveyPanel.className='the-dig-survey';surveyPanel.hidden=true;
  surveyPanel.innerHTML='<p></p><canvas width="260" height="70" aria-label="The hill and the tunnel from the side"></canvas>';
  surveyPanel.querySelector('canvas').style.cssText='width:260px;height:70px;max-width:100%;background:#394037';
  dial.after(surveyPanel);
  const watchingPanel=document.createElement('section');watchingPanel.className='the-dig-survey';
  surveyPanel.after(watchingPanel);
  const sendButton=document.createElement('button');sendButton.type='button';sendButton.hidden=true;watchingPanel.after(sendButton);
  const sendHint=document.createElement('p');sendHint.id='the-dig-send-hint';sendHint.hidden=true;sendButton.after(sendHint);
  const borePanel=document.createElement('section');borePanel.className='the-dig-survey';sendHint.after(borePanel);
  const boreWords=document.createElement('p'),visitButton=document.createElement('button'),leverButton=document.createElement('button');
  const leverHint=document.createElement('p');leverHint.id='the-dig-lever-hint';leverHint.hidden=true;
  visitButton.type=leverButton.type='button';borePanel.append(boreWords,visitButton,leverButton,leverHint);
  sendButton.setAttribute('aria-describedby',sendHint.id);
  leverButton.setAttribute('aria-describedby',leverHint.id);
  const syncBoreButton = (button, hint, action, binding, punctuation = '') => {
    button.textContent = binding ? `${binding}: ${action}${punctuation}` : 'Not set';
    hint.hidden = button.hidden || !!binding;
    hint.textContent = hint.hidden ? '' : unassignedControlText(action);
  };
  let surveyLine=null, surveyKey='';
  const surveyCache=createBorerSurveyCache();
  const machineHeight=createMachineHeightCache();
  let surveyPosition=null, surveyPositionRevision=-1;
  const surveyDisplayCache={};
  let sendOffered=false;
  defer(() => host.remove());
  document.body.append(host);
  const canvas=host.querySelector('canvas'),message=host.querySelector('.the-dig-message'),controlsPanel=host.querySelector('.the-dig-controls');
  defer(closeDigSandbox);
  let sim = createDigSandboxForApp(app), lastTime = performance.now(), accumulator = 0, soundAfter = 0;
  let settings = migrateMachineInput(), setupDeviceId = null, setupOpenedHere = false, promptDevice = null;
  const onStorage = event => { if (event.key === CONTROLLER_INPUT_STORAGE_KEY || event.key === null) settings = migrateMachineInput(); };
  window.addEventListener('storage', onStorage);
  defer(() => window.removeEventListener('storage', onStorage));
  const bindingsFor = id => app?.controllerSetup?.bindingsFor?.(id) ?? settings.devices.get(id);
  const controllersFor = pads => pads.map(pad => ({pad, bindings: bindingsFor(pad.id)}));
  // Take the initial snapshot at entry. Polling only after the models load would
  // both lose early taps and treat the first fresh held button as the opener.
  let buttons = machineControllerEdges(controllersFor(connectedControllers()), new Map(), true).current;
  const contextBefore = app?.inputContext ?? null;
  const controlsFor = cacheControlWords((options, machine) => {
    const names = new Map();
    const bindingName = action => {
      const key = Array.isArray(action) ? action.join('/') : action;
      if (!names.has(key)) names.set(key, machineControlName(action, options));
      return names.get(key);
    };
    const label = action => bindingName(action) || machineInstructionName(action);
    return {
      label, bindingName, card: digMachineControls(machine, options, bindingName),
      hint: finishControlInstructions(`Change machine with ${label('machine-switch')}. Change view with ${label('camera-cycle')}.`),
      close: bindingName('pause') ? `${bindingName('pause')} · Yard` : 'Yard',
      push: options.device ? `Use ${label('driveForward')} to push into the pile and fill the bucket.` :
        LOADER_PUSH_HINT.replace('{driveForward}', label('driveForward')),
    };
  });
  let shownMessage='',messageUntil=0, muckUntil=0, borerFxAfter=0, previousCameraMachine='', sampleCentre=false, checkOverview=false, checkFarMouth=false;
  const keys=Object.create(null),pending=createPendingDigActions(),scene=new THREE.Scene();scene.background=new THREE.Color(0xb4a286);scene.fog=new THREE.Fog(0xb4a286,90,260);
  scene.add(new THREE.HemisphereLight(0xb2cde0,0x714226,1.65));
  const sun=new THREE.DirectionalLight(0xffddac,3.3);sun.position.set(SUN_OFFSET.x,SUN_OFFSET.y,SUN_OFFSET.z);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:240});sun.shadow.bias=-.00035;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
  const camera=new THREE.PerspectiveCamera(55,1,.1,900);
  const renderer = createRenderer({canvas, antialias: true, alpha: false});
  defer(() => renderer.dispose());
  defer(() => {
    try { app?.setInputContext?.(contextBefore); }
    finally { app?.menuNavigation?.sync(); }
  });
  app?.setInputContext?.('machine');
  app?.menuNavigation?.sync(); // The yard's menu underneath lets go at once, before the first key (src/screen-router.js, activeMenu).
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  const world=new THREE.Group();scene.add(world);
  defer(() => disposeScene(world));
  const dirtTexture=new THREE.TextureLoader().load('/assets/textures/ground-color.jpg');dirtTexture.colorSpace=THREE.SRGBColorSpace;dirtTexture.wrapS=dirtTexture.wrapT=THREE.RepeatWrapping;dirtTexture.anisotropy=8;
  defer(() => dirtTexture.dispose());
  const riverField=createRiverField({halfWidth:SCABLANDS_LAYOUT.halfWidth,halfDepth:SCABLANDS_LAYOUT.halfDepth});
  defer(() => riverField.texture.dispose());
  const {look:groundLook,hills:hillField,photos:groundPhotos}=createDigGroundLook(riverField);
  defer(() => hillField.texture.dispose());
  defer(() => groundPhotos.dispose());
  const groundMaterial=groundLook.apply(new THREE.MeshStandardMaterial({map:dirtTexture,vertexColors:true,roughness:1}),{made:true});
  const yardFloor=staticYard(world,groundMaterial,sim.ground);
  const nearMaterial=groundLook.apply(new THREE.MeshStandardMaterial({color:0x76624b,roughness:1}));
  const nearGround=createDigNearGround(nearMaterial,sim.ground);
  nearGround.follow(0,18);world.add(nearGround.mesh);
  const editedGroup=new THREE.Group();world.add(editedGroup);
  const groundView=createGroundView({group:editedGroup,groundEdit:sim.ground,material:groundMaterial});
  defer(() => groundView.dispose());
  const wellheadView=createYardWellheadView(world,(x,z)=>sim.ground.heightAt(x,z));
  defer(() => wellheadView.dispose());
  const cuttingsView=createDrillCuttingsView(world,(x,z)=>sim.ground.heightAt(x,z));
  defer(() => cuttingsView.dispose());
  const drillSounds=createDrillSounds(app?.audio);
  defer(() => drillSounds.dispose());
  const roadSounds=createRoadSounds(app?.audio);
  defer(() => roadSounds.dispose());
  const borerSounds=createBorerSounds(app?.audio);
  defer(() => borerSounds.dispose());
  const roadView=createRoadWorkView(world,(x,z)=>sim.ground.heightAt(x,z),true), roadPose=createRoadMachinePose();
  defer(() => roadView.dispose());
  defer(() => roadPose.dispose());
  let shownControls = null;
  const effects=createDigFx({group:world,seed:1});
  defer(() => effects.dispose());
  // The machines-2 file is fetched once: the road machines, the drill and the plant's loader and mixer all come from it.
  const machines2Load=new GLTFLoader().loadAsync(MODEL_2);machines2Load.catch(()=>{});
  const plantView=sim.plant?createPlantYardView({parent:world,heightAt:(x,z)=>sim.ground.heightAt(x,z),audio:app?.audio,effects,machinesLoad:machines2Load}):null;
  defer(() => plantView?.dispose());
  const machineViews=new Map();
  let modelsReady = false, drillView = null, borerHead = null, borerDirt = null, beltTime = 0;
  const borerSparks=createSparks(24);borerSparks.name='Borer face sparks';borerSparks.visible=false;world.add(borerSparks);
  let drawnTunnels=sim.tunnels, drawnTunnelRevision=sim.tunnels.revision, tunnelLining=null, tunnelUpdateAfter=0;
  const portals=new THREE.Group();world.add(portals);let portalKey='';
  const sound=(cue,data)=>{
    const now=performance.now();if(now<soundAfter)return;
    if(cue===MACHINE_SOUND_CUES.engine||cue===MACHINE_SOUND_CUES.hydraulic)soundAfter=now+700;
    else soundAfter=now+120;
    if(app?.audio?.context&&!app.audio.muted)app.audio._playCue?.(cue,{scale:cue===MACHINE_SOUND_CUES.engine ? .45 : .7});
  };
  function resize(){const width=host.clientWidth,height=host.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
  const observer = new ResizeObserver(resize);
  defer(() => observer.disconnect());
  observer.observe(host);
  resize();
  const commands = {
    'machine-mode-toggle': 'mode', 'machine-switch': 'machine', 'camera-cycle': 'camera',
    'machine-lever': 'lever', 'machine-send': 'send', unload: 'load',
  };
  const toggleControls = () => { controlsPanel.hidden = !controlsPanel.hidden; };
  function command(name) {
    if (name === 'pause') { stop(); return; }
    if (name === 'help') { toggleControls(); return; }
    if (name === 'mute') { app?.audio?.toggleMute(); return; }
    if (['machine-send', 'machine-lever'].includes(name) && sim.activeMachine !== 'borer') return;
    if (name === 'unload' && sim.activeMachine !== 'excavator') return;
    if (commands[name]) pending.push(commands[name]);
  }
  const machineActions = Object.values(inputActions('machine'));
  const isMachineKey = code => machineActions.some(binding => binding.keyboard.includes(code));
  function keyboard(event, down) {
    const setupOpen = app?.controllerSetup?.open;
    if (!down) {
      // Letting Space go must not click a Dig button that a mouse click left focused.
      if (!setupOpen && event.code === 'Space') event.preventDefault();
      delete keys[event.code];
      return;
    }
    // Enter presses a focused button. Space always works the machine, as it did before the shared table.
    if (setupOpen || event.code === 'Enter' && event.target?.closest?.('button')) return;
    gateDigKey(event);
    if (!isMachineKey(event.code)) return;
    // The game underneath mutes on M, and it ignores a key whose default was prevented.
    if (keyboardAction('machine', event.code) !== 'mute') event.preventDefault();
    promptDevice = null;
    keys[event.code] = true;
    if (!event.repeat) {
      const name = inputActions('machine').unload.keyboard.includes(event.code) ? 'unload' : keyboardAction('machine', event.code, false, true);
      if (name !== 'mute') command(name); // The game underneath owns the shared keyboard mute edge.
    }
  }
  const onDown = event => keyboard(event, true), onUp = event => keyboard(event, false);
  const onBlur = () => { for (const key of Object.keys(keys)) delete keys[key]; };
  document.addEventListener('keydown', onDown, true);
  defer(() => document.removeEventListener('keydown', onDown, true));
  document.addEventListener('keyup', onUp, true);
  defer(() => document.removeEventListener('keyup', onUp, true));
  window.addEventListener('blur', onBlur);
  defer(() => window.removeEventListener('blur', onBlur));
  sendButton.addEventListener('click',()=>pending.push('send'));
  visitButton.addEventListener('click',()=>pending.push('visit'));
  leverButton.addEventListener('click',()=>pending.push('lever'));
  host.querySelector('[data-dismiss]').addEventListener('click', toggleControls);
  host.querySelector('[data-controls]').addEventListener('click', toggleControls);
  host.querySelector('[data-setup]')?.addEventListener('click', () => {
    onBlur();
    const preferred = connectedControllers().find(pad => pad.id === (setupDeviceId ?? settings.machineDeviceId));
    app.controllerSetup.show(preferred);
    setupOpenedHere = app.controllerSetup.open;
  });
  host.querySelector('.the-dig-close').addEventListener('click', stop);
  let nextFrame;
  const scheduleFrame = () => { nextFrame = requestAnimationFrame(frame); };
  defer(() => cancelAnimationFrame(nextFrame));
  scheduleFrame();
  const [machineAsset,domeAsset,borerAsset,machineAsset2]=await Promise.all([new GLTFLoader().loadAsync(MODEL),new GLTFLoader().loadAsync(DOME),new GLTFLoader().loadAsync(BORER_MODEL),machines2Load]);
  if (isStopped()) return null;
  const dome=domeAsset.scene;dome.name='Scrapdome';dome.position.set(0,0,0);world.add(dome);
  const parkedDozer=machineAsset.scene.getObjectByName('dozer')?.clone(true);
  if(parkedDozer){parkedDozer.name='Parked dozer';parkedDozer.position.set(PARKED_DOZER.x,scablandsNaturalHeightAt(PARKED_DOZER.x,PARKED_DOZER.z),PARKED_DOZER.z);parkedDozer.rotation.y=PARKED_DOZER.heading;parkedDozer.traverse(node=>{if(node.isMesh){node.castShadow=true;dullMetal(node);}});world.add(parkedDozer);}
  for(const id of digMachineIds(sim.town).filter(id=>!isPlantMachine(id))){
    let root;
    if(id==='borer'){
      const model=machineRoot(borerAsset,'borer');
      if(model){
        // The asset faces -Z and its head is at z=-15.45. The simulation faces +Z at the head.
        model.scale.setScalar(.6);model.rotation.y=Math.PI;model.position.z=-15.45*.6;
        root=new THREE.Group();root.add(model);
      }
    } else if(id==='roller'||id==='paver') root=roadMachineModel(machineRoot(machineAsset2,id));
    else if(id==='drill'){
      const rig=machineRoot(machineAsset2,'drill-rig');
      if(rig){drillView=createDrillView(rig);root=drillView.root;}
    } else root=machineRoot(machineAsset,id);
    if(!root)throw new Error(`The machine model is missing ${id}.`);
    const view=createMachineView({model:root,definition:machineDefinition(id),parent:world,onSound:id==='drill'?null:sound});
    machineViews.set(id,view);
    defer(() => view.dispose());
    if(id==='borer'){
      borerHead=view.body.getObjectByName('borerhead');
      const belt=view.body.getObjectByName('borerbelt');
      if(belt){
        borerDirt=new THREE.Group();borerDirt.name='Muck on the conveyor';belt.add(borerDirt);
        const geometry=new THREE.IcosahedronGeometry(.38,0),dirt=material(0x77624b);
        for(let i=0;i<12;i++){
          const clod=new THREE.Mesh(geometry,dirt);clod.scale.set(1+i%3*.18,.45,1.1);borerDirt.add(clod);
        }
      }
    }
  }
  modelsReady = true;
  function frame(now){
    if (isStopped()) return;
    const elapsed = Math.max(0, Math.min(.1, (now - lastTime) / 1000));
    lastTime = now;
    const pads = connectedControllers();
    const controllers = controllersFor(pads);
    const setup = app?.controllerSetup;
    if (setupOpenedHere && !setup.open) {
      setupDeviceId = setup.selectedDevice?.id ?? setupDeviceId;
      setupOpenedHere = false;
    }
    const blocked = setup?.open || app?._controllerSetupCaptured;
    const edges = machineControllerEdges(controllers, buttons, blocked);
    buttons = edges.current;
    for (const {name, pad} of edges.pressed) {
      promptDevice = pad;
      command(name);
      if (isStopped()) return;
    }
    if (!modelsReady) { scheduleFrame(); return; }
    accumulator += elapsed;
    const sample = readMachineInput(blocked ? {} : keys, blocked ? [] : controllers,
      sim.activeMachine === 'borer' ? settings.machineDeviceId : null,
      sim.activeMachine === 'borer' ? setupDeviceId : null);
    if (sample.device && !Object.values(sample.keyboard).some(Boolean)) promptDevice = sample.device;
    const activePad = pads.find(pad => promptDevice && controllerSlot(pad) === controllerSlot(promptDevice));
    const promptOptions = activePad ? controlsHelpOptions({_controllerFrame: pads, controllerSetup: {bindingsFor}}, activePad) : {};
    // Material loading is one clear action. It transfers real bucket contents to the truck.
    const frameEvents=[], previousBoreDistance=sim.borer.distanceM;
    while(accumulator>=1/60){
      if(pending.consume('mode'))sim={...sim,mode:sim.mode==='drive'?'work':'drive'};
      if(pending.consume('machine'))sim=switchDigMachine(sim);
      if(pending.consume('camera'))sim=cycleDigCamera(sim);
      if(pending.consume('visit')) {sim=visitBore(sim,sim.activeBoreId);previousCameraMachine='';}
      if(pending.consume('lever'))sim=toggleBoreLever(sim);
      if(pending.consume('send') && sendOffered)sim=sendBorer(sim,surveyLine);
      const {controls, action} = digStepControls(sim.activeMachine, sim.mode, sample, pending.consume('load'));
      if (!blocked) sim = stepDigSandbox(sim, {controls, action, borerSurvey: !surveyPanel.hidden ? surveyLine : null}, 1 / 60);
      frameEvents.push(...sim.events);accumulator-=1/60;
    }
    const controls = controlsFor(promptOptions, sim.activeMachine);
    const {label} = controls;
    if(drillView && machineViews.has('drill'))drillView.update(sim.drill,machineViews.get('drill').body,elapsed);
    if(sim.activeMachine==='drill'){
      if(Math.abs(sim.drill.machine.speedMps)>.05 || frameEvents.some(event=>event.type==='drill-cuttings'))drillSounds.play('drill-engine');
      if(frameEvents.some(event=>event.type==='drill-cuttings'))drillSounds.play('drill-feed');
      for(const event of frameEvents)if(event.cue)drillSounds.play(event.cue);
    }
    for(const event of frameEvents)if(event.cue)roadSounds.play(event.cue);
    const borerActive=sim.activeMachine==='borer' && sim.mode==='work';
    if(borerHead)borerHead.rotateZ(elapsed * sim.borer.headSpeed * 2);
    if(sim.borer.distanceM>previousBoreDistance){
      muckUntil=now+100;
      if(now>=borerFxAfter){
        effects.burst({x:sim.borer.x,y:sim.borer.y+2,z:sim.borer.z,
          direction:{x:-Math.sin(sim.borer.heading),z:-Math.cos(sim.borer.heading)},strength:1.2,material:'rock'});
        borerFxAfter=now+300;
      }
    }
    const conveying=borerActive && now<muckUntil;
    if(borerDirt){
      borerDirt.visible=conveying;
      if(conveying)beltTime+=elapsed*2;
      borerDirt.children.forEach((clod,i)=>clod.position.set((i%3-1)*.62,.4,((i*1.07+beltTime)%12)-6));
    }
    borerSparks.visible=conveying;
    if(conveying)borerSparks.userData.place(now/1000,{x:sim.borer.x,y:sim.borer.y+2,z:sim.borer.z},
      {x:-Math.sin(sim.borer.heading),z:-Math.cos(sim.borer.heading)},0);
    borerSounds.update(borerActive?sim.borer.headSpeed:0,borerActive && now<muckUntil);
    for(const event of frameEvents)if(event.cue?.startsWith('borer.'))borerSounds.play(event.cue);
    // The simulation can add several cuts per frame. Redraw the lining at most
    // four times a second, and catch the last cut after the machine stops.
    if((sim.tunnels!==drawnTunnels || sim.tunnels.revision!==drawnTunnelRevision) && now>=tunnelUpdateAfter){
      drawnTunnels=sim.tunnels;
      drawnTunnelRevision=sim.tunnels.revision;
      const mouths=drawnTunnels.mouths;
      groundLook.setTunnelMouths(mouths);
      const nextPortalKey=mouths.map(mouth=>[mouth.start.x,mouth.start.y,mouth.start.z,mouth.radius,
        Math.atan2(mouth.start.x-mouth.end.x,mouth.start.z-mouth.end.z)].map(value=>value.toFixed(3)).join(',')).join(';');
      if(nextPortalKey!==portalKey){
        portalKey=nextPortalKey;
        for(const portal of [...portals.children]){portals.remove(portal);disposeScene(portal);}
        for(const mouth of mouths){
          const portal=new THREE.Mesh(tunnelPortalShape(mouth.radius),tunnelPortalSurface());
          portal.name='Tunnel portal';
          portal.position.set(mouth.start.x,mouth.start.y,mouth.start.z);
          // The portal's positive Z points outward, away from the bore.
          portal.rotation.y=Math.atan2(mouth.start.x-mouth.end.x,mouth.start.z-mouth.end.z);
          portal.castShadow=true;portal.receiveShadow=true;portals.add(portal);
        }
      }
      if(drawnTunnels.segments.length){
        if(tunnelLining)createTunnelMesh(drawnTunnels,tunnelLining);
        else {tunnelLining=createTunnelMesh(drawnTunnels);world.add(tunnelLining);}
      } else if(tunnelLining){
        world.remove(tunnelLining);disposeScene(tunnelLining);tunnelLining=null;
      }
      tunnelUpdateAfter=now+250;
    }
    if(tunnelLining?.userData.look){
      const actor=digSandboxMachineState(sim);
      const y=sim.activeMachine==='borer'?actor.y:sim.ground.heightAt(actor.x,actor.z);
      const mouths=drawnTunnels.mouths.map(mouth=>mouth.start)
        .sort((a,b)=>(a.x-actor.x)**2+(a.z-actor.z)**2-(b.x-actor.x)**2-(b.z-actor.z)**2);
      tunnelLining.userData.look.update({car:{x:actor.x,y:y+1,z:actor.z},
        forward:{x:Math.sin(actor.heading||0),z:Math.cos(actor.heading||0)},mouths,headlights:1});
    }
    roadView.update(sim.roadWork, sim.roadMachines.dozer.machine);
    plantView?.update(sim,elapsed,frameEvents);
    wellheadView.update(sim.drill.wellheads,elapsed,sim.drill);
    cuttingsView.update(sim.drill.hole,elapsed,sim.drill.machine.heading);
    if (shownControls !== controls) {
      shownControls = controls;
      controlsPanel.querySelector('.the-dig-control-content').innerHTML = controls.card;
      host.querySelector('.the-dig-hint').textContent = controls.hint;
      host.querySelector('.the-dig-close').textContent = controls.close;
    }
    const active=digSandboxMachineState(sim),definition=machineDefinition(sim.activeMachine==='dumpTruck'?'dumpTruck':sim.activeMachine);
    for(const id of digMachineIds(sim.town)){
      const state=digSandboxMachineState(sim,id),view=machineViews.get(id);
      if(view){view.update({...state,y:id==='borer'?state.y:machineHeight(sim.ground,id,state)},elapsed,id===sim.activeMachine?frameEvents:[]);
        if(id==='borer')poseBorerSlope(view,state);
        view.root.visible=true;}
    }
    roadPose.update({machines:sim.roadMachines,bladeLoad:sim.roadWork.bladeLoad,active:sim.activeMachine,working:digStepControls(sim.activeMachine, sim.mode, sample).controls.working === true,views:machineViews,dt:elapsed});
    const isBorer=sim.activeMachine==='borer';
    const y=isBorer?active.y:machineHeight(sim.ground,sim.activeMachine,active),mode=MODES[sim.cameraIndex]||'chase',wide=sim.activeMachine==='excavator';
    // A standing mast is a flat lattice: seen from straight behind it is one thin line, so the view moves to its side.
    const mastUp=sim.activeMachine==='drill'&&sim.drill.hole?.mastDown===true;
    const toolId=Object.keys(definition.tools??{})[0],target=toolId&&definition.tools[toolId].joint?machineToolPosition(definition,active,toolId):null;
    if(isBorer) updateBorerCamera(camera,active,sim.cameraIndex,sim.ground,elapsed,previousCameraMachine!=='borer',machineViews.get('borer')?.body);
    else updateMachineCamera(camera,definition,{...active,y},mode,{distance:wide?17:13,height:wide?9:6,ahead:wide?4:1,target,
      chaseOrbit:plantCameraOrbit(sim)??(wide?35*Math.PI/180:mastUp?48*Math.PI/180:0),body:mode==='cab'?machineViews.get(sim.activeMachine)?.body??plantView?.body(sim.activeMachine):null,
      seat:ROAD_MACHINE_SEATS[sim.activeMachine]??(sim.activeMachine==='drill'?drillView?.seat(sim.drill):null)});
    previousCameraMachine=sim.activeMachine;
    sun.position.set(active.x+SUN_OFFSET.x,y+SUN_OFFSET.y,active.z+SUN_OFFSET.z);sun.target.position.set(active.x,y,active.z);sun.target.updateMatrixWorld();
    for(const event of frameEvents)if(event.type==='dirt-plume'||event.type==='tip'||event.type==='spill')effects.burst({x:event.x,y:(event.y||0)+.25,z:event.z,
      direction:{x:Math.sin(active.heading||0),z:Math.cos(active.heading||0)},strength:event.type==='dirt-plume'?3.1:2.4,material:event.material});
    if(checkFarMouth && sim.activeMachine==='borer' && active.finished) {
      const dx=Math.sin(active.heading), dz=Math.cos(active.heading);
      camera.position.set(active.x+25*dx,active.y+5,active.z+25*dz);
      camera.lookAt(active.x,active.y+2,active.z);
    }
    if(checkOverview && sim.activeMachine==='borer') {
      const forwardX=Math.sin(active.heading), forwardZ=Math.cos(active.heading);
      camera.position.set(active.x-120*forwardX,active.y+90,active.z-120*forwardZ);
      camera.lookAt(active.x+150*forwardX,active.y+12,active.z+150*forwardZ);
      nearGround.follow(active.x+150*forwardX,active.z+150*forwardZ);
    } else nearGround.follow(active.x,active.z);
    if(groundView.update()) for(const bounds of groundView.changedBounds) {
      const expanded={minX:bounds.minX-2,maxX:bounds.maxX+2,minZ:bounds.minZ-2,maxZ:bounds.maxZ+2};
      nearGround.refreshBounds(expanded); yardFloor.userData.refreshGround(expanded);
    }
    effects.update(elapsed);
    const plantWords = plantYardWords(sim, label);
    const name=sim.activeMachine==='borer'?sim.borer.name:LABELS[sim.activeMachine],load=plantWords?.load ?? (sim.activeMachine==='borer'?`${sim.borer.distanceM.toFixed(1)} m cut.`:sim.roadMachines[sim.activeMachine] ? roadYardWords(sim.activeMachine, sim.roadWork, sim.roadMachines[sim.activeMachine].machine, label).load : sim.activeMachine==='drill'?drillDepthWords(sim.drill.hole) : sim.activeMachine==='trencher'?`${sim.trencher.cutVolumeM3.toFixed(1)} m³ cut · ${sim.trencher.ridgeLooseVolumeM3.toFixed(1)} m³ in the ridge`:
      sim.activeMachine==='excavator'?`${Object.values(sim.haul.machines.excavator.load).reduce((a,b)=>a+b,0).toFixed(1)} m³ in bucket · ${Object.values(sim.haul.machines.dumpTruck.load).reduce((a,b)=>a+b,0).toFixed(1)} m³ in truck`:
      `${Object.values(sim.haul.machines.dumpTruck.load).reduce((a,b)=>a+b,0).toFixed(1)} m³ in truck`);
    host.querySelector('.the-dig-machine').textContent=`${name.toUpperCase()} · ${sim.mode.toUpperCase()} MODE`;
    host.querySelector('.the-dig-load').textContent=load;
    dial.hidden=sim.activeMachine!=='borer';
    const b=sim.borer;
    const surveyActor=sim.activeMachine==='borer' ? b : active;
    const canSurvey=sim.activeMachine!=='borer' || !b.started;
    const key=canSurvey ? [sim.activeMachine,surveyActor.x.toFixed(1),surveyActor.z.toFixed(1),
      sim.activeMachine==='borer' ? surveyActor.y.toFixed(1) : '',surveyActor.heading.toFixed(3)].join(':') : '';
    const positionChanged=key!==surveyKey || (canSurvey && sim.ground.revision!==surveyPositionRevision &&
      sim.ground.changedAlongSince(surveyPositionRevision, surveyActor, 0));
    if (positionChanged) surveyPosition=canSurvey ? digBoreSurveyPosition(sim) : null;
    surveyPositionRevision=sim.ground.revision;
    const previousSurvey=surveyLine;
    surveyLine=surveyCache(sim.ground,surveyPosition,key);
    if (key!==surveyKey || previousSurvey!==surveyLine) sendButton.dataset.offerKey='';
    surveyKey=key;
    const displayedSurvey=displayedBorerSurvey(sim,surveyLine);
    surveyPanel.hidden=!displayedSurvey;
    // Face and ground checks run only when the displayed survey or eligibility changes.
    const offerKey=[surveyKey,sim.boreOrders.length,sim.apprenticeTown.apprenticeships.length].join(':');
    if (offerKey !== sendButton.dataset.offerKey) {
      sendButton.dataset.offerKey=offerKey;sendOffered=canSendBorer(sim,surveyLine);
    }
    sendButton.hidden=!sendOffered;
    if (sendOffered) {
      const sendAction = `Send ${sim.apprenticeTown.people[0].name}${sim.boreOrders.some(order => order.status !== 'finished') ? ' here next' : ''}`;
      syncBoreButton(sendButton, sendHint, sendAction, controls.bindingName('machine-send'));
    } else sendHint.hidden = true;
    const board=boreBoard(sim), boardWords=board.map(boreBoardWords);
    borePanel.hidden=boardWords.length===0;
    boreWords.textContent=boardWords.length ? `Bore board. ${boardWords.join(' ')}` : '';
    const workingBore=board.find(row=>row.active);
    visitButton.hidden=!workingBore;
    if(workingBore)visitButton.textContent=`Go and see bore ${workingBore.id.replace(/^bore-/, '')}.`;
    leverButton.hidden=!workingBore || sim.activeMachine!=='borer';
    const leverAction = sim.borePlayerAtLever ? 'Hand back the lever' : 'Take the lever';
    syncBoreButton(leverButton, leverHint, leverAction, controls.bindingName('machine-lever'), '.');
    watchingPanel.hidden=sim.activeMachine!=='borer';
    if (!watchingPanel.hidden) watchingPanel.textContent=borerWatchingWords(sim).join(' ');
    if(!surveyPanel.hidden) updateBorerSurvey(surveyPanel,surveyDisplayCache,displayedSurvey,{...b,daylightMessage:sim.daylightMessage || (b.finished ? sim.borerDaylightMessage : '')});
    const headSpeed=sim.mode==='work'?sim.borer.headSpeed:0;
    dial.querySelector('meter').value=sim.borer.lever || 0;
    dial.querySelector('line').setAttribute('transform',`rotate(${headSpeed*180} 40 40)`);
    dial.querySelector('svg').setAttribute('aria-label',`Head speed ${Math.round(headSpeed*100)} percent.`);
    const machineNotice=frameEvents.find(event=>event.type==='machine-message');
    if(machineNotice){shownMessage=machineNotice.message;messageUntil=now+4000;}
    const boreNotice=frameEvents.find(event=>event.type==='bore-call'||event.type==='bore-daylight');
    if(boreNotice){shownMessage=boreNotice.message;messageUntil=now+8000;}
    let instruction;
    if(now<messageUntil)instruction=shownMessage === LOADER_PUSH_HINT ? controls.push : shownMessage;
    else if(plantWords)instruction=plantWords.hint;
    else if(sim.activeMachine==='excavator'){
      const tip=machineToolPosition(machineDefinition('excavator'),digSandboxMachineState(sim,'excavator'),'bucket');
      const full=Object.values(sim.haul.machines.excavator.load).reduce((a,b)=>a+b,0)>=machineDefinition('excavator').tools.bucket.capacityM3-.01;
      instruction = full ? `The bucket is full. Use ${label('unload')} over the truck bed to load it.` :
        tip && tip.y > sim.ground.heightAt(tip.x, tip.z) + .05 ? 'Lower the boom until the bucket touches the ground.' :
        `The bucket is on the ground. Hold ${label('work')} to dig.`;
    } else if (sim.activeMachine === 'borer' && sim.activeBoreId && sim.boreOrders.some(order => order.id === sim.activeBoreId && order.status !== 'finished'))
      instruction = sim.borePlayerAtLever ? `You have the lever. Use ${label('machine-lever')} to hand it back.` :
        `Pim is cutting. Use ${label('machine-lever')} to take the lever.`;
    else if (sim.activeMachine === 'borer') instruction = sim.mode === 'drive' ?
      `Drive to the rock. Use ${label('machine-mode-toggle')} to start work.` :
      `Use ${label('driveForward')} to push the lever forward and ${label('driveBack')} to pull it back. Keep the head turning.`;
    else if (sim.activeMachine === 'drill') instruction = sim.drill.hole?.jammed ?
      `The bit is jammed. Hold ${label('drillReverse')} to back it out.` : sim.drill.hole?.struckWater ?
        `Water reached. Use ${label('machine-mode-toggle')} to lay the mast down before driving on.` :
        `Drive to a spot. Use ${label('machine-mode-toggle')} to stand the mast up. Hold ${label('work')} to drill. Add ${label('drillFast')} for a harder feed. Hold ${label('drillReverse')} to reverse.`;
    else if (sim.roadMachines[sim.activeMachine])
      instruction = roadYardWords(sim.activeMachine, sim.roadWork, sim.roadMachines[sim.activeMachine].machine, label).hint;
    else instruction = sim.activeMachine === 'dumpTruck' ?
      `Park the truck. Use ${label('machine-mode-toggle')}, then hold ${label('work')} to tip the load.` :
      `Use ${label('machine-mode-toggle')}, then hold ${label('work')} to lower the chain and cut a ditch while you drive.`;
    const prompt = finishControlInstructions(instruction);
    if (message.textContent !== prompt) message.textContent = prompt;
    renderer.render(scene,camera);
    // Read immediately after drawing, before the browser clears the drawing buffer.
    if(sampleCentre) {
    const gl=renderer.getContext(), pixels=new Uint8Array(4), samples=[];
    for(const [dx,dy] of [[0,0],[-.08,0],[.08,0],[0,-.08],[0,.08]]) {
      gl.readPixels(Math.floor(gl.drawingBufferWidth*(.5+dx)),Math.floor(gl.drawingBufferHeight*(.5+dy)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      samples.push(Array.from(pixels));
    }
    camera.userData.centrePixels=samples; sampleCentre=false;
    }
    scheduleFrame();
  }
  const result={stop,get simulation(){return sim;},host,
    requestCentreSample(){sampleCentre=true;},
    setCheckOverview(value){checkOverview=!!value;},
    setCheckFarMouth(value){checkFarMouth=!!value;},
    teachBorerForCheck(){sim=teachBorerForCheck(sim);},
    get viewForCheck(){return {camera,scene,world,renderer,three:THREE,groundObjects:[nearGround.mesh,yardFloor,editedGroup],groundRay:(origin,direction,far=Infinity)=>{
      world.updateMatrixWorld(true);
      const ray=new THREE.Raycaster(new THREE.Vector3(origin.x,origin.y,origin.z),
        new THREE.Vector3(direction.x,direction.y,direction.z).normalize(),0,far);
      // Raycaster cannot see the shader's mouth discard; apply the same capsule test.
      const mouths=drawnTunnels.mouths;
      const hit=ray.intersectObjects([nearGround.mesh,yardFloor,...editedGroup.children],false).find(({point})=>!mouths.some(mouth=>{
        const start=new THREE.Vector3(mouth.start.x,mouth.start.y,mouth.start.z);
        const axis=new THREE.Vector3(mouth.end.x,mouth.end.y,mouth.end.z).sub(start);
        const t=THREE.MathUtils.clamp(point.clone().sub(start).dot(axis)/Math.max(axis.lengthSq(),1e-8),0,1);
        return point.distanceToSquared(start.addScaledVector(axis,t)) < mouth.radius ** 2;
      }));
      return hit ? {x:hit.point.x,y:hit.point.y,z:hit.point.z,distance:hit.distance,mesh:hit.object.name} : null;
    },surfaceHeight:(x,z)=>scablandsSurfaceHeightAt(x,z,sim.ground),readyToWork:Math.hypot(sim.borer.x-createDigBorer(sim.ground).x,sim.borer.z-createDigBorer(sim.ground).z)>=31 && borerHasFace(sim.ground,sim.borer,sim.borer.heading),pixels:camera.userData.centrePixels,ground:nearGround,machine:machineViews.get('borer')?.body,lining:tunnelLining,portals};}};
  host.digForCheck=result;
  return result;
}
