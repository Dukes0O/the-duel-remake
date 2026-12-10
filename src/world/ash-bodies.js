import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {createOnFootFigures} from '../onfoot-figures.js';
import {disposeFigureAsset} from '../rigged-fighter.js';
import {ASH_BODIES} from './cast.js';
import {nameOf} from './open/register.js';
import {worldPose} from '../arena/arena-floor.js';
import {fitBikeRider} from '../trail-bike.js';
import {countSteps, createSteps, footClip, gaitOf, turningOnTheSpot} from '../gait.js';

const roles = ['smotherer', 'thrower', 'raider'];
// Night 2's own men (PEOPLE-REBUILD-NIGHT-2, 7 December 2026). The scout, sent to see and not be seen, wears the
// smotherer's hood and face cloth; the pursuer, who takes the most to put down, the thrower's heavy body. Both wear the
// grey coat, which shows against the dark street. The Wash crews are riders, so they fall to the raider below.
const night2Roles = {'night-2-scout':'smotherer', 'night-2-pursuer':'thrower'};

export function ashAppearance(actor, index, raid, defaultRole) {
  const night2 = night2Roles[actor.footFightKind];
  if (night2) return {role:night2, dark:false};
  if (raid) {
    const arrival = /^town-raid-ash-(\d+)$/.exec(actor.id);
    const slot = arrival ? Number(arrival[1]) - 1 : index;
    return {role:roles[slot % roles.length], dark:Math.floor(slot / roles.length) % 2 === 1};
  }
  const kind = actor.footFightKind;
  const role = kind === 'ash-smotherer' ? 'smotherer' : kind === 'ash-thrower' ? 'thrower'
    : kind === 'ash-searcher' || actor.riderCrew || actor.bellowsThief || actor.brandAsh ? 'raider' : defaultRole;
  return {role, dark:actor.ashShade ? actor.ashShade === 'charcoal' : index % 2 === 1};
}

