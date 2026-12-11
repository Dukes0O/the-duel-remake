import {promptControlOptions} from './controls-help.js';
import {scablandsActorFeet, scablandsActorHeightAt, scablandsSurfaceHeightAt} from './world/scablands-ground.js';
import {night1Carry, night1CarPot} from './world/night-1-presentation.js';
import {heldFootItem} from './onfoot-weapons.js';
import {createNight1WorldCarry} from './first-person-night-1.js';
import {mesaCamera} from './world/day-3-mesa-look.js';
import {forgePlan} from './world/forge-look.js';
import {solidsNear} from './world/scablands-solids.js';
import {speedKph} from './speed-format.js';
import { rampChaseCamera } from './deep/deep-journey.js'; // DEEP-RAMP-2
import {isSummitAttack} from './summit-attack.js';
import {createDeepView,deepPresentation} from './deep/deep-ui.js';
import {createUnderwaterScene} from './deep/underwater-scene.js';
import {applySaltStormFog} from './world/the-whites-scene.js';
import {LIGHTS_ID, lightsWeather} from './world/open/content/lights-on-the-whites-places.js';
import {dustNightOf, applyDustNightFog} from './world/dust-night-look.js'; // SHIPS-DECKS: the night storm, view only
import {createSirenaScene} from './deep/sirena-view.js'; // DEEP-SIRENA-VIEW: the story drawn in the dive
import {createWaterline} from './deep/waterline.js';
import {createHeliView} from './heli/heli-scene.js';
import {createWildlifeView} from './wildlife-view.js'; // WILD-VIEW: animals beside the road and from the air
// MAP-VIEW: signs, corner names and the Table (drawing only).
import {createMapWorldView} from './heli/pilot-map-world.js';
import {createSkiView} from './ski/ski-view.js'; // SKI-VIEW: the ski zone, drawn in a scene of its own
import {createBurntLook} from './burnt-look.js';
import {createTrackKits,trackKitsOf} from './track-kits.js';
import {snowmenEnabled,snowmanPlacements} from './snowmen.js';
import {createSnowmenView} from './snowmen-view.js';
import {createSummitAvalancheView,summitAvalancheShake} from './summit-avalanche-view.js';
import {crossingJolt} from './wildlife-crossing.js';
import {snowWorldEnabled,snowWorldPlacements,SNOW_KIT_IDS,snowWorldOf,winterLightingSettings} from './snow-world.js';
import {createCombatScene} from './combat-scene.js';
import {createCombatEffects} from './combat-effects.js';
import {createFirstPersonGear, loadFootTool} from './first-person-gear.js';
import * as THREE from 'three';
import {createBopCord} from './bop-view.js';
import {directionalCameraPose} from './camera-views.js';
import {drawRoadDirt} from './paint-finish-look.js';
import {roomCameraFor} from './world/open/building-view.js';
import {DRIVE as DUST_GROUNDS} from './world/scablands-regions.js';
import {onFootCameraPose, projectOnFootAim} from './onfoot-camera.js';
import {homeCameraPose, homeBuildCameraPose, stepHomeLift} from './world/open/home-camera.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {hiddenRoadPresentation,hiddenRoadDrivingCamera} from './hidden-road-ui.js';
import { CARS, DRIVE } from './config.js';
import { createVehicle, updateVehicleDamage, updateNpcVehicleDamage, combatVehicleWear } from './vehicles.js';
import { buildEnvironment, worldAtExtended, disposeTree } from './world.js';
import { createTerrainPreload } from './terrain-preload.js';
import { addSign } from './world-props.js'; // DRIVE-LESSONS-VIEW-2: the ice sign is the road's own sign board
import { createDrivingEffects } from './effects.js';
import { createExplosion } from './explosion.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createChickens } from './chickens.js';
import { createVehicleAssets } from './vehicle-assets.js';
import { createVehicleLoadGate } from './vehicle-load-gate.js';
import { updateDriver } from './driver.js';
import { createAmbientShading } from './ambient-shading.js';
import { styleGhostVehicle } from './ghost-vehicle.js';
import { renderedGroundHeight } from './rendered-ground.js';
import { constrainTunnelCamera, constrainScablandsCamera, raiseScablandsCamera, clearCameraSightline, selectCameraAim, scablandsLandingCamera, raiseCameraOutOfSolids, inNarrowBore, narrowBoreChase, stepNarrowBore } from './camera-clearance.js';
import {FAR_CAMERA_RISE} from './world/far-side/far-side-join.js';
import {activeTalkStep} from './world/jobs/steps/talk.js';
import {cabinetGoUp} from './world/open/parts/arcade.js';
import {createTalkSpeakerLookup, mountTalkView, talkCameraPose, talkRoomPose} from './story/talk-view.js';
import { facingChaseView, machineLift, easeMachineLift, machineLookBlend, forgeHoldView, townEndingView, townEveningAmount, openEveningAmount, stepEveningAmount, night2LightBlend } from './world-job-camera.js';
import { brandThiefPose } from './world/jobs/brand-rule.js';
import { createVehicleAttachmentRegistry,createRoadRoofOwner } from './vehicle-attachments.js';
import {createYetiAssets,createYetiView} from './yeti-view.js';
import { createRenderQuality } from './render-quality.js';
import { createAdaptiveResolution } from './adaptive-resolution.js';
import { renderMainView } from './scene-presentation.js';
import { createSceneLighting } from './scene-lighting.js';
import { animateScene, syncScene } from './scene-systems.js';
import {createEmberPot} from './world/ember-pot.js';
import {createRidingLoads, createWindscreenSplash, windscreenSplashFor} from './world/open/looks/trade-loads-look.js';
import {setSaltFlatsHeatEnabled} from './arena/venues/salt-flats.js';
import { environmentKey } from './environment-key.js';
import { createRenderWarmup, compileWarmupPipeline, compileWarmupScene, compileWarmupLighting, guardLightingWarmup, isRenderWarmupEnabled, preparationKey } from './render-warmup.js';
import { placeGroundedVehicle, placeWorldJobVehicle, vehicleGroundPoint, vehicleGroundSlope, boreGroundSlope, applyVehicleTerrainPose as applyPhysicalVehicleTerrainPose } from './vehicle-grounding.js';
import { createFrameMetrics } from './frame-metrics.js';
import { createRearView } from './rear-view.js';
import { createRoadsideDebris } from './roadside-debris.js';
import {createFuelRunView} from './arena/modes/fuel-run-view.js';
import {createBountyHuntView} from './arena/modes/bounty-hunt-view.js';
import {createAmbushAlleyView} from './arena/modes/ambush-alley-view.js';
import {createBowlView} from './bowl/bowl-view.js';
import {createBowlReplayView} from './bowl/bowl-replay-view.js';
import {createBowlFireworksView} from './bowl/bowl-fireworks.js';
import {bowlCameraKey,bowlRexFallFrame,bowlSolidTop,createBowlCamera,createSightCamera,stepBowlCamera,stepSightCamera} from './bowl/bowl-camera.js';
import { updateArenaTells, updateArenaMarkers } from './arena/arena-tell-view.js';
import { ARENA_FEEL } from './arena/arena-brains.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createWorkVehicleView} from './vehicles/view/work-vehicle-view.js'; // TOWN-VEHICLES
import {createTankerModel} from './arena/tanker-model.js';
import {trackSnapshotPose, SNAPSHOT_FOV, buildTrackDossier} from './track-analysis.js';
import {referenceLap} from './reference-laps.js';
import {telemetryRoute} from './lap-telemetry.js';
import {coachAllowed,coachRaceContext,buildCoachMarkers} from './coach-markers.js';
import {createRainView} from './render/rain-view.js';

const markerWorld = new THREE.Vector3();
const markerView = new THREE.Vector3();
const DUST_STORM_FOG = new THREE.Color(0x8a6a48);

// Read-only projection for HUD markers. The positions come from rendered cars,
// so slides, jumps and camera modes all use the same pose as the main view.
// In a full Grand Prix field, a car far from the camera stops casting a shadow:
// nobody sees it, and eight detailed cars would otherwise double the draw calls.
const FIELD_SHADOW_RANGE=140;
function setCarShadows(mesh,on){
  if(mesh.userData.shadowsOn===on)return;
  mesh.userData.shadowsOn=on;
  mesh.traverse(object=>{if(object.isMesh){object.userData.castsShadow??=object.castShadow;object.castShadow=on&&object.userData.castsShadow;}});
}
function projectWorldMarker(camera, point, index = 0, forGuide = false) {
  markerView.copy(point).applyMatrix4(camera.matrixWorldInverse);
  const ndc = point.project(camera);
  const x = (ndc.x + 1) * .5, y = (1 - ndc.y) * .5;
  const projected = {index, x: Number.isFinite(x) ? THREE.MathUtils.clamp(x, 0, 1) : .5,
    y: Number.isFinite(y) ? THREE.MathUtils.clamp(y, 0, 1) : .5,
    visible: markerView.z < 0 && ndc.z >= -1 && ndc.z <= 1 && x >= 0 && x <= 1 && y >= 0 && y <= 1};
  if (!forGuide) return projected;
  const behind = markerView.z >= 0;
  // Behind the camera, use its local left/right and keep the cue level.
  const guideX = behind ? .5 + Math.sign(markerView.x) * .5 : x;
  return {...projected, behind, guideX: Number.isFinite(guideX) ? guideX : projected.x,
    guideY: !behind && Number.isFinite(y) ? y : .5};
}

export function projectVehicleMarkers(camera, vehicles, height = 2) {
  camera.updateWorldMatrix(true, false);
  const markers = [];
  for (let index = 0; index < vehicles.length; index++) {
    const vehicle = vehicles[index];
    if (!vehicle?.visible) {
      markers.push({index, x: 0.5, y: 0.5, visible: false});
      continue;
    }
    vehicle.updateWorldMatrix(true, false);
    vehicle.getWorldPosition(markerWorld);
    markerWorld.y += height;
    markers.push(projectWorldMarker(camera, markerWorld, index));
  }
  return markers;
}

export function detachRetiredVehicleVisuals(object, combatScene, vehicleAttachments) {
  combatScene.detachVehicle(object);
  vehicleAttachments.detachVehicle(object);
}

export function terrainBounceAmplitude(roughness, speedMph) {
  return roughness * Math.min(1, Math.abs(speedMph) / 18);
}

export function crashRollVisual(actor) {
  return Number.isFinite(actor?.wrecked?.roll) ? actor.wrecked.roll : 0;
}

export function installCrashPresentationEvents({duel, enabled, effects,
  getCourse}) {
  if (!enabled) return () => {};
  return duel.onChange((state, event) => {
    const smash = event.vehicleSmash;
    if (!smash) return;
    const actor = smash.actor, course = getCourse();
    const ground = actor && Number.isFinite(actor.s) &&
      Number.isFinite(actor.lateral) && course?.groundAt(actor.s, actor.lateral);
    effects?.recordVehicleSmash(smash,
      {enabled: true, y: (ground?.y || 0) + .8, atTime: state.stageTimeSec});
  });
}

// This layer only reads simulation state. Asset replacement never changes race rules.
export function constrainMountainCamera(course,position,distance){
  if(!course.def.ridgeLandform)return position;
  const near=course.nearest(position.x,position.z,distance);
  const ground=renderedGroundHeight(course,{x:position.x,z:position.z,s:near.s,off:near.lateral},{requireSurface:true});
  if(!Number.isFinite(ground))throw Error('Mountain camera has no rendered terrain.');
  position.y=Math.max(position.y,ground+.7);
  return position;
}

import {carFightEnabled} from './fight-stop.js';
import {createFightImpactView} from './fight-impact-view.js';