// Tint the jacket's atlas cell. The photographed head, gloves and fittings use the original material colour.
export function ashCoat(material, coatUv, sleeves = []) {
  const dark = material.clone();
  if (!coatUv || coatUv.length !== 4) throw Error('Ash coat is missing its atlas rectangle');
  dark.onBeforeCompile = shader => {
    shader.uniforms.ashCoatUv = {value:new THREE.Vector4(...coatUv)};
    const sleeve0=sleeves.slice(0,4), sleeve1=sleeves.slice(4);
    shader.uniforms.ashSleeveL={value:new THREE.Vector4(...(sleeve0.length?sleeve0:[2,2,3,3]))};
    shader.uniforms.ashSleeveR={value:new THREE.Vector4(...(sleeve1.length?sleeve1:[2,2,3,3]))};
    shader.fragmentShader = 'uniform vec4 ashCoatUv, ashSleeveL, ashSleeveR;\n' + shader.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
      if ((all(greaterThanEqual(vMapUv,ashCoatUv.xy)) && all(lessThanEqual(vMapUv,ashCoatUv.zw))) ||
          (all(greaterThanEqual(vMapUv,ashSleeveL.xy)) && all(lessThanEqual(vMapUv,ashSleeveL.zw))) ||
          (all(greaterThanEqual(vMapUv,ashSleeveR.xy)) && all(lessThanEqual(vMapUv,ashSleeveR.zw))))
        diffuseColor.rgb *= vec3(.43,.46,.50);`);
  };
  dark.customProgramCacheKey = () => 'ash-coat-v1';
  return dark;
}

// `coats` belongs to the figures: the grey-coat materials are made once for each body and kept until the figures go. Made
// and thrown away with every man, they took the shader programs with them whenever the last charcoal man left, and the
// next one to arrive stood the game still while three compiled them again (DAY-4-RAID-STALLS).
function makeMan(asset, role, dark, coats) {
  const model = clone(asset.scene), mixer = new THREE.AnimationMixer(model);
  const actions = new Map(asset.animations.map(c=>[c.name,mixer.clipAction(c)]));
  const levels = [], materials = coats;
  model.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    levels.push(mesh);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    if (dark) {
      if (!coats.has(mesh.material)) coats.set(mesh.material,ashCoat(mesh.material,mesh.userData.coatUv,mesh.userData.coatSleeves));
      mesh.material = coats.get(mesh.material);
    }
  });
  model.name = 'Ash '+role+' · '+(dark?'charcoal':'grey');
  return {model, mixer, actions, levels, materials, role, dark, clip:null, gait:gaitOf(asset.scene), steps:createSteps()};
}

// The Ash men's hips above the figure's origin: seated (the ride clip, whose origin is the seat) and standing (the
// idle clip, whose origin is the ground), measured from the raider's figure (ASH-RIDERS-CLIMB-OUT).
export const FIGURE_HIPS = Object.freeze({seated: .08, standing: .92});

function showPose(man, actor, entry, options, shift) {
  const {model,mixer,actions,levels} = man, now=options.time ?? 0;
  const lamp=entry.lampPose, fight=entry.fightState;
  const health=fight?.health ?? actor.health;
  // A restarted encounter may reuse an actor ID with a fresh clock.
  if (now < man.lastTime) {
    Object.assign(man,{health:undefined,hitAt:undefined,swungAt:undefined,winding:false,down:false,lastX:undefined});
  }
  if (Number.isFinite(man.health) && health < man.health) man.hitAt=now;
  if (man.winding && fight?.strike == null) man.swungAt=now;
  man.health=health;
  man.winding=fight?.strike != null;
  const down=!!actor.knockedDown;
  const age=Number.isFinite(actor.fellAt)?Math.max(0,now-actor.fellAt):1;
  const yaw=actor.yaw || 0;
  if (down && !man.down) {
    const from=options.player;
    man.fallYaw=from && Math.hypot(from.x-actor.x,from.z-actor.z)>.01
      ? Math.atan2(from.x-actor.x,from.z-actor.z) : yaw;
  }
  man.down=down;
  const distance=man.lastX == null ? 0 : Math.hypot(actor.x-man.lastX,actor.z-man.lastZ);
  const dt=now-(man.lastTime ?? now);
  const pace=dt>0 ? distance/dt : 0;
  const turn=Math.abs(Math.atan2(Math.sin(yaw-(man.yaw??yaw)),Math.cos(yaw-(man.yaw??yaw))));
  man.lastX=actor.x;man.lastZ=actor.z;man.lastTime=now;man.yaw=yaw;
  // Steps by distance (src/gait.js, PEOPLE-MOTION-CREW): a man walks up to the walking limit and runs above it, his feet
  // moving as far as he is drawn moving. A file without strides keeps the old count.
  const footSpeed=actor.approachSpeed>0 ? actor.approachSpeed : pace;
  const stepClip=man.gait ? footClip(footSpeed) : pace>2.3 || actor.approachSpeed>2.3?'sprint':'walk';
  if (man.gait) countSteps(man.steps,actor.id ?? 'ash',actor.x,actor.z,yaw,now,man.gait,stepClip);
  let clip='idle', t=now, progress=null;
  if (down) {clip=age<1?'fall':'lying';t=age<1?age:0;}
  else if (actor.ashMounted) {clip='ride';}
  else if (actor.leaving) {clip='leave-seat';}
  else if (lamp?.burner && lamp.climb>0) {clip=lamp.climb<1?'climb':'smother';t=lamp.climb<1?lamp.climb:now;}
  else if (now-man.hitAt<.3 || lamp?.stunned) {clip='struck';t=now-man.hitAt<.3?now-man.hitAt:.13;}
  else if (fight?.ash && man.role==='thrower') {
    clip='throw';t=Math.min(.799,Math.max(0,1-fight.ash.remaining/fight.ash.flightSeconds)*.8);
  } else if (fight?.strike != null) {clip='raise-arm';t=.5-fight.strike;}
  else if (now-man.swungAt<.25) {clip='strike';t=now-man.swungAt;}
  else if (pace>.05 || now-actor.walkedAt<.12) {
    clip=stepClip;
    if (man.gait) progress=man.steps.phase;
    else t=Number.isFinite(actor.walkedMetres)?actor.walkedMetres*.58:now;
  } else if (man.gait ? turningOnTheSpot(man.steps,now) : turn>.004) {clip='turn';t=.23;if (man.gait) progress=man.steps.turn;}
  let lift=0;
  if (clip==='leave-seat') {
    // ASH-RIDERS-CLIMB-OUT: a man leaving his seat blends the seated pose into the standing one as he rises (by
    // `leaving.stand`), his hips where the way out puts them (`leaving.hips`), so his feet come down to the ground.
    const sit=actions.get('ride'), up=actions.get('idle'), stand=actor.leaving.stand;
    if (!sit || !up) throw Error('Missing '+man.role+' movement ride or idle');
    if (man.clip!==clip) {
      mixer.stopAllAction();
      for (const action of [sit,up]) {action.reset().play();action.paused=true;action.time=0;}
      man.clip=clip;
    }
    sit.setEffectiveWeight(1-stand);up.setEffectiveWeight(stand);
    lift=actor.leaving.hips-actor.y-(FIGURE_HIPS.seated+(FIGURE_HIPS.standing-FIGURE_HIPS.seated)*stand);
  } else {
    const action=actions.get(clip);
    if (!action) throw Error('Missing '+man.role+' movement '+clip);
    if (man.clip!==clip) {mixer.stopAllAction();action.reset().setEffectiveWeight(1).play();action.paused=true;man.clip=clip;}
    const duration=action.getClip().duration;
    action.time=progress!=null ? progress*duration
      : clip==='fall'||clip==='strike'||clip==='throw'||clip==='raise-arm'||clip==='climb'
      ? Math.min(duration,Math.max(0,t)) : Math.max(0,t)%duration;
  }
  // The mixer can cache an unchanged riding frame. Undo the previous fit
  // before it runs, then keep its current pose for the next frame.
  if (man.bikePose) for (const [bone, rotation] of man.bikePose) bone.quaternion.copy(rotation);
  mixer.update(0);
  model.position.set(actor.x,actor.y+shift+lift,actor.z);
  model.rotation.y=down?man.fallYaw:yaw;
  if (actor.rideVehicle) actor.rideVehicle.getWorldQuaternion(model.quaternion);
  const cab = actor.rideVehicle?.userData.cabSeat;
  if (actor.rideVehicle?.userData.bikeSeat || cab) {
    if (!man.bikePose) {
      man.bikePose = [];
      model.traverse(bone=>{if(bone.isBone)man.bikePose.push([bone,new THREE.Quaternion()]);});
    }
    for (const [bone, rotation] of man.bikePose) rotation.copy(bone.quaternion);
    if (cab) {
      // A truck's upright bench: sit the reclined ride clip up, then fit the
      // gloves to the rim and the boots to the floor about the driver's own
      // centre line, which lies to one side of the vehicle's.
      model.rotateX(cab.tilt);
      const frame = man.cabFrame ??= new THREE.Object3D();
      frame.position.set(cab.x, 0, 0); actor.rideVehicle.localToWorld(frame.position);
      actor.rideVehicle.getWorldQuaternion(frame.quaternion);
      fitBikeRider(model, frame, {hand:cab.hand, foot:cab.foot, wristTilt:cab.wristTilt});
    } else {
      // The car's ride clip reclines; bring that torso upright over the tank.
      model.rotateX(.9);
      fitBikeRider(model, actor.rideVehicle, {hand:[.32,1.19,.15],foot:[.255,.585,-.10],wristTilt:-.74});
    }
  } else man.bikePose = null;
  if(lamp?.burner && lamp.climb>0) {
    model.position.y=THREE.MathUtils.lerp(model.position.y,lamp.burner.y-1.57,lamp.climb);
    if (!down) model.rotation.y=Math.atan2(lamp.burner.x-actor.x,lamp.burner.z-actor.z);
  }
  const far=actor.ashMounted || options.farOnly || !!options.player && Math.hypot(actor.x-options.player.x,actor.z-options.player.z)>28;
  for(const mesh of levels) mesh.visible=mesh.userData.lod===(far?'far':'near');
  model.userData.fightActor=actor.id;
  model.userData.clip=clip;
  model.visible=true;
}

function releaseMan(man) {
  man.mixer.stopAllAction();man.mixer.uncacheRoot(man.model);
  const skeletons=new Set(man.levels.map(mesh=>mesh.skeleton));
  for(const skeleton of skeletons) skeleton.dispose();
  man.model.removeFromParent();
}

export function createAshFigures({capacity,loadAsset,defaultRole,showBoxes=true}) {
  const boxes=createOnFootFigures({capacity}), group=new THREE.Group();
  group.name='Ash body drawings';
  group.add(boxes.group);
  const assets=new Map(), men=new Map(), appearances=new WeakMap(), coats=new Map();
  const soles=Array.from({length:capacity},()=>({userData:{}}));
  const shifts=new Float64Array(capacity);
  // The way each drawn man fell: he falls backwards, away from the player, whatever way he was facing.
  const fallYaws=new Float64Array(capacity).fill(NaN);
  let disposed=false;
  function request(role) {
    if(!loadAsset || !role) return null;
    if(!assets.has(role)) {
      const record={asset:null};
      assets.set(role,record);
      record.ready=Promise.resolve().then(()=>loadAsset(ASH_BODIES[role])).then(asset=>{
        if(disposed) {disposeFigureAsset(asset);return;}
        if(!asset?.scene || !asset.animations?.some(c=>c.name==='fall')) {
          group.userData.loadError='Missing Ash body or fall for '+role;
          disposeFigureAsset(asset);
          return;
        }
        record.asset=asset;
      }).catch(error=>{if(!disposed)group.userData.loadError=String(error);});
    }
    return assets.get(role).asset;
  }
  return {...boxes,group,drawnShiftAt:index=>shifts[index]??0,
    drawnFallYawAt:index=>Number.isFinite(fallYaws[index])?fallYaws[index]:null,
    whenReady:()=>Promise.all([...assets.values()].map(record=>record.ready)),
    update(entries=[],options={}) {
      if(disposed) return 0;
      const live=new Set(), fallback=[], datum=new Map();
      fallYaws.fill(NaN);
      const active = options.active ? entries.filter(entry => {
        const actor = entry?.fighter ?? entry;
        return actor && !actor.launch && [actor.x,actor.y,actor.z,actor.yaw].every(Number.isFinite);
      }).slice(0,capacity) : [];
      for(const [i,entry] of active.entries()) {
        const actor=entry.fighter??entry;
        const shift=options.drawnShift?.(actor.x,actor.z,actor.groundY??actor.y-(actor.airHeight||0),actor.airHeight>0?actor.y:undefined,soles[i],actor)??0;
        shifts[i]=shift;datum.set(actor,shift);
        const appearance=appearances.get(actor)??ashAppearance(actor,i,options.raid,defaultRole);
        appearances.set(actor,appearance);
        const released = group.userData.releasedStudy || actor.riderCrew && options.keepRoadCrew;
        const asset = released ? null : request(appearance.role);
        if (!asset) {
          if (released || !appearance.role || !loadAsset) fallback.push(entry);
          continue;
        }
        const id=actor.id??actor, key=men.get(id);
        if(key && (key.role!==appearance.role || key.dark!==appearance.dark)) {releaseMan(key);men.delete(id);}
        if(!men.has(id)) {
          const man=makeMan(asset,appearance.role,appearance.dark,coats);men.set(id,man);group.add(man.model);
        }
        const man=men.get(id);
        showPose(man,actor,entry,options,shift);
        if(man.down) fallYaws[i]=man.fallYaw;
        live.add(id);
      }
      for (const [id,man] of men) {
        if (live.has(id)) continue;
        releaseMan(man);
        men.delete(id);
      }
      boxes.update(fallback,{active:options.active && showBoxes,drawnShift:(_x,_z,_floor,_height,_rig,actor)=>datum.get(actor)??0});
      group.visible=active.length>0;
      return active.length;
    },
    dispose() {
      disposed=true;
      boxes.dispose();
      for(const man of men.values())releaseMan(man);
      for(const material of coats.values())material.dispose();
      for(const record of assets.values())if(record.asset)disposeFigureAsset(record.asset);
      men.clear();assets.clear();coats.clear();group.clear();group.visible=false;
    }};
}

// Riders use the light mesh even when the player pulls up alongside their vehicle.
export function createMountedAsh(course, loadAsset) {
  const figures = createAshFigures({capacity:12, loadAsset, defaultRole:'raider', showBoxes:false});
  figures.group.name = 'Ash riders in their cars';
  const occupants = new Map(), stockDrivers = new Map();
  const point = new THREE.Vector3();
  function restore(driver) {
    driver.visible = stockDrivers.get(driver);
    stockDrivers.delete(driver);
  }
  return {group:figures.group, whenReady:figures.whenReady, dispose() {
    for (const driver of stockDrivers.keys()) restore(driver);
    occupants.clear(); figures.dispose();
  },
    update(state, world, eye, drawnShift, vehicleFor) {
      const seated = [], ashDrivers = new Set();
      function seat(source, id, position, yaw, occupied = true, ashShade = undefined) {
        const vehicle = vehicleFor?.(source);
        if (vehicleFor && (!vehicle || !vehicle.visible)) return;
        const stock = vehicle?.userData.driver;
        if (stock) {
          if (!stockDrivers.has(stock)) stockDrivers.set(stock, stock.visible);
          ashDrivers.add(stock);
          stock.visible = false;
        }
        if (!occupied) return;
        if (!occupants.has(id)) occupants.set(id, {id, ashMounted:true, ...(ashShade && {ashShade})});
        const actor = occupants.get(id);
        // The fitted gloves meet the rim at nine and three. Use the drawn
        // wheel centre and the entire car transform, including pitch and roll.
        const rim = vehicle?.userData.steeringPivot?.position;
        point.set(rim?.x ?? .36, (rim?.y ?? 1.103) - .339, (rim?.z ?? .382) - .353);
        if (vehicle?.userData.bikeSeat) point.set(0,.79,-.35);
        if (vehicle?.userData.cabSeat) point.fromArray(vehicle.userData.cabSeat.hip);
        actor.rideVehicle = vehicle;
        if (vehicle) {
          vehicle.localToWorld(point);
          Object.assign(actor, {x:point.x, y:point.y, z:point.z, yaw});
        } else {
          Object.assign(actor, {x:position.x+Math.cos(yaw)*point.x+Math.sin(yaw)*point.z,
            z:position.z-Math.sin(yaw)*point.x+Math.cos(yaw)*point.z, y:position.y+point.y, yaw});
        }
        seated.push(actor);
      }
      const step = world?.job?.steps?.[world.job.stepIndex];
      if (world) {
        const riders = new Set([...(world.riderFight?.riders ?? []), ...(world.checkpointRoad?.cars ?? [])]);
        const parked = new Set([...(step?.waitingActors ?? []).filter(car=>!car.gasBlockCar),
          ...(step?.gasRaiders ?? []), ...(step?.furnaceRiders ?? []),
          ...(step?.saltRiders ?? []), ...(step?.bellowsRiders ?? []), ...(step?.roadRiders ?? []), step?.scout,
          step?.day3Scout].map(car => car?.id));
        for (const car of world.actors ?? []) {
          const thief = step?.bellows && car.id === step.targetId;
          // Night 2's buggies at the Wash are open frames with no driver of their own: on the siege ring, and while
          // they wait by the player's car, each has its rider at the wheel (PEOPLE-REBUILD-NIGHT-2).
          const washRider = world.night2 && car.vehicleLook === 'ash-raider-buggy';
          if (car.renderCar && car.position && (thief || washRider || parked.has(car.id))) {
            // Day 3's scout leaves his bike when he is stopped (DAY-3-SCOUT): his flight is drawn, not his seat.
            seat(car, car.id+'/seat', car.position, car.heading ?? 0,
              (!thief || !world.actors.some(actor => actor.bellowsThief)) && !car.riderThrown);
          }
        }
        for (const car of state?.opponents ?? []) {
          if (!riders.has(car.arenaId) || !car.roadRider || car.roadRider.phase === 'home') continue;
          const participant = state.arena?.participants?.find(person => person.id === car.arenaId);
          if (car.roadRider.checkpoint && participant?.name !== nameOf('ash-men')) continue;
          const crewOutside = world.actors?.some(actor => actor.riderCrew && actor.id.startsWith(car.jobId+'/crew/'));
          const occupied = !car.combatWrecking && car.roadRider.phase !== 'wrecked' && !crewOutside && world.checkpointRoad?.driver !== car.arenaId+'/driver';
          const at = worldPose({course}, car);
          at.y = car.groundHeight ?? course.groundAt(car.s, car.lateral).y;
          // The man at the wheel wears the grey coat, as he does when he climbs out (ASH-RIDERS-CLIMB-OUT).
          seat(car, car.arenaId+'/seat', at, at.heading, occupied, 'grey');
        }
      }
      figures.update(seated, {active:seated.length > 0, farOnly:true, time:world?.clockSec, player:eye,
        drawnShift:(x,z,support,air,object,actor)=>actor.rideVehicle ? 0 : drawnShift?.(x,z,support,air,object,actor)});
      for (const driver of stockDrivers.keys()) if (!ashDrivers.has(driver)) restore(driver);
      for (const [id, actor] of occupants) if (!seated.includes(actor)) occupants.delete(id);
    }};
}