export function attachRenderer(host, app) {
  const rendererAttachedAt=performance.now();let firstPresentation=true;
  let disposed=false,raf,sceneRevision=0,warmupTicket=null,warmupKey=null,readinessClaimed=false;
  const frameMetrics=createFrameMetrics();
  const adaptiveResolution=createAdaptiveResolution();
  let metricRevision=-1,metricEnvironment=null,metricQuality=null,metricRatio=null,metricMenu=null,metricCamera=null,metricFootCamera=null,metricMood=null,metricInspection=null,metricCar=null;
  function resetFrameMetrics(){
    frameMetrics.reset();
    // Clear stale readings on a real configuration change, not every frame.
    for(const key of ['frameSamples','frameWindowMs','frameMsP50','frameMsP95','frameMsMax','frameJankCount','cpuRenderMsP50','cpuRenderMsP95','cpuRenderMsMax','fps'])host.dataset[key]='0';
  }
  // High uses SMAA; Performance keeps its original unsmoothed edge treatment.
  // Canvas MSAA would add a new full-scene cost on the direct rendering path.
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const warmupRequested=isRenderWarmupEnabled(window.location.search),parallelShaderCompile=renderer.extensions.has('KHR_parallel_shader_compile');
  const warmup=warmupRequested&&parallelShaderCompile?createRenderWarmup():null,readinessOwner={};
  host.dataset.parallelShaderCompile=String(parallelShaderCompile);host.dataset.warmupSubmitMs='0';host.dataset.warmupWaitMs='0';
  host.dataset.warmupStatus=warmupRequested?parallelShaderCompile?'idle':'unsupported-fallback':'off';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const daceMarker = document.createElement('span');
  daceMarker.className = 'night-2-dace-marker';
  daceMarker.textContent = 'Dace';
  daceMarker.hidden = true;
  host.replaceChildren(renderer.domElement, daceMarker);
  renderer.domElement.setAttribute('aria-label', 'The Duel three-dimensional racing scene');
  const fightView = createFightImpactView(host, renderer);
  const scene = new THREE.Scene();
  let talkView, heldWorldSeconds, litChapter, litCut = null, chapterNightShare = 0;
  const talkHead = new THREE.Vector3(), talkProjection = new THREE.Vector3(), daceProjection = new THREE.Vector3();
  const findTalkSpeaker = createTalkSpeakerLookup(scene);
  function speakerHead(step, speaker, now) {
    if (!speaker) return null;
    const person = findTalkSpeaker(speaker, now);
    if (person) return person.getWorldPosition(talkHead);
    // Jobs using existing figures can author the head's world point until
    // the rigged figure supplies its animated story-bubble anchor.
    const fixed = step.anchors?.[speaker];
    return fixed ? talkHead.set(fixed.x, fixed.y, fixed.z) : null;
  }
  const coachView = new THREE.Group();coachView.name = 'Coach braking and apex guides';
  scene.add(coachView);
  const driveLessonView=new THREE.Group();driveLessonView.name='Driving lesson cones and red board';scene.add(driveLessonView);
  let driveLessonPlan=null;
  function updateDriveLesson(next,state){
    const run=app.duel.drivingLesson;
    const visible=!!next&&!!run&&run.ownerId===app.player?.id&&state.playerId===run.ownerId&&run.state===state&&
      app.drivingLessonsAvailable?.()===true;
    driveLessonView.visible=visible;
    if(!visible){
      if(driveLessonPlan){for(const child of [...driveLessonView.children]){driveLessonView.remove(child);disposeTree(child);}driveLessonPlan=null;sceneRevision++;}
      return;
    }
    if(driveLessonPlan!==run.plan){
      for(const child of [...driveLessonView.children]){driveLessonView.remove(child);disposeTree(child);}
      driveLessonPlan=run.plan;
      const ground=point=>{
        const actual=next.groundAt(point.s,point.lateral);
        return Math.max(actual.y,renderedGroundHeight(next,{x:point.x,z:point.z,s:point.s,off:point.lateral},{requireSurface:true})??actual.y)+.025;
      };
      for(const cone of run.plan.instructor.cones){
        const group=new THREE.Group();group.name='Lesson cone '+cone.id;group.userData.coneId=cone.id;
        const base=new THREE.Mesh(new THREE.BoxGeometry(.8,.08,.8),new THREE.MeshStandardMaterial({color:0x292525,roughness:.9}));base.position.y=.04;
        // DRIVE-LESSONS-VIEW-2: the snow lesson's first cone is the snow cone, drawn pale blue so it is not mistaken for the red dry board.
        const body=new THREE.Mesh(new THREE.ConeGeometry(.29,.8,12),new THREE.MeshStandardMaterial({color:run.lesson.id==='snow'&&cone.id===1?0x8fd0f0:0xf68d32,roughness:.8}));body.position.y=.46;
        const stripe=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,.13,12),new THREE.MeshStandardMaterial({color:0xfff0d9,roughness:.8}));stripe.position.y=.48;
        group.add(base,body,stripe);group.position.set(cone.x,ground(cone),cone.z);driveLessonView.add(group);
      }
      // The red board is lesson 1's late-braking board and lesson 4's dry board; lessons 2 and 3 have none (DRIVE-LESSONS-VIEW-2).
      const dir=run.plan.corner.dir,s=run.plan.instructor.redBoardS;
      if(Number.isFinite(s)&&['corner','snow'].includes(run.lesson.id)){
      const lateral=-dir*(next.roadHalfWidthAt(s)+1.2),point={...next.groundAt(s,lateral),s,lateral};
      const board=new THREE.Group();board.name=run.lesson.id==='snow'?'Lesson dry-road red board':'Lesson late-braking red board';board.userData.redBoard=true;
      const post=new THREE.Mesh(new THREE.BoxGeometry(.1,1.8,.1),new THREE.MeshStandardMaterial({color:0xddddcc}));post.position.y=.9;
      const face=new THREE.Mesh(new THREE.BoxGeometry(1.4,.65,.1),new THREE.MeshStandardMaterial({color:0xc42c29,roughness:.7}));face.position.y=1.45;
      board.add(post,face);board.position.set(point.x,ground(point),point.z);board.rotation.y=next.at(s).heading;driveLessonView.add(board);
      }
      // Surface paint follows the native plan. It has no collision or simulation hooks.
      const paint = (name, quads) => {
        const positions=[],colors=[];
        for(const [s0,s1,l0,l1,color,shift=0] of quads){
          const tint=new THREE.Color(color);
          const points=[[s0,l0],[s1,l0],[s1,l1],[s0,l1]].map(([s,lateral])=>{
            lateral+=s===s1?shift:0;const p={...next.groundAt(s,lateral),s,lateral};return [p.x,ground(p)+.045,p.z];
          });
          for(const i of [0,1,2,0,2,3]){positions.push(...points[i]);colors.push(tint.r,tint.g,tint.b);}
        }
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
        const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
        mesh.name=name;mesh.renderOrder=3;driveLessonView.add(mesh);return mesh;
      };
      const ribbon=[],zones=[],plan=run.plan.instructor.plan;
      for(let i=0;i<plan.length-2;i+=2){
        const p=plan[i],q=plan[i+2],color={accelerate:0x40dd87,coast:0xfff8e5,brake:0xff5146}[p.action];
        // Each pair uses its own lateral endpoints to follow the planned line.
        const meshQuad=[p.s,q.s,p.lateral-.34,p.lateral+.34,color,q.lateral-p.lateral];
        ribbon.push(meshQuad);
      }
      paint('Lesson painted line',ribbon).userData.lessonLine=true;
      for(const c of run.plan.instructor.corners){
        if(c.kind==='flat')continue;
        const zone=c.brakeZone??{s0:c.turnInS-15,s1:c.turnInS+5};
        for(let s=zone.s0;s<zone.s1;s+=2){
          const end=Math.min(s+2,zone.s1),half=next.roadHalfWidthAt(s)-.2;
          for(let l=-half;l<half;l+=1){
            const edge=Math.abs(l)>half-1.5||s<zone.s0+2||end>=zone.s1;
            if(edge)zones.push([s,end,l,Math.min(half,l+1),c.kind==='lift'?0xf2ce52:Math.floor((s-zone.s0)/2)%2?0xfff5e7:0xf2554c]);
          }
        }
        if(c.kind==='brake'){
          const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
          const ctx=canvas.getContext('2d');ctx.fillStyle='#fff3d9';ctx.font='bold 95px sans-serif';ctx.textAlign='center';ctx.fillText(String(speedKph(c.targetMph)),128,100);
          const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
          const at=zone.s1+4,lateral=next.roadHalfWidthAt(at)-2;
          // Conform the lettering to slope and camber, just like the box. A flat
          // plane can disappear into the road on a steep Panorama approach.
          const corners=[[at-2,lateral-1.7],[at+2,lateral-1.7],[at+2,lateral+1.7],[at-2,lateral+1.7]];
          const positions=corners.flatMap(([s,lateral])=>{
            const point={...next.groundAt(s,lateral),s,lateral};return [point.x,ground(point)+.1,point.z];
          });
          const geometry=new THREE.BufferGeometry();
          geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
          // Positive lateral is screen-left from behind; the text's top is ahead.
          geometry.setAttribute('uv',new THREE.Float32BufferAttribute([1,0,1,1,0,1,0,0],2));
          geometry.setIndex([0,1,2,0,2,3]);
          const label=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}));
          label.renderOrder=4;label.name='Lesson road target '+c.name;driveLessonView.add(label);
        }
      }
      paint('Lesson brake and lift boxes',zones);
      // Lesson 4: an opaque sign on the inside verge, clear of the course's outside braking boards.
      const ice=run.lesson.id==='snow'?run.plan.instructor.ice?.[0]:null;
      if(ice){
        const at=ice.s0-30,side=Math.sign(dir)||1,lateral=side*(next.roadHalfWidthAt(at)+2.8),here=next.groundAt(at,lateral),ahead=next.groundAt(at+2,lateral); // the board's face looks back down the road, at the driver
        const sign=addSign(driveLessonView,{top:'WATCH FOR',bottom:'ICE',bg:'#25433d',x:here.x,y:ground({...here,s:at,lateral}),z:here.z,
          heading:Math.atan2(here.x-ahead.x,here.z-ahead.z),posts:[-1.8,1.8].map(localX=>({halfX:.065,halfZ:.08,localX,y:ground({...here,s:at,lateral})-.05,height:4.3}))});
        sign.name='Lesson ice sign';sign.userData.iceSign=true;sign.scale.setScalar(.7);
      }
      sceneRevision++;
    }
    for(const child of driveLessonView.children){
      if(child.userData.lessonLine){child.visible=['follow','your-turn'].includes(run.lesson.stage);continue;}
      if(child.userData.redBoard)child.visible=run.watchClip==='late';
      else if(child.userData.iceSign)continue;
      else if(child.userData.coneId!==undefined)child.rotation.z=run.lesson.attempt?.tipped.includes(child.userData.coneId)?Math.PI*.5:0;
    }
  }
  let coachCourse = null, coachReference = null;
  function updateCoach(next, state) {
    const context = coachRaceContext(app,next,state);
    coachView.visible = !!next && next.closed !== false && coachAllowed(context);
    if (!coachView.visible) return;
    const route = telemetryRoute(next.def.id, state.seed), reference = referenceLap(next.def.id, route);
    if (coachCourse === next && coachReference === reference) return;
    for (const child of [...coachView.children]) {coachView.remove(child);disposeTree(child);}
    coachCourse = next;coachReference = reference;
    if (!reference) {coachView.visible = false;return;}
    let dossier;
    try {dossier = buildTrackDossier(next, {route,reference});}
    catch {coachView.visible = false;return;} // Never display stale reference geometry.
    for (const marker of buildCoachMarkers(next, dossier, context)) {
      const brake = new THREE.Mesh(new THREE.RingGeometry(.7,1.1,16),
        new THREE.MeshBasicMaterial({color:0xffcc66,transparent:true,opacity:.65,depthWrite:false,side:THREE.DoubleSide}));
      brake.rotation.x = -Math.PI / 2;brake.position.set(marker.brake.x,marker.brake.y,marker.brake.z);
      brake.name = 'Coach brake: ' + marker.id;
      const geometry = new THREE.BufferGeometry().setFromPoints(marker.line.map(point => new THREE.Vector3(point.x,point.y,point.z)));
      const apex = new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0x99d6dc,transparent:true,opacity:.28,depthWrite:false}));
      apex.name = 'Coach apex: ' + marker.id;coachView.add(brake,apex);
    }
    sceneRevision++;
  }

  const arenaMarkers = new THREE.Group();
  arenaMarkers.name = 'Arena floor markers';
  scene.add(arenaMarkers);
  const camera = new THREE.PerspectiveCamera(54, host.clientWidth / host.clientHeight, .15, 2400);
  const composer=new EffectComposer(renderer);
  composer.addPass(Object.assign(new RenderPass(scene,camera),{name:'Scene and shadows'}));
  const ambientShading=createAmbientShading(scene,camera);ambientShading.name='Contact shading';composer.addPass(ambientShading);
  const bloom=new UnrealBloomPass(new THREE.Vector2(host.clientWidth,host.clientHeight),.20,.55,1.9);
  bloom.name='Bloom';composer.addPass(bloom);composer.addPass(Object.assign(new OutputPass(),{name:'Tone and colour'}));
  const lighting=createSceneLighting({scene,renderer,bloom,host,useTrialLight:()=>(app._switches?.()??app.duel.featureFlags).enabled('scablands-realism')});
  const deepView=createDeepView({renderer,createUnderwaterScene,createWaterline,createAmbientShading,createExtras:createSirenaScene,
    createPipeline(privateScene,privateCamera,ambient,high){
      const privateComposer=new EffectComposer(renderer);
      privateComposer.addPass(new RenderPass(privateScene,privateCamera));
      privateComposer.addPass(ambient);
      if(high)privateComposer.addPass(new UnrealBloomPass(new THREE.Vector2(host.clientWidth,host.clientHeight),.20,.55,1.9));
      privateComposer.addPass(new OutputPass());
      return {setSize:(width,height)=>{privateComposer.setPixelRatio(renderer.getPixelRatio());privateComposer.setSize(width,height);},
        render:()=>renderMainView(renderer,privateComposer,high),
        dispose(){privateComposer.passes.forEach(pass=>{if(pass!==ambient)pass.dispose?.();});privateComposer.dispose();}};
    }});
  const stopDeepEvents=app.duel.onChange((_state,event)=>{if(event.menu||event.stageLoaded!=null||event.arenaLoaded!=null||event.deepExited)deepView.reset();if(event.deepRaised)deepView.raised(event.deepRaised.find);});
  let deepRevision=deepView.revision;

  // The helicopter's group joins the scene before the lighting roots are
  // taken, so a world rebuild never removes it.
  const heliView=createHeliView({THREE,scene});
  // WILD-VIEW: the animals, a group of their own beside the cars; with the switch off nothing is drawn and nothing loads.
  const wildlifeView=createWildlifeView({scene,host,onHit:(strength,size,options)=>app.audio?.animalHit?.(strength,size,options)});let wildlifeRevision=0;
  // MAP-VIEW: the pilot's map in the world; its ground heights come from the course last loaded.
  const mapWorld=createMapWorldView({THREE,scene,groundHeight:(x,z)=>app.heliGroundHeight(x,z),
    roadHeading:(x,z)=>course?.nearest?.(x,z)?.heading??0});
  // H2 Fire: a burnt course's look (docs/HELI_FIRE.md 8.4), drawing only.
  const burntLook=createBurntLook({THREE,scene});
  // FAR-RAIN: rain in a region that has it, drawing only (src/render/rain-view.js). Nothing is drawn or loaded until then.
  const farRain=createRainView({scene});
  const quality=createRenderQuality({renderer,composer,ambientShading,sun:lighting.sun,host});
  const rearView=createRearView({renderer,scene,host});
  let course, world, loadedCar, loadedRivalCar, loadedRivalPaint, player, rival, chickens, ghost, ghostStyle, worldKey;
  const extraOpponents = [];
  const worldJobVehicles = [];
  const worldJobCrate = new THREE.Group();
  const crateWood = new THREE.MeshStandardMaterial({color:0x8b6238, roughness:.86});
  const crateIron = new THREE.MeshStandardMaterial({color:0x4a463c, roughness:.68, metalness:.42});
  const crateBody = new THREE.Mesh(new THREE.BoxGeometry(1.25,.8,1), crateWood);
  crateBody.position.y=.45;worldJobCrate.add(crateBody);
  for(const x of [-.48,.48]){
    const band=new THREE.Mesh(new THREE.BoxGeometry(.12,.88,1.04),crateIron);
    band.position.set(x,.45,0);worldJobCrate.add(band);
  }
  worldJobCrate.visible=false;scene.add(worldJobCrate);
  const lightingRoots = new Set(scene.children.filter(object => object !== arenaMarkers));
  let worldBuildCount=0,firstWorldFrame=false,worldReadyStarted=0;
  let drawingSeconds=0;
  const cameraFeetRig={userData:{}};
  const actorMeshes=new WeakMap();
  // A seventh argument `{standOnDrawnSurface: true}` rests the thing on the surface drawn under it (scablands-drawn-feet.js).
  const drawnShift=(x,z,support,airborneFeet,object,actor,footing)=>{
    if(object&&actor)actorMeshes.set(actor,object);
    const feet=world?.userData?.drawnFeet;
    return feet?(object?feet.shiftFor(object,drawingSeconds,x,z,support,airborneFeet,footing):feet.shift(x,z,support,airborneFeet,footing)):0;
  };
  // CARS-ON-THE-ROAD: a vehicle's tyres rest on the drawn surface, the road's ribbon where one is drawn, as people's boots
  // do; before, they sat 5.5 to 7.7 cm under the ribbon.
  const ON_TYRES=Object.freeze({standOnDrawnSurface:true});
  drawnShift.forActor=actor=>world?.userData?.drawnFeet?actorMeshes.get(actor)?.userData.scablandsFeet?.value:0;
  const effectPoint=(at,actor)=>({...at,y:at.y+(drawnShift.forActor(actor)??drawnShift(at.x,at.z))});
  const carShift=(x,z,actor,object)=>drawnShift(x,z,actor?.groundHeight,actor?.airborne?scablandsActorFeet(actor,actor.groundHeight):undefined,object,undefined,ON_TYRES);
  const applyVehicleTerrainPose=(mesh,course,actor)=>{
    applyPhysicalVehicleTerrainPose(mesh,course,actor);
    if(course.def?.scablands){actorMeshes.set(actor,mesh);mesh.position.y+=carShift(mesh.position.x,mesh.position.z,actor,mesh);}
  };
  let preparedTrackKits = null, preparedTrackKitKey = null, snowmenView=null, avalancheView=null;
  const hasSnowmen=next=>snowmenEnabled(next,app._switches?.()??app.duel.featureFlags);
  const hasAvalanche=next=>(next.def.id==='summit-run'||isSummitAttack(next.def)) && (app._switches?.()??app.duel.featureFlags).enabled('summit-run');
  const kitWorldKey=next=>environmentKey(next)+(hasSnowmen(next)?':snowmen':'')+(hasAvalanche(next)?':avalanche':'');
  const winterEnabled=next=>snowWorldEnabled(next,app._switches?.()??app.duel.featureFlags);
  // The ground depends on the course alone: work it out a little at a time while the cars and kits load (a task
  // that runs between frames, so the page keeps drawing and answering), and let the world build take the result.
  const preloadChannel=new MessageChannel(),preloadTerrain=createTerrainPreload({schedule:run=>{preloadChannel.port1.onmessage=run;preloadChannel.port2.postMessage(0);}});
  // True when drawing `next` needs a new world (the same test the frame makes before it calls build).
  function needsBuild(next) {
    const key = kitWorldKey(next);
    if (course === next && worldKey === key) return false;
    return !(world && worldKey === key && !winterEnabled(next));
  }
  // Only a course with kits waits for something before its build; for the rest there is no time to use, so the
  // build works the ground out itself, as it always did.
  const waitsForKits = next => !!next.def.kitPlacements?.length || winterEnabled(next) || hasSnowmen(next);
  function wantTerrain(next) {
    if (waitsForKits(next) && needsBuild(next)) preloadTerrain.request(next, winterEnabled(next));
    else if (preloadTerrain.active) preloadTerrain.dispose();
  }
  // Called once everything else the build needs is loaded: false while the ground is still being worked out.
  function terrainReady(next) {
    if (!waitsForKits(next) || !needsBuild(next)) return true;
    preloadTerrain.request(next, winterEnabled(next));
    preloadTerrain.advance(10);
    if (preloadTerrain.done) return true;
    renderer.domElement.style.visibility = 'hidden'; rearView.hide();
    if (!readinessClaimed) {app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}
    app.holdVisualReadiness?.(readinessOwner);return false;
  }
  function prepareKitWorld(next, {retry=false}={}) {
    if (!next.def.kitPlacements?.length && !winterEnabled(next) && !hasSnowmen(next)) {
      preparedTrackKits?.dispose();preparedTrackKits=null;preparedTrackKitKey=null;
      host.dataset.trackKitAsset = 'off';host.dataset.trackKitError = '';return true;
    }
    if (world && next === course && worldKey===kitWorldKey(next)) {
      host.dataset.trackKitAsset = trackKitsOf(world)?.status ?? 'off';return true;
    }
    const key = kitWorldKey(next);
    if (world && worldKey === key && !winterEnabled(next) && !hasSnowmen(next)) {
      host.dataset.trackKitAsset = trackKitsOf(world)?.status ?? 'off';
      host.dataset.trackKitError = '';
      return true;
    }
    if (preparedTrackKits && (preparedTrackKitKey !== key || retry)) {
      preparedTrackKits.dispose(); preparedTrackKits = null; preparedTrackKitKey = null;
    }
    if (!preparedTrackKits) {
      preparedTrackKits = createTrackKits(next,{validateClearance:false,
        extraPlacements:[...(winterEnabled(next)?snowWorldPlacements(next):[]),...(hasSnowmen(next)?snowmanPlacements(next):[])],
        requiredIds:[...(winterEnabled(next)?SNOW_KIT_IDS:[]),...(hasSnowmen(next)?['snowman']:[])]}); preparedTrackKitKey = key;
    }
    host.dataset.trackKitAsset = preparedTrackKits.status;
    host.dataset.trackKitError = preparedTrackKits.error?.message ?? '';
    if (preparedTrackKits.status === 'ready') return true;
    renderer.domElement.style.visibility = 'hidden'; rearView.hide();
    if (!readinessClaimed) {app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}
    app.holdVisualReadiness?.(readinessOwner);return false;
  }
  const vehicleAssets=createVehicleAssets();
  // VEHICLE-LOAD-NO-HANG: a failed model is tried once more; then any vehicle but the player's own is drawn as a stand-in.
  const vehicleLoads=createVehicleLoadGate({assets:vehicleAssets}),vehicleBody=vehicleLoads.body;
  // A road opponent keeps its physical garage car when its job draws a different body.
  const vehicleLook = (actor, fallback) => actor?.vehicleLook && vehicleAssets.source(actor.vehicleLook) ? actor.vehicleLook : fallback;
  // A job's car whose model is switched off is drawn as the Heritage, so the game does not wait for a model it will never
  // load (SALT-MILE-AND-TOLL: Nan's Rattler at the toll while `wasteland-cars` is off).
  const jobVehicleLook = actor => {const key=vehicleLook(actor,actor.renderCar);return vehicleAssets.source(key)?key:'falcone_heritage';};
  const workVehicleView=createWorkVehicleView(); // TOWN-VEHICLES: a job's work vehicle is drawn in place of the garage car
  // `standIn` is for any vehicle but the player's own car: after one retry it is drawn as a stand-in rather than waited for.
  function prepareVehicle(key,{retry=false,finish,standIn=false}={}) {
    if(disposed)return false;
    const status=vehicleLoads.prepare(key,{retry,finish,standIn});
    host.dataset.vehicleKey=key;host.dataset.vehicleFinish=finish??'factory';host.dataset.vehicleAsset=status;host.dataset.heroAsset=status;
    host.dataset.vehicleSource=vehicleAssets.source(key)||'unknown';
    if(status==='stand-in'){host.dataset.vehicleStandIns=vehicleLoads.standIns().join(' ');return true;}
    if(status!=='ready'){
      // Hide the previous selection; a loading model must not show an old body.
      renderer.domElement.style.visibility='hidden';
      rearView.hide();
      if(!readinessClaimed){app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}
      app.holdVisualReadiness?.(readinessOwner);
      return false;
    }
    return true;
  }
  const traffic = [];
  const police = createVehicle({ color: 0x172a36, accent: 0xeeeecc });
  const lamps = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.48, .16, .32), new THREE.MeshBasicMaterial({ color: i ? 0x178aff : 0xff2211 }));
    m.position.set(i ? .34 : -.34, 1.66, -.1); lamps.add(m);
  }
  police.add(lamps);police.userData.crushAttachments=[lamps];scene.add(police);
  const effects = createDrivingEffects(); scene.add(effects.group);
  const explosion = createExplosion(); scene.add(explosion.group);
  let combatPlayerExplosion = null, opponentExplosions = null;
  let combatEffectsWarmupMeasured = false;
  let combatEffectsPrepared = false;
  host.dataset.opponentExplosionBuildMs='0';
  host.dataset.opponentExplosionWarmupMs='0';
  const vehicleAttachments=createVehicleAttachmentRegistry();
  // EVERBURN-REMAKE: Cinder's ember pot rides on the player's car in Hot Delivery. It only reads the job's state.
  const emberPot=createEmberPot(),emberPotAt=new THREE.Vector3();
  const ridingLoads=createRidingLoads(),windscreenSplash=createWindscreenSplash(); // RADIO-GOODS: the radio's loads ride on the player's vehicle; eggs splash its windscreen
  // A neutral multiplier on the fur alone (the accepted white factor would darken below 1): at night the yeti reads dark
  // grey-green against the snow, and 2.6 lifts it to a pale grey-white while the texture and vertex-colour detail stay.
  const yetiAssets=createYetiAssets(),yetiView=createYetiView(yetiAssets,{furTint:new THREE.Color(2.6,2.6,2.6)});scene.add(yetiView.group);
  const skiView=createSkiView({renderer,yetiAssets}); // SKI-VIEW: shares the yeti's loader
  const roadRoof=createRoadRoofOwner(vehicleAttachments,{yetiAssets});
  const combatScene=createCombatScene(vehicleAttachments, {
    loadFlameTexture: path => new THREE.TextureLoader().load(path),
    // An armour kit that leaves a car frees its materials once the shader warmup is idle (an open poll still holds them).
    retire: release => { if (warmup) warmup.releaseWhenIdle(release); else release(); },
  });scene.add(combatScene.group);
  // Scene preparation precedes instanced-buffer uploads for main and rear views.
  scene.onBeforeRender = (_renderer, _scene, viewCamera) => combatScene.prepareSmokeCamera(viewCamera);
  const fuelView=createFuelRunView(app.duel);scene.add(fuelView.group);
  let tanker=null,tankerReady=false,tankerFailed=false;
  function prepareTanker(){
    if(!tanker){
      tanker=createTankerModel({loadAsset:()=>new GLTFLoader().loadAsync('/assets/models/wasteland/convoy-tanker.glb')});
      tanker.ready.then(loaded=>{
        tankerReady=loaded;sceneRevision++;ambientShading.refresh();
      }).catch(()=>{tankerFailed=true;});
    }
    host.dataset.convoyAsset=tankerReady?'ready':tankerFailed?'error':'loading';
    if(tankerReady)return true;
    renderer.domElement.style.visibility='hidden';rearView.hide();
    if(!readinessClaimed){app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}
    app.holdVisualReadiness?.(readinessOwner);return false;
  }
  const fuelEntries=Array.from({length:4},()=>({id:null,mesh:null,actor:null}));
  const bountyView=createBountyHuntView();scene.add(bountyView.group);
  const ambushView=createAmbushAlleyView(disposeTree);scene.add(ambushView.group);
  // The Bowl view owns only course art; its switch never participates in race rules.
  // Bowl art retires mid-session (a new event, a left fight); a warmup poll may still hold its materials, so free them when idle.
  const bowlView=createBowlView({retire:release=>{if(warmup)warmup.releaseWhenIdle(release);else release();}});scene.add(bowlView.group);const bowlTrucks=[];const bowlReplay=createBowlReplayView(); // BOWL-REPLAY
  const bowlFireworks=createBowlFireworksView();scene.add(bowlFireworks.group); // BOWL-FIREWORKS
  const bountyEntries=Array.from({length:4},()=>({id:null,mesh:null,actor:null}));
  let bopCord;
  const firstPersonGear=createFirstPersonGear();scene.add(firstPersonGear.group);
  const night1WorldCarry = createNight1WorldCarry({loadTool: loadFootTool}); scene.add(night1WorldCarry.group);
  const firstPersonEntry={fighter:null,input:null,weapons:null,homeTool:null,homeStrike:null};
  const firstPersonOptions={enabled:false,active:false,firstPerson:false,camera,time:0};
  const roadsideDebris=createRoadsideDebris();scene.add(roadsideDebris.group);
  const combatEffects=createCombatEffects({crashPresentation:true});
  scene.add(combatEffects.group);sceneRevision++;
  const stopCrashEvents=installCrashPresentationEvents({duel:app.duel,
    enabled:true,effects:combatEffects,getCourse:()=>course});
  let crashPoseState=null;
  function resolveCrashTyres(actor,left,right){
    const state=crashPoseState;
    let mesh=null;
    if(actor===state)mesh=player;
    else if(actor===state?.rival)mesh=rival;
    else{
      for(let index=1;index<(state?.opponents?.length||0);index++)
        if(actor===state.opponents[index]){mesh=extraOpponents[index-1]?.mesh;break;}
      if(!mesh)for(let index=0;index<(state?.traffic?.length||0);index++)
        if(actor===state.traffic[index]){mesh=traffic[index];break;}
      if(!mesh&&actor===state?.police?.pursuit)mesh=police;
    }
    if(!mesh?.visible)return false;
    let found=0;
    for(const wheel of mesh.userData.wheelPivots||[]){
      if(wheel.userData.front)continue;
      const site=found===0?left:right;
      wheel.getWorldPosition(site);
      site.y-=wheel.userData.radius||.36;
      if(++found===2)return true;
    }
    return false;
  }
  let rustwallPresentation=null;
  let yardPresentation=null;
  function retireObject(object,beforeDispose){
    detachRetiredVehicleVisuals(object,combatScene,vehicleAttachments);
    scene.remove(object);
    if(object===tanker?.group)return;
    const retiredWorld = object === world;
    const release = () => {
      beforeDispose?.();
      if (retiredWorld) lighting.detachWorld(object);
      else lighting.detachVehicle(object);
      disposeTree(object);
    };
    if(warmup)warmup.releaseWhenIdle(release);else release();
  }
  function build(next) {
    const buildStart=performance.now();
    worldReadyStarted=buildStart;host.dataset.worldReadyMs='0';
    // Their materials sit inside the retiring world, which an open warmup poll may still hold: free them with it.
    const retiredViews=[snowmenView,avalancheView];snowmenView=null;avalancheView=null;
    const releaseViews=()=>{for(const view of retiredViews)view?.dispose();};
    if (world) retireObject(world,releaseViews);else releaseViews();
    course = next;
    worldKey=kitWorldKey(next);
    host.dataset.worldBuilds=String(++worldBuildCount);
    sceneRevision++;
    lighting.apply({course,mood:app.lightingMood,winter:winterEnabled(course)?winterLightingSettings:undefined});
    world = buildEnvironment(course,{trackKits:preparedTrackKits,snow:winterEnabled(course),preload:preloadTerrain});
    if (course.def.scablands) world.userData.vehicleForActor = actor => actorMeshes.get(actor);
    preparedTrackKits = null; preparedTrackKitKey = null; scene.add(world);
    if(hasSnowmen(course)){snowmenView=createSnowmenView(trackKitsOf(world));world.add(snowmenView.group);}
    if(hasAvalanche(course)){avalancheView=createSummitAvalancheView(course);world.add(avalancheView.group);}
    lighting.setWorld(world);
    rustwallPresentation=world.getObjectByName('Rustwall')?.userData;
    yardPresentation=world.getObjectByName('Scrapdome yard')?.userData;
    chickens=createChickens(course);world.add(chickens.group);
    ambientShading.refresh();
    host.dataset.worldBuildMs=(performance.now()-buildStart).toFixed(0);firstWorldFrame=true;
  }
  const camTarget = new THREE.Vector3(), lookTarget = new THREE.Vector3();
  let farSideJoinSeen = null; // FAR-REGION: the last join move the camera followed (state.farSideJoin.count)
  let narrowBoreShare = 0; // FAR-REGION: how far the chase camera has come in for a narrow bore (src/camera-clearance.js)
  const cameraBodyTarget = new THREE.Vector3(), cameraBodyProjection = new THREE.Vector3();
  const rearKitForward = new THREE.Vector3();
  const nightWorldInput = {};
  const snowVehicles=Array.from({length:8},()=>({state:null,mesh:null}));
  let trackSnapshot = null;
  const snapshotLightPose = {rotation: {y: 0}};
  function clearTrackSnapshot() {
    const previous = trackSnapshot;trackSnapshot = null;ready = false;
    if (previous && !previous.settled) {previous.settled = true;previous.reject(Error('Track view changed.'));}
    delete host.dataset.trackSnapshot;
  }
  function captureTrackSnapshot({course: inspectedCourse, flag}) {
    if (disposed || !['menu', 'stage_result', 'complete'].includes(app.duel.state.status))
      return Promise.reject(Error('Return to the menu or results before studying the track.'));
    const pose = trackSnapshotPose(inspectedCourse, flag);
    clearTrackSnapshot();
    return new Promise((resolve, reject) => {
      trackSnapshot = {course: inspectedCourse, flag, pose, resolve, reject,
        settled: false, deadline: performance.now() + 15000};
    });
  }
  function drawTrackSnapshot(now) {
    const view = trackSnapshot;
    frameMetrics.suspend();adaptiveResolution.reset();rearView.hide();
    const visibility = [];
    try {
      if (!view.settled && now > view.deadline) throw Error('Track view took too long to prepare. Select the flag again.');
      if (!prepareKitWorld(view.course)) return;
      if (course !== view.course || worldKey!==kitWorldKey(view.course)) {
        if (world && worldKey === kitWorldKey(view.course) && !winterEnabled(view.course)) course = view.course;
        else build(view.course);
      }
      const {pose} = view, distance = pose.s, high = app.ambientOcclusionEnabled !== false;
      const ground = course.groundAt(distance, 0);
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
      constrainMountainCamera(course,camera.position,distance);
      camera.up.set(0, 1, 0);camera.fov = SNAPSHOT_FOV;
      camera.lookAt(pose.target.x, pose.target.y, pose.target.z);camera.updateProjectionMatrix();
      lighting.apply({course, theme: course.themeAt(distance), mood: app.lightingMood,
        winter:winterEnabled(course)?winterLightingSettings:undefined,
        tunnel: !!course.tunnelAt(distance,course.def.galleries?course.nearest(pose.position.x,pose.position.z,distance).lateral:0), distance, raceLength: course.raceLength, menu: false});
      lighting.followCamera(camera, ground, now / 1000);
      snapshotLightPose.rotation.y = pose.heading;
      // Keep chase/police lights in menu mode; only the authored road-light
      // sample above uses the selected approach rather than the menu's start.
      lighting.updateVehicles({course, position: ground, player: snapshotLightPose, police,
        distance, tall: false, now, high, menu: true});
      lighting.updateWorld({position: ground, heading: pose.heading, distance, high});
      animateScene(world, now / 1000);
      syncScene(world, {crushedProps: []}, 0);
      trackKitsOf(world)?.update({high,position:camera.position,camera,state:{status:'menu'}});
      for (const object of scene.children) {
        if (object === world || lightingRoots.has(object) || object.isLight) continue;
        visibility.push([object, object.visible]);object.visible = false;
      }
      quality.update(high, 1);
      if (warmup) {
        const revision = preparationKey({worldBuildCount, car: 'team-room', high});
        if (revision !== warmupKey) {
          warmupKey = revision;
          warmupTicket = warmup.request(revision, () => high
            ? compileWarmupPipeline(renderer, scene, camera, composer)
            : compileWarmupScene(renderer, scene, camera, null));
        }
        if (!warmup.canDraw(warmupKey)) return;
      }
      renderer.info.autoReset = false;renderer.info.reset();
      renderMainView(renderer, composer, high);
      renderer.domElement.style.visibility = 'visible';
      host.dataset.trackSnapshot = view.flag.id;
      if (!view.settled) {
        const canvas = document.createElement('canvas');canvas.width = 960;canvas.height = 540;
        const source = renderer.domElement, ratio = canvas.width / canvas.height;
        const width = Math.min(source.width, source.height * ratio), height = width / ratio;
        const context = canvas.getContext('2d');
        if (!context) throw Error('The browser could not copy the track view.');
        context.drawImage(source, (source.width - width) / 2, (source.height - height) / 2,
          width, height, 0, 0, canvas.width, canvas.height);
        view.settled = true;view.resolve(canvas);
      }
    } catch (error) {
      if (!view.settled) {view.settled = true;view.reject(error);}
      if (trackSnapshot === view) trackSnapshot = null;
    } finally {
      for (const [object, visible] of visibility) object.visible = visible;
    }
  }
  let ready = false, lastMenu = null, previousT = performance.now(), machineLiftNow = 0, machineLiftApplied = 0, landingBlend = 0;
  let homeLift = 0; // HOME-GROUND-1: how far the camera has risen over the player's ground, drawing only
  const bowlCamera = createBowlCamera(); let bowlFrame = 0; // BOWL-CAMERA: the show camera's own memory of the truck's path (drawing only)
  const sightCamera = createSightCamera(); // BOWL-MISSILE
  let sightRun = null; // the fight the sight's camera belongs to
  let lastPresentationSeconds = 0, lastSaltHeatEnabled = false;
  function frame(now = performance.now(),measure=false,presentation={}) {
    if(disposed)return;
    windscreenSplash.hide(); // RADIO-GOODS: drawn again below while an outing is driven, so a frame that ends early never leaves a splash up
    if(app.labOpen===true){frameMetrics.suspend();previousT=now;return;} // LAB-VIEW: the Lab draws its own room, so this view rests
    // ARCADE-CABINET-MENDS: while a cabinet's go fills the window the world behind it rests and keeps its last picture.
    // The talk view alone hears its page, so the go ends as before; the pause menu draws the world again.
    const cabinetGo = talkView?.cabinetOpen ? cabinetGoUp(app.duel.state) : null;
    if (cabinetGo) {
      const resting = app.duel.state;
      talkView.update(resting.arena.worldJob.job.stepState.screen, null, cabinetGo.id, resting.onFoot);
      frameMetrics.suspend(); previousT = now; return;
    }
    if (trackSnapshot) {
      if (['menu', 'stage_result', 'complete'].includes(app.duel.state.status)) {drawTrackSnapshot(now);return;}
      clearTrackSnapshot();
    }
    if (fightView.before(app.fightStop, app.duel.state)) { previousT = now; return; }
    const diagnosticTime = Number.isFinite(presentation.presentationSeconds);
    const speaking = activeTalkStep(app.duel.state);
    const seconds = diagnosticTime ? presentation.presentationSeconds : now/1000;
    heldWorldSeconds = speaking ? (heldWorldSeconds ?? seconds) : null;
    const presentationSeconds = heldWorldSeconds ?? seconds;
    drawingSeconds=presentationSeconds;
    const ambientNow = presentationSeconds * 1000;
    lastPresentationSeconds = presentationSeconds; lastSaltHeatEnabled = false;
    const phaseProbe=measure&&app.frameDiagnostics?.active?app.frameDiagnostics:null;
    const updateStarted=phaseProbe?phaseProbe.now():0;
    const capture=measure&&!document.hidden;
    if(!capture)frameMetrics.suspend();
    const dt = Math.min(.05, Math.max(.001, (now - previousT) / 1000)); previousT = now;
    const st = app.duel.state, menu = st.status === 'menu', next = menu ? app.getMenuCourse(app.menuStage||0) : app.duel.deepRuntime?.raceCourse??app.duel.course;
    const moving = (st.status === 'racing'||st.status==='exploring') && !st.paused && !speaking && !st.deepJourney?.controlsLocked;
    updateCoach(next,st);updateDriveLesson(next,st);
    if (!next) {rearView.hide();frameMetrics.suspend();adaptiveResolution.reset();return;}
    wantTerrain(next);
    const selectedCar=(menu&&app.menuCar)||st.car,carKey=Object.hasOwn(CARS,selectedCar)?selectedCar:'falcone_f42';
    const selectedFinish=app.getPaintPreset?.(carKey,{menu})?.id;
    const modelFinish=carKey==='falcone_sirena'&&app._switches?.().enabled('lab')===true&&selectedFinish==='sea-wreck'?'sea-wreck':null;
    // Start each armour kit file loading now: the gates below can hold the first fight frame for most of the countdown.
    // A convoy's rival is the tanker, which wears no kit.
    if(!menu)combatScene.preloadArmorKits(app.duel,[carKey,
      st.arena?.mode==='convoy-raid'||st.arena?.format==='convoy-raid'?null:vehicleLook(st.rival,st.rival?.car)||carKey,
      ...(st.opponents||[]).slice(1).map(opponent=>vehicleLook(opponent,opponent.car))]);
    if(!prepareVehicle(carKey,{finish:modelFinish})){frameMetrics.suspend();adaptiveResolution.reset();return;}
    if(!prepareKitWorld(next)){frameMetrics.suspend();adaptiveResolution.reset();return;}
    const selectedRoof=app.getRoofLook?.(carKey,{menu})??null;
    const needsYeti=((next.def.id==='summit-run'||isSummitAttack(next.def))&&(app._switches?.()??app.duel.featureFlags).enabled('yeti')&&
      (app._switches?.()??app.duel.featureFlags).enabled('summit-run')) || selectedRoof==='yeti';
    if(needsYeti&&yetiAssets.status!=='ready'){
      if(yetiAssets.status==='idle')yetiAssets.load();host.dataset.yetiAsset=yetiAssets.status;host.dataset.yetiError=yetiAssets.error;
      if(!readinessClaimed){app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}app.holdVisualReadiness?.(readinessOwner);
      frameMetrics.suspend();adaptiveResolution.reset();return;
    }
    const opponents = st.opponents || (st.rival ? [st.rival] : []);
    const jobActors = st.arena?.mode === 'world-job' ? st.arena.worldJob?.actors || [] : [];
    const convoy=!menu&&(st.arena?.mode==='convoy-raid'||st.arena?.format==='convoy-raid');
    const rivalCarKey=convoy?'convoy-tanker':!menu&&vehicleLook(st.rival,st.rival?.car)||carKey;
    if(convoy&&!prepareTanker()){frameMetrics.suspend();adaptiveResolution.reset();return;}
    if(!convoy&&rivalCarKey!==carKey&&!prepareVehicle(rivalCarKey,{standIn:true})){frameMetrics.suspend();adaptiveResolution.reset();return;}
    if(!menu)for(const opponent of opponents.slice(1)){
      const key=vehicleLook(opponent,opponent.car);
      if(key!==carKey&&!prepareVehicle(key,{standIn:true})){frameMetrics.suspend();adaptiveResolution.reset();return;}
    }
    if(!menu)for(const actor of jobActors)if(actor.renderCar&&!prepareVehicle(jobVehicleLook(actor),{standIn:true})){frameMetrics.suspend();adaptiveResolution.reset();return;}
    if(!terrainReady(next)){frameMetrics.suspend();adaptiveResolution.reset();return;}
    if (course !== next || worldKey!==kitWorldKey(next)) {
      if(world&&worldKey===kitWorldKey(next)&&!winterEnabled(next)){course=next;lighting.apply({course,mood:app.lightingMood,winter:winterEnabled(course)?winterLightingSettings:undefined});}
      else build(next);
      syncScene(world,menu?{crushedProps:[]}:st,0);
      ready = false;
    }
    if (menu !== lastMenu) { ready = false; lastMenu = menu; }
    if (carKey !== loadedCar || player?.userData.finish !== (modelFinish ?? undefined)) {
      if(ghost){const style=ghostStyle;retireObject(ghost,()=>style.restore());ghost=null;ghostStyle=null;}
      if (player) {emberPot.detach();ridingLoads.detach();roadRoof.detachVehicle(player);retireObject(player);}
      if(rival){retireObject(rival);rival=null;}
      for(const entry of extraOpponents)retireObject(entry.mesh, () => entry.droneStyle?.restore());
      extraOpponents.length=0;
      player = vehicleAssets.create(carKey,{finish:modelFinish});
      scene.add(player); loadedCar = carKey;sceneRevision++;
      ambientShading.refresh();
    }
    // A Grand Prix racer wears its own paint; every other rival keeps the usual grey.
    const rivalPaint=!menu&&st.rival?.paint?st.rival.paint:null,rivalPaintKey=rivalPaint?rivalPaint.color:0;
    if(rival&&(loadedRivalCar!==rivalCarKey||loadedRivalPaint!==rivalPaintKey)){retireObject(rival);rival=null;}
    if (!rival) { rival = convoy?tanker.group:vehicleBody(rivalCarKey,{color:rivalPaint?.color??0xbfcace,accent:rivalPaint?.accent??0x142a36}); loadedRivalCar=rivalCarKey;loadedRivalPaint=rivalPaintKey;scene.add(rival);sceneRevision++;ambientShading.refresh(); }
    if(convoy){
      tanker.setValveHealth(st.arena.convoy.valves);
      tanker.setLampSignal(st.rival?.convoyLampSignal,st.stageTimeSec);
    }
    while(extraOpponents.length>(menu?0:Math.max(0,opponents.length-1))){
      const entry=extraOpponents.pop();
      retireObject(entry.mesh, () => entry.droneStyle?.restore());
    }
    for(let index=1;!menu&&index<opponents.length;index++){
      const carKey=vehicleLook(opponents[index],opponents[index].car||st.car),entry=extraOpponents[index-1];
      const drone=opponents[index].drone===true,paint=opponents[index].paint;
      if(entry?.carKey===carKey&&entry.drone===drone&&entry.paintKey===(paint?.color??0))continue;
      if(entry)retireObject(entry.mesh, () => entry.droneStyle?.restore());
      // A copy wears its original's colours so the three cars match.
      const mesh=vehicleBody(carKey,{color:paint?.color??(opponents[index].decoy?0xbfcace:index%2?0xb7a479:0x9bb9ba),accent:paint?.accent??0x142a36});
      const droneStyle=drone?styleGhostVehicle(mesh):null;
      droneStyle?.opacity(.3);
      if(drone)mesh.name='Arsenal Decoy Drone';
      scene.add(mesh);extraOpponents[index-1]={mesh,carKey,drone,droneStyle,paintKey:paint?.color??0};sceneRevision++;ambientShading.refresh();
    }
    const liveJobActorIds=new Set(jobActors.filter(actor=>actor.renderCar).map(actor=>actor.id));
    for(let index=worldJobVehicles.length-1;index>=0;index--){
      if(liveJobActorIds.has(worldJobVehicles[index].id))continue;
      retireObject(worldJobVehicles[index].mesh);worldJobVehicles.splice(index,1);
    }
    for(const actor of jobActors){
      if(!actor.renderCar)continue;
      let entry=worldJobVehicles.find(item=>item.id===actor.id);
      if(!entry){
        const mesh=vehicleBody(jobVehicleLook(actor),{color:0x806a4d,accent:0x32291e});
        mesh.name=`World job actor: ${actor.id}`;scene.add(mesh);
        entry={id:actor.id,mesh};worldJobVehicles.push(entry);sceneRevision++;ambientShading.refresh();
      }
      entry.mesh.visible=!menu;
    }
    // Decoy cars (a warlord's copies) come and go mid-fight and never wreck, so
    // the wreck-effect pool counts real cars only and is not rebuilt for them.
    // NIGHT-2-TRY-FIXES item 4: a world job's riders held in reserve join mid-job (the Wash fight). Counting them from the start
    // builds and compiles their wreck effects with the job, so their arrival does not stop the picture for a rebuild.
    const reservedCars=st.arena?.mode==='world-job'?st.arena.worldJob?.riderReserve?.length??0:0;
    const wreckCars=opponents.filter(actor=>!actor.decoy).length+reservedCars;
    const armoredField=!menu && st.mode==='wasteland' && Number.isFinite(st.maxArmor);
    const crashEffectsEnabled=!menu;
    const effectsField=armoredField||crashEffectsEnabled;
    if(combatPlayerExplosion && (!armoredField || opponentExplosions.length!==wreckCars)){
      // Three's compileAsync polls every material it collected until its program is ready, and a disposed material has no
      // program. A player who leaves a job soon after it starts can retire these effects while that poll is still open, so
      // they leave the scene now and release their materials once the warmup is idle (the same rule retireObject follows).
      const retiredEffects=[combatPlayerExplosion,...opponentExplosions];
      combatPlayerExplosion=null;opponentExplosions=null;sceneRevision++;
      for(const effect of retiredEffects)effect.group.removeFromParent();
      const releaseEffects=()=>{for(const effect of retiredEffects)effect.dispose();};
      if(warmup)warmup.releaseWhenIdle(releaseEffects);else releaseEffects();
    }
    if(effectsField&&!combatEffectsPrepared){
      if(!readinessClaimed){app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}
      app.holdVisualReadiness?.(readinessOwner);
    }
    if(armoredField && !combatPlayerExplosion){
      // Build and compile flagged combat effects during race setup, before
      // the first player or CPU wreck can interrupt a driving frame.
      const buildStart=performance.now();
      combatPlayerExplosion=createExplosion({combat:true});scene.add(combatPlayerExplosion.group);
      opponentExplosions=Array.from({length:wreckCars},()=>createExplosion({combat:true}));
      for(const effect of opponentExplosions)scene.add(effect.group);
      sceneRevision++;
      host.dataset.opponentExplosionBuildMs=(performance.now()-buildStart).toFixed(2);
      const warmupStart=performance.now();
      // Fracture lines stay hidden on intact cars, so the regular scene
      // preparation cannot compile their first-visible wreck programs.
      const fractures=[player,rival,...extraOpponents.map(entry=>entry.mesh)]
        .flatMap(car=>car?.userData.fractures||[]);
      const visibility=fractures.map(({mesh})=>mesh.visible);
      try {
        fractures.forEach(({mesh})=>{mesh.visible=true;});
        combatEffects.withWarmupVisibility(()=>renderer.compile(scene,camera));
      } finally {
        fractures.forEach(({mesh},index)=>{mesh.visible=visibility[index];});
      }
      host.dataset.opponentExplosionWarmupMs=(performance.now()-warmupStart).toFixed(2);
    }
    const distance = menu ? 172 : st.s, lateral = menu ? -2.8 : st.lateral;
    const deepPose=!menu?deepPresentation(app.duel):null;
    const heliNow=st.status==='heli'&&app.heliSession?app.heliView():null; // SKI-VIEW: one view a frame, for both
    const heliPose=heliNow?heliView.update(heliNow,{cameraIndex:app.heliCamera,dt}):(heliView.hide(),null);
    // HELI-RUSTWALL: over the Scablands its ground, roads and places are drawn round the helicopter, not round the parked car.
    if(world?.userData&&course.def?.scablands)world.userData.followPoint=heliNow?.heli?{x:heliNow.heli.x,z:heliNow.heli.z}:null;
    // MAP-VIEW: the Table is not on the course last loaded, so that course steps aside while the helicopter is there.
    const mapDraw=heliNow?mapWorld.update(heliNow):(mapWorld.hide(),{hideCourse:false});
    if(world)world.visible=!mapDraw.hideCourse;
    // SKI-VIEW: on skis the zone's own camera; the Summit world here is captured once as its backdrop.
    const skiPose=heliPose?skiView.pose(heliNow,{cameraMode:app.skiCamera,dt}):(skiView.reset(),null);
    host.dataset.skiModels=skiView.status;
    burntLook.apply({course,look:app.fireLookFor?.(course.def.id)??null});burntLook.update(dt);heliView.fire.setQuality(app.ambientOcclusionEnabled!==false?'high':'performance');host.dataset.burntLook=burntLook.statusFor(course.def.id);
    const physicalCourse=deepPose?app.duel.course:course;
    const pp = vehicleGroundPoint(physicalCourse,distance,lateral);
    const journeyView=hiddenRoadPresentation(st,course);
    const spurCamera=!menu&&(!journeyView.camera||journeyView.camera.blend<1)?
      hiddenRoadDrivingCamera(st,course,app.cameraMode||'chase'):null;
    rustwallPresentation?.updateJourney?.(journeyView);
    yardPresentation?.setHomeVisible?.(app.isYardHomeActive?.() === true);
    // WATER-SCREENS: the water works show the Water Road's progress (null while the story is off: nothing loads).
    yardPresentation?.setWaterStage?.(app.waterYardStage?.() ?? null);
    yardPresentation?.setRexOrnament?.(app.bowlRexInYard?.() === true); // BOWL-REX-FIGHT
    const worldJob = !menu ? st.arena?.worldJob : null;
    const chapter = worldJob?.night1 ?? worldJob?.night2 ?? worldJob?.chapter;
    const longCold = st.arena?.worldJob?.definition?.id === 'story-night-5';
    // The light restarts once for each job: Night 5 keys it by its opening, every other chapter by its job.
    const lightJob = longCold ? chapter?.opening : chapter ? worldJob : null;
    if (litChapter !== lightJob) { litChapter = lightJob; chapterNightShare = 0; }
    const raidJob = worldJob?.job;
    const raidPhase = raidJob?.steps?.[raidJob.stepIndex]?.kind === 'town-raid' ? raidJob.stepState.phase : null;
    const raidNight = raidPhase && raidPhase !== 'dusk';
    const open = !menu && st.arena?.worldJob?.open;
    const choices = open?.parts?.threads?.places;
    const lightsNight = choices?.checkpointsEnabled && choices.partOfDay === 'dark' &&
      !!open.world.open.threads[LIGHTS_ID] && !open.world.open.threads[LIGHTS_ID].end;
    const dustNight = lightsWeather(open) ??
      (!menu && (app._switches?.() ?? app.duel.featureFlags).enabled('deck-town') ? dustNightOf(st) : null);
    chapterNightShare = night2LightBlend(chapterNightShare, chapter?.night || raidNight || lightsNight || !!dustNight, st.paused ? 0 : dt);
    // DAY-3-LOOKS: a step marked `lightCut` is a cut to another time of day (Day 3's tow at dawn after the night ford), so
    // its light is whole from its first frame instead of fading in over the night's dusk seconds and the sky's blend.
    const lightStep = worldJob?.job?.steps?.[worldJob.job.stepIndex];
    const cutTo = lightStep?.lightCut ? worldJob.job.stepIndex + ':' + lightStep.id : null;
    const lightCutNow = !!cutTo && (litCut?.worldJob !== worldJob || litCut.key !== cutTo);
    if (lightCutNow) { litCut = {worldJob, key: cutTo}; chapterNightShare = chapter?.night ? 1 : 0; }
    lighting.apply({course, theme: course.themeAt(distance), mood: app.lightingMood,
        winter:winterEnabled(course)?winterLightingSettings:undefined, evening: menu ? 0 : longCold ? (chapter?.dawn ? .25 : 1)
          // DAY-3-LOOKS: a day that ends at dawn (`dawnLight`) has The Long Cold's dawn light.
          : chapter?.dawnLight ? .25 : Math.max(townEveningAmount(st), openEveningAmount(st), stepEveningAmount(st)),
      chapterNight: chapterNightShare, greyDawn: longCold && chapter?.greyDawn === true ? 1 : 0,
      blend: lightCutNow ? 1 : 1 - Math.exp(-dt * 1.1), tunnel: !!course.tunnelAt(distance,lateral), distance,
      raceLength: menu ? course.length * Math.max(1, course.def.laps || 1) : app.duel.raceLength,
      menu, weather: farRain.lighting});
    // Arena event weather only closes the fog in.
    if(st.arena?.weather==='dust-storm'&&scene.fog){scene.fog.near=Math.min(scene.fog.near,40);
      scene.fog.far=Math.min(scene.fog.far,220);scene.fog.color.lerp(DUST_STORM_FOG,1-Math.exp(-dt*1.5));}
    const railMarks=st.storyMarks??st.arena?.storyMarks??st.arena?.worldJob?.storyMarks??[];
    applySaltStormFog(scene,st.arena?.weather,dt,railMarks);
    applyDustNightFog(scene,dustNight,dt,renderer);
    const tall=carKey==='titan_monster'||workVehicleView.drawsFor(st,app._switches?.()??app.duel.featureFlags); // TOWN-VEHICLES: a truck's camera sits as high as the Titan's
    const speed=Math.abs(st.speedMph);
    // Keep travel signed for both the live car and recorded reverse ghost poses.
    const wheelTravel = mph => moving ? mph * (DRIVE.mphToWorld || .44704) * dt : 0;
    place(player, pp, 0, wheelTravel(st.speedMph));
    vehicleAttachments.applyPaint(player,app.getPaintPreset?.(carKey,{menu})??null);
    host.dataset.paint=player.userData.paintAppearance?.id||'factory';
    const wreckAge=st.catastrophic ? Math.max(0,(st.impactDuration||0)-(st.impactTimer||0)) : 0;
    const combatWearEnabled=!menu&&st.mode==='wasteland'&&!!st.combat&&
      wastelandRulesActive(st);
    updateVehicleDamage(player,menu?0:st.majorCrashes, !menu&&st.catastrophic, wreckAge,
      menu?null:st.damageZones,menu?0:st.crushDamage,combatVehicleWear(st,combatWearEnabled));
    const roofStatus=roadRoof.select(player,selectedRoof==='chrome-crown'&&combatWearEnabled?null:selectedRoof);
    host.dataset.roofAsset=roofStatus;host.dataset.roofError=roadRoof.error;
    if(selectedRoof && !(selectedRoof==='chrome-crown'&&combatWearEnabled) && roofStatus!=='ready'){
      if(!readinessClaimed){app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}app.holdVisualReadiness?.(readinessOwner);
      frameMetrics.suspend();adaptiveResolution.reset();return;
    }
    const steering = menu ? 0 : st.steerVisual || 0;
    updateDriver(player.userData.driver,steering,menu?0:st.slipAngle,!menu&&st.catastrophic);
    if(player.userData.steeringPivot)player.userData.steeringPivot.rotation.z=steering*.7;
    const impact = menu ? 0 : Math.min(1, (st.impactTimer || 0) / (st.impactDuration || 1.8));
    const rough = menu ? 0 : terrainBounceAmplitude(st.roughness || 0, speed);
    const motionTime = st.stageTimeSec;
    player.rotation.y += menu ? 0 : (st.headingError || 0) + (st.slipAngle || 0) + (st.crashSpin || 0);
    player.rotation.z = steering * Math.min(speed / 160, 1) * .045;
    // FAR-REGION: in the Far Side's bores the car tilts with the bore's floor, not with the hill over it (round 2's look: at the
    // far mouth the Teeth's face stands over the bore, and a road car was drawn nose down showing its underside).
    const boreFeet=!menu&&physicalCourse.farSide===true?scablandsActorFeet(st,pp.y):NaN;
    const bore=Number.isFinite(boreFeet)?physicalCourse.groundTunnels?.tubeAt(pp,boreFeet,.6):null;
    const slope=bore?boreGroundSlope(bore.tube,player.rotation.y):groundSlope(physicalCourse,distance,lateral,player.rotation.y-pp.heading);
    player.rotation.x=slope.pitch;player.rotation.z+=slope.roll;
    if (!menu) {
      applyVehicleTerrainPose(player,physicalCourse,st);
      player.position.y+=st.airHeight||0;
      if(!st.tumble){
      player.position.y += rough * Math.abs(Math.sin(motionTime * 35)) * .15;
      player.rotation.z += Math.sin(motionTime * 24) * rough * .07;
      player.rotation.x += Math.sin(motionTime * 29) * rough * .055;
      const hitArc = Math.sin(impact * Math.PI);
      player.position.y += hitArc * (st.impactStrength || 0) * .55;
      player.rotation.z += hitArc * (st.impactSide || 1) * .24;
      player.rotation.x -= hitArc * .18;
      if(st.catastrophic){player.position.y+=.36+Math.sin(Math.min(1,wreckAge/1.25)*Math.PI)*1.4;player.rotation.z+=(st.impactSide||1)*Math.min(wreckAge,1.1)*.56;}
      }
    }
    const braking=st.gear===-1?st.input.throttle:st.input.brake;
    for (const lamp of player.userData.brakeLights || []) lamp.material.emissiveIntensity = braking ? 4 : 1.4;
    for (const flame of player.userData.boostFlames || []) { flame.visible = !!st.boosting && !menu; flame.scale.z = .7 + Math.sin(ambientNow * .052) * .3; }
    for (const pivot of player.userData.wheelPivots || []) if (pivot.userData.front) pivot.rotation.y = -steering * .22;
    player.visible = menu || st.onFoot || app.cameraMode !== 'hood' || st.catastrophic;
    if(heliPose){
      // The player's car hangs on the cable, waits beside the pad or sits
      // where it was set down; any other load is drawn by the helicopter.
      const load=heliPose.load;
      player.visible=!!load&&load.id===st.car;
      if(player.visible){player.position.set(load.x,load.y-.7,load.z);player.rotation.set(0,load.heading,0);}
    }
    let firstPersonView=false,bowlShot=null;bowlFrame++;
    if (menu) {
      // An unsized first frame can have a NaN aspect. Keep the last camera move until its inputs are finite.
      if (Number.isFinite(distance) && Number.isFinite(lateral) && Number.isFinite(ambientNow) && Number.isFinite(camera.aspect)) {
        const cp = worldAtExtended(course, distance + 6.4, lateral + 7.7 + Math.sin(ambientNow * .00009) * .6);
        camTarget.set(cp.x, cp.y + (tall?4.35:2.85), cp.z);
        const composition = Math.min(1, camera.aspect / 1.7);
        const aim = worldAtExtended(course, distance + 2.6 * composition, lateral - 2.8 * composition);
        const compact=host.clientHeight<850;
        lookTarget.set(aim.x, pp.y + (tall ? (compact ? .95 : 1.8) : compact ? -1.1 : .95), aim.z); camera.fov = 48;
      }
    } else if(st.onFoot && st.fighter){
      if(!st.arena?.worldJob?.open)homeLift=0; // HOME-GROUND-1: a lift left from an outing that ended is not carried over
      const footMode=wastelandRulesActive(st)?app.footCameraMode:'first-person';
      firstPersonView=footMode!=='overhead';
      let pose=onFootCameraPose(course,st.fighter,footMode);
      if(firstPersonView && st.arena?.worldJob?.open?.parts.home?.outline && !pose.insidePipe)pose=homeBuildCameraPose(pose);
      if(pose.insidePipe)firstPersonView=true;
      // HOME-GROUND-1: one key lifts the camera straight above his ground and the same key brings it back.
      homeLift=pose.insidePipe?0:stepHomeLift(homeLift,st.arena?.worldJob?.open?.parts.home?.above===true,dt);
      if(homeLift>0){pose=homeCameraPose(pose,homeLift,st.fighter.groundY??st.fighter.y,st.arena?.worldJob?.open?.world?.open?.home);if(homeLift>.15)firstPersonView=false;}
      const shift=pose.insidePipe?0:drawnShift(st.fighter.x,st.fighter.z,st.fighter.groundY??st.fighter.y-(st.fighter.airHeight||0),st.fighter.airHeight>0?st.fighter.y:undefined,cameraFeetRig);
      pose.position.y+=shift;pose.target.y+=shift;
      camTarget.set(pose.position.x,pose.position.y,pose.position.z);
      lookTarget.set(pose.target.x,pose.target.y,pose.target.z);
      camera.fov=pose.fov;
    } else if(spurCamera){
      camTarget.set(spurCamera.position.x,spurCamera.position.y,spurCamera.position.z);
      lookTarget.set(spurCamera.target.x,spurCamera.target.y,spurCamera.target.z);
      camera.fov=THREE.MathUtils.damp(camera.fov,55+Math.min(speed/200,1)*10+(st.boosting?7:0)+impact*7,4,dt);
    } else {
      const mode = app.cameraMode || 'chase';
      const farSide=course.farSide===true;
      // FAR-REGION: in the Far Side's narrow bore the chase and wide cameras come in closer and lower (src/camera-clearance.js).
      narrowBoreShare=farSide?stepNarrowBore(narrowBoreShare,(mode==='chase'||mode==='wide')&&inNarrowBore(course.groundTunnels,pp,scablandsActorFeet(st,pp.y)),st.paused?0:dt):0;
      const {back,height}=narrowBoreChase(mode,tall,narrowBoreShare,mode === 'hood' ? .8 : mode === 'wide' ? -16 : tall?-12:-8.7,
        mode === 'hood' ? (tall?3.2:1.38) : mode === 'wide' ? (tall?7.5:5.6) : tall?5.8:3.65);
      const cp = worldAtExtended(course, distance + back, lateral);
      const supportLift=(Number.isFinite(st.groundHeight)?st.groundHeight-course.groundAt(distance,lateral).y:0)+carShift(pp.x,pp.z,st,player);
      const groundLift = pp.y - course.at(distance).y+supportLift+(st.airHeight||0)*.65;
      camTarget.set(cp.x, cp.y + height + groundLift, cp.z);
      const aim = worldAtExtended(course, distance + (mode === 'hood' ? 42 : 26), lateral);
      lookTarget.set(aim.x, aim.y + (tall?1.65:1.05) + groundLift, aim.z);
      // EVERBURN-PLAY-FIXES: a world job's chase camera stands behind the car along the car's own facing, not along the oval.
      // FAR-REGION: the Far Side's drive is far from the oval, whose frame no longer points the way the car does, so its driver's
      // seat looks along the car's facing too; and in its bore the camera stands on the bore's floor, not the hill above it.
      if(st.arena?.mode==='world-job'&&(mode==='chase'||mode==='wide'||mode==='hood'&&(carFightEnabled(app.duel)||farSide))){
        const facing=facingChaseView({x:pp.x,y:pp.y+supportLift+(st.airHeight||0)*.65,z:pp.z},pp.heading+(st.headingError||0),
          {back:-back,height,ahead:mode==='hood'?42:26,aimHeight:tall?1.65:1.05});
        camTarget.set(facing.position.x,facing.position.y,facing.position.z);lookTarget.set(facing.target.x,facing.target.y,facing.target.z);
        const behind=course.nearest(camTarget.x,camTarget.z,distance);
        camTarget.y=Math.max(camTarget.y,(farSide?course.groundAt(behind.s,behind.lateral,scablandsActorFeet(st,pp.y)+FAR_CAMERA_RISE):course.groundAt(behind.s,behind.lateral)).y+.65);
      }
      // BOWL-CAMERA: in a Show Night event the camera stands behind the way the truck is travelling, not the lap, and
      // rises over the walls and stands (src/bowl/bowl-camera.js). Drawing only: it reads the state and changes nothing.
      const showCamera = st.bowlNight && course.def?.bowl &&
        (app._switches?.() ?? app.duel.featureFlags)?.enabled('titan-bowl') === true;
      const rexFall = showCamera ? bowlRexFallFrame(course, st.bowlNight.event?.rex) : null;
      bowlShot = showCamera && (rexFall || mode === 'chase' || mode === 'wide') ? stepBowlCamera(bowlCamera,
        {key:bowlCameraKey(st),x:pp.x,y:pp.y+supportLift+(st.airHeight||0),z:pp.z,air:st.airHeight||0,heading:pp.heading+(st.headingError||0)},
        st.paused ? 0 : dt, {ended:st.status==='bowl_break',wide:mode==='wide',frame:bowlFrame,
          solidTop:(x,z)=>bowlSolidTop(course,x,z,distance), gateCourse:course, referenceS:distance,
          rexFall, aspect:camera.aspect, verticalFov:camera.fov}) : null;
      if(bowlShot){camTarget.set(bowlShot.position.x,bowlShot.position.y,bowlShot.position.z);lookTarget.set(bowlShot.target.x,bowlShot.target.y,bowlShot.target.z);}
      if (rexFall) player.visible = true;
      const view = rexFall ? null : directionalCameraPose(mode,{x:pp.x,y:pp.y+supportLift+(st.airHeight||0),z:pp.z},
        pp.heading+(st.headingError||0)+(st.slipAngle||0),tall);
      if(view){
        camTarget.set(view.position.x,view.position.y,view.position.z);lookTarget.set(view.target.x,view.target.y,view.target.z);
        const near=course.nearest(camTarget.x,camTarget.z,distance),tunnel=course.tunnelAt(near.s,near.lateral);
        if(tunnel){const limit=tunnel.width-.65,p=course.worldAt(near.s,Math.max(-limit,Math.min(limit,near.lateral)));camTarget.x=p.x;camTarget.z=p.z;}
        camTarget.y=Math.max(camTarget.y,course.groundAt(near.s,near.lateral).y+.65);
      }
      camera.fov = THREE.MathUtils.damp(camera.fov, 55 + Math.min(speed / 200, 1) * 10 + (st.boosting ? 7 : 0) + impact * 7, 4, dt);
      // Scab rock and the river bed shake the camera, more the faster the car goes (SCABLANDS-LAND round 4, slice 2a: the sim names the ground's shake in metres, src/world/scablands-regions.js).
      const groundShake = menu ? 0 : (st.groundShake || 0) * Math.min(1, (speed / 70) ** 1.4);
      const shake = impact * (st.impactStrength || 0) * .34 + rough * Math.min(speed / 100, 1) * .10 + groundShake + (avalancheView?summitAvalancheShake(st):0) + (menu?0:crossingJolt(st)); // WILD-PLENTY: the jolt of hitting a crossing animal
      camTarget.x += Math.sin(motionTime * 81) * shake;
      camTarget.y += Math.cos(motionTime * 93) * shake * .62;
      if(st.catastrophic){
        const angle=pp.heading-.48-Math.min(wreckAge,2.6)*.17,reach=10.5+Math.min(wreckAge,2)*2;
        camTarget.set(pp.x-Math.sin(angle)*reach,pp.y+4.5,pp.z-Math.cos(angle)*reach);
        lookTarget.set(pp.x,pp.y+1.3,pp.z);camera.fov=58;
      }
      constrainTunnelCamera(course,camTarget,distance+back);
    }
    if(journeyView.camera){
      const pose=journeyView.camera,blend=pose.blend;
      camTarget.lerp(new THREE.Vector3(pose.position.x,pose.position.y,pose.position.z),blend);
      lookTarget.lerp(new THREE.Vector3(pose.target.x,pose.target.y,pose.target.z),blend);
      camera.fov=THREE.MathUtils.lerp(camera.fov,pose.fov,blend);
      if(blend>.15)player.visible=true;
      firstPersonView=false;
    }
    if(deepPose){camTarget.set(deepPose.camera.position.x,deepPose.camera.position.y,deepPose.camera.position.z);lookTarget.set(deepPose.camera.target.x,deepPose.camera.target.y,deepPose.camera.target.z);player.visible=true;firstPersonView=false;}
    // DEEP-RAMP-2: override only while on the ramp; leave the dive camera intact below it.
    const rampCamera=!menu?rampChaseCamera(app.duel):null;
    if(rampCamera){const p=rampCamera,b=p.blend;
      camTarget.lerp(new THREE.Vector3(p.position.x,p.position.y,p.position.z),b);
      lookTarget.lerp(new THREE.Vector3(p.target.x,p.target.y,p.target.z),b);
      camera.fov=THREE.MathUtils.lerp(camera.fov,p.fov,b);player.visible=true;firstPersonView=false;
    }
    if(heliPose?.camera){camTarget.set(heliPose.camera.position.x,heliPose.camera.position.y,heliPose.camera.position.z);lookTarget.set(heliPose.camera.target.x,heliPose.camera.target.y,heliPose.camera.target.z);camera.fov=heliPose.camera.fov;firstPersonView=false;}
    const yardHomePose=yardPresentation?.homeCamera?.();
    if(yardHomePose){
      camTarget.set(yardHomePose.position.x,yardHomePose.position.y,yardHomePose.position.z);
      lookTarget.set(yardHomePose.target.x,yardHomePose.target.y,yardHomePose.target.z);
      camera.fov=yardHomePose.fov;
      player.visible=true;
      firstPersonView=false;
    }
    if(!menu&&app.inspectionCamera){firstPersonView=false;camTarget.fromArray(app.inspectionCamera.position);lookTarget.fromArray(app.inspectionCamera.target);camera.fov=48;}
    const groundChase=!menu&&!st.onFoot&&['chase','wide'].includes(app.cameraMode||'chase')&&
      !deepPose&&!heliPose&&!rampCamera&&!journeyView.camera&&!spurCamera&&!yardHomePose&&!app.inspectionCamera;
    const cameraFeet=scablandsActorFeet(st,pp.y)+carShift(pp.x,pp.z,st,player), drawnGround=world?.userData?.drawnFeet?.groundAt??world?.userData?.drawnGroundHeightAt;
    const boreRise=course.farSide===true?FAR_CAMERA_RISE:0;
    if(groundChase)raiseScablandsCamera(course,camTarget,player.position,cameraFeet,drawnGround,boreRise);
    camera.position.y-=machineLiftApplied;machineLiftApplied=0; // the height a big machine gave the camera last frame is not part of where it stands
    // FAR-REGION: a car moved across the bore's join takes the camera with it, by the same offset, so that the camera does not
    // swing through the hills to catch it up (src/world/far-side/far-side-step.js). Drawing only.
    {
      const join=st.farSideJoin,count=join?.count??0;
      if(farSideJoinSeen!==null&&count>farSideJoinSeen&&join?.offset){camera.position.x+=join.offset.x;camera.position.y+=join.offset.y;camera.position.z+=join.offset.z;}
      farSideJoinSeen=count;
    }
    if (!ready || menu || st.onFoot || journeyView.camera || spurCamera || yardHomePose || deepPose || heliPose || rampCamera ||
        bowlShot?.hold === 'rexFall') camera.position.copy(camTarget);
    else {
      camera.position.lerp(camTarget, 1 - Math.exp(-14 * dt));
      // Follow longitudinal motion immediately: world-space damping otherwise
      // adds a speed-dependent camera gap and makes the car shrink at speed.
      camera.position.x = camTarget.x; camera.position.z = camTarget.z;
    }
    if(!menu&&!deepPose&&!heliPose&&!rampCamera&&!journeyView.camera&&!spurCamera&&!yardHomePose&&!(st.onFoot&&app.footCameraMode==='overhead')&&!(st.onFoot&&homeLift>0))constrainTunnelCamera(course,camera.position,
      st.onFoot&&st.fighter?st.fighter.s:distance);
    if(!menu&&!deepPose&&!heliPose&&!rampCamera)constrainMountainCamera(course,camera.position,distance);
    if(!menu&&!st.onFoot&&app.cameraMode!=='hood'&&!deepPose&&!heliPose&&!rampCamera&&!journeyView.camera&&!spurCamera&&!yardHomePose&&!app.inspectionCamera&&!bowlShot)
      camera.position.copy(clearCameraSightline(course,camera.position,
        {x:player.position.x,y:player.position.y+(tall?1.65:1.05),z:player.position.z},distance));
    // EVERBURN-PLAY-FIXES: the camera never sits inside the furnace or Big Bess (a world job that has one): it rises above the machine and
    // looks down at the car, and comes down smoothly when clear. Drawing only; nothing here reads or writes race state.
    {
      const jobActors=!menu&&!st.onFoot&&st.arena?.mode==='world-job'&&app.cameraMode!=='hood'?st.arena.worldJob?.actors:null;
      const machines=jobActors?.length?world?.userData?.bigMachineBoxes?.().filter(box=>jobActors.some(actor=>actor.id===box.id)):null;
      const required=machines?.length?machineLift(camera.position,machines):0;
      machineLiftNow=jobActors?easeMachineLift(machineLiftNow,required,dt):0;
      if(machineLiftNow>0){
        camera.position.y+=machineLiftNow;machineLiftApplied=machineLiftNow;
        const carAt=player.position,blend=machineLookBlend(machineLiftNow);
        lookTarget.lerp(cameraBodyTarget.set(carAt.x,carAt.y+(tall?1.65:1.05),carAt.z),blend);
      }
    }
    if(!menu&&!st.onFoot&&!deepPose&&!heliPose&&!rampCamera&&!journeyView.camera&&!spurCamera&&!yardHomePose&&!app.inspectionCamera)
      constrainScablandsCamera(course,camera.position,player.position,cameraFeet);
    if (groundChase && course.def?.scablands) {
      const mode = app.cameraMode || 'chase';
      const height = mode === 'wide' ? (tall ? 7.5 : 5.6) : (tall ? 5.8 : 3.65);
      landingBlend = scablandsLandingCamera(course, camera.position, lookTarget, player.position,
        pp.heading + (st.headingError || 0), mode === 'wide' ? 16 : (tall ? 12 : 8.7), height, st.airHeight || 0, st.airborne, landingBlend, dt,
        drawnGround || scablandsSurfaceHeightAt);
    } else landingBlend = 0;
    if(groundChase)raiseScablandsCamera(course,camera.position,player.position,cameraFeet,drawnGround,boreRise);
    const forgeHold = !menu && st.arena?.mode === 'world-job' && st.arena.worldJob?.arrivalHold;
    if (forgeHold) {
      const pose = forgeHoldView(player.position, forgePlan(), drawnGround || scablandsSurfaceHeightAt);
      const t = Math.max(0, Math.min(1, forgeHold.elapsed)), blend = t * t * (3 - 2 * t);
      camera.position.lerp(new THREE.Vector3(pose.position.x, pose.position.y, pose.position.z), blend);
      lookTarget.lerp(new THREE.Vector3(pose.target.x, pose.target.y, pose.target.z), blend);
      raiseScablandsCamera(course, camera.position, player.position, cameraFeet, drawnGround || scablandsSurfaceHeightAt);
      raiseCameraOutOfSolids(camera.position, solidsNear(camera.position.x, camera.position.z, camera.position.x, camera.position.z));
      player.visible = true;
      firstPersonView = false;
    }
    // Job 2's ending is seen from over the town, not from where the player happened to stand (src/world-job-camera.js).
    const townJob = !menu && st.arena?.mode === 'world-job' ? st.arena.worldJob?.job : null, townStep = townJob?.steps?.[townJob.stepIndex];
    if (townStep?.brand && townJob.stepState?.townEnding) {
      const ending = townJob.stepState, ground = drawnGround || scablandsSurfaceHeightAt;
      const pose = townEndingView(townStep, ground, brandThiefPose(townStep, ending));
      const t = Math.max(0, Math.min(1, ending.endingElapsed)), blend = t * t * (3 - 2 * t);
      camera.position.lerp(new THREE.Vector3(pose.position.x, pose.position.y, pose.position.z), blend);
      lookTarget.lerp(new THREE.Vector3(pose.target.x, pose.target.y, pose.target.z), blend);
      raiseCameraOutOfSolids(camera.position, solidsNear(camera.position.x, camera.position.z, camera.position.x, camera.position.z));
      firstPersonView = false;
    }
    // Keep the player's view through the scout's poof. The story still enters its normal downed scene.
    const watchingAsh = townStep?.id === 'scout-downed' && st.combat?.bursts.some(puff => puff.fromHandFlamer);
    const talk = !watchingAsh && townStep?.kind === 'talk' && st.status === 'racing' && !st.paused ? townJob.stepState.screen : null;
    const chapterCamera = app.inspectionCamera ? null : townStep?.sceneCamera;
    const storyCut = chapter?.camera ?? (chapterCamera && {...chapterCamera, keepFrame: true});
    let head = null;
    if (talk) {
      const lastSpeaker = talk.history.findLast(line => !line.radio && line.speaker !== 'you')?.speaker;
      head = speakerHead(townStep, lastSpeaker ?? townStep.focus ?? (townStep.id === 'note' ? 'cinder' : null), now);
      if (head && !talk.walking) {
        const listener = st.onFoot && st.fighter ? st.fighter : player.position;
        const pose = talkCameraPose(listener, head, st.onFoot);
        camera.position.copy(pose.position);
        lookTarget.copy(pose.target);
        raiseCameraOutOfSolids(camera.position, solidsNear(camera.position.x, camera.position.z, camera.position.x, camera.position.z));
        firstPersonView = false;
        player.visible = true;
      }
    }
    if (townStep?.showMesa && !app.inspectionCamera) {
      const pose = mesaCamera(townJob.stepState.borer ?? worldJob?.mesaCutter, townStep.id === 'mesa-arrive');
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
      lookTarget.set(pose.target.x, pose.target.y, pose.target.z);
      camera.fov = pose.fov;
      firstPersonView = false;
      player.visible = false;
    }
    if (storyCut && (talk || storyCut.keepFrame)) {
      camera.position.copy(storyCut.position);
      lookTarget.copy(storyCut.target);
      camera.fov = storyCut.fov;
      firstPersonView = false;
      player.visible = townStep?.potOnSeat === true;
    }
    // OPEN-DOORS: draw the inside camera and dust only on a story outing.
    const openLand = !menu && st.arena?.worldJob?.serviceSheds && st.arena.worldJob.open;
    const buildings = openLand?.parts?.buildings;
    if (buildings?.inside && st.onFoot) {
      const pose = roomCameraFor(buildings.inside, st.fighter.groundY ?? st.fighter.y, st.arena.worldJob.wallTown);
      camera.position.copy(pose.position);
      lookTarget.copy(pose.target);
      camera.fov = 52;
      firstPersonView = false;
    }
    // Apply after chapter and indoor cuts so all shared talks reserve the same room.
    // Walking talk keeps the player's own camera available.
    if (talk && head && !talk.walking && !storyCut?.keepFrame && townStep.id !== 'mission-board/read') {
      if (['options', 'amounts'].includes(talk.phase) || townStep.id === 'note') {
        const room = talkRoomPose(camera.position, head, camera.aspect, camera.fov);
        lookTarget.copy(room.target);
        camera.fov = room.fov;
      } else if (talk.line && !talk.line.radio) {
        // Leave room above even a close speaker for the complete tin plate.
        lookTarget.y = head.y + .25;
      }
    }
    const dustGround = buildings?.dustGround;
    const dust = dustGround === 'burn' ? 0x898681 : (DUST_GROUNDS[dustGround] ?? DUST_GROUNDS.flats).dust;
    drawRoadDirt(player, openLand?.world?.open.car.dirt ?? 0, dust);
    // BOWL-MISSILE: the sight takes the camera from wherever it stands and hands it back the same way, never cutting.
    if(menu||st.bowlMissile!==sightRun){sightRun=st.bowlMissile;sightCamera.share=0;}
    const sightShot=!menu&&!st.bowlNight?.replay&&(st.bowlMissile||sightCamera.share)?stepSightCamera(sightCamera,
      {x:player.position.x,y:player.position.y,z:player.position.z,heading:pp.heading+(st.headingError||0)},st.bowlMissile,st.paused?0:dt):null;
    if(sightShot){
      camera.position.lerp(new THREE.Vector3(sightShot.position.x,sightShot.position.y,sightShot.position.z),sightShot.share);
      lookTarget.lerp(new THREE.Vector3(sightShot.target.x,sightShot.target.y,sightShot.target.z),sightShot.share);
      camera.fov=THREE.MathUtils.lerp(camera.fov,sightShot.fov,sightShot.share);
      if(sightShot.share>.6)player.visible=false;
    }
    ready = true; camera.lookAt(lookTarget); camera.updateProjectionMatrix();
    if(!menu&&!sightShot&&!st.onFoot&&!st.catastrophic&&!deepPose&&!heliPose&&!rampCamera&&!journeyView.camera&&!spurCamera&&
        !yardHomePose&&!app.inspectionCamera&&!landingBlend&&!forgeHold&&!talk&&!chapterCamera&&!chapter?.camera&&['chase','wide'].includes(app.cameraMode||'chase')){
      camera.updateMatrixWorld();
      cameraBodyTarget.copy(player.position);cameraBodyTarget.y+=tall?1.65:1.05;
      cameraBodyProjection.copy(cameraBodyTarget).project(camera);
      const aim=selectCameraAim(cameraBodyProjection,lookTarget,cameraBodyTarget);
      if(aim!==lookTarget){
        lookTarget.copy(aim);camera.lookAt(lookTarget);camera.updateMatrixWorld();
      }
    }
    if (talk) {
      camera.updateMatrixWorld();
      let projected = null;
      if (head && talk.line && !talk.line.radio && (!storyCut || townStep.id !== 'tower')) {
        if (talk.line.speaker === 'you') {
          talkProjection.copy(st.onFoot && st.fighter ? st.fighter : player.position);
          talkProjection.y += st.onFoot ? 1.65 : 1.1;
        } else talkProjection.copy(head);
        talkProjection.project(camera);
        projected = {x: .5 + talkProjection.x * .5, y: .5 - talkProjection.y * .5};
      }
      talkView ??= mountTalkView(host.parentElement, (action, screen) => app.duel.talkInput(action, screen),
        () => app.duel.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {},
        () => app.arcadePad?.() ?? null);
      talkView.update(talk, storyCut?.caption ?? projected, townStep.id, st.onFoot);
    } else talkView?.update(null);
    const inSight = !menu && st.status === 'racing' && !st.paused && chapter?.daceTrack?.visible;
    daceMarker.hidden = true;
    if (inSight) {
      const {x,y,z} = chapter.daceTrack.position;
      camera.updateMatrixWorld();
      daceProjection.set(x, y + 1.85, z).project(camera);
      if (Math.abs(daceProjection.x) < .94 && Math.abs(daceProjection.y) < .92 && Math.abs(daceProjection.z) < 1) {
        daceMarker.style.left = (50 + daceProjection.x * 50) + '%';
        daceMarker.style.top = (50 - daceProjection.y * 50) + '%';
        daceMarker.hidden = false;
      }
    }
    lighting.followCamera(camera,st.onFoot&&st.fighter?st.fighter:pp,presentationSeconds);
    const visualGap=s=>app.duel.relativeS?app.duel.relativeS(s,st.s)-st.s:s-st.s;
    const lessonGhost=app.getDriveLessonGhost?.();
    const ghostPose=!menu?(lessonGhost??(app.ghostPose?.car===carKey?app.ghostPose:null)):null;
    if(!ghostPose&&ghost){
      const style=ghostStyle;
      retireObject(ghost,()=>style.restore());ghost=null;ghostStyle=null;
      sceneRevision++;ambientShading.refresh();
    }
    if(ghostPose&&!ghost){
      ghost=vehicleAssets.create(carKey);
      ghost.name='Personal best ghost';ghostStyle=styleGhostVehicle(ghost);scene.add(ghost);sceneRevision++;ambientShading.refresh();
    }
    if(ghost){
      ghost.visible=!!ghostPose&&Math.abs(ghostPose.s-st.s)<650;
      if(ghost.visible){const gp=vehicleGroundPoint(course,ghostPose.s,ghostPose.lateral),separation=Math.hypot(gp.x-pp.x,gp.z-pp.z);ghostStyle.opacity(.22*THREE.MathUtils.clamp((separation-2)/7,0,1));place(ghost,gp,ghostPose.headingError,wheelTravel(ghostPose.speedMph));ghost.position.y+=ghostPose.airHeight||0;const slope=groundSlope(course,ghostPose.s,ghostPose.lateral,ghostPose.headingError);ghost.rotation.x=slope.pitch;ghost.rotation.z=slope.roll;applyVehicleTerrainPose(ghost,course,ghostPose);}
    }
    if(!convoy)updateNpcVehicleDamage(rival,menu?null:st.rival,combatVehicleWear(st.rival,combatWearEnabled));
    rival.visible = !menu && !!st.rival && st.rival.roadRider?.phase !== 'home' && Math.abs(visualGap(st.rival.s)) < 650 &&
      !(st.rival.arenaRole === 'ambush-buggy' && !st.rival.ambushWave);
    if (rival.visible&&st.field)setCarShadows(rival,Math.abs(visualGap(st.rival.s))<FIELD_SHADOW_RANGE);
    for(const entry of worldJobVehicles){
      const actor=jobActors.find(item=>item.id===entry.id);entry.mesh.visible=!menu&&!!actor;
      if(!entry.mesh.visible)continue;
      entry.mesh.userData.updateFirepot?.(chapterNightShare, motionTime);
      // SALT-MILE-AND-TOLL: a parked car whose post says it is empty is drawn with no driver. Only a driver hidden here is
      // shown again, so a seated crew body that hides the stock driver keeps it hidden.
      {const driver=entry.mesh.userData.driver;
      if(driver&&actor.empty===true){driver.visible=false;entry.mesh.userData.emptyHidden=true;}
      else if(driver&&entry.mesh.userData.emptyHidden){driver.visible=true;entry.mesh.userData.emptyHidden=false;}}
      actorMeshes.set(actor,entry.mesh);
      placeWorldJobVehicle(entry.mesh,actor,course,st.s,course.def?.scablands?scablandsActorHeightAt:null);
      entry.mesh.position.y+=drawnShift(actor.position.x,actor.position.z,actor.hasFloorHeight?actor.position.y:undefined,undefined,entry.mesh,undefined,ON_TYRES);
      entry.mesh.userData.updateWorldRide?.(drawnGround);
      // DAY-3-SCOUT: a bike whose rider was thrown falls on its side (its roll about its own length).
      if(Number.isFinite(actor.lean))entry.mesh.rotation.z=actor.lean;
    }
    const refillCrate=st.arena?.mode==='world-job'?st.arena.worldJob?.refillCrate:null;
    worldJobCrate.visible=!menu&&!!refillCrate;
    if(refillCrate){
      const near=course.nearest(refillCrate.position.x,refillCrate.position.z,st.s);
      const ground=course.groundAt(near.s,near.lateral);
      worldJobCrate.position.set(refillCrate.position.x,ground.y,refillCrate.position.z);
      worldJobCrate.rotation.y=.36;
    }
    if (rival.visible) rival.userData.updateFirepot?.(chapterNightShare, motionTime);
    if (rival.visible) {place(rival, vehicleGroundPoint(course,st.rival.s, st.rival.lateral), st.rival.headingError||0, wheelTravel(st.rival.speedMph));rival.position.y+=st.rival.airHeight||0;const slope=groundSlope(course,st.rival.s,st.rival.lateral,st.rival.headingError||0);rival.rotation.x=slope.pitch;rival.rotation.z=slope.roll;applyVehicleTerrainPose(rival,course,st.rival);updateDriver(rival.userData.driver,Math.max(-1,Math.min(1,(st.rival.pushVelocity||0)*.08)),0,false);for(const lamp of rival.userData.brakeLights||[])lamp.material.emissiveIntensity=st.rival.braking?4:1.4;}
    extraOpponents.forEach(({mesh},index)=>{
      const actor=opponents[index+1];
      updateNpcVehicleDamage(mesh,menu?null:actor,combatVehicleWear(actor,combatWearEnabled));
      mesh.visible=!menu&&!!actor&&actor.roadRider?.phase!=='home'&&Math.abs(visualGap(actor.s))<650;
      if(!mesh.visible)return;
      mesh.userData.updateFirepot?.(chapterNightShare, motionTime);
      if(st.field)setCarShadows(mesh,Math.abs(visualGap(actor.s))<FIELD_SHADOW_RANGE);
      place(mesh,vehicleGroundPoint(course,actor.s,actor.lateral),actor.headingError||0,wheelTravel(actor.speedMph));
      mesh.position.y+=actor.airHeight||0;
      const slope=groundSlope(course,actor.s,actor.lateral,actor.headingError||0);
      mesh.rotation.x=slope.pitch;mesh.rotation.z=slope.roll;
      applyVehicleTerrainPose(mesh,course,actor);
      updateDriver(mesh.userData.driver,Math.max(-1,Math.min(1,(actor.pushVelocity||0)*.08)),0,false);
      for(const lamp of mesh.userData.brakeLights||[])lamp.material.emissiveIntensity=actor.braking?4:1.4;
    });
    const palette = [0xd9c99c, 0x2c566a, 0x847458, 0xf0e9dc, 0x5e3d2f];
    while (traffic.length < st.traffic.length) { const car = createVehicle({ color: palette[traffic.length % palette.length] }); scene.add(car); traffic.push(car);sceneRevision++;ambientShading.refresh(); }
    traffic.forEach((car, i) => {
      const d = st.traffic[i]; car.visible = !menu &&
        !!(d?.alive || d?.wrecked || d?.roadsideMotion?.visible) &&
        Math.abs(visualGap(d.s)) < 540;
      if (!menu && d?.wrecked) updateNpcVehicleDamage(car,d);
      else updateNpcVehicleDamage(car,!menu&&d?.alive?d:null);
      if (car.visible) {const turn=(d.dir<0?Math.PI:0)+(d.headingError||0);place(car,vehicleGroundPoint(course,d.s,d.lateral),turn,wheelTravel(d.speedMph));car.position.y+=d.airHeight||0;const slope=groundSlope(course,d.s,d.lateral,turn);car.rotation.x=slope.pitch;car.rotation.z=slope.roll+crashRollVisual(d);applyVehicleTerrainPose(car,course,d);}
    });
    const pursuit = st.police.pursuit; police.visible = !menu && !!pursuit?.active && pursuit.distanceU < 250;
    updateNpcVehicleDamage(police,!menu&&pursuit?.active?pursuit:null);
    if (police.visible) {
      place(police, vehicleGroundPoint(course,pursuit.s, pursuit.lateral), pursuit.headingError || 0, wheelTravel(pursuit.speedMph));
      police.position.y+=pursuit.airHeight||0;
      const slope=groundSlope(course,pursuit.s,pursuit.lateral,pursuit.headingError||0);police.rotation.x=slope.pitch;police.rotation.z=slope.roll;
      applyVehicleTerrainPose(police,course,pursuit);
      for(const lamp of police.userData.brakeLights||[])lamp.material.emissiveIntensity=pursuit.braking?4:1.4;
      lamps.children.forEach((lamp, i) => { lamp.visible = Math.floor(ambientNow / 130) % 2 === i; });
    }
    effects.update({ p: pp, course, drawnShift, state: menu ? { ...st, s: distance, lateral, speedMph: 0, offRoad: false, roughness: 0, impactTimer: 0 } : st, dt: st.paused || speaking ? 0 : dt, now:ambientNow });
    const effectDt = st.paused || speaking ? 0 : dt;
    explosion.update(effectPoint(pp,st),st.combatWrecking?{...st,catastrophic:false}:st,effectDt);
    crashPoseState=st;
    combatEffects?.update({state:effectsField?st:null,course,dt:effectDt,
      crashEnabled:crashEffectsEnabled,resolveCrashTyres,drawnShift});
    const measureCombatWarmup=effectsField&&!combatEffectsWarmupMeasured&&
      combatEffects?.available;
    const combatWarmupStart=measureCombatWarmup?performance.now():0;
    const useCombatAtlas=effectsField&&!!combatEffects?.prewarm(renderer,camera);
    if(effectsField&&combatEffects?.resources.ready)combatEffectsPrepared=true;
    if(measureCombatWarmup){
      host.dataset.combatEffectsWarmupMs=(performance.now()-combatWarmupStart).toFixed(2);
      combatEffectsWarmupMeasured=true;
    }
    host.dataset.combatEffectsStatus=effectsField?useCombatAtlas?'ready':'fallback':'off';
    if(effectsField&&!combatEffectsPrepared){
      host.dataset.combatEffectsStatus='loading';
      renderer.domElement.style.visibility='hidden';
      rearView.hide();frameMetrics.suspend();return;
    }
    combatPlayerExplosion?.update(effectPoint(pp,st),
      {catastrophic:!useCombatAtlas&&!!st.combatWrecking,status:st.status},effectDt);
    if (!menu && st.arena && updateArenaTells([{mesh: player, actor: st}, {mesh: rival, actor: st.rival},
      ...extraOpponents.map(({mesh}, index) => ({mesh, actor: opponents[index + 1]}))],
      diagnosticTime?presentationSeconds:performance.now()/1000, ARENA_FEEL.shimmerSec)) ambientShading.refresh();
    updateArenaMarkers(arenaMarkers, !menu ? st.arena?.markers : null, diagnosticTime?presentationSeconds:performance.now() / 1000);
    opponentExplosions?.forEach((effect, index) => {
      const actor = st.opponents?.[index];
      effect.update(actor ? effectPoint(course.groundAt(actor.s, actor.lateral),actor) : pp,
        {catastrophic:!useCombatAtlas&&!!actor?.combatWrecking, status:st.status}, effectDt);
    });
    combatScene.update(app.duel,{player,rival:convoy?null:rival,extraOpponents,camera,drawnShift,
      smokeTexture:combatEffects?.resources.textures.smoke,
      quality:app.ambientOcclusionEnabled!==false?'high':'performance'},useCombatAtlas);
    if(st.arena?.mode==='fuel-run'){
      fuelEntries[0].id='player';fuelEntries[0].mesh=player;fuelEntries[0].actor=st;
      for(let index=1;index<4;index++){
        const entry=fuelEntries[index],actor=opponents[index-1];
        entry.id=actor?.arenaId;entry.actor=actor;
        entry.mesh=index===1?rival:extraOpponents[index-2]?.mesh;
      }
      fuelView.update(st,course,fuelEntries);
    }else fuelView.group.visible=false;
    // Read-only Bounty beacon hook: use the exact rendered vehicle transforms.
    if(st.arena?.mode==='bounty-hunt'){
      bountyEntries[0].id='player';bountyEntries[0].mesh=player;bountyEntries[0].actor=st;
      for(let index=1;index<bountyEntries.length;index++){
        const entry=bountyEntries[index],actor=opponents[index-1];
        entry.id=actor?.arenaId;entry.actor=actor;
        entry.mesh=index===1?rival:extraOpponents[index-2]?.mesh;
      }
      bountyView.update(st,bountyEntries);
    }else bountyView.group.visible=false;
    ambushView.update(st);
    const flags=app._switches?.()??app.duel.featureFlags;
    bowlTrucks.length=0;if(!menu){bowlTrucks.push(player,rival);for(const entry of extraOpponents)bowlTrucks.push(entry.mesh);}
    // BOWL-REPLAY: during a replay the trucks stand where they stood, seen by the replay's own camera.
    const replayShot=menu?null:bowlReplay.update(st,bowlTrucks);
    if(replayShot){
      player.visible=true;
      camera.position.set(replayShot.pose.position.x,replayShot.pose.position.y,replayShot.pose.position.z);
      camera.fov=55;camera.lookAt(replayShot.pose.target.x,replayShot.pose.target.y,replayShot.pose.target.z);camera.updateProjectionMatrix();
    }
    // BOWL-FIREWORKS: while shells go up after a won insane night the camera lifts its eyes to them.
    const lift=bowlFireworks.update(menu?null:st,st.bowlNight?.turn?app.turnShowView?.():null,camera,dt);
    if(lift)camera.lookAt(lookTarget.x,lookTarget.y+lift,lookTarget.z);
    bowlView.update(course,menu?{crushedProps:[]}:replayShot?.state??st,ambientNow,
      flags?.enabled('titan-bowl')===true,menu?null:bowlTrucks); // BOWL-WEAPONS-LOOK: the drawn trucks carry the weapons
    firstPersonEntry.fighter=st.fighter;
    firstPersonEntry.input=st.fighterInput;
    firstPersonEntry.weapons=st.footWeapons;
    const belt = st.footWeapons?.belt;
    const heldItem = belt ? heldFootItem(st) : null;
    firstPersonEntry.heldItem = heldItem;
    firstPersonEntry.night1Carry = belt ? heldItem?.carry ?? null : night1Carry(st.arena?.worldJob);
    firstPersonEntry.night2=!!st.arena?.worldJob?.night2;
    firstPersonEntry.lentFlamer=st.arena?.worldJob?.threadDefence?.weapons?.includes('hand-flamer')===true;
    // HOME-GROUND-2: the hammer or wrench in his hands while he builds on his own ground (read only).
    const homeHands=st.arena?.worldJob?.open?.parts?.home;
    firstPersonEntry.homeTool=homeHands?.on===true?homeHands.tool??null:null;
    firstPersonEntry.homeStrike=homeHands?.on===true?homeHands.strike??null:null;
    firstPersonOptions.enabled=armoredField;
    firstPersonOptions.active = !menu && st.onFoot && st.status === 'racing' &&
      (!!belt || !st.arena?.worldJob?.night2?.holstered);
    if (!belt && st.arena?.worldJob?.night1 && !firstPersonEntry.night1Carry) firstPersonOptions.active = false;
    // The kiln handoff, the rides home on Bess and the mission board are watched with empty hands.
    if (townStep?.kind === 'day-3-kiln' || townStep?.kind === 'day-3-ride' || (talk && townStep.id === 'mission-board/read') || (longCold && storyCut?.keepFrame))
      firstPersonOptions.active = false;
    firstPersonOptions.firstPerson=firstPersonView;
    firstPersonOptions.time=st.stageTimeSec;
    firstPersonGear.update(firstPersonEntry,firstPersonOptions);
    if (st.footWeapons?.bop && !bopCord) { bopCord=createBopCord(); scene.add(bopCord.group); }
    const worldCarry = heldItem && !heldItem.carry ? {tool: heldItem.id, heat: 0, charge:heldItem.charge}
      : firstPersonEntry.night1Carry;
    night1WorldCarry.update(worldCarry, st.fighter,
      {active:firstPersonOptions.active&&!firstPersonView,time:st.stageTimeSec,drawnShift});
    bopCord?.update(st,firstPersonView ? firstPersonGear.group : night1WorldCarry.group,drawnShift);
    roadsideDebris.update(st);
    if(!st.paused)chickens.update(menu?{status:'menu',s:172,collectedFlocks:[]}:st,menu?presentationSeconds:st.totalTimeSec);
    lastSaltHeatEnabled = setSaltFlatsHeatEnabled(world,presentation.saltHeatEnabled !== false);
    animateScene(world,presentationSeconds);
    syncScene(world,menu?{crushedProps:[]}:st,effectDt,st.paused?0:dt);
    {
      const worldJob=!menu&&st.arena?.mode==='world-job'?st.arena.worldJob:null,carry=worldJob?.job?.steps?.[worldJob.job.stepIndex],held=worldJob?.job?.stepState;
      // Once the pot is handed over at the forge it is the crane's to draw (src/world/forge-look.js), so it leaves the car.
      if (worldJob?.night1 || carry?.potOnCar) {
        const pot = night1CarPot(worldJob, st.onFoot);
        emberPot.update(pot ? player : null, pot, presentationSeconds);
      } else emberPot.update(carry?.ember&&(!carry.pickup||held.loaded)&&(!st.onFoot||carry.potOnSeat)&&!worldJob.forgeFire?player:null,carry?.ember&&(!carry.pickup||held.loaded)?{ember:held.ember??carry.ember.start,max:carry.ember.start,out:held.out===true,rate:held.rate??0,jolts:held.joltCount??0}:null,presentationSeconds);
      const trade=worldJob?.open?.parts.trade;
      ridingLoads.update(trade?.on === true ? player : null, trade, workVehicleView.deck());
      // The windscreen splash shows only in the hood view while the outing is driven, so it never outlives the outing;
      // in the chase and wide views the eggs burst on the car itself (the riding loads above).
      windscreenSplash.update(windscreenSplashFor(trade,{cameraMode:app.cameraMode,status:st.status,settled:worldJob?.settled===true,onFoot:st.onFoot===true},camera.aspect));
      // Where the pot stands on the car, in the world's own metres, for the forge's crane to find it (src/world/forge-look.js).
      // It is forgotten whenever the pot is off the car for any other reason, so that a later job never reads an old place.
      if(emberPot.group.visible&&emberPot.group.parent)world.userData.emberPotAt=world.worldToLocal(emberPot.group.getWorldPosition(emberPotAt));
      else if(!worldJob?.forgeFire)world.userData.emberPotAt=null;
    }
    world.userData.updatePitCrew?.(st);
    const darkHeadlamps = !menu && st.arena?.worldJob?.open?.parts.missions?.active?.mission.rule?.lamps === false;
    lighting.updateVehicles({course,position:pp,player,police,distance,tall,now:ambientNow,high:app.ambientOcclusionEnabled!==false,menu,darkHeadlamps});
    lighting.updateCar(player, !!braking && !menu, darkHeadlamps);
    if (!convoy) lighting.updateCar(rival, !!st.rival?.braking);
    for (let index = 0; index < extraOpponents.length; index++) {
      const entry = extraOpponents[index];
      if (!entry.drone) lighting.updateCar(entry.mesh, !!opponents[index + 1]?.braking);
    }
    for (let index = 0; index < traffic.length; index++)
      lighting.updateCar(traffic[index], !!st.traffic[index]?.braking);
    lighting.updateCar(police, !!pursuit?.braking);
    nightWorldInput.position = pp;
    nightWorldInput.heading = player.rotation.y;
    nightWorldInput.distance = distance;
    nightWorldInput.high = app.ambientOcclusionEnabled !== false;
    lighting.updateWorld(nightWorldInput);
    host.dataset.driver=player.userData.driver?'ready':'absent';
    const high=app.ambientOcclusionEnabled!==false;
    snowmenView?.update(menu?null:st,high);
    avalancheView?.update(menu?null:st,high);
    wildlifeView.update({enabled:(app._switches?.()??app.duel.featureFlags).enabled('wildlife')===true,hidden:menu||!!deepPose,course,runId:app.runId,dt:st.paused?0:dt,
      hits:(app._switches?.()??app.duel.featureFlags).enabled('wildlife-hits')===true,crusher:CARS[carKey]?.kind==='monster',
      plenty:(app._switches?.()??app.duel.featureFlags).enabled('wildlife-plenty')===true, // WILD-PLENTY: more herds, more drawn
      crossing:menu?null:st.wildCrossing??null, // WILD-PLENTY: the animals that cross the road, where the race has them
      worldVisible:world.visible,heli:heliNow,player,rival,extras:extraOpponents,traffic});
    if(wildlifeView.revision!==wildlifeRevision){wildlifeRevision=wildlifeView.revision;sceneRevision++;ambientShading.refresh();}
    yetiView.update(menu?null:st,course,high);
    const snowOwner=snowWorldOf(world);
    if(snowOwner){
      snowVehicles.length=menu?0:Math.min(8,opponents.length+1);
      for(let i=0;i<snowVehicles.length;i++){
        const entry=snowVehicles[i]??(snowVehicles[i]={state:null,mesh:null});
        entry.state=i===0?st:opponents[i-1];entry.mesh=i===0?player:i===1?rival:extraOpponents[i-2]?.mesh;
      }
      snowOwner.update({state:menu?{status:'menu',s:distance,brokenScenery:[]}:st,camera,
        dt:st.paused?0:dt,high,vehicles:snowVehicles});
    }
    trackKitsOf(world)?.update({high,position:camera.position,camera,state:menu?{status:'menu'}:st});
    if(farRain.update({app,state:menu?null:st,course,camera,renderer,dt})){sceneRevision++;ambientShading.refresh();}
    world?.userData?.farSideRain?.(menu?0:farRain.levels.fall); // FAR-REGION: rain rings on the Far Side's water
    quality.update(high,adaptiveResolution.scale);host.dataset.ambientShading=String(ambientShading.enabled);
    const ratio=renderer.getPixelRatio();
    const metricsChanged=metricRevision!==sceneRevision||metricEnvironment!==scene.environment||metricQuality!==ambientShading.enabled||metricRatio!==ratio||metricMenu!==menu||metricCamera!==app.cameraMode||metricFootCamera!==`${!!st.onFoot}:${app.footCameraMode}`||metricMood!==app.lightingMood||metricInspection!==app.inspectionCamera||metricCar!==carKey;
    if(metricsChanged){
      resetFrameMetrics();metricRevision=sceneRevision;metricEnvironment=scene.environment;metricQuality=ambientShading.enabled;metricRatio=ratio;metricMenu=menu;metricCamera=app.cameraMode;metricFootCamera=`${!!st.onFoot}:${app.footCameraMode}`;metricMood=app.lightingMood;metricInspection=app.inspectionCamera;metricCar=carKey;
    }
    if(warmup){
      // Preparation gates structural changes only. New traffic, ghosts, damage,
      // weather blends and HDR completion must not pause an underway race.
      const revision=preparationKey({worldBuildCount,car:loadedCar,high:ambientShading.enabled});
      if(revision!==warmupKey){
        warmupKey=revision;app.holdVisualReadiness?.(readinessOwner);firstWorldFrame=true;
        host.dataset.warmupSubmitMs='0';host.dataset.warmupWaitMs='0';
        const preparingWorld=world;
        const withNightMaterials=guardLightingWarmup(
          ()=>!disposed&&warmupKey===revision&&world===preparingWorld,lighting.withNightMaterials);
        warmupTicket=warmup.request(revision,()=>{
          const started=performance.now();let compilation;
          try{
            compilation=high?compileWarmupPipeline(renderer,scene,camera,composer):compileWarmupScene(renderer,scene,camera,null);
            compilation=compileWarmupLighting(renderer,scene,camera,composer,{high,initialCompilation:compilation,withNightMaterials});
          }
          finally{if(!disposed&&warmupKey===revision)host.dataset.warmupSubmitMs=(performance.now()-started).toFixed(0);}
          const submitted=performance.now();
          return Promise.resolve(compilation).finally(()=>{
            if(!disposed&&warmupKey===revision)host.dataset.warmupWaitMs=(performance.now()-submitted).toFixed(0);
          });
        });
      }
      host.dataset.warmupStatus=warmupTicket.state.status;
      if(!warmup.canDraw(warmupKey)){rearView.hide();frameMetrics.suspend();adaptiveResolution.reset();return;}
    }
    if(workVehicleView.update({scene,player,camera,state:st,flags:app._switches?.()??app.duel.featureFlags})){sceneRevision++;ambientShading.refresh();}
    renderer.info.autoReset=false;renderer.info.reset();
    const updateEnded=phaseProbe?phaseProbe.now():0;
    const loadingFrame=firstWorldFrame||metricsChanged;
    let submittedCpuMs;
    if(skiPose){
      const skiRenderStarted=performance.now();
      skiView.render({view:heliNow,pose:skiPose,mainScene:scene,aspect:camera.aspect,high,seconds:presentationSeconds,dt});
      rearView.hide();submittedCpuMs=performance.now()-skiRenderStarted;
    } else if(deepPose&&st.deepJourney.committed&&st.deepJourney.phase!=='ascending'){
      const privateRenderStarted=performance.now();
      deepView.render({duel:app.duel,car:player,camera,seconds:presentationSeconds,high,width:host.clientWidth,height:host.clientHeight});
      if(deepRevision!==deepView.revision){deepRevision=deepView.revision;ambientShading.refresh();sceneRevision++;}
      rearView.hide();submittedCpuMs=performance.now()-privateRenderStarted;
    } else {
      const preparationStarted=performance.now();
      deepView.render({duel:app.duel,car:player,camera,seconds:presentationSeconds,high,width:host.clientWidth,height:host.clientHeight});
      if(deepRevision!==deepView.revision){deepRevision=deepView.revision;ambientShading.refresh();sceneRevision++;}
      const preparationMs=performance.now()-preparationStarted;
      if (app.fightStop?.active(st)) fightView.kick(app.fightStop.hit, camera);
      const renderStarted=performance.now();renderMainView(renderer,composer,high);
      const kits = trackKitsOf(world);
      if (kits) {
        const previousRender = renderer.render;
        renderer.render = function(renderedScene, renderedCamera, ...args) {
          if (renderedScene !== scene || renderedCamera !== rearView.camera)
            return previousRender.call(this,renderedScene,renderedCamera,...args);
          rearKitForward.set(0,0,-1).applyQuaternion(player.quaternion).normalize();
          return kits.withRearView({position:player.position,forward:rearKitForward},
            () => previousRender.call(this,renderedScene,renderedCamera,...args));
        };
        try {rearView.render({state:st,player,course,now:ambientNow});}
        finally {renderer.render = previousRender;}
      } else rearView.render({state:st,player,course,now:ambientNow});
      const cpuRenderMs=performance.now()-renderStarted;
      const overlayStarted=performance.now();deepView.drawOverlay();
      submittedCpuMs=preparationMs+cpuRenderMs+(performance.now()-overlayStarted);
    }
    fightView.capture(app.fightStop, st, scene, camera);
    const cpuRenderMs=submittedCpuMs;
    phaseProbe?.recordRendererFrame(now,updateEnded-updateStarted,cpuRenderMs);
    if(firstWorldFrame){host.dataset.firstFrameMs=cpuRenderMs.toFixed(0);firstWorldFrame=false;}
    if(worldReadyStarted){host.dataset.worldReadyMs=(performance.now()-worldReadyStarted).toFixed(0);worldReadyStarted=0;}
    if(firstPresentation){host.dataset.visualReadyMs=(performance.now()-rendererAttachedAt).toFixed(0);firstPresentation=false;}
    renderer.domElement.style.visibility='visible';
    if(readinessClaimed&&!app.visualReady)app.presentVisualFrame?.(readinessOwner,st,app.duel.course);
    // Only consecutive, presented RAF frames count. Debug draws, compilation,
    // loading and hidden-tab intervals cannot dilute or inflate these samples.
    if(capture&&!loadingFrame)frameMetrics.record(now,cpuRenderMs);else frameMetrics.suspend();
    // Learn only from visible, presented driving frames. Loading, pauses,
    // menus and debug draws must not lower quality. Apply changes next frame.
    adaptiveResolution.sample(now,capture&&!loadingFrame&&!high&&moving);
    const summary=capture&&!loadingFrame?frameMetrics.summary(now):null;
    if (summary) {
      host.dataset.drawCalls = String(renderer.info.render.calls);
      host.dataset.triangles = String(renderer.info.render.triangles);
      host.dataset.fps = String(Math.round(summary.fps));
      host.dataset.geometries = String(renderer.info.memory.geometries);
      host.dataset.textures = String(renderer.info.memory.textures);
      host.dataset.shaderPrograms=String(renderer.info.programs?.length||0);
      host.dataset.frameSamples=String(summary.samples);host.dataset.frameWindowMs=summary.windowMs.toFixed(1);
      host.dataset.frameMsP50=summary.frameMsP50.toFixed(2);host.dataset.frameMsP95=summary.frameMsP95.toFixed(2);host.dataset.frameMsMax=summary.frameMsMax.toFixed(2);host.dataset.frameJankCount=String(summary.jankCount);
      host.dataset.cpuRenderMsP50=summary.cpuRenderMsP50.toFixed(2);host.dataset.cpuRenderMsP95=summary.cpuRenderMsP95.toFixed(2);host.dataset.cpuRenderMsMax=summary.cpuRenderMsMax.toFixed(2);
    }
  }
  const tick = t => { if (disposed) return; frame(t,true); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  // A hidden or minimised window measures 0 by 0. The camera's aspect would be 0 / 0, the menu camera's place on the
  // course would not be a number, and the throw would stop the drawing loop (BOWL-MENU-FRAME, 26 November 2026).
  // Keep the last real size until the window has one again; it sends another resize then.
  const resize = () => { if (!(host.clientWidth > 0 && host.clientHeight > 0)) return; renderer.setSize(host.clientWidth, host.clientHeight); composer.setSize(host.clientWidth,host.clientHeight); camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix();rearView.resize();resetFrameMetrics();adaptiveResolution.reset(); };
  const visibility = () => {resetFrameMetrics();adaptiveResolution.reset();};
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange',visibility);
  if(warmupRequested){app.claimVisualReadiness?.(readinessOwner);readinessClaimed=true;}
  host.dataset.rendererSetupMs=(performance.now()-rendererAttachedAt).toFixed(0);
  const debugApi=window.__render = { renderer, scene, camera, composer, captureTrackSnapshot, clearTrackSnapshot, renderFrame({presentationSeconds,saltHeatEnabled}={}) {
    try {
      frame(performance.now(),false,{presentationSeconds,saltHeatEnabled});
      return {drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        presentationSeconds:lastPresentationSeconds,saltHeatEnabled:lastSaltHeatEnabled};
    } finally {
      // An inspection draw cannot persist its override into the next RAF frame.
      setSaltFlatsHeatEnabled(world,true);
    }
  }, sample() {
    frame();if(disposed||warmup&&!warmup.canDraw(warmupKey))return {warming:!disposed,distinctColors:0,drawCalls:0,triangles:0};const rt = new THREE.WebGLRenderTarget(64, 48); renderer.setRenderTarget(rt); renderer.render(scene, camera);
    const data = new Uint8Array(64 * 48 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 64, 48, data); renderer.setRenderTarget(null); rt.dispose();
    const colors = new Set(); for (let i = 0; i < data.length; i += 4) colors.add(`${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`);
    return { distinctColors: colors.size, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  } };
  return { prepareVehicle, captureTrackSnapshot, clearTrackSnapshot,
    retryVehicle() { return prepareVehicle(host.dataset.vehicleKey,{retry:true,finish:app._switches?.().enabled('lab')===true?app.getPaintPreset?.(host.dataset.vehicleKey)?.id:null}); },
    retryTrackKits() {const next=app.duel.state.status==='menu'?app.getMenuCourse(app.menuStage||0):app.duel.course;return prepareKitWorld(next,{retry:true});},
    projectFootAim() {
      const state=app.duel.state;
      return !disposed&&state.onFoot&&state.status!=='menu'?projectOnFootAim(camera,state.fighter):null;
    },
    projectBowlTruck(point) {
      const {state, course, featureFlags} = app.duel;
      const flags = app._switches?.() ?? featureFlags;
      const showingTricks = course?.def.bowl ? state.bowlNight && flags?.enabled('titan-bowl') :
        course?.def.tricks && state.arenaTrickShow && flags?.enabled('arena-tricks');
      if (disposed || !showingTricks) return null;
      if (point && state.bowlNight) {
        camera.updateWorldMatrix(true, false);
        return projectWorldMarker(camera, markerWorld.set(point.x, point.y, point.z), 0, true);
      }
      return projectVehicleMarkers(camera, [player], (player.userData.size?.height ?? 2) + .35)[0];
    },
    projectOpponents() {
      if (disposed || app.duel.state.status === 'menu') return [];
      const opponents = app.duel.state.opponents || [];
      const meshes = opponents.map((_, index) => index === 0 ? rival :
        extraOpponents[index - 1]?.mesh);
      return projectVehicleMarkers(camera, meshes);
    },
    dispose() {
    clearTrackSnapshot();
    talkView?.dispose();
    daceMarker.remove();
    if(disposed)return;fightView.dispose();roadRoof.dispose();yetiView.dispose();yetiAssets.dispose();disposed=true;stopDeepEvents();deepView.dispose();heliView.dispose();wildlifeView.dispose();mapWorld.dispose();skiView.dispose();burntLook.dispose();snowmenView?.dispose();snowmenView=null;avalancheView?.dispose();avalancheView=null;preparedTrackKits?.dispose();preparedTrackKits=null;preloadTerrain.dispose();preloadChannel.port1.close();stopCrashEvents();lighting.stop();cancelAnimationFrame(raf);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);
    if(readinessClaimed)app.releaseVisualReadiness?.(readinessOwner);
    if(window.__render===debugApi)delete window.__render;
    if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);
    const release = () => {
      bountyView.dispose();
      ambushView.dispose();
      bowlView.dispose();
      bowlFireworks.dispose();
      fuelView.dispose();
      tanker?.dispose();
      rearView.dispose();
      bopCord?.dispose();
      firstPersonGear.dispose();
      night1WorldCarry.dispose();
      emberPot.dispose();
      ridingLoads.dispose();
      windscreenSplash.dispose();
      combatScene.dispose();
      combatEffects?.dispose();
      vehicleAttachments.clear();
      effects.dispose();
      explosion.dispose();
      combatPlayerExplosion?.dispose();
      opponentExplosions?.forEach(effect => effect.dispose());
      lighting.dispose();
      composer.passes.forEach(pass => pass.dispose?.());
      composer.dispose();
      ghostStyle?.restore();
      extraOpponents.forEach(entry => entry.droneStyle?.restore());
      disposeTree(scene);
      renderer.dispose();
    };
    if(warmup)warmup.dispose(release);else release();
  } };
}

function place(car, p, turn = 0, travel = 0) {
  placeGroundedVehicle(car,p,turn,travel);
}

function groundSlope(course,s,lat,angle){
  return vehicleGroundSlope(course,s,lat,angle);
}
